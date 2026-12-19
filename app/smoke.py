"""A cartoon puff of smoke over her while she changes clothes: the cloud bursts out, the
outfit changes while she is hidden, then it drifts apart with a few sparkles.

It also hides the hitch when she first appears (cover_start): the cloud is already there
and stands perfectly still (any movement would show the loading stutter), waits until the
voice and model have loaded and her frames come on time, then clears.

A transparent, click-through window laid over the pet's window; it follows her if she is
dragged meanwhile. Drawn with QPainter only, so it never touches the Live2D GL context."""
import math
import random
import time

from PyQt5.QtCore import QObject, QPointF, QRect, Qt, QTimer
from PyQt5.QtGui import QColor, QImage, QPainter, QPainterPath, QPen
from PyQt5.QtWidgets import QWidget

DURATION = 1.25   # seconds, the whole puff (changing clothes)
COVER_AT = 0.36   # the cloud is thickest: the clothes change here
CLEAR_AT = 0.62   # it starts drifting apart
HOLD_AT = 0.5     # where a held cloud waits (thick) until release()
START_CLEAR = 0.35  # at start-up the held cloud clears this quickly once released
SPILL = 0.22      # the cloud may spill this far past her window on each side

OUTLINE = (92, 84, 120)
SHADE = (214, 210, 230)
FILL = (248, 247, 252)
SPARK = (255, 214, 120)


def _ease_out_back(x):
    x = max(0.0, min(1.0, x))
    c = 1.70158
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2


