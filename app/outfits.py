"""ATRI's outfits on the desktop: the four that come with the Live2D model, switched by its parameters; or, while she is there as her 3D
model, those in the list of that model (home/page/her/<id>.json, body3d/pack.py)."""
import motions

# The model draws each garment and the shoes from these parameters (0 = off, 30 = on).
GARMENT_PARAMS = {
    "sailor": {},                              # 水手服, the default
    "camisole": {"Param18": 30, "Param9": 30},  # 睡衣: camisole + pumpkin shorts
    "swimsuit": {"Param17": 30},               # 泳装
}
SHOE_PARAMS = {None: {}, "sandals": {"Param19": 30}, "loafers": {"Param20": 30}}
ALL_OUTFIT_PARAMS = ("Param17", "Param18", "Param9", "Param19", "Param20")

OUTFITS = {
    "水手服": dict(hint="平时穿的白色水手服", garment="sailor"),
    "上学水手服": dict(hint="水手服配小皮鞋", garment="sailor", shoes="loafers"),
    "睡衣": dict(hint="吊带睡裙和南瓜裤（晚上、要睡觉）", garment="camisole"),
    "泳装": dict(hint="泳装和凉鞋（夏天、想着去海边的时候）", garment="swimsuit", shoes="sandals"),
}
# Names used by earlier versions (saved in data/state.json) or by the model out of habit.
ALIASES = {"白色泳装": "泳装", "粉色睡衣": "睡衣", "星空睡衣": "睡衣"}
DEFAULT_OUTFIT = "泳装"
NIGHT_OUTFIT = "睡衣"
KEYS = {"live2d": ("outfit", "day_outfit"), "3d": ("outfit3d", "day_outfit3d")}  # where state.json keeps what she wears now, and by day
_solid = {}  # {name: what it is}, read once


def hangs():
    """{name: {hint, ...}}: what she can put on as she is now. For the 3D form the model's own file is the only list: `when` is what she is told
    about a piece, `also` are other names for it, and the first one that is not for the night is what she wears every day."""
    if motions.form() != "3d":
        return OUTFITS
    if not _solid:
        from body3d import pack
        for i, o in pack.closet().items():
            _solid[o["name"]] = dict(hint="、".join(o["when"]), id=i, sleeps="睡觉" in o["when"], also=o.get("also", []))
    return _solid


FEW = 12  # so many are looked through in one list
OCCASIONS = {"睡觉": "睡衣和家居", "保暖": "冬装和节日", "周末": "裙装和礼服", "跑步": "运动和轻装"}  # first word of `when` → what that part of the cupboard is called


def shelves():
    """[(what it is called, [names])]: a full cupboard by occasion, in the order of the list; a small one is a single shelf without a name."""
    have = hangs()
    if len(have) <= FEW:
        return [("", list(have))]
    out = {}
    for name, o in have.items():
        first = o["hint"].split("、")[0] or "其他"
        out.setdefault(OCCASIONS.get(first, first), []).append(name)
    return list(out.items())


def worn(state):
    """What she has on, from her saved settings."""
    return state.get(KEYS[motions.form()][0], "")


def named(name):
    """The outfit that is meant, by its name here; "" if there is none."""
    have = hangs()
    if name in have:
        return name
    name = ALIASES.get(name, name)
    return name if name in have else next((n for n, o in have.items() if name in o.get("also", ())), "") or next((n for n in have if name and (name in n or n in name)), "")


def everyday():
    return DEFAULT_OUTFIT if motions.form() != "3d" else next((n for n, o in hangs().items() if not o["sleeps"]), "")


def for_night():
    return NIGHT_OUTFIT if motions.form() != "3d" else next((n for n, o in hangs().items() if o["sleeps"]), everyday())


def is_for_night(name):
    o = hangs().get(name) or {}
    return bool(o.get("sleeps")) or o.get("garment") == "camisole"


def outfit_params(name):
    """Absolute values for every garment/shoe parameter (the others reset to 0)."""
    o = OUTFITS.get(name, OUTFITS[DEFAULT_OUTFIT])
    params = {pid: 0.0 for pid in ALL_OUTFIT_PARAMS}
    params.update(GARMENT_PARAMS[o["garment"]])
    params.update(SHOE_PARAMS[o.get("shoes")])
    return params


class OutfitRenderer:
    """Keeps the current outfit and draws the model with it. Call from inside paintGL."""

    def __init__(self):
        self.name = DEFAULT_OUTFIT

    def set_outfit(self, name):
        if name in OUTFITS:
            self.name = name

    def apply_params(self, model):
        """Garment / shoes parameters. Call after model.Update()."""
        for pid, value in outfit_params(self.name).items():
            model.SetParameterValue(pid, value)

    def paint(self, widget, model, clear):
        clear()
        model.Draw()
