"""手机通话, the transport: serves the phone page and one WebSocket to the phone.
The phone is only the microphone and the speaker; what the call means (holding,
resuming, her prompts) is phone_call.py's business.

It is reached through a Cloudflare Tunnel (tunnel.py): the server is plain http on
127.0.0.1 only, and Cloudflare gives the https address the phone opens, from anywhere
(iPhone only gives the microphone to https pages). Without a tunnel it still runs on
127.0.0.1, which is only good for trying the page on this computer.

A 6-digit pairing code, shown on the computer, is asked once per phone. Ten wrong codes
lock pairing for an hour, so it cannot be guessed from outside.

Phone -> here: text frames are JSON {"type": ...}: "hello" (pin), "start", "hangup",
"away" (page hidden), "back" (page visible, microphone running), "playing" (id),
"played" (id), "diag", "picking" (opening the camera), "photo" (data: base64 JPEG),
"mode" (name: the model to use);
binary frames are 16 kHz mono int16 audio.
Here -> phone: JSON "pin" (ok), "state" (call: idle / active / held, note), "said",
"heard", "stop", "modes" (list of name + label, now, state: ready / switching / failed, note), "photo" (ok, note: only when it could not be used); binary frames are a clip: 4-byte id (little-endian), then the wav."""
import asyncio
import hashlib
import json
import os
import random
import secrets
import struct
import threading
import time

import numpy as np

WEB_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "phone_web")
PIN_FILE = "data/phone_pin.txt"
MAX_FAILS = 10
LOCK_SECONDS = 3600


def pairing_code():
    if os.path.exists(PIN_FILE):
        with open(PIN_FILE, encoding="utf-8") as f:
            pin = f.read().strip()
        if len(pin) == 6 and pin.isdigit():
            return pin
    pin = f"{random.SystemRandom().randrange(10 ** 6):06d}"
    os.makedirs(os.path.dirname(PIN_FILE), exist_ok=True)
    with open(PIN_FILE, "w", encoding="utf-8") as f:
        f.write(pin)
    return pin


def icon_mark(path):
    """A few letters that change when the picture does."""
    with open(path, "rb") as f:
        return hashlib.md5(f.read()).hexdigest()[:8]


