"""Who may drop in for a moment (duet.py): two of those who live in Home, from the files made for them there. Without the files nobody comes."""
import json
import os
import random
import time

from . import pack

FOLDER = os.path.join(os.path.dirname(pack.FOLDER), "residents")
FRIENDS = {"chiffon": "雪纺", "eku": "库库"}
SIZE = {"chiffon": 1.07, "eku": 1.28}    # how tall beside her, as in Home
# faces as acts.py knows them → what they are called in this one's file (those it has by the same name need none)
FACES = {"eku": {"微笑1": "微笑 1", "微笑2": "微笑 2", "好耶": "超开心", "开心2": "超开心", "爱心2": "满足得意", "爱心1": "满足得意"}}
DAILY, WINTER = ("日常", "裙子礼服"), "冬天和节日"
FESTIVE = ("圣诞", "Noël", "诺艾尔", "Bellivelle")
NEVER = ("evilfall_armor", "pvz_zombie", "z9_anniversary_gift", "warm_8pm")


def there():
    """{id: name} of those whose files are here."""
    return {i: n for i, n in FRIENDS.items() if all(os.path.isfile(os.path.join(FOLDER, i + end)) for end in (".bin", ".webp", ".faces.bin"))}


def wears(who, day=None):
    """What she has on today: something decent for the season, the same all day."""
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
    pick = random.Random(f"{who}{day.tm_year}{day.tm_yday}").choice(sorted(fits) or ["original"])
    return "" if pick == "original" else pick


def faces(who):
    points, looks = pack.faces(who)
    return points, {**looks, **{a: looks[b] for a, b in FACES.get(who, {}).items() if b in looks}}
