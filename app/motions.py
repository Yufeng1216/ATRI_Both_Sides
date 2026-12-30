"""ATRI's expression and action library, plus the per-frame animator.

Tag design follows what other LLM-driven Live2D projects do (Open-LLM-VTuber's inline
[keyword] tags, AIRI's emotion -> motion mapping), split into two kinds:

* Expressions: a facial state that lasts until the next expression (or fades to calm).
* Actions:     a one-shot procedural animation of a few seconds (nod, hop, pillow...).

Everything here is pure Python (no OpenGL), so it can be tested without a GPU.
Values are written with short semantic keys and converted to this model's parameters.
"""

import math
import random
import re

# ---------------------------------------------------------------- calibration
# Directions, checked on close-up renders of this model (flip a sign if you swap models).
MOUTH_SIGN = 1        # +: "mouth" > 0 is a smile (ParamMouthForm 0 = wide smile, -1 = small pout; default -0.5)
BROW_ANGLE_SIGN = 1   # her brows are hidden under the bangs, so brow keys barely show on this model
PUPIL_SIGN = 1        # +: "pupil" > 0 dilates the pupils (Param32-35 +30 = larger, -30 = smaller)

_BOTH = {
    "open": ("ParamEyeLOpen", "ParamEyeROpen"),
    "smile": ("ParamEyeLSmile", "ParamEyeRSmile"),
    "browY": ("ParamBrowLY", "ParamBrowRY"),
    "browForm": ("ParamBrowLForm", "ParamBrowRForm"),
    "browAngle": ("ParamBrowLAngle", "ParamBrowRAngle"),
    "pupil": ("Param32", "Param33", "Param34", "Param35"),
    "ahoge": ("Param8", "Param11"),
    "legL": ("Param23", "Param24"),   # left leg (thigh + lower leg), +30 swings it inward
    "legR": ("Param25", "Param26"),   # right leg
}
_ONE = {
    "ax": "ParamAngleX", "ay": "ParamAngleY", "az": "ParamAngleZ",
    "bx": "ParamBodyAngleX", "by": "ParamBodyAngleY", "bz": "ParamBodyAngleZ",
    "ex": "ParamEyeBallX", "ey": "ParamEyeBallY",
    "openL": "ParamEyeLOpen", "openR": "ParamEyeROpen",
    "smileR": "ParamEyeRSmile",
    "browYL": "ParamBrowLY", "browYR": "ParamBrowRY",
    "mopen": "ParamMouthOpenY", "cheek": "ParamCheek",
    "nohl": "Param21",    # 高光消失  eye highlights off (0..30)
    "dim": "Param10",     # 暗淡      darker face (0..30)
    "white": "Param22",   # 白眼      eyes rolled back (0..30)
    "pillow": "Param39",  # 枕头      +30 YES side, -30 NO side
    "bird": "Param37",    # 鸟        (0..30)
    "crab": "Param38",    # kani      (0..30)
    "thighL": "Param23", "shinL": "Param24", "thighR": "Param25", "shinR": "Param26",
}
_SCALE = {"mouth": 0.5 * MOUTH_SIGN, "browAngle": BROW_ANGLE_SIGN, "pupil": PUPIL_SIGN}


def to_params(semantic):
    """Convert {"mouth": 0.8, "ax": 10, ...} to {"ParamMouthForm": 0.4, "ParamAngleX": 10, ...}."""
    out = {}
    for key, value in semantic.items():
        if key.startswith("_"):
            continue
        value *= _SCALE.get(key, 1.0)
        if key == "mouth":
            ids = ("ParamMouthForm",)
        elif key in _BOTH:
            ids = _BOTH[key]
        elif key in _ONE:
            ids = (_ONE[key],)
        else:
            ids = (key,)  # raw parameter id
        for pid in ids:
            out[pid] = out.get(pid, 0.0) + value
    return out


