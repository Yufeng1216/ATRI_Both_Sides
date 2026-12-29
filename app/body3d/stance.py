"""How she stands: with her legs together, like a young lady. Several of the recorded motions, plain standing among them, are done with the
feet far apart and the knees bent outward. Here thigh and shin are leant inward until the leg is one straight line seen from the front, all
through the motion alike. They are not twisted: skirt and shirt hang on the thighs. The soles stay as flat as they were."""
import math

import numpy as np

from .rig import matrices, times

APART = 0.09                # metres from ankle to ankle where a motion has them further apart
LEAST = 0.05                # and never closer than this in any of its pictures
KNEES = 0.036               # metres from the middle to either knee when she sits on an edge
TOES = math.radians(10)     # no foot looks further outward than this
BACK = np.array([-1, -1, -1, 1])
OUT = np.array([-1.0, 1.0])  # which way is outward (x) for the left and the right leg


def _round(axis, angles):
    """A turn round x, y or z for either leg."""
    q = np.zeros((2, 4))
    q[:, axis], q[:, 3] = np.sin(angles / 2), np.cos(angles / 2)
    return q


class Stance:
    def __init__(self, dress, name):
        """name: {bone: its row among the turns}"""
        at = {b: dress.at[i] for b, i in dress.human.items()}
        self.tall, self.top, self.known = at["hips"][1], [name["hips"]], {}   # known: {clip: what is done to it}
        line = ["hips"] + [[side + b for side in ("left", "right")] for b in ("UpperLeg", "LowerLeg", "Foot")]
        self.rows = [[name[b] for b in both] for both in line[1:]]
        self.hip = np.array([at[b] - at["hips"] for b in line[1]])
        self.upper, self.lower = (np.array([at[b] - at[a] for a, b in zip(line[i], line[i + 1])])[:, :, None] for i in (1, 2))

    def _parts(self, thigh, shin):
        """From hip joint to knee and from knee to ankle, for either leg, beside her hips."""
        return (matrices(thigh) @ self.upper)[:, :, 0], (matrices(shin) @ self.lower)[:, :, 0]

    def _plan(self, poses):
        parts, ahead = [], []
        for q in poses:
            thigh, knee, foot = (q[r] for r in self.rows)
            shin = times(thigh, knee)
            parts.append(self._parts(thigh, shin))
            ahead.append(-matrices(times(shin, foot))[:, :, 2])
        parts, ahead = np.array(parts), np.array(ahead)      # picture, thigh or shin, leg, xyz; picture, leg, xyz
        ankles = parts.sum(1)[:, :, 0]
        gap = ankles[:, 1] - ankles[:, 0] + self.hip[1][0] - self.hip[0][0]
        much = max(0.0, min(float(np.median(gap)) - APART, float(gap.min()) - LEAST))
        x, down = np.median(parts[..., 0], 0), np.median(-parts[..., 1], 0)      # thigh or shin, leg
        out = np.maximum(0.0, x.sum(0) * OUT) + 1e-3         # the leg that stands off more comes in more
        goal = x.sum(0) - OUT * much * out / out.sum()
        bow = np.maximum(0.0, (x[0] - x.sum(0) * down[0] / down.sum(0)) * OUT)   # how far the knee is outside the line: that much it comes in
        knee = x[0] + (goal - x.sum(0)) * down[0] / down.sum(0) - OUT * bow
        lean = [np.arctan2(to, d) - np.arctan2(was, d) for to, was, d in ((knee, x[0], down[0]), (goal - knee, x[1], down[1]))]
        toes = np.median(np.arctan2(ahead[:, :, 0] * OUT, -ahead[:, :, 2]), 0)
        toes = np.clip(toes - TOES, 0.0, 0.6) * OUT
        if max(np.abs(a).max() for a in (*lean, toes)) < 0.01:
            return None
        return _round(2, lean[0]), _round(2, lean[1]), _round(1, toes)

    def seated(self, q):
        """q: she sits with her legs hanging. → the same with her knees and her feet side by side"""
        a, b, c = self.rows
        thigh, shin = q[a], times(q[a], q[b])
        upper, lower = self._parts(thigh, shin)
        goal = OUT * KNEES - self.hip[:, 0]                  # where the knees belong, beside the hip joints
        ahead, long = np.arctan2(upper[:, 0], -upper[:, 2]), np.hypot(upper[:, 0], upper[:, 2])
        by = _round(1, ahead - np.arcsin(np.clip(goal / long, -0.9, 0.9)))
        lower = (matrices(by) @ lower[:, :, None])[:, :, 0]
        lean = _round(2, np.arctan2(-lower[:, 0], -lower[:, 1]))   # and the shins straight down
        thigh_, shin_ = times(by, thigh), times(lean, times(by, shin))
        new = q.copy()
        new[a], new[b] = thigh_, times(thigh_ * BACK, shin_)
        return new

    def together(self, clip, poses, q, high):
        """q, high: a picture of the clip (turns in the parent, height of her hips); poses(): some pictures of all of it. → the same, legs together"""
        if clip not in self.known:
            self.known[clip] = self._plan(poses())
        if self.known[clip] is None:
            return q, high
        lean_thigh, lean_shin, toes = self.known[clip]
        a, b, c = self.rows
        thigh, shin = q[a], times(q[a], q[b])
        thigh_, shin_ = times(lean_thigh, thigh), times(lean_shin, shin)
        new = q.copy()
        new[a], new[b], new[c] = thigh_, times(thigh_ * BACK, shin_), times(shin_ * BACK, times(toes, times(shin, q[c])))
        up = matrices(q[self.top])[0][1]                     # beside her hips
        low = [((self.hip + sum(self._parts(*leg))) @ up).min() for leg in ((thigh, shin), (thigh_, shin_))]
        return new, high + float(low[0] - low[1]) / self.tall
