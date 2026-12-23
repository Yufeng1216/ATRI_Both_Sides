"""她的家: the story of it, and what she does there. The chosen model lives this life: step by
step it decides what she does next (decide), and it writes what she writes, paints what she paints
and answers whom she meets (create). Only when the model does not answer does she follow habits
for one step. The others who live there have no model: they only have their lines (home/npcs.json)."""
import json
import os
import random
import re

WHAT = {  # name in home/life.js: (what it is, how likely without a model by day, in the evening)
    "comb": ("在梳妆台前梳头发", 2, 2), "dress": ("换衣服（outfit 选一套）", 1, 0),
    "piano": ("弹钢琴", 2, 3), "diary": ("在书桌前写日记", 1, 4), "read": ("坐在床边看书", 2, 3),
    "tidy": ("铺床、抱鲸鱼玩偶", 1, 2), "sleep": ("在贝壳床上睡觉", 0, 1),
    "letter": ("给主人写信，投进鲸鱼信箱", 1, 1), "water": ("给蓝绣球浇水", 2, 1),
    "flowers": ("在花园种花、摘花", 2, 0), "laundry": ("晾洗好的裙子", 1, 0),
    "swing": ("在花树下荡秋千", 2, 2), "paint": ("在画架前画画", 2, 1),
    "tea": ("喝下午茶、吃草莓蛋糕", 2, 0), "picnic": ("带兔子玩偶在格子毯上野餐", 1, 0),
    "rabbits": ("喂兔子", 2, 1), "cat": ("陪小白猫玩", 2, 2), "dance": ("在草地上跳舞", 1, 1),
    "bubbles": ("吹肥皂泡", 1, 1), "stars": ("用望远镜看星星（天黑才看得到）", 0, 3),
    "lighthouse": ("到灯塔边看整颗小星球", 1, 1), "fish": ("在栈桥钓鱼，再放回海里", 1, 1),
    "sail": ("驾小帆船出海转一圈", 1, 0), "swim": ("换泳装游泳", 1, 0), "shells": ("在沙滩捡贝壳", 1, 0),
    "castle": ("堆沙堡", 1, 0), "sunbathe": ("在躺椅上晒太阳", 1, 0),
    "bottle": ("写张纸条装进漂流瓶扔进海里", 1, 1), "sea": ("坐在栈桥尽头看海", 1, 3),
    "busstop": ("去星球另一边的鲸鱼巴士站坐坐", 1, 1), "kite": ("在草地上放风筝", 1, 0),
    "rose": ("给小王子的玫瑰浇水", 1, 1), "volcano": ("帮小王子给小火山扫灰", 1, 0), "sunset": ("坐在小王子的椅子上看星星", 1, 2),
    "meet_prince": ("找小王子说话", 1, 1),
    "jellyfish": ("抓水母再放走", 1, 0), "burger": ("去汉堡店吃汉堡", 1, 1), "meet_sponge": ("找海绵宝宝说话", 1, 1),
    "suns": ("坐在篝火边看两个太阳落山", 1, 1), "saber": ("练光剑", 1, 1), "meet_droid": ("找小机器人哔哔说话", 1, 1),
    "taiyaki": ("在仲见世小摊吃鲷鱼烧", 1, 1), "crossing": ("去涩谷路口看大屏幕", 1, 1), "gacha": ("扭扭蛋", 1, 1), "hanami": ("在樱花树下赏花", 1, 1),
    "tabby": ("坐在橘猫巴士肚子里绕东京一圈", 1, 1), "meet_bean": ("找发条机器人铜豆说话", 1, 1),
    "panda": ("去竹林看大胖熊猫", 1, 1), "teahouse": ("在街边茶馆喝盖碗茶", 1, 2), "temple": ("爬长石阶到山顶道观看风景", 1, 1), "meet_songyan": ("找砚台山灵松砚说话", 1, 1),
    "greet": ("跑到主人面前打招呼", 0, 0), "follow": ("去找主人，跟着他一起走走", 0, 0),
}
WITH_YOU = ("greet", "follow")
OUTFITS = {"sailor": "水手服", "sundress": "蓝色连衣裙配草帽", "yukata": "牵牛花浴衣", "swimsuit": "水手领连体泳装", "pajamas": "星星睡衣"}
THOUGHTS = ["今天的海风好舒服", "主人现在在忙什么呀", "好——开始吧", "萝卜子一个人也能过得很好哦"]

HOME = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "home")
with open(os.path.join(HOME, "npcs.json"), encoding="utf-8") as _f:
    NPCS = json.load(_f)
with open(os.path.join(HOME, "page", "planet.js"), encoding="utf-8") as _f:  # the planets' names are written there and nowhere else
    NAMES = dict(re.findall(r"key: '(\w+)'.*?name: '([^']+)'", _f.read()))