# ---------------------------------------------------------------- expressions
# name: (hint for the model, semantic offsets, optional flourish action)
EXPRESSIONS = {
    "平静": ("普通状态", {}, None),
    "微笑": ("轻轻笑", {"smile": 0.4, "mouth": 0.6}, None),
    "开心": ("高兴", {"smile": 1.0, "mouth": 1.0, "cheek": 0.3, "browY": 0.3}, "呆毛摇"),
    "大笑": ("笑得很开心", {"smile": 1.0, "mouth": 1.0, "mopen": 0.5, "cheek": 0.4, "browY": 0.5, "ay": 4}, "蹦跳"),
    "温柔": ("温柔、关心", {"smile": 0.6, "mouth": 0.5, "open": -0.15, "az": 4}, None),
    "得意": ("骄傲、高性能", {"smile": 0.5, "open": -0.25, "mouth": 0.8, "ay": 8, "browY": 0.3, "browAngle": 0.3}, "挺胸"),
    "坏笑": ("调皮、捉弄人", {"smile": 0.3, "open": -0.3, "mouth": 0.7, "browYL": 0.5, "browYR": -0.2, "az": -5}, None),
    "害羞": ("被夸、脸红", {"cheek": 1.0, "smile": 0.5, "mouth": 0.3, "ay": -8, "az": 6, "ey": -0.4}, "扭捏"),
    "心动": ("心跳加速、喜欢", {"cheek": 1.0, "smile": 0.3, "mouth": 0.5, "pupil": 10, "browY": 0.2}, "心跳"),
    "撒娇": ("黏人、求关注", {"cheek": 0.6, "smile": 0.6, "mouth": 0.4, "browY": -0.2, "browAngle": -0.4, "az": 10}, "蹭蹭"),
    "期待": ("盼望、兴奋", {"pupil": 8, "browY": 0.6, "mouth": 0.6, "ay": 5}, None),
    "好奇": ("感兴趣", {"browY": 0.5, "az": 10, "ax": 6, "ex": 0.3, "mouth": 0.2, "pupil": 5}, "歪头"),
    "疑惑": ("不明白", {"browYL": 0.6, "browYR": -0.3, "browForm": -0.3, "az": -12, "mouth": -0.2}, "歪头"),
    "思考": ("想一想", {"az": 10, "ax": -10, "ex": 0.6, "ey": 0.6, "browY": 0.3, "mouth": -0.2, "open": -0.15}, None),
    "惊讶": ("意外", {"browY": 1.0, "mopen": 0.4, "pupil": -8, "ay": 6}, "惊吓"),
    "震惊": ("非常吃惊", {"browY": 1.0, "mopen": 0.7, "pupil": -15, "ay": 8, "by": -4}, "跳起来"),
    "害怕": ("恐惧、不安", {"browY": 0.6, "browAngle": -0.6, "browForm": -0.6, "mouth": -0.6, "mopen": 0.15,
                         "pupil": -12, "ay": -6}, "发抖"),
    "紧张": ("慌张、不知所措", {"browAngle": -0.5, "browForm": -0.4, "mouth": -0.3, "ex": 0.4, "cheek": 0.3}, None),
    "委屈": ("被凶、受委屈", {"browY": -0.3, "browAngle": -0.8, "browForm": -0.8, "mouth": -0.8, "open": -0.2,
                           "cheek": 0.4, "ay": -8, "ey": -0.3}, None),
    "难过": ("伤心", {"browY": -0.6, "browForm": -1.0, "mouth": -1.0, "open": -0.3, "ay": -12}, "叹气"),
    "哭泣": ("哭了", {"browY": -0.8, "browForm": -1.0, "browAngle": -0.8, "mouth": -1.0, "mopen": 0.25,
                    "open": -0.65, "ay": -14, "cheek": 0.5}, "发抖"),
    "失落": ("被冷落、没精神", {"browY": -0.4, "mouth": -0.6, "open": -0.4, "ay": -16, "ey": -0.6, "dim": 8}, "叹气"),
    "生气": ("生气", {"browForm": -1.0, "browAngle": 0.8, "mouth": -0.8, "cheek": 0.6, "ax": -8}, "摇头"),
    "气鼓鼓": ("鼓起脸、不满", {"cheek": 0.9, "mouth": -0.7, "browForm": -0.6, "browAngle": 0.5, "az": -6}, None),
    "吃醋": ("嫉妒", {"cheek": 0.5, "mouth": -0.6, "browAngle": 0.4, "open": -0.3, "ex": 0.6, "ax": -10}, "偷看"),
    "嫌弃": ("嫌弃、不屑", {"open": -0.4, "mouth": -0.8, "browYL": 0.3, "browYR": -0.3, "ay": 6, "ax": -8,
                         "bx": -3}, None),
    "无语": ("半眼、无奈", {"open": -0.45, "mouth": -0.4, "browY": -0.2, "browForm": -0.3}, None),
    "困倦": ("困了", {"open": -0.6, "mouth": -0.2, "browY": -0.3, "az": 8, "ay": -6}, "打哈欠"),
    "认真": ("严肃、专注", {"browForm": -0.4, "browY": -0.1, "mouth": -0.3, "open": -0.05, "ay": -2}, None),
    "病娇": ("占有欲爆发（慎用）", {"nohl": 30, "smile": 0.5, "mouth": 0.7, "az": 12, "ay": -6, "cheek": 0.6}, None),
    "黑化": ("被抛弃感、阴沉（慎用）", {"nohl": 30, "dim": 18, "mouth": -0.2, "open": -0.2, "ay": -10,
                                 "browForm": -0.5}, None),
}


# ---------------------------------------------------------------- actions
def _ease(x):
    x = max(0.0, min(1.0, x))
    return 0.5 - 0.5 * math.cos(math.pi * x)


def env(t, d, a=0.15, r=0.25):
    """Attack/release envelope: 0 -> 1 over `a` seconds, back to 0 over the last `r` seconds."""
    if t < 0 or t > d:
        return 0.0
    up = _ease(t / a) if a > 0 else 1.0
    down = _ease((d - t) / r) if r > 0 else 1.0
    return min(up, down)


