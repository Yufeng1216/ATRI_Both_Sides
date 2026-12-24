"""The body a garment is made to measure for: read from the model of a resident (../pack_resident.py), never changed."""
import numpy as np

from pack_resident import Model
from .mesh import Piece, unit, weld


def rays(points, angles):
    """How far out the outline round these points (x, y of a plane, nought in the middle) lies at each angle; hollows are bridged."""
    from_, p = [], points[np.lexsort((points[:, 1], points[:, 0]))]
    for q in (p, p[::-1]):
        part = []
        for v in q:
            while len(part) > 1 and np.cross(part[-1] - part[-2], v - part[-2]) <= 0:
                part.pop()
            part.append(v)
        from_ += part[:-1]
    h = np.array(from_)
    a, b = h, np.roll(h, -1, 0)
    d = np.c_[np.cos(angles), np.sin(angles)]
    e = b - a
    den = d[:, None, 0] * e[None, :, 1] - d[:, None, 1] * e[None, :, 0]
    den = np.where(np.abs(den) < 1e-12, 1e-12, den)
    t = (a[None, :, 0] * e[None, :, 1] - a[None, :, 1] * e[None, :, 0]) / den
    u = (a[None, :, 0] * d[:, None, 1] - a[None, :, 1] * d[:, None, 0]) / den
    t = np.where((u >= -1e-6) & (u <= 1 + 1e-6) & (t > 0), t, 0)
    return t.max(1)


class Body:
    def __init__(self, path):
        m = self.model = Model(path)
        self.human = {h["bone"]: h["node"] for h in m.vrm["humanoid"]["humanBones"]}
        order, todo = [], [n for n in range(len(m.g["nodes"])) if n not in m.parent and "mesh" not in m.g["nodes"][n]]
        while todo:  # the same order as in pack_resident.py
            n = todo.pop(0)
            order.append(n)
            todo += m.g["nodes"][n].get("children", [])
        self.order, self.index = order, {n: i for i, n in enumerate(order)}
        self.at = {b: m.place(n) for b, n in self.human.items()}
        self.bones = len(order)
        got = {k: [] for k in ("pos", "uv", "wt", "tri", "prim")}
        n, self.shoe = 0, None
        self.parts = []  # (material, triangles) in the order pack_resident.py writes them
        for node in m.g["nodes"]:
            if "mesh" not in node or "skin" not in node:
                continue
            to = np.array([self.index[j] for j in m.g["skins"][node["skin"]]["joints"]])
            k = 0
            for p in m.g["meshes"][node["mesh"]]["primitives"]:
                mat = m.g["materials"][p["material"]]["name"]
                if "targets" in p:
                    continue
                tri = m.numbers(p["indices"]).reshape(-1).astype(np.int64)
                self.parts.append((mat, len(tri) // 3, k))
                skin, shoes = "Body" in mat, "Shoes" in mat
                if not skin and not shoes:
                    continue
                used, tri = np.unique(tri, return_inverse=True)
                a = {q: m.numbers(v)[used] for q, v in p["attributes"].items()}
                w = np.zeros((len(used), len(order)), np.float32)
                for c in range(4):
                    np.add.at(w, (np.arange(len(used)), to[a["JOINTS_0"][:, c].astype(int)]), a["WEIGHTS_0"][:, c])
                w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
                if shoes:
                    self.shoe = Piece(a["POSITION"], tri.reshape(-1, 3), w, uv=a["TEXCOORD_0"])
                    self.shoe.nor = a["NORMAL"].astype(float)
                    self.shoe_mat = mat
                    continue
                got["pos"].append(a["POSITION"].astype(float)); got["uv"].append(a["TEXCOORD_0"].astype(float)); got["wt"].append(w)
                got["tri"].append(tri.reshape(-1, 3) + n); got["prim"].append(np.full(len(tri) // 3, k)); self.skin_mat = mat
                got.setdefault("nor", []).append(a["NORMAL"].astype(float))
                n, k = n + len(used), k + 1
        c = {k: np.concatenate(v) for k, v in got.items()}
        self.skin = Piece(c["pos"], c["tri"], c["wt"], uv=c["uv"])  # with its seams, as the picture needs them
        self.skin.nor = unit(c["nor"])
        self.prim = c["prim"]
        self.main = self._whole()
        self._measure()

    def _whole(self):  # trunk, arms and legs without seams, for cutting
        t = self.skin.tri[self.prim == 0]
        same = weld(self.skin.pos)
        p = Piece(self.skin.pos, same[t], self.skin.wt)
        return p.only(np.ones(len(p.tri), bool))

    def slice(self, axis, v, piece=None):
        p = piece or self.main
        f = p.pos[:, axis] - v
        out = []
        for i, j in ((0, 1), (1, 2), (2, 0)):
            a, b = p.tri[:, i], p.tri[:, j]
            k = f[a] * f[b] < 0
            t = (f[a[k]] / (f[a[k]] - f[b[k]]))[:, None]
            out.append(p.pos[a[k]] * (1 - t) + p.pos[b[k]] * t)
        return np.concatenate(out)

    def _measure(self):
        A = self.at
        self.shoulder, self.elbow, self.wrist = (A[k] for k in ("rightUpperArm", "rightLowerArm", "rightHand"))
        self.hip, self.knee, self.ankle = (A[k] for k in ("rightUpperLeg", "rightLowerLeg", "rightFoot"))
        across = self.slice(0, self.shoulder[0] + 0.03)
        self.pit = across[across[:, 1] > A["chest"][1] + 0.04][:, 1].min()  # under the arm
        ys = np.arange(self.hip[1] - 0.12, self.hip[1] + 0.06, 0.004)
        self.crotch = max([y for y in ys if not (np.abs(self.slice(1, y)[:, 0]) < 0.003).any()], default=ys[0])
        self.neck = A["neck"][1]
        self.waist = min(np.arange(self.hip[1] + 0.06, self.pit - 0.03, 0.006), key=lambda y: np.ptp(self.slice(1, y)[:, 0]))
        self.tall = A["head"][1]
        self.z = float(np.mean([self.slice(1, self.pit - 0.015)[:, 2].max(), self.slice(1, self.pit - 0.015)[:, 2].min()]))
