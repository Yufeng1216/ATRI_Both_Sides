"""From one motion straight into the next an arm may have to get round her: hands behind her back, then folded in front. This says how far
it has to be held out on the way so that it does not go through her."""
import math

import numpy as np

from .rig import between, matrices, turn

THICK, BROAD = 0.085, 0.12   # half of her trunk from back to front and from side to side (metres)
CLEAR = 1.3                  # so many times that far from its middle an arm is free of her and of what she wears
TRIES = (0.0, 0.3, 0.6, 0.9, 1.2)   # radians


class Arms:
    def __init__(self, dress, name):
        """name: {bone: its row among the turns}"""
        at = {b: dress.at[i] for b, i in dress.human.items()}
        self.low, self.high = at["spine"][1] - at["chest"][1] - 0.05, at["neck"][1] - at["chest"][1]
        self.sides = []
        for side, k in (("left", 1), ("right", -1)):
            line = [b for b in ("chest", side + "Shoulder", side + "UpperArm", side + "LowerArm", side + "Hand") if b in at]
            self.sides.append((side, k, [(name.get(b), at[b] - at[a], b.endswith("UpperArm")) for a, b in zip(line, line[1:])]))

    def _free(self, M, line, k, wide):
        """How far hand and forearm are from the middle of her trunk (1: at its surface)."""
        R, p, points = np.eye(3), np.zeros(3), []
        for row, off, upper in line:
            p = p + R @ off
            points.append(p)
            if row is not None:
                R = R @ (turn(z=-k * wide) @ M[row] if upper else M[row])
        elbow, hand = points[-2:]
        return min(math.hypot(q[2] / THICK, q[0] / BROAD) if self.low < q[1] < self.high else 9.0 for q in (hand, (hand + elbow) / 2, hand * 0.25 + elbow * 0.75))

    def way_round(self, was, to):
        """{side: radians} to hold each arm out half way from one pose to the other."""
        poses = [(x, matrices(between(was, to, x * x * (3 - 2 * x)))) for x in (0.0, 0.25, 0.4, 0.5, 0.6, 0.75, 1.0)]
        out = {}
        for side, k, line in self.sides:
            ends = min(self._free(M, line, k, 0.0) for M in (poses[0][1], poses[-1][1]))  # no more than the motions themselves keep
            free = lambda wide: min(self._free(M, line, k, wide * math.sin(math.pi * x)) for x, M in poses[1:-1])  # noqa: E731, B023
            best = max(((wide, free(wide)) for wide in TRIES[:1]), key=lambda a: a[1])
            for wide in TRIES[1:]:
                if best[1] >= min(CLEAR, ends):
                    break
                best = max(best, (wide, free(wide)), key=lambda a: a[1])
            out[side] = best[0]
        return out
