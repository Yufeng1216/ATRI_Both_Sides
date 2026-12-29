"""Something short for two: a friend drops in out of a puff of smoke, they dance hand in hand, or she gets a pat on the head, or a high five,
and off she is again. An action like any other of hers (acts.py: DUETS), only that her window has room for two meanwhile.

The two stand on one ground (metres; x to the right, z towards you), she at (0, 0) to begin with. script() says where both are at each moment, where
they face, what their hands reach for; body.py and draw.py do the rest."""
import math
import threading

from . import friends, pack
from .body import FEET, TALL, Body, Now, soft

WIDE, HIGH = 2.8, 1.95          # her window meanwhile (metres)
PALM = 0.055                    # from the wrist to the middle of the palm
FAR = 0.95                      # where the friend appears
SHOWS = 0.35                    # seconds until the smoke has gathered (smoke.py)
NEAR = {"dance": 0.47, "pat": 0.38, "clap": 0.5}    # how far apart they stand for it (times the middle of their sizes)
LONG = {"dance": 9.5, "pat": 4.2, "clap": 3.0}      # seconds of it
COMES, WALKS, GOES = 1.0, 1.1, 1.9                  # before it, on the way, and the goodbye
LAG = 0.34                      # she turns that much behind where she is told to (seconds; body.py: _turn)


class One:
    """What one of them does now."""

    def __init__(self, x=0.0, z=0.0, way=0.0):
        self.x, self.z, self.way = x, z, way
        self.pace, self.small, self.hands, self.act, self.look, self.gaze = 0.0, {}, {}, None, "开心", (0.0, 0.0)


def _steps(t, much):
    """Light steps on the spot, in time with the swing of the hands."""
    a = math.sin(2 * math.pi * 1.1 * t)
    l, r = max(0.0, a) * much, max(0.0, -a) * much
    return {"thighL": 0.34 * l, "kneeL": 0.62 * l, "footL": -0.25 * l, "thighR": 0.34 * r, "kneeR": 0.62 * r, "footR": -0.25 * r, "bz": 3.0 * a * much, "az": -4.0 * a * much, "_dy": 0.016 * abs(a) * much}


def ends(kind):
    return COMES + WALKS + LONG[kind] + GOES


def script(kind, t, side, size, head=0.98):
    """(she, her friend) t seconds into it. side: 1 the friend comes from the right, size: how tall that one is beside her, head: how high her own head sits"""
    apart = NEAR[kind] * (1 + size) / 2
    if kind == "pat":
        apart = NEAR[kind] * (0.55 + 0.45 * size)
    on, long = t - COMES - WALKS, LONG[kind]
    walk = max(0.0, min(1.0, (t - COMES) / WALKS))
    she, friend = One(way=side * 0.75 * soft(0.2, 0.8, t)), One(side * (FAR + (apart - FAR) * walk), way=-side * (0.5 if t < COMES - 0.3 else math.pi / 2))
    she.gaze = side * 0.8, 0.0
    if t < COMES:
        friend.act = "挥手"
        return she, friend
    if walk < 1:
        friend.pace = (FAR - apart) / WALKS / size
        she.way = side * (0.75 + (math.pi / 2 - 0.75) * soft(0.5, 1, walk)) if kind != "pat" else side * 0.6
        return she, friend
    if on >= long:     # goodbye
        back = soft(0, 0.7, on - long)
        friend.x, friend.way, friend.act = side * (apart + 0.22 * back), -side * 0.6, "挥手"
        she.way, she.act = side * 0.6 * (1 - soft(1.2, 1.9, on - long)), "挥手"
        return she, friend
    k = soft(0, 0.7, on) * (1 - soft(long - 0.6, long, on))    # hands go up to it, and let go
    {"dance": _dance, "pat": _pat, "clap": _clap}[kind](she, friend, on, long, k, side, apart, size, head)
    return she, friend


