"""What she can do in 3D, by the names she writes in her answers (motions.py). All the actions of the Live2D form are here too, so that a
habit, a reaction (reactions.py) or an older answer works in either form; those only the 3D body can do come on top.

An action is a recorded motion (CLIPS: numbers in atri.moves.bin), or a few small moves on top of standing (the function, in the words of
motions.py and those of body.py: thigh, knee, foot, arm, wide, bend with L or R, sink), or both."""
import math

from motions import ACTIONS as BEFORE, bump, env, osc

STAND = 31
IDLE = [31, 31, 31, 42, 80, 116]
TALK = [32, 75, 76, 77, 78]
WALK, WALK_LATE = [0, 1, 2, 84, 85, 87], [4, 94]
RUN = [6, 89, 90]
ROUND = {25, 29, 30}  # short ones that may go round again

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


# name: (hint, seconds, fn(t, d) -> small moves); a hint that says the same as before is taken over
ACTIONS = {n: (h, d, f) for n, (h, d, f) in BEFORE.items() if n not in ("YES枕头", "NO枕头", "小鸟", "螃蟹")}
for _n, _d, _f in (("点头", 2.4, NOTHING), ("摇头", 2.4, NOTHING), ("抬头", 4.0, NOTHING), ("东张西望", 5.0, NOTHING), ("鞠躬", 3.2, NOTHING), ("挺胸", 4.0, NOTHING),
                   ("蹦跳", 1.7, _hop(2, 0.10, 0.82)), ("跳起来", 1.0, _hop(1, 0.17, 0.9)), ("惊吓", 0.9, _hop(1, 0.06, 0.7)), ("扭捏", 5.0, NOTHING), ("并腿", 4.0, NOTHING),
                   ("凑近", 2.4, _lean), ("后退", 2.0, _back), ("晕", 3.4, _dizzy), ("打哈欠", 2.9, _yawn), ("睡着", 7.0, _doze), ("伸懒腰", 2.1, NOTHING),
                   ("晃腿", 3.0, _swing), ("踢腿", 1.0, _leg), ("跺脚", 1.3, _stamp), ("踮脚", 2.4, _tiptoe), ("踏步", 2.2, _steps), ("单脚站", 3.0, _one_leg), ("抖腿", 2.2, _fidget)):
    ACTIONS[_n] = (BEFORE[_n][0], _d, _f)
MORE = {  # what only this body can do
    "挥手": ("打招呼、说再见", 4.0, 0), "双手挥手": ("很高兴地两只手一起挥", 5.0, 0), "招手": ("叫主人过来", 4.0, 0), "拍手": ("鼓掌、开心", 4.5, 0),
    "转圈": ("转一圈，给主人看衣服", 5.0, 0), "跳舞": ("跳一小段舞", 9.5, 0), "拍手小跳": ("高兴得边拍手边跳", 5.0, 0), "比心": ("用手比一颗心", 4.5, 0),
    "捧脸": ("双手捧着脸，陶醉", 5.0, 0), "托腮": ("托着脸歪头想", 6.0, 0), "背手": ("把手背在身后，乖巧", 5.5, 0), "抱胳膊": ("抱着胳膊，傲娇、等着", 5.5, 0),
    "叉腰": ("叉着腰，神气", 5.0, 0), "加油": ("握紧双拳给主人打气", 4.5, 0), "挠头": ("不好意思地挠头", 5.0, 0), "捂嘴": ("捂着嘴吃惊", 5.0, 0),
    "指路": ("伸手指向一边，请看这边", 3.4, 0), "打电话": ("把手放在耳边讲电话", 3.0, 0), "晚安": ("合手说晚安", 6.0, 0), "坐下": ("在地上坐一会儿", 9.5, 0),
    "蹲下": ("蹲下来看", 2.8, 0), "吃东西": ("拿着东西吃一口、喝一口", 2.8, 0),
    "走走": ("在屏幕上走一走", 0.6, 1), "跑过来": ("在屏幕上小跑一段", 0.6, 1),
}
ACTIONS.update({n: (h, d, _round if n == "转圈" else NOTHING) for n, (h, d, _) in MORE.items()})
STROLLS = {"走走": False, "跑过来": True}  # these move her window (stroll.py); value: whether she runs

