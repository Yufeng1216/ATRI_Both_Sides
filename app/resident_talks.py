"""A talk is kept word for word until it has been thought over: when the network fails just then, or Home is closed in the middle of
a sentence, nothing of it is lost; it is gone over later. Until then the last of it is still in their ear, if you come back at once."""
import json
import time

KEY, TRIES, LAST, MOST = "unfinished", 4, 8, 20


def waiting(m):
    try:
        kept = json.loads(m.note(KEY) or "[]")
    except ValueError:
        return []
    return [t for t in kept if isinstance(t, dict) and t.get("id") and isinstance(t.get("said"), list)] if isinstance(kept, list) else []


def _save(m, talks):
    m.note(KEY, json.dumps(talks[-MOST:], ensure_ascii=False))


def keep(m, t):
    """After every word: t is the running talk of home_residents.py."""
    one = {"id": t["id"], "said": t["said"][-60:], "ward": t["msg"].get("ward") or "", "weather": t["msg"].get("weather") or "", "at": time.time(), "tries": 0}
    with m.open():
        _save(m, [x for x in waiting(m) if x["id"] != t["id"]] + [one])


def done(m, talk):
    with m.open():
        _save(m, [x for x in waiting(m) if x["id"] != talk])


def failed(m, talk):
    """The model did answer, but with nothing of use (no network does not count, however long it lasts). True when it has been tried often enough: then the bare fact that you talked has to do."""
    with m.open():
        all_ = waiting(m)
        for x in all_:
            if x["id"] == talk:
                x["tries"] = int(x.get("tries") or 0) + 1
        _save(m, all_)
    return any(x["id"] == talk and x["tries"] >= TRIES for x in all_)


def words(talk):
    return "\n".join(f"{n}：{x}" for n, x in talk["said"])


def in_ear(m, but=""):
    """For a prompt: what was said a moment ago and has not become a memory yet."""
    late = [x for x in waiting(m) if x["id"] != but and time.time() - x["at"] < 86400]
    return "刚才你们还说过（接得上，别重复问）：\n" + "\n".join(f"{n}：{x}" for n, x in late[-1]["said"][-LAST:]) if late else ""
