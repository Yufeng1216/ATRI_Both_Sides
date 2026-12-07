"""ATRI desktop pet: a transparent Live2D window; click her to open the chat panel."""

import json
import os
import random
import sys
import threading
import time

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
    # Started with pythonw.exe (the desktop shortcut): no console, so keep the output in a log.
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

import requests
import yaml
import pygame
import live2d.v3 as live2d
from live2d.v3 import StandardParams
from live2d.utils.lipsync import WavHandler
from PyQt5.QtCore import Qt, QTimer, QPoint, QObject, pyqtSignal
from PyQt5.QtGui import QCursor, QIcon, QSurfaceFormat
from PyQt5.QtWidgets import (
    QAction, QApplication, QInputDialog, QLabel, QMenu, QOpenGLWidget, QSystemTrayIcon,
)

from brain import DIARY_DIR, MIN_SENTENCE, ChatEngine, cloud_api_key, strip_tags
import selfcheck
from call import Call
from phone import PhoneServer
from features import Browse, CameraGlance, Floor, IdleTalk, Peek, RunnerPlay, Thoughts
from ears import Ears, mic_names
from companion import Mood, anniversaries_today, anniversary_prompt, parse_anniversaries
from motions import OUTFIT_TAG_PREFIX, Animator, pick_idle_action
from outfits import ALIASES as OUTFIT_ALIASES, DEFAULT_OUTFIT, NIGHT_OUTFIT, OUTFITS, OutfitRenderer
import reactions
from voice import Voice
from widgets import (
    FloatingText, HistoryWindow, Hotkeys, InputBar, PreviewPanel, SpeechBubble, VoiceIsland,
)

