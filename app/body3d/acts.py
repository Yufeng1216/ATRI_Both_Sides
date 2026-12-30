"""What she can do in 3D, by the names she writes in her answers (motions.py). All the actions of the Live2D form are here too, so that a
habit, a reaction (reactions.py) or an older answer works in either form; those only the 3D body can do come on top.

An action is a recorded motion of her model's (CLIPS), or a few small moves on top of standing (the function, in the words of motions.py and
those of body.py: thigh, knee, foot, arm, wide, bend with L or R, sink), or both. Which motions there are, from where each is seen best, what
her face does: all that is in the model's own list, home/page/her/<id>.json (its 说明.md says how). Nothing here knows which model it is."""
import math
import random

from motions import ACTIONS as BEFORE, bump, env, osc
from . import friends, pack

HOPS = {"蹦跳", "跳起来", "惊吓"}  # these say how high in metres
NOTHING = lambda t, d: {}  # noqa: E731


def _leg(t, d):  # a kick
    k = bump(t, 0.05, 0.75)
    return {"thighR": 0.95 * k, "kneeR": 0.5 * bump(t, 0.0, 0.45), "by": 3 * k, "armL": 0.35 * k}


def _stamp(t, d):
    up = bump(t, 0.0, 0.4) + bump(t, 0.6, 1.0)
    return {"thighR": 0.75 * up, "kneeR": 1.1 * up, "footR": 0.3 * up, "ay": -5 * env(t, d), "armL": -0.15 * env(t, d), "armR": -0.15 * env(t, d)}


def _tiptoe(t, d):
    k = env(t, d, 0.3, 0.4)
    return {"footL": -0.62 * k, "footR": -0.62 * k, "sink": -0.045 * k, "ay": 8 * k}


def _steps(t, d):
    k = env(t, d, 0.1, 0.3)
    l, r = max(0.0, osc(t, 2.3)) * k, max(0.0, -osc(t, 2.3)) * k
    return {"thighL": 0.6 * l, "kneeL": 1.0 * l, "thighR": 0.6 * r, "kneeR": 1.0 * r, "armR": 0.4 * l, "armL": 0.4 * r, "bz": 2 * osc(t, 2.3) * k}


def _one_leg(t, d):
    k = env(t, d, 0.35, 0.4)
    return {"thighR": 0.85 * k, "kneeR": 1.5 * k, "footR": -0.3 * k, "wideL": 0.75 * k, "wideR": 0.75 * k, "bz": 3 * osc(t, 0.9) * k, "az": 4 * osc(t, 0.9) * k}


def _swing(t, d):  # the lower legs to and fro, by turns
    k = env(t, d, 0.3, 0.4)
    a = osc(t, 0.9)
    return {"kneeR": 0.75 * max(0.0, a) * k, "thighR": 0.22 * a * k, "kneeL": 0.75 * max(0.0, -a) * k, "thighL": -0.22 * a * k, "armL": 0.2 * a * k, "armR": -0.2 * a * k}


def _fidget(t, d):
    k = env(t, d, 0.1, 0.2)
    return {"kneeL": (0.16 + 0.1 * osc(t, 5)) * k, "thighL": (0.08 + 0.05 * osc(t, 5)) * k, "footL": 0.08 * osc(t, 5) * k}


def _hop(times, high, long):
    def fn(t, d):
        out = {"_dy": 0.0, "sink": 0.0}
        for i in range(times):
            s = t - i * long
            down, up = bump(s, 0, 0.32 * long) + 0.7 * bump(s, 0.78 * long, long * 1.1), bump(s, 0.24 * long, 0.86 * long)
            out["_dy"] += high * up
            out["sink"] += 0.05 * down
            for o in "LR":
                out["thigh" + o] = out.get("thigh" + o, 0.0) + 0.42 * down + 0.2 * up
                out["knee" + o] = out.get("knee" + o, 0.0) + 0.84 * down + 0.45 * up
                out["foot" + o] = out.get("foot" + o, 0.0) + 0.42 * down - 0.5 * up
                out["arm" + o] = out.get("arm" + o, 0.0) + 0.5 * up - 0.3 * down
                out["bend" + o] = out.get("bend" + o, 0.0) + 0.7 * up
        return out
    return fn


