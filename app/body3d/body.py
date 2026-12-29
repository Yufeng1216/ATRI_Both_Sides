"""Her body from one picture to the next: which recorded motion, what small moves lie on top of it, where she faces, what her face does.

The caller says what is going on (Now); this says how her bones are turned and hands the rest to rig.py and draw.py."""
import math
import random

import numpy as np

from motions import Glide, arrives
from . import acts
from .arms import Arms
from .reach import reach
from .rig import EYE, Rig, between, local, matrices, turn
from .stance import Stance

TALL = 1.60       # metres from the lower to the upper edge of her window: room for her arms over her head
SEAT = 0.35       # what she sits on is so high over her soles, her legs hanging
FEET = 0.13       # and under her soles: a foot or a hand put forward is seen lower than the others
EYES, FAR = 1.02, 5.0   # the onlooker: as high as her face, so many metres off
ASIDE = 38        # degrees she is turned from the front when she sits on the edge of a window
BLEND, FAR_BLEND = 0.45, 0.75   # seconds from one motion to the next: where little has to move, and where an arm has half a turn to go
RUN_OUT = 0.2     # seconds in which the movement she is torn out of comes to rest
DEG = math.pi / 180


def soft(a, b, x):
    x = max(0.0, min(1.0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


class Now:
    """What is going on: small = {semantic key: how much} (motions.py), act = (name, when it began) or None, look = which face,
    gaze = where she looks (x to the right, y up, -1..1), lips = {viseme: how much}, talks, late, pace (m/s), way (0 to the front, + to the right),
    inward (+1: the middle of the screen is to her window's right), held (carried by the mouse), push = how fast she is carried (m/s to the right, up),
    seat: she sits on the edge of a window, side: what she is busy with is to her window's right (1) or left (-1), still: she just stands (duet.py)."""
    small, act, look, gaze, lips, talks, late, pace, way, held, push, inward, seat, side, still = {}, None, "平静", (0.0, 0.0), {}, False, False, 0.0, 0.0, False, (0.0, 0.0), 1, False, 0, False


class Body:
    def __init__(self, moves, faces):
        self.moves, self.faces = moves, faces
        self.rig = self.dress = None
        self.facing, self.leans, self.held, self.high = 0.0, 0.0, 0.0, 1.0
        self.turns = None     # how the 17 bones are turned now, each in its parent
        self.kind, self.clip, self.at, self.k = "", None, 0.0, 1.0
        self.gaze = [0.0, 0.0]
        self.face, self.shown, self.blink, self.next_blink = {}, {}, 9.0, 2.0
        self.t, self.whirl, self.off, self.aside, self.eyes_to_you = 0.0, 0.0, {}, 0.0, 0.0
        self.last = None
        # for two in one picture (duet.py): where she stands (metres to the right, towards you), how large she is, how high the picture is,
        # what her hands reach for: {side: (spot, how much, where the fingers point, where the palm looks, how flat the hand is)}
        self.spot, self.size, self.tall, self.hands = (0.0, 0.0), 1.0, TALL, {}

    def wear(self, dress):
        self.dress, self.rig = dress, Rig(dress)
        self.hips = dress.at[dress.human["hips"]][1]
        self.number = [dress.human[b] for b in self.moves.bones]
        self.name = {b: i for i, b in enumerate(self.moves.bones)}
        for p in dress.parts:
            if p.name == "face" and self.faces and self.faces[0] == len(p.pos):
                p.looks = {**p.looks, **self.faces[1]}
        self.lower = [i for b, i in self.name.items() if b == "hips" or b.endswith(("Leg", "Foot", "Toes"))]
        self.arms, self.stance = Arms(dress, self.name), Stance(dress, self.name)
        self.look = {p.name: p for p in dress.parts if p.looks}
        self.shown, self.last = {}, None

    # ----- which motion -----
    def _which(self, now):
        if now.held:
            return "held", [acts.STAND]
        if now.pace > 0.05:
            return ("run", acts.RUN) if now.pace > 1.3 else ("walk", acts.WALK_LATE if now.late else acts.WALK)
        if now.act and acts.CLIPS.get(now.act[0]):
            return f"{now.act[0]}@{now.act[1]:.2f}", acts.CLIPS[now.act[0]]
        if now.seat:
            return "seat", acts.SEAT
        if now.act or now.still:  # small moves are laid on top of plain standing
            return "stand", [acts.STAND]
        if now.talks:
            return "talk", acts.TALK
        return "stand", acts.IDLE

    def _start(self, kind, clips):
        had, slow = self.clip, max(acts.SLOW.get(k.split("@")[0], 0) for k in (self.kind, kind))
        if slow == 0 and self.k < 1 and self.rises:
            slow = self.long * (1 - self.k)  # still on her way up
        self.kind, self.rises = kind, slow > 0
        self.clip = random.choice([c for c in clips if c != had] or clips)
        self.at, self.k, self.was, self.was_high, self.speed = 0.0, 0.0, self.turns, self.high, self.going
        self.was_ahead, self.was_aside, self.long = self.now_ahead, self.now_aside, 0.25 if kind == "held" else max(slow, BLEND)
        if self.was is not None:
            q, high = self._pose(kind, 0.0)
            if kind != "held":
                far = 2 * math.acos(min(1.0, float(np.abs((self.was * q).sum(1)).min())))
                self.long = max(self.long, BLEND + (FAR_BLEND - BLEND) * soft(0.6, 2.6, far))
            self.round = self.arms.way_round(self.was, q) if kind != "held" else {}
            # what she stands or sits on before and after, so that nothing sinks or floats in between
            self.low = self._low(self.was, self.was_high) if self.level is None else self.level

    def pace(self, clip):
        """How fast (m/s) she gets on with a motion, so that her soles do not slide."""
        return self.moves.clips[clip]["goes"] * self.hips

    def _pose(self, kind, t, loop=True):
        """The picture t seconds into her motion: how each bone is turned in its parent, how high her hips are."""
        q, high = self.moves.pose(self.clip, t, loop)
        q = local(q, self.moves.up)
        if kind == "seat":
            return self.stance.seated(q), high
        if self.sits:  # up there her legs go on hanging, whatever her arms do
            sat, high = self.moves.pose(acts.SEAT[0], t)
            q = q.copy()
            q[self.lower] = self.stance.seated(local(sat, self.moves.up))[self.lower]
            return q, high
        if kind in ("walk", "run", "held") or kind.split("@")[0] in acts.SLOW:
            return q, high
        secs = self.moves.secs(self.clip)
        return self.stance.together(self.clip, lambda: [local(self.moves.pose(self.clip, secs * i / 11, loop=False)[0], self.moves.up) for i in range(12)], q, high)

    def _motion(self, now, dt):
        kind, clips = self._which(now)
        had, sat, self.sits = (self.turns, self.high), self.sits, bool(now.seat and not now.held)
        if kind != self.kind or sat != self.sits or ((now.act or now.still) and kind == "stand" and self.clip not in clips):
            self._start(kind, clips)
        go = max(0.6, min(1.9, now.pace / max(0.2, self.pace(self.clip)))) if kind in ("walk", "run") else 0.35 if kind == "held" else 1.0
        self.at += dt * go
        if self.at >= self.moves.secs(self.clip) and (kind in ("stand", "talk", "seat") or len(clips) > 1 and kind in ("walk", "run") and self.at > 5):
            self._start(kind, clips)
        q, high = self._pose(kind, self.at, loop=not kind.count("@") or self.clip in acts.ROUND)
        self.k = min(1.0, self.k + dt / self.long)
        k = soft(0, 1, self.k)
        self.level = None
        if self.was is not None and k < 1:
            level = self.low * (1 - k) + self._low(q, high) * k
            t = min(RUN_OUT, self.k * self.long)
            on = t - t * t / (2 * RUN_OUT)  # the pose she comes from moves on for a moment, so that nothing stops dead
            was = self.was + self.speed[0] * on
            q = between(was / np.linalg.norm(was, axis=1, keepdims=True), q, k)
            high = self.was_high + self.speed[1] * on + (high - self.was_high - self.speed[1] * on) * k
            if self.held < 0.02:
                self.level = level
                high += (level - self._low(q, high)) / self.hips
        self.turns, self.high = q, high
        if had[0] is not None and dt > 0:
            self.going = (np.where((had[0] * q).sum(1, keepdims=True) < 0, -q, q) - had[0]) / dt, (high - had[1]) / dt

    was, level, act_was, glide, sits = None, None, None, None, False
    was_high, long, low, rises = 1.0, BLEND, 0.0, False
    was_ahead = was_aside = now_ahead = now_aside = 0.0
    going = speed = 0.0, 0.0
    small_was, small_before = {}, ({}, 0.0)
    round, wide = {}, {"left": 0.0, "right": 0.0}  # how far each arm has to be held out on the way over, and is

    def _low(self, turns, high):
        """The height of the lowest of what may touch the ground, beside what it is when she stands."""
        self.rig.pose(dict(zip(self.number, matrices(turns))), EYE, np.array([0.0, high * self.hips, 0.0]))
        return self._lowest()

    def _lowest(self):
        n, P, at = self.dress.human, self.rig.P, self.dress.at
        feet = [P[n[s + b]][1] - at[n[s + b]][1] for s in ("left", "right") for b in ("Foot", "Toes") if s + b in n]
        return float(min(feet + [P[n["leftLowerLeg"]][1] - 0.05, P[n["rightLowerLeg"]][1] - 0.05, P[n["hips"]][1] - 0.10]))

    @property
    def up(self):
        """Whether she is on her feet: neither on the ground nor on her way up."""
        return self.kind.split("@")[0] not in acts.SLOW and (self.k >= 1 or not self.rises)

    # ----- where the front is -----
    def ahead(self, clip):
        """How far her hips and chest stand off from the front in each picture of a motion (radians, to be taken off again), without the
        quick to and fro that belongs to it. A motion in which she turns right round keeps its turn: only where it starts from is taken off."""
        if self.sits:
            clip = acts.SEAT[0]
        if clip not in self.off:
            n, two = self.moves.clips[clip]["k"], [self.name["hips"], self.name["chest"]]
            all_ = []
            for i in range(n):
                q = self.moves.pose(clip, i / self.moves.clips[clip]["f"], loop=False)[0][two]
                x, y, z, w = q.T
                fx, fz = -2 * (x * z + w * y), -(1 - 2 * (x * x + y * y))  # where (0, 0, -1) points
                all_.append(math.atan2(-fx.sum(), -fz.sum()))
            way = np.unwrap(all_)
            if way.max() - way.min() > 2.6:
                way = np.full(n, way[0]) + np.linspace(0, way[-1] - way[0] - 2 * math.pi * round((way[-1] - way[0]) / (2 * math.pi)), n)
            else:
                r = int(self.moves.clips[clip]["f"] * 0.8)
                bell = np.exp(-0.5 * (np.arange(-r, r + 1) / (r / 2.2)) ** 2)
                way = np.convolve(np.pad(way, r, mode="edge"), bell / bell.sum(), mode="valid")
            self.off[clip] = way
        way = self.off[clip]
        return float(way[min(len(way) - 1, int((self.at * self.moves.clips[clip]["f"]) % len(way) if self.kind in ("walk", "run", "held") else self.at * self.moves.clips[clip]["f"]))])

    def _turn(self, now, dt):
        """She turns to the front (or to where she goes) like someone turning: gets going, slows down, and never at a jump."""
        name, aside = now.act[0] if now.act else "", 0.0
        if self.sits:  # not straight to the front: like a young lady
            aside = ASIDE * DEG * now.inward
        if name and now.pace <= 0.05 and not now.held:
            if now.side:
                aside = 75 * DEG * now.side
            elif name in acts.ANGLES:
                aside = acts.ANGLES[name] * DEG * (now.inward if name in acts.INWARD else 1)
        if now.act or now.pace > 0.05 or now.held or self.sits:
            self.aside = aside
        elif self.kind != "stand" or self.k >= 0.8:  # nothing comes after: she is up again first, then back to the front
            self.aside = 0.0
        k, ahead = soft(0, 1, self.k), self.ahead(self.clip)  # she turns as she goes over into the next motion, not before it
        self.now_ahead = self.was_ahead + math.remainder(ahead - self.was_ahead, 2 * math.pi) * k
        self.now_aside = self.was_aside + (self.aside - self.was_aside) * k if now.act else self.aside
        by = math.remainder(now.way + self.now_aside - self.now_ahead - self.facing, 2 * math.pi)
        for _ in range(4):
            self.whirl += (34 * by - 11.7 * self.whirl) * dt / 4
            self.whirl = max(-3.6, min(3.6, self.whirl))
            self.facing += self.whirl * dt / 4
            by -= self.whirl * dt / 4

    # ----- all of it -----
    def _soft(self, now, dt):
        """The small moves of one action go over into those of the next (or let go of her, if there is none)."""
        if now.act != self.act_was:
            before, ago = self.small_before
            _, long, fn = acts.ACTIONS[now.act[0]] if now.act else ("", 0.0, lambda t, d: {})
            self.glide = Glide(self.small_was, before, ago, now.small, arrives(lambda t: fn(t, long), long), self.t)
            round_, on, *_ = self.glide.keys.pop("whirl", (0.0, 0.0))
            self.facing, self.whirl = self.facing + round_, self.whirl + on
        self.act_was = now.act
        if self.glide:
            now.small = self.glide.blend(now.small, self.t)
            self.glide = None if self.glide.over(self.t) else self.glide
        self.small_before, self.small_was = (self.small_was, dt), now.small

    def tick(self, now, dt):
        self.t += dt
        self._soft(now, dt)
        self._motion(now, dt)
        out = math.sin(math.pi * self.k) if self.k < 1 else 0.0
        self.wide = {o: v + (self.round.get(o, 0.0) * out - v) * (1 - math.exp(-dt * 20)) for o, v in self.wide.items()}
        ease = 1 - math.exp(-dt * 7)
        self._turn(now, dt)
        self.held += ((1.0 if now.held else 0.0) - self.held) * (1 - math.exp(-dt * 9))
        self.leans += (max(-0.5, min(0.5, now.push[0] * 0.16)) * self.held - self.leans) * (1 - math.exp(-dt * 5))
        for i in (0, 1):
            self.gaze[i] += (now.gaze[i] * (1 - self.held * 0.5) - self.gaze[i]) * ease
        self.eyes_to_you += (max(-0.7, min(0.7, self.aside * 0.75)) - self.eyes_to_you) * (1 - math.exp(-dt * 5))  # her body stands aside, her face stays with you
        M = {n: m for n, m in zip(self.number, matrices(self.turns))}
        self._small(M, now)
        spin = turn(z=-self.leans) @ turn(y=math.pi + self.facing + now.small.get("whirl", 0.0))
        grow = 1 + now.small.get("_scale", 0.0)
        self.grow = grow
        where = np.array([0.0, self.high * self.hips + now.small.get("_dy", 0.0) * (1 if now.act and now.act[0] in acts.HOPS else 1.2) - self.sinks + 0.07 * self.held, 0.0])
        neck = np.array([0.0, self.hips * 1.62, 0.0])
        if abs(self.leans) > 1e-3:  # she hangs from where you hold her
            where = neck + turn(z=-self.leans) @ (where - neck)
        rig = self.rig
        rig.pose(M, spin, where)
        if self.hands:
            for side, how in self.hands.items():
                M.update(reach(rig, side, *how))
            rig.pose(M, spin, where)
        if self.last is None:
            rig.settle()
        turned = spin @ self.last.T if self.last is not None else EYE
        self.last = spin
        part = turn(y=0.9 * math.atan2(turned[0, 2], turned[2, 2]))  # most of a turn her hair simply goes along with
        rig.tick(min(dt, 0.04), np.array([max(-4, min(4, now.push[0])) * dt * 0.35, max(-4, min(4, now.push[1])) * dt * 0.35, 0.0]), part)
        self._face(now, dt)

    def _small(self, M, now):
        """What motions.py says in its few words, on top of the motion."""
        s, n, h = now.small, self.dress.human, self.held
        get = lambda k: s.get(k, 0.0)  # noqa: E731
        calm = self.kind in ("stand", "talk", "seat")
        body = 1.0 if calm else 0.35  # a recorded motion has its own way of moving
        yaw = get("ax") * 1.3 * DEG + self.gaze[0] * (0.5 - 0.3 * (not calm)) - self.eyes_to_you
        pitch = get("ay") * 1.2 * DEG + self.gaze[1] * 0.3 + (0.13 if calm or self.kind == "held" else 0.06)  # to the one before the screen, not to the ground
        roll = -get("az") * 1.2 * DEG
        M[n["neck"]] = M[n["neck"]] @ turn(pitch * 0.35, yaw * 0.35, roll * 0.4)
        M[n["head"]] = M[n["head"]] @ turn(pitch * 0.65, yaw * 0.65, roll * 0.6)
        breath = 0.012 * math.sin(self.t * 1.7)
        M[n["chest"]] = M[n["chest"]] @ turn(breath + get("by") * 1.6 * DEG * body, get("bx") * 1.6 * DEG, -get("bz") * 1.2 * DEG * body)
        M[n["spine"]] = M[n["spine"]] @ turn(get("by") * 1.2 * DEG * body, 0, -get("bz") * 0.8 * DEG * body)
        self.sinks = 0.0
        for side, k, one in (("left", 1, "L"), ("right", -1, "R")):  # k: which way is outward for a turn round z
            swing = h * math.sin(self.t * 5.2 + (0 if k > 0 else math.pi)) * 0.2
            thigh, knee, out = get("thigh" + one) + swing + 0.22 * h, get("knee" + one) + h * (0.55 - swing), get("out" + one)
            if self.sits:  # they swing a little, now more, now less
                knee += 0.22 * math.sin(self.t * 2.4 + (0 if k > 0 else 2.6)) * (0.55 + 0.45 * math.sin(self.t * 0.31))
            if thigh or knee or out:
                M[n[side + "UpperLeg"]] = turn(thigh, 0, -k * out) @ M[n[side + "UpperLeg"]]
                M[n[side + "LowerLeg"]] = turn(-knee) @ M[n[side + "LowerLeg"]]
                M[n[side + "Foot"]] = turn(get("foot" + one) - 0.5 * h) @ M[n[side + "Foot"]]
            elif get("foot" + one):
                M[n[side + "Foot"]] = turn(get("foot" + one)) @ M[n[side + "Foot"]]
            arm, wide, bend = get("arm" + one), get("wide" + one) + 0.55 * h + (self.wide[side] if self.wide[side] > 1e-3 else 0.0), get("bend" + one) + 0.5 * h
            if arm or wide or bend:
                M[n[side + "UpperArm"]] = turn(arm, 0, -k * wide) @ M[n[side + "UpperArm"]]
                M[n[side + "LowerArm"]] = M[n[side + "LowerArm"]] @ turn(0, -k * bend, 0)
        self.sinks = get("sink")

    # ----- her face: looks come and go softly, the lids close by themselves, the lips go with the words -----
    def _face(self, now, dt):
        s = now.small
        want = {k: v for k, v in (acts.FACES.get(now.look) or {}).items()}
        act = now.act and acts.LOOKS.get(now.act[0])
        if act:
            want = dict(act)
        self.next_blink -= dt
        self.blink += dt
        if self.next_blink <= 0:
            self.next_blink, self.blink = random.uniform(1.8, 5.5) if random.random() > 0.15 else 0.25, 0.0
        lids = math.sin(math.pi * min(1.0, self.blink / 0.16)) if self.blink < 0.16 else 0.0
        shut = max(lids, max(0.0, min(1.0, -s.get("open", 0.0) if s.get("open", 0.0) < -0.75 else 0.0)))
        if s.get("mopen", 0.0) > 0.35 and not now.talks and not act:
            want["v_oh"] = min(1.0, s["mopen"])
        want.update({k: v for k, v in now.lips.items() if v > 0.02})
        gx, gy = self.gaze[0] + s.get("ex", 0.0) * 0.8, self.gaze[1] + s.get("ey", 0.0) * 0.8
        want.update({"eye_look_L": max(0, gx) * 0.8, "eye_look_R": max(0, -gx) * 0.8, "eye_look_up": max(0, gy) * 0.8, "eye_look_down": max(0, -gy) * 0.8})
        for k in set(self.face) | set(want):
            fast = 26 if k.startswith("v_") else 9
            x = self.face.get(k, 0.0)
            x += (want.get(k, 0.0) - x) * (1 - math.exp(-dt * fast))
            if x < 0.004 and k not in want:
                self.face.pop(k, None)
            else:
                self.face[k] = x
        mouth = max([v for k, v in self.face.items() if k.startswith("v_")] or [0])
        shows = {k: v * (1 if k.startswith("v_") else (1 - shut) * (1 - 0.45 * min(1.0, mouth))) for k, v in self.face.items()}
        shows["shut"] = max(self.face.get("shut", 0.0), 0 if any(k in acts.CLOSED and v > 0.5 for k, v in self.face.items()) else shut)
        self.want = {"face": shows, "lap": {f"lap{o}": soft(0.3, 1.35, self._bent(n)) for o, n in (("L", "left"), ("R", "right"))}}

    def _bent(self, side):
        W, n = self.rig.W, self.dress.human
        down, thigh = -W[n["spine"]][:, 1], -W[n[side + "UpperLeg"]][:, 1]
        return math.acos(max(-1.0, min(1.0, float(down @ thigh)))) if float(thigh @ -W[n["spine"]][:, 2]) > 0 else 0.0

    def shapes(self):
        """[(name of the part, its points)] of what has changed since the last time."""
        out = []
        for name, p in self.look.items():
            now = {k: round(v, 2) for k, v in self.want.get(name, {}).items() if v > 0.01 and k in p.looks}
            if now == self.shown.get(name):
                continue
            self.shown[name] = now
            pos = p.pos.copy()
            for k, much in now.items():
                which, by = p.looks[k]
                pos[which] += by * much
            out.append((name, pos))
        return out

    # ----- the onlooker -----
    def look_at(self, w, h):
        """From metres to the picture."""
        half = self.tall * w / h / 2
        near, far = 1.0, 12.0
        l, r, b, t = -half / FAR * near, half / FAR * near, (-FEET - EYES) / FAR * near, (self.tall - FEET - EYES) / FAR * near
        lens = np.array([[2 * near / (r - l), 0, (r + l) / (r - l), 0], [0, 2 * near / (t - b), (t + b) / (t - b), 0],
                         [0, 0, -(far + near) / (far - near), -2 * far * near / (far - near)], [0, 0, -1, 0]])
        place = np.eye(4)
        place[:3, 3] = self.spot[0], -EYES, self.spot[1] - FAR
        g = self.grow * self.size
        return lens @ place @ np.diag([g, g, g, 1.0])

    grow = 1.0

    def spots(self, w, h):
        """{bone: (x, y) in her window} of the bones people have."""
        look, out = self.look_at(w, h), {}
        for name, i in self.dress.human.items():
            x, y, _, k = look @ np.append(self.rig.P[i], 1.0)
            out[name] = ((x / k + 1) / 2 * w, (1 - y / k) / 2 * h)
        return out

    def region(self, x, y, w, h):
        """What of her is at this spot of her window (gui.py: body_region has the names)."""
        s, m = self.spots(w, h), h / self.tall
        far = lambda n: math.hypot(s[n][0] - x, s[n][1] - y) / m  # noqa: E731
        head = s["head"]
        if y < head[1] + 0.02 * m and abs(x - head[0]) < 0.2 * m:
            return "head" if y < head[1] - 0.115 * m else "face"
        if min(far("leftHand"), far("rightHand")) < 0.075:
            return "hand"
        if min(far(n) for n in ("leftFoot", "rightFoot", "leftToes", "rightToes") if n in s) < 0.07 or y > max(s["leftFoot"][1], s["rightFoot"][1]) - 0.03 * m:
            return "feet"
        hips = s["hips"]
        if hips[1] - 0.02 * m < y < hips[1] + 0.13 * m and abs(x - hips[0]) < 0.075 * m:
            return "private"
        return "legs" if y > hips[1] + 0.1 * m else "body"