CLIPS = {
    "点头": [29], "摇头": [30], "抬头": [41], "东张西望": [79, 80, 81], "鞠躬": [18, 19], "挺胸": [127], "扭捏": [110, 111], "并腿": [110], "伸懒腰": [28],
    "挥手": [20, 21, 22, 122], "双手挥手": [27, 96, 97, 98], "招手": [25], "拍手": [99, 100, 101, 103, 104], "转圈": [107, 108], "跳舞": [49, 50, 53, 59, 60, 61, 62],
    "拍手小跳": [118, 119, 120], "比心": [112, 113, 114, 115], "捧脸": [109], "托腮": [116], "背手": [42, 73], "抱胳膊": [82], "叉腰": [127], "加油": [124], "挠头": [125, 126],
    "捂嘴": [121], "指路": [23, 24], "打电话": [34], "晚安": [128], "坐下": [63, 64, 65, 67, 68, 70], "蹲下": [47], "吃东西": [45],
}
# From where each is seen best: how many degrees she stands off from the front of the screen (+: to the right). Her face stays with you.
# Not named: straight to you. Walking is a quarter turn (stroll.py).
ANGLES = {
    "点头": 25, "低头": -20, "抬头": 35, "偷看": -40, "鞠躬": 45, "挺胸": 20, "蹦跳": 20, "扭捏": 40, "并腿": 40, "凑近": -25, "后退": 45, "惊吓": 40, "叹气": 20, "打哈欠": 20, "睡着": -20,
    "晃腿": -45, "踢腿": -45, "跺脚": -25, "踮脚": -45, "踏步": -45, "单脚站": -45, "抖腿": -20, "挥手": -10, "招手": 45, "拍手": 20, "拍手小跳": 20, "比心": -20, "托腮": 20, "背手": -60,
    "抱胳膊": 20, "叉腰": 20, "加油": 40, "挠头": -30, "捂嘴": 20, "指路": -20, "打电话": -20, "晚安": -20, "坐下": 90, "蹲下": -75, "吃东西": -20,
}
SLOW = {"坐下": 1.0, "蹲下": 0.75}  # seconds to get into it and out again
INWARD = {"坐下"}  # to whichever side the middle of the screen is
# names of the other form that this one has another thing for
INSTEAD = {"YES枕头": "点头", "NO枕头": "摇头", "小鸟": "抬头", "螃蟹": "蹲下"}

# her faces: expression (motions.py) → {look in atri.faces.bin: how much}
FACES = {
    "微笑": {"微笑2": 1}, "开心": {"微笑1": 1}, "大笑": {"好耶": 1}, "温柔": {"微笑2": 0.8}, "得意": {"得意": 1}, "坏笑": {"嘿嘿": 1}, "害羞": {"害羞": 1}, "心动": {"爱心2": 1},
    "撒娇": {"喵": 1}, "期待": {"星星眼1": 1}, "好奇": {"怎么了": 0.8}, "疑惑": {"喂": 1}, "思考": {"认真脸": 1}, "惊讶": {"吃惊": 1}, "震惊": {"大吃一惊": 1}, "害怕": {"脸发青": 1},
    "紧张": {"冒汗1": 1}, "委屈": {"哭哭": 0.6}, "难过": {"哭哭": 0.8}, "哭泣": {"哭哭": 1}, "失落": {"半眯眼": 1}, "生气": {"气鼓鼓": 1}, "气鼓鼓": {"鼓嘴": 1}, "吃醋": {"鼓嘴": 0.8},
    "嫌弃": {"冒汗2": 1}, "无语": {"半眯眼": 1}, "困倦": {"半眯眼": 1}, "认真": {"认真脸": 1}, "病娇": {"黑脸": 0.7}, "黑化": {"黑脸": 1},
}
LOOKS = {  # and what an action does to it
    "翻白眼": {"白眼圆圆": 1}, "晕": {"晕圈圈2": 1}, "眨眼": {"单眼眨": 1}, "闭眼": {"眨眼": 1}, "心跳": {"爱心2": 1}, "惊吓": {"吃惊": 1}, "捂嘴": {"大吃一惊": 1}, "拍手": {"微笑1": 1},
    "拍手小跳": {"好耶": 1}, "比心": {"爱心2": 1}, "跳舞": {"开心2": 1}, "晚安": {"眨眼": 1}, "睡着": {"睡着了": 1}, "挠头": {"欸嘿": 1}, "加油": {"星星眼1": 1}, "叉腰": {"得意1": 1},
    "挺胸": {"得意1": 1}, "捧脸": {"爱心1": 1}, "转圈": {"微笑1": 1}, "蹭蹭": {"喵": 1}, "双手挥手": {"微笑1": 1}, "挥手": {"微笑2": 1},
}
CLOSED = {"微笑1", "好耶", "嘿嘿", "喵", "单眼眨", "眨眼", "睡着了", "欸嘿", "咪"}  # looks whose eyes are shut already

IDLE_ACTIONS = [("东张西望", 3), ("歪头", 2), ("呆毛摇", 1), ("摇摆", 2), ("偷看", 1), ("踮脚", 1.5), ("背手", 2), ("托腮", 2), ("抬头", 1), ("伸懒腰", 1), ("晃腿", 1.5),
                ("单脚站", 1), ("转圈", 0.5), ("坐下", 1.5), ("蹲下", 0.7), ("拍手小跳", 0.4), ("扭捏", 0.6)]
NIGHT_IDLE_ACTIONS = [("打哈欠", 4), ("闭眼", 2), ("睡着", 2), ("歪头", 1), ("坐下", 1.5), ("背手", 1)]