def bump(t, start, end):
    """Smooth 0 -> 1 -> 0 between start and end."""
    if t <= start or t >= end:
        return 0.0
    return math.sin(math.pi * (t - start) / (end - start))


def osc(t, hz, phase=0.0):
    return math.sin(2 * math.pi * hz * t + phase)


def _hold(values, a=0.25, r=0.35):
    """Action that eases into `values`, holds, then eases out."""
    return lambda t, d: {k: v * env(t, d, a, r) for k, v in values.items()}


def _with(base, extra):
    def fn(t, d):
        out = base(t, d)
        for k, v in extra(t, d).items():
            out[k] = out.get(k, 0.0) + v
        return out
    return fn


# name: (hint, duration seconds, fn(t, d) -> semantic offsets)
ACTIONS = {
    # --- head ---
    "点头": ("同意、嗯嗯", 1.3, lambda t, d: {"ay": -12 * abs(osc(t, 1.6)) * env(t, d, 0.05, 0.2), "by": -2 * abs(osc(t, 1.6))}),
    "摇头": ("不要、否认", 1.4, lambda t, d: {"ax": 16 * osc(t, 2.2) * env(t, d, 0.1, 0.3), "browForm": -0.3 * env(t, d)}),
    "歪头": ("疑问、卖萌", 2.0, _hold({"az": 14, "ex": 0.3, "browYL": 0.3})),
    "低头": ("不好意思、沮丧", 2.5, _hold({"ay": -18, "ey": -0.6})),
    "抬头": ("看天、想事情", 2.2, _hold({"ay": 15, "ey": 0.7})),
    "东张西望": ("找东西、好奇", 3.2, lambda t, d: {"ax": 20 * osc(t, 0.5) * env(t, d, 0.3, 0.5),
                                              "ex": 0.8 * osc(t, 0.5, 0.4) * env(t, d, 0.3, 0.5)}),
    "偷看": ("偷偷瞄主人", 2.4, _hold({"ax": -15, "ex": 0.9, "ay": -4})),
    "鞠躬": ("道歉、感谢", 1.8, _hold({"ay": -22, "by": -8, "open": -0.5}, 0.4, 0.5)),
    "挺胸": ("骄傲、我可是高性能的", 1.8, lambda t, d: {"ay": 10 * env(t, d), "by": 5 * env(t, d),
                                                "smile": 0.5 * env(t, d), "_dy": 0.02 * bump(t, 0.1, 0.5)}),
    # --- eyes ---
    "眨眼": ("wink、俏皮", 0.9, lambda t, d: {"openR": -1.0 * bump(t, 0.1, 0.7), "smileR": 0.6 * bump(t, 0.1, 0.7),
                                         "mouth": 0.6 * env(t, d), "az": -5 * env(t, d)}),
    "闭眼": ("闭上眼睛、享受", 2.0, _hold({"open": -1.0, "smile": 0.3}, 0.2, 0.3)),
    "翻白眼": ("无语到极点", 1.6, _hold({"white": 30, "ay": 6}, 0.1, 0.3)),
    "晕": ("晕乎乎、头晕", 2.5, lambda t, d: {"white": 30 * env(t, d, 0.1, 0.3),
                                         "ax": 10 * osc(t, 1.2) * env(t, d), "az": 10 * osc(t, 1.2, math.pi / 2) * env(t, d)}),
    # --- body ---
    "蹦跳": ("开心地蹦两下", 1.4, lambda t, d: {"_dy": 0.04 * abs(osc(t, 1.45)) * env(t, d, 0.02, 0.1),
                                         "smile": 0.5 * env(t, d)}),
    "跳起来": ("吓一大跳、超兴奋", 0.8, lambda t, d: {"_dy": 0.06 * bump(t, 0.0, 0.8), "browY": 1.0 * env(t, d, 0.05, 0.3)}),
    "摇摆": ("哼歌、心情好", 3.0, lambda t, d: {"bz": 6 * osc(t, 0.8) * env(t, d, 0.3, 0.5),
                                          "az": 8 * osc(t, 0.8) * env(t, d, 0.3, 0.5)}),
    "扭捏": ("害羞地扭来扭去", 2.5, lambda t, d: {"bx": 5 * osc(t, 1.2) * env(t, d), "ay": -8 * env(t, d),
                                            "cheek": 0.5 * env(t, d), "ey": -0.5 * env(t, d)}),
    "凑近": ("靠近主人", 2.0, lambda t, d: {"_scale": 0.08 * env(t, d, 0.4, 0.5), "ay": 5 * env(t, d)}),
    "后退": ("被吓到、躲开", 1.8, lambda t, d: {"_scale": -0.06 * env(t, d, 0.2, 0.5), "by": -6 * env(t, d)}),
    "发抖": ("害怕、冷", 1.5, lambda t, d: {"ax": 3 * osc(t, 9) * env(t, d, 0.05, 0.2),
                                       "bx": 2 * osc(t, 9, 1.0) * env(t, d, 0.05, 0.2)}),
    "惊吓": ("被吓一跳", 0.8, lambda t, d: {"_dy": 0.05 * bump(t, 0.0, 0.4), "pupil": -12 * env(t, d, 0.05, 0.3),
                                       "browY": 1.0 * env(t, d, 0.05, 0.3)}),
    "心跳": ("心怦怦跳", 1.6, lambda t, d: {"_scale": 0.03 * (bump(t, 0.1, 0.4) + bump(t, 0.5, 0.8)),
                                        "cheek": 1.0 * env(t, d)}),
    "蹭蹭": ("撒娇地蹭主人", 2.5, lambda t, d: {"az": 10 * osc(t, 1.0) * env(t, d), "smile": 0.8 * env(t, d),
                                           "cheek": 0.5 * env(t, d), "open": -0.5 * env(t, d)}),
    "叹气": ("唉……", 2.0, lambda t, d: {"ay": -10 * env(t, d), "open": -0.5 * env(t, d), "by": -3 * env(t, d),
                                     "mopen": 0.3 * bump(t, 0.2, 0.9)}),
    "打哈欠": ("困了", 2.4, lambda t, d: {"mopen": 0.9 * bump(t, 0.2, 1.8), "open": -0.9 * bump(t, 0.2, 1.8),
                                      "ay": 8 * bump(t, 0.2, 1.8), "az": 6 * env(t, d)}),
    "伸懒腰": ("刚睡醒、放松", 2.6, lambda t, d: {"by": -8 * env(t, d, 0.5, 0.6), "ay": 12 * env(t, d, 0.5, 0.6),
                                          "open": -1.0 * env(t, d, 0.5, 0.6), "mopen": 0.3 * bump(t, 0.4, 2.0),
                                          "_dy": 0.02 * env(t, d, 0.5, 0.6)}),
    "睡着": ("睡着了 zzZ", 6.0, lambda t, d: {"open": -1.0 * env(t, d, 1.0, 0.8), "ay": -15 * env(t, d, 1.5, 0.8),
                                          "az": 10 * env(t, d, 1.5, 0.8), "bz": 3 * env(t, d, 1.5, 0.8)}),
    "呆毛摇": ("呆毛一抖一抖", 1.5, lambda t, d: {"ahoge": 30 * osc(t, 3.0) * env(t, d, 0.1, 0.4)}),
    # --- legs ---
    "晃腿": ("开心地晃着小腿", 3.0, lambda t, d: {"legL": 26 * osc(t, 1.2) * env(t, d, 0.3, 0.4),
                                            "legR": 26 * osc(t, 1.2, math.pi) * env(t, d, 0.3, 0.4),
                                            "bz": 2.5 * osc(t, 1.2) * env(t, d, 0.3, 0.4),
                                            "_dy": 0.006 * abs(osc(t, 1.2)) * env(t, d, 0.3, 0.4)}),
    "踢腿": ("轻轻踢一下（调皮、不满）", 0.9, lambda t, d: {"thighR": 30 * bump(t, 0.05, 0.6),
                                                 "shinR": 30 * bump(t, 0.1, 0.7), "bz": -4 * bump(t, 0.05, 0.6),
                                                 "az": -6 * bump(t, 0.05, 0.6), "_dy": 0.01 * bump(t, 0.05, 0.6)}),
    "跺脚": ("气得跺脚", 1.3, lambda t, d: {"legR": 30 * (bump(t, 0.0, 0.35) + bump(t, 0.6, 0.95)),
                                       "_dy": -0.008 * (bump(t, 0.3, 0.45) + bump(t, 0.9, 1.05)),
                                       "browForm": -0.6 * env(t, d)}),
    "踮脚": ("踮起脚尖（期待、够东西）", 2.0, lambda t, d: {"_dy": 0.018 * env(t, d, 0.3, 0.4),
                                               "legL": 12 * env(t, d), "legR": 12 * env(t, d), "ay": 6 * env(t, d)}),
    "并腿": ("害羞地并拢膝盖", 2.4, lambda t, d: {"legL": 28 * env(t, d, 0.3, 0.5), "legR": 28 * env(t, d, 0.3, 0.5),
                                            "cheek": 0.5 * env(t, d), "ay": -5 * env(t, d),
                                            "bx": 3 * osc(t, 1.5) * env(t, d), "_dy": -0.006 * env(t, d)}),
    "踏步": ("原地小碎步（着急、兴奋）", 2.0, lambda t, d: {"legL": 28 * max(0.0, osc(t, 2.5)) * env(t, d, 0.1, 0.3),
                                                "legR": 28 * max(0.0, -osc(t, 2.5)) * env(t, d, 0.1, 0.3),
                                                "_dy": 0.008 * abs(osc(t, 5.0)) * env(t, d, 0.1, 0.3)}),
    "单脚站": ("单脚站着保持平衡", 2.6, lambda t, d: {"legR": 30 * env(t, d, 0.3, 0.4),
                                            "bz": 3 * osc(t, 0.9) * env(t, d), "az": 4 * osc(t, 0.9) * env(t, d)}),
    "抖腿": ("无聊、紧张地抖腿", 2.0, lambda t, d: {"thighL": 10 * osc(t, 5.0) * env(t, d, 0.1, 0.2)}),
    # --- props from the model ---
    "YES枕头": ("举起 YES 枕头（答应、愿意）", 3.5, _with(_hold({"pillow": 30}, 0.3, 0.4),
                                              lambda t, d: {"ay": -6 * abs(osc(t, 1.2)) * env(t, d)})),
    "NO枕头": ("举起 NO 枕头（拒绝、不行）", 3.5, _with(_hold({"pillow": -30}, 0.3, 0.4),
                                             lambda t, d: {"ax": 8 * osc(t, 1.5) * env(t, d)})),
    "小鸟": ("一只小鸟飞来", 4.0, _hold({"bird": 30, "ey": 0.6, "ay": 8, "smile": 0.5}, 0.3, 0.5)),
    "螃蟹": ("一只螃蟹出现", 4.0, _hold({"crab": 30, "ey": -0.6, "ay": -6, "browY": 0.5}, 0.3, 0.5)),
    # --- outfit toggles (handled specially, last until changed) ---
    "换睡衣": ("换上睡衣（晚上、要睡觉）", 0.0, None),
    "换回衣服": ("换回平时的衣服", 0.0, None),
}

