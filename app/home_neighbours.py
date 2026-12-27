"""ATRI among the people who live in Tokyo and Kyoto (home_residents.py has their minds): her side of a talk of three, and what she
keeps of having met one of them. Her voice is for you; what she says to them in the street is only a bubble (home/her_meets.js)."""
from brain import strip_tags

ME = "主人"


class Neighbours:
    def __init__(self, home):
        self.home, self.waits = home, False
        home.residents.to_her.connect(self.spoken_to)
        home.residents.she_met.connect(self.met)
        home.residents.her_memory = self.tells

    # ----- the three of you -----
    def spoken_to(self, text, before):
        """You, or the one you are talking with, said something to her: she answers aloud, and both hear it."""
        h = self.home.host
        self.home.talk_at = h.last_activity
        scene = f"（主人正在和住在这里的人聊天，你也在旁边。刚才：\n{before}\n" if before else "（主人正在和住在这里的人聊天，你也在旁边。"
        care = "对方听得见你说的话：别提主人的私事，也别说破这里是虚拟的。一两句就好。"
        who = "主人转过来对你说下面这句。" if text else "对方刚才那句是对你说的，回应一下。"
        h.send(text, f"{scene}{who}{care}）{text}", record_as=text or "（聊天时，住在这里的人对你说了句话）", from_user=bool(text))
        self.waits = True

    def tick(self):
        """Her answer is complete: the other has heard it too."""
        h = self.home.host
        if self.waits and not h.generating:
            self.waits = False
            words = strip_tags(h.reply_text).strip()
            if words:
                self.home.residents.she_said(words)

    # ----- having met one of them -----
    def met(self, a):
        """a: her own view of what has really happened (home_residents._met_done)."""
        mind, name = self.home.host.engine.mind, a["name"]
        more = {"people": name, "place": a["ward"], "weather": a["weather"]}
        mind.lived(a["text"], event=a["event"], feeling=a["feeling"], weight=a["weight"], **more)
        if a["about"]:
            mind.lived(a["about"] if name in a["about"] else f"{name}：{a['about']}", event=f"{a['event']} about", weight=2, **more)
        for n, x in enumerate(a["heard"]):
            mind.lived(f"听{name}说：{x}", event=f"{a['event']} heard {n}", source="听说", weight=2, **more)
        what = f"在{a['ward']}遇见{name}，{a['what']}"
        self.home.did.append(what)
        self.home.time.done(what)
        self.home.host.engine.lived(what)

    def tells(self, name):
        """[(id, text)]: what she may speak of to them: her own days here, never anything of you."""
        lived = [m for m in self.home.host.engine.mind.db.all("经历") if m["people"] and ME not in m["people"].split(",")]
        about = [m for m in lived if name in m["people"].split(",")][-4:]
        rest = [m for m in lived if m not in about and m["source"] == "亲历" and ME not in m["text"]][-3:]
        return [(m["id"], self.home.host.engine.mind.db.line(m)) for m in about + rest]
