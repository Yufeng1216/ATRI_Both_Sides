"""ATRI on the desktop: a transparent Live2D window; click her to open the chat panel.

This file holds her window (AtriWidget) and the controller (Atri) that wires the parts
together; the parts live in their own modules:
    brain.py         the chat model, memory, tools        voice.py      her voice (TTS)
    playback.py      playing her clips (speakers / phone)  ears.py       voice input
    voice_chat.py    语音聊天 and 手机通话 on the desktop       call.py       the call's listening
    phone_call.py    the phone's side of a call            menus.py      right-click and tray menus
    features/        things she does on her own (陪伴)      widgets.py    bubble, input bar, history"""

import json
import os
import random
import re
import sys
import threading
import time
import traceback

for _out in (sys.stdout, sys.stderr):  # her log (app/launch.pyw) takes every character there is
    if hasattr(_out, "reconfigure"):
        _out.reconfigure(encoding="utf-8", errors="replace")

os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # the project folder


def _relaunch_in_project_venv():
    """Started with another Python (double-click, an IDE's interpreter, conda)? The
    dependencies only live in ./venv, so run this script again with that Python."""
    venv_dir = os.path.abspath("venv")
    venv_python = os.path.join(venv_dir, "Scripts", "python.exe")
    if not os.path.isfile(venv_python):
        return
    if os.path.normcase(os.path.abspath(sys.prefix)) == os.path.normcase(venv_dir):
        return
    import subprocess
    print(f"Not running in the project venv ({sys.executable}); restarting with {venv_python}")
    sys.exit(subprocess.call([venv_python, os.path.abspath(__file__), *sys.argv[1:]]))


_relaunch_in_project_venv()

if sys.stdout is None or sys.stderr is None:
    # Started with pythonw.exe itself, not by launch.pyw: no console, so keep the output in a log.
    os.makedirs("data", exist_ok=True)
    _log = open(os.path.join("data", "gui.log"), "w", encoding="utf-8", buffering=1)
    sys.stdout = sys.stdout or _log
    sys.stderr = sys.stderr or _log

# --cpu:     render with Mesa llvmpipe (software OpenGL shipped with PyQt5), no GPU at all.
# --preview: no LLM, no voice; just ATRI and the expression/action preview panel.
CPU_RENDER = "--cpu" in sys.argv
PREVIEW_ONLY = "--preview" in sys.argv


def _use_software_opengl():
    """Load PyQt5's Mesa build as opengl32.dll before Qt or Live2D do.

    Windows reuses an already-loaded module with the same name, so every later
    LoadLibrary("opengl32.dll") in this process gets the CPU renderer.
    """
    import ctypes
    import shutil
    import tempfile
    import PyQt5
    src = os.path.join(os.path.dirname(PyQt5.__file__), "Qt5", "bin", "opengl32sw.dll")
    folder = os.path.join(tempfile.gettempdir(), "atri_softgl")
    dst = os.path.join(folder, "opengl32.dll")
    os.makedirs(folder, exist_ok=True)
    if not os.path.exists(dst) or os.path.getsize(dst) != os.path.getsize(src):
        shutil.copyfile(src, dst)
    os.environ["QT_OPENGL"] = "desktop"
    os.environ["GALLIUM_DRIVER"] = "llvmpipe"
    os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
    ctypes.WinDLL(dst)


if CPU_RENDER:
    _use_software_opengl()

import moved  # before Qt
import yaml
import live2d.v3 as live2d
from live2d.v3 import StandardParams
from live2d.utils.lipsync import WavHandler
from PyQt5.QtCore import Qt, QTimer, QPoint, QRect, QObject, pyqtSignal
from PyQt5.QtGui import QCursor, QIcon, QSurfaceFormat
from PyQt5.QtWidgets import (
    QApplication, QInputDialog, QLabel, QOpenGLWidget,
)

import modes
from at_desk import AtDesk
from brain import ChatEngine, strip_tags
import selfcheck
from call import Call
import dictation
import hands
from latency import Trace
from memory_view import MemoryView
from menus import Menus
from phone_call import PhoneCall
from playback import Playback
from voice_chat import VoiceChat
from form import Form
from features import Browse, CameraGlance, Floor, Home, IdleTalk, Peek, RunnerPlay, Thoughts
from ears import Ears
from heartbeat import Heartbeat
from companion import Mood, anniversaries_today, anniversary_prompt, parse_anniversaries
from motions import OUTFIT_TAG_PREFIX, Animator
import motions
import outfits
from outfits import OutfitRenderer
import reactions
from smoke import SmokeCloud
from stand_in import StandIn
from status import Status
from subtitles import Subtitles
import taskbar
import safe_file
import silence
from voice import Voice
from widgets import (
    FloatingText, HistoryWindow, Hotkeys, InputBar, PreviewPanel, SpeechBubble, VoiceIsland,
)

LIVE2D_DIRECTORY = os.path.join("assets", "live2d")
FEET_CENTER_X = 0.545  # where her feet are, as a fraction of her window's width

# Icon path used before the assets/ reorganization; keeps old config.yaml files working.
LEGACY_ASSET_PATHS = {"icon_image/": "assets/icons/"}

DEFAULTS = {
    "chat_url": None,
    "chat_model": "ATRI:latest",
    "num_ctx": 8192,
    "num_predict": 512,
    "keep_alive": "30m",
    "history_max_messages": 30,
    "history_file": "data/history.json",
    "state_file": "data/state.json",
    "memory_file": "data/memory.md",
    "memory_every": 8,
    "persona_file": "personas/persona.md",
    "user_name": "主人",
    "chat_robot_name": "ATRI",
    "window_name": "ATRI",
    "icon_image": "assets/icons/atri.ico",
    # 手机通话 (phone_call.py): see config.example.yaml
    "phone_port": 8765,
    "phone_image": "assets/icons/1.jpg",  # her picture on the phone page (the chibi one)
    "phone_icon": "assets/icons/duo_phone.png",  # the page on the phone's home screen
    "phone_host": "",
    "phone_tunnel_credentials": "",
    "phone_tunnel_token_file": "",
    "avatar_tall": 388,  # how tall her window is as Live2D, until the wheel changes it; the 3D one follows (body3d/avatar.py: HIGH)
    "lip_sync_strength": 2.5,
    "tts_enabled": True,
    "greet_on_start": True,
    # 开场问题: she asks this at start-up and only chats once an answer contains one of
    # start_answers (typed or spoken); three wrong answers and she quits. Until then
    # nothing connects to a model. Empty question = off.
    "start_question": "",
    "start_answers": [],
    "idle_chat_enabled": True,
    "idle_min_minutes": 3,
    "idle_max_minutes": 8,
    "idle_max_in_a_row": 3,
    "idle_animations": True,
    "auto_pajamas": True,
    "mode": "high",
    "anniversaries": [],     # [{date: "12-16", name: 主人的生日}]; editable in 陪伴 → 纪念日
    "watch_windows": False,  # 允许她偷偷窥屏: read the foreground window title (local only)
    "hotkeys": {"翻译": "Ctrl+Alt+T", "解释": "Ctrl+Alt+E", "voice": "Ctrl+Alt+V", "看屏幕": "Ctrl+Alt+S"},
    # Performance modes: each picks a model, a persona and how much context to keep.
    "modes": {
        "high": {"label": "高性能", "chat_model": "ATRI:latest", "persona_file": "personas/persona.md",
                 "num_ctx": 8192, "history_max_messages": 30},
        "low": {"label": "低性能", "chat_model": "ATRI-lite:latest", "persona_file": "personas/persona_lite.md",
                "num_ctx": 4096, "history_max_messages": 16},
        "cloud": {"label": "DeepSeek Flash 4", "api": "openai", "chat_model": "deepseek-flash",
                  "chat_url": "https://api.deepseek.com/chat/completions",
                  "persona_file": "personas/persona.md", "history_max_messages": 30},
    },
}

def _migrate_asset_path(path):
    if not isinstance(path, str):
        return path
    normalized = path.replace("\\", "/")
    for old, new in LEGACY_ASSET_PATHS.items():
        if normalized.startswith(old):
            return new + normalized[len(old):]
    return path


def load_config():
    with open("config.yaml", "r", encoding="utf-8") as file:
        config = yaml.safe_load(file) or {}
    if "icon_image" in config:
        config["icon_image"] = _migrate_asset_path(config["icon_image"])
    merged = dict(DEFAULTS)
    merged.update({k: v for k, v in config.items() if v is not None})
    if not merged["chat_url"]:
        old = config.get("dialog_url", "http://localhost:11434/api/generate")
        merged["chat_url"] = old.replace("/api/generate", "/api/chat")
    merged["ollama_url"] = merged["chat_url"]  # the local server, whatever mode is active
    return merged