ABOUT = {  # each planet: (in a few words, all of it)
    "home": ("你的家", "海包着整个球，有蓝屋顶的小屋（贝壳床、梳妆台、钢琴、书桌）、花树秋千、茶桌、画架、鲸鱼信箱、兔子、小白猫、灯塔、栈桥和小帆船"),
    "prince": ("小王子的星球", "很小，夜空永远是藏青色的，满天黄色的星星，有一朵玫瑰、三座小火山和一只狐狸"),
    "sponge": ("海绵宝宝的星球", "像在海底，天上飘着花，有菠萝屋、水母、汉堡店和沙滩"),
    "wars": ("两个太阳的沙漠星球", "天上有两个太阳，有沙丘和篝火，住着小机器人哔哔"),
    "tokyo": ("小小的东京", "有雷门、卖鲷鱼烧的仲见世、浅草寺、东京塔、晴空塔、涩谷路口、东京站、霓虹街和樱花公园，发条机器人铜豆在街上，坐在肚子里的橘猫巴士绕着星球跑"),
    "bamboo": ("竹海里的山镇", "川西那样的木楼沿着街往上排，有茶馆、挂灯笼的老街、水车和戏台，长石阶通到山顶的道观，竹林里住着一只大胖熊猫，砚台山灵松砚在广场上扫银杏叶"),
}
PLANETS = {k: f"{name}（{ABOUT[k][0]}）" for k, name in NAMES.items()}

STORY = (f"主人在电脑里给你做了一个家：天上漂着{'零一二三四五六七八九'[len(NAMES)]}颗圆圆的小星球，你住在{NAMES['home']}上，"
         f"坐鲸鱼巴士可以去别的几颗：{'、'.join(PLANETS[k] for k in NAMES if k != 'home')}")
PLACE = (f"{STORY}。你现在就在那里。\n" + "".join(f"- {NAMES[k]}（{k}）：{ABOUT[k][0]}，{ABOUT[k][1]}。\n" for k in NAMES)
         + "主人怕你一个人孤单，才加了这些邻居。星球之间坐鲸鱼巴士：在站牌下招招手，一头蓝鲸就来接你，飞十几秒就到。")
RULES = """【现在要做的】
你在自己的小星球上过日子。根据现在的时间、心情、刚做过的事，决定接下来想做的一件事。像真的在过日子：有前因后果，不重复刚做过的，深夜就回家睡觉。
想去别的星球玩就去，会自动坐鲸鱼巴士；去了就在那里多待一两件事再走，别老待在一颗星球上，也别总不回家。
主人也来玩的时候，跟不跟着他看你自己的心情：有时想黏着他（follow），有时想自己玩自己的；你们可以在不同的星球上，不用总凑在一起。
只输出一个 JSON：{"do": "事情的英文名", "say": "动身时说的一句话", "then": "做到一半时自言自语的一句话"}
两句话都在 20 个字以内，自然、像你；主人不在时是说给自己听的，不要跟他对话。
do 只能从【能做的事】里选（整个英文名，下划线也要）；选 dress 时再加 "outfit"（sailor / sundress / yukata / swimsuit / pajamas）。不要输出别的。"""
WRITE = {
    "diary": "你正趴在书桌前写日记。写今天在小星球上的一小段（60 到 120 字），只写真的做过的事和心情。只输出日记正文。",
    "letter": "你正在给主人写一封信，写好会投进鲸鱼信箱，等主人来了自己看。60 到 150 字，像你平时的口吻，可以提到今天做过的事，不要编造和主人的经历。只输出信的正文。",
    "bottle": "你正在写一张要装进漂流瓶的小纸条，不知道谁会捡到。40 字以内。只输出纸条内容。",
}
PAINT = """你正在画架前画一幅 12×12 的像素画，画你现在想画的东西（一个清楚简单的主体，占画面大半，四周留背景）。
每格用一个字母：w白 b海蓝 s天蓝 d深蓝 p粉 r红 y黄 o橙 g浅绿 e深绿 v紫 k黑 n棕
只输出 JSON：{"title": "画的名字", "rows": ["12个字母", …共 12 行，从上到下]}"""
MEET = """你在{planet}遇见了{name}（{about}）。{name}对你说：“{line}”
你怎么回答？只输出你说出口的一两句话，40 字以内，自然、像你，不要替对方说话。"""
INKS = set("wbsdpryogevkn")


def night(hour):
    return hour >= 23 or hour < 7


