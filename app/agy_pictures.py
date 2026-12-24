"""Replies with pictures in the agy mode (cli_backend.Antigravity).

agy sees a picture only when it comes with your words over ACP (agy_acp.py). One that a tool returns
(看屏幕, the camera) is saved by agy as a file, and the model is told only where. So:

    you sent a picture    -> the whole reply goes over ACP, with her tools as usual
    a tool took a picture -> that round is stopped, and she is asked again over ACP, with the picture and
                             with what she has already done and said

As in cli_backend.py one reply is one fresh conversation, and nothing of it is kept: `agy conversations
clean` leaves the pictures and the words behind in agy's own folder, so that is deleted as well."""
import os
import shutil
import threading

from agy_acp import Agy
from cli_backend import CliError

BASE = "照给你的设定说话，直接回答。"
IDLE = 600  # s after which the program is closed; the next picture starts it again (about 3 s)
KEPT = os.path.join(os.path.expanduser("~"), ".gemini", "antigravity-cli", "brain")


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

    def _forget(self, *ids, now=False):
        super()._forget(*ids, now=now)
        for i in ids:  # checked in end(): the id of a conversation of ours
            shutil.rmtree(os.path.join(KEPT, i), ignore_errors=True)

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
        images, done, said, ask = list(images), [], "", text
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
            for piece in (self._look if images else blind)(system, ask, images, run, wanted):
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

    def _look(self, system, text, images, run, is_current):
        backend, key, last = self.backend, object(), None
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
            finally:
                backend.mcp.run = None
                threading.Thread(target=agy.end, args=(key,)).start()  # not a daemon: quitting waits for the tidying
                if not self.closed:
                    self.timer = threading.Timer(IDLE, agy.rest)
                    self.timer.daemon = True
                    self.timer.start()

    def close(self):
        self.closed = True
        if self.timer:
            self.timer.cancel()
        if self.agy:
            self.agy.close()
