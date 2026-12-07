"""心事清单: things she means to bring up later ("明早问主人睡得好不好"), each with a time.

The chat model writes them after a stretch of talk and when she writes her diary
(brain.ChatEngine.plan_intentions); features/thoughts.py brings each one up when it is
due. Kept in data/intentions.json. No Qt here."""
import datetime
import json
import os
import re
import threading
import time

MAX_ITEMS = 8
STALE_AFTER = 36 * 3600  # a thought this long past its time is dropped, not brought up
LINE_RE = re.compile(r"^\s*[-*•]?\s*(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2})[:：](\d{2})\s*[|｜]\s*(.+?)\s*$")


def _same(a, b):
    """Roughly the same thought (the model rewords what it already has)."""
    a, b = re.sub(r"\W", "", a), re.sub(r"\W", "", b)
    return bool(a and b) and (a in b or b in a or a[:8] == b[:8])


def when_label(ts):
    t = datetime.datetime.fromtimestamp(ts)
    return f"{t.month}月{t.day}日 {t.hour:02d}:{t.minute:02d}"


class Intentions:
    def __init__(self, path):
        self.path = path
        self.lock = threading.Lock()
        self.items = self._load()  # [{"due": timestamp, "text": str, "made": timestamp}]

    def _load(self):
        try:
            with open(self.path, encoding="utf-8") as f:
                items = json.load(f)
            return [i for i in items if isinstance(i, dict) and i.get("text") and i.get("due")]
        except (OSError, ValueError):
            return []

    def _save(self):
        os.makedirs(os.path.dirname(self.path) or ".", exist_ok=True)
        tmp = self.path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(self.items, f, ensure_ascii=False, indent=1)
        os.replace(tmp, self.path)

    def listing(self):
        """What she already has in mind, for the model writing new ones."""
        with self.lock:
            return "\n".join(f"- {when_label(i['due'])} | {i['text']}" for i in self.items) or "（没有）"

    def add_from(self, answer, now=None):
        """Add the "- YYYY-MM-DD HH:MM | 想做的事" lines of a model answer. Returns how many."""
        now = now or time.time()
        added = 0
        with self.lock:
            for line in answer.splitlines():
                m = LINE_RE.match(line)
                if not m:
                    continue
                y, mo, d, h, mi, text = m.groups()
                try:
                    due = datetime.datetime(int(y), int(mo), int(d), int(h), int(mi)).timestamp()
                except ValueError:
                    continue
                text = text.strip()[:80]
                if due < now - 600 or due > now + 30 * 86400 or len(text) < 4:
                    continue  # already past, absurdly far off, or empty
                if any(_same(text, i["text"]) for i in self.items):
                    continue
                self.items.append({"due": due, "text": text, "made": now})
                added += 1
            if added:
                self.items.sort(key=lambda i: i["due"])
                del self.items[MAX_ITEMS:]
                self._save()
        return added

    def due(self, now=None):
        """The first thought whose time has come (stale ones are dropped on the way)."""
        now = now or time.time()
        with self.lock:
            fresh = [i for i in self.items if now - i["due"] < STALE_AFTER]
            if len(fresh) != len(self.items):
                self.items = fresh
                self._save()
            return next((i for i in self.items if i["due"] <= now), None)

    def done(self, item):
        with self.lock:
            if item in self.items:
                self.items.remove(item)
                self._save()

    def prompt_text(self, now=None):
        """For her system prompt: what she is planning, so she can mention it naturally."""
        now = now or time.time()
        with self.lock:
            ahead = [i for i in self.items if i["due"] > now][:3]
        if not ahead:
            return ""
        lines = "\n".join(f"- {when_label(i['due'])}：{i['text']}" for i in ahead)
        return f"【你心里记着、打算之后做的事】\n{lines}\n（到时候你会自己想起来；没到时间不用急着说。）"
