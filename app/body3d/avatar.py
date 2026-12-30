"""The 3D body in her window (gui.py: AtriWidget). Reads the files beside the window's own work, then paints a picture whenever it is asked."""
import random
import threading
import time

import numpy as np

import motions
import outfits
from . import acts, duet, pack
from .body import TALL, Body, Now
from .stroll import Stroll

SHAPES = ((450, "v_ou"), (800, "v_oh"), (1500, "v_aa"), (2300, "v_e"), (3600, "v_ih"), (1e9, "v_ss"))  # how bright a sound is (Hz) → how the lips stand


class Acts(motions.Animator):
    """One action after the other: the next takes over once the one before has been seen, out of the pose she has then (body.py)."""
    SEEN, WAIT = 1.6, 3.5   # seconds an action has before the next may break it off; the longest she takes to get up for one

    def __init__(self):
        super().__init__(acts.ACTIONS, words=True)
        self.line, self.since, self.flourish = [], 0.0, acts.FLOURISH

    def play(self, name, now):
        if name in self.table and self.table[name][2] and name not in self.line and not any(n == name and now - s < self.SEEN for n, s in self.actions):
            self.line = self.line[-2:] + [name]
            self.since = now

    def busy(self, now):
        return bool(self.line) or super().busy(now)

    def step(self, now, up=True):
        """The action that begins now, or "". up: she is on her feet."""
        self.actions = [(n, s) for n, s in self.actions if now - s <= self.table[n][1]]
        if not self.line:
            return ""
        if self.actions:
            self.since = now
            if now - self.actions[-1][1] < self.SEEN:
                return ""
            self.actions = []
        if not up and self.line[0] in acts.ON_HER_FEET and now - self.since <= self.WAIT:
            return ""
        name = self.line.pop(0)
        super().play(name, now)
        return name


class Wearing:
    """The same as outfits.OutfitRenderer as far as others know it: name, set_outfit(name)."""

    def __init__(self, solid):
        self.solid, self.name = solid, ""

    def set_outfit(self, name):
        name = outfits.named(name)
        if name and name != self.name:
            self.name = name
            self.solid.dress(outfits.hangs()[name]["id"])


