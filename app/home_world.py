"""她的家, the machinery: runs home/main.js (a little Minecraft server only this computer can
reach, her body in it, and the page that shows it) and opens the window onto it.
What it is for, and when, is features/home.py's business."""
import ctypes
import json
import os
import shutil
import subprocess
import sys
import threading
import webbrowser

from PyQt5.QtCore import QObject, pyqtSignal

import browser
from pipe import Pipe
import quiet_window
import taskbar

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODE = os.path.join(ROOT, "home")
DATA = os.path.join(ROOT, "data", "home")
SERVER = os.path.join(DATA, "server")
PROFILE = os.path.join(DATA, "window")  # the browser's, for this window alone
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)
PATIENCE = 20  # seconds the world has to save itself


def memory_left():
    """How many GB Windows still has to give (its page file included): with none of it left the page in the window dies."""
    class Status(ctypes.Structure):
        _fields_ = [("size", ctypes.c_ulong), ("load", ctypes.c_ulong)] + [(n, ctypes.c_ulonglong) for n in "abcdefg"]
    s = Status(size=ctypes.sizeof(Status))
    ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(s))
    return s.d / 2 ** 30


def missing():
    """What has to be installed first, or ""."""
    if not shutil.which("node"):
        return "Node.js 22 或更新的版本"
    if not shutil.which("java"):
        return "Java 17 或更新的版本"
    if not os.path.isdir(os.path.join(CODE, "node_modules", "mineflayer")):
        return "她的家的依赖（运行 setup_home.bat）"
    if not os.path.exists(os.path.join(SERVER, "server.jar")) or not os.path.exists(os.path.join(SERVER, "eula.txt")):
        return "Minecraft 服务器（运行 setup_home.bat）"
    return ""


class World(QObject):
    """start() and quit() may be called at any time; `event` brings what main.js says,
    and {"event": "ended"} when the program is gone."""
    event = pyqtSignal(object)

    def __init__(self):
        super().__init__()
        self.proc = None
        self.pipe = None    # its input (pipe.py)
        self.ending = None  # the one before it, still saving
        self.due = False    # to be started as soon as that one is gone
        self.url = ""       # the window's address, there within a second
        self.up = False     # she is in it
        self.can = []       # what she can do there
        self.where = {}     # and on which planet each of it is

    @property
    def running(self):
        return self.proc is not None and self.proc.poll() is None

    @property
    def ready(self):
        return self.running and self.up

    def start(self):
        if self.running or self.due:
            return
        if self.ending is not None and self.ending.poll() is None:  # both would want the same files and ports
            self.due = True
            return
        self._start()

    def _start(self):
        self.due = False
        self.url, self.up = "", False
        os.makedirs(DATA, exist_ok=True)
        log = os.path.join(DATA, "home.log")
        if os.path.exists(log) and os.path.getsize(log):
            os.replace(log, os.path.join(DATA, "home.1.log"))  # what went wrong the last time is still there to be read
        with open(log, "w", encoding="utf-8") as log:
            self.proc = subprocess.Popen(["node", os.path.join(CODE, "main.js"), SERVER, shutil.which("java")],
                                         stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=log,
                                         cwd=CODE, creationflags=NO_WINDOW, env=dict(os.environ, ATRI_PYTHON=sys.executable))  # (for home/computer.js)
        self.pipe = Pipe(self.proc.stdin)
        threading.Thread(target=self._read, args=(self.proc,), daemon=True).start()

    def _read(self, proc):
        for line in proc.stdout:
            try:
                msg = json.loads(line.decode("utf-8"))
            except ValueError:
                continue
            if proc is not self.proc:
                return
            if msg.get("event") == "page":
                self.url = msg["url"]
            elif msg.get("event") == "ready":
                self.up, self.can, self.where = True, msg["can"], msg.get("where", {})
            self.event.emit(msg)
        if proc is self.proc:
            self.url, self.up = "", False
            self.event.emit({"event": "ended"})

    def send(self, cmd, **more):
        if not self.running:
            return
        if not self.pipe.send(json.dumps(dict(more, cmd=cmd)).encode("utf-8") + b"\n"):
            print("[home] the world does not answer any more: ended")
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(self.proc.pid)], capture_output=True, creationflags=NO_WINDOW)

    def quit(self):
        """The world is saved and everything ends by itself once its input is closed; what hangs is ended by force."""
        self.due = False
        proc, self.proc, self.url, self.up = self.proc, None, "", False
        if proc is not None:
            self.ending = proc
            self.pipe.close()
            threading.Thread(target=self._gone, args=(proc,), daemon=True).start()

    def _gone(self, proc):
        try:
            proc.wait(PATIENCE)
        except subprocess.TimeoutExpired:  # with the Minecraft server it started
            subprocess.run(["taskkill", "/T", "/F", "/PID", str(proc.pid)], capture_output=True, creationflags=NO_WINDOW)
            proc.wait()
        if self.due:
            self._start()


class Window:
    """The window onto the island: Edge (part of Windows) without its bars, with a profile of
    its own, so it never mixes with your browser."""

    def __init__(self):
        self.proc = None

    @property
    def open(self):
        return self.proc is not None and self.proc.poll() is None

    def show(self, url, x, y, width, height, quietly=True):
        if self.open:
            return
        edge = next((p for p in (os.path.join(os.environ.get(v, ""), r"Microsoft\Edge\Application\msedge.exe")
                                 for v in ("ProgramFiles(x86)", "ProgramFiles")) if os.path.exists(p)), None)
        if not edge:
            webbrowser.open(url)
            return
        info = subprocess.STARTUPINFO()
        if quietly:  # do not take the keyboard away from what you are doing
            info.dwFlags |= subprocess.STARTF_USESHOWWINDOW
            info.wShowWindow = 4  # SW_SHOWNOACTIVATE
        browser.end(PROFILE)
        proc = subprocess.Popen(
            [edge, f"--app={url}", f"--user-data-dir={PROFILE}", f"--window-size={width},{height}",
             f"--window-position={x},{y}", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
             "--disable-sync", "--disable-domain-blocking-for-3d-apis", "--hide-crash-restore-bubble", "--disable-background-mode", "--autoplay-policy=no-user-gesture-required",
             "--js-flags=--expose-gc",  # so that what putting up a city leaves behind can be cleared at once (page/worlds.js)
             "--disable-features=msEdgeSidebarV2,Translate,msImplicitSignin"], startupinfo=info)
        self.proc = browser.Browser(proc, PROFILE)
        quiet_window.watch(self.proc)
        taskbar.join(self.proc)

    def close(self):
        if self.open:
            self.proc.terminate()
        self.proc = None