# ---------------------------------------------------------------- the two forms
# She is on the screen as a Live2D picture or as her 3D model (gui.py: 样子). They share the faces above; what she can do differs
# (3D: body3d/acts.py), and so does what she is told about it. A name only the other form has is carried out as the nearest thing here.
FORMS = {"live2d": "Live2D 形象", "3d": "3D 模型"}
_form = "live2d"
_INSTEAD = {"挥手": "摇摆", "双手挥手": "蹦跳", "招手": "凑近", "拍手": "蹦跳", "转圈": "摇摆", "跳舞": "摇摆", "拍手小跳": "蹦跳", "比心": "心跳", "捧脸": "心跳", "托腮": "歪头", "背手": "扭捏",
            "抱胳膊": "挺胸", "叉腰": "挺胸", "加油": "蹦跳", "挠头": "扭捏", "捂嘴": "惊吓", "指路": "偷看", "打电话": "歪头", "晚安": "闭眼", "坐下": "晃腿", "蹲下": "低头", "吃东西": "点头",
            "走走": "踏步", "跑过来": "踏步", "坐上窗口": "晃腿", "跳下来": "蹦跳", "去左边": "踏步", "去右边": "踏步", "去另一块屏幕": "踏步", "回原处": "踏步", "看看鼠标": "偷看", "戳戳窗口": "踏步", "和雪纺跳舞": "摇摆", "雪纺摸头": "扭捏", "雪纺击掌": "蹦跳", "和库库跳舞": "摇摆", "库库摸头": "扭捏", "库库击掌": "蹦跳",
            "坐着": "晃腿", "靠栏杆": "摇摆", "起身": "挺胸", "起床": "伸懒腰", "拿东西": "凑近", "按按钮": "点头", "浇花": "点头"}


