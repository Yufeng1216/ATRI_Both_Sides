"""Her files as arrays. The layout is that of home/page/resident_body.js: the length of a header, the header (JSON), then plain numbers."""
import json
import os
import struct

import numpy as np

FOLDER = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "home", "page", "residents")
PICTURE = 2048  # points of her picture on a side: she is some hundred pixels tall here (4096 in Home)


def path(name):
    return os.path.join(FOLDER, name)


def there():
    """Whether her model is on this computer (it is not in the repository: ASSETS.md)."""
    return all(os.path.isfile(path(f"atri.{n}")) for n in ("closet.json", "faces.bin", "moves.bin")) and bool(closet())


def closet():
    """{id: what it is called}, in the order of home/her_closet.json; only what is there."""
    try:
        with open(os.path.join(FOLDER, "..", "..", "her_closet.json"), encoding="utf-8") as f:
            return {o["id"]: o for o in json.load(f) if os.path.isfile(path(f"atri.{o['id']}.bin"))}
    except (OSError, ValueError):
        return {}


def _open(name):
    with open(path(name), "rb") as f:
        raw = f.read()
    n = struct.unpack_from("<I", raw)[0]
    return json.loads(raw[4:4 + n]), raw, 4 + n


class Part:
    """A mesh: pos, nor (n, 3), uv (n, 2), bone, much (n, 4), tri; looks: {name: (which points, how far)}."""


class Dress:
    """All of her in one set of clothes."""

    def __init__(self, name):
        head, raw, at = _open(f"atri.{name}.bin")
        get = lambda kind, where: np.frombuffer(raw, kind, where[1], at + where[0])  # noqa: E731
        self.name, self.tall = name, head["tall"]
        self.bones = [b[0] for b in head["bones"]]
        self.up = [b[1] for b in head["bones"]]
        self.at = np.array([b[2] for b in head["bones"]], np.float64)
        self.human = {b[3]: i for i, b in enumerate(head["bones"]) if b[3]}
        self.sway, self.balls = head["sway"], head["balls"]
        self.parts = []
        for p in head["parts"]:
            part, wide = Part(), np.uint16 if p["wide"] == 2 else np.uint32
            part.name = p["name"]
            part.pos = (get(np.uint16, p["pos"]).reshape(-1, 3) * (head["span"] / 65535) + np.array(head["low"])).astype(np.float32)
            part.nor = get(np.int8, p["nor"]).reshape(-1, 3)
            part.uv = get(np.uint16, p["uv"]).reshape(-1, 2)
            part.bone = get(np.uint16 if head.get("many") or head.get("keep") else np.uint8, p["bone"]).reshape(-1, 4).astype(np.uint16)
            part.much = get(np.uint8, p["much"]).reshape(-1, 4)
            part.tri = get(wide, p["tri"]).astype(np.uint32)
            part.looks = {k: (get(wide, a).astype(np.int64), get(np.float32, b).reshape(-1, 3)) for k, (a, b) in p["moods"].items()}
            self.parts.append(part)
        self.picture = self._picture(name)

    @staticmethod
    def _picture(name):
        from PIL import Image
        with Image.open(path(f"atri.{name}.webp")) as im:
            im = im.convert("RGBA")
            if im.width > PICTURE:
                im = im.resize((PICTURE, PICTURE), Image.BOX)
            return np.asarray(im).copy()


def faces():
    """(points, {look: (which points, how far)}) for the face of whatever she wears."""
    head, raw, at = _open("atri.faces.bin")
    return head["points"], {k: (np.frombuffer(raw, np.uint16, a[1], at + a[0]).astype(np.int64),
                                np.frombuffer(raw, np.float32, b[1], at + b[0]).reshape(-1, 3)) for k, (a, b) in head["looks"].items()}


class Moves:
    """The recorded motions: for each picture of a clip how 17 bones are turned (x, y, z, w; in the world, not in their parent)."""

    def __init__(self):
        head, raw, at = _open("atri.moves.bin")
        self.bones, self.up = head["bones"], np.array(head["up"])
        self.clips = {int(k): v for k, v in head["clips"].items()}
        self.lists = head["moves"]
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
