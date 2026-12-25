"""手机通话: calling her from the phone. Owns the phone server (phone.py), the
optional Cloudflare Tunnel (tunnel.py), the clips sent to the phone, and what she is
told about the call; the controller (gui.py) only wires it in.

拍照分享: the page can send a photo mid-call (phone_photo.py); she sees it with that turn.

Switching apps on the phone suspends the page, so the call is put on hold rather than
dropped: she stops talking (what you missed is remembered), and if the phone comes back
within HOLD_SECONDS the call simply goes on, with a word from her if you missed
something. Only after that is it hung up, and next time she knows the line dropped.

While you are in Home with her there are no calls (together); while she is there alone they work as at the desk.

The host (the Atri controller) is used through: call (call.Call), toggle_call(remote),
hush(), busy(), reply_text, send(...), animate(expression, actions), avatar, state,
save_state(), system_line(text), show_history(), on_status(text), quit(), trace (latency.py),
modes (modes.py: the page can change the model)."""
import os
import time

from PyQt5.QtCore import QObject, QTimer, pyqtSignal
from PyQt5.QtWidgets import QAction, QMenu

import phone_photo
import tunnel as tunnel_mod
import vision
from brain import strip_tags
from phone import PhoneServer

HOLD_SECONDS = 90
SAY_SOMETHING_AFTER = 20  # back after this long: she says a word even if you missed nothing

# Not "out": he may be anywhere away from the computer (another room, in bed, outside).
# Where he is, she only knows if he says so; she must not guess (not "on the way home").
HINT = ("（这是电话：主人不在电脑旁边，用手机和你通话，只听得到你的声音，"
        "看不见你，你也看不到他那边。他在哪儿、在做什么，他没说你就不知道，不要自己猜。"
        "像打电话一样自然、口语地回答，一般一两句话就好；"
        "动作和表情他看不到，想让他知道的心情就用话说出来。）")
CONTEXT = ("主人现在不在电脑旁边，正用手机和你打电话（可能在别的房间，也可能在外面，他没说就不知道）："
           "他只听得到你的声音，看不见你；电脑屏幕上开着的东西不是他现在在做的事。")