def use(form):
    """Which body she has now; the 3D one's list is only read when it is asked for."""
    global _form
    _form = form if form in FORMS else "live2d"


def form():
    return _form


def actions():
    """{name: (hint, seconds, fn)} of the body she has now."""
    if _form == "3d":
        from body3d.acts import ACTIONS as theirs
        return theirs
    return ACTIONS


def grace(name):
    """How readily she does this one where there is a choice: in 3D rather the graceful than the rough."""
    if _form == "3d":
        from body3d.acts import grace as theirs
        return theirs(name)
    return 1.0


def can(name):
    """The action of that name, or what this body does for it; "" if neither has it."""
    if name in actions():
        return name
    if _form == "3d":
        from body3d.acts import INSTEAD
        return INSTEAD.get(name, "")
    return _INSTEAD.get(name, "")


# Outfit changes are handled by her window, not the animator.
OUTFIT_ACTIONS = {"换睡衣", "换回衣服"}
OUTFIT_TAG_PREFIX = "换装:"

ALIASES = {
    # expressions
    "高兴": "开心", "快乐": "开心", "愉快": "开心", "笑": "微笑", "笑笑": "微笑", "哈哈": "大笑", "爆笑": "大笑",
    "脸红": "害羞", "羞涩": "害羞", "不好意思": "害羞", "伤心": "难过", "悲伤": "难过", "哭": "哭泣", "大哭": "哭泣",
    "愤怒": "生气", "发怒": "生气", "不满": "气鼓鼓", "嘟嘴": "气鼓鼓", "鼓脸": "气鼓鼓", "嫉妒": "吃醋",
    "疑问": "疑惑", "困惑": "疑惑", "恐惧": "害怕", "吃惊": "惊讶", "惊喜": "惊讶", "困": "困倦", "困了": "困倦",
    "平常": "平静", "正常": "平静", "中性": "平静", "无奈": "无语", "傲娇": "得意", "骄傲": "得意", "自豪": "得意",
    "宠溺": "温柔", "关心": "温柔", "兴奋": "期待", "激动": "期待", "调皮": "坏笑", "坏坏": "坏笑", "专注": "认真",
    "严肃": "认真", "喜欢": "心动", "黏人": "撒娇", "可怜": "委屈", "沮丧": "失落", "担心": "紧张", "慌张": "紧张",
    # actions
    "跳": "蹦跳", "跳跳": "蹦跳", "蹦": "蹦跳", "晃": "摇摆", "摇晃": "摇摆", "抱抱": "蹭蹭", "蹭": "蹭蹭",
    "眨眼睛": "眨眼", "wink": "眨眼", "哈欠": "打哈欠", "睡觉": "睡着", "睡": "睡着", "YES": "YES枕头",
    "NO": "NO枕头", "yes": "YES枕头", "no": "NO枕头", "颤抖": "发抖", "嗯": "点头", "不": "摇头",
    "荡腿": "晃腿", "晃脚": "晃腿", "踢": "踢腿", "跺": "跺脚", "踮脚尖": "踮脚", "小碎步": "踏步", "金鸡独立": "单脚站",
    "招呼": "挥手", "打招呼": "挥手", "再见": "挥手", "拜拜": "挥手", "鼓掌": "拍手", "旋转": "转圈", "舞蹈": "跳舞", "爱心": "比心", "坐": "坐下", "蹲": "蹲下", "走路": "走走", "散步": "走走",
    "走一走": "走走", "跑": "跑过来", "跑步": "跑过来", "坐窗口": "坐上窗口", "坐窗口上": "坐上窗口", "坐到窗口上": "坐上窗口", "下来": "跳下来", "手背后": "背手", "双手叉腰": "叉腰", "抱臂": "抱胳膊",
}

