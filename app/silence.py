"""不必开口: not everything that happens to somebody needs an answer in words. A look, a nod or nothing at all is an answer too,
and somebody who sleeps is left in peace. This holds for ATRI on the desktop and in Home and for the residents alike. The
program only says that it is allowed; whether they speak they decide themselves. Tags without a word are carried out as
always: on the desktop by her Live2D body, in Home by home/page/gestures.js."""
import re

MAY = ("不是每件事都要用说话来回应：这会儿不想开口、对方在忙或在睡觉、或者一个动作就够了的时候，只写一两个标签（例如 [微笑][点头]），"
       "一个字都不写，也是很自然的回应。真有话想说再说。")
ASLEEP = "主人躺下睡着了：别吵他。自己安静地做事，动作轻一点；真有特别想说的，也只小声说一句。"
HOME = {  # what her body does in Home for a tag of the desktop's (motions.py): the names of home/page/gestures.js
    "点头": "nod", "摇头": "shake", "歪头": "tilt", "低头": "down", "抬头": "up", "东张西望": "around", "偷看": "peek", "鞠躬": "bow", "挺胸": "proud",
    "眨眼": "tilt", "闭眼": "calm", "晕": "sway", "蹦跳": "hop", "跳起来": "hop", "摇摆": "sway", "扭捏": "shy", "凑近": "lean", "后退": "back", "发抖": "shiver",
    "惊吓": "startle", "心跳": "heart", "叹气": "sigh", "打哈欠": "yawn", "蹭蹭": "lean", "跺脚": "stamp", "伸懒腰": "stretch", "挥手": "wave", "呆毛摇": "tilt",
    "双手挥手": "wave", "招手": "wave", "拍手": "hop", "拍手小跳": "hop", "转圈": "sway", "跳舞": "sway", "比心": "heart", "捧脸": "shy", "托腮": "think", "背手": "calm",
    "抱胳膊": "proud", "叉腰": "proud", "加油": "hop", "挠头": "shy", "捂嘴": "startle", "晚安": "yawn"}
FACE = {  # and for a face without a move
    "微笑": "glad", "开心": "glad", "大笑": "laugh", "温柔": "glad", "得意": "proud", "坏笑": "tilt", "害羞": "shy", "心动": "heart", "撒娇": "lean", "期待": "hop", "好奇": "tilt",
    "疑惑": "tilt", "思考": "think", "惊讶": "startle", "震惊": "startle", "害怕": "shiver", "紧张": "shy", "委屈": "down", "难过": "sigh", "哭泣": "down", "失落": "sigh",
    "生气": "stamp", "气鼓鼓": "stamp", "吃醋": "peek", "嫌弃": "shake", "无语": "sigh", "困倦": "yawn", "认真": "nod"}


def with_leave(prompt):
    """A prompt for a turn that nobody has asked a question in: she may leave it at a gesture."""
    if MAY in prompt:
        return prompt
    return f"{prompt[:-1]}{MAY}）" if prompt.endswith("）") else f"{prompt}\n（{MAY}）"


def gestures(expression, actions):
    """What of it can be seen in Home."""
    found, new = [HOME[a] for a in actions or [] if a in HOME], [a for a in actions or [] if a not in HOME]
    return found[:2] or new[:1] + ([FACE[expression]] if expression in FACE else [])  # new: a name this list does not have; home/acts.js looks for the nearest


def words(text):
    """Whether something was said at all."""
    return bool(re.search(r"\w", re.sub(r"\[[^\[\]]{1,24}\]", "", text or "")))
