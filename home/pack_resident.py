"""Makes a resident of Tokyo or Kyoto (page/residents.js) out of a VRM model:

    python pack_resident.py some.vrm shino           ->  page/residents/shino.bin, page/residents/shino.webp
    python pack_resident.py some.vrm mine.day --her  ->  a model for ATRI: page/her/mine.day.bin and .webp, and mine.json to begin with (page/her/说明.md)

A VRM is ninety pieces with twenty pictures of up to 4096 dots. Here it becomes two pieces (the face, which gets no shadow,
and the rest) with one picture between them. The model itself stays as it was made: every point, every bone with its weights,
and what its maker set for the hair and ribbons to swing by (page/resident_sway.js). A skirt has only a handful of bones, made for
standing; so that it falls over the knees of who sits, it hangs on a net of its own instead (cloth), which is told here at rest and
moves like cloth in the window (page/resident_cloth.js). A model is only read as data.
What is written: the length of the head as 4 bytes, the head (JSON), then the numbers one after the other."""
import io
import json
import os
import struct
import sys

import numpy as np
from PIL import Image

SIZE = 2048
# how large each picture may stay: what one looks at most gets most
WISH = (("_Face_", 900), ("EyeIris", 420), ("EyeWhite", 200), ("EyeHighlight", 200), ("EyeExtra", 128), ("Eyeline", 420), ("Eyelash", 200),
        ("Brow", 320), ("Mouth", 200), ("Body", 1000), ("Tops", 1000), ("Onepiece", 1000), ("Bottoms", 520), ("Shoes", 420), ("Accessory", 260), ("Hair", 420))
MOODS = {"blink": "shut", "a": "talk", "joy": "glad"}
KIND = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDE = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


class Model:
    def __init__(self, path):
        raw = open(path, "rb").read()
        assert raw[:4] == b"glTF", "not a VRM"
        n = struct.unpack("<I", raw[12:16])[0]
        self.g = json.loads(raw[20:20 + n])
        self.bytes = raw[28 + n:]
        self.vrm = self.g["extensions"]["VRM"]
        self.parent = {c: i for i, x in enumerate(self.g["nodes"]) for c in x.get("children", [])}

    def numbers(self, i):
        a = self.g["accessors"][i]
        wide, kind = WIDE[a["type"]], KIND[a["componentType"]]
        out = np.zeros((a["count"], wide), kind)
        if "bufferView" in a:
            v = self.g["bufferViews"][a["bufferView"]]
            at = v.get("byteOffset", 0) + a.get("byteOffset", 0)
            step = v.get("byteStride") or wide * np.dtype(kind).itemsize
            rows = np.frombuffer(self.bytes, np.uint8, step * (a["count"] - 1) + wide * np.dtype(kind).itemsize, at)
            rows = np.lib.stride_tricks.as_strided(rows, (a["count"], wide * np.dtype(kind).itemsize), (step, 1))
            out = np.ascontiguousarray(rows).view(kind).reshape(a["count"], wide).copy()
        if "sparse" in a:
            s = a["sparse"]
            vi, vv = (self.g["bufferViews"][s[k]["bufferView"]] for k in ("indices", "values"))
            ki = KIND[s["indices"]["componentType"]]
            at = np.frombuffer(self.bytes, ki, s["count"], vi.get("byteOffset", 0) + s["indices"].get("byteOffset", 0))
            out[at] = np.frombuffer(self.bytes, kind, s["count"] * wide, vv.get("byteOffset", 0) + s["values"].get("byteOffset", 0)).reshape(-1, wide)
        return out

    def picture(self, texture):
        im = self.g["images"][self.g["textures"][texture]["source"]]
        v = self.g["bufferViews"][im["bufferView"]]
        return Image.open(io.BytesIO(self.bytes[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]])).convert("RGBA")

    def place(self, i):  # nothing is turned at rest in a VRM: a place is only a sum
        p = np.zeros(3)
        while i is not None:
            assert np.allclose(self.g["nodes"][i].get("rotation", [0, 0, 0, 1])[:3], 0, atol=1e-3), "a turned bone"
            p += self.g["nodes"][i].get("translation", [0, 0, 0])
            i = self.parent.get(i)
        return p


