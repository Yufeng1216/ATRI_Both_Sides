"""Body reactions to your mouse (poke, pat, carry, shake): her face and moves change with
the moment instead of being fixed per spot. No Qt here; gui.py asks pick() and shows it.

Each way of reacting is (expression, actions, what she does, when), where `when` is
None (any time) or one of the moments below; ways for the moment you are in are much
more likely, and "again" (you keep doing it) wins outright where it matters most."""
import random

import motions

UPSET_MOODS = {"生气", "委屈", "寂寞", "吃醋"}  # not 气鼓鼓: a poked cheek is play


def moments(level, mood, hour, repeats):
    """Which moments are true now: upset / close / late / again."""
    now = set()
    if mood in UPSET_MOODS or level in ("赌气", "不安"):
        now.add("upset")
    elif level in ("很喜欢", "最喜欢") or mood in ("开心", "害羞"):
        now.add("close")
    if hour >= 23 or hour < 6:
        now.add("late")
    if repeats >= 3:
        now.add("again")
    return now


# kind: (what is shown in the chat, what happened, [ways])
REACTIONS = {
    "head": ("（摸了摸你的头）", "主人轻轻摸了摸你的头", [
        ("害羞", ["蹭蹭", "呆毛摇"], "舒服得眯起眼睛", None),
        ("得意", ["挺胸"], "得意地讨更多夸奖", None),
        ("害羞", ["扭捏"], "害羞地小声嘟囔", None),
        ("嫌弃", ["歪头"], "嘴上嫌主人把她当小孩，其实一点没躲", None),
        ("撒娇", ["蹭蹭"], "开心得蹭回去，还想要再摸一会儿", "close"),
        ("心动", ["心跳", "闭眼"], "闭上眼睛乖乖让主人摸，心里甜甜的", "close"),
        ("气鼓鼓", ["摇头"], "还在闹别扭，嘴上说别以为摸摸头就能和好，却没躲开", "upset"),
        ("委屈", ["低头"], "低着头不说话，过了一会儿才小声问主人是不是在哄她", "upset"),
        ("困倦", ["打哈欠"], "被摸得困了，迷迷糊糊地往主人手里靠", "late"),
        ("无语", ["翻白眼"], "被摸了好多次，吐槽头发都要被揉乱了", "again"),
    ]),
    "face": ("（戳了戳你的脸）", "主人用手指戳了戳你的脸颊", [
        ("气鼓鼓", ["歪头"], "鼓起脸假装生气", None),
        ("疑惑", ["歪头"], "歪着头问主人想干嘛", None),
        ("坏笑", ["凑近"], "反过来想戳回去", None),
        ("害羞", ["扭捏"], "嘴上抱怨其实有点开心", "close"),
        ("撒娇", ["蹭蹭"], "顺势把脸往主人手指上蹭", "close"),
        ("嫌弃", ["后退"], "冷冷地把脸扭开，不想被戳", "upset"),
        ("困倦", ["打哈欠"], "困得连躲都懒得躲，含糊地让主人别闹", "late"),
        ("生气", ["跺脚"], "脸都被戳红了，真的有点恼了，要主人住手", "again"),
    ]),
    "hand": ("（牵起你的手）", "主人轻轻牵起了你的手", [
        ("害羞", ["心跳", "并腿"], "心跳加速、说话结巴", None),
        ("紧张", ["偷看"], "红着脸假装镇定", None),
        ("好奇", ["歪头"], "好奇人类牵手的意义", None),
        ("嫌弃", ["偷看"], "嘴上问干嘛突然牵手，手却没松开", None),
        ("心动", ["心跳"], "悄悄握紧不想放开", "close"),
        ("温柔", ["蹭蹭"], "安心地靠过来，小声说主人的手好暖", "close"),
        ("委屈", ["低头"], "别扭地想抽回手，最后还是让主人牵着", "upset"),
        ("困倦", ["打哈欠"], "迷迷糊糊地握住，说要牵着才睡得着", "late"),
    ]),
    "feet": ("（挠了挠你的脚心）", "主人挠了挠你的脚心", [
        ("大笑", ["踢腿", "晃腿"], "笑得喘不过气求饶", None),
        ("大笑", ["踢腿"], "边笑边乱蹬腿", None),
        ("坏笑", ["踢腿"], "笑着威胁要报复", None),
        ("气鼓鼓", ["跺脚"], "憋着笑板起脸，说现在没心情玩", "upset"),
        ("生气", ["踢腿", "跺脚"], "笑到肚子疼，真的要翻脸了，警告主人不许再挠", "again"),
    ]),
    "body": ("（戳了戳你）", "主人戳了戳你", [
        ("惊讶", ["后退"], "吓了一跳", None),
        ("好奇", ["歪头"], "好奇主人有什么事", None),
        ("期待", ["凑近"], "以为主人在叫她，立刻凑过来", None),
        ("无语", ["摇头"], "嫌主人无聊，问他是不是没事干", None),
        ("撒娇", ["凑近", "蹭蹭"], "高兴地黏过来，问主人是不是想她了", "close"),
        ("嫌弃", ["后退"], "爱理不理地往旁边挪了挪", "upset"),
        ("困倦", ["打哈欠"], "揉着眼睛问主人这么晚了还不睡", "late"),
        ("气鼓鼓", ["跺脚"], "被戳烦了，叉着腰问主人到底要干嘛", "again"),
    ]),
    "legs": ("（摸了摸你的腿）", "主人摸了摸你的腿", [
        ("害羞", ["并腿", "后退"], "有点害羞地并拢腿躲开", None),
        ("害羞", ["并腿"], "红着脸小声说痒", None),
        ("紧张", ["扭捏"], "假装没事但耳朵都红了", None),
        ("嫌弃", ["后退", "踢腿"], "轻轻踢开主人的手，说他不正经", None),
        ("生气", ["后退"], "本来就在生气，现在更不想理主人了", "upset"),
        ("气鼓鼓", ["跺脚"], "瞪着主人让他把手拿开，不许再摸了", "again"),
    ]),
    "private": ("（戳了戳不该戳的地方）", "主人戳了你裙子前面不该碰的地方", [
        ("害羞", ["后退", "扭捏"], "慌忙按住裙摆往后躲", None),
        ("紧张", ["后退"], "整张脸红到耳朵，话都说不利索", None),
        ("害羞", ["并腿"], "小声又着急地抗议，不敢看主人", None),
        ("紧张", ["后退"], "吓得一缩，红着脸假装镇定地转移话题", None),
        ("气鼓鼓", ["并腿", "后退"], "捂着裙子瞪主人，又羞又急", None),
        ("生气", ["后退"], "本来就在生气，这下彻底板起脸，冷冷地让主人住手", "upset"),
        # again (3 times in 3 minutes): only these
        ("生气", ["跺脚", "后退"], "真的生气了，叉着腰板起脸警告", "again"),
        ("委屈", ["跺脚"], "气得跺脚，眼眶都有点红了", "again"),
        ("生气", ["后退"], "背过身去不想理主人，嘴上还在数落", "again"),
        ("嫌弃", ["后退"], "一字一顿、冷冷地警告主人", "again"),
    ]),
    "carried": ("（把你拎了起来）", "主人突然把你拎起来拖着走，你双脚离地", [
        ("惊讶", ["惊吓"], "慌张地挣扎着让主人放开", None),
        ("紧张", ["踢腿"], "手脚乱蹬地抗议", None),
        ("紧张", ["东张西望"], "紧张地抓住主人的手，问要带你去哪", None),
        ("坏笑", ["晃腿"], "嘴上喊着放开，其实有点好玩", None),
        ("气鼓鼓", ["踢腿"], "气鼓鼓地说自己不是行李", None),
        ("开心", ["晃腿"], "晃着腿享受被主人带着走，还指挥他往哪边", "close"),
        ("嫌弃", ["踢腿"], "冷着脸让主人放她下来，她自己会走", "upset"),
        ("困倦", ["打哈欠"], "困得软软的任主人拎着，小声问是不是要带她去睡觉", "late"),
        ("无语", ["翻白眼"], "被拎来拎去好几次，已经懒得挣扎了", "again"),
    ]),
    "shaken": ("（抓着你来回晃）", "主人抓着你来回使劲晃，你被晃得头晕眼花、眼前冒星星", [
        ("委屈", ["晕"], "晕乎乎地说话都不利索了", None),
        ("委屈", ["晕"], "迷迷糊糊地求主人停下来", None),
        ("无语", ["晕"], "晕得东倒西歪，有气无力地抱怨", None),
        ("疑惑", ["晕"], "说眼前好多个主人在转", None),
        ("大笑", ["晕"], "晕是晕，可被晃得有点好玩，笑着让主人再来一次", "close"),
        ("生气", ["晕", "跺脚"], "本来就不高兴，被晃得更火了", "upset"),
        ("哭泣", ["晕"], "被晃了一次又一次，委屈得快哭出来，控诉主人欺负她", "again"),
    ]),
}