class PhoneServer:
    """start() runs the server in its own thread. Callbacks run in that thread:
    on_ready(url or "", note); on_event(kind, data) for "connected", "disconnected",
    "locked" and every JSON message from the paired phone; on_audio(float32 samples)."""

    def __init__(self, config, image, on_ready, on_event, on_audio, behind_tunnel=False):
        self.config = config
        self.image = image
        self.on_ready, self.on_event, self.on_audio = on_ready, on_event, on_audio
        self.behind_tunnel = behind_tunnel
        self.loop = None
        self.thread = None
        self.runner = None
        self.ws = None          # the paired phone, if any
        self.pin = pairing_code()
        self.url = ""
        self.fails = 0
        self.locked_until = 0.0

    @property
    def running(self):
        return self.thread is not None and self.thread.is_alive()

    @property
    def connected(self):
        return self.ws is not None

    def start(self):
        if self.running:
            return
        self.thread = threading.Thread(target=self._run, daemon=True)
        self.thread.start()

    def stop(self):
        loop = self.loop
        if loop and loop.is_running():
            asyncio.run_coroutine_threadsafe(self._shutdown(), loop)

    # ----- talking to the phone (from any thread) -----
    def send(self, obj):
        self._post(json.dumps(obj, ensure_ascii=False))

    def send_clip(self, clip_id, data):
        self._post(struct.pack("<I", clip_id) + data)

    def _post(self, msg):
        ws, loop = self.ws, self.loop
        if ws is None or loop is None or not loop.is_running():
            return

        async def go():
            try:
                if isinstance(msg, bytes):
                    await ws.send_bytes(msg)
                else:
                    await ws.send_str(msg)
            except Exception:  # noqa: BLE001 - the phone went away
                pass
        asyncio.run_coroutine_threadsafe(go(), loop)

    # ----- server -----
    def _run(self):
        self.loop = asyncio.new_event_loop()
        asyncio.set_event_loop(self.loop)
        try:
            self.loop.run_until_complete(self._serve())
            self.loop.run_forever()
        except Exception as e:  # noqa: BLE001
            self.on_ready("", f"手机通话没能打开：{e}")
        finally:
            self.loop.close()
            self.loop = None

    async def _serve(self):
        from aiohttp import web
        port = int(self.config.get("phone_port", 8765))
        app = web.Application()
        app.router.add_get("/", self._index)
        app.router.add_get("/ws", self._socket)
        app.router.add_get("/avatar", self._image)
        app.router.add_get("/icon.png", self._icon)
        self.runner = web.AppRunner(app, access_log=None)
        await self.runner.setup()
        # Only cloudflared (on this computer) may connect; nothing else on the network.
        await web.TCPSite(self.runner, "127.0.0.1", port).start()
        host = str(self.config.get("phone_host") or "").strip()
        if self.behind_tunnel:
            self.url, note = (f"https://{host}" if host else "（Cloudflare 上设置的地址）"), ""
        else:
            self.url = f"http://localhost:{port}"
            note = "没设置 Cloudflare 隧道（见 config 里的 phone_tunnel_credentials），只能在这台电脑上打开"
        self.on_ready(self.url, note)

    async def _shutdown(self):
        if self.ws is not None:
            await self.ws.close()
        if self.runner is not None:
            await self.runner.cleanup()
        self.loop.stop()

    async def _index(self, _request):
        from aiohttp import web
        with open(os.path.join(WEB_DIR, "index.html"), encoding="utf-8") as f:
            page = f.read()
        # A new picture gets a new address: Safari and Cloudflare keep the one they have seen.
        page = page.replace("/icon.png", f"/icon.png?v={icon_mark(self._icon_path())}")
        return web.Response(text=page, content_type="text/html", headers={"Cache-Control": "no-cache"})

    async def _image(self, _request):
        from aiohttp import web
        return web.FileResponse(self.image, headers={"Cache-Control": "no-cache"})

    async def _icon(self, _request):
        """What the page looks like once it is put on the phone's home screen."""
        from aiohttp import web
        return web.FileResponse(self._icon_path(), headers={"Cache-Control": "no-cache"})

    def _icon_path(self):
        path = self.config.get("phone_icon") or ""
        return path if os.path.exists(path) else self.image

    async def _check_pin(self, pin):
        """True when right; wrong ones wait longer each time, and too many lock pairing."""
        if time.time() < self.locked_until:
            return False
        if secrets.compare_digest(str(pin or "").strip().encode(), self.pin.encode()):
            self.fails = 0
            return True
        self.fails += 1
        if self.fails >= MAX_FAILS:
            self.fails = 0
            self.locked_until = time.time() + LOCK_SECONDS
            self.on_event("locked", {})
        await asyncio.sleep(min(30, self.fails))
        return False

    async def _socket(self, request):
        from aiohttp import web, WSMsgType
        ws = web.WebSocketResponse(heartbeat=10, max_msg_size=8 * 1024 * 1024)
        await ws.prepare(request)
        paired = False
        try:
            async for msg in ws:
                if msg.type == WSMsgType.BINARY:
                    if paired and self.ws is ws:
                        self.on_audio(np.frombuffer(msg.data, dtype="<i2").astype(np.float32) / 32768.0)
                    continue
                if msg.type != WSMsgType.TEXT:
                    continue
                try:
                    data = json.loads(msg.data)
                except ValueError:
                    continue
                kind = data.get("type")
                if kind == "hello" and not paired:
                    if not await self._check_pin(data.get("pin")):
                        locked = time.time() < self.locked_until
                        await ws.send_str(json.dumps({"type": "pin", "ok": False, "locked": locked}))
                        continue
                    paired = True
                    old, self.ws = self.ws, ws   # the newest phone wins
                    if old is not None and old is not ws:
                        await old.close()
                    await ws.send_str(json.dumps({"type": "pin", "ok": True}))
                    self.on_event("connected", data)
                elif paired and self.ws is ws:
                    self.on_event(kind, data)
        finally:
            if self.ws is ws:
                self.ws = None
                self.on_event("disconnected", {})
        return ws