def resolve_tag(tag):
    """Return ('expression'|'action', canonical name) or None.

    Outfit changes come back as ('action', '换装:<outfit>').
    """
    tag = tag.strip()
    for prefix in (OUTFIT_TAG_PREFIX, "换装：", "换衣服:", "换衣服："):
        if tag.startswith(prefix):
            import outfits
            name = outfits.named(tag[len(prefix):].strip())
            return ("action", OUTFIT_TAG_PREFIX + name) if name else None
    tag = ALIASES.get(tag, tag)
    if tag in EXPRESSIONS:
        return "expression", tag
    if can(tag):
        return "action", can(tag)
    import outfits
    worn = re.fullmatch(r"(?:换上|穿上|换成|换|穿)(.{2,})", tag)
    name = tag if tag in outfits.hangs() else outfits.named(worn[1]) if worn else ""  # clothes without the word before them
    if name:
        return "action", OUTFIT_TAG_PREFIX + name
    if _form == "3d":  # "叫雪纺来": a friend is to come, whatever words she has for it
        from body3d import acts, friends
        meant = friends.meant(tag)
        if meant and acts.visit(*meant):
            return "action", acts.visit(*meant)
    near = nearest(tag)
    return ("action", near) if near else None


def nearest(words):
    """The motion that comes nearest to what she said in her own words (the residents: home/page/motions.js), or ""."""
    if not re.fullmatch(r"[\u4e00-\u9fff]{3,12}", words):
        return ""
    pairs = lambda s: {s[i:i + 2] for i in range(len(s) - 1)}
    mine, best = pairs(words), ("", 0.0)
    for name, (what, *_) in actions().items():
        much = 2 * len(mine & pairs(name)) + len(mine & pairs(what)) + (2 if name in words else 0)
        if much > best[1]:
            best = (name, much)
    return best[0] if best[1] >= 2 else ""


UNTOLD = ("病娇", "黑化")  # faces that are there but no longer hers: understood if they come, never offered
# Ways to say it, for the prompt. Which of them she is shown depends on what she can do: a line with a tag that is in none of the lists is left out.
EXAMPLES = ("[惊讶][凑近]咦，窗外那是什么？[好奇]……像风筝。", "[吃醋][偷看]主人刚才在和谁聊天？[气鼓鼓]……那你也要陪我一次。", "[得意][挺胸]看吧，一次就成了！",
            "[期待][转圈]新换的袖子有点长，看得出来吗？", "[微笑][走走]坐久了，我活动一下。")
FITS = (("同意", ("点头",)), ("拒绝", ("摇头", "NO枕头")), ("困了", ("打哈欠",)))


def desk_only(name):
    """Whether that belongs to the desktop alone: her clothes there, going about on the screen, a friend who drops in. In Home none of it counts."""
    if name in OUTFIT_ACTIONS or name.startswith(OUTFIT_TAG_PREFIX):
        return True
    if _form != "3d":
        return False
    from body3d.acts import MOVED
    return name in MOVED


