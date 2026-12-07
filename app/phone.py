"""手机通话, the transport: serves the phone page and one WebSocket to the phone.
The phone is only the microphone and the speaker; what the call means (holding,
resuming, her prompts) is phone_call.py's business.

Three ways to be reached, picked from the config:
- through a Cloudflare Tunnel (tunnel.py): plain http on 127.0.0.1 only; Cloudflare
  gives the https address, from anywhere;
- on the home Wi-Fi with a certificate for a name on your domain (phone_cert.py): https
  on every interface (iPhone only gives the microphone to https pages);
- neither: plain http on the home network (a look at the page; no microphone on iPhone).

A 6-digit pairing code, shown on the computer, is asked once per phone. Ten wrong codes
lock pairing for an hour, so it cannot be guessed from outside.

Phone -> here: text frames are JSON {"type": ...}: "hello" (pin), "start", "hangup",
"away" (page hidden), "back" (page visible, microphone running), "playing" (id),
"played" (id);
binary frames are 16 kHz mono int16 audio.
Here -> phone: JSON "pin" (ok), "state" (call: idle / active / held, note), "said",
"heard", "stop"; binary frames are a clip: 4-byte id (little-endian), then the wav."""
import asyncio
import json
import os
import random
import ssl
import struct
import threading
import time

import numpy as np

import phone_cert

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

    async def _tls(self):
        """An ssl context for the home-network address, or None (with the reason)."""
        if self.behind_tunnel:
            return None, ""
        try:
            got = await self.loop.run_in_executor(None, phone_cert.ensure, self.config)
        except Exception as e:  # noqa: BLE001
            return None, f"https 证书没拿到（{e}），先用 http：手机上没法用麦克风"
        if not got:
            return None, "没有 https（见 config 里的 phone_host），iPhone 不会给网页麦克风"
        ctx = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
        ctx.load_cert_chain(*got)
        return ctx, ""

    async def _serve(self):
        from aiohttp import web
        port = int(self.config.get("phone_port", 8765))
        ctx, note = await self._tls()
        app = web.Application()
        app.router.add_get("/", self._index)
        app.router.add_get("/ws", self._socket)
        app.router.add_get("/avatar", self._image)
        self.runner = web.AppRunner(app, access_log=None)
        await self.runner.setup()
        # Behind the tunnel only cloudflared (on this computer) may connect.
        bind = "127.0.0.1" if self.behind_tunnel else "0.0.0.0"
        await web.TCPSite(self.runner, bind, port, ssl_context=ctx).start()
        host = str(self.config.get("phone_host") or "").strip()
        if self.behind_tunnel:
            self.url = f"https://{host}" if host else "（Cloudflare 上设置的地址）"
        elif ctx:
            self.url = f"https://{host}:{port}"
        else:
            self.url = f"http://{phone_cert.lan_ip(self.config)}:{port}"
        self.on_ready(self.url, note)
        if ctx:
            self.loop.create_task(self._renew(ctx))

    async def _renew(self, ctx):
        """Once a day: a fresh certificate when the old one is running out."""
        while True:
            await asyncio.sleep(24 * 3600)
            try:
                got = await self.loop.run_in_executor(None, phone_cert.ensure, self.config)
                if got:
                    ctx.load_cert_chain(*got)
            except Exception as e:  # noqa: BLE001
                print(f"[phone] renewal failed: {e}")

    async def _shutdown(self):
        if self.ws is not None:
            await self.ws.close()
        if self.runner is not None:
            await self.runner.cleanup()
        self.loop.stop()

    async def _index(self, _request):
        from aiohttp import web
        return web.FileResponse(os.path.join(WEB_DIR, "index.html"), headers={"Cache-Control": "no-cache"})

    async def _image(self, _request):
        from aiohttp import web
        return web.FileResponse(self.image, headers={"Cache-Control": "no-cache"})

    async def _check_pin(self, pin):
        """True when right; wrong ones wait longer each time, and too many lock pairing."""
        if time.time() < self.locked_until:
            return False
        if str(pin or "").strip() == self.pin:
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
