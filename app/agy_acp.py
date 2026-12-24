"""Antigravity (agy) kept running and spoken to over ACP, the Agent Client Protocol: JSON-RPC, one object a line.
Used where cli_backend.py's one process per reply is too slow or too blind: agy takes pictures only this way, and here
several minds can have conversations of their own at once (home_residents.py), each with its own prompt.

It uses the login of the program and gets nothing to work with: its own tools are left out, every file, command and address
is refused by rule, and whatever it asks permission for is answered with no (agy_pictures.py: but for the pet's own tools)."""
import itertools
import json
import os
import queue
import re
import subprocess
import threading
import time

import cli_backend
from cli_backend import CliError

DENY = ["command(*)", "write_file(*)", "read_file(*)", "read_url(*)", "execute_url(*)", "download_url(*)", "mcp(*)"]
AGENT = "---\nname: pet\ndescription: desktop pet\ntools: []\nexcludeDefaultComponents: true\nmainAgent: true\n---\n{}\n"
SILENCE = 60  # s without a word


class Session:
    def __init__(self, key):
        self.key, self.id, self.lines, self.busy, self.turns = key, "", queue.Queue(), threading.Lock(), 0


class Agy:
    settings = {"permissions": {"allow": [], "deny": DENY}}
    silence = SILENCE
    keep = 12  # ended conversations before they are thrown away together

    def __init__(self, model, effort="low", name="acp", base="你是一个人。照每次给你的【你是谁】来说话和思考，只输出要求的内容。"):
        self.model, self.effort, self.base = model, effort, base
        self.dir = os.path.join(cli_backend.WORK_DIR, f"agy_{name}")
        self.lock, self.proc, self.ids = threading.RLock(), None, itertools.count(1)
        self.tidying = threading.Lock()  # apart from self.lock: throwing away takes a second, and nobody should wait for it
        self.waiting, self.sessions, self.closed = {}, {}, False

    # ----- the process -----
    def _open(self):
        with self.lock:
            if self.closed:
                raise CliError("已经关闭")
            if self.proc and self.proc.alive():
                return
            exe = cli_backend.find("agy")
            if not exe:
                raise CliError("没有安装 agy")
            self.waiting, self.sessions = {}, {}
            os.makedirs(os.path.join(self.dir, ".agents", "agents"), exist_ok=True)
            with open(os.path.join(self.dir, ".agents", "agents", "pet.md"), "w", encoding="utf-8") as f:
                f.write(AGENT.format(self.base))
            self.proc = cli_backend._Process([exe, "--model", self.model, "--effort", self.effort, "--agent", "pet", "--disable-slash-commands",
                                              "--settings", json.dumps(self.settings), "acp"], self.dir)
            threading.Thread(target=self._read, args=(self.proc, self.waiting, self.sessions), daemon=True).start()
            self._call("initialize", {"protocolVersion": 1, "clientCapabilities": {}})

    def _read(self, proc, waiting, sessions):  # of this process; the next one has its own
        while True:
            m = proc.lines.get()
            if m is None:
                for q in list(waiting.values()) + [s.lines for s in list(sessions.values())]:
                    q.put(None)
                return
            if "method" not in m:
                q = waiting.pop(m.get("id"), None)
                if q:
                    q.put(m)
            elif "id" in m:  # it asks for something
                self._write(proc, {"jsonrpc": "2.0", "id": m["id"], **({"result": {"outcome": self._permit(m.get("params") or {})}} if m["method"] == "session/request_permission"
                                                                        else {"error": {"code": -32601, "message": "not available"}})})
            else:
                p = m.get("params") or {}
                s = next((s for s in list(sessions.values()) if s.id == p.get("sessionId")), None)
                if s:
                    s.lines.put(p.get("update") or {})

    def _permit(self, asked):
        """May it? Never."""
        return {"outcome": "cancelled"}

    def _write(self, proc, message):
        with self.lock:
            proc.send(message)

    def _send(self, method, params, answer):
        n = next(self.ids)
        self.waiting[n] = answer
        self._write(self.proc, {"jsonrpc": "2.0", "id": n, "method": method, "params": params})

    def _call(self, method, params):
        q = queue.Queue()
        self._send(method, params, q)
        try:
            return self._result(q.get(timeout=SILENCE))
        except queue.Empty:
            raise CliError("太久没有回应")

    @staticmethod
    def _result(m):
        if m is None:
            raise CliError("程序自己退出了")
        if "error" in m:
            raise CliError(str(m["error"].get("message"))[:200])
        return m.get("result") or {}

    # ----- talking -----
    def begin(self, key, system):
        """A new conversation with a prompt of its own, ready to answer at once."""
        self._open()
        self.end(key)
        s = Session(key)
        made = self._call("session/new", {"cwd": self.dir, "mcpServers": [], "_meta": {"antigravity": {"systemPrompt": {"append": system}}}})
        s.id = made["sessionId"]
        if (made.get("models") or {}).get("currentModelId") != self.model:
            self._call("session/set_model", {"sessionId": s.id, "modelId": self.model})
        self.sessions[key] = s
        return s

    def say(self, key, text, images=()):
        """(its answer, what it took) in the conversation `key`."""
        usage = {}
        out = [piece for _, piece in self.pieces(key, text, images, usage)]
        return "".join(out).strip(), usage

    def pieces(self, key, text, images=(), usage=None, is_current=lambda: True):
        """The same as it comes: (which of its messages, some words). Stops early once is_current() says no."""
        s = self.sessions.get(key)
        if not s:
            raise CliError("没有这个对话")
        with s.busy:
            while not s.lines.empty():
                s.lines.get()
            done = queue.Queue()
            self._send("session/prompt", {"sessionId": s.id, "prompt": [{"type": "text", "text": text}] + [
                {"type": "image", "mimeType": "image/jpeg", "data": i} for i in images]}, done)
            since = time.time()
            while done.empty() or not s.lines.empty():
                if not is_current():
                    return  # end() stops it
                try:
                    u = s.lines.get(timeout=0.05)
                except queue.Empty:
                    if time.time() - since > self.silence:
                        raise CliError("太久没有回应")
                    continue
                if u is None:
                    raise CliError("程序自己退出了")
                since = time.time()
                if u.get("sessionUpdate") == "agent_message_chunk":
                    yield u.get("messageId"), (u.get("content") or {}).get("text") or ""
            r = self._result(done.get())
            s.turns += 1
            if usage is not None:
                usage.update(r.get("usage") or {})

    def once(self, system, text, images=()):
        """One question, one answer, nothing kept."""
        key = object()
        self.begin(key, system)
        try:
            return self.say(key, text, images)
        finally:
            threading.Thread(target=self.end, args=(key,), daemon=True).start()

    def end(self, key):
        """The conversation is over."""
        s = self.sessions.pop(key, None)
        if not s or not re.fullmatch(r"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}", s.id):
            return
        try:
            if self.proc and self.proc.alive():
                self._call("session/close", {"sessionId": s.id})
        except CliError as e:
            print(f"[agy] {e}")
        self._forget(s.id)

    def _forget(self, *ids, now=False):
        """agy keeps every conversation: ours are thrown away, a dozen at a time; after a crash the next time."""
        path = os.path.join(self.dir, "old.txt")
        with self.tidying:
            try:
                with open(path, encoding="utf-8") as f:
                    old = f.read().split()
            except OSError:
                old = []
            old += ids
            if old and (now or len(old) >= self.keep):
                try:
                    subprocess.run([cli_backend.find("agy"), "conversations", "clean", "--yes", *old], capture_output=True, timeout=30,
                                   creationflags=subprocess.CREATE_NO_WINDOW)
                    old = []
                except (OSError, subprocess.SubprocessError) as e:
                    print(f"[agy] {e}")
            with open(path, "w", encoding="utf-8") as f:
                f.write("\n".join(old))

    def close(self):
        for key in list(self.sessions):
            self.end(key)
        self.closed = True
        if self.proc:
            self.proc.kill()
            self._forget(now=True)
