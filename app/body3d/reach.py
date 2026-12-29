"""A hand to a certain spot: the elbow bends as far as it takes, the hand points where it should and shows its palm to where it should.
For what two do together (duet.py), on top of whatever motion the arms are in."""
import math

import numpy as np

from .rig import EYE, turn

NEARLY = 0.995    # an arm is never quite stretched
OUT = 0.55        # how far to the side an elbow goes that bends downward


def unit(v):
    return v / max(1e-9, float(np.linalg.norm(v)))


def swing(a, b):
    """The shortest turn that brings direction a to b."""
    a, b = unit(a), unit(b)
    v, c = np.cross(a, b), float(a @ b)
    if c < -0.9999:
        return EYE
    x = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return EYE + x + x @ x / (1 + c)


def about(axis, much):
    x, y, z = unit(axis)
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return EYE + math.sin(much) * k + (1 - math.cos(much)) * k @ k


def reach(rig, side, spot, k, point=None, palm=None, flat=0.0):
    """{bone number: its turn in its parent} for one arm. rig is posed already; spot: where the wrist goes (metres, as rig.P), k: how much of the way
    (0: as she is), point: where the fingers point, palm: where the palm looks, flat: how far they are stretched (0: as at rest)."""
    n, W, P, up = rig.dress.human, rig.W, rig.P, rig.up
    a, f, h = (n[side + b] for b in ("UpperArm", "LowerArm", "Hand"))
    top, mid, end = P[a], P[f], P[h]
    long, fore = np.linalg.norm(mid - top), np.linalg.norm(end - mid)
    to = end + (np.asarray(spot, float) - end) * k
    way, far = unit(to - top), min(float(np.linalg.norm(to - top)), (long + fore) * NEARLY)
    was = mid - top
    out = unit(was - way * (was @ way)) * (1 - k) + (W[n["chest"]] @ np.array([OUT if side == "right" else -OUT, 0.0, 0.0]) - (0.0, 1.0, 0.0)) * k   # her elbow down and away from her
    out = unit(out - way * (out @ way))
    c = max(-1.0, min(1.0, (long * long + far * far - fore * fore) / (2 * long * max(far, 1e-6))))
    knee = top + (way * c + out * math.sqrt(1 - c * c)) * long
    to = top + way * far
    A = swing(mid - top, knee - top)
    F = swing(A @ (end - mid), to - knee) @ A
    H = F
    tip = n.get(side + "MiddleProximal")
    at = rig.dress.at
    line = unit(at[tip] - at[h]) if tip is not None else unit(at[h] - at[f])      # the hand at rest: arms out, palms down
    face = unit(np.array([0.0, -1, 0]) - line * -line[1])
    if point is not None:
        now = H @ W[h] @ line
        H = swing(now, now * (1 - k) + unit(np.asarray(point, float)) * k) @ H
    if palm is not None:
        axis, looks = H @ W[h] @ line, H @ W[h] @ face
        want = np.asarray(palm, float) - axis * (np.asarray(palm, float) @ axis)
        if np.linalg.norm(want) > 0.2:
            roll = math.atan2(float(np.cross(looks, want) @ axis), float(looks @ want)) * k
            H = about(axis, roll) @ H
            F = about(to - knee, roll * 0.6) @ F      # the forearm turns with it
    hand = {b: turn(z=angle * (1 - flat * k)) for b, angle in rig.curls[side].items()} if flat else {}
    return {**hand, a: W[up[a]].T @ A @ W[a], f: (A @ W[up[f]]).T @ F @ W[f], h: (F @ W[up[h]]).T @ H @ W[h]}
