"""ATRI desktop pet: a transparent Live2D window; click her to open the chat panel."""

import json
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
from PyQt5.QtGui import QColor, QCursor, QIcon, QPainter, QPainterPath, QSurfaceFormat
from PyQt5.QtWidgets import (
    QAction, QActionGroup, QApplication, QGridLayout, QHBoxLayout, QLabel, QLineEdit, QMenu,
    QOpenGLWidget, QPushButton, QSystemTrayIcon, QTextBrowser, QVBoxLayout, QWidget,
)

from brain import ChatEngine, strip_tags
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


class Bridge(QObject):
    """Carries events from worker threads to the GUI thread."""
    llm_event = pyqtSignal(int, str, object)       # gen_id, kind, args tuple
    audio_ready = pyqtSignal(int, str, str, object)  # gen_id, path, expression, actions
    status = pyqtSignal(str)
    status_note = pyqtSignal(str)  # short bubble message, not an error
    mode_failed = pyqtSignal(str, str)  # mode to go back to, message


# ---------------------------------------------------------------- Live2D pet
# Where things are on the model, as fractions of the window (measured from renders).
def body_region(fx, fy):
    if fy < 0.17:
        return "head"
    if fy < 0.28 and 0.36 < fx < 0.64:
        return "face"
    if 0.44 < fy < 0.62 and (fx < 0.32 or fx > 0.68):
        return "hand"
    if fy > 0.84:
        return "feet"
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

    def mousePressEvent(self, e):
        if e.button() == Qt.LeftButton:
            self._press_global = e.globalPos()
            self._press_window = self.pos()
            self._dragged = False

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
                if not any(n == "晃腿" for n, _ in self.anim.actions):
                    self.play("晃腿")  # legs dangle while she is carried
            return
        self._track_rub(e.pos())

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


# ---------------------------------------------------------------- history window
class HistoryWindow(QWidget):
    """Plain window with the conversation so far (工具 → 对话历史). Closing it just hides it."""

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
        self.bridge.status_note.connect(lambda msg: (self._show_bubble(msg), self.bubble.hide_later(3000)))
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
        self.pet.menu_requested.connect(lambda pos: self.pet_menu.exec_(pos))
        self.pet.moved.connect(self._reposition)
        self.input_bar.send.connect(self.send)
        self.idle_enabled = bool(config["idle_chat_enabled"])
        self.idle_actions = []  # the menu items that show it, one per menu
        self.mode_actions = []  # (mode name, menu item) in every menu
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
        self.set_outfit(self.state.get("outfit", DEFAULT_OUTFIT), save=False)
        self.anim_timer = QTimer(self)
        self.anim_timer.timeout.connect(self._idle_animation)
        self.anim_timer.start(1000)
        self.preview = None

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
        menu.addAction("输入框", self.toggle_input)
        menu.addAction("显示 / 隐藏亚托莉", self.toggle_pet)
        idle = QAction("主动找我聊天", menu, checkable=True)
        idle.setChecked(self.idle_enabled)
        idle.triggered.connect(self.set_idle_chat)
        self.idle_actions.append(idle)
        menu.addAction(idle)
        menu.addAction("让她安静", self.hush)
        menu.addMenu(self._outfit_menu(menu))
        modes = menu.addMenu("模式")
        group = QActionGroup(modes)
        for name, settings in (config.get("modes") or {}).items():
            act = QAction(settings.get("label", name), modes, checkable=True)
            act.setChecked(name == config["mode"])
            act.triggered.connect(lambda _, n=name: self.set_mode(n))
            group.addAction(act)
            modes.addAction(act)
            self.mode_actions.append((name, act))
        tools = menu.addMenu("工具")
        tools.addAction("对话历史", self.show_history)
        tools.addAction("表情动作预览", self.show_preview)
        tools.addSeparator()
        tools.addAction("查看长期记忆", self._open_memory)
        tools.addAction("清空聊天记录", self._clear_memory)
        tools.addAction("忘掉长期记忆", self._forget_long_term)
        menu.addSeparator()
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
            self.history.hide()
            self.bubble.hide()
        else:
            self.pet.show()

    def toggle_input(self):
        self.last_activity = time.time()
        if self.input_bar.isVisible():
            self.input_bar.hide()
        else:
            self._place_input()
            self.input_bar.show()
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
        if self.input_bar.isVisible():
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
    TOUCHES = {
        "head": ("害羞", ["蹭蹭", "呆毛摇"], "（摸了摸你的头）", "（主人轻轻摸了摸你的头）"),
        "face": ("气鼓鼓", ["歪头"], "（戳了戳你的脸）", "（主人用手指戳了戳你的脸颊）"),
        "hand": ("害羞", ["心跳", "并腿"], "（牵起你的手）", "（主人轻轻牵起了你的手）"),
        "feet": ("大笑", ["踢腿", "晃腿"], "（挠了挠你的脚心）", "（主人挠了挠你的脚心）"),
        "body": ("惊讶", ["后退"], "（戳了戳你）", "（主人戳了戳你）"),
    }

    def _touch(self, region, reply_cooldown):
        expression, actions, display, prompt = self.TOUCHES[region]
        self.last_activity = time.time()
        self.pet.set_expression(expression, hold=6.0, flourish=False)
        self.pet.play(*actions)
        # React instantly with the body; only ask the model for words now and then.
        if not self._busy() and time.time() - self.last_touch_reply > reply_cooldown:
            self.last_touch_reply = time.time()
            self.send(display, prompt)

    def _on_poke(self, region):
        self._touch(region, reply_cooldown=6)

    def _on_petted(self):
        self._touch("head", reply_cooldown=30)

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
        self.hush()
        previous = config["mode"]
        config["mode"] = name
        self.state["mode"] = name
        self._save_state()
        label = settings.get("label", name)
        self.history.add_line("系统", f"切换到{label}模式（{settings.get('chat_model')}）")
        self._show_bubble(f"（切换到{label}模式，稍等一下哦…）")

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
        self.pet.set_expression("惊讶", hold=3.0, flourish=False)
        self.pet.play("惊吓")

    def _on_drag_finished(self, distance):
        self.last_activity = time.time()
        self.pet.play("晕" if distance > 400 else "歪头")

    def _idle_animation(self):
        now = time.time()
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
        if config["greet_on_start"]:
            self.bridge.llm_event.emit(-1, "greet", ())

    def _greet(self):
        if self._busy():
            return
        self.send("", "（系统提示：主人刚刚把你叫了出来。请结合现在的时间，用一两句话和主人打招呼。"
                      "不要提到“系统提示”。）",
                  record_as="（主人把你叫了出来）", from_user=False)

    def quit(self):
        self.interrupt()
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