def _dance(she, friend, on, long, k, side, apart, size, head):
    """Hand in hand: a little swing, once round each other, a little swing."""
    x = max(0.0, min(1.0, (on - 1.8) / (long - 3.6)))
    a, fast = 2 * math.pi * x * x * (3 - 2 * x), 2 * math.pi * 6 * x * (1 - x) / (long - 3.6)
    c, s = math.cos(a), math.sin(a)
    mid, u = side * apart / 2, (side * c, side * s)            # from her to her friend
    she.x, she.z, friend.x, friend.z = mid - u[0] * apart / 2, -u[1] * apart / 2, mid + u[0] * apart / 2, u[1] * apart / 2
    turn = math.atan2(u[0], u[1])
    she.way, friend.way = turn - fast * LAG, turn + math.pi - fast * LAG
    beat = math.sin(2 * math.pi * 1.1 * on)
    she.small, friend.small = _steps(on, k), _steps(on + 0.5 / 1.1, k)
    high = 0.60 * (1 + size) / 2 + 0.03 * abs(beat)
    for hers, theirs, o in (("left", "right", 1), ("right", "left", -1)):   # her left is at (u.z, -u.x)
        out, along = o * 0.12 + 0.03 * beat, 0.05 * beat * o
        spot = mid + u[1] * out + u[0] * along, high + 0.05 * o * beat, -u[0] * out + u[1] * along
        she.hands[hers] = (spot[0] - u[0] * PALM, spot[1] + 0.018, spot[2] - u[1] * PALM), k, (u[0], 0.0, u[1]), (0.0, -1.0, 0.0), 0.0
        friend.hands[theirs] = (spot[0] + u[0] * PALM, spot[1] - 0.018, spot[2] + u[1] * PALM), k, (-u[0], 0.0, -u[1]), (0.0, 1.0, 0.0), 0.0
    she.look, friend.look = "大笑" if 0 < x < 1 else "开心", "开心"
    she.gaze = friend.gaze = (0.0, 0.0)


def _pat(she, friend, on, long, k, side, apart, size, head):
    """Over her hair and back, a few times; she lowers her head to it."""
    rub = math.sin(2 * math.pi * 0.95 * on)
    she.way, friend.way = side * 0.3, -side * 1.25
    friend.x = side * apart
    spot = side * (0.055 + 0.035 * rub), head + 0.155 - 0.008 * rub * rub, 0.0
    friend.hands["right" if side > 0 else "left"] = spot, k, (-side * 0.92, -0.25 - 0.12 * rub, 0.1), (0.0, -1.0, 0.0), 0.7
    friend.small = {"by": -2.0 * k}
    she.small = {"ay": -4.0 * k, "az": (5.0 * rub + 3.0) * k, "bz": 1.5 * rub * k}
    she.look, friend.look = "害羞" if on > 0.8 else "期待", "温柔"
    she.gaze, friend.gaze = (0.0, -0.2), (0.0, -0.35 if size > 1.15 else 0.0)


def _clap(she, friend, on, long, k, side, apart, size, head):
    """One, two, and a hop for joy."""
    turn = side * math.pi / 2
    she.way, friend.way, mid = turn, -turn, side * apart / 2
    gap = 0.09 * abs(math.cos(math.pi * (on - 0.75) / 0.8 + math.pi / 2)) if 0.75 < on < 1.6 else 0.09 * (1 - soft(0.45, 0.75, on)) if on < 0.75 else 0.09 * soft(1.6, 1.9, on)
    high = 0.86 * (1 + size) / 2
    for hers, theirs, z in (("left", "right", -side * 0.09), ("right", "left", side * 0.09)):
        she.hands[hers] = (mid - side * (gap + 0.035), high, z), k, (0.0, 1.0, 0.0), (side, 0.0, 0.0), 0.9
        friend.hands[theirs] = (mid + side * (gap + 0.035), high, z), k, (0.0, 1.0, 0.0), (-side, 0.0, 0.0), 0.9
    hop = max(0.0, math.sin(math.pi * (on - 1.75) / 0.42)) if 1.75 < on < 2.17 else 0.0
    she.small = friend.small = {"_dy": 0.055 * hop, "kneeL": 0.4 * hop, "kneeR": 0.4 * hop, "thighL": 0.15 * hop, "thighR": 0.15 * hop}
    she.look = friend.look = "大笑" if on > 0.7 else "期待"


