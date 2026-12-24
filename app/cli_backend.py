"""Her brain through a command-line agent you are signed in to: Claude Code, Codex or
Antigravity (agy). It uses that program's own login, never an API key.

These programs are agents that can run commands and edit files. Here they get none of that:
their own tools are switched off or blocked, and the only useful ones are the pet's (search,
weather, 看屏幕…). Each call comes back to brain.py, which applies its usual checks.

One reply = one fresh conversation. The pet's own history stays the only record, so a
cut-off sentence or a deleted memory is never remembered by the CLI. To answer quickly, the
next process is started ahead of time and waits with the persona already loaded.

    backend = make(config, schemas)
    for piece in backend.stream(system, text, images, run_tool, is_current):
        piece is text, or None where she stopped to use a tool

run_tool(name, args) -> (text, [base64 JPEG]). Raises CliError when the CLI cannot answer."""
import atexit
import json
import os
import queue
import re
import shutil
import subprocess
import threading
import time

from pet_mcp import PetMcp

WORK_DIR = os.path.abspath("data/cli")  # gitignored
AGY_KEPT = os.path.join(os.path.expanduser("~"), ".gemini", "antigravity-cli", "brain")
SILENCE = 120  # s without a word from the CLI before giving up
INFO_MARK = "【当前信息】"  # brain.system_prompt(): what changes every minute starts here
# So that the login is used and never a paid key, and so that a pet started from inside one
# of these agents does not look like part of it.
_DROP_ENV = ("ANTHROPIC_", "OPENAI_API_KEY", "CODEX_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY",
             "CLAUDECODE", "CLAUDE_CODE_", "CLAUDE_AGENT")


class CliError(Exception):
    pass


def find(kind):
    """The CLI's program, or None when it is not installed."""
    path = shutil.which(kind)
    if path:
        return path
    for name in (f"{kind}.exe", f"{kind}.cmd"):
        path = os.path.join(os.path.expanduser("~"), ".local", "bin", name)
        if os.path.exists(path):
            return path
    return None


def forget_agy(exe, ids):
    """Throw away conversations of ours that agy has saved; never the ones you had with it yourself. Its own `clean`
    leaves the words and pictures of each in a folder, so that goes as well."""
    ids = [i for i in ids if re.fullmatch(r"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}", str(i))]
    if ids:
        try:
            subprocess.run([exe, "conversations", "clean", "--yes", *ids], capture_output=True, timeout=30,
                           creationflags=subprocess.CREATE_NO_WINDOW)
        finally:
            forget_folders(ids)


def forget_folders(ids):
    for i in ids:
        shutil.rmtree(os.path.join(AGY_KEPT, i), ignore_errors=True)


def split_prompt(messages):
    """The pet's messages -> (fixed system prompt, this turn as text, its pictures)."""
    fixed, mark, info = messages[0]["content"].partition(INFO_MARK)
    last, images = messages[-1]["content"], list(messages[-1].get("images") or [])
    if isinstance(last, list):  # already in OpenAI form (brain._openai_messages)
        images = [p["image_url"]["url"].partition("base64,")[2] for p in last if p["type"] == "image_url"]
        last = "\n".join(p["text"] for p in last if p["type"] == "text")
    if not mark and len(messages) == 2:  # a plain task: memory, 心事
        return fixed.rstrip(), last, images
    parts = []
    if len(messages) > 2:
        said = "\n".join(("主人：" if m["role"] == "user" else "你：") + m["content"] for m in messages[1:-1])
        parts.append(f"【之前的对话】\n{said}")
    if mark:
        parts.append(mark + info)
    parts.append(f"【现在】直接回复下面这句，不要重复之前说过的话：\n{last}")
    return fixed.rstrip(), "\n\n".join(parts), images


