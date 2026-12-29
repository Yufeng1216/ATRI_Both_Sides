"""What one mind remembers: an SQLite file of its own for ATRI (data/memory.db) and for each resident (data/home/residents/<id>.db).

One table for all kinds (`kind`): 经历 something lived through, 认识 what one has come to know, 约定 what was agreed, 往事 from
before the story began. `source` says how one knows it (亲历, 听说, 推测), `event` which real happening it comes from: the
same happening never makes two memories. Nothing is thrown away when it turns out wrong: `status` leaves it out from then on.

Remembering (recall) goes by the words of the moment, the person, the place and the weather, and finds nothing when nothing
fits. Being looked up does not make a memory stronger; only having really been spoken of does (told)."""
import contextlib
import math
import os
import re
import sqlite3
import threading
import time

import memory_care

DAY = 86400
FIELDS = """id INTEGER PRIMARY KEY, kind TEXT NOT NULL, text TEXT NOT NULL, people TEXT DEFAULT '', place TEXT DEFAULT '', weather TEXT DEFAULT '',
 at REAL, times TEXT DEFAULT '', weight INTEGER DEFAULT 2, feeling TEXT DEFAULT '', source TEXT DEFAULT '亲历', trust INTEGER DEFAULT 0,
 event TEXT, evidence TEXT DEFAULT '', status TEXT DEFAULT 'active', due REAL, spoken INTEGER DEFAULT 0, spoken_at REAL, made REAL"""
# active; faint: only something that fits very well still brings it back; the rest never comes back: corrected, forgotten (by hand), done, missed, off
LATELY = re.compile(r"今天|昨天|前天|刚才|最近|这几天|干嘛|干什么|做了什么|做什么了|发生")
EVERYDAY = set("今天 昨天 前天 刚才 最近 觉得 什么 怎么 为什 一个 一起 我们 他们 你们 知道 可以 没有 时候 就是 还是 这个 那个 现在 还记 记得 那次 这次 上次 有点 真的 喜欢 自己 那里 这里 哪里 事情".split())  # in a question they say nothing of what it is about
COMMON = set("的了是在我你他她们这那有和也都就不很说着个一上下到去来要会没吗呢吧啊呀")


def words(text):
    """What a text is about, roughly: pairs of characters for Chinese, whole words for the rest."""
    out = set(re.findall(r"[a-z0-9]{2,}", text.lower()))
    for run in re.findall(r"[\u4e00-\u9fff]+", text):
        out.update(run[i:i + 2] for i in range(len(run) - 1) if not (run[i] in COMMON and run[i + 1] in COMMON))
    return out


def alike(a, b):
    """0..1: how much of the shorter of two texts is in the other."""
    a, b = words(a), words(b)
    return len(a & b) / min(len(a), len(b)) if a and b else 0.0


def same(a, b):
    """The same fact, but for a word or a mark; 喜欢猫 and 喜欢狗 are two."""
    a, b = re.sub(r"\W|[的了呢呀啊]", "", a), re.sub(r"\W|[的了呢呀啊]", "", b)
    return a == b


DAYS = {"大前天": -3, "前天": -2, "昨天": -1, "昨晚": -1, "今天": 0, "今晚": 0, "明天": 1, "明晚": 1, "后天": 2, "大后天": 3}
YEARS = {"大前年": -3, "前年": -2, "去年": -1, "今年": 0, "明年": 1, "后年": 2}
SAID = re.compile(r"(?:(大前天|(?<![以从之目])前天|昨天|昨晚|今天|今晚|(?<!聪)明天|明晚|大后天|(?<!先)后天|大前年|(?<![以从之])前年|(?<!过)去年|今年|明年|后年)"
                  r"|(?<![上下])(上|这|下)个?(?:周|星期|礼拜)(?:([二三四五六日天末]|一(?![直起样边定些共]))|(?![\w]))|(?<![上下])(上|这|下)个月)(?:（\d{4}年[\d月日]*）)?")


def dated(text, at=None):
    """The same words as they still hold in years: 明年 -> 2027年, 下周五 -> 2027年1月8日, by the day they were said (at). Worked out
    here and not by the model, which slips over dates."""
    t = time.localtime(at or time.time())

    def day(n):
        return "{0}年{1}月{2}日".format(*time.localtime(time.mktime((t.tm_year, t.tm_mon, t.tm_mday + n, 12, 0, 0, 0, 0, -1))))

    def one(m):
        word, week, on, month = m.groups()
        if week:
            monday = {"上": -7, "这": 0, "下": 7}[week] - t.tm_wday
            return day(monday) + "那一周" if not on else day(monday + 5) + "那个周末" if on == "末" else day(monday + "一二三四五六日".index(on.replace("天", "日")))
        if month:
            n = t.tm_year * 12 + t.tm_mon - 1 + {"上": -1, "这": 0, "下": 1}[month]
            return f"{n // 12}年{n % 12 + 1}月"
        return f"{t.tm_year + YEARS[word]}年" if word in YEARS else day(DAYS[word]) + ("晚上" if word.endswith("晚") else "")
    return SAID.sub(one, text or "")