def prompt_section(away=False):
    """What she can show and wear, told from the lists of the body she has now: whatever is added to them is in here by itself.
    away: she is in Home, where she walks and dresses with her tool (features/home.py)."""
    from outfits import for_night, hangs, is_for_night
    have = {n: a for n, a in actions().items() if n not in OUTFIT_ACTIONS and not (away and desk_only(n))}  # (clothes are told once, from the cupboard)
    named = lambda table: "；".join(n if h == n else f"{n}={h}" for n, h in table)  # each once, with what it means
    exprs, acts = (named((n, h) for n, (h, _, _) in t.items() if n not in UNTOLD) for t in (EXPRESSIONS, have))
    outfits, night = named((n, o["hint"]) for n, o in hangs().items()), for_night()
    body = "是你的 3D 身体：有手有脚，能转身，能在屏幕上走动、坐到窗口上沿" if _form == "3d" else "是一个 Live2D 形象"
    looks = "你在小世界里用自己的身体说话，用方括号标签" if away else f"你在屏幕上的样子（桌面形态）{body}，用方括号标签"
    bed = f"（比如要睡觉了：[换装:{night}]）" if is_for_night(night) else ""
    clothes = "走路、坐车、拿东西、换衣服不写标签，用工具去做。" if away else f"换衣服：写 [换装:衣服名]。衣柜里现在有（名字=什么时候穿）：{outfits}。只从这里面选，只在主人让你换、或者场景很合适时才换{bed}。"
    fits = [(why, "或".join(f"[{n}]" for n in names if n in have)) for why, names in FITS]
    fits = "，".join(f"{why}→{tags}" for why, tags in fits if tags)
    manner = ""
    if _form == "3d":
        from body3d.acts import GRACEFUL, ROUGH
        nice, rough = ("、".join(n for n in names if n in have) for names in (GRACEFUL, ROUGH))
        manner = f"\n4. 你的举止像文静的淑女：意思差不多时，优先选{nice}这类文雅的动作；{rough}这类大大咧咧的，只在情绪真的很强烈、或主人要你做时才用。"
    examples = "\n".join(line for line in EXAMPLES if all(t in EXPRESSIONS or t in have for t in re.findall(r"\[([^\]]+)\]", line)))
    return f"""【表情与动作标签】
{looks}控制。标签不会被显示或念出来。下面是“名字=意思”，用的时候写成 [名字]。
表情（会一直保持，直到换另一个）：{exprs}
动作（做一次就结束）：{acts}
{clothes}
规则：
1. 每次回复的最开头必须先写一个表情标签。
2. 情绪变化时，在那句话前面换一个表情标签。每句话前最多 1 个动作标签，整段回复动作一般 1~3 个，要和说的话配合{f"（{fits}）" if fits else ""}。
3. 表情和动作都从上面列出的里面选。动作里实在没有合适的，才用自己的话写身体怎么动（三到十个字），会找列表里最接近的来做。{manner}
例子：
{examples}"""


# ---------------------------------------------------------------- from one action to the next
GLIDE = 0.45    # seconds from the pose she has to the next action, at least
TOGETHER = 0.1  # actions asked for in the same breath belong together and do not take each other's place


class Glide:
    """From the pose she had when something else began into that. What is left of the old pose keeps its speed for a moment, slows down and
    fades while the new one comes, so that she goes straight over: no jump, and not by way of standing straight."""
    RUN_OUT = 0.15  # seconds until the old movement has come to rest

    def __init__(self, was, before, dt, first, there, now):
        """was, before: the values now and dt seconds ago; first: those the new begins with; there: {key: seconds until it has its pose}."""
        self.start, self.keys = now, {}
        for k in set(was) | set(first):
            x, long = was.get(k, 0.0), max(GLIDE, there.get(k, 0.0))
            waits = abs(x) > 1e-3 and there.get(k, GLIDE) < GLIDE  # what comes quicker than the old goes comes in as that goes, not on top of it
            self.keys[k] = x - (0.0 if waits else first.get(k, 0.0)), (x - before.get(k, 0.0)) / dt if dt > 0 else 0.0, long, waits
        self.long = max([k[2] for k in self.keys.values()] or [0.0])

    def over(self, now):
        return now - self.start >= self.long

    def blend(self, new, now):
        """The values of the new, and with them what is left of the old."""
        t, out = max(0.0, now - self.start), dict(new)
        r = min(1.0, t / self.RUN_OUT)
        runs = self.RUN_OUT * r * (1 - r) ** 2
        for k, (x, v, long, waits) in self.keys.items():
            if t < long:
                s = t / long
                come = s * s * (3 - 2 * s)
                out[k] = x * (1 - come) + v * runs + new.get(k, 0.0) * (come if waits else 1.0)
        return out


def arrives(pose, long, most=1.2):
    """{key: seconds until an action has got there} for pose(t) → {key: how much}: the one before lets go of her in that time."""
    steps = [pose(i * 0.05) for i in range(int(min(long, most) / 0.05) + 1)]
    out = {}
    for k in {k for p in steps for k in p}:
        way = [abs(p.get(k, 0.0)) for p in steps]
        out[k] = next(i for i, v in enumerate(way) if v >= 0.85 * max(way)) * 0.05
    return out