class Solid:
    WIDE = 0.88      # her window's width as a share of its height: arms and hair need more room than the Live2D picture
    HIGH = 1.237     # and higher than that one's, so that she herself is as tall in either form
    FEET_X = 0.5

    def __init__(self, avatar, area, may, puff=None, **more):
        """more: areas, mouse, seen (stroll.py); puff: a puff of smoke for a friend who drops in (duet.py)"""
        self.avatar = avatar
        self.anim = Acts()
        self.outfit, self.stroll = Wearing(self), Stroll(avatar, area, may, friend=self._friend, **more)
        self.duet, self.puff = None, puff or (lambda where, then: then())
        self.met = []        # who has been here: [(action, when)], the last few
        self.called = 0.0    # when you called for one
        self.now, self.body, self.painter = Now(), None, None
        self.wanted, self.got, self.failed = "", None, ""
        self.lock, self.last, self.spot, self.push = threading.Lock(), None, None, [0.0, 0.0]
        self.kept = None  # (moves, faces), read once

    # ----- her clothes -----
    def dress(self, which):
        """Reads them in a thread; she keeps on what she has until they are there."""
        self.wanted = which
        threading.Thread(target=self._read, args=(which,), daemon=True).start()

    def _read(self, which):
        try:
            with self.lock:
                if which != self.wanted:
                    return  # she has thought better of it meanwhile
                if self.kept is None:
                    self.kept = pack.Moves(), pack.faces()
                from . import draw  # noqa: F401 - OpenGL's own files take a moment too: not in the window's time
                self.got = pack.Dress(which)
        except Exception as e:  # noqa: BLE001 - a file is gone or broken: the window says so, she stays as she was
            self.failed = f"{type(e).__name__}: {e}"

    @property
    def ready(self):
        """Whether there is something to be seen as soon as it is painted."""
        return self.body is not None or self.got is not None

    # ----- a picture -----
    def paint(self, onto, w, h):
        t = time.time()
        dt = 0.0 if self.last is None else max(0.0, min(0.1, t - self.last))  # (the clock may be set back)
        self.last = t
        if self.got is not None:
            self._put_on()
        if self.body is None:
            return False
        now = self.now
        s = self.stroll
        if s.wants and not s.on:
            self.anim.play(s.wants, t)
            s.wants = ""
        elif s.side and not s.on and not self.anim.busy(t):
            s.side = 0
        if s.seat and not s.on and not now.held and self.anim.line and self.anim.line[0] in acts.GROUND:
            s.go("down")  # and does it there
        with_friend = self.duet is not None and self.duet.on
        begins = self.anim.step(t, self.body.up) if not (s.on or now.held or with_friend) else ""
        if begins in acts.STROLLS:
            self.stroll.go(acts.STROLLS[begins])
        elif begins in acts.DUETS and self.duet is None:
            self._invite(begins)
        now.small, dy, scale = self.anim.frame(t)
        now.small = s.small({**now.small, "_dy": dy, "_scale": scale})
        now.act = self.anim.actions[-1] if self.anim.actions else None
        now.look, now.late = self.anim.expr_name, time.localtime(t).tm_hour in (23, 0, 1, 2, 3, 4, 5)
        now.pace, now.way = self.stroll.pace, self.stroll.way
        now.held = bool(self.avatar._dragged and self.avatar._press_global is not None)
        now.seat, now.side = s.sitting, s.side
        now.gaze = self._gaze(t) if not self.stroll.on else (0.0, 0.0)
        now.inward = 1 if self.avatar.geometry().center().x() < self.stroll.area().center().x() else -1
        now.lips = self._lips()
        now.still, self.body.spot, self.body.hands = False, (0.0, 0.0), {}
        if with_friend:
            self.duet.step(now, dt)
        self._pushed(dt, h)
        self.body.tick(now, dt)
        self.painter.clothes.shape(self.body.shapes())
        them = [(self.painter.clothes, self.body.rig.skin(), self.body.look_at(w, h))]
        if self.duet is not None:
            them += self.duet.picture(w, h)
            if self.duet.over and self.body.tall == TALL:  # her window is her own again
                self.duet.close()
                self.duet = None
        self.painter.draw(them, w, h, onto, line=max(0.7, h / 520 * TALL / self.body.tall))
        return True

    # ----- a friend drops in for a moment (duet.py) -----
    @property
    def company(self):
        """Whether somebody is here or on her way."""
        return self.duet is not None and not self.duet.over

    def _friend(self):
        """She calls one of her own accord; not at night."""
        if not acts.DUETS or self.duet is not None or time.localtime().tm_hour in (23, 0, 1, 2, 3, 4, 5, 6):
            return False
        self.play(acts.visit())
        return True

    def call(self, kind, who):
        """You ask for a friend: she comes now, before anything else that is waiting. → the action, "" if nobody can"""
        name = acts.visit(kind, who)
        if name and not self.company:
            self.anim.line = []
            self.play(name)
            self.met, self.called = [*self.met[-3:], (name, time.time())], time.time()
        return name

    def _invite(self, name):
        self.duet = duet.Duet(self, *acts.DUETS[name], self.puff)
        self.avatar.expect()
        if not self.met or self.met[-1][0] != name or time.time() - self.met[-1][1] > 60:
            self.met = [*self.met[-3:], (name, time.time())]

    def roomy(self, high):
        """Her window has been given another size: so many metres high, or as always. (She is not carried: nothing to swing her hair.)"""
        self.spot = None
        if self.body is not None:
            self.body.tall = high or TALL

    def _visit(self):
        """Beside the painting, as her window changes its size: more room while the two are in it."""
        d, a = self.duet, self.avatar
        if d is None:
            return
        if d.failed:
            print("a friend could not come:", d.failed)
            d.over, self.met = True, self.met[:-1]
        if d.on and (a._dragged and a._press_global is not None or not a.isVisible()):
            d.cut() if a.isVisible() else d.gone()
        if d.over:
            a.room()
        elif d.t is None and d.body is not None and not self.stroll.on and a._press_global is None and a.isVisible():
            a.room(duet.WIDE, duet.HIGH)
            d.begin(1 if a.place().center().x() < self.stroll.area().center().x() else -1)

    def _put_on(self):
        from .draw import Painter
        dress, self.got = self.got, None
        if self.painter is None:
            self.painter = Painter()
        if self.body is None:
            self.body = Body(*self.kept)
        self.painter.wear(dress)
        self.body.wear(dress)

    def _gaze(self, t):
        """To the mouse while it moves, and to the front once it has been still for a while."""
        at = self.avatar.cursor_seen(t)
        if at is None:
            return (0.0, 0.0)
        w, h = self.avatar.width(), self.avatar.height()
        x, y = (at.x() - w / 2) / (1.1 * h), (0.26 * h - at.y()) / (0.9 * h)
        return max(-1.0, min(1.0, x)), max(-1.0, min(1.0, y))

    def _pushed(self, dt, h):
        """How fast her window is carried, for legs, hair and hems (metres a second)."""
        p = self.avatar.pos()
        if self.spot is not None and dt > 0:
            metre = max(1, self.avatar.height()) / 1.5
            for i, v in enumerate((p.x() - self.spot.x(), self.spot.y() - p.y())):
                self.push[i] += (v / metre / dt - self.push[i]) * min(1.0, dt * 12)
        self.spot = p
        self.now.push = tuple(self.push)

    def _lips(self):
        wav = self.avatar.wav
        self.now.talks = bool(wav.Update())
        if not self.now.talks:
            return {}
        loud = min(1.0, wav.GetRms() * self.avatar.lip_sync * 1.5)
        data, end = wav.pcmData, wav.lastOffset
        if data is None or loud < 0.06:
            return {}
        cut = np.asarray(data[0, max(0, end - 1024):end], np.float32)
        if len(cut) < 256:
            return {"v_aa": loud}
        much = np.abs(np.fft.rfft(cut * np.hanning(len(cut))))
        bright = float((much * np.fft.rfftfreq(len(cut), 1 / max(1, wav.sampleRate))).sum() / max(1e-6, much.sum()))
        return {next(name for top, name in SHAPES if bright < top): loud}

    # ----- for the window -----
    def tick(self, now, dt):
        self.stroll.tick(now, dt)
        self._visit()

    def region_at(self, x, y):
        a = self.avatar
        if self.duet is not None and self.duet.seen and abs(x - self.duet.body.spots(a.width(), a.height())["hips"][0]) < abs(x - self.body.spots(a.width(), a.height())["hips"][0]):
            return "friend"
        return self.body.region(x, y, a.width(), a.height()) if self.body else "body"

    def play(self, name):
        if self.company and name in acts.MOVED or name in acts.DUETS and time.time() - self.called < 40:
            return  # not while somebody is here; and whom you have called is on her way already, whatever she writes about it
        if self.stroll.to is not None and name not in acts.STROLLS:
            self.stroll.stop()  # she stands still for it
        self.anim.play(name, time.time())

    def idle(self, name):
        """What she does for no reason: up on a window nothing she would have to come down for."""
        return random.choice(acts.UP_THERE) if self.stroll.seat and name in acts.GROUND else name

    def close(self):
        """With the window's GL context current."""
        self.wanted, self.got = "", None
        if self.duet:
            self.duet.close()
            self.duet = None
        if self.painter:
            self.painter.close()
        self.painter = self.body = None