def ago(then, now=None):
    """When that was, as one would say it: the longer ago, the vaguer."""
    now = now or time.time()
    days = round((time.mktime(time.localtime(now)[:3] + (12, 0, 0, 0, 0, -1)) - time.mktime(time.localtime(then)[:3] + (12, 0, 0, 0, 0, -1))) / DAY)
    if days <= 0:
        return "刚才" if now - then < 1800 else "今天"
    return "昨天" if days == 1 else "前天" if days == 2 else f"{days} 天前" if days < 14 else f"{days // 7} 个星期前" if days < 60 else f"{days // 30} 个月前" if days < 365 else "一年多以前" if days < 730 else f"{days // 365} 年前"


class Memories:
    def __init__(self, path):
        self.path, self.lock, self.db, self.deep = path, threading.RLock(), None, 0
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        memory_care.guard(path)
        with self.open():
            self.db.execute(f"CREATE TABLE IF NOT EXISTS memory ({FIELDS})")
            self.db.execute("CREATE UNIQUE INDEX IF NOT EXISTS once ON memory (kind, event) WHERE event IS NOT NULL")
            self.db.execute("CREATE TABLE IF NOT EXISTS note (key TEXT PRIMARY KEY, value TEXT)")

    @contextlib.contextmanager
    def open(self):
        """The file is open only while it is needed (it may be copied or deleted at any other time); all or nothing is written."""
        with self.lock:
            if not self.deep:
                self.db = sqlite3.connect(self.path, timeout=10, isolation_level=None, check_same_thread=False)
                self.db.row_factory = sqlite3.Row
                self.db.execute("BEGIN")
            self.deep += 1
            try:
                yield
                if self.deep == 1:
                    self.db.execute("COMMIT")
            finally:
                self.deep -= 1
                if not self.deep:
                    self.db.close()
                    self.db = None

    # ----- writing -----
    def add(self, kind, text, **more):
        """Its id; when that happening is remembered already, or the same thing known, the id of what is there."""
        text = re.sub(r"\s+", " ", str(text)).strip()
        if not text:
            return None
        with self.open():
            if more.get("event"):
                there = self.db.execute("SELECT id FROM memory WHERE kind = ? AND event = ?", (kind, more["event"])).fetchone()
                if there:
                    return there["id"]
            if kind == "认识":
                for m in self.all(kind, person=more.get("people")):
                    if same(m["text"], text):
                        self.db.execute("UPDATE memory SET weight = MIN(5, weight + 1) WHERE id = ?", (m["id"],))
                        return m["id"]
            row = {"at": time.time(), "made": time.time(), **{k: v for k, v in more.items() if v is not None}, "kind": kind, "text": text}
            row["weight"] = max(1, min(5, int(row.get("weight", 2))))
            return self.db.execute(f"INSERT INTO memory ({', '.join(row)}) VALUES ({', '.join('?' * len(row))})", list(row.values())).lastrowid

    def mark(self, ids, status):
        with self.open():
            self.db.executemany("UPDATE memory SET status = ? WHERE id = ?", [(status, i) for i in ids])

    def correct(self, old, text, **more):
        """One was wrong about it: from now on this counts. The old one stays to be looked at."""
        with self.open():
            was = self.get(old)
            if not was or was["status"] not in ("active", "faint"):
                return None
            self.mark([old], "corrected")
            return self.add(was["kind"], text, **{"people": was["people"], "place": was["place"], "weight": was["weight"], "evidence": f"改正 {old}", **more})

    def told(self, ids, now=None):
        """It has been spoken of: kept longer, and not brought up again at once."""
        with self.open():
            self.db.executemany("UPDATE memory SET spoken = spoken + 1, spoken_at = ? WHERE id = ?", [(now or time.time(), i) for i in ids])

    def once(self, key):
        """True the first time; so that nothing is counted twice after a crash or a second try."""
        with self.open():
            return self.db.execute("INSERT OR IGNORE INTO note VALUES (?, '1')", (key,)).rowcount > 0

    def note(self, key, value=None):
        """A small thing kept by name; with a value, set it."""
        with self.open():
            if value is not None:
                self.db.execute("INSERT INTO note VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value", (key, str(value)))
            row = self.db.execute("SELECT value FROM note WHERE key = ?", (key,)).fetchone()
        return row["value"] if row else ""

    # ----- reading -----
    def get(self, i):
        with self.open():
            row = self.db.execute("SELECT * FROM memory WHERE id = ?", (i,)).fetchone()
        return dict(row) if row else None

    def all(self, *kinds, person=None, status=("active",)):
        sql = f"SELECT * FROM memory WHERE status IN ({', '.join('?' * len(status))})" + (f" AND kind IN ({', '.join('?' * len(kinds))})" if kinds else "")
        with self.open():
            rows = [dict(r) for r in self.db.execute(sql + " ORDER BY at, id", [*status, *kinds])]
        return [r for r in rows if person is None or person in r["people"].split(",")]

    @staticmethod
    def strength(m, now):
        """1 fresh .. 0 gone: what mattered little is dim after days, what mattered much after a year or more."""
        if m["kind"] in ("往事", "约定", "认识"):
            return 1.0
        return math.exp(-max(0, now - (m["at"] or now)) / DAY / (4 * 2.6 ** (m["weight"] - 1) * (1 + 0.5 * min(4, m["spoken"]))))

    def recall(self, cue, kinds=(), person=None, place="", weather="", trust=9, limit=4, now=None, skip=()):
        """What comes to mind, the best first; often nothing. trust: how far one trusts whom one is with: more private things stay out."""
        now = now or time.time()
        known = [m for m in self.all(*kinds, status=("active", "faint")) if m["trust"] <= trust and m["id"] not in skip]
        about = words(cue) - EVERYDAY
        bags = {m["id"]: words(f"{m['text']} {m['feeling']}") for m in known}
        common = {}
        for bag in bags.values():
            for w in bag:
                common[w] = common.get(w, 0) + 1
        found = []
        for m in known:
            shared = about & bags[m["id"]]
            fits = sum(math.log(1 + (len(known) + 8) / common[w]) for w in shared) / (1 + 0.25 * math.sqrt(len(bags[m["id"]])))
            around = (0.8 if place and m["place"] and (place in m["place"] or m["place"] in place) else 0) + (0.7 if weather and m["weather"] == weather and m["kind"] == "经历" else 0)
            if LATELY.search(cue) and m["kind"] == "经历" and m["status"] == "active" and now - (m["at"] or 0) < 3 * DAY:
                fits += 1.6  # "what did you do today?"
            if fits < (3.0 if m["status"] == "faint" else 1.1) and around < 1.4:
                continue
            just = m["spoken_at"] and now - m["spoken_at"] < DAY
            score = (fits + around + (0.4 if person and person in m["people"].split(",") else 0)) * (0.55 + 0.12 * m["weight"]) * (0.35 + 0.65 * self.strength(m, now)) * (0.5 if just else 1)
            found.append((score, m))
        out, seen = [], set()
        for score, m in sorted(found, key=lambda x: -x[0]):
            if score < 0.75 or len(out) >= limit:
                break
            if (m["event"] or m["id"]) not in seen and not any(alike(m["text"], o["text"]) > 0.8 for o in out):
                seen.add(m["event"] or m["id"])
                out.append(m)
        return out

    def spoken_in(self, memories, text):
        """Those of them that a spoken text really speaks of."""
        said = words(text)
        return [m["id"] for m in memories if len(said & words(m["text"])) >= 3 and len(said & words(m["text"])) >= 0.2 * len(words(m["text"]))]

    @staticmethod
    def line(m, now=None):
        """One memory as it is put before the model."""
        now = now or time.time()
        then = time.localtime(m["at"] or now)  # always with its year: next year the same day comes again
        when = m["times"] or (f"{then.tm_year}年{then.tm_mon}月{then.tm_mday}日，{ago(m['at'], now)}" if m["at"] and m["kind"] == "经历" else "")
        if m["kind"] == "经历" and Memories.strength(m, now) < 0.25:
            when = f"{then.tm_year}年{then.tm_mon}月有一次（细节记不清了）"
        return (f"{when}：" if when else "") + m["text"] + (f"（{m['feeling']}）" if m["feeling"] else "") + ("［听说的，不是亲眼所见］" if m["source"] == "听说" else "［你自己猜的，不一定对］" if m["source"] == "推测" else "")
