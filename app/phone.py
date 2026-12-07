"""手机通话: a page on your phone (same Wi-Fi) to call her. The phone is only the
microphone and the speaker; listening, thinking and her voice all happen here, so it is
the same her, with the same memory and mood.

The page and one WebSocket are served over https when phone_cert can get a certificate
(iPhone only allows the microphone on https pages), else over plain http (fine for a
look, but the phone will not give the microphone). A 6-digit pairing code, shown on the
computer, is asked once per phone.

Phone -> here: text frames are JSON ({"type": "hello", "pin"}, "start", "hangup",
{"type": "played", "id"}); binary frames are 16 kHz mono int16 audio.
Here -> phone: JSON ({"type": "state" | "said" | "heard" | "stop" | "bye", ...});
binary frames are a clip: 4-byte id (little-endian) then the wav file."""
import asyncio
import json
import os
import random
import ssl
import struct
import threading

import numpy as np

import phone_cert

WEB_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "phone_web")
PIN_FILE = "data/phone_pin.txt"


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
    on_ready(url or "", note), on_start(), on_hangup(), on_audio(float32 samples),
    on_played(clip id), on_connected(bool)."""

    def __init__(self, config, image, on_ready, on_start, on_hangup, on_audio, on_played, on_connected):
        self.config = config
        self.image = image
        self.on_ready, self.on_start, self.on_hangup = on_ready, on_start, on_hangup
        self.on_audio, self.on_played, self.on_connected = on_audio, on_played, on_connected
        self.loop = None
        self.thread = None
        self.runner = None
        self.ws = None          # the paired phone, if any
        self.pin = pairing_code()
        self.url = ""
        self.fails = 0          # wrong codes in a row: each one waits a little longer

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
        ctx = None
        try:
            got = await self.loop.run_in_executor(None, phone_cert.ensure, self.config)
        except Exception as e:  # noqa: BLE001
            got = None
            self.on_ready("", f"https 证书没拿到（{e}），先用 http：手机上没法用麦克风")
        if got:
            ctx = ssl.create_default_context(ssl.Purpose.CLIENT_AUTH)
            ctx.load_cert_chain(*got)
        app = web.Application()
        app.router.add_get("/", self._index)
        app.router.add_get("/ws", self._socket)
        app.router.add_get("/her.jpg", self._image)
        app.router.add_static("/static/", WEB_DIR)
        self.runner = web.AppRunner(app, access_log=None)
        await self.runner.setup()
        await web.TCPSite(self.runner, "0.0.0.0", port, ssl_context=ctx).start()
        host = str(self.config.get("phone_host") or "").strip() if ctx else ""
        if ctx:
            self.url = f"https://{host}:{port}"
            note = ""
        else:
            self.url = f"http://{phone_cert.lan_ip(self.config)}:{port}"
            note = "没有 https（见 config 里的 phone_host），iPhone 不会给网页麦克风"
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

    async def _socket(self, request):
        from aiohttp import web, WSMsgType
        ws = web.WebSocketResponse(heartbeat=20, max_msg_size=8 * 1024 * 1024)
        await ws.prepare(request)
        paired = False
        try:
            async for msg in ws:
                if msg.type == WSMsgType.BINARY:
                    if paired and self.ws is ws:
                        pcm = np.frombuffer(msg.data, dtype="<i2").astype(np.float32) / 32768.0
                        self.on_audio(pcm)
                    continue
                if msg.type != WSMsgType.TEXT:
                    continue
                try:
                    data = json.loads(msg.data)
                except ValueError:
                    continue
                kind = data.get("type")
                if kind == "hello":
                    if str(data.get("pin", "")).strip() != self.pin:
                        self.fails += 1
                        await asyncio.sleep(min(30, self.fails))
                        await ws.send_str(json.dumps({"type": "pin", "ok": False}))
                        continue
                    paired = True
                    self.fails = 0
                    old, self.ws = self.ws, ws   # the newest phone wins
                    if old is not None and old is not ws:
                        await old.close()
                    await ws.send_str(json.dumps({"type": "pin", "ok": True}))
                    self.on_connected(True)
                elif not paired or self.ws is not ws:
                    continue
                elif kind == "start":
                    self.on_start()
                elif kind == "hangup":
                    self.on_hangup()
                elif kind == "played":
                    self.on_played(int(data.get("id", 0)))
        finally:
            if self.ws is ws:
                self.ws = None
                self.on_hangup()
                self.on_connected(False)
        return ws
