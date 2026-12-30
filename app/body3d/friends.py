"""Who may drop in for a moment (duet.py): two of those who live in Home, from the files made for them there. Without the files nobody comes."""
import json
import os
import random
import re
import time

from . import pack

FOLDER = os.path.join(os.path.dirname(pack.FOLDER), "residents")
FRIENDS = {"chiffon": "雪纺", "eku": "库库"}
LOOKS = {"chiffon": "你的好朋友雪纺：浅色长发、猫耳，和你差不多高", "eku": "你的好朋友库库：棕色长发，比你高一大截"}
KINDS = {"dance": "和{}跳舞", "pat": "{}摸头", "clap": "{}击掌"}    # the actions (acts.py)
DID = {"dance": "和你拉着手跳了一小段舞", "pat": "摸了摸你的头", "clap": "和你击了个掌"}
# how they are written, by you, by whatever writes down what you say, and by her
NAMES = {"chiffon": "雪纺|雪坊|雪芳|雪仿|雪访|chiffon", "eku": "库库|酷酷|裤裤|苦苦|哭哭|ku ?ku|eku"}
WHO = "(?:" + "|".join(NAMES.values()) + "|你的?(?:好|小)?朋友|你的?(?:闺蜜|姐妹)|好朋友|朋友(?=.{0,3}陪你))"
WHAT = {"dance": "舞|dance", "pat": "摸|揉", "clap": "击掌|击个掌|拍手|high ?five"}
CALL = re.compile(f"(?:召唤|呼叫|呼唤|邀请|叫来|喊来|找来|请来)[^，。！？,!?]{{0,8}}{WHO}"
                  f"|(?:叫|喊|让|请|唤|找|约|把|想看|想要|要)[^，。！？,!?]{{0,8}}{WHO}[^。！？!?]{{0,8}}?(?:来|陪|跳|摸|击|玩|出现|现身)"
                  f"|(?:叫|喊|唤)[^，。！？,!?]{{0,6}}{WHO}(?:吧|啊|呀|一下|嘛)?(?:$|[，。！？,!?])"
                  f"|(?:和|跟){WHO}[^，。！？,!?]{{0,4}}(?:跳|击个?掌|玩)"
                  f"|{WHO}[^，。！？,!?]{{0,4}}(?:快来|过来|出来|来吧|来一下|来玩|来陪|来跳|来摸|来击|跳个|跳支|在吗|呢$)", re.I)
NOT_NOW = re.compile("别|不要|不用|不想|不许|不准|刚才|刚刚|昨天|上次|之前|为什么|怎么|叫不|了吗|过.{0,3}吗|是谁|来了|走了")
SIZE = {"chiffon": 1.07, "eku": 1.28}    # how tall beside her, as in Home
# faces as acts.py knows them → what they are called in this one's file (those it has by the same name need none)
FACES = {"eku": {"微笑1": "微笑 1", "微笑2": "微笑 2", "好耶": "超开心", "开心2": "超开心", "爱心2": "满足得意", "爱心1": "满足得意"}}
DAILY, WINTER = ("日常", "裙子礼服"), "冬天和节日"
FESTIVE = ("圣诞", "Noël", "诺艾尔", "Bellivelle")
NEVER = ("evilfall_armor", "pvz_zombie", "z9_anniversary_gift", "warm_8pm")
_wore = {}    # {id: what she had on the last time}


def there():
    """{id: name} of those whose files are here."""
    return {i: n for i, n in FRIENDS.items() if all(os.path.isfile(os.path.join(FOLDER, i + end)) for end in (".bin", ".webp", ".faces.bin"))}


def named(words):
    """Which of them is meant, or ""."""
    return next((who for who, how in NAMES.items() if re.search(how, words, re.I)), "")


def called(words):
    """(what for, who) if you ask here for one of them to come, either of it "" where you leave it open; else None."""
    if NOT_NOW.search(words) or not CALL.search(words):
        return None
    return next((kind for kind, how in WHAT.items() if re.search(how, words, re.I)), ""), named(words)


def meant(tag):
    """The same for what she writes herself: enough that one of them is in it."""
    if not re.search(WHO + "|朋友", tag, re.I):
        return None
    return next((kind for kind, how in WHAT.items() if re.search(how, tag, re.I)), ""), named(tag)


def wears(who, day=None):
    """What she has on this time: any of the decent things for the season, but not what she wore the last time."""
    day = day or time.localtime()
    try:
        with open(os.path.join(FOLDER, who + ".closet.json"), encoding="utf-8") as f:
            closet = json.load(f)
    except (OSError, ValueError):
        return ""
    month, xmas = day.tm_mon, day.tm_mon == 12 and 18 <= day.tm_mday <= 25
    fits = []
    for i, o in closet.items():
        warm = 0.45 * o["sleeve"] + 0.35 * o["leg"] + (0.4 if o["group"] == WINTER else 0)
        festive = any(w in o["name"] for w in FESTIVE)
        season = warm >= 0.55 if month in (11, 12, 1, 2, 3) else warm <= 0.35 if month in (6, 7, 8, 9) else 0.3 <= warm <= 0.75
        if (o["group"] in DAILY or o["group"] == WINTER) and o["leg"] >= 0.14 and i not in NEVER and (season and not festive or xmas and festive) \
                and (i == "original" or os.path.isfile(os.path.join(FOLDER, f"{who}.{i}.bin"))):
            fits.append(i)
    pick = random.choice([i for i in fits if i != _wore.get(who)] or fits or ["original"])
    _wore[who] = pick
    return "" if pick == "original" else pick


def faces(who):
    points, looks = pack.faces(who)
    return points, {**looks, **{a: looks[b] for a, b in FACES.get(who, {}).items() if b in looks}}
