"""Cloth as triangles: what the garments (sew.py) are cut from. A piece knows for each point its place at rest, its weights on every
bone, and a few numbers for the painter (paint.py): `part` which piece it is, `a` the angle round it, `s` metres along it."""
import numpy as np


class Piece:
    def __init__(self, pos, tri, wt, part=0, a=None, s=None, uv=None):
        n = len(pos)
        self.pos, self.tri, self.wt = np.asarray(pos, float), np.asarray(tri, int).reshape(-1, 3), np.asarray(wt, np.float32)
        full = lambda v: np.zeros(n) if v is None else np.broadcast_to(np.asarray(v, float), (n,)).copy()
        self.part, self.a, self.s = full(part), full(a), full(s)
        self.uv = np.zeros((n, 2)) if uv is None else np.asarray(uv, float)
        self.nor = None

    FIELDS = ("pos", "wt", "part", "a", "s", "uv")

    def take(self, at, tri):
        out = Piece.__new__(Piece)
        for k in self.FIELDS:
            setattr(out, k, getattr(self, k)[at])
        out.tri, out.nor = tri, None if self.nor is None else self.nor[at]
        return out

    def only(self, keep):  # keep: of each triangle
        used, tri = np.unique(self.tri[keep], return_inverse=True)
        return self.take(used, tri.reshape(-1, 3))

    def cut(self, f):
        """What lies where f (a number for each point) is above nought; the edge is cut clean through the triangles."""
        f = np.where(np.abs(f) < 1e-9, 1e-9, f)
        up = f > 0
        n = up[self.tri].sum(1)
        new, mix = {}, []

        def mid(i, j):
            i, j = (i, j) if i < j else (j, i)
            if (i, j) not in new:
                new[i, j] = len(self.pos) + len(mix)
                mix.append((i, j, f[i] / (f[i] - f[j])))
            return new[i, j]
        out = [self.tri[n == 3]]
        extra = []
        for t in self.tri[(n == 1) | (n == 2)]:
            k = up[t]
            r = int(np.argmax(k if k.sum() == 1 else ~k))
            a, b, c = t[r], t[(r + 1) % 3], t[(r + 2) % 3]
            ab, ac = mid(a, b), mid(a, c)
            extra += [(a, ab, ac)] if k.sum() == 1 else [(ab, b, c), (ab, c, ac)]
        if extra:
            out.append(np.array(extra))
        big = Piece.__new__(Piece)
        big.nor = None
        m = np.array([(i, j) for i, j, _ in mix], int).reshape(-1, 2)
        k = np.array([q for _, _, q in mix])
        for name in self.FIELDS:
            v = getattr(self, name)
            w = k.reshape((-1,) + (1,) * (v.ndim - 1))
            setattr(big, name, np.concatenate([v, v[m[:, 0]] * (1 - w) + v[m[:, 1]] * w]).astype(v.dtype) if len(m) else v)
        big.tri = np.concatenate(out)
        return big.only(np.ones(len(big.tri), bool))

    def rims(self):
        """The open edges, each a ring of points in order."""
        e = np.concatenate([self.tri[:, [0, 1]], self.tri[:, [1, 2]], self.tri[:, [2, 0]]])
        have = {(a, b) for a, b in e}
        step = {}
        for a, b in e:
            if (b, a) not in have:
                step.setdefault(a, []).append(b)
        rings = []
        while step:
            a = next(iter(step))
            ring = [a]
            while True:
                nxt = step.get(ring[-1])
                if not nxt:
                    break
                b = nxt.pop()
                if not nxt:
                    del step[ring[-1]]
                if b == ring[0]:
                    break
                ring.append(b)
            if len(ring) > 5:
                rings.append(np.array(ring))
        return rings

    def normals(self):
        a, b, c = (self.pos[self.tri[:, i]] for i in range(3))
        n = np.cross(b - a, c - a)
        out = np.zeros_like(self.pos)
        same = weld(self.pos)
        for i in range(3):
            np.add.at(out, same[self.tri[:, i]], n)
        return unit(out[same])

    def smooth(self, times, hold=None, much=0.5):
        """Evens the piece out; `hold` (0..1 of each point) stays."""
        n = len(self.pos)
        e = np.unique(np.sort(np.concatenate([self.tri[:, [0, 1]], self.tri[:, [1, 2]], self.tri[:, [2, 0]]]), 1), axis=0)
        k = much * (1 - (np.zeros(n) if hold is None else hold))[:, None]
        deg = np.bincount(e.reshape(-1), minlength=n)[:, None]
        for _ in range(times):
            to = np.zeros_like(self.pos)
            np.add.at(to, e[:, 0], self.pos[e[:, 1]])
            np.add.at(to, e[:, 1], self.pos[e[:, 0]])
            self.pos = self.pos + (to / np.maximum(deg, 1) - self.pos) * k
        return self


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def weld(pos, eps=1e-5):
    _, back = np.unique(np.round(pos / eps).astype(np.int64), axis=0, return_inverse=True)
    first = np.full(back.max() + 1, len(pos))
    np.minimum.at(first, back.reshape(-1), np.arange(len(pos)))
    return first[back.reshape(-1)]


def join(*pieces):
    pieces = [p for p in pieces if p is not None and len(p.tri)]
    out = Piece.__new__(Piece)
    out.nor = np.concatenate([p.normals() if p.nor is None else p.nor for p in pieces])
    n = np.cumsum([0] + [len(p.pos) for p in pieces])
    for k in Piece.FIELDS:
        setattr(out, k, np.concatenate([getattr(p, k) for p in pieces]))
    out.tri = np.concatenate([p.tri + n[i] for i, p in enumerate(pieces)])
    return out


def tube(rows, wts, part, a, s, closed=True, flip=False):
    """Rings of as many points each -> a piece; a closed one gets its seam points twice, so that a picture can go round it."""
    rows, wts = np.asarray(rows, float), np.asarray(wts, np.float32)
    R, n = rows.shape[:2]
    a = np.broadcast_to(a, (R, n)).copy()
    s = np.broadcast_to(np.asarray(s, float).reshape(R, -1), (R, n)).copy()
    if closed:
        rows, wts = np.concatenate([rows, rows[:, :1]], 1), np.concatenate([wts, wts[:, :1]], 1)
        turn = 2 * np.pi * np.sign(a[:, -1:] - a[:, :1])
        a, s, n = np.concatenate([a, a[:, :1] + turn], 1), np.concatenate([s, s[:, :1]], 1), n + 1
    i = (np.arange(R - 1)[:, None] * n + np.arange(n - 1)).reshape(-1)
    tri = np.concatenate([np.c_[i, i + 1, i + n], np.c_[i + 1, i + n + 1, i + n]])
    if flip:
        tri = tri[:, ::-1]
    p = Piece(rows.reshape(-1, 3), tri, wts.reshape(R * n, -1), part, a.reshape(-1), s.reshape(-1))
    p.grid = (R, n)
    return p