def linear(k):
    return np.where(k <= 0.04045, k / 12.92, ((k + 0.055) / 1.055) ** 2.4)


def screen(k):
    return np.where(k <= 0.0031308, k * 12.92, 1.055 * np.maximum(k, 0) ** (1 / 2.4) - 0.055)


COLS, ROWS = 20, 6  # of the net a skirt hangs on


def cloth(parts, hip, legs):
    """The net of the skirt, at rest, and how its points hang on it. hip: [right hip, right knee, right foot]; legs: what the legs measure."""
    mats = {p["mat"] for p in parts}
    worn = [m for m in mats if "Bottoms" in m] or [m for m in mats if "Tops" in m or "Onepiece" in m]
    top = hip[0][1] + 0.05
    mine = [p for p in parts if p["mat"] in worn]
    pts = np.concatenate([p["pos"] for p in mine])
    pts = pts[pts[:, 1] < top + 0.02]
    hem = np.percentile(pts[:, 1], 1)
    mid = np.array([0, (pts[:, 2].max() + pts[:, 2].min()) / 2])
    turn, out = np.arctan2(pts[:, 0], pts[:, 2] - mid[1]), np.hypot(pts[:, 0], pts[:, 2] - mid[1])
    net = np.zeros((ROWS, COLS, 3))
    for r in range(ROWS):
        y = top + (hem - top) * r / (ROWS - 1)
        for c in range(COLS):
            a = c * 2 * np.pi / COLS
            off = np.abs(np.angle(np.exp(1j * (turn - a)))) / 0.25 + np.abs(pts[:, 1] - y) / 0.03
            near = np.argsort(off)[:24]
            k = np.percentile(out[near], 60)
            net[r, c] = [np.sin(a) * k, y, mid[1] + np.cos(a) * k]
    for p in mine:
        x, y, z = p["pos"].T
        k = np.clip((top - y) / 0.04, 0, 1)
        k = k * k * (3 - 2 * k)
        row = np.clip((top - y) / (top - hem), 0, 1) * (ROWS - 1)
        col = np.arctan2(x, z - mid[1]) / (2 * np.pi) * COLS % COLS
        r0, c0 = np.minimum(row.astype(int), ROWS - 2), col.astype(int) % COLS
        fr, fc = row - r0, col - np.floor(col)
        four = np.c_[r0 * COLS + c0, r0 * COLS + (c0 + 1) % COLS, (r0 + 1) * COLS + c0, (r0 + 1) * COLS + (c0 + 1) % COLS] + legs["from"]
        much = np.c_[(1 - fr) * (1 - fc), (1 - fr) * fc, fr * (1 - fc), fr * fc]
        both, w = np.c_[p["four"], four], np.c_[p["wt"] * (1 - k)[:, None], much * k[:, None]]
        best = np.argsort(-w, 1)[:, :4]
        p["four"], p["wt"] = np.take_along_axis(both, best, 1), np.take_along_axis(w, best, 1)
        p["wt"] = p["wt"] / p["wt"].sum(1, keepdims=True)
    return {"cols": COLS, "rows": ROWS, "rest": [round(float(v), 5) for v in net.reshape(-1)], "thigh": legs["thigh"], "shin": legs["shin"]}


def thick(parts, a, b):  # how thick a leg is, near both ends of the stretch from a to b
    pts = np.concatenate([p["pos"] for p in parts if "Body" in p["mat"] or "Shoes" in p["mat"]])
    pts = pts[pts[:, 0] > 0.005]
    d = b - a
    t = (pts - a) @ d / (d @ d)
    off = np.linalg.norm(pts - a - t[:, None] * d, axis=1)
    return [round(float(np.percentile(off[np.abs(t - k) < 0.06], 80)), 4) for k in (0.3, 0.92)]


