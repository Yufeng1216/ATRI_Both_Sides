"""How she stands: with her feet together, like a young lady. Several of the recorded motions, plain standing among them, are done with the
feet far apart; here each leg is brought in from the hip, all through the motion alike, and the sole stays as flat as it was."""
import math

import numpy as np

from .rig import matrices, times, turn

APART = 0.10     # metres from ankle to ankle where a motion has them further apart
LEAST = 0.05     # and never closer than this in any of its pictures
BACK = np.array([-1, -1, -1, 1])


class Stance:
    def __init__(self, dress, name):
        """name: {bone: its row among the turns}"""
        at = {b: dress.at[i] for b, i in dress.human.items()}
        self.tall, self.rows, self.long, self.known = at["hips"][1], [[], [], []], [], {}   # known: {clip: how far the left and the right leg are brought in (radians, round z)}
        for side in ("left", "right"):
            line = ["hips"] + [side + b for b in ("UpperLeg", "LowerLeg", "Foot")]
            for rows, b in zip(self.rows, line[1:]):
                rows.append(name[b])
            self.long.append([at[b] - at[a] for a, b in zip(line, line[1:])])
        self.bent = [name["hips"], *self.rows[0], *self.rows[1]]

    def _legs(self, q):
        """How her hips are turned, and from hip joint to ankle for either leg."""
        hips, *thighs, left, right = matrices(q[self.bent])
        return hips, [T @ (upper + K @ lower) for T, K, (_, upper, lower) in zip(thighs, (left, right), self.long)]

    def _angles(self, poses):
        legs = np.array([self._legs(q)[1] for q in poses])      # picture, leg, xyz
        gap = legs[:, 1, 0] - legs[:, 0, 0] + self.long[1][0][0] - self.long[0][0][0]
        much = min(float(np.median(gap)) - APART, float(gap.min()) - LEAST)
        if much <= 0.005:
            return None
        x, down = np.median(legs[:, :, 0], 0), np.median(-legs[:, :, 1], 0)
        out = np.maximum(0.0, x * (-1, 1)) + 1e-3               # the leg that stands off more comes in more
        left, right = (math.asin(min(0.5, much * a / b)) for a, b in zip(out / out.sum(), down))
        by = np.array([[0.0, 0.0, math.sin(a / 2), math.cos(a / 2)] for a in (left, -right)])
        return by, (turn(z=left), turn(z=-right))

    def together(self, clip, poses, q, high):
        """q, high: a picture of the clip (turns in the parent, height of her hips); poses(): some pictures of all of it. → the same, feet together"""
        if clip not in self.known:
            self.known[clip] = self._angles(poses())
        if self.known[clip] is None:
            return q, high
        by, turns = self.known[clip]
        thigh, knee, foot = self.rows
        new, shin = q.copy(), times(q[thigh], q[knee])
        new[thigh] = times(by, q[thigh])
        new[foot] = times(times(shin * BACK, times(by * BACK, shin)), q[foot])
        hips, legs = self._legs(q)
        low = [min((hips[1] @ (hip + R @ leg)) for leg, R, (hip, *_) in zip(legs, Rs, self.long)) for Rs in ((np.eye(3),) * 2, turns)]
        return new, high + (low[0] - low[1]) / self.tall