# ---------------------------------------------------------------- animator
class Animator:
    """Combines the current expression, running actions and outfit into per-frame offsets.
    table: the actions it knows; words: the offsets stay in the short words above instead of Live2D's parameters."""

    def __init__(self, table=None, words=False):
        self.table = ACTIONS if table is None else table
        self.put = (lambda s: {k: v for k, v in s.items() if not k.startswith("_")}) if words else to_params
        self.expr_name = "平静"
        self.expr_target = {}
        self.expr_now = {}
        self.expr_until = 0.0
        self.actions = []  # [(name, start_time)]
        self.flourish = {}  # expression → what goes with it in this body, where that is not the one of the list
        self.along = set()  # those that go on beside whatever else she does
        self.glide, self.newest = None, None  # how she goes over into which action

    # --- control ---
    def set_expression(self, name, now, hold=12.0, flourish=True):
        if name not in EXPRESSIONS:
            return None
        changed = name != self.expr_name
        self.expr_name = name
        self.expr_target = self.put(EXPRESSIONS[name][1])
        self.expr_until = now + hold
        extra = self.flourish.get(name, EXPRESSIONS[name][2])
        if flourish and changed and extra and not self.actions and random.random() < 0.6:
            self.play(extra, now)
            return extra
        return None

    def play(self, name, now, along=False):
        """It takes the place of what she is doing, from the pose she has. along: it goes on beside the others."""
        if name not in self.table or self.table[name][2] is None:
            return
        old = [(n, s) for n, s in self.actions if n == name or not along and n not in self.along and now - s >= TOGETHER]
        if old or self.glide:
            was, before = (self._gliding(old, t) for t in (now, now - 1 / 60))
            self.glide = Glide(was, before, 1 / 60, self._pose(name, 0.0), arrives(lambda t: self._pose(name, t), self.table[name][1]), now)
            self.newest = name, now
        self.along = self.along | {name} if along else self.along - {name}
        self.actions = [a for a in self.actions if a not in old] + [(name, now)]

    def busy(self, now):
        return any(now - s < self.table[n][1] for n, s in self.actions)

    # --- per frame ---
    def _pose(self, name, t):
        """What an action makes of her at that moment; _dy and _scale as they are, the others as parameters."""
        _, dur, fn = self.table[name]
        sem = fn(t, dur) if 0 <= t <= dur else {}
        return {**self.put(sem), **{k: sem[k] for k in ("_dy", "_scale") if k in sem}}

    def _gliding(self, actions, now):
        """These actions together, the newest of them still on its way out of the pose before it."""
        out, new = {}, {}
        for a in actions:
            into = new if a == self.newest else out
            for k, v in self._pose(a[0], now - a[1]).items():
                into[k] = into.get(k, 0.0) + v
        for k, v in (self.glide.blend(new, now) if self.glide else new).items():
            out[k] = out.get(k, 0.0) + v
        return out

    def frame(self, now):
        """Return (param offsets, y offset, scale offset)."""
        if self.expr_target and now > self.expr_until:
            self.expr_target = {}
            self.expr_name = "平静"
        params = {}
        for pid in set(self.expr_now) | set(self.expr_target):
            cur = self.expr_now.get(pid, 0.0)
            cur += (self.expr_target.get(pid, 0.0) - cur) * 0.12
            if abs(cur) < 1e-3 and pid not in self.expr_target:
                self.expr_now.pop(pid, None)
                continue
            self.expr_now[pid] = cur
            params[pid] = cur

        self.actions = [(n, s) for n, s in self.actions if now - s <= self.table[n][1]]
        moves = self._gliding(self.actions, now)
        if self.glide and self.glide.over(now):
            self.glide = None
        dy, dscale = moves.pop("_dy", 0.0), moves.pop("_scale", 0.0)
        for pid, v in moves.items():
            params[pid] = params.get(pid, 0.0) + v
        return params, dy, dscale


# Idle animations picked when nothing else is happening: (action, weight)
IDLE_ACTIONS = [("东张西望", 3), ("歪头", 3), ("呆毛摇", 3), ("眨眼", 2), ("摇摆", 2), ("偷看", 2),
                ("晃腿", 2), ("抖腿", 1), ("单脚站", 1), ("踮脚", 1),
                ("闭眼", 1), ("抬头", 1), ("伸懒腰", 1), ("小鸟", 0.4), ("螃蟹", 0.3)]
NIGHT_IDLE_ACTIONS = [("打哈欠", 4), ("闭眼", 3), ("睡着", 2), ("歪头", 1), ("呆毛摇", 1)]


def pick_idle_action(hour):
    late = hour >= 23 or hour < 6
    pool = NIGHT_IDLE_ACTIONS if late else IDLE_ACTIONS
    if _form == "3d":
        from body3d import acts
        pool = acts.NIGHT_IDLE_ACTIONS if late else acts.IDLE_ACTIONS
    names, weights = zip(*pool)
    return random.choices(names, weights=weights, k=1)[0]