def pack(path, name, out, cloth_of=None, picture=None, net_for_skirt=True):
    """cloth_of(material, picture) may give another picture for a part: then only the sheet is written, as `picture` (dye_resident.py).
    net_for_skirt: hers stays on its own bones, for there is no such net on the desktop."""
    m = Model(path)
    human = {h["bone"]: h["node"] for h in m.vrm["humanoid"]["humanBones"]}
    named = {n: b for b, n in human.items()}
    order, todo = [], [n for n in range(len(m.g["nodes"])) if n not in m.parent and "mesh" not in m.g["nodes"][n]]
    while todo:  # every bone, whatever carries it before it
        n = todo.pop(0)
        order.append(n)
        todo += m.g["nodes"][n].get("children", [])
    at_bone = {n: i for i, n in enumerate(order)}
    assert len(order) < 256
    hip = m.place(human["rightUpperLeg"])[1]
    skirted = net_for_skirt and any("Skirt" in x.get("name", "") and "Coat" not in x["name"] for x in m.g["nodes"])

    moods = {}
    for b in m.vrm["blendShapeMaster"]["blendShapeGroups"]:
        if b["name"].lower() in MOODS:
            moods[MOODS[b["name"].lower()]] = [(x["mesh"], x["index"], x["weight"] / 100) for x in b["binds"]]
    look = {x["name"]: x for x in m.vrm["materialProperties"]}
    parts = {"face": [], "body": []}
    for node in m.g["nodes"]:
        if "mesh" not in node or "skin" not in node:
            continue
        joints = m.g["skins"][node["skin"]]["joints"]
        to = np.array([at_bone[j] for j in joints])
        for p in m.g["meshes"][node["mesh"]]["primitives"]:
            tri = m.numbers(p["indices"]).reshape(-1).astype(np.int64)
            used, tri = np.unique(tri, return_inverse=True)
            a = {k: m.numbers(v)[used] for k, v in p["attributes"].items()}
            j, w = a["JOINTS_0"].astype(int), a["WEIGHTS_0"].astype(float)
            w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
            pos, nor, four, wt = a["POSITION"].astype(float), a["NORMAL"].astype(float), to[j], w
            shift = {}
            for mood, binds in moods.items():
                d = np.zeros((len(used), 3))
                for mesh, index, k in binds:
                    if mesh == node["mesh"] and "targets" in p:
                        d += m.numbers(p["targets"][index]["POSITION"])[used] * k
                shift[mood] = d
            mat = m.g["materials"][p["material"]]["name"]
            parts["face" if "targets" in p else "body"].append(dict(mat=mat, tri=tri, pos=pos, nor=nor, uv=a["TEXCOORD_0"].astype(float), four=four, wt=wt, shift=shift))

    net = None
    if skirted:
        leg = [m.place(human[k]) for k in ("rightUpperLeg", "rightLowerLeg", "rightFoot")]
        net = cloth(parts["body"], leg, {"from": len(order), "thigh": thick(parts["body"], leg[0], leg[1]), "shin": thick(parts["body"], leg[1], leg[2])})

    # one picture for all: of each only the piece that is really used
    tiles = {}
    for p in parts["face"] + parts["body"]:
        lo, hi = p["uv"].min(0), p["uv"].max(0)
        t = tiles.setdefault(p["mat"], [lo, hi])
        t[0], t[1] = np.minimum(t[0], lo), np.maximum(t[1], hi)
    cut = {}
    for mat, (lo, hi) in tiles.items():
        v = look[mat]
        im = m.picture(v["textureProperties"]["_MainTex"])
        if cloth_of:
            im = cloth_of(mat, im)
        for i in (0, 1):  # a picture that goes round begins anywhere
            s = np.floor(lo[i] + 1e-4)
            lo[i], hi[i] = lo[i] - s, hi[i] - s
            tiles[mat].append(s)
        big = max(im.size)
        wish = next((s for k, s in WISH if k in mat), 300)
        whole = Image.new("RGBA", (int(np.ceil(max(hi[0], 1) - 1e-3)) * im.width, int(np.ceil(max(hi[1], 1) - 1e-3)) * im.height))
        for x in range(0, whole.width, im.width):
            for y in range(0, whole.height, im.height):
                whole.paste(im, (x, y))
        box = [int(max(0, lo[0] * im.width - 3)), int(max(0, lo[1] * im.height - 3)), int(min(whole.width, hi[0] * im.width + 3)), int(min(whole.height, hi[1] * im.height + 3))]
        k = np.asarray(whole.crop(box)).astype(float) / 255
        c = np.array(v["vectorProperties"].get("_Color", [1, 1, 1, 1]))
        if not np.allclose(c[:3], 1):
            k[..., :3] = screen(linear(k[..., :3]) * linear(c[:3]))
        soft = v["keywordMap"].get("_ALPHABLEND_ON") or v["keywordMap"].get("_ALPHATEST_ON")
        if not soft:
            k[..., 3] = 1
        im2 = Image.fromarray((np.clip(k, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
        scale = min(1, wish / big if big > wish and max(im2.size) > wish * 0.55 else 1, wish / max(im2.size))
        cut[mat] = dict(im=im2, box=box, of=im.size, scale=scale)

    def lay(k):  # rows of pictures, the tall ones first
        spots, x, y, tall = {}, 0, 0, 0
        for mat in sorted(cut, key=lambda q: -cut[q]["im"].height * cut[q]["scale"]):
            w, h = (max(4, int(round(s * cut[mat]["scale"] * k))) for s in cut[mat]["im"].size)
            if x + w + 8 > SIZE:
                x, y, tall = 0, y + tall, 0
            if y + h + 8 > SIZE:
                return None
            spots[mat] = (x + 4, y + 4, w, h)
            x, tall = x + w + 8, max(tall, h + 8)
        return spots
    k = 1.0
    while (spots := lay(k)) is None:
        k *= 0.96
    sheet = Image.new("RGBA", (SIZE, SIZE))
    for mat, (x, y, w, h) in spots.items():
        im = cut[mat]["im"].resize((w, h), getattr(Image, "Resampling", Image).LANCZOS)
        for d in range(4, 0, -1):  # its edge goes on a little, so that no neighbour shines through from afar
            sheet.paste(im.resize((w + 2 * d, h + 2 * d)), (x - d, y - d))
        sheet.paste(im, (x, y))
    sheet.save(os.path.join(out, (picture or name) + ".webp"), quality=88, alpha_quality=90, method=6, exact=True)
    if picture:
        return

    swing = m.vrm["secondaryAnimation"]
    balls = [[at_bone[c["node"]], [k["offset"]["x"], k["offset"]["y"], -k["offset"]["z"]], k["radius"]] for c in swing["colliderGroups"] for k in c["colliders"]]
    group = np.cumsum([0] + [len(c["colliders"]) for c in swing["colliderGroups"]])
    head = {"bones": [[m.g["nodes"][n].get("name", ""), at_bone.get(m.parent.get(n), -1), [round(float(v), 5) for v in m.place(n)], named.get(n, "")] for n in order], "parts": [], "balls": balls,
            "sway": [{"name": q.get("comment") or "Hair", "stiff": q["stiffiness"], "pull": q["gravityPower"], "drag": q["dragForce"], "thick": q["hitRadius"], "bones": [at_bone[n] for n in q["bones"]],
                      "balls": [int(i) for c in q["colliderGroups"] for i in range(group[c], group[c + 1])]} for q in swing["boneGroups"]]}
    if net:
        head["cloth"] = net
    meta = m.vrm["meta"]
    head["from"] = {"title": meta.get("title"), "author": meta.get("author") or "VRoid Project", "licence": meta.get("licenseName")}
    blob = b""

    def add(a):
        nonlocal blob
        blob += b"\0" * (-len(blob) % 4)
        at = len(blob)
        blob += a.tobytes()
        return [at, int(a.size)]
    every = np.concatenate([p["pos"] for q in parts.values() for p in q])
    lo, span = every.min(0), float((every.max(0) - every.min(0)).max())
    head["low"], head["span"], head["tall"] = [float(v) for v in lo], span, round(float(every[:, 1].max()), 3)
    for key, q in parts.items():
        n, tri, uvs = 0, [], []
        for p in q:
            tri.append(p["tri"] + n)
            n += len(p["pos"])
            c, (x, y, w, h) = cut[p["mat"]], spots[p["mat"]]
            uv = p["uv"] - np.array(tiles[p["mat"]][2:4])
            u = (uv[:, 0] * c["of"][0] - c["box"][0]) / (c["box"][2] - c["box"][0]) * w + x
            v = (uv[:, 1] * c["of"][1] - c["box"][1]) / (c["box"][3] - c["box"][1]) * h + y
            uvs.append(np.c_[u, v] / SIZE)
        tri = np.concatenate(tri)
        pos = np.concatenate([p["pos"] for p in q])
        nor = np.concatenate([p["nor"] for p in q])
        nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-9)
        wt = np.round(np.concatenate([p["wt"] for p in q]) * 255).astype(int)
        wt[:, 0] += 255 - wt.sum(1)
        part = {"name": key, "n": n, "pos": add(np.round((pos - lo) / span * 65535).astype(np.uint16)), "nor": add(np.round(nor * 127).astype(np.int8)),
                "uv": add(np.round(np.clip(np.concatenate(uvs), 0, 1) * 65535).astype(np.uint16)), "bone": add(np.concatenate([p["four"] for p in q]).astype(np.uint8)),
                "much": add(wt.astype(np.uint8)), "wide": 2 if n < 65536 else 4, "tri": add(tri.astype(np.uint16 if n < 65536 else np.uint32)), "moods": {}}
        for mood in moods:
            d = np.concatenate([p["shift"][mood] for p in q])
            at = np.nonzero(np.abs(d).max(1) > 2e-4)[0]
            if len(at):
                part["moods"][mood] = [add(at.astype(np.uint16 if n < 65536 else np.uint32)), add(d[at].astype(np.float32))]
        head["parts"].append(part)
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    with open(os.path.join(out, name + ".bin"), "wb") as f:
        f.write(struct.pack("<I", len(text)) + text + blob)
    print(name, "%d points, %d triangles, tall %.2f m, picture x%.2f, %d + %d KB" % (
        sum(p["n"] for p in head["parts"]), sum(p["tri"][1] for p in head["parts"]) // 3, head["tall"], k,
        os.path.getsize(os.path.join(out, name + ".bin")) // 1024, os.path.getsize(os.path.join(out, name + ".webp")) // 1024))


def describe(name, her):
    """What app/body3d/ and Home have to know of a new model for her, unless it is written already: the clothes just packed, and for the rest
    the doll's motions, which fit any body."""
    who, _, wears = name.partition(".")
    at = os.path.join(her, who + ".json")
    if os.path.exists(at):
        return
    with open(os.path.join(her, name + ".bin"), "rb") as f:
        tall = json.loads(f.read(struct.unpack("<I", f.read(4))[0]))["tall"]
    with open(os.path.join(her, "doll.json"), encoding="utf-8") as f:
        doll = json.load(f)
    faces = {"happy": "glad"}  # the doll's looks → those of a VRM
    as_here = lambda look: {faces.get(k, k): v for k, v in look.items()}  # noqa: E731
    info = {"called": who, "tall": tall, "moves": "doll", "wardrobe": [{"id": wears, "name": wears, "when": ["日常"]}], "motions": doll["motions"],
            "acts": {n: {**a, "look": as_here(a["look"])} if "look" in a else a for n, a in doll["acts"].items()},
            "faces": {n: as_here(look) for n, look in doll["faces"].items()}, "closed": ["glad", "shut"]}
    with open(at, "w", encoding="utf-8") as f:
        json.dump(info, f, ensure_ascii=False, indent=1)
    print("now put \"%s\" first in %s" % (who, os.path.join(her, "which.json")))


if __name__ == "__main__":
    hers = "--her" in sys.argv
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), "page", "her" if hers else "residents")
    os.makedirs(here, exist_ok=True)
    if hers and "." not in sys.argv[2]:
        sys.exit("a name and what is worn, as in mine.day")
    pack(sys.argv[1], sys.argv[2], here, net_for_skirt=not hers)
    if hers:
        describe(sys.argv[2], here)