class SmokeCloud(QWidget):
    """One reusable cloud. play(rect_fn, on_cover): rect_fn() gives her window's geometry,
    on_cover() is called once while she is hidden."""

    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool
                            | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.t0, self.t = 0.0, None   # t: seconds into the puff, None when idle
        self.holding = False
        self._held_drawn = False
        self.on_done = None  # called once when the cloud has cleared away
        self.clear_at, self.duration = CLEAR_AT, DURATION
        self.on_cover, self.rect_fn = None, None
        self.puffs, self.bits, self.sparks = [], [], []
        self.timer = QTimer(self)
        self.timer.timeout.connect(self._step)

    # ------------------------------------------------------------ control
    def play(self, rect_fn, on_cover, hold=False, full=False):
        """hold: stay thick until release(); full: start already thick (nothing seen first)."""
        if self.t is not None and self.t < COVER_AT:   # still gathering: change to the newest outfit
            self.on_cover = on_cover
            return
        if self.t is not None and self.t < self.clear_at:   # she is hidden right now
            on_cover()
            return
        self.rect_fn, self.on_cover, self.holding = rect_fn, on_cover, hold
        if full:   # start-up: clears at once when released, and quickly
            self.clear_at, self.duration = HOLD_AT, HOLD_AT + START_CLEAR
        else:      # changing clothes: the full puff
            self.clear_at, self.duration = CLEAR_AT, DURATION
        self._held_drawn = False
        self._place()
        self._scatter(self.width(), self.height())
        if full:
            self.bits = []  # already thick: nothing flung out, nothing moving
        self.t = HOLD_AT if full else 0.0
        self.t0 = time.time() - self.t
        self.show()
        self.raise_()
        self.timer.start(16)

    def release(self):
        """A held cloud may clear now."""
        self.holding = False

    def _held_rect(self):
        r = self.rect_fn()
        dx, dy = int(r.width() * SPILL), int(r.height() * SPILL)
        return QRect(r.x() - dx, r.y() - dy, r.width() + 2 * dx, r.height() + 2 * dy)

    def _place(self):
        target = self._held_rect()
        if self.geometry() != target:
            self.setGeometry(target)

    def _step(self):
        now = time.time()
        self.t = now - self.t0
        if self.holding and self.t >= HOLD_AT:
            self.t, self.t0 = HOLD_AT, now - HOLD_AT
            if self.on_cover:
                cover, self.on_cover = self.on_cover, None
                cover()
            if self._held_drawn and self.geometry() == self._held_rect():
                return  # perfectly still while held: no repaint at all
            self._held_drawn = True
        if self.on_cover and self.t >= COVER_AT:
            cover, self.on_cover = self.on_cover, None
            cover()
        if self.t >= self.duration:
            self.timer.stop()
            self.t = None
            self.hide()
            done, self.on_done = self.on_done, None
            if done:
                done()
            return
        self._place()
        self.update()

    # ------------------------------------------------------------ shape
    def _scatter(self, w, h):
        """Where the puffs go: a jittered honeycomb over the oval of her body, so no gaps."""
        rnd = random.Random()
        cx, cy = w * 0.5, h * 0.5
        rx, ry = w * 0.5 / (1 + 2 * SPILL) * 0.85, h * 0.5 / (1 + 2 * SPILL) * 1.06  # head to feet
        step = min(rx, ry) * 0.6
        self.puffs = []
        row = 0
        y = cy - ry
        while y <= cy + ry:
            x = cx - rx + (step / 2 if row % 2 else 0)
            while x <= cx + rx:
                px, py = x + rnd.uniform(-0.2, 0.2) * step, y + rnd.uniform(-0.2, 0.2) * step
                d = math.hypot((px - cx) / rx, (py - cy) / ry)
                if d <= 1.0:
                    a = math.atan2(py - cy, px - cx)
                    self.puffs.append({
                        "x": px, "y": py, "r": step * rnd.uniform(0.66, 0.82) * (1.1 - 0.15 * d),
                        "delay": d * 0.12 + rnd.uniform(0, 0.03),
                        "dx": math.cos(a) * (0.3 + d), "dy": math.sin(a) * (0.3 + d) - 0.6,
                        "wob": rnd.uniform(0, 6.28)})
                x += step
            y += step * 0.87
            row += 1
        self.puffs.sort(key=lambda p: -p["y"])  # lower puffs first: the upper ones sit on top
        base = min(rx, ry)
        self.bits = [{"a": rnd.uniform(0, 2 * math.pi), "r": base * rnd.uniform(0.07, 0.12),
                      "speed": base * rnd.uniform(1.1, 1.5), "delay": rnd.uniform(0.02, 0.14)}
                     for _ in range(10)]
        self.sparks = [{"x": cx + rnd.uniform(-rx, rx) * 0.8, "y": cy + rnd.uniform(-ry, ry) * 0.8,
                        "size": base * rnd.uniform(0.07, 0.11), "at": rnd.uniform(-0.05, 0.25)}  # after clear_at
                       for _ in range(5)]
        self.center = (cx, cy)

    def frame(self, t):
        """The puffs to draw at time t, [(x, y, radius)], and the whole cloud's opacity."""
        out = []
        span = self.duration - self.clear_at
        clearing = max(0.0, (t - self.clear_at) / span)
        for p in self.puffs:
            grow = _ease_out_back((t - p["delay"]) / 0.24)
            if grow <= 0:
                continue
            wob = 1 + 0.04 * math.sin(t * 9 + p["wob"])
            r = p["r"] * grow * wob * (1 - 0.6 * clearing)
            drift = p["r"] * 1.6 * clearing ** 1.2
            out.append((p["x"] + p["dx"] * drift, p["y"] + p["dy"] * drift, r))
        return out, 1 - clearing ** (1.8 if span > 0.5 else 1.1)

    # ------------------------------------------------------------ drawing
    def paintEvent(self, _):
        if self.t is None:
            return
        painter = QPainter(self)
        self.draw(painter, self.t)
        painter.end()

    def draw(self, painter, t):
        circles, opacity = self.frame(t)
        cx, cy = self.center
        # The cloud is drawn solid on its own layer, then faded as one piece (no seams).
        layer = QImage(self.width(), self.height(), QImage.Format_ARGB32_Premultiplied)
        layer.fill(0)
        lp = QPainter(layer)
        lp.setRenderHint(QPainter.Antialiasing)
        lp.setPen(Qt.NoPen)
        for b in self.bits:  # little puffs flung out first; they shrink away
            k = (t - b["delay"]) / 0.5
            if 0 < k < 1:
                d = b["speed"] * (1 - (1 - k) ** 2)
                x, y = cx + math.cos(b["a"]) * d, cy + math.sin(b["a"]) * d - 20 * k
                r = b["r"] * (1 - k)
                self._circle(lp, x, y, r + 2.5, OUTLINE)
                self._circle(lp, x, y, r, FILL)
        # One outline round all of it, the shade, then the lit part a little up-left.
        for x, y, r in circles:
            self._circle(lp, x, y, r + 3.5, OUTLINE)
        for x, y, r in circles:
            self._circle(lp, x, y, r, SHADE)
        for x, y, r in circles:
            self._circle(lp, x - r * 0.1, y - r * 0.13, r * 0.86, FILL)
        for x, y, r in circles[-8:]:
            self._circle(lp, x - r * 0.36, y - r * 0.4, r * 0.15, (255, 255, 255))
        lp.end()
        painter.setOpacity(opacity)
        painter.drawImage(0, 0, layer)
        painter.setOpacity(1.0)
        painter.setRenderHint(QPainter.Antialiasing)
        for s in self.sparks:  # sparkles as it clears
            span = self.duration - self.clear_at
            k = (t - self.clear_at - s["at"] * span / 0.63) / (0.35 * span / 0.63)
            if 0 < k < 1:
                self._star(painter, s["x"], s["y"] - 12 * k, s["size"] * math.sin(k * math.pi), 1 - k * 0.5)

    @staticmethod
    def _circle(painter, x, y, r, rgb):
        if r <= 0:
            return
        painter.setBrush(QColor(*rgb))
        painter.drawEllipse(QPointF(x, y), r, r)

    @staticmethod
    def _star(painter, x, y, size, alpha):
        if size <= 0:
            return
        path = QPainterPath()
        for i in range(8):
            a = i * math.pi / 4 - math.pi / 2
            d = size if i % 2 == 0 else size * 0.32
            pt = QPointF(x + math.cos(a) * d, y + math.sin(a) * d)
            path.moveTo(pt) if i == 0 else path.lineTo(pt)
        path.closeSubpath()
        painter.setPen(QPen(QColor(*OUTLINE, int(200 * alpha)), 1.5))
        painter.setBrush(QColor(*SPARK, int(255 * alpha)))
        painter.drawPath(path)
        painter.setPen(Qt.NoPen)


