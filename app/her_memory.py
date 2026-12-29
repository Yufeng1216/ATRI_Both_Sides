"""ATRI's own memory (memories.py, data/memory.db): what she knows about you, and what she has lived through, with you or
without you, on the desktop and in Home.

data/memory.md is the same for you to read and edit: the facts on top, her experiences below, one a line. It is written anew
whenever something changes; what you change or delete there counts from her next answer on, and a deleted line never comes back.
The facts are always before her; an experience only when something reminds her of it."""
import hashlib
import json
import os
import re
import time

import requests

import safe_file

from memories import Memories, alike, dated
from memory_care import grounded
from memory_text import format_memory, parse_memory

HEAD = "## 经历"
SHOWN = 80  # so many of her last experiences are written into the file
ME = "主人"
RULES = """你是亚托莉，在回想刚过去的这段时间，挑出以后还值得记起的经历。读【这段时间的记录】，“我”是你，“主人”是他，括号里是发生过的事。
只写真的发生过的：一起做了什么、聊到什么要紧的、他让你高兴或难过的事、你自己在小星球上遇到的谁和做的事。
说过“下次”“以后”的只是打算，不能写成已经做过。寒暄、测试、重复的小事不写。小星球是主人在电脑里做的虚拟世界，在那里发生的要写明是在小星球上。
【已经记得的】里有的不要再写。没有值得记的就输出 {"lived": []}。密码、账号、地址、电话这类原文不要写。
只输出 JSON：{"lived": [{"what": "我……，一句话，写清和谁、在哪、发生了什么", "feeling": "二十个字以内", "weight": 1 到 5 的整数}]}，最多 3 条。
feeling 是你自己心里最真实的感受，对自己坦白：你爱逞强嘴硬，当时没说出口的真心话也写在这里，不要照搬嘴上的话，也不要编造。
weight：1 过几天就会淡的小事，3 会记几个月，5 一辈子都忘不了，大多数是 2。"""


