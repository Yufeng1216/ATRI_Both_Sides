"""Replies with pictures in the agy mode (cli_backend.Antigravity).

agy sees a picture only when it comes with your words over ACP (agy_acp.py). One that a tool returns
(看屏幕, the camera) is saved by agy as a file, and the model is told only where. So:

    you sent a picture    -> the whole reply goes over ACP, with her tools as usual
    a tool took a picture -> that round is stopped, and she is asked again over ACP, with the picture and
                             with what she has already done and said

As in cli_backend.py one reply is one fresh conversation. Once she has answered she writes down in a few
words what was on the picture (picture_notes.py), and then agy's copy of it is deleted."""
import os
import threading

import picture_notes

from agy_acp import Agy
from cli_backend import CliError

BASE = "照给你的设定说话，直接回答。"
IDLE = 600  # s after which the program is closed; the next picture starts it again (about 3 s)


class Seeing(Agy):
    """agy over ACP with the pet's own tools, and only those."""
    silence = 120  # a tool may take its time (操作电脑)
    keep = 1       # pictures of your screen: thrown away at once

    def __init__(self, backend):
        super().__init__(backend.model, backend.effort, "pictures" + ("_side" if backend.side else ""), BASE)
        self.backend, self.settings, self.servers = backend, backend.SETTINGS, None

    def _open(self):
        servers = self.backend.servers()
        with self.lock:
            if servers != self.servers and self.proc:  # other tools than when it was started (she is in Home)
                self.proc.kill()
                self.proc = None
            self.servers = servers
            os.makedirs(os.path.join(self.dir, ".agents"), exist_ok=True)
            with open(os.path.join(self.dir, ".agents", "mcp_config.json"), "w", encoding="utf-8") as f:
                f.write(servers)
            super()._open()

    def _permit(self, asked):
        """Yes to exactly her own tools; brain.py still checks each call."""
        name = (asked.get("toolCall") or {}).get("name")
        yes = next((o.get("optionId") for o in asked.get("options") or [] if o.get("kind") == "allow_once"), None)
        if yes and name in {f"mcp_pet_{s['function']['name']}" for s in self.backend.offered()}:
            return {"outcome": "selected", "optionId": yes}
        return super()._permit(asked)

    def rest(self):
        with self.lock:
            if self.proc and not self.sessions:
                self.proc.kill()
                self.proc = None


class Eyes:
    def __init__(self, backend):
        self.backend, self.agy, self.timer, self.closed = backend, None, None, False

    def stream(self, blind, system, text, images, run_tool, is_current):
        """blind: the ordinary way, for as long as there is no picture."""
        images, done, said, ask, on_seen = list(images), [], "", text, self.backend.on_seen
        while True:
            new, running = [], []

            def run(name, args):
                running.append(name)
                try:
                    words, found = run_tool(name, args)
                    done.append(f"{name}：{words}")
                    new.extend(found)
                    return words, []
                finally:
                    running.remove(name)

            def wanted():  # not in the middle of another tool
                return is_current() and (not new or bool(running))

            fresh = bool(said)
            for piece in (self._look(system, ask, images, run, wanted, on_seen, new) if images else blind(system, ask, images, run, wanted)):
                if new:
                    break  # said without having seen it
                if fresh and piece:
                    yield None
                fresh = False
                said += piece or ""
                yield piece
            if not new or not is_current():
                return
            images += new
            ask = text + "\n\n【你为这句话已经做了】\n" + "\n".join(done) + "\n（看到的画面就是附上的图片，不用再看一次。）"
            if said:
                ask += f"\n【你已经说出口的】{said}\n（接着往下说，不要重复。）"

    def _look(self, system, text, images, run, is_current, on_seen, new):
        backend, key, last, whole = self.backend, object(), None, False
        with backend.turn:
            if self.closed:
                raise CliError("已经关闭")
            if self.timer:
                self.timer.cancel()
            if self.agy is None:
                self.agy = Seeing(backend)
            agy = self.agy
            backend.mcp.run = run
            try:
                agy.begin(key, system)
                for message, piece in agy.pieces(key, text, images, is_current=is_current):
                    if last not in (None, message):
                        yield None
                    last = message
                    if piece:
                        yield piece
                whole = is_current()
            finally:
                backend.mcp.run = None
                threading.Thread(target=self._after, args=(agy, key, whole, images, on_seen if not new else None)).start()  # not a daemon: quitting waits for the tidying
                if not self.closed:
                    self.timer = threading.Timer(IDLE, agy.rest)
                    self.timer.daemon = True
                    self.timer.start()

    def _after(self, agy, key, whole, images, on_seen):
        """In words what she saw, then away with it. She was cut off: asked anew, as that answer may still be running."""
        try:
            if on_seen and not self.closed and key in agy.sessions:
                words, _ = agy.say(key, picture_notes.ASK) if whole else agy.once("", picture_notes.ASK, images)
                if words:
                    on_seen(words)
        except (CliError, OSError) as e:
            print(f"[agy] {e}")
        finally:
            agy.end(key)

    def close(self):
        self.closed = True
        if self.timer:
            self.timer.cancel()
        if self.agy:
            self.agy.close()