class Duet:
    """One visit, from the reading of the friend's files until she is gone. solid: hers (avatar.py)"""

    def __init__(self, solid, kind, who, puff):
        """puff(where, then): a puff of smoke; where() → her middle, the lower edge, how wide, how high (points of the screen); then() once it hides her"""
        self.solid, self.kind, self.who, self.puff, self.size = solid, kind, who, puff, friends.SIZE[who]
        self.t, self.side, self.seen, self.over, self.leaving, self.failed = None, 1, False, False, False, ""
        self.body, self.dress, self.clothes, self.now, self.one = None, None, None, Now(), One()
        threading.Thread(target=self._read, daemon=True).start()

    def _read(self):
        try:
            dress = pack.Dress(friends.wears(self.who), self.who)
            body = Body(self.solid.kept[0], friends.faces(self.who))
            body.wear(dress)
            body.size, self.dress = self.size, dress
            self.body = body
        except Exception as e:  # noqa: BLE001 - then nobody comes
            self.failed = f"{type(e).__name__}: {e}"

    @property
    def on(self):
        return self.t is not None and not self.over

    def _smoke(self, then):
        """A puff where the friend is now. It stays there: neither her next step nor the window that becomes smaller takes it along, only ATRI herself."""
        x = self.one.x

        def where():
            g = self.solid.avatar.place()
            m = g.height() / TALL
            return g.x() + g.width() / 2 + x * m, g.y() + g.height() - FEET * m, 0.55 * self.size * m, 1.2 * self.size * m
        self.puff(where, then)

    def begin(self, side):
        """She is read, and there is room for two in the window: in with her."""
        self.t, self.side, self.one = 0.0, side, script(self.kind, 0.0, side, self.size)[1]
        self.body.facing = self.one.way
        self._smoke(lambda: None)

    def cut(self):
        """Something else is going on: off she goes, with a puff."""
        if self.on and not self.leaving:
            self.leaving = True
            self._smoke(self.gone)

    def gone(self):
        self.seen, self.over = False, True

    def step(self, now, dt):
        """Moves her friend; what she herself does with her goes into `now` and her body."""
        self.t += dt
        hers = self.solid.body
        she, friend = script(self.kind, self.t, self.side, self.size, hers.rig.P[hers.dress.human["head"]][1])
        self.seen = self.t >= SHOWS and not self.over
        if self.t >= ends(self.kind) - SHOWS:
            self.cut()
        if self.t > ends(self.kind) + 2:
            self.gone()
        self.one, n = friend, self.now
        n.act = friend.act and (friend.act, 0.0 if self.t < COMES + WALKS else 1.0)
        n.small, n.look, n.pace, n.way, n.gaze, n.still = dict(friend.small), friend.look, friend.pace, friend.way, friend.gaze, True
        self._put(self.body, friend, self.size)
        self.body.tick(n, dt)
        now.small = {**now.small, **{k: now.small.get(k, 0.0) + v for k, v in she.small.items()}}
        now.way, now.gaze, now.look, now.side, now.still = she.way, she.gaze, she.look, 0, True
        now.act = she.act and (she.act, 1.0)
        self._put(hers, she, 1.0)

    @staticmethod
    def _put(body, one, size):
        body.spot, body.tall = (one.x, one.z), HIGH
        body.hands = {o: (((x - one.x) / size, y / size, (z - one.z) / size), k, *how) for o, ((x, y, z), k, *how) in one.hands.items() if k > 0.002}

    def picture(self, w, h):
        """[(clothes, bones, look)] of the friend, with the window's GL context current."""
        if self.clothes is None and self.dress is not None and self.on:
            from .draw import Clothes
            self.clothes, self.dress = Clothes(self.dress), None
        if not self.seen or self.clothes is None:
            return []
        self.clothes.shape(self.body.shapes())
        return [(self.clothes, self.body.rig.skin(), self.body.look_at(w, h))]

    def close(self):
        """With the window's GL context current."""
        self.over, self.seen = True, False
        if self.clothes:
            self.clothes.close()
            self.clothes = None
