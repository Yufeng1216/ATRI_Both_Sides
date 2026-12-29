"""How somebody talks: not only what their file says of their speech, but how it changes with the moment. `manner` in
home/residents/<id>.json: length, tired, happy, shy, upset, never, and a few sentences only they would say."""
import re

import examples

WHEN = (("tired", re.compile("累|困|疲|乏")), ("upset", re.compile("难过|生气|烦|委屈|失落|担心|焦")), ("happy", re.compile("开心|高兴|兴奋|雀跃|期待|得意|满足")), ("shy", re.compile("害羞|不好意思|紧张|尴尬")))
EVERY = 4


def speech(w, talk=None):
    """talk: the id of the conversation it is for; some of their `talks` stand there then, others the next time."""
    m = w.get("manner") or {}
    return "\n".join(filter(None, [
        f"说话方式：{w['speech']}", f"一次说多长：{m['length']}。" if m.get("length") else "", f"从来不这样说话：{m['never']}。" if m.get("never") else "",
        "你平时这样答话（学语气和长短，不照抄内容）：\n" + "\n".join(f"他：{a}\n你：{b}" for a, b in examples.some(w["talks"], 3, f"{w.get('id')} {talk}"))
        if talk and w.get("talks") else "只有这个人会说的话（学语气，不照抄）：" + " / ".join(m["says"]) if m.get("says") else ""]))


def moment(w, feel="", mood=""):
    """What the moment does to it."""
    m = w.get("manner") or {}
    now = [m[k] for k, sign in WHEN if m.get(k) and sign.search(f"{mood}；{feel}")]
    return f"所以你现在说话：{'；'.join(now[:2])}。" if now else ""


def remind(w, name, said):
    """In a long talk everyone slips into the same smooth voice: a word in between, and not the same opening again and again."""
    mine = [x for n, x in said if n == name]
    if not mine:
        return ""
    opens = [re.match(r"[\w\u4e00-\u9fff]{1,2}", x) for x in mine[-3:]]
    opens = [o.group(0) for o in opens if o]
    out = [f"你最近几句都用“{opens[-1]}”开头，这次换一种"] if len(opens) > 1 and opens.count(opens[-1]) > 1 else []
    if sum(x.rstrip().endswith(("？", "?")) for x in mine[-2:]) == 2:
        out.append("这次不要用问句结尾")
    m = w.get("manner") or {}
    if len(mine) % EVERY == 0:
        out.append(f"还是你自己的样子：{m.get('length') or w['speech']}；{m.get('never') or w['character'][:40]}")
    return f"（{'；'.join(out)}。）\n" if out else ""