class _Process:
    """A CLI process that speaks one JSON object per line."""
    def __init__(self, cmd, cwd):
        env = {k: v for k, v in os.environ.items() if not k.upper().startswith(_DROP_ENV)}
        self.proc = subprocess.Popen(cmd, cwd=cwd, env=env, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                     stderr=subprocess.PIPE, creationflags=subprocess.CREATE_NO_WINDOW)
        self.lines = queue.Queue()
        self.errors = []
        threading.Thread(target=self._read, daemon=True).start()
        threading.Thread(target=self._read_errors, daemon=True).start()

    def _read(self):
        for line in self.proc.stdout:
            try:
                message = json.loads(line)
            except ValueError:
                continue
            if isinstance(message, dict):
                self.lines.put(message)
        self.lines.put(None)

    def _read_errors(self):
        for line in self.proc.stderr:
            self.errors = self.errors[-20:] + [line.decode("utf-8", "replace").strip()]

    def alive(self):
        return self.proc.poll() is None

    def send(self, message):
        try:
            self.proc.stdin.write((json.dumps(message, ensure_ascii=False) + "\n").encode("utf-8"))
            self.proc.stdin.flush()
        except OSError:
            raise CliError(self.why())

    def why(self):
        time.sleep(0.1)  # let the last error line arrive
        return " ".join(e for e in self.errors if e)[-200:] or "程序自己退出了"

    def next(self, is_current):
        """The next message, or None once this reply is no longer wanted."""
        since = time.time()
        while is_current():
            try:
                message = self.lines.get(timeout=0.1)
            except queue.Empty:
                if time.time() - since > SILENCE:
                    raise CliError("太久没有回应")
                continue
            if message is None:
                raise CliError(self.why())
            return message
        return None

    def kill(self):
        if self.alive():  # with its children: codex.cmd only starts the real program
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(self.proc.pid)], capture_output=True,
                           creationflags=subprocess.CREATE_NO_WINDOW)


class _Backend:
    kind = ""
    on_seen = None  # on_seen(words): what was on the pictures of this reply (only agy tells: agy_pictures.py)

    def __init__(self, exe, model, effort, schemas, side=False):
        self.exe, self.model, self.effort, self.schemas = exe, model, effort, schemas
        self.side = side  # for tasks, each with its own prompt: nothing to keep waiting
        self.dir = os.path.join(WORK_DIR, self.kind + ("_side" if side else ""))
        os.makedirs(self.dir, exist_ok=True)
        self.turn = threading.Lock()   # one reply at a time
        self.guard = threading.Lock()  # around the waiting process
        self.closed = False
        atexit.register(self.close)

    def _write(self, name, text):
        path = os.path.join(self.dir, name)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        return path


class _PerReply(_Backend):
    """One process per reply; the next one is already waiting. Tools go through PetMcp."""
    def __init__(self, *args):
        super().__init__(*args)
        self.spare = None  # (system, process)
        self.mcp = PetMcp(self.offered)

    def offered(self):
        return self.schemas()

    def command(self, system):
        raise NotImplementedError

    def message(self, text, images):
        raise NotImplementedError

    def read(self, message):
        """One output line -> (text, new block?, finished?). Raises CliError on a failure."""
        raise NotImplementedError

    def forget(self, seen):
        """Remove what the CLI itself kept of this conversation."""

    def _start(self, system):
        return _Process(self.command(system), self.dir)

    def warm_up(self, system):
        with self.guard:
            if self.closed or (self.spare and self.spare[0] == system and self.spare[1].alive()):
                return
            old, self.spare = self.spare, (system, self._start(system))
        if old:
            self._discard(old[1])

    def _take(self, system):
        with self.guard:
            spare, self.spare = self.spare, None
        if spare and spare[0] == system and spare[1].alive():
            return spare[1]
        if spare:
            threading.Thread(target=self._discard, args=(spare[1],)).start()
        return self._start(system)

    def _discard(self, process):
        """Stop a waiting process that was never used. agy saves an empty conversation for it."""
        seen = []
        while not process.lines.empty():
            message = process.lines.get()
            seen.append(self._conversation(message or {}))
        process.kill()
        try:
            process.proc.wait(5)
            self.forget({s for s in seen if s})
        except (OSError, subprocess.SubprocessError) as e:
            print(f"[cli] {e}")

    @staticmethod
    def _conversation(message):
        return message.get("conversation_id") or message.get("init", {}).get("conversation_id")

    def stream(self, system, text, images, run_tool, is_current):
        with self.turn:
            process, seen, said = self._take(system), [], False
            self.mcp.run = run_tool
            try:
                process.send(self.message(text, images))
                while True:
                    message = process.next(is_current)
                    if message is None:
                        return
                    seen.append(self._conversation(message))
                    piece, fresh, finished = self.read(message)
                    if fresh and said:
                        yield None
                    if piece:
                        said = True
                        yield piece
                    if finished:
                        return
            finally:
                self.mcp.run = None
                threading.Thread(target=self._after, args=(process, seen, system)).start()  # not a daemon: quitting waits for the tidying

    def _after(self, process, seen, system):
        process.kill()
        try:
            process.proc.wait(5)
            self.forget({s for s in seen if s})
            if not self.side:
                self.warm_up(system)
        except (OSError, subprocess.SubprocessError) as e:
            print(f"[cli] {e}")

    def close(self):
        with self.guard:
            self.closed = True
            spare, self.spare = self.spare, None
        if spare:
            self._discard(spare[1])
        self.mcp.close()
        atexit.unregister(self.close)