config = load_config()


# Apply the saved mode before anything reads the model or persona settings.
try:
    with open(config["state_file"], "r", encoding="utf-8") as _f:
        _saved_mode = json.load(_f).get("mode")
except (OSError, ValueError):
    _saved_mode = None
config["mode"], _settings = modes.settings_of(config, _saved_mode or config.get("mode", "high"))
config.update(_settings)
if PREVIEW_ONLY:
    config.update(tts_enabled=False, greet_on_start=False, idle_chat_enabled=False,
                  idle_animations=False, avatar_tall=1013)


# 剪贴板助手: what each task asks her to do with the copied text.
CLIP_TASKS = {
    "翻译": "把它完整地翻译成{target}，给出译文",
    "解释": "用简单易懂的话解释它在说什么（如果是代码，就讲讲它做了什么）",
    "总结": "用三四句话总结要点",
    "润色": "把它润色得更通顺自然，给出改好的版本",
}


class Bridge(QObject):
    """Carries events from worker threads to the GUI thread."""
    llm_event = pyqtSignal(int, str, object)       # gen_id, kind, args tuple
    audio_ready = pyqtSignal(int, str, str, object)  # gen_id, path, expression, actions
    status = pyqtSignal(str)
    status_note = pyqtSignal(str)  # short bubble message, not an error
    voice_level = pyqtSignal(float)
    voice_state = pyqtSignal(str)  # listening / thinking / idle
    voice_text = pyqtSignal(str)
    call_level = pyqtSignal(float)
    call_speech = pyqtSignal()  # you started talking during a call
    call_text = pyqtSignal(str)


# ---------------------------------------------------------------- her Live2D window# Where things are on the model, as fractions of the window (measured from renders).
def body_region(fx, fy):
    if fy < 0.17:
        return "head"
    if fy < 0.28 and 0.36 < fx < 0.64:
        return "face"
    if 0.44 < fy < 0.62 and (fx < 0.32 or fx > 0.68):
        return "hand"
    if 0.54 < fy < 0.70 and 0.40 < fx < 0.64:
        return "private"  # the front of her skirt
    if fy > 0.84:
        return "feet"
    if fy > 0.68:
        return "legs"
    return "body"


