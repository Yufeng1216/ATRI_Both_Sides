"""模式: which model she thinks with (`modes` in config.yaml), and changing it.

One way in for everybody: the right-click menu and the phone page call Modes.set(name), and
she changes it herself, when you ask, with the switch_model tool (ask()). Modes.changed tells
the menu and the phone where it stands: "switching", "ready" or "failed".

The host (the AtriPet controller) is used through: engine, generating, state, save_state(),
system_line(text), note(text), on_status(text)."""
import re
import threading
import time

import requests
from PyQt5.QtCore import QObject, pyqtSignal

import cli_backend
from brain import cloud_api_key

TOOL = "switch_model"
WAIT = 120  # s for a reply that is still being written


def settings_of(config, name):
    """(mode name, its settings); an unknown name gives "high"."""
    modes = config.get("modes") or {}
    name = name if name in modes else "high"
    settings = {"api": "ollama", "chat_url": config["ollama_url"], "cli": ""}
    settings.update(modes.get(name) or {})
    settings.setdefault("label", name)
    return name, settings


def _plain(text):
    return re.sub(r"[\s\-_.:：（）()]|模型|模式", "", str(text or "")).lower()


def find(config, asked):
    """The mode meant by `asked` (a name, a label, or part of one), or None if unclear."""
    asked = _plain(asked)
    if not asked:
        return None
    names = {}
    for name in config.get("modes") or {}:
        s = settings_of(config, name)[1]
        names[name] = [_plain(n) for n in (name, s["label"], s.get("cli_model"), s.get("chat_model")
                                           if not s.get("cli") else "") if n]
    exact = [n for n, known in names.items() if asked in known]
    found = exact or [n for n, known in names.items() if any(asked in k or k in asked for k in known)]
    return found[0] if len(found) == 1 else None


class Modes(QObject):
    changed = pyqtSignal(str, str, str)  # mode name, "switching" / "ready" / "failed", message
    _asked = pyqtSignal(str)             # from her tool's thread
    _done = pyqtSignal(int, str, str)    # from the switching thread: which switch, name, problem

    def __init__(self, host, config):
        super().__init__()
        self.host, self.config = host, config
        self.loaded = config["mode"]  # what the engine really runs
        self.number = 0               # the newest switch; older ones give up
        self.lock = threading.Lock()  # one engine change at a time
        self._asked.connect(self.set)
        self._done.connect(self._finished)

    def labels(self):
        return [(name, settings_of(self.config, name)[1]["label"]) for name in self.config.get("modes") or {}]

    def label(self, name=None):
        return settings_of(self.config, name or self.config["mode"])[1]["label"]

    def context(self):
        return f"你现在用的模型是「{self.label()}」（主人问起才说）。"

    # ----- changing it -----
    def set(self, name):
        """Change to a mode, from the GUI thread. The engine follows once she is done talking."""
        name, settings = settings_of(self.config, name)
        if name == self.config["mode"]:
            self.changed.emit(name, "ready", "")  # e.g. puts the menu's tick back
            return
        self.number += 1
        self._remember(name)
        self.host.system_line(f"切换到 {settings['label']}（{settings.get('cli_model') or settings.get('chat_model')}）")
        self.host.note(f"切换到 {settings['label']}…")
        self.changed.emit(name, "switching", "")
        threading.Thread(target=self._switch, args=(self.number, name, settings), daemon=True).start()

    def _remember(self, name):
        self.config["mode"] = self.host.state["mode"] = name
        self.host.save_state()

    def _switch(self, number, name, settings):
        problem = self.problem(settings)
        if not problem:
            until = time.time() + WAIT
            while self.host.generating and number == self.number and time.time() < until:
                time.sleep(0.2)
            with self.lock:
                if number != self.number:
                    return
                if name != self.loaded:
                    self.host.engine.set_mode(settings)
                    self.loaded = name
                    self.host.engine.warm_up()
        self._done.emit(number, name, problem)

    def _finished(self, number, name, problem):
        if number != self.number:
            return
        if problem:
            self._remember(self.loaded)
            self.host.on_status(problem)
            self.changed.emit(self.loaded, "failed", problem)
        else:
            self.host.note(f"{self.label(name)} 准备好啦~")
            self.changed.emit(name, "ready", "")

    def problem(self, settings):
        """Why this mode cannot be used here, or ""."""
        if settings.get("cli"):
            if not cli_backend.find(settings["cli"]):
                return f"没找到命令行程序 {settings['cli']}：先安装并登录"
        elif settings.get("api") == "openai":
            if not cloud_api_key(self.config):
                return ("还没有云端 API key：在 config.yaml 里填 cloud_api_key，"
                        "或用 cloud_api_key_file 指向存 key 的文本文件")
        else:
            model = settings.get("chat_model", "")
            try:
                shown = requests.post(self.config["ollama_url"].replace("/api/chat", "/api/show"),
                                      json={"model": model}, timeout=(5, 20))
            except requests.RequestException:
                return ""  # Ollama not reachable: let the normal error show later
            if shown.status_code != 200:
                modelfile = "ollama/ATRI-lite.Modelfile" if "lite" in model.lower() else "ollama/ATRI.Modelfile"
                return f"还没安装 {model}，先运行：ollama create {model.split(':')[0]} -f {modelfile}"
        return ""

    # ----- her own tool -----
    def schema(self):
        return {"type": "function", "function": {
            "name": TOOL,
            "description": ("换掉你自己用的模型（换一个大脑，你还是你）。只有主人让你换模型、换模式时才用；"
                            "语音识别可能把名字听错，选读音最接近的；主人没说换成哪个就先问他，不要自己挑。"),
            "parameters": {"type": "object", "properties": {
                "model": {"type": "string", "enum": [label for _, label in self.labels()], "description": "换成哪个"}},
                "required": ["model"]}}}

    def ask(self, wanted):
        """The tool itself, in its own thread: what to tell her."""
        name = find(self.config, wanted)
        choices = "、".join(label for _, label in self.labels())
        if not name:
            return f"不确定是哪个模型。可以换的有：{choices}。问问主人要哪个。"
        if name == self.config["mode"]:
            return f"现在用的就是 {self.label(name)}，不用换。"
        problem = self.problem(settings_of(self.config, name)[1])
        if problem:
            return f"没换成：{problem}。照实告诉主人。"
        self._asked.emit(name)
        return f"好了，你说完这句话就会换成 {self.label(name)}。用一句话告诉主人。"
