"""ATRI desktop pet: a transparent Live2D window; click her to open the chat panel."""

import json
import math
import os
import random
import sys
import threading
import time

os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"
os.chdir(os.path.dirname(os.path.abspath(__file__)))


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
from PyQt5.QtCore import Qt, QTimer, QPoint, QObject, QAbstractNativeEventFilter, pyqtSignal
from PyQt5.QtGui import QColor, QCursor, QFont, QIcon, QPainter, QPainterPath, QPen, QSurfaceFormat
from PyQt5.QtWidgets import (
    QAction, QActionGroup, QApplication, QGridLayout, QHBoxLayout, QInputDialog, QLabel, QLineEdit, QMenu,
    QOpenGLWidget, QPushButton, QSystemTrayIcon, QTextBrowser, QVBoxLayout, QWidget,
)

from brain import ChatEngine, strip_tags
from ears import Ears
from companion import Activity, Mood, anniversaries_today, anniversary_prompt, parse_anniversaries
from motions import ACTIONS, EXPRESSIONS, OUTFIT_ACTIONS, OUTFIT_TAG_PREFIX, Animator, pick_idle_action
from outfits import ALIASES as OUTFIT_ALIASES, DEFAULT_OUTFIT, NIGHT_OUTFIT, OUTFITS, OutfitRenderer
from voice import Voice

