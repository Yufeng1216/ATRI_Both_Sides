"""Walking about on the screen: her window goes along at the pace of her steps while she faces where she goes; then she turns to you again.

She keeps to the screen she is on and to the height you gave her, and every other time goes back to where you put her last."""
import random

from .body import TALL

SIDE = 1.5708              # she walks across the screen: a quarter turn from the front
WALK, RUN = 0.55, 1.55   # metres a second
REST = (90, 260)         # seconds between two walks of her own accord


class Stroll:
    def __init__(self, avatar, area, may):
        self.avatar, self.area, self.may = avatar, area, may  # may(alone): whether she may set out by herself; or, once on her way, go on
        self.next, self.home, self.to = None, None, None
        self.pace, self.way, self.x, self.k = 0.0, 0.0, 0.0, 0.0

    @property
    def on(self):
        return self.to is not None

    def put(self):
        """You have set her down here: this is her place now."""
        self.home, self.next = self.avatar.x(), None
        self.stop()

    def stop(self):
        self.to, self.pace, self.way, self.k = None, 0.0, 0.0, 0.0

    def go(self, run=False):
        """Sets out; False where there is no room to."""
        a, area = self.avatar, self.area()
        spare = a.width() * 0.25  # the empty rim of her window may stand over the edge
        low, high, x = area.left() - spare, area.right() - a.width() + spare, a.x()
        if self.home is None:
            self.home = x
        least = a.height() * 0.45
        far = max(least, (high - low) * random.uniform(0.18, 0.45))
        ways = [t for t in (x - far, x + far) if low <= t <= high] or [t for t in (low, high) if abs(t - x) >= least]
        if abs(self.home - x) >= least and low <= self.home <= high and random.random() < 0.5:
            ways = [self.home]
        if not ways:
            return False
        self.to, self.x, self.k = random.choice(ways), float(x), 0.0
        self.speed = RUN if run else WALK
        return True

    def tick(self, now, dt):
        a = self.avatar
        if self.next is None:
            self.next = now + random.uniform(*REST)
        if self.to is None:
            if now >= self.next:
                self.next = now + (random.uniform(*REST) if self.may(True) and self.go() else 20)
            return
        if not self.may(False):
            self.stop()
            return
        left = self.to - self.x
        self.k = min(1.0, self.k + dt / 0.4)  # she turns first, then goes
        self.way = SIDE if left > 0 else -SIDE
        metre = a.height() / TALL
        self.pace = self.speed * max(0.12, self.k) * min(1.0, 0.45 + abs(left) / (0.35 * metre))
        step = self.pace * metre * dt * (self.k >= 1.0)
        if abs(left) <= max(step, 1.0):
            self.stop()
            self.next = now + random.uniform(*REST)
            return
        self.x += step if left > 0 else -step
        if round(self.x) != a.x():
            a.move(round(self.x), a.y())
            a.moved.emit()
