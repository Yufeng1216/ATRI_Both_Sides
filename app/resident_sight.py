"""What a resident saw, in words. While they think or talk they have the picture itself (resident_model.py); with the same
answer they write one line of what was on it, which stays with them (resident_memory.py), and the picture is thrown away."""
import json
import re
import time

from memories import ago

KEY, MOST = "sight", 5
IN_JSON = '\nJSON 里再加一项："seen": "附来的画面里有什么，客观的一句，三十字以内"'
IN_TALK = "\n（附了你眼前的画面。说完话以后，在最后加上 <看到 画面里有什么，客观的一句，三十字以内>，这一段他听不到。）"


def _kept(m):
    try:
        return [(float(at), str(text)) for at, text in json.loads(m.note(KEY) or "[]")]
    except (ValueError, TypeError):
        return []


def keep(m, text):
    text = " ".join(str(text or "").split())[:60]
    if text:
        m.note(KEY, json.dumps([*_kept(m), (time.time(), text)][-MOST:], ensure_ascii=False))


def told(m):
    """For a prompt."""
    kept = _kept(m)
    return "【不久前亲眼看到的】" + "；".join(f"{ago(at)}：{text}" for at, text in kept) if kept else ""


def apart(answer):
    """(what is said aloud, what was seen)"""
    seen = re.search(r"<看到[：:\s]*([^>]*)", answer)
    return re.sub(r"<看到[^>]*(>|$)", "", answer), seen.group(1) if seen else ""
