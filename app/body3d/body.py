"""Her body from one picture to the next: which recorded motion, what small moves lie on top of it, where she faces, what her face does.

The caller says what is going on (Now); this says how her bones are turned and hands the rest to rig.py and draw.py."""
import math
import random

import numpy as np

from . import acts
from .rig import EYE, Rig, between, local, matrices, turn

TALL = 1.60       # metres from the lower to the upper edge of her window: room for her arms over her head
FEET = 0.13       # and under her soles: a foot or a hand put forward is seen lower than the others
EYES, FAR = 1.02, 5.0   # the onlooker: as high as her face, so many metres off
BLEND = 0.45      # seconds from one motion to the next
DEG = math.pi / 180


def soft(a, b, x):
    x = max(0.0, min(1.0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


class Now:
    """What is going on: small = {semantic key: how much} (motions.py), act = (name, when it began) or None, look = which face,
    gaze = where she looks (x to the right, y up, -1..1), lips = {viseme: how much}, talks, late, pace (m/s), way (0 to the front, + to the right),
    then = what comes next (she gets ready for it), cut = something was broken off,
    inward (+1: the middle of the screen is to her window's right), held (carried by the mouse), push = how fast she is carried (m/s to the right, up)."""
    small, act, look, gaze, lips, talks, late, pace, way, held, push, inward, then, cut = {}, None, "平静", (0.0, 0.0), {}, False, False, 0.0, 0.0, False, (0.0, 0.0), 1, "", False


class Body:
    def __init__(self, moves, faces):
        self.moves, self.faces = moves, faces
        self.rig = self.dress = None
        self.facing, self.leans, self.held, self.high = 0.0, 0.0, 0.0, 1.0
        self.turns = None     # how the 17 bones are turned now, each in its parent
        self.kind, self.clip, self.at, self.k = "", None, 0.0, 1.0
        self.gaze = [0.0, 0.0]
        self.face, self.shown, self.blink, self.next_blink = {}, {}, 9.0, 2.0
        self.t, self.whirl, self.off, self.aside, self.eyes_to_you, self.left = 0.0, 0.0, {}, 0.0, 0.0, 0.0
        self.last = None

    def wear(self, dress):
        self.dress, self.rig = dress, Rig(dress)
        self.hips = dress.at[dress.human["hips"]][1]
        self.number = [dress.human[b] for b in self.moves.bones]
        self.name = {b: i for i, b in enumerate(self.moves.bones)}
        for p in dress.parts:
            if p.name == "face" and self.faces and self.faces[0] == len(p.pos):
                p.looks = {**p.looks, **self.faces[1]}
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
        if now.act or now.then:  # small moves are laid on top of plain standing, and from it she goes on to the next
            return "stand", [acts.STAND]
        if now.talks:
            return "talk", acts.TALK
        return "stand", acts.IDLE

    def _start(self, kind, clips):
        had, slow = self.clip, max(acts.SLOW.get(k.split("@")[0], 0) for k in (self.kind, kind))
        self.long, self.kind = 0.25 if kind == "held" else slow or BLEND, kind
        self.clip = random.choice([c for c in clips if c != had] or clips)
        self.at, self.k, self.was, self.was_high = 0.0, 0.0, self.turns, self.high
        if self.was is not None:  # what she stands or sits on before and after, so that nothing sinks or floats in between
            q, high = self.moves.pose(self.clip, 0.0)
            self.low = self._low(self.turns, self.high), self._low(local(q, self.moves.up), high)

    def pace(self, clip):
        """How fast (m/s) she gets on with a motion, so that her soles do not slide."""
        return self.moves.clips[clip]["goes"] * self.hips

    def _motion(self, now, dt):
        kind, clips = self._which(now)
        if kind != self.kind or ((now.act or now.then) and kind == "stand" and self.clip not in clips):
            self._start(kind, clips)
        go = max(0.6, min(1.9, now.pace / max(0.2, self.pace(self.clip)))) if kind in ("walk", "run") else 0.35 if kind == "held" else 1.0
        self.at += dt * go
        if self.at >= self.moves.secs(self.clip) and (kind in ("stand", "talk") or len(clips) > 1 and kind in ("walk", "run") and self.at > 5):
            self._start(kind, clips)
        q, high = self.moves.pose(self.clip, self.at, loop=not kind.count("@") or self.clip in acts.ROUND)
        q = local(q, self.moves.up)
        self.k = min(1.0, self.k + dt / self.long)
        k = soft(0, 1, self.k)
        if self.was is not None and k < 1:
            q, high = between(self.was, q, k), self.was_high + (high - self.was_high) * k
        self.turns, self.high = q, high

    was = None
    was_high, long, low, then = 1.0, BLEND, (0.0, 0.0), ""
    small_was, small_off, cut_at = {}, {}, -9.0

    def _low(self, turns, high):
        """The height of the lowest of what may touch the ground, beside what it is when she stands."""
        self.rig.pose(dict(zip(self.number, matrices(turns))), EYE, np.array([0.0, high * self.hips, 0.0]))
        return self._lowest()

    def _lowest(self):
        n, P, at = self.dress.human, self.rig.P, self.dress.at
        feet = [P[n[s + b]][1] - at[n[s + b]][1] for s in ("left", "right") for b in ("Foot", "Toes") if s + b in n]
        return float(min(feet + [P[n["leftLowerLeg"]][1] - 0.05, P[n["rightLowerLeg"]][1] - 0.05, P[n["hips"]][1] - 0.10]))

    def ready_for(self, name):
        """Whether she stands upright and still enough, turned the right way, to begin it."""
        return self.kind == "stand" and self.clip == acts.STAND and self.k >= 1 and abs(self.left) < 0.3 and self.then == name

    # ----- where the front is -----
    def ahead(self, clip):
        """How far her hips and chest stand off from the front in each picture of a motion (radians, to be taken off again), without the
        quick to and fro that belongs to it. A motion in which she turns right round keeps its turn: only where it starts from is taken off."""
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
        name, aside = now.act[0] if now.act else now.then, 0.0
        if name and now.pace <= 0.05 and not now.held:
            aside = acts.ANGLES.get(name, 0) * DEG * (now.inward if name in acts.INWARD else 1)
        if now.act or now.pace > 0.05 or now.held:
            self.aside, self.then = aside, ""
        elif self.kind != "stand" or self.k >= 0.8:  # what was before is over first: she is up again; then back to the front, and only then aside for the next
            far = max(abs(aside), abs(self.aside)) > 1
            if not now.then:
                self.aside, self.then = 0.0, ""
            elif now.then != self.then and far and self.aside and abs(self.left) < 0.3:
                self.aside = 0.0
            elif now.then != self.then and (not far or abs(self.left) < 0.3):
                self.aside, self.then = aside, now.then
        by = now.way + self.aside - self.ahead(self.clip) - self.facing
        by = math.atan2(math.sin(by), math.cos(by))
        self.left = by
        for _ in range(4):
            self.whirl += (34 * by - 11.7 * self.whirl) * dt / 4
            self.whirl = max(-3.6, min(3.6, self.whirl))
            self.facing += self.whirl * dt / 4
            by -= self.whirl * dt / 4

    # ----- all of it -----
    def _soft(self, now):
        """An action that is broken off lets go of her slowly."""
        if now.cut:
            now.cut, self.cut_at = False, self.t
            self.small_off = {k: self.small_was.get(k, 0.0) - now.small.get(k, 0.0) for k in set(self.small_was) | set(now.small) if k != "whirl"}
            self.facing += self.small_was.get("whirl", 0.0) - now.small.get("whirl", 0.0)
        left = 1 - soft(0, 0.5, self.t - self.cut_at)
        if left > 0:
            now.small = {k: now.small.get(k, 0.0) + self.small_off.get(k, 0.0) * left for k in set(now.small) | set(self.small_off)}
        self.small_was = now.small

    def tick(self, now, dt):
        self.t += dt
        self._soft(now)
        self._motion(now, dt)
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
        if self.k < 1 and self.was is not None and self.held < 0.02:
            k = soft(0, 1, self.k)
            rig.P[:, 1] += self.low[0] * (1 - k) + self.low[1] * k - (self._lowest() - now.small.get("_dy", 0.0) + self.sinks)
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
        body = 1.0 if self.kind in ("stand", "talk") else 0.35  # a recorded motion has its own way of moving
        yaw = get("ax") * 1.3 * DEG + self.gaze[0] * (0.5 - 0.3 * (self.kind not in ("stand", "talk"))) - self.eyes_to_you
        pitch = get("ay") * 1.2 * DEG + self.gaze[1] * 0.3 + (0.13 if self.kind in ("stand", "talk", "held") else 0.06)  # to the one before the screen, not to the ground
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
            if thigh or knee or out:
                M[n[side + "UpperLeg"]] = turn(thigh, 0, -k * out) @ M[n[side + "UpperLeg"]]
                M[n[side + "LowerLeg"]] = turn(-knee) @ M[n[side + "LowerLeg"]]
                M[n[side + "Foot"]] = turn(get("foot" + one) - 0.5 * h) @ M[n[side + "Foot"]]
            elif get("foot" + one):
                M[n[side + "Foot"]] = turn(get("foot" + one)) @ M[n[side + "Foot"]]
            arm, wide, bend = get("arm" + one), get("wide" + one) + 0.55 * h, get("bend" + one) + 0.5 * h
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
        half = TALL * w / h / 2
        near, far = 1.0, 12.0
        l, r, b, t = -half / FAR * near, half / FAR * near, (-FEET - EYES) / FAR * near, (TALL - FEET - EYES) / FAR * near
        lens = np.array([[2 * near / (r - l), 0, (r + l) / (r - l), 0], [0, 2 * near / (t - b), (t + b) / (t - b), 0],
                         [0, 0, -(far + near) / (far - near), -2 * far * near / (far - near)], [0, 0, -1, 0]])
        place = np.eye(4)
        place[:3, 3] = 0, -EYES, -FAR
        g = self.grow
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
        s, m = self.spots(w, h), h / TALL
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