class ClaudeCode(_PerReply):
    kind = "claude"

    def command(self, system):
        prompt = self._write("system.md", system)
        servers = self._write("mcp.json", json.dumps({"mcpServers": {
            "pet": {"type": "http", "url": self.mcp.url, "headers": self.mcp.headers}}}))
        return [self.exe, "-p", "--input-format", "stream-json", "--output-format", "stream-json",
                "--verbose", "--include-partial-messages", "--model", self.model, "--effort", self.effort,
                "--tools", "", "--allowedTools", "mcp__pet", "--mcp-config", servers, "--strict-mcp-config",
                "--setting-sources", "", "--disable-slash-commands", "--no-session-persistence",
                "--system-prompt-file", prompt]

    def message(self, text, images):
        content = [{"type": "text", "text": text}] + [
            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": i}} for i in images]
        return {"type": "user", "message": {"role": "user", "content": content}, "parent_tool_use_id": None}

    def read(self, message):
        if message.get("type") == "stream_event":
            event = message.get("event", {})
            fresh = (event.get("type") == "content_block_start"
                     and event.get("content_block", {}).get("type") == "text")
            delta = event.get("delta", {})
            return (delta.get("text", "") if delta.get("type") == "text_delta" else ""), fresh, False
        if message.get("type") == "result":
            if message.get("is_error") or message.get("subtype") != "success":
                raise CliError(str(message.get("result") or message.get("subtype"))[:200])
            return "", False, True
        return "", False, False


class Antigravity(_PerReply):
    """This way agy takes only text, and of a picture from a tool it sees no more than a file name.
    Replies with pictures therefore go another way: agy_pictures.py."""
    kind = "agy"
    # Its own tools are left out of the agent file; these rules refuse them as well.
    SETTINGS = {"permissions": {"allow": ["mcp(pet/*)"], "deny": [
        "command(*)", "write_file(*)", "read_file(*)", "read_url(*)", "execute_url(*)", "download_url(*)"]}}

    def __init__(self, *args):
        super().__init__(*args)
        import agy_pictures  # here: it needs this module
        self.eyes = agy_pictures.Eyes(self)

    def stream(self, system, text, images, run_tool, is_current):
        return self.eyes.stream(super().stream, system, text, images, run_tool, is_current)

    def close(self):
        super().close()
        self.eyes.close()

    def servers(self):
        """The pet's tools for agy's mcp_config.json. "eager": offered to the model directly, instead
        of through files it would have to read."""
        eager = {s["function"]["name"]: {"eager": True} for s in self.offered()}
        return json.dumps({"mcpServers": {
            "pet": {"serverUrl": self.mcp.url, "headers": self.mcp.headers, "tools": eager}}})

    def command(self, system):
        self._write(".agents/agents/pet.md", "---\nname: pet\ndescription: desktop pet\ntools: []\n"
                    f"excludeDefaultComponents: true\nmainAgent: true\n---\n{system}\n")
        self._write(".agents/mcp_config.json", self.servers())
        return [self.exe, "--input-format", "stream-json", "--output-format", "stream-json",
                "--model", self.model, "--effort", self.effort, "--agent", "pet", "--no-server",
                "--disable-slash-commands", "--settings", json.dumps(self.SETTINGS)]

    def message(self, text, images):
        return {"event": "user", "message": {"content": text}}

    def read(self, message):
        if message.get("event") == "step_update":
            step = message.get("step_update", {})
            if step.get("step_type") != "agent_response":
                return "", False, False
            fresh = step.get("step_index") != getattr(self, "_step", None)
            self._step = step.get("step_index")
            return step.get("text_delta") or "", fresh, False
        if message.get("event") == "result":
            result = message.get("result", {})
            if result.get("status") != "SUCCESS":
                raise CliError(str(result.get("error") or result.get("status"))[:200])
            return "", False, True
        return "", False, False

    def forget(self, seen):
        forget_agy(self.exe, seen)


class Codex(_Backend):
    """codex app-server: one process for all replies, a new unsaved thread for each."""
    kind = "codex"
    OFF = ("shell_tool", "unified_exec", "apps", "plugins", "remote_plugin", "multi_agent", "browser_use",
           "browser_use_external", "computer_use", "in_app_browser", "image_generation", "hooks", "goals",
           "view_image", "sleep_tool", "tool_suggest", "skill_mcp_dependency_install", "workspace_dependencies")
    RULE = "\n\n（工具只用上面提到的那些；不要启动子代理，不要改文件。）"

    def __init__(self, *args):
        super().__init__(*args)
        self.process, self.number, self.settings = None, 0, {}

    def _send(self, method, params):
        self.number += 1
        self.process.send({"id": self.number, "method": method, "params": params})
        return self.number

    def _call(self, method, params, is_current=lambda: True):
        number = self._send(method, params)
        while True:
            message = self.process.next(is_current)
            if message is None:
                return None
            if message.get("id") == number and "method" not in message:
                if "error" in message:
                    raise CliError(str(message["error"].get("message"))[:200])
                return message["result"]

    def _open(self):
        if self.process and self.process.alive():
            return
        off = [part for name in self.OFF for part in ("--disable", name)]
        self.process = _Process([self.exe, "app-server"] + off, self.dir)
        self._call("initialize", {"clientInfo": {"name": "atri_pet", "title": "ATRI", "version": "1"},
                                  "capabilities": {"experimentalApi": True}})
        self.process.send({"method": "initialized"})
        self.settings = {"project_doc_max_bytes": 0, "web_search": "disabled", "include_environment_context": False,
                         "skills": {"include_instructions": False, "bundled": {"enabled": False}}}
        yours = (self._call("config/read", {"includeLayers": False}) or {}).get("config", {})
        for name in yours.get("mcp_servers") or {}:  # your own MCP servers are not for her
            self.settings[f"mcp_servers.{name}.enabled"] = False

    def warm_up(self, system):
        with self.turn:
            if not self.closed:
                self._open()

    def stream(self, system, text, images, run_tool, is_current):
        with self.turn:
            self._open()
            tools = [{"type": "function", "name": f["name"], "description": f.get("description", ""),
                      "inputSchema": f.get("parameters") or {"type": "object", "properties": {}}}
                     for f in (s["function"] for s in self.schemas())]
            thread = self._call("thread/start", {
                "model": self.model, "baseInstructions": system + self.RULE, "ephemeral": True,
                "sandbox": "read-only", "approvalPolicy": "never", "cwd": self.dir, "environments": [],
                "config": self.settings, "dynamicTools": tools}, is_current)
            if thread is None:
                return
            thread = thread["thread"]["id"]
            self._send("turn/start", {"threadId": thread, "effort": self.effort, "input":
                       [{"type": "text", "text": text}]
                       + [{"type": "image", "url": f"data:image/jpeg;base64,{i}"} for i in images]})
            turn = item = None
            finished = False
            try:
                while True:
                    message = self.process.next(is_current)
                    if message is None:
                        return
                    method, params = message.get("method"), message.get("params") or {}
                    if method is None:
                        if "error" in message:
                            raise CliError(str(message["error"].get("message"))[:200])
                        continue
                    if params.get("threadId", thread) != thread:
                        continue  # the tail of a reply that was cut off
                    if "id" in message:
                        self._answer(message, run_tool)
                    elif method == "turn/started":
                        turn = params["turn"]["id"]
                    elif method == "item/agentMessage/delta":
                        if item not in (None, params["itemId"]):
                            yield None
                        item = params["itemId"]
                        yield params["delta"]
                    elif method == "turn/completed":
                        finished = True
                        if params["turn"]["status"] == "failed":
                            raise CliError(str((params["turn"].get("error") or {}).get("message"))[:200])
                        return
            finally:
                if not finished:
                    self._stop(thread, turn)

    def _stop(self, thread, turn):
        try:
            if turn:
                self._send("turn/interrupt", {"threadId": thread, "turnId": turn})
            else:  # it had not started yet, so there is nothing to name: start over next time
                self.process.kill()
        except CliError:
            pass

    def _answer(self, message, run_tool):
        if message["method"] != "item/tool/call":  # an approval or a question: never
            self.process.send({"id": message["id"], "error": {"code": -32601, "message": "not available"}})
            return
        args = message["params"].get("arguments") or {}
        text, images = run_tool(message["params"]["tool"], args if isinstance(args, dict) else {})
        self.process.send({"id": message["id"], "result": {"success": True, "contentItems":
                           [{"type": "inputText", "text": text}]
                           + [{"type": "inputImage", "imageUrl": f"data:image/jpeg;base64,{i}"} for i in images]}})

    def close(self):
        self.closed = True
        if self.process:
            self.process.kill()
        atexit.unregister(self.close)


KINDS = {c.kind: c for c in (ClaudeCode, Codex, Antigravity)}


def make(config, schemas, side=False):
    """The backend of the current mode (its `cli:` setting), or None."""
    kind = config.get("cli")
    if not kind:
        return None
    exe = find(kind) if kind in KINDS else None
    if not exe:
        print(f"[cli] {kind} is not installed")
        return None
    return KINDS[kind](exe, config["cli_model"], config.get("cli_effort", "low"), schemas, side)