class PhoneCall(QObject):
    _event = pyqtSignal(str, object)     # from the server thread
    _ready = pyqtSignal(str, str)
    _tunnel = pyqtSignal(str, str)

    def __init__(self, host, config):
        super().__init__()
        self.host = host
        self.config = config
        self.server = None
        self.tunnel = None
        self.by_itself = False    # switched on at the start, not by hand: no window comes up for it
        self.clip_id = 0
        self.until = 0.0          # her clip on the phone counts as playing until then
        self.held_since = None    # the phone went away mid-call
        self.unheard = ""         # what she was saying when it went away
        self.picking = False      # the phone is taking a photo: a hold now is not a dropped line
        self.hold_timer = QTimer(self, singleShot=True, timeout=self._drop)
        self._event.connect(self._on_event)
        self._ready.connect(self._on_ready)
        self._tunnel.connect(self._on_tunnel)
        if hasattr(host, "modes"):
            host.modes.changed.connect(self._send_modes)
        if not getattr(host, "gated", False):
            self.unlocked()

    def unlocked(self):
        """Past the start-up question (or there is none): switch on if it was left on.
        Before that nothing listens, so no phone can connect."""
        if self.host.state.get("phone_on") and self.server is None:
            self.by_itself = True
            self.switch(True)

    # ----- state -----
    @property
    def on(self):
        return self.server is not None

    @property
    def active(self):
        """A phone call is on (perhaps on hold)."""
        return self.host.call.active and self.host.call.remote

    @property
    def held(self):
        return self.active and self.held_since is not None

    def takes_audio(self):
        """Her next clip goes to the phone."""
        return self.active and not self.held and self.server is not None and self.server.connected

    def context(self):
        return CONTEXT if self.active else ""

    @property
    def together(self):
        """You are in Home with her. Two lines to the same her would get mixed up, so there are no phone calls then;
        while she is there alone the phone works as ever."""
        home = getattr(self.host, "home", None)
        return bool(home and home.visiting)

    def home_changed(self):
        """You went in, or came out again."""
        if self.together and self.active:
            self.host.toggle_call()
        self._send_state()

    # ----- switching on and off -----
    def switch(self, on):
        if on and self.server is None:
            through_tunnel = tunnel_mod.wanted(self.config)
            image = next((p for p in (self.config.get("phone_image"), self.config.get("icon_image"))
                          if p and os.path.exists(p)), "")
            self.server = PhoneServer(self.config, image, on_ready=self._ready.emit,
                                      on_event=self._event.emit, on_audio=self._audio,
                                      behind_tunnel=through_tunnel)
            self.server.start()
            if through_tunnel:
                self.tunnel = tunnel_mod.Tunnel(self.config, on_state=self._tunnel.emit)
                self.tunnel.start()
            self.host.system_line("手机通话：正在打开…")
        elif not on and self.server is not None:
            if self.active:
                self.host.toggle_call()
            self.server.stop()
            self.server = None
            self.by_itself = False
            if self.tunnel:
                self.tunnel.stop()
                self.tunnel = None
            self.host.system_line("手机通话已关闭")
        if self.host.state.get("phone_on") != on:
            self.host.state["phone_on"] = on
            self.host.save_state()

    def quit(self):
        if self.server:
            self.server.stop()
        if self.tunnel:
            self.tunnel.stop()

    # ----- menus -----
    def call_menu(self):
        """The whole right-click menu while you are away on a call: nobody at the computer
        should be changing things, but the call can be ended here once you are home."""
        menu = QMenu()
        label = menu.addAction("正在和手机通话")
        label.setEnabled(False)
        menu.addSeparator()
        menu.addAction("结束手机通话", lambda: self.host.toggle_call() if self.active else None)
        menu.addAction("退出", self.host.quit)
        return menu

    def menu(self, parent=None):
        menu = QMenu("手机通话", parent)
        menu.aboutToShow.connect(lambda m=menu: self._fill_menu(m))
        return menu

    def _fill_menu(self, menu):
        menu.clear()
        act = QAction("开启", menu, checkable=True)
        act.setChecked(self.on)
        act.triggered.connect(self.switch)
        menu.addAction(act)
        if not self.on:
            return
        menu.addAction(f"地址：{self.server.url or '（正在准备…）'}", lambda: self.show_info())
        menu.addAction(f"配对码：{self.server.pin}", lambda: self.show_info())
        if self.tunnel:
            menu.addAction("Cloudflare 隧道：已连上" if self.tunnel.connected
                           else "Cloudflare 隧道：还没连上").setEnabled(False)
        state = ("通话保持中（手机切到后台了）" if self.held else "通话中" if self.active
                 else "手机已连上" if self.server.connected else "手机还没连上")
        menu.addAction(state).setEnabled(False)

    def show_info(self, quietly=False):
        if not self.server:
            return
        self.host.system_line(f"手机通话：在手机上打开 {self.server.url} ，配对码 {self.server.pin}")
        if not quietly:
            self.host.show_history()

    def _on_ready(self, url, note):
        if note:
            self.host.system_line(f"手机通话：{note}")
        quietly, self.by_itself = self.by_itself, False
        if not url:
            self.host.on_status(note or "手机通话没能打开")
            return
        self.show_info(quietly)

    def _on_tunnel(self, state, note):
        if state == "connected":
            self.host.system_line("手机通话：Cloudflare 隧道连上了，不在家也能打电话")
        elif state == "failed":
            self.host.on_status(f"手机通话：{note}")

    # ----- the call -----
    def greeting(self):
        """(prompt, record_as) for when she picks up."""
        dropped = self.host.state.pop("phone_dropped", False)
        if dropped:
            self.host.save_state()
        prompt = "（主人不在电脑旁边，用手机给你打来了电话，想听听你的声音。像接起电话那样自然地打个招呼，"
        if dropped:
            prompt += "上次的电话是信号断掉的，不是谁挂的，可以轻轻提一句，"
        prompt += "可以好奇地问问他在哪儿、在干什么（别自己猜），一两句话就好。）"
        return prompt, "（主人用手机给你打电话）"

    def started(self):
        self.held_since = None
        self.unheard = ""
        self.picking = False
        self._send_state()

    def ended(self):
        """The host hung up (from either side)."""
        self.hold_timer.stop()
        self.held_since = None
        self.until = 0.0
        self._send_state()

    def heard(self, text):
        if self.server:
            self.server.send({"type": "heard", "text": text})

    def said(self, reply_so_far, fresh):
        text = strip_tags(reply_so_far).replace("**", "").strip()
        if self.server and text and self.active:
            self.server.send({"type": "said", "text": text, "fresh": fresh})

    def _send_state(self, note=""):
        if self.server:
            call = "together" if self.together else "held" if self.held else "active" if self.active else "idle"
            self.server.send({"type": "state", "call": call, "note": note})

    def _send_modes(self, name="", state="ready", note=""):
        """The models the page may offer, and which one is on."""
        if self.server:
            modes = self.host.modes
            self.server.send({"type": "modes", "state": state, "note": note, "now": self.config["mode"],
                              "list": [{"name": n, "label": label} for n, label in modes.labels()]})

    def _audio(self, samples):
        if not self.held:  # server thread; the call ignores it when not on a phone call
            self.host.call.feed(samples)

    def _on_event(self, kind, data):
        if kind == "connected":
            self.host.system_line("手机连上了")
            self._send_modes()
            self._send_state()
        elif kind == "disconnected":
            if self.active:
                self._hold()
            else:
                self.host.system_line("手机断开了")
        elif kind == "away":
            if self.active:
                self._hold()
        elif kind == "back":
            if self.held:
                self._resume()
            else:
                self._send_state()
        elif kind == "start":
            if self.together:
                self._send_state()
            elif self.held:
                self._resume()
            elif self.active:
                self._send_state()
            else:
                if self.host.call.active:  # a voice chat at the desk: the phone takes over
                    self.host.toggle_call()
                self.host.toggle_call(remote=True)
        elif kind == "hangup":
            if self.active:
                self.host.toggle_call()
        elif kind == "diag":  # which microphone the phone opened for this call
            line = (f"手机麦克风：{str(data.get('mic', '?'))[:60]}，{data.get('rate')} Hz"
                    f"（麦克风 {data.get('mic_rate') or '?'} Hz，{data.get('state')}）")
            print(f"[phone] {line}")
            self.host.system_line(line)
        elif kind == "playing":
            if int(data.get("id", 0)) == self.clip_id:
                self.host.trace.mark("phone")
        elif kind == "played":
            if int(data.get("id", 0)) == self.clip_id:
                self.until = 0.0
        elif kind == "locked":
            self.host.on_status("手机通话：配对码错了太多次，一小时内不能配对（可能有人在猜）")
        elif kind == "picking":  # the camera is opening: she stops, nothing is missed
            if self.active:
                self.picking = True
                self.host.hush()
        elif kind == "mode":
            if data.get("name") in dict(self.host.modes.labels()):
                self.host.modes.set(data["name"])
        elif kind == "photo":
            self._photo(data.get("data"))

    def _photo(self, data):
        """拍照分享: a photo from the phone, for her to see and talk about."""
        if self.held:  # back from the camera with the photo: no "the line dropped" remark
            self.picking = True
            self._resume()
        self.picking = False
        if not self.active:
            return
        if not vision.enabled(self.config):
            self.server.send({"type": "photo", "ok": False,
                              "note": "Photos are off on the computer (vision: false)"})
            return
        image = phone_photo.picture(data)
        if not image:
            self.server.send({"type": "photo", "ok": False, "note": "That photo couldn't be read"})
            return
        self.host.system_line("主人用手机发来一张照片")
        self.host.send("（发来一张照片）", phone_photo.PROMPT, record_as=phone_photo.RECORD,
                       images=[image])

    def _hold(self):
        if self.held_since is not None:
            return
        self.held_since = time.time()
        self.unheard = strip_tags(self.host.reply_text or "").strip() if self.host.busy() else ""
        self.host.hush()
        self.host.call.pause()
        self.hold_timer.start(HOLD_SECONDS * 1000)
        if self.picking:
            self.host.system_line("主人在手机上拍照，电话先保持着")
        else:
            self.host.system_line(f"手机切到后台了，电话先保持着（{HOLD_SECONDS} 秒内回来就能接着聊）")

    def _resume(self):
        gone = time.time() - self.held_since
        unheard, self.unheard = self.unheard, ""
        self.held_since = None
        self.hold_timer.stop()
        self.host.call.pause()  # nothing half-heard from before
        self._send_state()
        self.host.system_line("手机回来了，接着通话")
        if self.picking:  # back from the camera: the photo (if any) is what comes next
            self.picking = False
            return
        if not unheard and gone < SAY_SOMETHING_AFTER:
            return  # a quick look at another app: just carry on
        missed = f"你刚才正说到「{unheard[:60]}」，他没听完。" if unheard else ""
        self.host.send("", f"（电话刚才断了一下，{int(gone)} 秒后又接上了。{missed}"
                       "像打电话断线又接通那样自然地接一句，一句话就好。）",
                       record_as="（电话断了一下又接上了）", from_user=False)

    def _drop(self):
        if not self.held:
            return
        self.host.state["phone_dropped"] = True
        self.host.save_state()
        self.host.system_line("手机一直没回来，电话断了")
        self.host.toggle_call()

    # ----- her voice on the phone -----
    def play(self, path):
        """Send a clip to the phone. False if it could not be read."""
        import soundfile as sf
        try:
            with open(path, "rb") as f:
                data = f.read()
            seconds = sf.info(path).duration
        except (OSError, RuntimeError) as e:
            print(f"Phone playback failed: {e}")
            return False
        self.clip_id += 1
        self.server.send_clip(self.clip_id, data)
        self.until = time.time() + seconds + 3.0  # unless the phone says "played" sooner
        print(f"[phone] playing {os.path.basename(path)}")
        return True

    def still_playing(self):
        return time.time() < self.until

    def stop_clip(self):
        if self.server and time.time() < self.until:
            self.server.send({"type": "stop"})
        self.until = 0.0
