"""ATRI's outfits: the four that come with the Live2D model, switched by its parameters."""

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