class HerMemory:
    def __init__(self, view, db=None):
        self.view = view
        self.db = Memories(db or os.path.splitext(view)[0] + ".db")
        self.stamp = None
        self.text = ""
        self.sync()

    # ----- the file you can read and edit -----
    def _lines(self):
        return [(f"{time.strftime('%Y-%m-%d', time.localtime(m['at']))}：{m['text']}" + (f"（{m['feeling']}）" if m["feeling"] else ""), m["id"]) for m in self.db.all("经历")[-SHOWN:]]

    def _write(self):
        self.text = format_memory([m["text"] for m in self.db.all("认识")])
        lived = "\n".join(f"- {line}" for line, _ in reversed(self._lines()))
        text = "\n\n".join(filter(None, [self.text, f"{HEAD}\n\n{lived}" if lived else ""]))
        text = text + "\n" if text else ""
        safe_file.write(self.view, text)
        self.db.note("view", self._sum(text))
        self.stamp = self._stamp()

    @staticmethod
    def _sum(text):
        return hashlib.sha1(text.strip().encode()).hexdigest()

    def _stamp(self):
        try:
            s = os.stat(self.view)
            return s.st_mtime_ns, s.st_size
        except OSError:
            return None

    def sync(self):
        """Take over what you changed in the file."""
        with self.db.lock:
            stamp = self._stamp()
            if stamp == self.stamp and self.stamp:
                return
            try:
                with open(self.view, encoding="utf-8-sig") as f:
                    text = f.read()
            except (OSError, UnicodeDecodeError):
                if os.path.exists(self.view):
                    return  # being written at this moment
                text = ""
            if safe_file.damaged(text):  # nobody deleted these lines: written anew from the database
                print("[memory] the readable copy was damaged and is written anew")
                self._write()
                return
            was = self.db.note("view")
            if was == self._sum(text) or not was and not text:
                self.stamp, self.text = stamp, format_memory([m["text"] for m in self.db.all("认识")])
                return
            facts, _, lived = text.partition(HEAD)
            facts = parse_memory(facts)
            known = {m["text"]: m["id"] for m in self.db.all("认识")}
            self.db.mark([i for t, i in known.items() if t not in facts], "forgotten")
            for t in facts:
                if t not in known:
                    self.db.add("认识", t, weight=3, people=ME)
            there = dict(self._lines())
            kept = [re.sub(r"^[-*•]\s*", "", line.strip()) for line in lived.splitlines() if line.strip()]
            self.db.mark([i for line, i in there.items() if line not in kept], "forgotten")
            for line in kept:
                if line not in there:
                    day = re.match(r"(\d{4}-\d{1,2}-\d{1,2})[：:]\s*(.+)", line)
                    try:
                        at = time.mktime(time.strptime(day.group(1), "%Y-%m-%d")) + 43200 if day else time.time()
                    except (ValueError, OverflowError):
                        at, day = time.time(), None
                    self.db.add("经历", day.group(2) if day else line, people=ME, at=at, weight=3)
            self._write()

    # ----- what she knows about you -----
    def facts(self):
        self.sync()
        return self.text

    def save(self, text, answer=""):
        """The list as brain.merge_memory left it. What is no longer in it was corrected, or only had to make room."""
        self.sync()
        new = parse_memory(text)
        gone = "\n".join(line for line in answer.splitlines() if "删除" in line)
        for m in self.db.all("认识"):
            if m["text"] not in new:
                same = m["text"].partition("：")[0]
                changed = alike(m["text"], gone) > 0.7 or any(n.partition("：")[0] == same and n not in self.text for n in new)
                self.db.mark([m["id"]], "corrected" if changed else "faint")
        known = {m["text"] for m in self.db.all("认识")}
        never = {m["text"] for m in self.db.all("认识", status=("forgotten",))}
        for t in new:
            if t not in known and t not in never:
                self.db.add("认识", t, weight=3, people=ME)
        self._write()

    # ----- the window (memory_view.py) -----
    def known(self):
        """The facts about you, in the order of the file."""
        order = parse_memory(self.facts())
        return sorted(self.db.all("认识"), key=lambda m: order.index(m["text"]) if m["text"] in order else len(order))

    def experiences(self):
        self.sync()
        return self.db.all("经历")[::-1]

    def forget(self, ids):
        """You deleted these: they never come back, an older copy of the same words neither."""
        with self.db.lock:
            self.sync()
            gone = {(m["kind"], m["text"]) for m in map(self.db.get, ids) if m}
            self.db.mark([m["id"] for m in self.db.all(status=("active", "faint")) if (m["kind"], m["text"]) in gone], "forgotten")
            self._write()

    def edit(self, i, text):
        """You put a fact right: the new line counts from her next answer."""
        line = parse_memory(format_memory(parse_memory(re.sub(r"\s+", " ", text))))
        with self.db.lock:
            self.sync()
            was = self.db.get(i)
            if not line or was["status"] != "active" or was["text"] == line[0]:
                return
            with self.db.open():
                self.db.mark([i], "corrected")
                self.db.add("认识", line[0], weight=3, people=ME, evidence=f"改正 {i}")
            self._write()

    # ----- what she lived through -----
    def lived(self, what, **more):
        """One experience (home: what she did with somebody there). Once for each happening."""
        i = self.db.add("经历", what, **more)
        self._write()
        return i

    def live(self, dialogue, messages, ask):
        """After a talk: what of it stays. False when the model did not answer, so that it is tried again."""
        if sum(1 for m in messages if m["role"] == "user") < 3:
            return True
        times = [m["t"] for m in messages if m.get("t")] or [time.time()]
        key = f"lived {min(times):.0f}-{max(times):.0f}"
        if self.db.note(key):
            return True
        near = [m["text"] for m in self.db.all("经历") if m["at"] > min(times) - 3 * 86400][-12:]
        gone = [m["text"] for m in self.db.all("经历", status=("forgotten",))]
        try:
            answer = ask(RULES, "【已经记得的】\n" + ("\n".join(near) or "（没有）") + f"\n\n【这段时间的记录】\n{dialogue}", max_tokens=700)
        except (requests.RequestException, ValueError, KeyError, IndexError) as e:
            print(f"Experiences failed: {e}")
            return False
        found = re.search(r"\{.*\}", answer or "", re.S)
        try:
            lived = json.loads(found.group(0)).get("lived", []) if found else []
        except (ValueError, AttributeError):
            lived = None
        if lived is None or not found:  # an answer that is none: once or twice more, then let it be
            tries = int(self.db.note(f"try {key}") or 0) + 1
            self.db.note(f"try {key}", tries)
            if tries < 3:
                return False
        for n, one in enumerate(lived[:3] if isinstance(lived, list) else []):
            what = str(one.get("what") or "").strip()[:160] if isinstance(one, dict) else ""
            if len(what) > 5 and (not dialogue or grounded(what, dialogue, 0.3)) and not any(alike(what, t) > 0.8 for t in near + gone):
                weight = one.get("weight")
                self.db.add("经历", dated(what, max(times)), people=ME, at=max(times), feeling=str(one.get("feeling") or "").strip()[:30],
                            weight=weight if isinstance(weight, int) else 2, event=f"{key} {n}")
        self.db.note(key, 1)
        self._write()
        return True

    # ----- remembering -----
    def recall(self, cue, place="", weather="", limit=4):
        self.sync()
        plain = re.sub(r"[（(].*?[）)]", "", cue).strip() or cue
        return self.db.recall(plain, kinds=("经历", "认识"), place=place, weather=weather, limit=limit, skip={m["id"] for m in self.db.all("认识")})

    def minded(self, memories):
        """For her prompt; "" when nothing came to mind."""
        if not memories:
            return ""
        return "\n此刻你想起了（真的发生过的事；合适才自然地提，不必说出口，也不要添油加醋）：\n" + "\n".join(f"- {self.db.line(m)}" for m in memories)

    def said(self, memories, reply):
        if memories:
            self.db.told(self.db.spoken_in(memories, reply))