class SmoothWatch(QObject):
    """Calls done() once loading is over: ready() is true (voice, model) and then the GUI
    thread's timer comes on time for `calm` seconds in a row. After at least `least` and at
    most `most` seconds."""

    def __init__(self, done, ready=lambda: True, least=5.0, most=60.0, calm=3.0, late=0.035):
        super().__init__()
        self.done, self.ready = done, ready
        self.least, self.most, self.calm, self.late = least, most, calm, late
        self.start = self.last = time.time()
        self.calm_since = None
        self.timer = QTimer(self)
        self.timer.timeout.connect(self._tick)
        self.timer.start(16)

    def _tick(self):
        now = time.time()
        gap, self.last = now - self.last, now
        if gap > self.late or not self.ready():  # late frame, or still loading
            self.calm_since = None
        elif self.calm_since is None:
            self.calm_since = now
        waited = now - self.start
        if waited >= self.most or (waited >= self.least and self.calm_since and now - self.calm_since >= self.calm):
            self.timer.stop()
            self.done()


def cover_start(cloud, pet, ready=lambda: True, cleared=None):
    """She appears inside the cloud; it clears once loading no longer makes her stutter.
    ready(): whether what loads in the background (voice, model) has finished.
    cleared(): called once she can be seen (e.g. to ask the start-up question then).
    Call right after pet.show() (the cloud must be the window on top)."""
    cloud.play(pet.geometry, lambda: None, hold=True, full=True)
    cloud.on_done = cleared
    cloud.watch = SmoothWatch(cloud.release, ready)
