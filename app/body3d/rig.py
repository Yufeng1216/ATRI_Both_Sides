"""Her bones: how each is turned and where it is, and the hair and hems that hang on them.

She looks along -z, up is y, her left is -x (as in Home). A turn is a 3x3 matrix here, x y z w where motions are blended."""
import math
import re

import numpy as np

EYE = np.eye(3)
BODY = re.compile(r":(Hips|Spine|Chest|Upper_?Chest|Neck|Head|Shoulder|UpperArm|LowerArm|Hand|UpperLeg|LowerLeg|Foot|Toe)[LR]?(_MFBase|_)?$|:(Thumb|Index|Middle|Ring|Little)")


def turn(x=0.0, y=0.0, z=0.0):
    """Radians round x (+: looks up), then y (+: to her own left), then z."""
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return np.array([[cy * cz, -cy * sz, sy], [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy], [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy]])


def times(a, b):
    """Quaternions, one pair a row."""
    ax, ay, az, aw = a.T
    bx, by, bz, bw = b.T
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], 1)


def local(q, up):
    """Turns in the world → each in its parent's."""
    back = q[up] * np.array([-1, -1, -1, 1])
    return np.where(up[:, None] < 0, q, times(back, q))


def between(a, b, k):
    """From a to b, k of the way (all rows at once; never the long way round)."""
    b = np.where((a * b).sum(1, keepdims=True) < 0, -b, b)
    q = a + (b - a) * k
    return q / np.linalg.norm(q, axis=1, keepdims=True)


def matrices(q):
    x, y, z, w = q.T
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
                     2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], 1).reshape(-1, 3, 3)


