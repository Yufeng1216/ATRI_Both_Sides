"""Her files as arrays. Which model it is stands in home/page/her/which.json (home/page/her/说明.md): the first one whose files are there.
The layout is that of home/page/resident_body.js: the length of a header, the header (JSON), then plain numbers."""
import json
import os
import struct

import numpy as np

FOLDER = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "home", "page", "her")
PICTURE = 2048  # points of her picture on a side: she is some hundred pixels tall here (4096 in Home)
HEIGHT = 1.1477  # metres from her soles to the top of her head in here: whoever is taller or smaller in their files is brought to it
_model = None
_tall = {}


def path(name):
    return os.path.join(FOLDER, name)


def _read(name):
    with open(path(name), encoding="utf-8") as f:
        return json.load(f)


def models():
    """[what stands in <id>.json, with its id] of the models whose files are here, in the order of which.json."""
    out = []
    try:
        order = _read("which.json")
    except (OSError, ValueError):
        order = []
    for i in order:
        try:
            info = {**_read(i + ".json"), "id": i}
        except (OSError, ValueError):
            continue
        info["wardrobe"] = [o for o in info["wardrobe"] if os.path.isfile(path(f"{i}.{o['id']}.bin"))]
        if info["wardrobe"] and os.path.isfile(path(info.get("moves", i) + ".moves.bin")):
            out.append(info)
    return out


def model():
    """The one she is, looked up once; None if there is none."""
    global _model
    if _model is None:
        _model = (models() or [False])[0]
    return _model or None


def there():
    return bool(model())


def closet():
    """{id: what it is called and good for} of her clothes, in the order they stand in her file."""
    return {o["id"]: o for o in model()["wardrobe"]} if there() else {}


def _open(what, whose="", who=""):
    """who: somebody else, out of the folder of those who live in Home (friends.py)"""
    with open(_theirs(who, what, "bin") if who else path(f"{whose or model()['id']}.{what}.bin"), "rb") as f:
        raw = f.read()
    n = struct.unpack_from("<I", raw)[0]
    return json.loads(raw[4:4 + n]), raw, 4 + n


def _theirs(who, what, end):
    return os.path.join(os.path.dirname(FOLDER), "residents", f"{who}.{what}.{end}" if what else f"{who}.{end}")


def _grown(who=""):
    if who:  # everybody is as tall as she in here; how tall beside her, draw.py is told
        if who not in _tall:
            _tall[who] = _open("", who=who)[0]["tall"]
        return HEIGHT / _tall[who]
    k = HEIGHT / model().get("tall", HEIGHT)
    return 1.0 if abs(k - 1) < 0.02 else k


class Part:
    """A mesh: pos, nor (n, 3), uv (n, 2), col (n, 3; white where the picture says it all), bone, much (n, 4), tri; looks: {name: (which points, how far)}."""


class Dress:
    """All of her in one set of clothes."""

    def __init__(self, name, who=""):
        head, raw, at = _open(name, who=who)
        get = lambda kind, where: np.frombuffer(raw, kind, where[1], at + where[0])  # noqa: E731
        k = _grown(who)
        self.name, self.tall = name, head["tall"] * k
        self.bones = [b[0] for b in head["bones"]]
        self.up = [b[1] for b in head["bones"]]
        self.at = np.array([b[2] for b in head["bones"]], np.float64) * k
        self.human = {b[3]: i for i, b in enumerate(head["bones"]) if b[3]}
        self.up[self.human["hips"]] = -1  # some models have a bone or two of no use over them
        self.sway, self.balls = head.get("sway") or [], [[b, [v * k for v in p], r * k] for b, p, r in head.get("balls") or []]
        self.parts = []
        for p in head["parts"]:
            part, wide = Part(), np.uint16 if p["wide"] == 2 else np.uint32
            part.name = p["name"]
            part.pos = ((get(np.uint16, p["pos"]).reshape(-1, 3) * (head["span"] / 65535) + np.array(head["low"])) * k).astype(np.float32)
            part.nor = get(np.int8, p["nor"]).reshape(-1, 3)
            part.uv = get(np.uint16, p["uv"]).reshape(-1, 2)
            part.col = get(np.uint8, p["col"]).reshape(-1, 3) if "col" in p else np.full((len(part.pos), 3), 255, np.uint8)
            part.bone = get(np.uint16 if head.get("many") or head.get("keep") else np.uint8, p["bone"]).reshape(-1, 4).astype(np.uint16)
            part.much = get(np.uint8, p["much"]).reshape(-1, 4)
            part.tri = get(wide, p["tri"]).astype(np.uint32)
            part.looks = {n: (get(wide, a).astype(np.int64), get(np.float32, b).reshape(-1, 3) * np.float32(k)) for n, (a, b) in p["moods"].items()}
            self.parts.append(part)
        self.picture = self._picture(_theirs(who, name, "webp")) if who else self._picture(path(f"{model()['id']}.{name}.webp"))

    @staticmethod
    def _picture(file):
        from PIL import Image
        with Image.open(file) as im:
            im = im.convert("RGBA")
            if im.width > PICTURE:
                im = im.resize((PICTURE, PICTURE), Image.BOX)
            return np.asarray(im).copy()


def faces(who=""):
    """(points, {look: (which points, how far)}) for the face of whatever she wears; None: the looks that are in the clothes are all."""
    if not who and not os.path.isfile(path(model()["id"] + ".faces.bin")):
        return None
    head, raw, at = _open("faces", who=who)
    k = np.float32(_grown(who))
    return head["points"], {n: (np.frombuffer(raw, np.uint16, a[1], at + a[0]).astype(np.int64),
                                np.frombuffer(raw, np.float32, b[1], at + b[0]).reshape(-1, 3) * k) for n, (a, b) in head["looks"].items()}


class Moves:
    """The recorded motions: for each picture of a clip how 17 bones are turned (x, y, z, w; in the world, not in their parent)."""

    def __init__(self):
        head, raw, at = _open("moves", model().get("moves"))
        self.bones, self.up = head["bones"], np.array(head["up"])
        self.clips = {str(k): v for k, v in head["clips"].items()}
        self._q = np.frombuffer(raw, np.int16, -1, at)

    def secs(self, clip):
        c = self.clips[clip]
        return (c["k"] - 1) / c["f"]

    def pose(self, clip, t, loop=True):
        """(turns in the world (17, 4), height of the hips as a share of how high they are at rest) t seconds into it."""
        c = self.clips[clip]
        long = c["k"] - 1
        x = t * c["f"]
        x = x % long if loop else min(x, long - 1e-3)
        i, n = int(x), len(self.bones)
        both = self._q[c["at"] + i * n * 4:c["at"] + (i + 2) * n * 4].reshape(2, n, 4).astype(np.float64)
        a, b = both
        b = np.where((a * b).sum(1, keepdims=True) < 0, -b, b)
        q = a + (b - a) * (x - i)
        return q / np.linalg.norm(q, axis=1, keepdims=True), c["h"][i] + (c["h"][i + 1] - c["h"][i]) * (x - i)