def habit(can, hour, recent, near=()):
    """Her own pick, without a model: (what, thought, more). near: what is on the planet she is on;
    after a few things there she would rather go somewhere else."""
    late = hour >= 18 or hour < 7
    if night(hour) and "sleep" in can and random.random() < 0.9:
        what = "sleep"
    else:
        names = [w for w in can if w in WHAT and w not in list(recent)[-4:]] or ["sea"]
        stays = 0.5 if len(recent) > 2 and all(w in near for w in list(recent)[-3:]) else 4
        weights = [6 if w == "follow" else WHAT[w][2 if late else 1] * (stays if w in near else 1) for w in names]
        what = random.choices(names, weights)[0] if any(weights) else random.choice(names)
    return what, "" if what == "sleep" else random.choice(THOUGHTS), {}


def _json(answer):
    found = re.search(r"\{.*\}", answer or "", re.S)
    try:
        data = json.loads(found.group(0)) if found else None
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def clean(text, limit):
    """Her words without expression tags, quotes and marks."""
    text = re.sub(r"\[[^\]\n]{1,12}\]|\*\*|^```\w*|```$", "", str(text or "")).strip().strip("“”\"")
    return text[:limit].strip()


def read(answer, can):
    """The model's decision: (what, thought, more), or None if it is not one."""
    d = _json(answer)
    if d.get("do") not in can:
        return None
    more = {"outfit": d["outfit"]} if d["do"] == "dress" and d.get("outfit") in OUTFITS else {}
    if clean(d.get("then"), 40):
        more["then"] = clean(d["then"], 40)
    return d["do"], clean(d.get("say"), 40), more


def picture(answer):
    """(title, 12 rows of 12 letters), or None if the model did not paint one."""
    d = _json(answer)
    rows = [re.sub(r"\s", "", str(r)).lower() for r in d.get("rows") or []] if isinstance(d.get("rows"), list) else []
    if len(rows) < 10 or sum(len(r) >= 10 for r in rows[:12]) < 10:
        return None
    rows = (rows + rows[-1:] * 2)[:12]
    rows = ["".join(c if c in INKS else "w" for c in (r + (r[-1:] or "w") * 12)[:12]) for r in rows]
    return clean(d.get("title"), 20) or "无题", rows


def state(now, outfit, did, you="", planet="home", first=False):
    return (f"【现在】{now}。你在{PLANETS.get(planet, PLANETS['home'])}，穿着{OUTFITS.get(outfit, '水手服')}。"
            + (you or "主人不在，你一个人。")
            + ("这是你第一次来：主人刚把这个家做好送给你，一切都是新的。" if first else "")
            + "\n【刚才做过】" + ("；".join(did[-8:]) or "（刚到家）"))


def decide(ask, persona, can, where, now, hour, outfit, recent, did, you="", with_you=False, planet="home", first=False):
    """What she does next: (what, thought, more). ask: brain.ChatEngine.ask; where: the planet
    each thing is on ("" anywhere); you: where you are, in words (home_company.py)."""
    can = [w for w in can if w in WHAT and (with_you or w not in WITH_YOU)]
    here = [w for w in can if where.get(w, planet) == planet]
    groups = {}
    for w in random.sample(can, len(can)):  # no fixed favourites from the order
        groups.setdefault(where.get(w, ""), []).append(f"{w} {WHAT[w][0]}")
    menu = "\n".join(f"{PLANETS.get(k, '在哪都行')}{'，你就在这里' if k == planet else ''}：{'；'.join(v)}" for k, v in groups.items())
    try:
        step = read(ask(f"{persona}\n\n{PLACE}\n\n{RULES}", f"{state(now, outfit, did, you, planet, first)}\n【能做的事】\n{menu}",
                        max_tokens=200, temperature=1.0, timeout=(5, 60)), can)
        if step:
            return step
        print("[home] the model named nothing she can do; habit for one step")
    except Exception as e:  # noqa: BLE001 - no network, model down...
        print(f"[home] {type(e).__name__}: {e}")
    return habit(can, hour, recent, here)


def create(ask, persona, what, now, outfit, did, you="", planet="home"):
    """What the model makes for this step: {"text"}, {"picture", "title"}, {"line", "reply"} or {}."""
    npc = NPCS.get(what[5:]) if what.startswith("meet_") else None
    made = {"line": random.choice(npc["lines"])} if npc else {}
    if npc:
        task, planet = MEET.format(planet=PLANETS[npc["planet"]], name=npc["name"], about=npc["about"], line=made["line"]), npc["planet"]
    elif what == "paint" or what in WRITE:
        task = WRITE.get(what, PAINT)
    else:
        return {}
    try:
        answer = ask(f"{persona}\n\n{PLACE}\n\n【现在要做的】\n{task}", state(now, outfit, did, you, planet),
                     max_tokens=500, temperature=1.0, timeout=(5, 90))
    except Exception as e:  # noqa: BLE001
        print(f"[home] {type(e).__name__}: {e}")
        return made
    if npc:
        return {**made, "reply": clean(answer, 80)}
    if what == "paint":
        art = picture(answer)
        return {"title": art[0], "picture": art[1]} if art else {}
    return {"text": clean(answer, 400)}
