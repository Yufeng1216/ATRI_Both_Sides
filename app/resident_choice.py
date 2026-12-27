"""What somebody puts on and what their body does, in their own hands: they look into their own cupboard (home/residents_closet.js) and
choose, and they say in their own words what they do with their hands and face; home/page/motions.js finds the motion that comes nearest.
No list of either stands in a prompt that somebody would have to keep."""
import re

WEAR = ('\n【你的衣柜】是这个人此刻打开柜子真的看得见的衣服。要不要换、换哪件，由这个人自己定：看天气、等下要去哪里和做什么、现在的心情，最近穿过的先放一放；要睡了就换睡觉穿的。没必要就不换。\n'
        'JSON 里再加一项："wear": 想换上的那件的编号，不换就 null')
ACT = "用自己的话写，每个不超过十个字，具体到身体怎么动，像“踮着脚张望”这样"
MARKS = re.compile(r"^\s*(走|安静|带路|看到|换上)")


def cupboard(msg):
    """For a prompt, or "" while they are not at home before it."""
    there = msg.get("closet") or []
    if not there:
        return ""
    names = {i: text for i, text in there}
    wore = "；".join(names[i] for i in msg.get("wore") or [] if i in names and i != msg.get("wearing"))
    return ("\n\n【你的衣柜】\n" + "；".join(f"{n} {text}" for n, (_, text) in enumerate(there, 1))
            + (f"\n身上穿着：{names[msg['wearing']]}。" if msg.get("wearing") in names else "") + (f"\n最近穿过：{wore}。" if wore else ""))


def chosen(msg, number):
    """The one that was meant, or ""."""
    there = msg.get("closet") or []
    if isinstance(number, str) and number.strip().isdigit():
        number = int(number)
    return there[number - 1][0] if isinstance(number, int) and not isinstance(number, bool) and 0 < number <= len(there) else ""


def act(text):
    """What the body does, as it was said: short, without marks."""
    return re.sub(r"[<>（）()\"“”。，、\s]+", "", str(text or ""))[:14]


def acts(some):
    return [a for a in (act(x) for x in (some if isinstance(some, list) else [])[:4]) if a]


def said(answer):
    """The first <mark> of an answer that is something the body does."""
    return next((act(x) for x in re.findall(r"<([^>]*)>", answer) if x.strip() and not MARKS.match(x)), "")
