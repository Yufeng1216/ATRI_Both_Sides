"""Going about on the screen, her window along with her: across it and on to the next one, up onto the upper edge of a window to sit there,
to the mouse to have a look at it, to the side of a window to poke it. What there is to sit on: ledges.py. When she does which is up to her
(desk_life.py, or what she writes in her answers): nothing in here sets out by itself.

Her floor is the height you gave her, and now and then she goes back to where you put her last. Set down on the edge of a window she sits
there; she goes along when it is moved, and down again when it is closed or something lies over it."""
import math
import random

from . import ledges
from .body import FEET, SEAT, TALL

SIDE = 1.5708              # she walks across the screen: a quarter turn from the front
WALK, RUN = 0.55, 1.55   # metres a second
ROOM = 0.62              # metres over an edge: as much as she needs to sit on it
WIDE = 0.34              # and half as much of it as she needs to either side
CROUCH, FALL = 0.22, 6.0   # seconds before she is off the ground; metres a second, each second


class Stroll:
    def __init__(self, avatar, area, may, areas=None, mouse=None, seen=ledges.windows, where=ledges.where):
        """area(): the screen she is on; may(alone): whether she may go on (alone: set out of her own accord). areas(): all screens; mouse(): (x, y)"""
        self.avatar, self.area, self.may, self.areas, self.mouse, self.seen, self.where = avatar, area, may, areas or (lambda: [area()]), mouse or (lambda: None), seen, where
        self.home, self.to = None, None    # home: (middle of her window, lower edge)
        self.pace, self.way, self.x, self.k, self.speed = 0.0, 0.0, 0.0, 0.0, WALK
        self.then = []       # what comes after this walk: functions
        self.air = None      # [from, to, how long, how high over the straight line, seconds so far, what then, whether she falls, whether she sits down there]
        self.seat = None     # (which window, how far along its edge, where that window was)
        self.checked, self.side, self.wants, self.landed = 0.0, 0, "", 9.0   # wants: something to do now that she is there (avatar.py)

    @property
    def on(self):
        return self.to is not None or self.air is not None

    @property
    def sitting(self):
        """Up on an edge, or about to come down on it."""
        return self.air[7] and self.air[4] > self.air[2] * 0.5 if self.air else self.seat is not None

    # ----- where she is, by the middle and the lower edge of her window -----
    @property
    def metre(self):
        return self.avatar.height() / TALL

    def _spot(self):
        a = self.avatar
        return a.x() + a.width() / 2, a.y() + a.height()

    def _place(self, x, y):
        a = self.avatar
        x, y = round(x - a.width() / 2), round(y - a.height())
        if (x, y) != (a.x(), a.y()):
            a.move(x, y)
            a.moved.emit()

    def _under(self, x):
        return next((r for r in self.areas() if r.left() <= x <= r.right() + 1), None)

    def _floor(self, x):
        """How low she stands there: as you put her, unless that screen ends higher."""
        r, y = self._under(x), (self.home or self._spot())[1]
        return min(y, r.bottom() + 1) if r else y

    def _span(self):
        """From where to where she can walk: this screen and those beside it."""
        a, rects = self.area(), sorted(self.areas(), key=lambda r: r.left())
        low, high = a.left(), a.right()
        for r in [*rects, *reversed(rects)]:
            if low - 2 <= r.right() + 1 and r.left() - 2 <= high + 1:
                low, high = min(low, r.left()), max(high, r.right())
        rim = self.avatar.width() * 0.25  # the empty rim of her window may stand over the edge
        return low + rim, high - rim

    # ----- from outside -----
    def put(self):
        """You have set her down here: on the edge of a window, or this is her place now."""
        self.stop()
        self.seat = None
        x, y = self._spot()
        m = self.metre
        for who, top, a, b in self._tops():
            if a + 0.1 * m <= x <= b - 0.1 * m and y - (SEAT + FEET + 0.14) * m <= top <= y - (FEET - 0.05) * m:
                self._sit(who, x)
                return
        self.home = x, y

    def stop(self):
        self.to, self.air, self.pace, self.way, self.k, self.then, self.side = None, None, 0.0, 0.0, 0.0, [], 0

    def leave(self):
        """At once back on her floor (she gets another body, which can do none of this)."""
        if self.seat or self.air:
            self.stop()
            self.seat = None
            x = self._spot()[0]
            self._place(x, self._floor(x))

    def go(self, what="walk"):
        """Sets out: walk (somewhere), left, right, other (the screen beside this one), back (where you put her), run (to the mouse), mouse, seat,
        poke, down; False where there is nothing of the kind."""
        if self.home is None:
            self.home = self._spot()
        if what == "down":
            return self._down()
        way = self._way(what)
        if not way:
            return False
        if self.seat:
            self._down(way)
        else:
            way()
        return True

    def can(self, what):
        """Whether go() would find something of the kind now."""
        if self.home is None:
            self.home = self._spot()
        return self.seat is not None if what == "down" else bool(self._way(what))

    def _way(self, what):
        return {"walk": self._somewhere, "left": lambda run: self._over(-1), "right": lambda run: self._over(1), "other": self._other, "back": self._back, "run": self._to_mouse, "mouse": self._to_mouse, "seat": self._to_seat, "poke": self._to_poke}[what](what == "run")

    # ----- where to: each gives what is to be done to get there, or None -----
    def _somewhere(self, run):
        low, high = self._span()
        x, least = self._spot()[0], self.avatar.height() * 0.45
        far = max(least, (high - low) * random.uniform(0.2, 0.8))
        ways = [t for t in (x - far, x + far) if low <= t <= high] or [t for t in (low, high) if abs(t - x) >= least]
        if abs(self.home[0] - x) >= least and low <= self.home[0] <= high and random.random() < 0.3:
            ways = [self.home[0]]
        if not ways:
            return None
        to = random.choice(ways)
        return lambda: self._walk(to)

    def _over(self, side):
        """To the left or the right of this screen."""
        r, rim, x = self.area(), self.avatar.width() * 0.6, self._spot()[0]
        to = r.left() + rim if side < 0 else r.right() - rim
        return (lambda: self._walk(to)) if (to - x) * side > 0.3 * self.metre else None

    def _other(self, run):
        low, high = self._span()
        here, ways = self._under(self._spot()[0]), []
        for r in self.areas():
            middle = (r.left() + r.right()) / 2
            if here and r.left() != here.left() and low <= middle <= high:
                ways.append(middle + random.uniform(-0.2, 0.2) * (r.right() - r.left()))
        if not ways:
            return None
        to = random.choice(ways)
        return lambda: self._walk(to)

    def _back(self, run):
        low, high = self._span()
        to = min(max(self.home[0], low), high)
        return (lambda: self._walk(to)) if abs(to - self._spot()[0]) > 0.3 * self.metre or self.seat else None

    def _to_mouse(self, run):
        at = self.mouse()
        if at is None:
            return self._somewhere(run) if run else None
        low, high = self._span()
        x, off = self._spot()[0], 0.42 * self.metre
        to = min((t for t in (at[0] - off, at[0] + off) if low <= t <= high), key=lambda t: abs(t - x), default=None)
        if to is None or not run and abs(to - x) < 0.3 * self.metre:
            return None

        def there():
            self.side = 1 if at[0] > self._spot()[0] else -1
            up = (self._spot()[1] - at[1]) / self.metre - FEET    # how high over the ground it is
            self.wants = "招手" if run else "蹲下" if up < 0.35 else "按按钮" if up < 0.95 else "抬头" if up < 2.5 else "指路"
        return lambda: self._walk(to, run, there)

    def _to_poke(self, run):
        low, high = self._span()
        x, y = self._spot()
        m = self.metre
        edges = [(at - way * 0.36 * m, way) for at, way in ledges.sides(self.seen(), y - (FEET + 0.7) * m) if low <= at - way * 0.36 * m <= high]
        if not edges:
            return None
        to, way = min(edges, key=lambda e: abs(e[0] - x) + random.uniform(0, 3 * m))

        def there():
            self.side, self.wants = way, "按按钮"
        return lambda: self._walk(to, False, there)

    def _tops(self):
        """The edges she can sit on: wide enough, and with room for her over them."""
        m = self.metre
        return [t for t in ledges.tops(self.seen()) if t[3] - t[2] >= 2.2 * WIDE * m and any(
            r.top() + ROOM * m <= t[1] <= r.bottom() - 0.2 * m and r.left() <= (t[2] + t[3]) / 2 <= r.right() for r in self.areas())]

    def _to_seat(self, run):
        low, high = self._span()
        x, m, found = self._spot()[0], self.metre, []
        for who, top, a, b in self._tops():
            a, b = max(a + WIDE * m, low), min(b - WIDE * m, high)
            if a <= b and not (self.seat and self.seat[0] == who):
                found.append((who, top, min(max(x, a), b) if random.random() < 0.4 else random.uniform(a, b)))
        if not found:
            return None
        who, top, at = random.choice(found[:3])    # one of the foremost
        aside = at + random.choice((-0.5, 0.5)) * m
        aside = min(max(aside, low), high)

        def up():
            r = self.where(who)
            if r and abs(r[1] - top) < 0.3 * m and r[0] <= at <= r[2]:
                self._jump(at, self._seated(r[1]), lambda: self._sit(who, at), sits=True)
        return lambda: self._walk(aside, False, up)

    # ----- on foot -----
    def _walk(self, to, run=False, then=None):
        """Over to `to`; where the next screen ends higher or lower than her floor she hops across."""
        x, y = self._spot()
        steps, first = [then] if then else [], to
        here, there = self._under(x), self._under(to)
        if here and there and here.left() != there.left() and abs(self._floor(to) - y) > 4:
            way = 1 if to > x else -1
            first = (here.right() if way > 0 else here.left()) - way * 0.2 * self.metre
            over = first + way * 0.5 * self.metre
            steps = [lambda: self._jump(over, self._floor(over), lambda: self._walk(to, run, then))]
        self.to, self.x, self.k, self.speed, self.then, self.side = first, x, 0.0, RUN if run else WALK, steps, 0

    def _arrive(self):
        then = self.then
        self.to, self.pace, self.way, self.k, self.then = None, 0.0, 0.0, 0.0, []
        for step in then:
            step()

    # ----- through the air -----
    def _jump(self, x, y, then=None, falls=False, sits=False):
        x0, y0 = self._spot()
        up, m = (y0 - y) / self.metre, self.metre
        if falls:
            long, arc = math.sqrt(2 * max(0.02, -up) / FALL), 0.0
        else:
            arc = max(0.18, 0.36 * abs(up))
            long = min(1.25, 0.5 + 0.2 * math.hypot(up, (x - x0) / m))
        self.air = [(x0, y0), (x, y), long, arc * m, 0.0 if falls else -CROUCH, then, falls, sits]
        self.way = 0.0 if falls or abs(x - x0) < 0.1 * m else (SIDE if x > x0 else -SIDE) * 0.6

    def _fly(self, dt):
        (x0, y0), (x1, y1), long, arc, t, then, falls, _ = self.air
        self.air[4] = t = t + dt
        if t <= 0:
            return
        u = min(1.0, t / long)
        v = u * u if falls else u
        self._place(x0 + (x1 - x0) * u, y0 + (y1 - y0) * v - 4 * arc * u * (1 - u))
        if u >= 1:
            self.air, self.way, self.landed = None, 0.0, 0.0
            if then:
                then()

    def small(self, small):
        """Her knees and arms before, during and after a jump, on top of what else she does (the words of motions.py)."""
        k = down = 0.0
        if self.air:
            t, long = self.air[4], self.air[2]
            down = math.sin(math.pi * (t + CROUCH) / (2 * CROUCH)) if t < 0 else 0.0
            k = math.sin(math.pi * min(1.0, t / long)) ** 0.6 * (1 - t / long if self.air[7] else 1) if 0 < t < long else 0.0
        elif self.landed < 0.3 and not self.seat:
            down = math.sin(math.pi * self.landed / 0.3) * 0.8
        if not (k or down):
            return small
        out = dict(small)
        for part, much in (("thigh", 0.42 * down + 0.5 * k), ("knee", 0.84 * down + 0.95 * k), ("foot", 0.42 * down - 0.4 * k), ("wide", 0.55 * k), ("bend", 0.5 * k), ("arm", -0.3 * down)):
            for o in "LR":
                out[part + o] = out.get(part + o, 0.0) + much
        out["sink"] = out.get("sink", 0.0) + 0.05 * down
        return out

    # ----- up there -----
    def _seated(self, top):
        """Where the lower edge of her window is when she sits on something so high."""
        return top + (SEAT + FEET) * self.metre

    def _sit(self, who, x):
        r = self.where(who)
        if not r:
            self._down()
            return
        self.seat, self.checked = [who, x - r[0], r], 0.0
        self._place(x, self._seated(r[1]))

    def _down(self, then=None, falls=False):
        """From her window to her floor."""
        if not self.seat:
            return False
        self.seat = None
        x, _ = self._spot()
        low, high = self._span()
        to = min(max(x + (0.0 if falls else random.choice((-0.35, 0.35)) * self.metre), low), high)
        self._jump(to, self._floor(to), then, falls)
        return True

    def _stay(self, dt):
        who, along, was = self.seat
        r, m = self.where(who), self.metre
        if not r or max(abs(r[0] - was[0]), abs(r[1] - was[1])) > 0.8 * m or not any(a.top() + 0.35 * m <= r[1] <= a.bottom() for a in self.areas()):
            self.wants = "惊吓"
            self._down(falls=True)    # gone from under her
            return
        along = min(max(along, 0.1 * m), r[2] - r[0] - 0.1 * m)
        self.seat[1], self.seat[2] = along, r
        self._place(r[0] + along, self._seated(r[1]))
        self.checked += dt
        if self.checked > 0.7:
            self.checked, x = 0.0, r[0] + along
            if not any(w == who and a <= x <= b for w, _, a, b in ledges.tops(self.seen())):
                self._down()    # something lies over it now
                return

    # ----- all of it -----
    def tick(self, now, dt):
        self.landed += dt
        held = self.avatar._press_global is not None
        if self.air is not None:
            if held and self.avatar._dragged:
                self.stop()    # caught
            else:
                self._fly(dt)
            return
        if self.to is None:
            if held:
                return
            if self.seat:
                self._stay(dt)
                return
            x, y = self._spot()
            if self.home and abs(self._floor(x) - y) > 4 and self.may(False):    # she was stopped on her way
                self._jump(x, self._floor(x), falls=self._floor(x) > y)
            return
        if not self.may(False):
            self.stop()
            return
        left = self.to - self.x
        self.k = min(1.0, self.k + dt / 0.4)  # she turns first, then goes
        self.way = SIDE if left > 0 else -SIDE
        self.pace = self.speed * max(0.12, self.k) * min(1.0, 0.45 + abs(left) / (0.35 * self.metre))
        step = self.pace * self.metre * dt * (self.k >= 1.0)
        if abs(left) <= max(step, 1.0):
            self._arrive()
            return
        self.x += step if left > 0 else -step
        self._place(self.x, self._spot()[1])