class AtriWidget(QOpenGLWidget):
    clicked = pyqtSignal()
    double_clicked = pyqtSignal(str)  # body region
    stroked = pyqtSignal()             # mouse rubbed back and forth over her head
    menu_requested = pyqtSignal(QPoint)
    moved = pyqtSignal()
    arrived = pyqtSignal()             # her 3D body has been read and could be shown
    SHAPE = 0.75                       # the width of the Live2D window as a share of its height
    broken = pyqtSignal(str)           # her 3D body cannot be shown (form.py puts her back)

    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setWindowTitle(config["window_name"])
        self.setWindowIcon(QIcon(config["icon_image"]))
        self.resize(round(int(config["avatar_tall"]) * self.SHAPE), int(config["avatar_tall"]))

        self.model = None
        self.wav = WavHandler()
        self.lip_sync = float(config["lip_sync_strength"])
        self.anim = Animator()
        self.outfit = OutfitRenderer()
        self.flat = self.anim, self.outfit  # how she moves and what she wears as Live2D
        self.solid = None  # her 3D body (body3d/avatar.py) while she has that form (form.py)
        self.veiled = False  # the 3D body is still being read: Live2D is seen meanwhile
        self._gone, self._last_frame = [], None  # bodies to be cleared away with the GL context at hand
        self.feet_x = FEET_CENTER_X
        self._plain = None  # how wide and high her window is by itself, while there is room for two in it
        self.blank, self.stand_in = False, None  # her window is empty for the moment it changes its size (stand_in.py)
        self._size = None  # (height given by _fit, how much larger than in the settings)
        self.setMouseTracking(True)
        self._rub_dir = 0
        self._rub_x = None
        self._rub_turns = []

        self._press_global = None
        self._press_window = None
        self._dragged = False
        self._shake_anchor, self._shake_dir, self._shake_turns = QPoint(), (0, 0), []
        self._click_timer = QTimer(self)
        self._click_timer.setSingleShot(True)
        self._click_timer.timeout.connect(self.clicked.emit)

        self._frame_timer = QTimer(self)
        self._frame_timer.timeout.connect(self._frame)
        self._frame_timer.start(16)

    # ----- GL -----
    def wear_body(self, solid):
        """Another body: the 3D one, or None for Live2D. The one before is cleared away with the next picture."""
        if self.solid is not None:
            self._gone.append(self.solid)
        self.solid, self.veiled, self._told = solid, solid is not None and self.model is not None, False
        self.anim, self.outfit = (solid.anim, solid.outfit) if solid else self.flat
        self.feet_x = solid.FEET_X if solid else FEET_CENTER_X
        if not self.veiled:
            self._fit()

    def unveil(self):
        """The 3D body takes the place of the picture."""
        if self.veiled:
            self.veiled = False
            self._fit()

    def _shape(self):
        return self.solid.WIDE if self.solid is not None and not self.veiled else self.SHAPE

    def _fitting(self):
        """A window of the right shape for the body she has, or is about to show, round the same feet; and how much the wheel has made of her."""
        solid, pg = self.solid, self.geometry()
        high, shape = float(config["avatar_tall"]), solid.WIDE if solid else self.SHAPE
        grown = self._size[1] if self._size else pg.height() / high  # what the wheel has made of her
        if self._size and abs(pg.height() - self._size[0]) > 1:
            grown *= pg.height() / self._size[0]
        h = round(high * grown * (solid.HIGH if solid else 1.0))
        w, feet = round(h * shape), pg.left() + pg.width() * (FEET_CENTER_X if solid else 0.5)
        return QRect(round(feet - w * self.feet_x), pg.bottom() + 1 - h, w, h), grown

    def _fit(self):
        place, grown = self._fitting()
        self.setGeometry(place)
        self._size = place.height(), grown
        self.moved.emit()
        self.update()

    def place(self, coming=False):
        """Where she is on the screen: her window, without the room for a friend (body3d/duet.py). coming: where her 3D body will
        be that still waits to be shown, so that the smoke lies there from the start and does not shift as her window becomes larger."""
        if coming and self.veiled:
            return self._fitting()[0]
        g = self.geometry()
        if self._plain:
            w, h = self._plain
            return QRect(g.x() + (g.width() - w) // 2, g.y() + g.height() - h, w, h)
        return g

    def room(self, wide=None, high=None):
        """Room for two round her, so many metres wide and high, or (without) her own window again. She herself neither moves nor changes her size."""
        if not wide and not self._plain:
            if self.stand_in:
                self.stand_in.hide()
            return
        g = self.place()
        self._plain = None
        if wide:
            from body3d.body import TALL
            self._plain = g.width(), g.height()
            w, h = g.width() + 2 * round((wide / TALL * g.height() - g.width()) / 2), round(high / TALL * g.height())
            g = QRect(g.x() - (w - g.width()) // 2, g.y() + g.height() - h, w, h)

        def change():
            self.setGeometry(g)
            if self.solid is not None:
                self.solid.roomy(high if wide else None)
        if self.isVisible() and self.stand_in:
            self.stand_in.change(self, change)
        else:
            change()
        if not wide and self.stand_in:
            self.stand_in.hide()

    def expect(self):
        """There will be need of more room in a moment."""
        self.stand_in = self.stand_in or StandIn()
        self.stand_in.ready(self)

    def _frame(self):
        now = time.time()
        if self.solid is not None and not self.veiled:
            self.solid.tick(now, min(0.1, now - (self._last_frame or now)))
        self._last_frame = now
        self.update()

    def initializeGL(self):
        self.model = None  # read with the first picture of it, so not at all while she is 3D

    def _load_model(self):
        live2d.glInit()
        self.model = live2d.LAppModel()
        self.model.LoadModelJson(os.path.join(os.getcwd(), LIVE2D_DIRECTORY, config["live2d_model"]))
        self.model.SetAutoBlinkEnable(True)
        self.model.SetAutoBreathEnable(True)
        self.param_defaults = {}
        for i in range(self.model.GetParameterCount()):
            p = self.model.GetParameter(i)
            self.param_defaults[p.id] = p.default
        self._touched = set()

    LOOK_RESET_SECONDS = 1.0  # mouse still this long: she looks straight ahead again

    def cursor_seen(self, now):
        """Where the mouse is in her window; None once it has been still for a second."""
        pos = QCursor.pos()
        if pos != getattr(self, "_last_cursor", None):
            self._last_cursor, self._cursor_moved = pos, now
        return self.mapFromGlobal(pos) if now - getattr(self, "_cursor_moved", 0.0) < self.LOOK_RESET_SECONDS else None

    def _look_at_cursor(self):
        """Eyes and head follow the mouse while it moves, and turn back to the front
        once it has been still for a second (Live2D eases the turn either way)."""
        cursor = self.cursor_seen(time.time())
        if cursor is not None:
            self.model.Drag(cursor.x(), cursor.y())
        else:
            self.model.Drag(self.width() / 2, self.height() / 2)

    def resizeGL(self, w, h):
        if self.model:
            self.model.Resize(w, h)

    def paintGL(self):
        while self._gone:
            self._gone.pop().close()
        if self.blank:
            self._clear()
            return
        if self.solid is not None and not self.veiled:
            self._paint_solid()
            return
        if self.veiled and not self._told and (self.solid.ready or self.solid.failed):
            self._told = True
            self.broken.emit(self.solid.failed) if self.solid.failed else self.arrived.emit()
        if not self.model:
            self._load_model()
            self.model.Resize(self.width(), self.height())
        self._look_at_cursor()
        # live2d-py does not restore parameters between frames, so values added last
        # frame would pile up. Put everything we touched back to its default first.
        for pid in self._touched:
            self.model.SetParameterValue(pid, self.param_defaults.get(pid, 0.0))
        self.model.Update()
        params, dy, dscale = self.flat[0].frame(time.time())
        for pid, value in params.items():
            self.model.AddParameterValue(pid, value)
        self._touched = set(params)
        self.model.SetOffset(0.0, dy)
        self.model.SetScale(1.0 + dscale)
        if self.wav.Update():
            self.model.AddParameterValue(StandardParams.ParamMouthOpenY,
                                         self.wav.GetRms() * self.lip_sync)
            self._touched.add(StandardParams.ParamMouthOpenY)
        self.flat[1].apply_params(self.model)
        self.flat[1].paint(self, self.model, lambda: live2d.clearBuffer(0.0, 0.0, 0.0, 0.0))

    @staticmethod
    def _clear():
        """An empty picture. (Not with live2d's own function: that one needs Live2D to have been read.)"""
        from OpenGL import GL
        GL.glClearColor(0.0, 0.0, 0.0, 0.0)
        GL.glClear(GL.GL_COLOR_BUFFER_BIT)

    def _paint_solid(self):
        self.model = None  # Live2D's pictures need not lie on the card meanwhile
        ratio = self.devicePixelRatioF()
        try:
            shown = self.solid.paint(self.defaultFramebufferObject(), round(self.width() * ratio), round(self.height() * ratio))
            trouble = self.solid.failed
        except Exception as e:  # noqa: BLE001 - PyQt5 ends the program on an error in here
            traceback.print_exc()
            shown, trouble = False, f"{type(e).__name__}: {e}"
        if not shown:
            self._clear()
        if trouble:
            self.solid.failed = ""
            self.broken.emit(trouble)

    # ----- expressions and actions -----
    def set_expression(self, name, hold=12.0, flourish=True):
        return self.anim.set_expression(name, time.time(), hold, flourish)

    def play(self, *names):
        if not self.isVisible():
            return  # hidden, or she is in Home: nothing waits here until she is back
        for name in names:
            name = motions.can(name)  # what this body does for it
            if self.solid is not None and name:
                self.solid.play(name)
            elif name:
                self.anim.play(name, time.time())

    def start_lipsync(self, path):
        self.wav.Start(path)

    def stop_lipsync(self):
        self.wav = WavHandler()  # a fresh handler has nothing to play: the mouth closes

    # ----- mouse -----
    drag_started = pyqtSignal()
    drag_finished = pyqtSignal(int)  # distance in pixels
    shaken = pyqtSignal()  # carried and swung back and forth

    SHAKE_TURNS = 4      # direction changes ...
    SHAKE_WINDOW = 1.5   # ... within this many seconds
    SHAKE_MIN_STEP = 12  # pixels moved before a direction counts

    def mousePressEvent(self, e):
        if e.button() == Qt.LeftButton:
            self._press_global = e.globalPos()
            self._press_window = self.pos()
            self._dragged = False
            self._shake_anchor, self._shake_dir, self._shake_turns = e.globalPos(), (0, 0), []

    def region_at(self, pos):
        if self.solid is not None and not self.veiled:
            return self.solid.region_at(pos.x(), pos.y())
        return body_region(pos.x() / max(1, self.width()), pos.y() / max(1, self.height()))

    def mouseMoveEvent(self, e):
        if self._press_global is not None and e.buttons() & Qt.LeftButton:
            delta = e.globalPos() - self._press_global
            if self._dragged or delta.manhattanLength() > 5:
                if not self._dragged:
                    self.drag_started.emit()
                self._dragged = True
                self.move(self._press_window + delta)
                self.moved.emit()
                self._track_shake(e.globalPos())
                if self.solid is None and not any(n == "晃腿" for n, _ in self.anim.actions):
                    self.anim.play("晃腿", time.time(), along=True)  # legs dangle while she is carried, whatever else she does
            return
        self._track_rub(e.pos())

    def _track_shake(self, pos):
        """Count quick reversals of the drag direction (left/right or up/down)."""
        step = pos - self._shake_anchor
        if max(abs(step.x()), abs(step.y())) < self.SHAKE_MIN_STEP:
            return
        self._shake_anchor = pos
        direction = (1 if step.x() > 0 else -1, 0) if abs(step.x()) >= abs(step.y()) else (0, 1 if step.y() > 0 else -1)
        old = self._shake_dir
        if old != (0, 0) and direction == (-old[0], -old[1]):
            now = time.time()
            self._shake_turns = [t for t in self._shake_turns if now - t < self.SHAKE_WINDOW] + [now]
            if len(self._shake_turns) >= self.SHAKE_TURNS:
                self._shake_turns = []
                self.shaken.emit()
        self._shake_dir = direction

    def _track_rub(self, pos):
        """Rubbing the cursor left and right over her head counts as patting it."""
        now = time.time()
        if self.region_at(pos) != "head":
            self._rub_x, self._rub_dir = None, 0
            return
        if self._rub_x is not None:
            dx = pos.x() - self._rub_x
            if abs(dx) >= 6:
                direction = 1 if dx > 0 else -1
                if self._rub_dir and direction != self._rub_dir:
                    self._rub_turns = [t for t in self._rub_turns if now - t < 1.8] + [now]
                    if len(self._rub_turns) >= 4:
                        self._rub_turns = []
                        self.stroked.emit()
                self._rub_dir = direction
                self._rub_x = pos.x()
        else:
            self._rub_x = pos.x()

    def mouseReleaseEvent(self, e):
        if e.button() == Qt.LeftButton and self._press_global is not None:
            if not self._dragged:
                self._click_timer.start(QApplication.doubleClickInterval())
            else:
                self.drag_finished.emit((e.globalPos() - self._press_global).manhattanLength())
            self._press_global = None
            if self.solid is not None and self._dragged:
                self.solid.stroll.put()

    def mouseDoubleClickEvent(self, e):
        if e.button() == Qt.LeftButton:
            self._click_timer.stop()
            self.double_clicked.emit(self.region_at(e.pos()))

    def contextMenuEvent(self, e):
        self.menu_requested.emit(e.globalPos())

    def wheelEvent(self, e):
        if self._plain:
            return  # not while there are two in it
        factor = 1.08 if e.angleDelta().y() > 0 else 1 / 1.08
        shape = self._shape()  # not that of the window: rounded each time, it would drift
        h = round(max(180, min(1000, self.height() * shape * factor)) / shape)
        w = round(h * shape)
        bottom_center = QPoint(self.x() + self.width() // 2, self.y() + self.height())
        self.resize(w, h)
        self.move(bottom_center.x() - w // 2, bottom_center.y() - h)
        self.moved.emit()


# ---------------------------------------------------------------- controller
class Atri(QObject):
    def __init__(self, app):
        super().__init__()
        self.app = app
        live2d.init()

        # state
        self.gen_id = 0
        self.generating = False
        self.reply_text = ""
        self.unvoiced = False  # this turn is only written (home.aside)
        self.trace = Trace()  # how long she takes to answer on a call (data/latency_log.txt)
        self.last_activity = time.time()

        self.bridge = Bridge()
        self.bridge.llm_event.connect(self._on_llm_event)
        self.playback = Playback(self)  # her clips, on the speakers or the phone (playback.py)
        self.bridge.audio_ready.connect(self.playback.add)
        self.bridge.status.connect(self._on_status)
        self.bridge.status_note.connect(self._note)

        self.engine = ChatEngine(config)
        self.voice = Voice(config,
                           on_audio=lambda *a: self.bridge.audio_ready.emit(*a),
                           on_status=self.bridge.status.emit)

        self.avatar = AtriWidget()
        self.bubble = SpeechBubble()
        self.subtitles, self.words_of = Subtitles(self.voice), None  # her words wait for her voice
        self.playback.began.connect(self.subtitles.began)
        self.input_bar = InputBar()
        self.history = HistoryWindow(config["window_name"])
        self.avatar.clicked.connect(self.toggle_input)
        self.avatar.double_clicked.connect(self._on_poke)
        self.avatar.stroked.connect(self._on_stroked)
        self.avatar.drag_started.connect(self._on_drag_started)
        self.avatar.drag_finished.connect(self._on_drag_finished)
        self.avatar.shaken.connect(self._on_shaken)
        self.avatar.menu_requested.connect(lambda pos: self.menus.now().exec_(pos))
        self.avatar.moved.connect(self._reposition)
        self.dictation = dictation.shared(config, ask=self.engine.ask)  # what the microphone heard is looked over
        self.dictation.preload()
        self.input_bar.send.connect(self.send)
        self.input_bar.send.connect(lambda shown, *_: self.dictation.learn(shown))  # and what you type teaches it your words
        self.island = VoiceIsland()
        self.island.clicked.connect(self.toggle_voice)
        self.ears = Ears(config, on_level=self.bridge.voice_level.emit,
                         on_state=self.bridge.voice_state.emit,
                         on_text=self.bridge.voice_text.emit, on_error=self.bridge.status.emit)
        self.bridge.voice_level.connect(self.island.push_level)
        self.bridge.voice_state.connect(self._on_voice_state)
        self.bridge.voice_text.connect(self._on_voice_text)
        self.call = Call(config, on_level=self.bridge.call_level.emit, on_speech=self.bridge.call_speech.emit,
                         on_text=self.bridge.call_text.emit, on_error=self.bridge.status.emit)
        self.voice_chat = VoiceChat(self)  # 语音聊天 / 手机通话 on the desktop (voice_chat.py)
        self.bridge.call_level.connect(self.island.push_level)
        self.bridge.call_speech.connect(self.voice_chat.on_speech)
        self.bridge.call_text.connect(self.voice_chat.on_text)
        self.state = self._load_state()
        if "mic_device" in self.state:  # chosen in the 麦克风 menu
            config["mic_device"] = self.state["mic_device"]
        # 开场问题: until it is answered nothing reaches the model and she does nothing on her own.
        self.gate_answers = [str(a).strip().lower() for a in (config.get("start_answers") or []) if str(a).strip()]
        self.gated = bool(str(config.get("start_question") or "").strip() and self.gate_answers)
        # Things she does on her own, each in its own module (features/); the floor
        # decides when any of them may speak up.
        self.floor = Floor(self, int(config["idle_max_in_a_row"]))
        self.idle = IdleTalk(self, config)
        self.peek = Peek(self, config)
        self.camera = CameraGlance(self, config)
        self.runner = RunnerPlay(self, config)
        self.thoughts = Thoughts(self, config)
        self.browse = Browse(self, config)
        self.home = Home(self, config)  # 她的家: a Minecraft island she goes to when left alone
        self.behaviors = [self.idle, self.thoughts, self.browse, self.peek, self.camera, self.runner, self.home]
        self.lined = None  # the reply number of what she said last when you switched something
        self.voice.keep_ready([line for b in self.behaviors for line in b.lines()])
        self.memory_view = MemoryView(self.engine.mind, self.thoughts)
        self.status = Status(self)  # 她现在的状态, with every turn (status.py)
        self.desk = AtDesk(self)  # what rests while she is in Home (at_desk.py)
        self.modes = modes.Modes(self, config)  # 换模型 (modes.py): menu, phone page, or she herself
        self.phone = PhoneCall(self, config)  # 手机通话 (phone_call.py)
        self.home.visited.connect(self.phone.home_changed)
        self.form = Form(self, config)  # Live2D or 3D (form.py); the menus ask it
        self.menus = Menus(self, config, CLIP_TASKS)  # right-click and tray menus (menus.py)

        screen = self.app.primaryScreen().availableGeometry()
        self.avatar.move(screen.right() - self.avatar.width() - 40, screen.bottom() - self.avatar.height())
        self.avatar.show()
        self.smoke = SmokeCloud()  # 换衣服时的烟雾

        for m in self.engine.history[-10:]:
            who = config["user_name"] if m["role"] == "user" else config["chat_robot_name"]
            self.history.add_line(who, strip_tags(m["content"]))
        broken = selfcheck.problems()  # e.g. an install upgraded numpy past what TTS supports
        if broken:
            QTimer.singleShot(1500, lambda: self._on_status("\n".join(broken)))

        self.next_idle_anim = time.time() + random.uniform(8, 15)
        self.last_touch_reply = 0.0
        self.was_shaken = False
        self.touch_times = {}  # kind -> recent times you did it (how often decides her reaction)
        self.last_way = {}  # kind -> how she reacted last time (not twice in a row)
        self.reaction = None  # (kind, time, entry) of the reaction on her face now
        self.mood = Mood(self.state)
        self.mood.check_neglect()
        self.state.setdefault("first_met", time.strftime("%Y-%m-%d"))
        if "anniversaries" not in self.state:
            self.state["anniversaries"] = list(config.get("anniversaries") or [])
        self._save_state()
        self.engine.context_fn, self.engine.away_fn = self._context_text, self.away
        if self.engine.tools:
            self.engine.tools.window_fn = lambda: self.peek.tracker.hwnd
            self.engine.tools.camera_fn = self.camera.glancer.glance  # in the tool's thread
            self.engine.tools.game_fn = self.runner.asked.emit         # queued onto the GUI thread
            self.engine.tools.add(self.modes.schema(), self.modes.ask)
            hands.attach(self)  # 操作电脑
        self.hotkeys = Hotkeys(self.app)
        hotkeys = dict(DEFAULTS["hotkeys"], **(config.get("hotkeys") or {}))
        for name, combo in hotkeys.items():
            handler = (self.toggle_voice if name == "voice" else self.peek.look_now if name == "看屏幕"
                       else (lambda n=name: self.clipboard_task(n)))
            if name != "voice":
                handler = (lambda h=handler, c=combo: self._remind_gate() if self.gated else self.desk.key(c, h))
            # Out on the phone: keys pressed at the computer do nothing (one could hang up the call).
            handler = (lambda h=handler, c=combo: self.system_line(f"手机通话中，快捷键 {c} 没有执行")
                       if self.on_phone() else h())
            if not self.hotkeys.register(combo, handler):
                self.history.add_line("系统", f"快捷键 {combo} 被别的程序占用了，可以在 config.yaml 的 hotkeys 里换一个。")
        self.preview = None
        self.form.begin()
        self.anim_timer = QTimer(self)
        self.anim_timer.timeout.connect(self._idle_animation)
        self.anim_timer.start(1000)
        self.engine_ready = False

        self.menus.setup_tray(self)
        self.taskbar = taskbar.Button(config["window_name"])
        self.taskbar.clicked.connect(self.come_forward)
        self.taskbar.closed.connect(self.quit)
        if self.gated:
            QTimer.singleShot(1200, self._ask_gate)
            # Every quiz line in the voice cache, so the next start-up speaks at once.
            self.voice.keep_ready([(str(config["start_question"]).strip(), "期待")]
                                  + [(line, face) for face, _, line in self.GATE_WRONG + [self.GATE_FAIL, self.GATE_PASS]])
        if PREVIEW_ONLY:
            self.show_preview()
        elif not self.gated:  # otherwise the model is loaded once the question is answered
            threading.Thread(target=self._warm_up_then_greet, daemon=True).start()

    # ----- 开场问题 -----
    # Fixed lines: no model is involved until the question is answered.
    GATE_TRIES = 3
    GATE_WRONG = [("嫌弃", "摇头", "哈？这都答不上来？给你两次机会，好好想！"),
                  ("气鼓鼓", "跺脚", "又错了！你真的是主人吗？最后一次哦！")]
    GATE_FAIL = ("生气", "跺脚", "哼，冒牌货！你不是我的主人，走开啦！")
    GATE_PASS = ("得意", "挺胸", "哼哼，答对了！看在你是真主人的份上……欢迎回来！")

    def _say_line(self, text, expression, action=None):
        """A fixed line, spoken without the chat model."""
        self.interrupt()
        self.reply_text = text
        self.subtitles.put(lambda: self._show_bubble(text))
        self.avatar.set_expression(expression, hold=6.0, flourish=False)
        self.voice.say(self.gen_id, text, expression, [action] if action else [], keep=True)
        if not self.voice.enabled:
            self.bubble.hide_later(6000)

    def say_line(self, text, expression):
        """A word of hers to something you have switched: aloud, and in place of the one before it, but never over an answer."""
        if self.on_phone():
            self.quick_note(text, 4000)
        elif not self._busy() or self.gen_id == self.lined:
            self._say_line(text, expression)
            self.lined = self.gen_id

    def _ask_gate(self, since=None):
        """Ask once her voice has loaded (a line queued earlier is lost if you click the mic)."""
        if not self.gated:
            return
        since = since or time.time()
        question = str(config["start_question"]).strip()
        waiting = self.voice.enabled and not self.voice.ready and not self.voice.has_line(question, "期待")
        if waiting and time.time() - since < 30:
            QTimer.singleShot(300, lambda: self._ask_gate(since))
            return
        if not self.avatar.isVisible():
            self.avatar.show()
        if self.ears.listening:
            self.ears.cancel()  # the mic must not take her question for your answer
        self._say_line(str(config["start_question"]).strip(), "期待", "歪头")

    def _remind_gate(self):
        self.quick_note(f"先答题再说！{str(config['start_question']).strip()}", 3500)

    def gate_needs_typing(self):
        """Before the start-up question is answered the microphone stays off: type the answer."""
        self.quick_note("先在输入框里打字回答问题哦", 3500)
        if not self.input_bar.isVisible():
            self.toggle_input()

    def _check_gate(self, text):
        if getattr(self, "quitting", False) or getattr(self, "gate_failed", False):
            return
        said = text.strip().lower()
        if any(a in said for a in self.gate_answers):
            self.gated = False
            self.menus.sync()
            self.form.begin()  # until now she was Live2D, whatever is chosen
            self.last_activity = time.time()
            expression, action, line = self.GATE_PASS
            self._say_line(line, expression, action)
            self.phone.unlocked()  # the phone line only opens now
            if not PREVIEW_ONLY:  # now load the model, without the usual greeting
                threading.Thread(target=self._warm_up_then_greet, args=(False,), daemon=True).start()
            return
        self.gate_wrong = getattr(self, "gate_wrong", 0) + 1
        if self.gate_wrong < self.GATE_TRIES:
            expression, action, line = self.GATE_WRONG[min(self.gate_wrong, len(self.GATE_WRONG)) - 1]
            self._say_line(line, expression, action)
            return
        self.gate_failed = True
        expression, action, line = self.GATE_FAIL
        self._say_line(line, expression, action)
        self._quit_after_line(self.gen_id, time.time())

    def _quit_after_line(self, gen, since):
        """Quit once that line has been spoken (or after a while if the voice is slow or off)."""
        waited = time.time() - since
        if self.voice.enabled and waited < 15:
            playing = self.playback.playing
            if playing and playing[0] == gen:
                self.gate_heard = True
            heard = getattr(self, "gate_heard", False)
            if not heard or self.playback.busy():
                QTimer.singleShot(200, lambda: self._quit_after_line(gen, since))
                return
        elif not self.voice.enabled and waited < 3:
            QTimer.singleShot(200, lambda: self._quit_after_line(gen, since))
            return
        self.quit()

    def hush(self):
        """Stop talking right now — voice, mouth, bubble and the reply in progress."""
        self.interrupt()
        self.avatar.stop_lipsync()
        self.bubble.hide_timer.stop()
        self.bubble.hide()
        self.reply_text = ""
        self.last_activity = time.time()

    def toggle_avatar(self):
        if self.avatar.isVisible():
            self.avatar.hide()
            self.input_bar.hide()
            self.island.hide()
            self.ears.cancel()
            self.history.hide()
            self.bubble.hide()
        else:
            self.avatar.show()

    def come_forward(self):
        """Her icon in the taskbar: the Home window if there is one, else she herself."""
        if taskbar.raise_home():
            return
        if self.home.at_home:
            self.home.visit()
        elif not self.avatar.isVisible():
            self.toggle_avatar()

    def toggle_input(self):
        self.last_activity = time.time()
        if self.call.active:  # the bar comes back after the call
            self.voice_chat.input_after_call = not self.voice_chat.input_after_call
            return
        if self.input_bar.isVisible():
            self.input_bar.hide()
            if not self.ears.listening and self.island.state == "idle":
                self.island.hide()
        else:
            self.place_input()
            self.input_bar.show()
            self.island.show()
            if self.gated and not self._busy():
                self._show_bubble(str(config["start_question"]).strip())
                self.bubble.hide_later(5000)
            if not self.ears.loaded() and self.ears.available():
                self.ears.preload()  # ~2 s on the CPU, done before the first click
            self.input_bar.activateWindow()
            self.input_bar.entry.setFocus()

    def show_history(self):
        if self.gated:
            return
        if not self.history.isVisible():
            area, pg = self._screen_area(), self.avatar.place()
            frame = self.history.frameGeometry()  # includes the title bar
            x = pg.left() - frame.width() - 6
            if x < area.left():
                x = pg.right() + 6
            y = min(max(pg.bottom() - frame.height(), area.top()), area.bottom() - frame.height())
            self.history.move(x, y)
        self.history.show()
        self.history.raise_()
        self.history.log.verticalScrollBar().setValue(self.history.log.verticalScrollBar().maximum())

    def _screen_area(self):
        screen = self.app.screenAt(self.avatar.place().center()) or self.app.primaryScreen()
        return screen.availableGeometry()

    def _reposition(self):
        """She was dragged or resized: keep the input bar at her feet and the bubble on her."""
        if self.input_bar.isVisible() or self.island.isVisible():
            self.place_input()
        self._place_bubble()

    def place_input(self):
        """Centre the bar under her feet; if that is off screen, overlap her feet instead."""
        area, pg = self._screen_area(), self.avatar.place()
        if self.call.active:  # on a call the phone pill sits alone, centred under her feet
            w = VoiceIsland.WIDTHS["call"]
            cx = pg.left() + int(pg.width() * self.avatar.feet_x)
            cx = min(max(cx, area.left() + w // 2), area.right() - w // 2)
            y = min(pg.bottom() + 4, area.bottom() - VoiceIsland.HEIGHT - 4)
            self.island.place(cx, y, center=True)
            return
        width = max(260, min(420, int(pg.width() * 0.9)))
        self.input_bar.setFixedWidth(width)
        # She stands a little right of the window centre (feet at ~0.47-0.62 of its width).
        x = pg.left() + int(pg.width() * self.avatar.feet_x) - width // 2
        x = min(max(x, area.left()), area.right() - width)
        y = min(pg.bottom() + 4, area.bottom() - self.input_bar.height() - 4)
        self.input_bar.move(x, y)
        iy = y + (self.input_bar.height() - VoiceIsland.HEIGHT) // 2
        room_right = area.right() - (x + width + 6)
        if room_right >= VoiceIsland.WIDTHS["listening"]:
            self.island.place(x + width + 6, iy, anchor_left=True)
        else:  # no room on the right: sit left of the bar and grow leftwards
            self.island.place(x - 6, iy, anchor_left=False)

    def _place_bubble(self):
        area, pg = self._screen_area(), self.avatar.place()
        bx = pg.center().x() - self.bubble.width() // 2
        by = pg.top() + int(pg.height() * 0.05) - self.bubble.height()
        bx = min(max(bx, area.left()), area.right() - self.bubble.width())
        self.bubble.move(bx, max(by, area.top()))

    def _show_bubble(self, text, note=False):
        """note: a short line for whoever is at the computer, shown even on a phone call
        (her words on a phone call are not: they are for you, not for the room)."""
        if self.home.at_home:  # she says it there, in her window
            if note or not self.on_phone():
                self.home.said(text)
            return
        if not self.avatar.isVisible() or (self.on_phone() and not note):
            return
        self.bubble.set_text(text)
        self._place_bubble()
        self.bubble.show()

    # ----- voice input -----
    def toggle_voice(self):
        if self.gated:
            self.gate_needs_typing()
            return
        if self.call.active:
            self.toggle_call()
            return
        if self.ears.listening:
            self.ears.stop()
            return
        if self.island.state == "thinking":
            return
        if not self.ears.available():
            self._on_status("还没有语音识别模型：把 SenseVoice 模型放进 models/asr（见 README）。")
            return
        if not self.avatar.isVisible():
            self.avatar.show()
        self.hush()  # she must not hear herself
        self.place_input()
        self.island.show()
        self.island.raise_()
        self.last_activity = time.time()
        self.ears.start()

    def _on_voice_state(self, state):
        self.home.hearing(state)
        if state == "idle" and self.island.state == "note":
            return
        self.island.set_state(state)
        if state == "listening":
            self.avatar.set_expression("期待", hold=20.0, flourish=False)
            self.avatar.play("凑近")
        elif state == "idle":
            QTimer.singleShot(2500, self._maybe_hide_island)

    def _maybe_hide_island(self):
        """The island lives beside the input bar; alone it only shows while in use."""
        if not (self.input_bar.isVisible() or self.ears.listening or self.call.active
                or self.island.state != "idle"):
            self.island.hide()

    # ----- 语音聊天 / 手机通话 (voice_chat.py) -----
    def toggle_call(self, remote=False):
        self.voice_chat.toggle(remote)

    def _on_voice_text(self, text):
        self.playback.mic_closed_at = time.time()  # see Playback.pump
        if self.home.spoken(text):  # said to somebody else in there
            self.island.set_state("idle")
            self._maybe_hide_island()
        elif text:
            self.island.set_state("idle")
            self.send(text, text)
        else:
            self.island.set_state("note", "没听清呢…")
            if self.home.at_home:
                self.home.said("没听清呢…")
            QTimer.singleShot(2600, self._maybe_hide_island)
            self.avatar.set_expression("疑惑", hold=3.0, flourish=False)

    # ----- conversation -----
    def send(self, display, prompt, record_as=None, from_user=True, images=None):
        """images: pictures she sees with this turn only (vision.py: a screenshot, a camera frame)."""
        if self.gated:
            # Before the start-up question is answered: your words are checked here, on this
            # computer; nothing goes to the model, the history or her memory.
            if from_user and display and not display.startswith("（"):
                self._check_gate(display)
            return
        if PREVIEW_ONLY:
            # Preview mode never talks to Ollama (keeps the GPU free).
            self._show_bubble(f"{display}（预览模式：不连接模型）")
            self.bubble.hide_later(2500)
            return
        self.interrupt()
        gen = self.gen_id
        self.unvoiced = not from_user and self.home.aside() and not self.call.active
        self.generating = True
        self.reply_text = ""
        if from_user:
            self.floor.user_spoke()
            self.history.add_line(config["user_name"], display)
            # "（摸了摸你的头）", "（翻译剪贴板：…）": things ATRI writes herself, not words.
            if display and not display.startswith("（"):
                self.form.heard(display)
                self._danmaku(display)
                self.home.heard_you(display)
                self._mood_changed(self.mood.on_user_text(display))
        self.last_activity = time.time()
        self._show_bubble("…")

        def is_current():
            return gen == self.gen_id

        def on_event(kind, *args):
            self.bridge.llm_event.emit(gen, kind, args)

        threading.Thread(target=self.engine.chat,
                         args=(self.status.beside(prompt), record_as or display, is_current, on_event),
                         kwargs={"images": images}, daemon=True).start()

    def interrupt(self):
        """Stop current speech and any reply in progress."""
        self.gen_id += 1
        self.voice.cancel_before(self.gen_id)
        self.generating = False
        self.playback.clear()
        self.avatar.stop_lipsync()
        self.subtitles.anew()

    def _show_reply(self):
        fresh, self.words_of = self.words_of != self.gen_id, self.gen_id
        self.bubble.hide_timer.stop()
        self._show_bubble(self.reply_text.strip() or "…")
        self.phone.said(self.reply_text, fresh)

    def _on_llm_event(self, gen, kind, args):
        if kind == "greet":
            self._greet()
            return
        if gen != self.gen_id:
            return
        if kind == "text":
            self.trace.mark("first_word")
            self.reply_text += args[0].replace("**", "")
            self.subtitles.put(self._show_reply)
        elif kind == "expression":
            if not self.playback.busy():
                self.avatar.set_expression(args[0], flourish=False)  # instant feedback while thinking
        elif kind == "sentence":
            self.trace.mark("first_sentence")
            if self.unvoiced:
                self.subtitles.release()
                self.animate(args[1], args[2])
            else:
                self.voice.say(gen, args[0], args[1], args[2])
        elif kind == "tool":
            # args: (tool name, status text). Look busy while the tool runs.
            if not self.playback.busy():
                self.avatar.set_expression("思考", hold=20.0, flourish=False)
                self.avatar.play("东张西望")
            status = f"（{args[1]}）"
            self.history.add_line("系统", args[1])
            shown = "" if self.subtitles.show else self.reply_text.strip()
            self._show_bubble(f"{shown}\n{status}" if shown else status)
        elif kind == "sources":
            self.history.add_sources(args[0])
        elif kind == "retry":
            self._show_bubble(f"（连接中… {args[0]}/{args[1]}）")
        elif kind == "error":
            self._on_status(args[0])
        elif kind == "done":
            self.generating = False
            self.last_activity = time.time()
            if args[0]:
                self.history.add_line(config["chat_robot_name"], strip_tags(args[0]).replace("**", "").strip()
                                      or f"（{'、'.join(re.findall(r'[一-鿿]+', args[0]))}）")
                self.home.truth.said(strip_tags(args[0]))
            if args[0] and not silence.words(args[0]):  # a gesture was her answer
                self._show_bubble("") if self.home.at_home else self.bubble.hide()
            elif not self.voice.enabled:
                self.bubble.hide_later(8000)

    def _on_status(self, msg):
        print(msg)
        self.history.add_line("系统", msg)
        self._show_bubble(msg)
        self.bubble.hide_later(8000)

    def clear_memory(self):
        self.engine.clear_history()
        self.history.log.clear()
        self.history.add_line("系统", "聊天记录已清空（她的记忆还在）。")

    # ----- her face and moves -----
    def _animate(self, expression, actions):
        flourish = None
        if self.home.at_home:
            self.home.gesture(expression, [a for a in actions if not motions.desk_only(a)])
            return  # her body on the desktop has no part in it: nothing waits there until she is back
        if expression:
            # A flourish (e.g. 害羞 -> 扭捏) only plays when the model gave no action itself.
            flourish = self.avatar.set_expression(expression, hold=14.0, flourish=not actions)
        for name in actions:
            if name.startswith(OUTFIT_TAG_PREFIX):
                self.set_outfit(name[len(OUTFIT_TAG_PREFIX):])
            elif name == "换睡衣":
                self.set_outfit(outfits.for_night())
            elif name == "换回衣服":
                self.set_outfit(self.form.day())
            else:
                self.avatar.play(name)
        if flourish or actions:
            self.next_idle_anim = time.time() + random.uniform(12, 25)

    def _busy(self):
        return self.generating or self.playback.busy()

    # ----- what behaviours (features/) may use -----
    def busy(self):
        return self._busy()

    def murmur(self, text, expression):
        """A small fixed word of hers, aloud. False: she is in the middle of saying something else, so leave it."""
        if self.playback.busy():
            return False
        if not self.home.aside():
            self.voice.murmur(self.gen_id, text, expression)
        return True

    def visible(self):
        return self.avatar.isVisible()

    def on_call(self):
        """A voice chat at the desk. A phone call is not one: on the phone she goes on
        with her own things as usual (only the screen and touches change, see on_phone)."""
        return self.call.active and not self.call.remote

    def on_phone(self):
        return self.phone.active

    def with_you(self):
        return self.visible() or self.home.visiting

    def away(self):
        return self.home.at_home

    def asleep(self):
        """You lie in a bed in Home."""
        return self.home.visiting and self.home.you.asleep

    def animate(self, expression, actions):
        self._animate(expression, actions)

    def on_status(self, msg):
        self._on_status(msg)

    def typing(self):
        return self.input_bar.isVisible() and bool(self.input_bar.entry.text().strip())

    def save_state(self):
        self._save_state()

    def system_line(self, text):
        self.history.add_line("系统", text)

    def note(self, text):
        self._note(text)

    def quick_note(self, text, ms=3000):
        """A line in her bubble, hidden after ms (0: left up)."""
        self._show_bubble(text, note=True)
        if ms:
            self.bubble.hide_later(ms)

    # ----- body language without the LLM -----
    # Your mouse is your hand. How she reacts (face, moves, what she does) is picked in
    # reactions.py from her affection, mood, the hour and how often you keep doing it.
    # No sample lines there: the model copied them word for word every time.
    REPEAT_WINDOW = {"private": 180}  # seconds in which doing it again counts (default 60)

    def _repeats(self, kind):
        """Count this touch and return how many times in the window (this one included)."""
        now = time.time()
        window = self.REPEAT_WINDOW.get(kind, 60)
        times = [t for t in self.touch_times.get(kind, []) if now - t < window] + [now]
        self.touch_times[kind] = times
        return len(times)

    def _moments(self, repeats=1):
        level, mood = self.mood.level()[0], self.mood.current()[0]
        return reactions.moments(level, mood, time.localtime().tm_hour, repeats)

    def _touch(self, region, reply_cooldown):
        if self.on_phone():
            return  # you are away: touches at the computer do nothing, she stays as she is
        repeats = self._repeats(region)
        now = self._moments(repeats)  # before this touch changes her mood
        if region == "private":
            reply_cooldown = 3
        if not self.gated:
            self._mood_changed(self.mood.on_touch(region, repeats))
        limits = "要制止主人、别让主人得寸进尺，也不要顺着往下说；" if region == "private" else ""
        self._react(region, now, reply_cooldown, limits, repeats)

    def _react(self, kind, now, cooldown, limits="", repeats=1):
        """React at once with the body; answer in words at most once every `cooldown`
        seconds (that reply cuts off whatever she was saying). Between replies she keeps
        the reaction she has on, so a long shake does not flicker through faces."""
        t = time.time()
        self.last_activity = t
        reply = t - self.last_touch_reply > cooldown
        held = self.reaction
        if not reply and held and held[0] == kind and t - held[1] < 6:
            entry = held[2]
        else:
            entry = reactions.pick(kind, now, self.last_way.get(kind))
            self.last_way[kind] = entry[4]
            self.reaction = (kind, t, entry)
        expression, actions, display, what, way = entry
        self.avatar.set_expression(expression, hold=6.0, flourish=False)
        self.avatar.play(*actions)
        if reply:
            self.last_touch_reply = t
            if repeats > 1:
                window = self.REPEAT_WINDOW.get(kind, 60)
                what += f"（{'三分钟' if window >= 180 else '一分钟'}里第 {repeats} 次了）"
            self.send(display, f"（{what}。这一次你{way}，脸上是[{expression}]的表情。"
                               f"用你自己的话简短反应，开头的表情标签用 [{expression}] 或相近的，{limits}"
                               f"不要重复你之前说过的句子。{silence.MAY}）")

    def _on_poke(self, region):
        if self.gated or region == "friend":
            return  # no reactions before the start-up question is answered
        self._touch(region, reply_cooldown=4)

    def _on_stroked(self):
        if self.gated:
            return  # no reactions before the start-up question is answered
        self._touch("head", reply_cooldown=30)

    # ----- mood, anniversaries, what the user is doing -----
    def _context_text(self):
        """Extra lines for the system prompt's 【当前信息】 (called from the chat thread)."""
        parts = [self.mood.prompt_text()]
        days = anniversary_prompt(self.state.get("anniversaries", []), self.state.get("first_met"))
        if days:
            parts.append(days)
        parts += [self.phone.context(), self.modes.context(), self.form.context()]
        parts += [b.context() for b in self.behaviors]
        parts = [x for x in parts if x]
        return "\n".join(parts)

    def situation(self):
        """How things stand, for what she thinks out by herself (desk_life.py)."""
        return self._context_text()

    def _mood_changed(self, new_level):
        self._heart(self.mood.last_delta)
        self.mood.last_delta = 0.0
        if new_level:
            self.history.add_line("系统", f"好感度变化：现在是「{new_level}」")
        self._save_state()

    def show_mood(self):
        """Show affection and mood beside her head without touching her speech bubble."""
        text = self.mood.status_line()
        self.history.add_line("系统", text.replace("\n", "；"))
        pg = self.avatar.place()
        self._float(text, QPoint(pg.left() + int(pg.width() * self.avatar.feet_x), pg.top() + int(pg.height() * 0.32)),
                    rise=60, seconds=4.5, size=13, end_scale=0.9)

    def _float(self, text, center, **kw):
        """Fire-and-forget floating text (kept referenced until it closes itself)."""
        if not self.avatar.isVisible():
            return
        alive = []
        for f in getattr(self, "floaters", []):
            if f.finished:
                f.deleteLater()
            else:
                alive.append(f)
        item = FloatingText(text, center, **kw)
        for _ in range(4):  # step down past ones still near where this one starts
            hit = [f for f in alive if f.geometry().intersects(item.geometry())]
            if not hit:
                break
            item.start.setY(max(f.geometry().bottom() for f in hit) + 4)
            item.move(item.start)
        self.floaters = alive + [item]

    def _note(self, text):
        """A short status line: in the bubble when she is quiet, floating when she talks."""
        if self._busy():
            pg = self.avatar.place()
            self._float(text, QPoint(pg.left() + int(pg.width() * self.avatar.feet_x), pg.top() + int(pg.height() * 0.35)),
                        rise=50, seconds=3.0, size=13, end_scale=0.9)
        else:
            self._show_bubble(text)
            self.bubble.hide_later(3000)

    def _danmaku(self, text):
        """What you just said floats up from the input bar and fades away."""
        if self.on_phone():
            return  # you are away on the phone: nothing of the call shows on this screen
        if self.input_bar.isVisible():
            g = self.input_bar.geometry()
            center = QPoint(g.center().x(), g.top() - 18)
        else:
            pg = self.avatar.place()
            center = QPoint(pg.left() + int(pg.width() * self.avatar.feet_x), pg.bottom() - 30)
        short = text if len(text) <= 30 else text[:29] + "…"
        self._float(short, center, rise=170, seconds=2.8, size=14)

    def _heart(self, delta):
        """♥ +2 / ♥ -1 near her chest when affection moves noticeably."""
        if abs(delta) < 1.5:
            return
        pg = self.avatar.place()
        center = QPoint(pg.left() + int(pg.width() * (self.avatar.feet_x + 0.12)), pg.top() + int(pg.height() * 0.38))
        color = (255, 120, 150) if delta > 0 else (170, 170, 185)
        self._float(f"♥ {delta:+.0f}", center, rise=70, seconds=1.8, size=16, color=color, pill=False, end_scale=0.8)

    def edit_anniversaries(self):
        current = "\n".join(f"{a['date']} {a['name']}" for a in self.state.get("anniversaries", []))
        dialog = self._anniversary_dialog(current)
        if not dialog.exec_():
            return
        text = dialog.textValue()
        self.state["anniversaries"] = parse_anniversaries(text.splitlines())
        self._save_state()
        names = "、".join(a["name"] for a in self.state["anniversaries"]) or "（没有）"
        self.history.add_line("系统", f"纪念日：{names}")

    @staticmethod
    def _anniversary_dialog(current):
        """One line per day, e.g. 12-16 主人的生日."""
        dialog = QInputDialog()
        dialog.setWindowFlags(dialog.windowFlags() & ~Qt.WindowContextHelpButtonHint)
        dialog.setWindowTitle("纪念日")
        dialog.setOption(QInputDialog.UsePlainTextEditForTextInput)
        dialog.setTextValue(current)
        dialog.resize(320, 220)
        for label in dialog.findChildren(QLabel):
            label.hide()
        return dialog

    def _today_anniversaries(self):
        items = list(self.state.get("anniversaries", []))
        first = self.state.get("first_met")
        if first and first[:4] < time.strftime("%Y"):
            items.append({"date": first[5:], "name": "和主人相遇的纪念日"})
        return anniversaries_today(items)

    def _celebrate_if_due(self):
        """On an anniversary, celebrate once (at start-up, or when the day begins)."""
        today = time.strftime("%Y-%m-%d")
        names = self._today_anniversaries()
        if not names or self.state.get("celebrated") == today:
            return False
        if self._busy() or not self.avatar.isVisible() or not self.engine_ready or self.gated:
            return False
        self.state["celebrated"] = today
        self._save_state()
        what = "、".join(names)
        self.avatar.set_expression("开心", hold=10.0, flourish=False)
        self.avatar.play("蹦跳")
        self.send("", f"（今天是{what}！满怀心意、热热闹闹地为主人庆祝，"
                      "说出你为这一天准备的话。）",
                  record_as=f"（今天是{what}，萝卜子来庆祝）", from_user=False)
        return True

    def clipboard_task(self, kind):
        """剪贴板助手: translate / explain / summarize / polish the copied text."""
        task = CLIP_TASKS.get(kind)
        if not task:
            return
        text = (QApplication.clipboard().text() or "").strip()
        if not text:
            self._show_bubble("剪贴板里没有文字哦~ 先复制一段再叫萝卜子吧！")
            self.bubble.hide_later(4000)
            return
        if not self.avatar.isVisible():
            self.avatar.show()
        clipped = text[:1500] + ("……（后面省略）" if len(text) > 1500 else "")
        if kind == "翻译":
            chinese = sum(1 for c in text if "\u4e00" <= c <= "\u9fff")
            task = task.format(target="英文" if chinese > len(text) * 0.3 else "中文")
        prompt = (f"（主人复制了下面这段文字，想让萝卜子帮忙{kind}。请{task}。"
                  "先用一句话以亚托莉的口吻回应，然后认真完成；不要用 Markdown。）\n"
                  f"「{clipped}」")
        short = text.replace("\n", " ")
        self.send(f"（{kind}剪贴板：{short[:40]}{'…' if len(short) > 40 else ''}）", prompt,
                  record_as=f"（主人让你{kind}一段文字：{short[:300]}）")

    # ----- outfits -----
    def _load_state(self):
        try:
            with open(config["state_file"], "r", encoding="utf-8") as f:
                return json.load(f)
        except (OSError, ValueError):
            return {}

    def _save_state(self):
        safe_file.write_json(config["state_file"], self.state)

    def set_outfit(self, name, save=True, animate=True):
        name = outfits.named(name) or outfits.everyday()  # e.g. an outfit saved in state.json that no longer exists
        if animate and config.get("outfit_smoke", True) and self.avatar.isVisible() and name != self.avatar.outfit.name:
            self.smoke.play(self.avatar.place, lambda: self.avatar.outfit.set_outfit(name))  # changes behind the smoke
        else:
            self.avatar.outfit.set_outfit(name)
        self.form.wears(name)
        if save:
            self._save_state()

    def _on_drag_started(self):
        if self.gated or self.on_phone():
            return  # no reactions before the start-up question, or while you are away on the phone
        # Picking her up cuts off whatever she was saying.
        if self._busy():
            self.hush()
        self.was_shaken = False
        self.carry_now = self._moments(self._repeats("carried"))
        expression, actions = reactions.lifted(self.carry_now)
        self.avatar.set_expression(expression, hold=3.0, flourish=False)
        self.avatar.play(*actions)
        drag = self.drag_count = getattr(self, "drag_count", 0) + 1
        # Only a real carry gets words, not a quick nudge into place.
        QTimer.singleShot(700, lambda: self._still_carried(drag))

    def _still_carried(self, drag):
        if drag == self.drag_count and self.avatar._dragged and self.avatar._press_global is not None \
                and not self.was_shaken:
            self._react("carried", self.carry_now, cooldown=12, repeats=len(self.touch_times["carried"]))

    def _on_shaken(self):
        if self.gated or self.on_phone():
            return  # no reactions before the start-up question, or while you are away on the phone
        first = not self.was_shaken
        self.was_shaken = True
        # Shaking always wins over the "let me go" line that may be on its way.
        if first:
            self.hush()
            self.last_touch_reply = 0
            self.shake_count = self._repeats("shaken")  # one shake = one drag, however long
        self._react("shaken", self._moments(self.shake_count), cooldown=8, repeats=self.shake_count)

    def _on_drag_finished(self, distance):
        if self.gated or self.on_phone():
            return  # no reactions before the start-up question is answered
        self.last_activity = time.time()
        if self.was_shaken:  # keep the face she reacted with, still dizzy
            if self.reaction and self.reaction[0] == "shaken":
                self.avatar.set_expression(self.reaction[2][0], hold=5.0, flourish=False)
            self.avatar.play("晕")
        else:
            self.avatar.play("晕" if distance > 400 else "歪头")

    def _idle_animation(self):
        now = time.time()
        if now - getattr(self, "_celebrate_checked", 0) > 30:
            self._celebrate_checked = now
            self._celebrate_if_due()  # e.g. she is still running when the day begins
        hour = time.localtime(now).tm_hour
        if config["auto_pajamas"]:
            self.form.by_the_clock(hour)
        if not config["idle_animations"] or not self.avatar.isVisible():
            return
        if self._busy() or self.avatar.anim.busy(now) or now < self.next_idle_anim:
            return
        action, pause = self.form.life.small(hour)  # which, and how often: as she has made up her mind
        self.avatar.play(action)
        self.next_idle_anim = now + pause

    def show_preview(self):
        if self.preview is None or self.preview.form != motions.form():
            self.preview = PreviewPanel(self.avatar, self.set_outfit)
        self.preview.show()
        self.preview.raise_()

    def _warm_up_then_greet(self, greet=True):
        self.engine.warm_up()
        self.engine_ready = True
        if greet and (config["greet_on_start"] or self._today_anniversaries()):
            self.bridge.llm_event.emit(-1, "greet", ())
        self.engine.finish_last_session()  # what a shutdown or crash left undone

    def _greet(self):
        if self.gated:
            return  # answering the start-up question is the greeting
        if self._busy() or self._celebrate_if_due():
            return
        thought = self.thoughts.take_due()
        also = f"另外，你心里一直记着：{thought['text']}，现在正好可以说起。" if thought else ""
        self.send("", "（主人刚刚把你叫了出来。结合现在的时间，用一两句话和主人打招呼。"
                      f"{also}）",
                  record_as="（主人把你叫了出来）", from_user=False)

    QUIT_WAIT = 30.0  # seconds to wait for the memory update before quitting anyway

    def quit(self):
        """退出: she goes away at once; the chat is cleared at once and folded into
        her memory in the background (last_session.py; what the model does not
        finish in time is done at the next start)."""
        if getattr(self, "quitting", False):
            return
        self.quitting = True
        heartbeat = getattr(self, "heartbeat", None)
        if heartbeat:
            heartbeat.last()  # whatever hangs, it ends
        for behavior in self.behaviors:
            behavior.stop()
        self.interrupt()
        self.hotkeys.unregister_all()
        self.ears.cancel()
        self.call.hang_up()
        self.phone.quit()
        self._save_state()
        for w in (self.avatar, self.bubble, self.input_bar, self.island, self.history, self.memory_view, self.taskbar):
            w.hide()
        self.menus.tray.setToolTip("她在整理记忆，马上退出…")
        done = threading.Event()
        if self.gated:  # nobody got past the start-up question: nothing to remember
            self.menus.tray.hide()
            live2d.dispose()
            self.app.quit()
            return

        def tidy():
            try:
                ok = self.engine.remember_and_forget()
                print("Memory done." if ok else "Memory update failed; tried again at the next start.")
            finally:
                done.set()

        threading.Thread(target=tidy, daemon=True).start()
        start = time.time()

        def finish():
            if not done.is_set() and time.time() - start < self.QUIT_WAIT:
                QTimer.singleShot(200, finish)
                return
            self.menus.tray.hide()
            live2d.dispose()
            self.app.quit()

        finish()


def _install_error_log():
    """Keep her running through a bug, and leave a trace of it.

    PyQt5 aborts the whole program on an uncaught exception in a slot or event handler
    unless sys.excepthook is replaced, so this prints it and writes data/error.log instead.
    A native crash (e.g. in a DLL) still ends the program; faulthandler records where in
    data/crash.log."""
    import faulthandler
    import traceback
    os.makedirs("data", exist_ok=True)
    crash = open(os.path.join("data", "crash.log"), "a", encoding="utf-8")
    faulthandler.enable(file=crash, all_threads=True)

    def hook(kind, value, tb):
        text = "".join(traceback.format_exception(kind, value, tb))
        print(text, file=sys.stderr)
        try:
            with open(os.path.join("data", "error.log"), "a", encoding="utf-8") as f:
                f.write(f"--- {time.strftime('%Y-%m-%d %H:%M:%S')}\n{text}")
        except OSError:
            pass

    sys.excepthook = hook
    return crash  # kept open for faulthandler


if __name__ == "__main__":
    _crash_log = _install_error_log()
    fmt = QSurfaceFormat.defaultFormat()
    fmt.setAlphaBufferSize(8)
    QSurfaceFormat.setDefaultFormat(fmt)
    taskbar.claim()
    app = moved.application(sys.argv)
    app.setQuitOnLastWindowClosed(False)
    atri = Atri(app)
    atri.heartbeat = Heartbeat()  # data/hang.log, should she ever stand still
    sys.exit(app.exec_())