LIVE2D_DIRECTORY = os.path.join("assets", "live2d")
FEET_CENTER_X = 0.545  # where her feet are, as a fraction of the pet window's width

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
    "persona_file": "persona.md",
    "user_name": "主人",
    "chat_robot_name": "ATRI",
    "window_name": "ATRI",
    "icon_image": "assets/icons/icon.jpg",
    "pet_width": 360,
    "pet_height": 480,
    "lip_sync_strength": 2.5,
    "tts_enabled": True,
    "greet_on_start": True,
    "idle_chat_enabled": True,
    "idle_min_minutes": 3,
    "idle_max_minutes": 8,
    "idle_max_in_a_row": 3,
    "idle_animations": True,
    "auto_pajamas": True,
    "mode": "high",
    "anniversaries": [],     # [{date: "12-16", name: 主人的生日}]; editable in 陪伴 → 纪念日
    "watch_windows": False,  # 让她看我在干嘛: read the foreground window title (local only)
    "hotkeys": {"翻译": "Ctrl+Alt+T", "解释": "Ctrl+Alt+E", "voice": "Ctrl+Alt+V"},
    # Performance modes: each picks a model, a persona and how much context to keep.
    "modes": {
        "high": {"label": "高性能", "chat_model": "ATRI:latest", "persona_file": "persona.md",
                 "num_ctx": 8192, "history_max_messages": 30},
        "low": {"label": "低性能", "chat_model": "ATRI-lite:latest", "persona_file": "persona_lite.md",
                "num_ctx": 4096, "history_max_messages": 16},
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
    return merged


config = load_config()


def _mode_settings(name):
    modes = config.get("modes") or {}
    return name if name in modes else "high", modes.get(name) or modes.get("high") or {}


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


# ---------------------------------------------------------------- global hotkeys
class Hotkeys(QAbstractNativeEventFilter):
    """System-wide shortcuts (RegisterHotKey), e.g. Ctrl+Alt+T: translate the clipboard."""
    MODS = {"ctrl": 0x2, "alt": 0x1, "shift": 0x4, "win": 0x8}

    def __init__(self, app):
        super().__init__()
        self.handlers = {}
        app.installNativeEventFilter(self)

    def register(self, combo, handler):
        import ctypes
        keys = [k.strip().lower() for k in str(combo).split("+") if k.strip()]
        if not keys or len(keys[-1]) != 1:
            return False
        mods = 0x4000  # MOD_NOREPEAT
        for k in keys[:-1]:
            mods |= self.MODS.get(k, 0)
        hid = len(self.handlers) + 1
        if not ctypes.windll.user32.RegisterHotKey(None, hid, mods, ord(keys[-1].upper())):
            print(f"Hotkey {combo} is taken by another program")
            return False
        self.handlers[hid] = handler
        return True

    def unregister_all(self):
        import ctypes
        for hid in self.handlers:
            ctypes.windll.user32.UnregisterHotKey(None, hid)
        self.handlers.clear()

    def nativeEventFilter(self, event_type, message):
        if event_type == b"windows_generic_MSG":
            from ctypes import wintypes
            msg = wintypes.MSG.from_address(int(message))
            if msg.message == 0x0312 and msg.wParam in self.handlers:  # WM_HOTKEY
                QTimer.singleShot(0, self.handlers[msg.wParam])
                return True, 0
        return False, 0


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

    def resizeGL(self, w, h):
        if self.model:
            self.model.Resize(w, h)

    def paintGL(self):
        if not self.model:
            live2d.clearBuffer(0.0, 0.0, 0.0, 0.0)
            return
        cursor = self.mapFromGlobal(QCursor.pos())
        self.model.Drag(cursor.x(), cursor.y())  # eyes and head follow the mouse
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


# ---------------------------------------------------------------- speech bubble
class SpeechBubble(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool
                            | Qt.WindowDoesNotAcceptFocus)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        layout = QVBoxLayout(self)
        layout.setContentsMargins(16, 12, 16, 18)
        self.label = QLabel(self)
        self.label.setWordWrap(True)
        self.label.setMaximumWidth(300)
        self.label.setStyleSheet("color:#2b2b3a; font-size:14px; font-family:'Microsoft YaHei';")
        layout.addWidget(self.label)
        self.hide_timer = QTimer(self)
        self.hide_timer.setSingleShot(True)
        self.hide_timer.timeout.connect(self.hide)

    def set_text(self, text):
        self.hide_timer.stop()
        self.label.setText(text)
        self.label.adjustSize()
        self.adjustSize()

    def hide_later(self, ms=6000):
        self.hide_timer.start(ms)

    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        r = self.rect().adjusted(1, 1, -1, -8)
        path = QPainterPath()
        path.addRoundedRect(r.x(), r.y(), r.width(), r.height(), 14, 14)
        tail_x = r.center().x()
        path.moveTo(tail_x - 8, r.bottom())
        path.lineTo(tail_x, r.bottom() + 8)
        path.lineTo(tail_x + 8, r.bottom())
        p.fillPath(path.simplified(), QColor(255, 255, 255, 235))


# ---------------------------------------------------------------- input bar
class InputBar(QWidget):
    """Translucent one-line input under her feet. Enter sends, Esc hides."""

    send = pyqtSignal(str, str)  # display text, model prompt

    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setFixedHeight(40)
        row = QHBoxLayout(self)
        row.setContentsMargins(14, 4, 14, 4)
        row.setSpacing(8)
        self.entry = QLineEdit(self)
        self.entry.setPlaceholderText("今天想和萝卜子聊什么？")
        self.entry.setFrame(False)
        self.entry.setStyleSheet(
            "QLineEdit { background: transparent; color: #f2f2f2; font-size: 13px;"
            " font-family: 'Microsoft YaHei'; selection-background-color: #6a5acd; }")
        self.entry.returnPressed.connect(self._send_entry)
        row.addWidget(self.entry)

    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        r = self.rect().adjusted(1, 1, -1, -1)
        path = QPainterPath()
        path.addRoundedRect(r.x(), r.y(), r.width(), r.height(), 10, 10)
        p.fillPath(path, QColor(28, 28, 30, 215))
        p.setPen(QColor(255, 255, 255, 40))
        p.drawPath(path)

    def _send_entry(self):
        text = self.entry.text().strip()
        if text:
            self.entry.clear()
            self.send.emit(text, text)

    def keyPressEvent(self, e):
        if e.key() == Qt.Key_Escape:
            self.hide()
        else:
            super().keyPressEvent(e)


# ---------------------------------------------------------------- floating text
class FloatingText(QWidget):
    """Text that drifts up, shrinks and fades away: what you just said (like a danmaku
    comment), a heart for affection, or a short note that must not cover her speech."""

    def __init__(self, text, center, rise=150, seconds=2.6, size=14, color=(242, 242, 245),
                 pill=True, end_scale=0.6):
        super().__init__()
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool
                            | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.finished = False  # the owner deletes it (deleteLater) once this is True
        self.text, self.pill, self.color, self.end_scale = text, pill, QColor(*color), end_scale
        self.font_ = QFont("Microsoft YaHei")
        self.font_.setPixelSize(size)
        from PyQt5.QtGui import QFontMetrics
        fm = QFontMetrics(self.font_)
        lines = text.split("\n")
        w = max(fm.horizontalAdvance(line) for line in lines) + (28 if pill else 8)
        h = fm.height() * len(lines) + (14 if pill else 6)
        self.resize(w, h)
        self.start = QPoint(center.x() - w // 2, center.y() - h // 2)
        self.rise, self.seconds = rise, seconds
        self.t0 = time.time()
        self.progress = 0.0
        self.move(self.start)
        self.timer = QTimer(self)
        self.timer.timeout.connect(self._step)
        self.timer.start(16)
        self.show()

    def _step(self):
        self.progress = min(1.0, (time.time() - self.t0) / self.seconds)
        eased = 1 - (1 - self.progress) ** 2  # fast at first, then drifting
        self.move(self.start.x(), self.start.y() - int(self.rise * eased))
        self.update()
        if self.progress >= 1.0:
            self.timer.stop()
            self.hide()
            self.finished = True

    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        fade_from = 0.35
        alpha = 1.0 if self.progress < fade_from else max(0.0, 1 - (self.progress - fade_from) / (1 - fade_from))
        p.setOpacity(alpha)
        scale = 1.0 - (1.0 - self.end_scale) * self.progress
        p.translate(self.width() / 2, self.height() / 2)
        p.scale(scale, scale)
        p.translate(-self.width() / 2, -self.height() / 2)
        r = self.rect().adjusted(1, 1, -1, -1)
        if self.pill:
            path = QPainterPath()
            path.addRoundedRect(r.x(), r.y(), r.width(), r.height(), 10, 10)
            p.fillPath(path, QColor(28, 28, 30, 200))
            p.setPen(QColor(255, 255, 255, 40))
            p.drawPath(path)
        p.setFont(self.font_)
        if not self.pill:  # a soft shadow keeps bare text readable on any wallpaper
            p.setPen(QColor(0, 0, 0, 140))
            p.drawText(r.translated(1, 1), Qt.AlignCenter, self.text)
        p.setPen(self.color)
        p.drawText(r, Qt.AlignCenter, self.text)


# ---------------------------------------------------------------- voice island
class VoiceIsland(QWidget):
    """A small pill beside the input bar, like the iPhone's Dynamic Island: click to talk.
    It stretches into a black capsule with a live waveform while listening."""

    clicked = pyqtSignal()
    HEIGHT = 40  # same as the input bar, and the same rounded-rect look
    RADIUS = 10
    WIDTHS = {"idle": 40, "listening": 150, "thinking": 112, "note": 150}

    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool
                            | Qt.WindowDoesNotAcceptFocus)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.setCursor(Qt.PointingHandCursor)
        self.setToolTip("点一下说话（Ctrl+Alt+V），说完停一下会自动发送")
        self.state = "idle"
        self.note = ""
        self.levels = [0.0] * 14
        self.width_now = float(self.WIDTHS["idle"])
        self.anchor_left = True  # grows to the right of the input bar (or left, at the edge)
        self.anchor_x = 0
        self.resize(self.WIDTHS["listening"], self.HEIGHT)
        self.tick = QTimer(self)
        self.tick.timeout.connect(self._step)
        self.tick.start(16)
        self.phase = 0.0
        self.note_timer = QTimer(self)
        self.note_timer.setSingleShot(True)
        self.note_timer.timeout.connect(lambda: self.set_state("idle"))

    def place(self, x, y, anchor_left=True):
        self.anchor_x, self.anchor_left = x, anchor_left
        self._apply_geometry()
        self.move(self.x(), y)

    def _apply_geometry(self):
        w = int(round(self.width_now))
        x = self.anchor_x if self.anchor_left else self.anchor_x - w
        self.setGeometry(x, self.y(), w, self.HEIGHT)

    def set_state(self, state, note=""):
        self.state, self.note = state, note
        if state == "note":
            self.note_timer.start(2200)
        if state != "listening":
            self.levels = [0.0] * len(self.levels)
        self.update()

    def push_level(self, level):
        self.levels = self.levels[1:] + [level]

    def _step(self):
        self.phase += 0.016
        target = self.WIDTHS.get(self.state, self.WIDTHS["idle"])
        if abs(self.width_now - target) > 0.5:
            self.width_now += (target - self.width_now) * 0.22  # springy stretch
            self._apply_geometry()
        if self.isVisible():
            self.update()

    def mousePressEvent(self, e):
        if e.button() == Qt.LeftButton:
            self.clicked.emit()

    def paintEvent(self, _):
        from PyQt5.QtCore import QPointF, QRectF
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        r = QRectF(self.rect()).adjusted(1, 1, -1, -1)
        path = QPainterPath()
        path.addRoundedRect(r, self.RADIUS, self.RADIUS)
        active = self.state != "idle"
        p.fillPath(path, QColor(16, 16, 18, 230) if active else QColor(28, 28, 30, 215))
        p.setPen(QColor(255, 255, 255, 40))
        p.drawPath(path)
        c = r.center()
        if self.state == "idle" or r.width() < 70:
            self._mic(p, c, QColor(200, 200, 205, 210))
            return
        if self.state == "listening":
            pulse = 0.55 + 0.45 * abs(math.sin(self.phase * 3))
            p.setPen(Qt.NoPen)
            p.setBrush(QColor(255, 69, 58, int(255 * pulse)))
            p.drawEllipse(QPointF(r.left() + 18, c.y()), 4.5, 4.5)
            n = len(self.levels)
            left, right = r.left() + 32, r.right() - 14
            step = (right - left) / n
            p.setBrush(QColor(235, 235, 240, 220))
            for i, lv in enumerate(self.levels):
                h = 3 + lv * (r.height() - 16)
                p.drawRoundedRect(QRectF(left + i * step, c.y() - h / 2, max(2.0, step * 0.5), h), 1.2, 1.2)
        else:
            text = self.note if self.state == "note" else "识别中" + "·" * (1 + int(self.phase * 3) % 3)
            p.setPen(QColor(220, 220, 225))
            f = QFont("Microsoft YaHei")
            f.setPixelSize(13)
            p.setFont(f)
            p.drawText(r, Qt.AlignCenter, text)

    @staticmethod
    def _mic(p, c, color):
        """A thin line mic, centred on c (its outline spans c.y()-8 .. c.y()+8)."""
        from PyQt5.QtCore import QPointF, QRectF
        pen = QPen(color, 1.5)
        pen.setCapStyle(Qt.RoundCap)
        p.setPen(pen)
        p.setBrush(Qt.NoBrush)
        x, y = c.x(), c.y()
        p.drawRoundedRect(QRectF(x - 3, y - 8, 6, 10.5), 3, 3)  # capsule
        holder = QPainterPath()
        holder.moveTo(x - 5.5, y - 1.5)
        holder.cubicTo(x - 5.5, y + 6, x + 5.5, y + 6, x + 5.5, y - 1.5)  # the U around it
        p.drawPath(holder)
        p.drawLine(QPointF(x, y + 4.3), QPointF(x, y + 8))  # stand


# ---------------------------------------------------------------- history window
class HistoryWindow(QWidget):
    """Plain window with the conversation so far (记忆 → 对话历史). Closing it just hides it."""

    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.Tool | Qt.WindowStaysOnTopHint)
        self.setWindowTitle(f"{config['window_name']} · 对话历史")
        self.resize(340, 420)
        small = self.font()
        small.setPointSizeF(max(7.0, small.pointSizeF() - 1.5))
        self.setFont(small)
        layout = QVBoxLayout(self)
        layout.setContentsMargins(6, 6, 6, 6)
        self.log = QTextBrowser(self)
        self.log.setOpenExternalLinks(True)  # source links open in the browser
        layout.addWidget(self.log)

    def keyPressEvent(self, e):
        if e.key() == Qt.Key_Escape:
            self.hide()
        else:
            super().keyPressEvent(e)

    def add_sources(self, sources):
        links = "<br>".join(f'· <a href="{_html(url)}">{_html(title or url)}</a>' for title, url in sources)
        self.log.append(f"来源：<br>{links}")
        self.log.verticalScrollBar().setValue(self.log.verticalScrollBar().maximum())

    def add_line(self, who, text):
        self.log.append(f"<b>{who}</b>：{_html(text)}")
        self.log.verticalScrollBar().setValue(self.log.verticalScrollBar().maximum())


