"""The small windows around her: speech bubble, input bar, floating text, the voice
button, the history and preview windows, and global hotkeys."""

import math
import time

from PyQt5.QtCore import Qt, QTimer, QPoint, QAbstractNativeEventFilter, pyqtSignal
from PyQt5.QtGui import QColor, QFont, QPainter, QPainterPath, QPen
from PyQt5.QtWidgets import (
    QGridLayout, QHBoxLayout, QLabel, QLineEdit, QPushButton, QTextBrowser, QVBoxLayout, QWidget,
)

import motions
import outfits
from motions import EXPRESSIONS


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


# ---------------------------------------------------------------- speech bubble
class SpeechBubble(QWidget):
    MAX_TEXT_WIDTH = 300  # setFixedWidth overwrites the label's own maximum, so keep it here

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
        self.label.setMaximumWidth(self.MAX_TEXT_WIDTH)
        self.label.setStyleSheet("color:#f2f2f5; font-size:14px; font-family:'Microsoft YaHei';"
                                 "background:transparent;")
        layout.addWidget(self.label)
        self.hide_timer = QTimer(self)
        self.hide_timer.setSingleShot(True)
        self.hide_timer.timeout.connect(self.hide)

    def set_text(self, text):
        self.hide_timer.stop()
        self.label.setText(text)
        # Qt wraps long text at a narrow width of its own choosing; use the full width
        # the text needs, up to the maximum, so a sentence is not stacked into four lines.
        need = max(self.label.fontMetrics().horizontalAdvance(line) for line in (text or " ").splitlines() or [" "])
        self.label.setFixedWidth(min(self.MAX_TEXT_WIDTH, need + 4))
        self.label.adjustSize()
        self.adjustSize()

    def hide_later(self, ms=6000):
        self.hide_timer.start(ms)

    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        # One outline for the body and the tail, so they read as a single shape
        # (two shapes left a seam and a border line between them).
        x0, y0 = 1.5, 1.5
        x1, y1 = self.width() - 1.5, self.height() - 9.5
        rad, tail_x, tail_w, tail_h = 14.0, self.width() / 2, 8.0, 8.0
        path = QPainterPath()
        path.moveTo(x0 + rad, y0)
        path.lineTo(x1 - rad, y0)
        path.quadTo(x1, y0, x1, y0 + rad)
        path.lineTo(x1, y1 - rad)
        path.quadTo(x1, y1, x1 - rad, y1)
        path.lineTo(tail_x + tail_w, y1)
        path.lineTo(tail_x, y1 + tail_h)
        path.lineTo(tail_x - tail_w, y1)
        path.lineTo(x0 + rad, y1)
        path.quadTo(x0, y1, x0, y1 - rad)
        path.lineTo(x0, y0 + rad)
        path.quadTo(x0, y0, x0 + rad, y0)
        path.closeSubpath()
        # Translucent dark glass, like the input bar under her feet.
        p.fillPath(path, QColor(28, 28, 30, 170))
        p.setPen(QPen(QColor(255, 255, 255, 45), 1))
        p.drawPath(path)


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
    WIDTHS = {"idle": 40, "listening": 150, "thinking": 112, "note": 150, "call": 150}

    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool
                            | Qt.WindowDoesNotAcceptFocus)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.setCursor(Qt.PointingHandCursor)
        self.setToolTip("点一下说话（Ctrl+Alt+V），说完停一下会自动发送；语音聊天时点绿色按钮结束")
        self.state = "idle"
        self.note = ""
        self.levels = [0.0] * 14
        self.width_now = float(self.WIDTHS["idle"])
        self.anchor_left = True  # grows to the right of the input bar (or left, at the edge)
        self.anchor_center = False  # on a call it sits alone under her, growing both ways
        self.anchor_x = 0
        self.resize(self.WIDTHS["listening"], self.HEIGHT)
        self.tick = QTimer(self)
        self.tick.timeout.connect(self._step)
        self.tick.start(16)
        self.phase = 0.0
        self.note_timer = QTimer(self)
        self.note_timer.setSingleShot(True)
        self.note_timer.timeout.connect(lambda: self.set_state("idle"))

    def place(self, x, y, anchor_left=True, center=False):
        self.anchor_x, self.anchor_left, self.anchor_center = x, anchor_left, center
        self._apply_geometry()
        self.move(self.x(), y)

    def _apply_geometry(self):
        w = int(round(self.width_now))
        if self.anchor_center:
            x = self.anchor_x - w // 2
        else:
            x = self.anchor_x if self.anchor_left else self.anchor_x - w
        self.setGeometry(x, self.y(), w, self.HEIGHT)

    def set_state(self, state, note=""):
        self.state, self.note = state, note
        if state == "note":
            self.note_timer.start(2200)
        if state not in ("listening", "call"):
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
        if self.state == "call":
            self._call(p, r)
            return
        if self.state == "idle" or r.width() < 70:
            self._mic(p, c, QColor(200, 200, 205, 210))
            return
        if self.state == "listening":
            pulse = 0.55 + 0.45 * abs(math.sin(self.phase * 3))
            p.setPen(Qt.NoPen)
            p.setBrush(QColor(255, 69, 58, int(255 * pulse)))
            p.drawEllipse(QPointF(r.left() + 18, c.y()), 4.5, 4.5)
            self._wave(p, r, r.left() + 32)
        else:
            text = self.note if self.state == "note" else "识别中" + "·" * (1 + int(self.phase * 3) % 3)
            p.setPen(QColor(220, 220, 225))
            f = QFont("Microsoft YaHei")
            f.setPixelSize(13)
            p.setFont(f)
            p.drawText(r, Qt.AlignCenter, text)

    def _wave(self, p, r, left):
        from PyQt5.QtCore import QRectF
        n = len(self.levels)
        right, cy = r.right() - 14, r.center().y()
        step = (right - left) / n
        p.setPen(Qt.NoPen)
        p.setBrush(QColor(235, 235, 240, 220))
        for i, lv in enumerate(self.levels):
            h = 3 + lv * (r.height() - 16)
            p.drawRoundedRect(QRectF(left + i * step, cy - h / 2, max(2.0, step * 0.5), h), 1.2, 1.2)

    def _call(self, p, r):
        """On a call: a green phone (click it to hang up) and the microphone's waveform."""
        from PyQt5.QtCore import QPointF
        pulse = 0.7 + 0.3 * abs(math.sin(self.phase * 1.5))
        if r.width() < 70:  # still stretching open
            self._phone(p, r.center(), QColor(48, 209, 88, int(255 * pulse)))
            return
        p.setPen(Qt.NoPen)
        p.setBrush(QColor(48, 209, 88, int(255 * pulse)))
        p.drawEllipse(QPointF(r.left() + 20, r.center().y()), 12, 12)
        self._phone(p, QPointF(r.left() + 20, r.center().y()), QColor(255, 255, 255))
        self._wave(p, r, r.left() + 40)

    @staticmethod
    def _phone(p, c, color):
        """A filled telephone handset, about 14 px across, centred on c."""
        from PyQt5.QtCore import QPointF
        x, y = c.x(), c.y()
        pen = QPen(color, 3.2)
        pen.setCapStyle(Qt.RoundCap)
        p.setPen(pen)
        p.setBrush(Qt.NoBrush)
        body = QPainterPath()  # the handle, bowed towards the lower left
        body.moveTo(x - 4.5, y - 5.5)
        body.cubicTo(x - 7.5, y - 1, x - 1, y + 7.5, x + 5.5, y + 4.5)
        p.drawPath(body)
        pen.setWidthF(4.2)
        p.setPen(pen)
        p.drawLine(QPointF(x - 4.8, y - 5.8), QPointF(x - 2.0, y - 3.0))  # earpiece
        p.drawLine(QPointF(x + 5.8, y + 4.8), QPointF(x + 3.0, y + 2.0))  # mouthpiece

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

    def __init__(self, name):
        super().__init__()
        self.setWindowFlags(Qt.Tool | Qt.WindowStaysOnTopHint)
        self.setWindowTitle(f"{name} · 对话历史")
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

    def __init__(self, avatar, set_outfit):
        super().__init__()
        self.avatar, self.form = avatar, motions.form()  # what she can do depends on the body she has
        moves, wears = motions.actions(), outfits.hangs()
        self.setWindowTitle("表情动作预览")
        self.setWindowFlags(Qt.WindowStaysOnTopHint | Qt.Tool)
        layout = QVBoxLayout(self)
        actions = [n for n in moves if moves[n][2] is not None]
        for title, names, handler in (
            ("表情（持续 6 秒）", list(EXPRESSIONS), lambda n: avatar.set_expression(n, hold=6.0, flourish=False)),
            ("动作", actions, lambda n: avatar.play(n)),
            ("衣服", list(wears), set_outfit),
        ):
            layout.addWidget(QLabel(f"<b>{title}</b>"))
            grid = QGridLayout()
            for i, name in enumerate(names):
                btn = QPushButton(name)
                info = EXPRESSIONS.get(name) or moves.get(name)
                btn.setToolTip(info[0] if info else wears[name]["hint"])
                btn.clicked.connect(lambda _, n=name, h=handler: h(n))
                grid.addWidget(btn, i // 6, i % 6)
            layout.addLayout(grid)