class Rig:
    """The bones of one set of clothes. pose() sets those of the body, tick() lets the rest hang on; W and P: how each is turned, where it is."""
    MOST, FAST = 0.17, 1.6  # a link goes no further than this from where it belongs (radians), and turns no faster (radians a second)

    def __init__(self, dress):
        self.dress, n = dress, len(dress.bones)
        self.up, self.at = dress.up, dress.at
        self.off = np.array([dress.at[i] - (dress.at[u] if u >= 0 else 0) for i, u in enumerate(dress.up)])
        self.W, self.P = np.repeat(EYE[None], n, 0), dress.at.copy()
        self.rest, self.curls = {}, {"right": {}, "left": {}}  # a hand at rest
        for side, k in (("right", -1), ("left", 1)):
            for finger in ("Index", "Middle", "Ring", "Little"):
                for part, much in (("Proximal", 0.34), ("Intermediate", 0.42), ("Distal", 0.3)):
                    if side + finger + part in dress.human:
                        self.rest[dress.human[side + finger + part]] = turn(z=k * much)
                        self.curls[side][dress.human[side + finger + part]] = k * much
        self._chains()

    # ----- the body -----
    def pose(self, turns, root, where):
        """turns: {bone number: its turn in its parent}; root, where: how all of her is turned and where her hips are."""
        W, P = self.W, self.P
        for i in self.stiff:
            u = self.up[i]
            if u < 0:
                W[i], P[i] = root @ turns.get(i, EYE), where + root @ (self.at[i] - self.at[self.dress.human["hips"]])
                continue
            t = turns.get(i)
            if t is None:
                t = self.rest.get(i)
            W[i] = W[u] if t is None else W[u] @ t
            P[i] = P[u] + W[u] @ self.off[i]

    # ----- what hangs on her: springs as in home/page/resident_sway.js, all links of the same depth at once -----
    def _chains(self):
        d, kids = self.dress, {}
        for i, u in enumerate(d.up):
            kids.setdefault(u, []).append(i)
        links, seen = [], set()

        def down(j, g, deep):
            seen.add(j)
            mine = kids.get(j, [])
            still = len(mine) > 2 or bool(BODY.search(d.bones[j]))  # what a whole head of hair hangs on is no lock of it, a sleeve's own arm no ribbon
            tip = self.off[mine[0]] if mine else self.off[j]
            long = float(np.linalg.norm(tip))
            if long > 1e-4 and not still:
                links.append((deep, j, tip / long, long if mine else 0.07, g))
            else:
                links.append((deep, j, np.array([0.0, -1, 0]), 0.0, g))
            for c in mine:
                down(c, g, deep + 1)
        for g in d.sway:
            for b in g["bones"]:
                if b not in seen:
                    down(b, g, 0)
        self.stiff = [i for i in range(len(d.bones)) if i not in seen]
        self.ball_on = np.array([b[0] for b in d.balls], int)
        self.ball_at = np.array([b[1] for b in d.balls], np.float64).reshape(-1, 3)
        self.ball_r = np.array([b[2] for b in d.balls], np.float64)
        self.rows = []
        for deep in sorted({link[0] for link in links}):
            row = [link for link in links if link[0] == deep]
            r = type("Row", (), {})()
            r.j = np.array([link[1] for link in row])
            r.up = np.array([d.up[link[1]] for link in row])
            r.off, r.axis = self.off[r.j], np.array([link[2] for link in row])
            r.long = np.array([link[3] for link in row])
            r.free = r.long > 0
            g = [link[4] for link in row]
            r.stiff, r.pull = np.array([x["stiff"] for x in g]), np.array([x["pull"] for x in g])
            r.keep = 1 - np.maximum(np.array([x["drag"] for x in g]), 0.6)
            r.hits = np.array([[k in x["balls"] for k in range(len(d.balls))] for x in g]).reshape(len(row), len(d.balls))
            r.r = self.ball_r[None] + np.array([x["thick"] for x in g])[:, None]
            r.now = r.was = r.way = None
            self.rows.append(r)

    def settle(self):
        """Set down somewhere, or just dressed: everything as it belongs."""
        for r in self.rows:
            r.now = None

    def tick(self, dt, swing=np.zeros(3), spin=EYE):
        """swing: how far she was carried since the last picture (metres), spin: how she was turned; most of a turn hair simply goes along with."""
        W, P = self.W, self.P
        if len(self.ball_on):
            balls = P[self.ball_on] + np.einsum("nij,nj->ni", W[self.ball_on], self.ball_at)
        for r in self.rows:
            pw = W[r.up]
            at = P[r.up] + np.einsum("nij,nj->ni", pw, r.off)
            P[r.j], way = at, np.einsum("nij,nj->ni", pw, r.axis)
            long = r.long[:, None]
            if r.now is None or dt <= 0:
                r.now = r.was = at + way * long
                r.way = r.axis.copy()
                W[r.j] = pw
                continue
            now, was = r.now @ spin.T - swing, r.was @ spin.T - swing
            step = np.minimum(dt, 0.3 * r.long / np.maximum(r.stiff, 1e-6))[:, None]
            to = now + (now - was) * r.keep[:, None] + way * r.stiff[:, None] * step
            to[:, 1] -= r.pull * step[:, 0]
            to = at + self._to(to - at, way) * long
            if len(self.ball_on):  # out of the ball it is deepest in
                gap = to[:, None] - balls[None]
                far = np.sqrt(np.einsum("nkj,nkj->nk", gap, gap))
                deep = r.hits & (far < r.r)
                if deep.any():
                    root = at[:, None] - balls[None]
                    much = np.where(deep, np.minimum(r.r, np.sqrt(np.einsum("nkj,nkj->nk", root, root))) - far, -1.0)
                    k, n = much.argmax(1), np.arange(len(much))
                    out = np.maximum(much[n, k], 0)[:, None]
                    to = at + self._to(to + gap[n, k] / np.maximum(far[n, k], 1e-6)[:, None] * out - at, way) * long
            d = self._near(self._to(to - at, way), way, self.MOST)
            d = np.einsum("nji,nj->ni", pw, d)  # in its parent
            d = self._near(d, r.way, self.FAST * dt)
            r.way = d
            W[r.j] = np.where(r.free[:, None, None], pw @ self._swing(r.axis, d), pw)
            r.was, r.now = now, at + np.einsum("nij,nj->ni", pw, d) * long

    @staticmethod
    def _to(v, else_):
        n = np.sqrt(np.einsum("ij,ij->i", v, v))
        if n.min() > 1e-9:
            return v / n[:, None]
        return np.where(n[:, None] > 1e-9, v / np.maximum(n, 1e-9)[:, None], else_)

    @staticmethod
    def _near(d, way, most):
        """d, but no further than `most` radians from way."""
        c = np.einsum("ij,ij->i", d, way)
        if c.min() >= math.cos(most):
            return d
        a = np.arccos(np.minimum(np.maximum(c, -1), 1))
        k = np.where(a > most, most / np.maximum(a, 1e-6), 1.0)[:, None]
        v = way + (d - way) * k
        return v / np.maximum(np.sqrt(np.einsum("ij,ij->i", v, v)), 1e-9)[:, None]

    @staticmethod
    def _swing(a, b):
        """The turns that bring a to b."""
        (ax, ay, az), (bx, by, bz) = a.T, b.T
        x, y, z, c = ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx, ax * bx + ay * by + az * bz
        k = 1 / np.maximum(1 + c, 1e-6)
        R = np.empty((len(a), 3, 3))
        R[:, 0, 0], R[:, 1, 1], R[:, 2, 2] = c + x * x * k, c + y * y * k, c + z * z * k
        R[:, 0, 1], R[:, 1, 0] = x * y * k - z, x * y * k + z
        R[:, 0, 2], R[:, 2, 0] = x * z * k + y, x * z * k - y
        R[:, 1, 2], R[:, 2, 1] = y * z * k - x, y * z * k + x
        return R

    def skin(self):
        """(n, 3, 4): from her points at rest to where they are."""
        return np.concatenate([self.W, (self.P - np.einsum("nij,nj->ni", self.W, self.at))[:, :, None]], 2).astype(np.float32)