# The instant face when she is picked up (words, if any, come later as "carried").
LIFTED = [("惊讶", ["惊吓"], None), ("紧张", ["惊吓"], None),
          ("开心", ["晃腿"], "close"), ("嫌弃", ["踢腿"], "upset"), ("困倦", ["打哈欠"], "late"),
          ("无语", ["翻白眼"], "again")]
# Kinds where "again" leaves her no other way to react.
STRICT_AGAIN = {"private"}


def _choose(options, now, when_of, avoid=None, strict=False):
    if strict and "again" in now:
        options = [o for o in options if when_of(o) == "again"] or options
    weighted = []
    for o in options:
        when = when_of(o)
        if when is None:
            weighted.append((o, (0.5 if now & {"upset", "again"} else 1.0) * min(map(motions.grace, o[1]), default=1.0)))  # (how she is feeling still counts most)
        elif when in now:
            weighted.append((o, 4.0))
    weighted = weighted or [(o, 1.0) for o in options]
    if avoid is not None and len(weighted) > 1:  # not the same way twice in a row
        weighted = [(o, w) for o, w in weighted if o[2] != avoid] or weighted
    total = sum(w for _, w in weighted)
    r = random.uniform(0, total)
    for o, w in weighted:
        r -= w
        if r <= 0:
            return o
    return weighted[-1][0]


def pick(kind, now, last=None):
    """(expression, actions, shown, what happened, the way she reacts) for this moment."""
    shown, what, ways = REACTIONS[kind]
    expression, actions, way, _ = _choose(ways, now, lambda o: o[3], avoid=last,
                                          strict=kind in STRICT_AGAIN)
    return expression, list(actions), shown, what, way


def lifted(now):
    expression, actions, _ = _choose(LIFTED, now, lambda o: o[2])
    return expression, list(actions)
