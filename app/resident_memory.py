"""What one resident remembers (memories.py, data/home/residents/<id>.db; deleting the file makes strangers of you again).

往事 is their life before you met: from their own file, told only to whom they trust enough. 经历 is what they really did, saw,
or talked about, 认识 what they know of somebody, 约定 what was agreed with you. How near you are to them grows by points,
over days and weeks, as between people; a day brings only a little."""
import hashlib
import re
import time

from memories import Memories, ago

HIM = "他"  # you, in `people`
# from how many points on somebody is that to them
STAGES = ((0, "陌生人"), (3, "眼熟的人"), (12, "认识的人"), (30, "熟人"), (55, "朋友"), (85, "好朋友"))
DAILY = 9
SMALL = 1  # weight of what one does every day


def stage(points):
    return max(i for i, (least, _) in enumerate(STAGES) if points >= least)


class Mind(Memories):
    def __init__(self, path, person):
        super().__init__(path)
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

    def learn(self, a, event, place="", weather=""):
        """After a talk with you: a is the model's account of it. Only once for each talk."""
        with self.open():
            if not self.once(f"learnt {event}"):
                return

            def text(key, most):
                return str(a.get(key) or "").strip()[:most]
            weight = a.get("weight") if isinstance(a.get("weight"), int) and not isinstance(a.get("weight"), bool) else 2
            if text("summary", 160):
                self.add("经历", text("summary", 160), event=event, people=HIM, place=place, weather=weather, weight=max(2, weight), feeling=text("feeling", 20))
            if text("impression", 160):
                self.note("impression", text("impression", 160))
            if text("name", 20):
                self.note("name", text("name", 20))
            if a.get("told_name") is True:
                self.note("named", 1)
            for wrong in a.get("wrong") if isinstance(a.get("wrong"), list) else []:  # he put something right
                if isinstance(wrong, dict) and isinstance(wrong.get("id"), int) and str(wrong.get("now") or "").strip():
                    was = self.get(wrong["id"])
                    if was and HIM in was["people"].split(","):
                        self.correct(wrong["id"], str(wrong["now"]).strip()[:80], event=None)
            for fact in a.get("facts") if isinstance(a.get("facts"), list) else []:
                fact = str(fact).strip()[:80]
                if fact:
                    self.add("认识", fact, people=HIM, source="听说" if fact.startswith("听他说别人") else "亲历", weight=3)
            points = a.get("closer")
            self.closer(max(-3, min(5, points)) if isinstance(points, int) and not isinstance(points, bool) else 1)
            self.note("last", int(time.time()))
            self.note("talks", self.number("talks") + 1)

    # ----- before they speak -----
    def about_you(self):
        """What they know of you, for the prompt: always the same few things."""
        n, last = self.number("talks"), self.number("last")
        if not n:
            return "你们还没有说过话。" + ("你在街上见过他几次。" if self.stage else "")
        facts = self.all("认识", person=HIM)[-14:]
        talks = [m for m in self.all("经历", person=HIM)][-5:]
        dates = [m for m in self.all("约定") if m["due"]]
        return "\n".join(filter(None, [
            f"你们说过 {n} 次话，上次是{ago(last)}。",
            f"他叫{self.note('name')}。" if self.note("name") else "你还不知道他叫什么。", "" if self.note("named") else "你还没有告诉过他自己的名字。",
            f"你对他的印象：{self.note('impression')}" if self.note("impression") else "",
            "他说过的（前面是编号）：" + "；".join(f"[{m['id']}] {m['text']}" for m in facts) if facts else "",
            "和他有关的经历：" + "；".join(self.line(m) for m in talks) if talks else "",
            *[f"你们约好：{m['text']}（{time.strftime('%m月%d日 %H:%M', time.localtime(m['due']))}）" for m in dates]]))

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
                self.add("经历", text, event=f"day {day}", at=mine[-1]["at"], weight=2, feeling=str(a.get("feeling") or "")[:20])
                self.mark([m["id"] for m in mine if m["weight"] == SMALL], "faint")
            ids = {m["id"]: m for m in mine}
            for keep in a.get("keep") if isinstance(a.get("keep"), list) else []:
                if keep in ids:
                    with self.open():
                        self.db.execute("UPDATE memory SET weight = MIN(5, weight + 1), status = 'active' WHERE id = ?", (keep,))

    def knows(self, person, text, source="亲历", event=None):
        return self.add("认识", text, people=person, source=source, event=event)
