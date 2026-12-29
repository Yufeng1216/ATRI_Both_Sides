"""What one resident remembers (memories.py, data/home/residents/<id>.db; deleting the file makes strangers of you again).

往事 is their life before you met: from their own file, told only to whom they trust enough. 经历 is what they really did, saw,
or talked about, 认识 what they know of somebody, 约定 what was agreed with you. How near you are to them grows by points,
over days and weeks, as between people; a day brings only a little."""
import hashlib
import re
import time

import resident_talks
from memories import Memories, ago, alike, dated
from memory_care import grounded

HIM = "他"  # you, in `people`
MINE = "说过自己的"  # what they have told you of themselves: it must still be so next time
# from how many points on somebody is that to them
STAGES = ((0, "陌生人"), (3, "眼熟的人"), (12, "认识的人"), (30, "熟人"), (55, "朋友"), (85, "好朋友"))
DAILY = 9
SMALL = 1  # weight of what one does every day


def stage(points):
    return max(i for i, (least, _) in enumerate(STAGES) if points >= least)


class Mind(Memories):
    def __init__(self, path, person):
        super().__init__(path)
        self.talking = ""  # the id of the talk that is going on now (resident_talks.py)
        self.grown(person)

    def grown(self, person):
        self._past(person.get("past") or [])

    def _past(self, past):
        """Their life as their file tells it now; what was changed there replaces the old."""
        want = {}
        for p in past:
            text = str(p.get("what") or "").strip()
            if text:
                want["past " + hashlib.sha1(text.encode()).hexdigest()[:12]] = (text, p)
        with self.open():
            there = {m["event"]: m["id"] for m in self.all("往事")}
            self.mark([i for e, i in there.items() if e not in want], "forgotten")
            for event, (text, p) in want.items():
                if event not in there:
                    self.db.execute("DELETE FROM memory WHERE event = ?", (event,))
                    self.add("往事", text, event=event, times=str(p.get("when") or ""), feeling=str(p.get("felt") or ""), weight=int(p.get("weight") or 3), trust=int(p.get("trust") or 1))

    # ----- how near you are to them -----
    def number(self, key):
        return int(self.note(key) or 0)

    @property
    def stage(self):
        return stage(self.number("points"))

    @property
    def trust(self):
        return max(0, self.stage - 1)

    def bond(self):
        return {"stage": self.stage, "named": bool(self.note("named"))}

    def closer(self, points):
        with self.open():
            day = time.strftime("%Y-%m-%d")
            had = self.number("today") if self.note("day") == day else 0
            points = min(points, DAILY - had)
            self.note("day", day)
            self.note("today", had + max(0, points))
            self.note("points", max(0, min(100, self.number("points") + points)))

    def met(self):
        """Your paths crossed: after three times they know your face, but no more than that."""
        with self.open():
            self.note("seen", self.number("seen") + 1)
            if self.number("seen") >= 3 and self.number("points") < STAGES[1][0]:
                self.note("points", STAGES[1][0])

    # ----- what happened -----
    def did(self, event, text, at, place="", weather="", people=""):
        """Their own day. The same thing done again on one day is one memory."""
        day = time.strftime("%Y%m%d", time.localtime(at))
        for m in self.all("经历"):
            if m["weight"] == SMALL and m["text"] == text and time.strftime("%Y%m%d", time.localtime(m["at"])) == day:
                return m["id"]
        return self.add("经历", text, event=event, at=at, place=place, weather=weather, people=people, weight=SMALL)

    def learn(self, a, event, place="", weather="", said=None, own=None, at=None):
        """After a talk with you: a is the model's account of it. Only once for each talk. said, own: your words and theirs;
        what cannot be found in them is kept as a guess, or not at all."""
        with self.open():
            if not self.once(f"learnt {event}"):
                return

            def text(key, most):
                return str(a.get(key) or "").strip()[:most]
            weight = a.get("weight") if isinstance(a.get("weight"), int) and not isinstance(a.get("weight"), bool) else 2
            if text("summary", 160):
                self.add("经历", dated(text("summary", 160), at), event=event, at=at, people=HIM, place=place, weather=weather, weight=max(2, weight), feeling=text("feeling", 20))
            if text("impression", 160):
                self.note("impression", dated(text("impression", 160), at))
            if text("name", 20):
                self.note("name", text("name", 20))
            if a.get("told_name") is True:
                self.note("named", 1)
            for wrong in a.get("wrong") if isinstance(a.get("wrong"), list) else []:  # he put something right
                if isinstance(wrong, dict) and isinstance(wrong.get("id"), int) and str(wrong.get("now") or "").strip():
                    was = self.get(wrong["id"])
                    if was and HIM in was["people"].split(","):
                        self.correct(wrong["id"], dated(str(wrong["now"]).strip()[:80], at), event=None)
            for fact in a.get("facts") if isinstance(a.get("facts"), list) else []:
                fact = str(fact).strip()[:80]
                if fact:
                    self.fact(dated(fact, at), "听说" if fact.startswith("听他说别人") else "亲历" if said is None or grounded(fact, said) else "推测")
            for mine in a.get("mine") if isinstance(a.get("mine"), list) else []:
                mine = str(mine).strip()[:80]
                if mine and (own is None or grounded(mine, own)):
                    self.add("认识", dated(mine, at), people=MINE)
            points = a.get("closer")
            self.closer(max(-3, min(5, points)) if isinstance(points, int) and not isinstance(points, bool) else 1)
            self.note("last", int(time.time()))
            self.note("talks", self.number("talks") + 1)

    def fact(self, text, source="亲历"):
        """Something about you; said once more in other words it is still one fact, the fuller wording counts."""
        for m in self.all("认识", person=HIM):
            if m["text"] != text and alike(m["text"], text) >= 0.85 and ("不" in m["text"]) == ("不" in text):
                return self.correct(m["id"], text, event=None) if len(text) > len(m["text"]) else m["id"]
        return self.add("认识", text, people=HIM, source=source, weight=3 if source == "亲历" else 2)

    def merge(self, groups):
        """In the night: several notes about you that say one thing become one. Nothing new may come in that way."""
        facts = {m["id"]: m for m in self.all("认识", person=HIM)}
        for g in groups if isinstance(groups, list) else []:
            ids = [i for i in g.get("ids") or [] if i in facts] if isinstance(g, dict) and isinstance(g.get("ids"), list) else []
            text = str(g.get("text") or "").strip()[:80] if ids else ""
            if len(set(ids)) > 1 and text and grounded(text, "".join(facts[i]["text"] for i in ids), 0.8):
                self.mark(ids, "corrected")
                self.add("认识", text, people=HIM, weight=max(facts[i]["weight"] for i in ids), evidence=f"合并 {ids}")
                for i in ids:
                    facts.pop(i, None)

    # ----- before they speak -----
    def about_you(self):
        """What they know of you, for the prompt: always the same few things."""
        n, last, ear = self.number("talks"), self.number("last"), resident_talks.in_ear(self, self.talking)
        if not n:
            return ear or "你们还没有说过话。" + ("你在街上见过他几次。" if self.stage else "")
        facts = self.all("认识", person=HIM)
        facts = sorted({m["id"]: m for m in [*sorted(facts, key=lambda m: -m["weight"])[:10], *facts[-8:]]}.values(), key=lambda m: m["id"])  # what counts most, and the latest
        mine = self.all("认识", person=MINE)[-6:]
        talks = [m for m in self.all("经历", person=HIM)][-5:]
        dates = [m for m in self.all("约定") if m["due"]]
        return "\n".join(filter(None, [
            f"你们说过 {n} 次话，上次是{ago(last)}。",
            f"他叫{self.note('name')}。" if self.note("name") else "你还不知道他叫什么。", "" if self.note("named") else "你还没有告诉过他自己的名字。",
            f"你对他的印象：{self.note('impression')}" if self.note("impression") else "",
            "他说过的（前面是编号）：" + "；".join(f"[{m['id']}] {m['text']}（{time.strftime('%Y年%m月', time.localtime(m['at'] or m['made']))}{'，你猜的' if m['source'] == '推测' else ''}）" for m in facts) if facts else "",
            "你对他说过自己的事（要前后一致）：" + "；".join(m["text"] for m in mine) if mine else "", ear,
            "和他有关的经历：" + "；".join(self.line(m) for m in talks) if talks else "",
            *[f"你们约好：{m['text']}（{time.strftime('%Y年%m月%d日 %H:%M', time.localtime(m['due']))}）" for m in dates]]))

    def today(self, now=None):
        """What they have really done since they woke up, small things too."""
        now = now or time.time()
        done = [m for m in self.all("经历") if now - m["at"] < 16 * 3600 and HIM not in m["people"].split(",")]
        return "；".join(re.sub(r"。$", "", m["text"]) for m in done[-6:])

    def comes_to_mind(self, cue, place="", weather="", person=HIM, skip=(), limit=3):
        """[memories]: what this moment reminds them of, as far as they would tell it to whom they are with."""
        return self.recall(cue, kinds=("经历", "往事", "认识"), person=person, place=place, weather=weather, trust=self.trust if person == HIM else 2, limit=limit, skip=skip)

    def shareable(self, limit=5):
        """What they could tell somebody else: their own last days, nothing of what you said to them in private."""
        return [m for m in self.all("经历") if HIM not in m["people"].split(",") and m["source"] == "亲历"][-limit:]

    # ----- the night -----
    def unsorted(self, before):
        """The small experiences of days that are over and have not been thought over yet: {day: [memories]}."""
        days = {}
        for m in self.all("经历"):
            day = time.strftime("%Y-%m-%d", time.localtime(m["at"]))
            if day < before and not self.note(f"night {day}"):
                days.setdefault(day, []).append(m)
        return days

    def sort(self, day, a):
        """One day thought over: what was small fades, what the day was stays. Never twice for one day."""
        with self.open():
            if not self.once(f"night {day}"):
                return
            mine = [m for m in self.all("经历") if time.strftime("%Y-%m-%d", time.localtime(m["at"])) == day]
            text = str(a.get("day") or "").strip()[:200]
            if text and mine:
                self.add("经历", dated(text, mine[-1]["at"]), event=f"day {day}", at=mine[-1]["at"], weight=2, feeling=str(a.get("feeling") or "")[:20])
                self.mark([m["id"] for m in mine if m["weight"] == SMALL], "faint")
            self.merge(a.get("merge"))
            ids = {m["id"]: m for m in mine}
            for keep in a.get("keep") if isinstance(a.get("keep"), list) else []:
                if keep in ids:
                    with self.open():
                        self.db.execute("UPDATE memory SET weight = MIN(5, weight + 1), status = 'active' WHERE id = ?", (keep,))

    def knows(self, person, text, source="亲历", event=None):
        return self.add("认识", text, people=person, source=source, event=event)
