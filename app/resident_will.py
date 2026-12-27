"""What a resident is after of their own accord: a few things they have taken into their head and carry on with over the days (kind
打算 in their own memories), and how they come up to you. The world side of it is home/residents_will.js."""
from resident_memory import HIM, STAGES

KIND, MOST = "打算", 3
YOU = "you"

# to what decides what they do next
DECIDING = (
    "\n这个人是自己生活的主人，不等别人来安排。【心里的打算】是这几天自己想做成的事：优先挑能往前推一步的地方去；少于两件时自己起一件新的，要小、具体、几天里在城里就做得到，并且只属于这个人"
    "（例如攒齐某样材料、练熟一段、画完一张、给某个认识的人准备一样东西、弄明白一件一直好奇的事）。做成了、没兴趣了就放下，换新的。\n"
    "【看得见的人】里如果有“他”，也可以走过去和他说话（find 写“他”），要有一个说得出口的由头：手上的东西想给人看、正好需要人帮忙拿主意、上次没说完的话、眼前正发生的有趣的事。陌生人之间外向的人偶尔才会，内向的人多半只看一眼；熟了就很自然。不要为了搭话而搭话。\n"
    'JSON 里再加两项："want": "新起的打算，一句，没有就空字符串", "steps": [{"id": 打算的编号, "now": "现在进行到哪一步，一句", "over": true 或 false（做成了或放下了）}]（只写这次真的有变化的）')
COMING = (
    "下面这个人自己走到了“他”面前，先开口。按这个人的性格、心情、手上的事和两人的关系，写出第一句话。\n"
    "把为什么过来自然地说进去，具体、像平常人说话，不自我介绍一长串，不客服，不说“打扰了请问有什么”。陌生人先客气地打个招呼再说事；熟人直接说事。可以是一句不用回答的话：他可能很内向，要让他觉得不接话也没关系。\n"
    '附来的图片是这个人眼前看到的画面。只输出 JSON：{"act": "此刻身体的一个动作，用自己的话写，不超过十个字，没有就空", "say": "三十字以内的一句话"}')
TALKING = (
    "\n你有自己的打算和兴致，不只是回答他：可以说起自己正在做的事、问他的看法、改变话题、提议一起做点什么。"
    "想现在就带他去附近一个地方看看，而且他答应了或明显愿意时，说完话在最后加上 <带路 那个地方和要做的事>，你会走在前面，他跟着。只要你说了“走吧”“我带你去”这类话，就必须加上它，不然你人还站在原地；一次对话最多一次，和陌生人先别这样。")
QUIET = ("（他安静了一会儿，没有说话。像真人那样自然地处理：可以接着说一句自己的事或眼前的东西，也可以一起安静待着。不要问他为什么不说话，不要催。想安静就只回 <安静>。）")


def told(m):
    """Their wants, for a prompt; the numbers are for the model to name them by."""
    mine = m.all(KIND)
    return "【心里的打算】" + ("；".join(f"[{w['id']}] {w['text']}" + (f"（进行到：{w['feeling']}）" if w["feeling"] else "") for w in mine) if mine else "还没有")


def learn(m, a, now_doing=""):
    """What the model says has changed. A want that is over is remembered as something lived through."""
    mine = {w["id"]: w for w in m.all(KIND)}
    for s in a.get("steps") if isinstance(a.get("steps"), list) else []:
        w = mine.get(s.get("id")) if isinstance(s, dict) and isinstance(s.get("id"), int) else None
        if not w:
            continue
        step = str(s.get("now") or "").strip()[:60]
        if s.get("over") is True:
            m.mark([w["id"]], "over")
            m.add("经历", f"{w['text']}：{step or '到此为止'}", event=f"want {w['id']}", weight=3)
            mine.pop(w["id"])
        elif step:
            with m.open():
                m.db.execute("UPDATE memory SET feeling = ? WHERE id = ?", (step, w["id"]))
    want = str(a.get("want") or "").strip()[:60]
    if want and len(mine) < MOST and all(want != w["text"] for w in mine.values()):
        m.add(KIND, want, weight=3)


def in_sight(msg, m):
    """You, when they could walk over to you now."""
    you = next((o for o in msg.get("others") or [] if o.get("id") == YOU), None)
    return f"\n【看得见的人】他，{you['doing']}（{STAGES[m.stage][1]}；{m.about_you()}）" if you else ""


__all__ = ["HIM", "YOU", "DECIDING", "COMING", "TALKING", "QUIET", "told", "learn", "in_sight"]