def _yawn(t, d):  # a hand before the mouth is what 捂嘴 has; here she stretches a little with it
    k = bump(t, 0.2, 2.6)
    return {"mopen": 0.95 * k, "open": -0.95 * k, "ay": 9 * k, "by": 3 * k, "wideL": 0.2 * k, "wideR": 0.2 * k, "bendL": 0.4 * k, "bendR": 0.4 * k}


def _doze(t, d):
    k = env(t, d, 1.2, 0.8)
    return {"open": -1.0 * k, "ay": (-15 + 2.5 * osc(t, 0.25)) * k, "az": 8 * k, "bz": 2 * osc(t, 0.2) * k}


def _dizzy(t, d):
    k = env(t, d, 0.2, 0.4)
    return {"ax": 9 * osc(t, 0.8) * k, "az": 10 * osc(t, 0.8, math.pi / 2) * k, "bz": 5 * osc(t, 0.8, 0.6) * k, "by": 3 * osc(t, 0.8, 2) * k, "wideL": 0.35 * k, "wideR": 0.35 * k}


def _lean(t, d):
    k = env(t, d, 0.4, 0.5)
    return {"_scale": 0.09 * k, "by": -7 * k, "ay": 9 * k, "armL": -0.25 * k, "armR": -0.25 * k}


def _back(t, d):
    k = env(t, d, 0.2, 0.5)
    return {"_scale": -0.07 * k, "by": 5 * k, "armL": 0.35 * k, "armR": 0.35 * k, "bendL": 1.0 * k, "bendR": 1.0 * k}


def _round(t, d):  # once right round, and back to you
    x = max(0.0, min(1.0, (t - 0.5) / 2.3))
    return {"whirl": 2 * math.pi * x * x * (3 - 2 * x), "wideL": 0.5 * bump(t, 0.3, 3.0), "wideR": 0.5 * bump(t, 0.3, 3.0)}


# What this body has a way of its own for, whichever model it is: (seconds, fn). A clip of the model's may come on top (she turns round and waves).
OWN = {
    "蹦跳": (1.7, _hop(2, 0.10, 0.82)), "跳起来": (1.0, _hop(1, 0.17, 0.9)), "惊吓": (0.9, _hop(1, 0.06, 0.7)), "凑近": (2.4, _lean), "后退": (2.0, _back), "晕": (3.4, _dizzy),
    "打哈欠": (2.9, _yawn), "睡着": (7.0, _doze), "晃腿": (3.0, _swing), "踢腿": (1.0, _leg), "跺脚": (1.3, _stamp), "踮脚": (2.4, _tiptoe), "踏步": (2.2, _steps),
    "单脚站": (3.0, _one_leg), "抖腿": (2.2, _fidget), "转圈": (5.0, _round),
}
# What she is told about those the Live2D picture has not got. All but 转圈 and the walks need a clip; a model may bring others, with a `hint` of its own.
HINTS = {
    "挥手": "打招呼、说再见", "双手挥手": "很高兴地两只手一起挥", "招手": "叫主人过来", "拍手": "鼓掌、开心", "转圈": "转一圈，给主人看衣服", "跳舞": "跳一小段舞", "拍手小跳": "高兴得边拍手边跳",
    "比心": "用手比一颗心", "捧脸": "双手捧着脸，陶醉", "托腮": "托着脸歪头想", "背手": "把手背在身后，乖巧", "抱胳膊": "抱着胳膊，傲娇、等着", "叉腰": "叉着腰，神气", "加油": "握紧双拳给主人打气",
    "挠头": "不好意思地挠头", "捂嘴": "捂着嘴吃惊", "指路": "伸手指向一边，请看这边", "打电话": "把手放在耳边讲电话", "晚安": "合手说晚安", "坐下": "在地上坐一会儿", "蹲下": "蹲下来看",
    "吃东西": "拿着东西吃一口、喝一口", "走走": "在屏幕上走一走", "跑过来": "跑到主人的鼠标旁边", "坐上窗口": "跳到主人的窗口上沿，坐在那里", "跳下来": "从窗口上跳下来",
    "去左边": "走到屏幕左边", "去右边": "走到屏幕右边", "去另一块屏幕": "走到旁边那块屏幕上", "回原处": "回到主人上次放你的地方", "看看鼠标": "走到主人的鼠标旁边看看它", "戳戳窗口": "走到窗口侧边戳一戳",
    **{how.format(name): f"好朋友{name}来一下，" + what for name in friends.FRIENDS.values() for how, what in (
        (friends.KINDS["dance"], "和你拉着手跳一小段舞就走"), (friends.KINDS["pat"], "摸摸你的头就走"), (friends.KINDS["clap"], "和你击个掌就走"))},
}
NOT_HERE = ("YES枕头", "NO枕头", "小鸟", "螃蟹")  # things of the Live2D picture