def _html(text):
    return (text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace("\n", "<br>"))


class PreviewPanel(QWidget):
    """Buttons for every expression and action, to check how each one looks."""

    def __init__(self, pet, set_outfit):
        super().__init__()
        self.pet = pet
        self.setWindowTitle("表情动作预览")
        self.setWindowFlags(Qt.WindowStaysOnTopHint | Qt.Tool)
        layout = QVBoxLayout(self)
        actions = [n for n in ACTIONS if ACTIONS[n][2] is not None]
        for title, names, handler in (
            ("表情（持续 6 秒）", list(EXPRESSIONS), lambda n: pet.set_expression(n, hold=6.0, flourish=False)),
            ("动作", actions, lambda n: pet.play(n)),
            ("衣服", list(OUTFITS), set_outfit),
        ):
            layout.addWidget(QLabel(f"<b>{title}</b>"))
            grid = QGridLayout()
            for i, name in enumerate(names):
                btn = QPushButton(name)
                info = EXPRESSIONS.get(name) or ACTIONS.get(name)
                btn.setToolTip(info[0] if info else OUTFITS[name]["hint"])
                btn.clicked.connect(lambda _, n=name, h=handler: h(n))
                grid.addWidget(btn, i // 6, i % 6)
            layout.addLayout(grid)


# ---------------------------------------------------------------- controller
class AtriPet(QObject):
    def __init__(self, app):
        super().__init__()
        self.app = app
        pygame.mixer.init()
        live2d.init()

        # state
        self.gen_id = 0
        self.generating = False
        self.reply_text = ""
        self.filler_played = False
        self.audio_queue = []
        self.playing = None  # (gen_id, path)
        self.last_activity = time.time()
        self.idle_in_a_row = 0
        self.next_idle = self._idle_delay()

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
        self.history = HistoryWindow()
        self.pet.clicked.connect(self.toggle_input)
        self.pet.double_clicked.connect(self._on_poke)
        self.pet.petted.connect(self._on_petted)
        self.pet.drag_started.connect(self._on_drag_started)
        self.pet.drag_finished.connect(self._on_drag_finished)
        self.pet.shaken.connect(self._on_shaken)
        self.pet.menu_requested.connect(lambda pos: self.pet_menu.exec_(pos))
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
        self.idle_enabled = bool(config["idle_chat_enabled"])
        self.idle_actions = []  # the menu items that show it, one per menu
        self.mode_actions = []  # (mode name, menu item) in every menu
        self.watch_actions = []
        self.watching = bool(self._load_state().get("watch_windows", config["watch_windows"]))
        self.pet_menu = self._build_menu()

        screen = self.app.primaryScreen().availableGeometry()
        self.pet.move(screen.right() - self.pet.width() - 40, screen.bottom() - self.pet.height())
        self.pet.show()

        for m in self.engine.history[-10:]:
            who = config["user_name"] if m["role"] == "user" else config["chat_robot_name"]
            self.history.add_line(who, strip_tags(m["content"]))

        self.audio_timer = QTimer(self)
        self.audio_timer.timeout.connect(self._pump_audio)
        self.audio_timer.start(50)
        self.idle_timer = QTimer(self)
        self.idle_timer.timeout.connect(self._check_idle)
        self.idle_timer.start(5000)
        self.next_idle_anim = time.time() + random.uniform(8, 15)
        self.pajama_state = None
        self.state = self._load_state()
        self.last_touch_reply = 0.0
        self.was_shaken = False
        self.private_pokes = []  # times she was poked where she should not be
        self.mood = Mood(self.state)
        self.mood.check_neglect()
        self.state.setdefault("first_met", time.strftime("%Y-%m-%d"))
        if "anniversaries" not in self.state:
            self.state["anniversaries"] = list(config.get("anniversaries") or [])
        self._save_state()
        self.activity = Activity()
        self.watching = bool(self.state.get("watch_windows", config["watch_windows"]))
        self.last_activity_talk = 0.0
        self.activity_said = {}  # label -> when she last talked about it
        self.engine.context_fn = self._context_text
        self.watch_timer = QTimer(self)
        self.watch_timer.timeout.connect(self._watch_tick)
        self.watch_timer.start(5000)
        self.hotkeys = Hotkeys(self.app)
        for name, combo in (config.get("hotkeys") or {}).items():
            handler = self.toggle_voice if name == "voice" else (lambda n=name: self.clipboard_task(n))
            if not self.hotkeys.register(combo, handler):
                self.history.add_line("系统", f"快捷键 {combo} 被别的程序占用了，可以在 config.yaml 的 hotkeys 里换一个。")
        self.set_outfit(self.state.get("outfit", DEFAULT_OUTFIT), save=False)
        self.anim_timer = QTimer(self)
        self.anim_timer.timeout.connect(self._idle_animation)
        self.anim_timer.start(1000)
        self.preview = None
        self.engine_ready = False

        self._setup_tray()
        if PREVIEW_ONLY:
            self.show_preview()
        else:
            threading.Thread(target=self._warm_up_then_greet, daemon=True).start()

    # ----- UI helpers -----
    def _setup_tray(self):
        self.tray = QSystemTrayIcon(QIcon(config["icon_image"]), self)
        self.tray.setToolTip(config["window_name"])
        self.tray_menu = self._build_menu()
        self.tray.setContextMenu(self.tray_menu)
        self.tray.activated.connect(
            lambda reason: self.toggle_pet() if reason == QSystemTrayIcon.Trigger else None)
        self.tray.show()

    def _build_menu(self):
        menu = QMenu()
        keys = config.get("hotkeys") or {}
        menu.addAction("输入框", self.toggle_input)  # the voice island comes with it
        menu.addSeparator()

        menu.addMenu(self._outfit_menu(menu))

        company = menu.addMenu("陪伴")
        company.addAction("好感度与心情", self.show_mood)
        company.addAction("纪念日…", self.edit_anniversaries)
        company.addSeparator()
        idle = QAction("主动找我聊天", company, checkable=True)
        idle.setChecked(self.idle_enabled)
        idle.triggered.connect(self.set_idle_chat)
        self.idle_actions.append(idle)
        company.addAction(idle)
        watch = QAction("让她看我在干嘛", company, checkable=True)
        watch.setChecked(self.watching)
        watch.triggered.connect(self.set_watching)
        self.watch_actions.append(watch)
        company.addAction(watch)
        company.addSeparator()
        company.addAction("让她安静", self.hush)

        clip = menu.addMenu("剪贴板助手")
        for kind in CLIP_TASKS:
            label = f"{kind}（{keys[kind]}）" if kind in keys else kind
            clip.addAction(label, lambda k=kind: self.clipboard_task(k))

        memory = menu.addMenu("记忆")
        memory.addAction("对话历史", self.show_history)
        memory.addAction("查看长期记忆", self._open_memory)
        memory.addSeparator()
        memory.addAction("清空聊天记录", self._clear_memory)
        memory.addAction("忘掉长期记忆", self._forget_long_term)

        modes = menu.addMenu("模式")
        group = QActionGroup(modes)
        for name, settings in (config.get("modes") or {}).items():
            act = QAction(settings.get("label", name), modes, checkable=True)
            act.setChecked(name == config["mode"])
            act.triggered.connect(lambda _, n=name: self.set_mode(n))
            group.addAction(act)
            modes.addAction(act)
            self.mode_actions.append((name, act))

        menu.addSeparator()
        menu.addAction("显示 / 隐藏亚托莉", self.toggle_pet)
        menu.addAction("退出", self.quit)
        return menu

    def set_idle_chat(self, enabled):
        """Turn proactive talk on or off, and say so, so the click visibly does something."""
        self.idle_enabled = bool(enabled)
        for action in self.idle_actions:
            action.setChecked(self.idle_enabled)
        if self.idle_enabled:
            self.idle_in_a_row = 0
            self.next_idle = 60.0  # first remark after about a minute of quiet
            self.last_activity = time.time()
            note = "好哦~ 主人安静一会儿的话，萝卜子会主动来找你聊天！"
        else:
            note = "知道啦，萝卜子不会主动打扰主人了~"
        self.history.add_line("系统", "主动聊天：" + ("开" if self.idle_enabled else "关"))
        if not self._busy():
            self._show_bubble(note)
            self.bubble.hide_later(4000)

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
        if self.input_bar.isVisible():
            self.input_bar.hide()
            if not self.ears.listening and self.island.state == "idle":
                self.island.hide()
        else:
            self._place_input()
            self.input_bar.show()
            self.island.show()
            if self.ears.recognizer is None and self.ears.available():
                self.ears.preload()  # ~2 s on the CPU, done before the first click
            self.input_bar.activateWindow()
            self.input_bar.entry.setFocus()

    def show_history(self):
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
        self.hush()  # she must not hear herself
        self._place_input()
        self.island.show()
        self.island.raise_()
        self.last_activity = time.time()
        self.ears.start()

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
        if not (self.input_bar.isVisible() or self.ears.listening or self.island.state != "idle"):
            self.island.hide()

    def _on_voice_text(self, text):
        if text:
            self.island.set_state("idle")
            self.send(text, text)
        else:
            self.island.set_state("note", "没听清呢…")
            QTimer.singleShot(2600, self._maybe_hide_island)
            self.pet.set_expression("疑惑", hold=3.0, flourish=False)

    # ----- conversation -----
    def send(self, display, prompt, record_as=None, from_user=True):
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
            self.idle_in_a_row = 0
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
            self.reply_text += args[0].replace("**", "")
            self._show_bubble(self.reply_text.strip() or "…")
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

    def _forget_long_term(self):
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

    def _pump_audio(self):
        if self.playing and pygame.mixer.music.get_busy():
            return
        if self.playing:
            self._stop_playback()
        # Tag-only items carry no audio: animate and move straight on.
        while self.audio_queue and not self.audio_queue[0][1]:
            _, _, expression, actions = self.audio_queue.pop(0)
            self._animate(expression, actions)
        if self.audio_queue:
            gen, path, expression, actions = self.audio_queue.pop(0)
            try:
                pygame.mixer.music.load(path)
                pygame.mixer.music.play()
            except pygame.error as e:
                print(f"Playback failed: {e}")
                _remove(path)
                return
            self.pet.start_lipsync(path)
            self._animate(expression, actions)
            self.playing = (gen, path)
            self.bubble.hide_timer.stop()
        elif not self.generating and self.bubble.isVisible() and not self.bubble.hide_timer.isActive():
            self.bubble.hide_later(6000)

    def _stop_playback(self):
        if self.playing:
            pygame.mixer.music.stop()
            try:
                pygame.mixer.music.unload()
            except (AttributeError, pygame.error):
                pass
            _remove(self.playing[1])
            self.playing = None

    def _busy(self):
        return self.generating or self.playing is not None or bool(self.audio_queue)

    # ----- proactive talk -----
    def _idle_delay(self):
        lo, hi = float(config["idle_min_minutes"]), float(config["idle_max_minutes"])
        return random.uniform(lo, hi) * 60 * (1.6 ** self.idle_in_a_row)

    def _check_idle(self):
        if not self.idle_enabled or not self.pet.isVisible() or self._busy():
            return
        if self.input_bar.isVisible() and self.input_bar.entry.text().strip():
            return  # user is typing
        if self.idle_in_a_row >= int(config["idle_max_in_a_row"]):
            return  # wait for the user before talking again
        silent = time.time() - self.last_activity
        if silent < self.next_idle:
            return
        minutes = max(1, int(silent // 60))
        prompt = (f"（系统提示：主人已经 {minutes} 分钟没有和你说话了，可能在忙别的事。"
                  "请你以亚托莉的身份主动对主人说一两句话：可以撒娇、关心主人、聊聊现在的时间，"
                  "或者接着之前的话题。不要提到“系统提示”。）")
        self.idle_in_a_row += 1
        self.send("", prompt, record_as=f"（主人安静了 {minutes} 分钟）", from_user=False)
        self.next_idle = self._idle_delay()

    # ----- body language without the LLM -----
    # Your mouse is your hand: (expression, actions, what is shown, what the model is told)
    # region: (expression, actions, what is shown, what happened, ways she might react)
    # No sample lines here: the model copied them word for word every time.
    TOUCHES = {
        "head": ("害羞", ["蹭蹭", "呆毛摇"], "（摸了摸你的头）", "主人轻轻摸了摸你的头",
                 ["舒服得眯起眼睛", "得意地讨更多夸奖", "害羞地小声嘟囔", "开心得想蹭回去"]),
        "face": ("气鼓鼓", ["歪头"], "（戳了戳你的脸）", "主人用手指戳了戳你的脸颊",
                 ["鼓起脸假装生气", "歪着头问主人想干嘛", "反过来想戳回去", "嘴上抱怨其实有点开心"]),
        "hand": ("害羞", ["心跳", "并腿"], "（牵起你的手）", "主人轻轻牵起了你的手",
                 ["心跳加速、说话结巴", "悄悄握紧不想放开", "红着脸假装镇定", "好奇人类牵手的意义"]),
        "feet": ("大笑", ["踢腿", "晃腿"], "（挠了挠你的脚心）", "主人挠了挠你的脚心",
                 ["笑得喘不过气求饶", "边笑边乱蹬腿", "笑着威胁要报复"]),
        "body": ("惊讶", ["后退"], "（戳了戳你）", "主人戳了戳你",
                 ["吓了一跳", "好奇主人有什么事", "以为主人在叫她，立刻凑过来"]),
        "legs": ("害羞", ["并腿", "后退"], "（摸了摸你的腿）", "主人摸了摸你的腿",
                 ["有点害羞地并拢腿躲开", "红着脸小声说痒", "假装没事但耳朵都红了"]),
        "private": ("害羞", ["后退", "扭捏"], "（戳了戳不该戳的地方）",
                    "主人戳了你裙子前面不该碰的地方",
                    ["慌忙按住裙摆往后躲", "整张脸红到耳朵，话都说不利索", "小声又着急地抗议，不敢看主人",
                     "吓得一缩，红着脸假装镇定地转移话题", "捂着裙子瞪主人，又羞又急"]),
    }
    # Being carried or shaken: (expression, actions, what is shown, what happened, ways)
    CARRIED = ("惊讶", ["惊吓"], "（把你拎了起来）", "主人突然把你拎起来拖着走，你双脚离地",
               ["慌张地挣扎着让主人放开", "手脚乱蹬地抗议", "紧张地抓住主人的手，问要带你去哪",
                "嘴上喊着放开，其实有点好玩", "气鼓鼓地说自己不是行李"])
    SHAKEN = ("委屈", ["晕"], "（抓着你来回晃）", "主人抓着你来回使劲晃，你被晃得头晕眼花、眼前冒星星",
              ["晕乎乎地说话都不利索了", "迷迷糊糊地求主人停下来", "晕得东倒西歪，有气无力地抱怨",
               "说眼前好多个主人在转", "晕完了委屈巴巴地控诉主人"])

    PRIVATE_ANGRY = ("生气", ["跺脚", "后退"], "（又戳了不该戳的地方）",
                     "主人又一次戳了你不该碰的地方，已经好几次了",
                     ["真的生气了，叉着腰板起脸警告", "气得跺脚，眼眶都有点红了",
                      "背过身去不想理主人，嘴上还在数落", "一字一顿、冷冷地警告主人"])

    def _touch(self, region, reply_cooldown):
        expression, actions, display, what, ways = self.TOUCHES[region]
        repeats = 1
        if region == "private":
            now = time.time()
            self.private_pokes = [t for t in self.private_pokes if now - t < 180] + [now]
            repeats = len(self.private_pokes)
            if repeats >= 3:
                expression, actions, display, what, ways = self.PRIVATE_ANGRY
            reply_cooldown = 3
        self._mood_changed(self.mood.on_touch(region, repeats))
        self.last_activity = time.time()
        self.pet.set_expression(expression, hold=6.0, flourish=False)
        self.pet.play(*actions)
        # React instantly with the body. A touch also cuts off whatever she was saying,
        # but she only answers in words once every few seconds.
        if time.time() - self.last_touch_reply > reply_cooldown:
            self.last_touch_reply = time.time()
            nth = f"（三分钟里第 {repeats} 次了）" if repeats > 1 else ""
            limits = "要制止主人、别让主人得寸进尺，也不要顺着往下说；" if region == "private" else ""
            prompt = (f"（{what}{nth}。这一次你{random.choice(ways)}。用你自己的话简短反应，{limits}"
                      "不要重复你之前说过的句子。）")
            self.send(display, prompt)

    def _on_poke(self, region):
        self._touch(region, reply_cooldown=4)

    def _on_petted(self):
        self._touch("head", reply_cooldown=30)

    # ----- mood, anniversaries, what the user is doing -----
    def _context_text(self):
        """Extra lines for the system prompt's 【当前信息】 (called from the chat thread)."""
        parts = [self.mood.prompt_text()]
        days = anniversary_prompt(self.state.get("anniversaries", []), self.state.get("first_met"))
        if days:
            parts.append(days)
        if self.watching and self.activity.label:
            parts.append(self.activity.prompt_text())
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
        if self._busy() or not self.pet.isVisible() or not self.engine_ready:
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

    def set_watching(self, enabled):
        self.watching = bool(enabled)
        for action in self.watch_actions:
            action.setChecked(self.watching)
        self.state["watch_windows"] = self.watching
        self._save_state()
        self.history.add_line("系统", "让她看我在干嘛：" + ("开（只读窗口标题，不截图，不外传）" if self.watching else "关"))
        if not self._busy():
            self._show_bubble("嘿嘿，萝卜子会偷偷看着主人在忙什么的~" if self.watching
                              else "好吧……萝卜子不偷看了。")
            self.bubble.hide_later(4000)

    def _watch_tick(self):
        if not self.watching:
            return
        self.activity.poll()
        label = self.activity.label
        if not label or not self.idle_enabled or not self.pet.isVisible() or self._busy():
            return
        now = time.time()
        if now - self.last_activity < 90 or now - self.last_activity_talk < 15 * 60:
            return  # the user just talked to her, or she commented recently
        if self.idle_in_a_row >= int(config["idle_max_in_a_row"]):
            return
        minutes = self.activity.minutes()
        hour = time.localtime(now).tm_hour
        title = self.activity.title.strip()[:50]
        rule = "不要提到“系统提示”和“窗口标题”这几个字。）"
        if 1 <= hour < 5 and self.state.get("late_nag") != time.strftime("%Y-%m-%d"):
            self.state["late_nag"] = time.strftime("%Y-%m-%d")
            prompt = (f"（系统提示：已经凌晨 {hour} 点了，主人还在{label}。"
                      "请又担心又有点生气地催主人快去睡觉。" + rule)
        elif minutes >= 120 and now - self.activity_said.get(label + "#long", 0) > 2 * 3600:
            self.activity_said[label + "#long"] = now
            prompt = (f"（系统提示：主人已经连续{label} {minutes} 分钟了。"
                      "请关心地提醒主人休息一下、喝口水、活动活动。" + rule)
        elif 3 <= minutes and now - self.activity_said.get(label, 0) > 60 * 60 and random.random() < 0.5:
            self.activity_said[label] = now
            prompt = (f"（系统提示：主人现在正在{label}（窗口标题：{title}）。请你像在旁边偷看一样，"
                      "用一两句话自然地搭个话、好奇地问问或者小小吐槽，别打扰太久。" + rule)
        else:
            return
        self.last_activity_talk = now
        self.idle_in_a_row += 1
        self.send("", prompt, record_as=f"（主人在{label}，萝卜子凑过来搭话）", from_user=False)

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

    def _outfit_menu(self, parent=None):
        menu = QMenu("换装", parent)
        current = self.pet.outfit.name
        for name, info in OUTFITS.items():
            act = menu.addAction(("✓ " if name == current else "   ") + name)
            act.setToolTip(info["hint"])
            act.triggered.connect(lambda _, n=name: self._choose_outfit(n))
        menu.addSeparator()
        menu.addAction("表情动作预览", self.show_preview)
        menu.aboutToShow.connect(lambda m=menu: self._refresh_outfit_menu(m))
        return menu

    def _refresh_outfit_menu(self, menu):
        current = self.pet.outfit.name
        for act, name in zip(menu.actions(), OUTFITS):
            act.setText(("✓ " if name == current else "   ") + name)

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
            try:
                installed = requests.post(config["chat_url"].replace("/api/chat", "/api/show"),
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

    def _react(self, entry, cooldown):
        """Body reacts at once; she says something about it now and then (interrupting)."""
        expression, actions, display, what, ways = entry
        self.last_activity = time.time()
        self.pet.set_expression(expression, hold=6.0, flourish=False)
        self.pet.play(*actions)
        if time.time() - self.last_touch_reply > cooldown:
            self.last_touch_reply = time.time()
            self.send(display, f"（{what}。这一次你{random.choice(ways)}。用你自己的话一两句简短反应，"
                               "不要重复你之前说过的句子。）")

    def _on_drag_started(self):
        self.was_shaken = False
        self.pet.set_expression("惊讶", hold=3.0, flourish=False)
        self.pet.play("惊吓")
        drag = self.drag_count = getattr(self, "drag_count", 0) + 1
        # Only a real carry gets words, not a quick nudge into place.
        QTimer.singleShot(700, lambda: self._still_carried(drag))

    def _still_carried(self, drag):
        if drag == self.drag_count and self.pet._dragged and self.pet._press_global is not None \
                and not self.was_shaken:
            self._react(self.CARRIED, cooldown=12)

    def _on_shaken(self):
        first = not self.was_shaken
        self.was_shaken = True
        # Shaking always wins over the "let me go" line that may be on its way.
        if first:
            self.last_touch_reply = 0
        self._react(self.SHAKEN, cooldown=8)

    def _on_drag_finished(self, distance):
        self.last_activity = time.time()
        if self.was_shaken:
            self.pet.set_expression("委屈", hold=5.0, flourish=False)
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

    def _warm_up_then_greet(self):
        self.engine.warm_up()
        self.engine_ready = True
        if config["greet_on_start"] or self._today_anniversaries():
            self.bridge.llm_event.emit(-1, "greet", ())

    def _greet(self):
        if self._busy() or self._celebrate_if_due():
            return
        self.send("", "（系统提示：主人刚刚把你叫了出来。请结合现在的时间，用一两句话和主人打招呼。"
                      "不要提到“系统提示”。）",
                  record_as="（主人把你叫了出来）", from_user=False)

    def quit(self):
        self.interrupt()
        self.hotkeys.unregister_all()
        self.ears.cancel()
        self._save_state()
        self.tray.hide()
        live2d.dispose()
        self.app.quit()


def _remove(path):
    try:
        os.remove(path)
    except OSError:
        pass


if __name__ == "__main__":
    fmt = QSurfaceFormat.defaultFormat()
    fmt.setAlphaBufferSize(8)
    QSurfaceFormat.setDefaultFormat(fmt)
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)
    pet = AtriPet(app)
    sys.exit(app.exec_())