LIVE2D_DIRECTORY = os.path.join("assets", "live2d")
FEET_CENTER_X = 0.545  # where her feet are, as a fraction of the pet window's width
SPEAKER_RELEASE = 3.0  # seconds of quiet before the audio device is let go
MIC_SETTLE = 1.5  # s after the mic closes: Bluetooth headsets leave call mode, output is lost meanwhile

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
    "icon_image": "assets/icons/icon.jpg",
    # 手机通话: a page for your phone on the home Wi-Fi (phone.py, phone_cert.py)
    "phone_port": 8765,
    "phone_image": "assets/icons/1.jpg",  # her picture on the phone page (the chibi one)
    "phone_host": "",              # a name on your domain for the https certificate, e.g. atri.example.com
    "phone_dns_token_file": "",    # Cloudflare API token (Zone → DNS → Edit), first line
    "pet_width": 360,
    "pet_height": 480,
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
        "cloud": {"label": "云端", "api": "openai", "chat_model": "deepseek-flash",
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


def _mode_settings(name):
    modes = config.get("modes") or {}
    name = name if name in modes else "high"
    settings = {"api": "ollama", "chat_url": config["ollama_url"]}
    settings.update(modes.get(name) or {})
    return name, settings


# Apply the saved mode before anything reads the model or persona settings.
try:
    with open(config["state_file"], "r", encoding="utf-8") as _f:
        _saved_mode = json.load(_f).get("mode")
except (OSError, ValueError):
    _saved_mode = None
config["mode"], _settings = _mode_settings(_saved_mode or config.get("mode", "high"))
config.update({k: v for k, v in _settings.items() if k != "label"})
if PREVIEW_ONLY:
    config.update(tts_enabled=False, greet_on_start=False, idle_chat_enabled=False,
                  idle_animations=False, pet_width=760, pet_height=1013)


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
    mode_failed = pyqtSignal(str, str)  # mode to go back to, message
    voice_level = pyqtSignal(float)
    voice_state = pyqtSignal(str)  # listening / thinking / idle
    voice_text = pyqtSignal(str)
    call_level = pyqtSignal(float)
    call_speech = pyqtSignal()  # you started talking during a call
    call_text = pyqtSignal(str)
    phone_ready = pyqtSignal(str, str)  # address ("" if it failed), note
    phone_start = pyqtSignal()
    phone_hangup = pyqtSignal()
    phone_played = pyqtSignal(int)
    phone_connected = pyqtSignal(bool)


# ---------------------------------------------------------------- Live2D pet
# Where things are on the model, as fractions of the window (measured from renders).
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


class PetWidget(QOpenGLWidget):
    clicked = pyqtSignal()
    double_clicked = pyqtSignal(str)  # body region
    petted = pyqtSignal()             # mouse rubbed back and forth over her head
    menu_requested = pyqtSignal(QPoint)
    moved = pyqtSignal()

    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setWindowTitle(config["window_name"])
        self.setWindowIcon(QIcon(config["icon_image"]))
        self.resize(int(config["pet_width"]), int(config["pet_height"]))

        self.model = None
        self.wav = WavHandler()
        self.lip_sync = float(config["lip_sync_strength"])
        self.anim = Animator()
        self.outfit = OutfitRenderer()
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
        self._frame_timer.timeout.connect(self.update)
        self._frame_timer.start(16)

    # ----- GL -----
    def initializeGL(self):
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

    def _look_at_cursor(self):
        """Eyes and head follow the mouse while it moves, and turn back to the front
        once it has been still for a second (Live2D eases the turn either way)."""
        now = time.time()
        pos = QCursor.pos()
        if pos != getattr(self, "_last_cursor", None):
            self._last_cursor, self._cursor_moved = pos, now
        if now - getattr(self, "_cursor_moved", 0.0) < self.LOOK_RESET_SECONDS:
            cursor = self.mapFromGlobal(pos)
            self.model.Drag(cursor.x(), cursor.y())
        else:
            self.model.Drag(self.width() / 2, self.height() / 2)

    def resizeGL(self, w, h):
        if self.model:
            self.model.Resize(w, h)

    def paintGL(self):
        if not self.model:
            live2d.clearBuffer(0.0, 0.0, 0.0, 0.0)
            return
        self._look_at_cursor()
        # live2d-py does not restore parameters between frames, so values added last
        # frame would pile up. Put everything we touched back to its default first.
        for pid in self._touched:
            self.model.SetParameterValue(pid, self.param_defaults.get(pid, 0.0))
        self.model.Update()
        params, dy, dscale = self.anim.frame(time.time())
        for pid, value in params.items():
            self.model.AddParameterValue(pid, value)
        self._touched = set(params)
        self.model.SetOffset(0.0, dy)
        self.model.SetScale(1.0 + dscale)
        if self.wav.Update():
            self.model.AddParameterValue(StandardParams.ParamMouthOpenY,
                                         self.wav.GetRms() * self.lip_sync)
            self._touched.add(StandardParams.ParamMouthOpenY)
        self.outfit.apply_params(self.model)
        self.outfit.paint(self, self.model, lambda: live2d.clearBuffer(0.0, 0.0, 0.0, 0.0))

    # ----- expressions and actions -----
    def set_expression(self, name, hold=12.0, flourish=True):
        return self.anim.set_expression(name, time.time(), hold, flourish)

    def play(self, *names):
        for name in names:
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
                if not any(n == "晃腿" for n, _ in self.anim.actions):
                    self.play("晃腿")  # legs dangle while she is carried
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
                        self.petted.emit()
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

    def mouseDoubleClickEvent(self, e):
        if e.button() == Qt.LeftButton:
            self._click_timer.stop()
            self.double_clicked.emit(self.region_at(e.pos()))

    def contextMenuEvent(self, e):
        self.menu_requested.emit(e.globalPos())

    def wheelEvent(self, e):
        factor = 1.08 if e.angleDelta().y() > 0 else 1 / 1.08
        w = max(180, min(1000, int(self.width() * factor)))
        h = int(w * self.height() / self.width())
        bottom_center = QPoint(self.x() + self.width() // 2, self.y() + self.height())
        self.resize(w, h)
        self.move(bottom_center.x() - w // 2, bottom_center.y() - h)
        self.moved.emit()


# ---------------------------------------------------------------- controller
class AtriPet(QObject):
    def __init__(self, app):
        super().__init__()
        self.app = app
        live2d.init()
        self.quiet_since = time.time()  # the speaker is opened only while she talks

        # state
        self.gen_id = 0
        self.generating = False
        self.reply_text = ""
        self.filler_played = False
        self.audio_queue = []
        self.playing = None  # (gen_id, path, on the phone)
        self.last_activity = time.time()

        self.bridge = Bridge()
        self.bridge.llm_event.connect(self._on_llm_event)
        self.bridge.audio_ready.connect(self._on_audio_ready)
        self.bridge.status.connect(self._on_status)
        self.bridge.status_note.connect(self._note)
        self.bridge.mode_failed.connect(self._mode_failed)

        self.engine = ChatEngine(config)
        self.voice = Voice(config,
                           on_audio=lambda *a: self.bridge.audio_ready.emit(*a),
                           on_status=self.bridge.status.emit)

        self.pet = PetWidget()
        self.bubble = SpeechBubble()
        self.input_bar = InputBar()
        self.history = HistoryWindow(config["window_name"])
        self.pet.clicked.connect(self.toggle_input)
        self.pet.double_clicked.connect(self._on_poke)
        self.pet.petted.connect(self._on_petted)
        self.pet.drag_started.connect(self._on_drag_started)
        self.pet.drag_finished.connect(self._on_drag_finished)
        self.pet.shaken.connect(self._on_shaken)
        self.pet.menu_requested.connect(
            lambda pos: (self.gate_menu if self.gated else self.pet_menu).exec_(pos))
        self.pet.moved.connect(self._reposition)
        self.input_bar.send.connect(self.send)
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
        self.call_actions = []
        self.heard_her = ""
        self.input_after_call = False  # the input bar was open when the call started  # what she was saying when you cut in (to recognise her own echo)
        self.bridge.call_level.connect(self.island.push_level)
        self.bridge.call_speech.connect(self._on_call_speech)
        self.bridge.call_text.connect(self._on_call_text)
        self.phone = None          # 手机通话 server, while switched on
        self.phone_actions = []
        self.phone_clip = 0        # id of the last clip sent to the phone
        self.phone_until = 0.0     # her clip on the phone counts as playing until then (or "played")
        self.bridge.phone_ready.connect(self._on_phone_ready)
        self.bridge.phone_start.connect(lambda: None if self.call.active and self.call.remote
                                        else self.toggle_call(remote=True))
        self.bridge.phone_hangup.connect(lambda: self.toggle_call() if self.call.active and self.call.remote
                                         else None)
        self.bridge.phone_played.connect(self._on_phone_played)
        self.bridge.phone_connected.connect(self._on_phone_connected)
        self.mode_actions = []  # (mode name, menu item) in every menu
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
        self.behaviors = [self.idle, self.thoughts, self.browse, self.peek, self.camera, self.runner]
        self.pet_menu = self._build_menu()
        self.gate_menu = self._build_gate_menu()

        screen = self.app.primaryScreen().availableGeometry()
        self.pet.move(screen.right() - self.pet.width() - 40, screen.bottom() - self.pet.height())
        self.pet.show()

        for m in self.engine.history[-10:]:
            who = config["user_name"] if m["role"] == "user" else config["chat_robot_name"]
            self.history.add_line(who, strip_tags(m["content"]))
        broken = selfcheck.problems()  # e.g. an install upgraded numpy past what TTS supports
        if broken:
            QTimer.singleShot(1500, lambda: self._on_status("\n".join(broken)))

        self.audio_timer = QTimer(self)
        self.audio_timer.timeout.connect(self._pump_audio)
        self.audio_timer.start(50)
        self.next_idle_anim = time.time() + random.uniform(8, 15)
        self.pajama_state = None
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
        if self.state.get("phone_on"):
            self._phone_server(True)
        self.engine.context_fn = self._context_text
        if self.engine.tools:
            self.engine.tools.window_fn = lambda: self.peek.tracker.hwnd
            self.engine.tools.camera_fn = self.camera.glancer.glance  # in the tool's thread
            self.engine.tools.game_fn = self.runner.asked.emit         # queued onto the GUI thread
        self.hotkeys = Hotkeys(self.app)
        hotkeys = dict(DEFAULTS["hotkeys"], **(config.get("hotkeys") or {}))
        for name, combo in hotkeys.items():
            handler = (self.toggle_voice if name == "voice" else self.peek.look_now if name == "看屏幕"
                       else (lambda n=name: self.clipboard_task(n)))
            if name != "voice":
                handler = (lambda h=handler: self._remind_gate() if self.gated else h())
            if not self.hotkeys.register(combo, handler):
                self.history.add_line("系统", f"快捷键 {combo} 被别的程序占用了，可以在 config.yaml 的 hotkeys 里换一个。")
        self.set_outfit(self.state.get("outfit", DEFAULT_OUTFIT), save=False)
        self.anim_timer = QTimer(self)
        self.anim_timer.timeout.connect(self._idle_animation)
        self.anim_timer.start(1000)
        self.preview = None
        self.engine_ready = False

        self._setup_tray()
        if self.gated:
            QTimer.singleShot(1200, self._ask_gate)
            # Every quiz line in the voice cache, so the next start-up speaks at once.
            self.voice.keep_ready([(str(config["start_question"]).strip(), "期待")]
                                  + [(line, face) for face, _, line in self.GATE_WRONG + [self.GATE_FAIL, self.GATE_PASS]])
        if PREVIEW_ONLY:
            self.show_preview()
        elif not self.gated:  # otherwise the model is loaded once the question is answered
            threading.Thread(target=self._warm_up_then_greet, daemon=True).start()

    # ----- UI helpers -----
    def _setup_tray(self):
        self.tray = QSystemTrayIcon(QIcon(config["icon_image"]), self)
        self.tray.setToolTip(config["window_name"])
        self.tray_menu = self._build_menu()
        self.tray_gate_menu = self._build_gate_menu()
        self.tray.setContextMenu(self.tray_gate_menu if self.gated else self.tray_menu)
        self.tray.activated.connect(
            lambda reason: self.toggle_pet() if reason == QSystemTrayIcon.Trigger else None)
        self.tray.show()

    def _build_menu(self):
        menu = QMenu()
        keys = config.get("hotkeys") or {}
        menu.addAction("输入框", self.toggle_input)  # the voice island comes with it
        call = menu.addAction("结束语音聊天" if self.call.active else "语音聊天", self.toggle_call)
        self.call_actions.append(call)
        menu.addMenu(self._mic_menu(menu))
        menu.addMenu(self._phone_menu(menu))
        menu.addSeparator()

        menu.addMenu(self._outfit_menu(menu))

        company = menu.addMenu("陪伴")
        company.addAction("好感度与心情", self.show_mood)
        company.addAction("纪念日…", self.edit_anniversaries)
        company.addSeparator()
        for behavior in self.behaviors:
            company.addAction(behavior.menu_action(company))
            for item in behavior.menu_items(company):
                company.addAction(item)
        company.addSeparator()
        company.addAction("让她安静", self.hush)

        clip = menu.addMenu("剪贴板助手")
        for kind in CLIP_TASKS:
            label = f"{kind}（{keys[kind]}）" if kind in keys else kind
            clip.addAction(label, lambda k=kind: self.clipboard_task(k))

        memory = menu.addMenu("记忆")
        memory.addAction("对话历史", self.show_history)
        memory.addAction("查看长期记忆", self._open_memory)
        memory.addAction("她的日记", self._open_diary)
        memory.addSeparator()
        memory.addAction("清空聊天记录", self._clear_memory)
        memory.addAction("忘掉长期记忆", self._forget_long_term)

        modes = menu.addMenu("模式")
        for name, settings in (config.get("modes") or {}).items():
            # A plain tick like 陪伴's (an exclusive group draws a round dot); set_mode keeps one ticked.
            act = QAction(settings.get("label", name), modes, checkable=True)
            act.setChecked(name == config["mode"])
            act.triggered.connect(lambda _, n=name: self.set_mode(n))
            modes.addAction(act)
            self.mode_actions.append((name, act))

        menu.addSeparator()
        menu.addAction("显示 / 隐藏亚托莉", self.toggle_pet)
        menu.addAction("退出", self.quit)
        return menu

    def _build_gate_menu(self):
        """While the start-up question is unanswered: only ways to answer it, and to leave."""
        menu = QMenu()
        menu.addAction("输入框", self.toggle_input)
        call = menu.addAction("结束语音聊天" if self.call.active else "语音聊天", self.toggle_call)
        self.call_actions.append(call)
        menu.addSeparator()
        menu.addAction("退出", self.quit)  # before the quiz: no diary, no memory update
        return menu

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
        self._show_bubble(text)
        self.pet.set_expression(expression, hold=6.0, flourish=False)
        self.voice.say(self.gen_id, text, expression, [action] if action else [], keep=True)
        if not self.voice.enabled:
            self.bubble.hide_later(6000)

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
        if not self.pet.isVisible():
            self.pet.show()
        if self.ears.listening:
            self.ears.cancel()  # the mic must not take her question for your answer
        self._say_line(str(config["start_question"]).strip(), "期待", "歪头")

    def _remind_gate(self):
        self.quick_note(f"先答题再说！{str(config['start_question']).strip()}", 3500)

    def _check_gate(self, text):
        if getattr(self, "quitting", False) or getattr(self, "gate_failed", False):
            return
        said = text.strip().lower()
        if any(a in said for a in self.gate_answers):
            self.gated = False
            self.tray.setContextMenu(self.tray_menu)
            self.last_activity = time.time()
            expression, action, line = self.GATE_PASS
            self._say_line(line, expression, action)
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
            if self.playing and self.playing[0] == gen:
                self.gate_heard = True
            heard = getattr(self, "gate_heard", False)
            if not heard or self.playing or self.audio_queue:
                QTimer.singleShot(200, lambda: self._quit_after_line(gen, since))
                return
        elif not self.voice.enabled and waited < 3:
            QTimer.singleShot(200, lambda: self._quit_after_line(gen, since))
            return
        self.quit()

    def hush(self):
        """让她安静: stop talking right now — voice, mouth, bubble and the reply in progress."""
        self.interrupt()
        self.pet.stop_lipsync()
        self.bubble.hide_timer.stop()
        self.bubble.hide()
        self.reply_text = ""
        self.last_activity = time.time()

    def toggle_pet(self):
        if self.pet.isVisible():
            self.pet.hide()
            self.input_bar.hide()
            self.island.hide()
            self.ears.cancel()
            self.history.hide()
            self.bubble.hide()
        else:
            self.pet.show()

    def toggle_input(self):
        self.last_activity = time.time()
        if self.call.active:  # the bar comes back after the call
            self.input_after_call = not self.input_after_call
            return
        if self.input_bar.isVisible():
            self.input_bar.hide()
            if not self.ears.listening and self.island.state == "idle":
                self.island.hide()
        else:
            self._place_input()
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
            area, pg = self._screen_area(), self.pet.geometry()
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
        screen = self.app.screenAt(self.pet.geometry().center()) or self.app.primaryScreen()
        return screen.availableGeometry()

    def _reposition(self):
        """She was dragged or resized: keep the input bar at her feet and the bubble on her."""
        if self.input_bar.isVisible() or self.island.isVisible():
            self._place_input()
        self._place_bubble()

    def _place_input(self):
        """Centre the bar under her feet; if that is off screen, overlap her feet instead."""
        area, pg = self._screen_area(), self.pet.geometry()
        if self.call.active:  # on a call the phone pill sits alone, centred under her feet
            w = VoiceIsland.WIDTHS["call"]
            cx = pg.left() + int(pg.width() * FEET_CENTER_X)
            cx = min(max(cx, area.left() + w // 2), area.right() - w // 2)
            y = min(pg.bottom() + 4, area.bottom() - VoiceIsland.HEIGHT - 4)
            self.island.place(cx, y, center=True)
            return
        width = max(260, min(420, int(pg.width() * 0.9)))
        self.input_bar.setFixedWidth(width)
        # She stands a little right of the window centre (feet at ~0.47-0.62 of its width).
        x = pg.left() + int(pg.width() * FEET_CENTER_X) - width // 2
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
        area, pg = self._screen_area(), self.pet.geometry()
        bx = pg.center().x() - self.bubble.width() // 2
        by = pg.top() + int(pg.height() * 0.05) - self.bubble.height()
        bx = min(max(bx, area.left()), area.right() - self.bubble.width())
        self.bubble.move(bx, max(by, area.top()))

    def _show_bubble(self, text):
        if not self.pet.isVisible():
            return
        self.bubble.set_text(text)
        self._place_bubble()
        self.bubble.show()

    # ----- voice input -----
    def toggle_voice(self):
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
        if not self.pet.isVisible():
            self.pet.show()
        if self.gated and self._busy():
            # She is still asking the start-up question: listen once she has finished it.
            self.island.show()
            self.island.set_state("note", "等她问完…")
            QTimer.singleShot(300, self._listen_after_question)
            return
        self.hush()  # she must not hear herself
        self._place_input()
        self.island.show()
        self.island.raise_()
        self.last_activity = time.time()
        self.ears.start()

    def _listen_after_question(self):
        if self.ears.listening or not self.pet.isVisible():
            return
        if self.gated and self._busy():
            QTimer.singleShot(300, self._listen_after_question)
            return
        self.island.set_state("idle")
        self.toggle_voice()

    def _on_voice_state(self, state):
        if state == "idle" and self.island.state == "note":
            return
        self.island.set_state(state)
        if state == "listening":
            self.pet.set_expression("期待", hold=20.0, flourish=False)
            self.pet.play("凑近")
        elif state == "idle":
            QTimer.singleShot(2500, self._maybe_hide_island)

    def _maybe_hide_island(self):
        """The island lives beside the input bar; alone it only shows while in use."""
        if not (self.input_bar.isVisible() or self.ears.listening or self.call.active
                or self.island.state != "idle"):
            self.island.hide()

    # ----- call mode -----
    # 语音聊天: you are at your desk talking to her out loud (no phone line), and
    # she is right there on the screen, so she must not act as if you could not see her.
    CALL_HINT = ("（主人正在开着麦克风和你面对面语音聊天：你就在他的桌面上，他看得见你。"
                 "像当面说话一样自然、口语地回答，一般一两句话就好。）")

    # 手机通话: he is away from the computer, out somewhere, and only hears her.
    PHONE_HINT = ("（这是电话：主人不在电脑前，正在外面用手机和你通话，只听得到你的声音，"
                  "看不见你，你也看不到他那边。像打电话一样自然、口语地回答，一般一两句话就好；"
                  "动作和表情他看不到，想让他知道的心情就用话说出来。）")
    PHONE_CONTEXT = ("主人现在不在电脑前，正在外面用手机和你打电话：他只听得到你的声音，看不见你；"
                     "电脑屏幕上开着的东西不是他现在在做的事。")

    def toggle_call(self, remote=False):
        """语音聊天 / 结束: keep the microphone open and talk back and forth.
        remote: the call comes from the phone (手机通话), which is mic and speaker."""
        if self.call.active:
            was_phone = self.call.remote
            if was_phone:  # the rest of what she was saying would come out of the computer
                self.hush()
            self.call.hang_up()
            if was_phone and self.phone:
                self.phone.send({"type": "state", "calling": False})
            self.island.set_state("idle")
            self._set_call_menu(False)
            self.history.add_line("系统", "手机通话结束了" if was_phone else "结束了语音聊天")
            self._place_input()
            if self.input_after_call:
                self.input_bar.show()
            else:
                self.island.hide()
            return
        if not self.ears.available():
            self._on_status("还没有语音识别模型：把 SenseVoice 模型放进 models/asr（见 README）。")
            return
        if self.ears.listening:
            self.ears.cancel()
        if not self.pet.isVisible():
            self.pet.show()
        if remote:
            self.hush()  # what she was saying started on the computer's speakers
        if not self.call.start(remote=remote):
            return
        self.input_after_call = self.input_bar.isVisible()
        self.input_bar.hide()  # only the phone stays, under her
        self._set_call_menu(True)
        self._place_input()
        self.island.show()
        self.island.raise_()
        self.island.set_state("call")
        if remote:
            self.history.add_line("系统", "主人用手机打来了电话")
            self.send("", "（主人在外面，用手机给你打来了电话，想听听你的声音。像接起电话那样自然地打个招呼，"
                          "可以问问他在哪儿、在干什么，一两句话就好。）",
                      record_as="（主人在外面用手机给你打电话）", from_user=False)
            return
        self.history.add_line("系统", "开始语音聊天（戴耳机效果最好）")
        self.send("", "（主人打开了语音聊天，想和你直接说话。你就在他桌面上，他看得见你；"
                  "自然地打个招呼，一句话就好。）",
                  record_as="（主人开始和你语音聊天）", from_user=False)

    def _set_call_menu(self, active):
        # A call wants quick answers: shorter first clip, takes checked by length, not by ear.
        self.voice.quick = active
        self.engine.first_min = 3 if active else MIN_SENTENCE
        for act in self.call_actions:
            act.setText("结束语音聊天" if active else "语音聊天")

    def _on_call_speech(self):
        """You started talking: she stops at once, like on a real call."""
        if not self.call.active:
            return
        self.heard_her = self.reply_text
        self.last_activity = time.time()
        if self._busy():
            self.hush()

    def _on_call_text(self, text):
        if not self.call.active:
            return
        text = (text or "").strip()
        if not text or self._is_her_echo(text):
            return
        self.island.set_state("call")
        if self.call.remote and self.phone:
            self.phone.send({"type": "heard", "text": text})
        hint = self.PHONE_HINT if self.call.remote else self.CALL_HINT
        self.send(text, f"{text}\n{hint}", record_as=text)

    def _is_her_echo(self, text):
        """Her own voice, picked up by the microphone, recognised as if you had said it."""
        import difflib
        from voice import _pinyin
        her = strip_tags(self.heard_her or "") + strip_tags(self.reply_text or "")
        a, b = _pinyin(text), _pinyin(her)
        if len(a) < 3 or not b:
            return False
        # Echo comes back as whole runs of her words. Syllables scattered over a long reply
        # do not count: "等一下" would otherwise be "found" in almost anything she says.
        blocks = difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks()
        if sum(m.size for m in blocks if m.size >= 3) / len(a) >= 0.7:
            print(f"[call] ignored her own echo: {text}")
            return True
        return False

    def _on_voice_text(self, text):
        self.mic_closed_at = time.time()  # see _pump_audio
        if text:
            self.island.set_state("idle")
            self.send(text, text)
        else:
            self.island.set_state("note", "没听清呢…")
            QTimer.singleShot(2600, self._maybe_hide_island)
            self.pet.set_expression("疑惑", hold=3.0, flourish=False)

    # ----- conversation -----
    def send(self, display, prompt, record_as=None, from_user=True):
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
        self.generating = True
        self.reply_text = ""
        self.filler_played = False
        if from_user:
            self.floor.user_spoke()
            self.history.add_line(config["user_name"], display)
            # "（摸了摸你的头）", "（翻译剪贴板：…）": things the pet writes itself, not words.
            if display and not display.startswith("（"):
                self._danmaku(display)
                self._mood_changed(self.mood.on_user_text(display))
        self.last_activity = time.time()
        self._show_bubble("…")

        def is_current():
            return gen == self.gen_id

        def on_event(kind, *args):
            self.bridge.llm_event.emit(gen, kind, args)

        threading.Thread(target=self.engine.chat,
                         args=(prompt, record_as or display, is_current, on_event),
                         daemon=True).start()

    def interrupt(self):
        """Stop current speech and any reply in progress."""
        self.gen_id += 1
        self.voice.cancel_before(self.gen_id)
        self.generating = False
        for _, path, _, _ in self.audio_queue:
            if path:
                _remove(path)
        self.audio_queue.clear()
        self._stop_playback()
        self.pet.stop_lipsync()

    def _on_llm_event(self, gen, kind, args):
        if kind == "greet":
            self._greet()
            return
        if gen != self.gen_id:
            return
        if kind == "text":
            fresh = not self.reply_text
            self.reply_text += args[0].replace("**", "")
            self._show_bubble(self.reply_text.strip() or "…")
            if self.call.active and self.call.remote and self.phone and strip_tags(self.reply_text).strip():
                self.phone.send({"type": "said", "text": strip_tags(self.reply_text).replace("**", "").strip(),
                                 "fresh": fresh})
        elif kind == "expression":
            if not self.playing and not self.audio_queue:
                self.pet.set_expression(args[0], flourish=False)  # instant feedback while thinking
        elif kind == "sentence":
            self.voice.say(gen, args[0], args[1], args[2])
        elif kind == "tool":
            # args: (tool name, status text). Look busy while the tool runs.
            if not self.playing and not self.audio_queue:
                self.pet.set_expression("思考", hold=20.0, flourish=False)
                self.pet.play("东张西望")
            if not self.reply_text.strip() and not self.filler_played:
                self.filler_played = self.voice.filler(self.gen_id)
            status = f"（{args[1]}）"
            self.history.add_line("系统", args[1])
            shown = self.reply_text.strip()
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
                self.history.add_line(config["chat_robot_name"], strip_tags(args[0]).replace("**", "").strip())
            if not self.voice.enabled:
                self.bubble.hide_later(8000)

    def _on_status(self, msg):
        print(msg)
        self.history.add_line("系统", msg)
        self._show_bubble(msg)
        self.bubble.hide_later(8000)

    def _clear_memory(self):
        self.engine.clear_history()
        self.history.log.clear()
        self.history.add_line("系统", "聊天记录已清空（长期记忆还在）。")

    def _open_memory(self):
        path = os.path.abspath(config["memory_file"])
        if not os.path.exists(path):
            self.history.add_line("系统", "还没有长期记忆：多聊几句后会自动整理。")
            self.show_history()
            return
        os.startfile(path)

    def _open_diary(self):
        """Her diary: one file per day, written when you quit (退出)."""
        if not os.path.isdir(DIARY_DIR) or not os.listdir(DIARY_DIR):
            self.history.add_line("系统", "她还没写过日记：多聊几句，退出时她会写下今天的事。")
            self.show_history()
            return
        os.startfile(os.path.abspath(DIARY_DIR))

    def _forget_long_term(self):
        from PyQt5.QtWidgets import QMessageBox
        sure = QMessageBox.question(None, "忘掉长期记忆", "真的要让她忘掉所有长期记忆吗？这一步不能撤销。",
                                    QMessageBox.Yes | QMessageBox.No, QMessageBox.No)
        if sure != QMessageBox.Yes:
            return
        self.engine.clear_memory()
        self.history.add_line("系统", "长期记忆已清空。")

    # ----- audio queue -----
    def _on_audio_ready(self, gen, path, expression, actions):
        if gen != self.gen_id:
            if path:
                _remove(path)
            return
        self.audio_queue.append((gen, path, expression, actions))

    def _animate(self, expression, actions):
        flourish = None
        if expression:
            # A flourish (e.g. 害羞 -> 扭捏) only plays when the model gave no action itself.
            flourish = self.pet.set_expression(expression, hold=14.0, flourish=not actions)
        for name in actions:
            if name.startswith(OUTFIT_TAG_PREFIX):
                self.set_outfit(name[len(OUTFIT_TAG_PREFIX):])
            elif name == "换睡衣":
                self.set_outfit(NIGHT_OUTFIT)
            elif name == "换回衣服":
                self.set_outfit(self.state.get("day_outfit", DEFAULT_OUTFIT))
            else:
                self.pet.play(name)
        if flourish or actions:
            self.next_idle_anim = time.time() + random.uniform(12, 25)

    def _still_playing(self):
        if self.playing and self.playing[2]:  # on the phone
            return time.time() < self.phone_until
        return pygame.mixer.get_init() and pygame.mixer.music.get_busy()

    def _pump_audio(self):
        if self.playing and self._still_playing():
            return
        if not self._busy():
            # Let the audio device go when she is quiet, so Bluetooth headphones can
            # switch to another device instead of staying held by an idle stream.
            if pygame.mixer.get_init() and time.time() - self.quiet_since > SPEAKER_RELEASE:
                pygame.mixer.quit()
        else:
            self.quiet_since = time.time()
        if self.playing:
            self._stop_playback()
        # Tag-only items carry no audio: animate and move straight on.
        while self.audio_queue and not self.audio_queue[0][1]:
            _, _, expression, actions = self.audio_queue.pop(0)
            self._animate(expression, actions)
        if self.audio_queue:
            # Right after voice input a Bluetooth headset is still switching back from its
            # hands-free mode: wait, then open the output afresh, or the line is not heard.
            closed = getattr(self, "mic_closed_at", 0.0)
            if not self.call.active and time.time() - closed < MIC_SETTLE:
                return
            if pygame.mixer.get_init() and getattr(self, "mixer_opened_at", 0.0) < closed:
                pygame.mixer.quit()
            gen, path, expression, actions = self.audio_queue.pop(0)
            if self.call.active and self.call.remote and self.phone and self.phone.connected:
                self._play_on_phone(gen, path, expression, actions)
                return
            try:
                if not pygame.mixer.get_init():
                    pygame.mixer.init()
                    self.mixer_opened_at = time.time()
                pygame.mixer.music.load(path)
                pygame.mixer.music.play()
            except pygame.error as e:
                print(f"Playback failed: {e}")
                _remove(path)
                return
            print(f"[audio] playing {os.path.basename(path)}")
            self.pet.start_lipsync(path)
            self._animate(expression, actions)
            self.playing = (gen, path, False)
            if self.call.active:
                self.call.play(path)
            self.bubble.hide_timer.stop()
        elif not self.generating and self.bubble.isVisible() and not self.bubble.hide_timer.isActive():
            self.bubble.hide_later(6000)

    def _play_on_phone(self, gen, path, expression, actions):
        """手机通话: the clip goes to the phone; she moves and lip-syncs here as usual."""
        import soundfile as sf
        try:
            with open(path, "rb") as f:
                data = f.read()
            seconds = sf.info(path).duration
        except (OSError, RuntimeError) as e:
            print(f"Phone playback failed: {e}")
            _remove(path)
            return
        self.phone_clip += 1
        self.phone.send_clip(self.phone_clip, data)
        self.phone_until = time.time() + seconds + 3.0  # unless the phone says "played" sooner
        print(f"[phone] playing {os.path.basename(path)}")
        self.pet.start_lipsync(path)
        self._animate(expression, actions)
        self.playing = (gen, path, True)
        self.call.play(path)
        self.bubble.hide_timer.stop()

    def _on_phone_played(self, clip_id):
        if clip_id == self.phone_clip:
            self.phone_until = 0.0

    def _stop_playback(self):
        self.call.play(None)
        if self.playing:
            if self.playing[2]:
                if self.phone and time.time() < self.phone_until:
                    self.phone.send({"type": "stop"})
                self.phone_until = 0.0
            elif pygame.mixer.get_init():
                pygame.mixer.music.stop()
                try:
                    pygame.mixer.music.unload()
                except (AttributeError, pygame.error):
                    pass
            _remove(self.playing[1])
            self.playing = None
            self.quiet_since = time.time()

    def _busy(self):
        return self.generating or self.playing is not None or bool(self.audio_queue)

    # ----- what behaviours (features/) may use -----
    def busy(self):
        return self._busy()

    def visible(self):
        return self.pet.isVisible()

    def on_call(self):
        return self.call.active

    def on_phone(self):
        return self.call.active and self.call.remote

    def typing(self):
        return self.input_bar.isVisible() and bool(self.input_bar.entry.text().strip())

    def save_state(self):
        self._save_state()

    def system_line(self, text):
        self.history.add_line("系统", text)

    def quick_note(self, text, ms=3000):
        """A line in her bubble, hidden after ms (0: left up)."""
        self._show_bubble(text)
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
        self.pet.set_expression(expression, hold=6.0, flourish=False)
        self.pet.play(*actions)
        if reply:
            self.last_touch_reply = t
            if repeats > 1:
                window = self.REPEAT_WINDOW.get(kind, 60)
                what += f"（{'三分钟' if window >= 180 else '一分钟'}里第 {repeats} 次了）"
            self.send(display, f"（{what}。这一次你{way}，脸上是[{expression}]的表情。"
                               f"用你自己的话简短反应，开头的表情标签用 [{expression}] 或相近的，{limits}"
                               "不要重复你之前说过的句子。）")

    def _on_poke(self, region):
        if self.gated:
            return  # no reactions before the start-up question is answered
        self._touch(region, reply_cooldown=4)

    def _on_petted(self):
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
        if self.on_phone():
            parts.append(self.PHONE_CONTEXT)
        parts += [b.context() for b in self.behaviors if not (self.on_phone() and b is self.peek)]
        parts = [x for x in parts if x]
        return "\n".join(parts)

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
        pg = self.pet.geometry()
        self._float(text, QPoint(pg.left() + int(pg.width() * FEET_CENTER_X), pg.top() + int(pg.height() * 0.32)),
                    rise=60, seconds=4.5, size=13, end_scale=0.9)

    def _float(self, text, center, **kw):
        """Fire-and-forget floating text (kept referenced until it closes itself)."""
        if not self.pet.isVisible():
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
            pg = self.pet.geometry()
            self._float(text, QPoint(pg.left() + int(pg.width() * FEET_CENTER_X), pg.top() + int(pg.height() * 0.35)),
                        rise=50, seconds=3.0, size=13, end_scale=0.9)
        else:
            self._show_bubble(text)
            self.bubble.hide_later(3000)

    def _danmaku(self, text):
        """What you just said floats up from the input bar and fades away."""
        if self.input_bar.isVisible():
            g = self.input_bar.geometry()
            center = QPoint(g.center().x(), g.top() - 18)
        else:
            pg = self.pet.geometry()
            center = QPoint(pg.left() + int(pg.width() * FEET_CENTER_X), pg.bottom() - 30)
        short = text if len(text) <= 30 else text[:29] + "…"
        self._float(short, center, rise=170, seconds=2.8, size=14)

    def _heart(self, delta):
        """♥ +2 / ♥ -1 near her chest when affection moves noticeably."""
        if abs(delta) < 1.5:
            return
        pg = self.pet.geometry()
        center = QPoint(pg.left() + int(pg.width() * (FEET_CENTER_X + 0.12)), pg.top() + int(pg.height() * 0.38))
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
        if self._busy() or not self.pet.isVisible() or not self.engine_ready or self.gated:
            return False
        self.state["celebrated"] = today
        self._save_state()
        what = "、".join(names)
        self.pet.set_expression("开心", hold=10.0, flourish=False)
        self.pet.play("蹦跳")
        self.send("", f"（系统提示：今天是{what}！请你以亚托莉的身份，满怀心意、热热闹闹地为主人庆祝，"
                      "说出你为这一天准备的话。不要提到“系统提示”。）",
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
        if not self.pet.isVisible():
            self.pet.show()
        clipped = text[:1500] + ("……（后面省略）" if len(text) > 1500 else "")
        if kind == "翻译":
            chinese = sum(1 for c in text if "\u4e00" <= c <= "\u9fff")
            task = task.format(target="英文" if chinese > len(text) * 0.3 else "中文")
        prompt = (f"（系统提示：主人复制了下面这段文字，想让萝卜子帮忙{kind}。请{task}。"
                  "先用一句话以亚托莉的口吻回应，然后认真完成；不要用 Markdown，不要提到“系统提示”。）\n"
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
        os.makedirs(os.path.dirname(config["state_file"]) or ".", exist_ok=True)
        with open(config["state_file"], "w", encoding="utf-8") as f:
            json.dump(self.state, f, ensure_ascii=False, indent=1)

    def set_outfit(self, name, save=True):
        name = OUTFIT_ALIASES.get(name, name)
        if name not in OUTFITS:
            name = DEFAULT_OUTFIT  # e.g. an outfit saved in state.json that no longer exists
        self.pet.outfit.set_outfit(name)
        self.state["outfit"] = name
        if OUTFITS[name]["garment"] != "camisole":
            self.state["day_outfit"] = name
        if save:
            self._save_state()

    def _mic_menu(self, parent=None):
        """麦克风: which one she listens with (e.g. a Bluetooth headset's, to talk from
        across the room). Filled each time it opens, so a headset connected later shows."""
        menu = QMenu("麦克风", parent)
        menu.aboutToShow.connect(lambda m=menu: self._fill_mic_menu(m))
        return menu

    def _fill_mic_menu(self, menu):
        menu.clear()
        current = config.get("mic_device") or ""
        recording = self.ears.listening or self.call.active
        names = mic_names(refresh=not recording)  # a refresh would cut the mic off
        choices = [("跟随系统默认", "")] + [(n, n) for n in names]
        if current and not any(current in n for n in names):
            choices.append((f"{current}（没连上，先用默认的）", current))
        for label, value in choices:
            act = QAction(label, menu, checkable=True)
            act.setChecked(value == current or bool(value and current and current in value))
            act.triggered.connect(lambda _, v=value: self._choose_mic(v))
            menu.addAction(act)
        if recording:
            menu.addSeparator()
            menu.addAction("（正在收音：下次开麦时换）").setEnabled(False)

    def _choose_mic(self, name):
        config["mic_device"] = name
        self.state["mic_device"] = name
        self._save_state()
        self.history.add_line("系统", f"麦克风：{name or '跟随系统默认'}")

    # ----- 手机通话 -----
    def _phone_menu(self, parent=None):
        """手机通话: a page on the home Wi-Fi to call her from the phone."""
        menu = QMenu("手机通话", parent)
        menu.aboutToShow.connect(lambda m=menu: self._fill_phone_menu(m))
        return menu

    def _fill_phone_menu(self, menu):
        menu.clear()
        on = self.phone is not None
        act = QAction("开启", menu, checkable=True)
        act.setChecked(on)
        act.triggered.connect(lambda checked: self._phone_server(checked))
        menu.addAction(act)
        if on:
            addr = self.phone.url or "（正在准备…）"
            menu.addAction(f"地址：{addr}", self._show_phone_info)
            menu.addAction(f"配对码：{self.phone.pin}", self._show_phone_info)
            menu.addAction("手机已连上" if self.phone.connected else "手机还没连上").setEnabled(False)

    def _phone_server(self, on):
        if on and self.phone is None:
            self.phone = PhoneServer(
                config, next((p for p in (config.get("phone_image"), config["icon_image"]) if p and os.path.exists(p))),
                on_ready=self.bridge.phone_ready.emit, on_start=self.bridge.phone_start.emit,
                on_hangup=self.bridge.phone_hangup.emit, on_audio=self.call.feed,
                on_played=self.bridge.phone_played.emit, on_connected=self.bridge.phone_connected.emit)
            self.phone.start()
            self.history.add_line("系统", "手机通话：正在打开…（第一次要申请证书，可能要一两分钟）")
        elif not on and self.phone is not None:
            if self.call.active and self.call.remote:
                self.toggle_call()
            self.phone.stop()
            self.phone = None
            self.history.add_line("系统", "手机通话已关闭")
        if self.state.get("phone_on") != on:
            self.state["phone_on"] = on
            self._save_state()

    def _on_phone_ready(self, url, note):
        if note:
            self.history.add_line("系统", f"手机通话：{note}")
        if not url:
            self._on_status(note or "手机通话没能打开")
            return
        self._show_phone_info()

    def _show_phone_info(self):
        if not self.phone:
            return
        self.history.add_line("系统", f"手机通话：在手机上（连家里 Wi-Fi）打开 {self.phone.url} ，"
                                    f"配对码 {self.phone.pin}")
        self.show_history()

    def _on_phone_connected(self, connected):
        self.history.add_line("系统", "手机连上了" if connected else "手机断开了")

    def _outfit_menu(self, parent=None):
        menu = QMenu("换装", parent)
        current = self.pet.outfit.name
        for name, info in OUTFITS.items():
            act = QAction(name, menu, checkable=True)  # the same tick as the 陪伴 switches
            act.setChecked(name == current)
            menu.addAction(act)
            act.setToolTip(info["hint"])
            act.triggered.connect(lambda _, n=name: self._choose_outfit(n))
        menu.addSeparator()
        menu.addAction("表情动作预览", self.show_preview)
        menu.aboutToShow.connect(lambda m=menu: self._refresh_outfit_menu(m))
        return menu

    def _refresh_outfit_menu(self, menu):
        current = self.pet.outfit.name
        for act, name in zip(menu.actions(), OUTFITS):
            act.setChecked(name == current)

    def set_mode(self, name):
        """Switch performance mode: model, persona and context size, from the 模式 menu."""
        name, settings = _mode_settings(name)
        for mode, action in self.mode_actions:
            action.setChecked(mode == name)
        if name == config["mode"]:
            return
        previous = config["mode"]
        config["mode"] = name
        self.state["mode"] = name
        self._save_state()
        label = settings.get("label", name)
        self.history.add_line("系统", f"切换到{label}模式（{settings.get('chat_model')}）")
        self._note(f"切换到{label}模式…")

        def switch():
            model = settings.get("chat_model", "")
            if settings.get("api") == "openai":
                if not cloud_api_key(config):
                    self.bridge.mode_failed.emit(previous, "还没有云端 API key：在 config.yaml 里填 cloud_api_key，"
                                                           "或用 cloud_api_key_file 指向存 key 的文本文件")
                    return
                installed = True
            else:
                try:
                    installed = requests.post(config["ollama_url"].replace("/api/chat", "/api/show"),
                                              json={"model": model}, timeout=(5, 20)).status_code == 200
                except requests.RequestException:
                    installed = True  # Ollama not reachable: let the normal error show later
            if not installed:
                modelfile = "ollama/ATRI-lite.Modelfile" if "lite" in model.lower() else "ollama/ATRI.Modelfile"
                self.bridge.mode_failed.emit(previous, f"还没安装 {model}，先运行：ollama create "
                                                       f"{model.split(':')[0]} -f {modelfile}")
                return
            # Let a reply that is still being written finish on the old model first.
            for _ in range(240):
                if not self.generating:
                    break
                time.sleep(0.5)
            self.engine.set_mode(settings)
            self.engine.warm_up()
            self.bridge.status_note.emit(f"{label}模式准备好啦~")

        threading.Thread(target=switch, daemon=True).start()

    def _mode_failed(self, previous, message):
        config["mode"] = previous
        self.state["mode"] = previous
        self._save_state()
        for mode, action in self.mode_actions:
            action.setChecked(mode == previous)
        self._on_status(message)

    def _choose_outfit(self, name):
        self.set_outfit(name)
        self.pet.play("摇摆")
        self.pet.set_expression("开心", hold=4.0, flourish=False)

    def _on_drag_started(self):
        if self.gated:
            return  # no reactions before the start-up question is answered
        # Picking her up cuts off whatever she was saying.
        if self._busy():
            self.hush()
        self.was_shaken = False
        self.carry_now = self._moments(self._repeats("carried"))
        expression, actions = reactions.lifted(self.carry_now)
        self.pet.set_expression(expression, hold=3.0, flourish=False)
        self.pet.play(*actions)
        drag = self.drag_count = getattr(self, "drag_count", 0) + 1
        # Only a real carry gets words, not a quick nudge into place.
        QTimer.singleShot(700, lambda: self._still_carried(drag))

    def _still_carried(self, drag):
        if drag == self.drag_count and self.pet._dragged and self.pet._press_global is not None \
                and not self.was_shaken:
            self._react("carried", self.carry_now, cooldown=12, repeats=len(self.touch_times["carried"]))

    def _on_shaken(self):
        if self.gated:
            return  # no reactions before the start-up question is answered
        first = not self.was_shaken
        self.was_shaken = True
        # Shaking always wins over the "let me go" line that may be on its way.
        if first:
            self.hush()
            self.last_touch_reply = 0
            self.shake_count = self._repeats("shaken")  # one shake = one drag, however long
        self._react("shaken", self._moments(self.shake_count), cooldown=8, repeats=self.shake_count)

    def _on_drag_finished(self, distance):
        if self.gated:
            return  # no reactions before the start-up question is answered
        self.last_activity = time.time()
        if self.was_shaken:  # keep the face she reacted with, still dizzy
            if self.reaction and self.reaction[0] == "shaken":
                self.pet.set_expression(self.reaction[2][0], hold=5.0, flourish=False)
            self.pet.play("晕")
        else:
            self.pet.play("晕" if distance > 400 else "歪头")

    def _idle_animation(self):
        now = time.time()
        if now - getattr(self, "_celebrate_checked", 0) > 30:
            self._celebrate_checked = now
            self._celebrate_if_due()  # e.g. she is still running when the day begins
        hour = time.localtime(now).tm_hour
        if config["auto_pajamas"]:
            night = hour >= 23 or hour < 7
            if self.pajama_state is not None and night != self.pajama_state:
                # Only at the 23:00 / 07:00 boundaries, so a manual choice is kept otherwise.
                self.set_outfit(NIGHT_OUTFIT if night else self.state.get("day_outfit", DEFAULT_OUTFIT))
            self.pajama_state = night
        if not config["idle_animations"] or not self.pet.isVisible():
            return
        if self._busy() or self.pet.anim.busy(now) or now < self.next_idle_anim:
            return
        self.pet.play(pick_idle_action(hour))
        self.next_idle_anim = now + random.uniform(10, 25)

    def show_preview(self):
        if self.preview is None:
            self.preview = PreviewPanel(self.pet, self.set_outfit)
        self.preview.show()
        self.preview.raise_()

    def _warm_up_then_greet(self, greet=True):
        self.engine.warm_up()
        self.engine_ready = True
        if greet and (config["greet_on_start"] or self._today_anniversaries()):
            self.bridge.llm_event.emit(-1, "greet", ())

    def _greet(self):
        if self.gated:
            return  # answering the start-up question is the greeting
        if self._busy() or self._celebrate_if_due():
            return
        thought = self.thoughts.take_due()
        also = f"另外，你心里一直记着：{thought['text']}，现在正好可以说起。" if thought else ""
        self.send("", "（系统提示：主人刚刚把你叫了出来。请结合现在的时间，用一两句话和主人打招呼。"
                      f"{also}不要提到“系统提示”。）",
                  record_as="（主人把你叫了出来）", from_user=False)

    QUIT_WAIT = 30.0  # seconds to wait for the memory update before quitting anyway

    def quit(self):
        """退出: she goes away at once; the chat is folded into long-term memory and cleared
        in the background (if the model does not answer in time, the chat is kept)."""
        if getattr(self, "quitting", False):
            return
        self.quitting = True
        for behavior in self.behaviors:
            behavior.stop()
        self.interrupt()
        self.hotkeys.unregister_all()
        self.ears.cancel()
        self.call.hang_up()
        if self.phone:
            self.phone.stop()
        self._save_state()
        for w in (self.pet, self.bubble, self.input_bar, self.island, self.history):
            w.hide()
        self.tray.setToolTip("她在写日记、整理记忆，马上退出…")
        done = threading.Event()
        if self.gated:  # nobody got past the start-up question: nothing to remember
            self.tray.hide()
            live2d.dispose()
            self.app.quit()
            return

        def tidy():
            try:
                ok = self.engine.remember_and_forget()
                print("Memory updated, chat cleared." if ok else "Memory update failed; chat kept.")
            finally:
                done.set()

        threading.Thread(target=tidy, daemon=True).start()
        start = time.time()

        def finish():
            if not done.is_set() and time.time() - start < self.QUIT_WAIT:
                QTimer.singleShot(200, finish)
                return
            self.tray.hide()
            live2d.dispose()
            self.app.quit()

        finish()


def _remove(path):
    try:
        os.remove(path)
    except OSError:
        pass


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
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)
    pet = AtriPet(app)
    sys.exit(app.exec_())