# ----- the model's own list (home/page/her/<id>.json) -----
_M = pack.model() or {}
_motions, _acts = _M.get("motions", {}), _M.get("acts", {})
STAND = _motions.get("stand", [""])[0]
IDLE, TALK = _motions.get("idle") or [STAND], _motions.get("talk") or [STAND]
WALK = _motions.get("walk") or [STAND]
WALK_LATE, RUN = _motions.get("walk_late") or WALK, _motions.get("run") or WALK
SEAT = _motions.get("seat") or []   # sitting as on a chair, her legs hanging: on the edge of a window (stroll.py)
CLIPS = {n: a["clips"] for n, a in _acts.items() if a.get("clips")}
ROUND = {c for a in _acts.values() if a.get("again") for c in a["clips"]}  # short ones that may go round again
ANGLES = {n: a["angle"] for n, a in _acts.items() if "angle" in a}  # degrees she stands off from the front of the screen (+: to the right)
SLOW = {n: a["slow"] for n, a in _acts.items() if "slow" in a}      # seconds to get into it and out again
INWARD = {n for n, a in _acts.items() if a.get("inward")}           # to whichever side the middle of the screen is
LOOKS = {n: a["look"] for n, a in _acts.items() if a.get("look")}   # what it does to her face
FACES = _M.get("faces", {})                                         # expression (motions.py) → {look in her files: how much}
CLOSED = set(_M.get("closed", ()))                                  # looks whose eyes are shut already
STROLLS = {n: how for n, how in (("走走", "walk"), ("跑过来", "run"), ("坐上窗口", "seat"), ("跳下来", "down"), ("去左边", "left"), ("去右边", "right"),
                                    ("去另一块屏幕", "other"), ("回原处", "back"), ("看看鼠标", "mouse"), ("戳戳窗口", "poke"))
           if _motions.get("walk") and (SEAT or how not in ("seat", "down"))}  # these move her window (stroll.py)

DUETS = {how.format(name): (kind, who) for who, name in friends.there().items() for kind, how in friends.KINDS.items()} if WALK[0] else {}   # somebody drops in for these (duet.py)
MOVED = {**STROLLS, **DUETS}    # she does these with all of herself, not with a motion


def _table():
    """{name: (hint, seconds, fn(t, d) → small moves)}: those of before, and what this model can do beyond."""
    out = {}
    for n in [*BEFORE, *(n for n in HINTS if n not in BEFORE), *(n for n in _acts if n not in BEFORE and n not in HINTS)]:
        mine = _acts.get(n, {})
        hint, secs, fn = BEFORE.get(n) or (HINTS.get(n, n), 0.6 if n in MOVED else 3.0, NOTHING if n in MOVED else None)
        if n in OWN:
            secs, fn = OWN[n]
        elif n in CLIPS:
            fn = NOTHING
        elif n not in BEFORE and n not in MOVED:
            continue  # she has no motion for it
        if n not in NOT_HERE:
            out[n] = mine.get("hint") or hint, mine.get("secs", secs), fn
    return out


