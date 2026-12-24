"""心事清单: things she means to bring up later ("明早问主人睡得好不好"), each with a time.

After a stretch of talk and on 退出 the chat model reads the conversation and writes them
(Intentions.plan); features/thoughts.py brings each one up when it is due.
Kept in data/intentions.json. No Qt here."""
import datetime
import json
import os
import re
import threading
import time

RULES = """你是亚托莉。回顾【刚才的相处】，想想之后有没有你自己想主动去做、去说、去问的事。
只记真正有由头的：
- 主人提到的、之后会有结果的事（考试、汇报、面试、出门、看病……）：在那件事之后问问怎么样了；
- 你自己说过或心里想着要做的事（比如“明天早上问他睡得好不好”“等他忙完再告诉他”）；
- 让你在意、想过一阵再关心一下的事（主人压力大、身体不舒服、熬夜……）。
不要记寒暄和玩笑，不要编造记录里没有的事；【已经记着的】里有的不要重复。没有就只输出“无”。
时间以【现在】为准换算成具体的日期和时刻：“明天早上”写 08:30，“中午”写 12:00，“晚上”写 20:00，“过一会儿”写一小时后；
主人的事要排在那件事结束之后。
输出格式：每条一行“- YYYY-MM-DD HH:MM | 想做的事”，用“我”的口吻写一句话，最多 3 条。只输出这些行。"""
WEEKDAYS = "一二三四五六日"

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

    def plan(self, ask, dialogue, now=None):
        """Have the model (ask: brain.ChatEngine.ask) note new thoughts from a conversation."""
        t = datetime.datetime.fromtimestamp(now or time.time())
        today = f"{t:%Y-%m-%d %H:%M}（星期{WEEKDAYS[t.weekday()]}）"
        answer = ask(RULES, f"【现在】{today}\n\n【已经记着的】\n{self.listing()}\n\n【刚才的相处】\n{dialogue}")
        return self.add_from(answer, now=now)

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

    def snapshot(self):
        """The list as it is now (a copy: the review thread may add to it meanwhile)."""
        with self.lock:
            return list(self.items)

    def remove(self, items):
        """Take these off the list (you deleted them in 她的记忆)."""
        with self.lock:
            kept = [i for i in self.items if not any(i is x for x in items)]
            if len(kept) != len(self.items):
                self.items = kept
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