ACTIONS = _table()
ON_HER_FEET = set(OWN) | set(MOVED)  # these are done standing: from the ground she gets up first
# and for these she comes down from the edge of a window; everything else she does up there with her arms and her head
GROUND = set(SLOW) | set(DUETS) | {"蹦跳", "跳起来", "转圈", "跳舞", "拍手小跳", "踏步", "单脚站", "踮脚", "踢腿", "跺脚", "鞠躬", "并腿", "后退", "靠栏杆", "起身", "起床", "浇花"}
UP_THERE = [n for n in ("歪头", "点头", "晃腿", "东张西望", "托腮", "抬头", "挥手", "呆毛摇") if n in ACTIONS]   # what she does by herself in place of those
# for what she has not got: the nearest of what she has
NEAR = {"YES枕头": ["点头"], "NO枕头": ["摇头"], "小鸟": ["抬头"], "螃蟹": ["蹲下", "低头"], "挥手": ["招手", "双手挥手", "摇摆"], "双手挥手": ["挥手", "蹦跳"], "招手": ["挥手", "凑近"], "拍手": ["蹦跳"],
        "跳舞": ["转圈"], "拍手小跳": ["拍手", "蹦跳"], "比心": ["心跳"], "捧脸": ["托腮", "心跳"], "托腮": ["捧脸", "歪头"], "背手": ["扭捏"], "抱胳膊": ["叉腰", "挺胸"], "叉腰": ["抱胳膊", "挺胸"],
        "加油": ["拍手", "蹦跳"], "挠头": ["扭捏"], "捂嘴": ["惊吓"], "指路": ["招手", "偷看"], "打电话": ["托腮", "歪头"], "晚安": ["闭眼"], "坐下": ["蹲下", "晃腿"], "蹲下": ["低头"], "吃东西": ["点头"],
        "走走": ["踏步"], "跑过来": ["踏步"], "坐上窗口": ["坐下"], "跳下来": ["起身", "蹦跳"], **{n: ["踏步"] for n in ("去左边", "去右边", "去另一块屏幕", "回原处")}, "看看鼠标": ["偷看"], "戳戳窗口": ["踏步"],
        **{friends.KINDS[k].format(name): near for name in friends.FRIENDS.values() for k, near in (("dance", ["跳舞", "转圈"]), ("pat", ["扭捏"]), ("clap", ["拍手", "蹦跳"]))}}
INSTEAD = {n: next((m for m in near if m in ACTIONS), "") for n, near in NEAR.items() if n not in ACTIONS}


def visit(kind="", who=""):
    """The action in which that friend comes for that; what is left open is anyone's guess. "" if nobody can."""
    fits = [n for n, (k, w) in DUETS.items() if kind in ("", k)]
    fits = [n for n in fits if DUETS[n][1] == who] or fits
    return random.choices(fits, [{"dance": 3, "pat": 2, "clap": 1}[DUETS[n][0]] for n in fits])[0] if fits else ""


# ----- like a young lady: of what she can do she takes the graceful rather than the rough -----
GRACEFUL = ("背手", "托腮", "捧脸", "并腿", "扭捏", "歪头", "点头", "挥手", "招手", "鞠躬", "比心", "捂嘴", "偷看", "摇摆", "转圈")
ROUGH = ("叉腰", "抱胳膊", "踢腿", "跺脚", "抖腿", "晃腿", "单脚站", "蹲下", "挠头", "翻白眼", "跳起来", "拍手小跳", "跑过来")  # when it is really meant, or asked for
BY_HERSELF = {"捧脸": 1, "并腿": 0.6}   # graceful, and good to do for no reason, whatever the model's list says
FLOURISH = {n: a for n, a in {"大笑": "拍手", "震惊": "捂嘴", "心动": "捧脸"}.items() if a in ACTIONS}  # what goes with a face (motions.py: EXPRESSIONS) in place of a hop


def grace(name):
    """How much more readily than others she does this one."""
    return 2.0 if name in GRACEFUL else 0.25 if name in ROUGH else 1.0


def _readily(when, more=()):
    much = {**dict(more), **{n: a[when] for n, a in _acts.items() if a.get(when)}}
    return [(n, w * grace(n)) for n, w in much.items() if n in ACTIONS]


IDLE_ACTIONS = _readily("idle", BY_HERSELF)   # what she does by herself, and how readily
NIGHT_IDLE_ACTIONS = _readily("night")
