"""What she does on the desktop of her own accord. She decides, the program only carries it out (as in Home: home_plan.py): now and then her
model is told how things stand and thinks out how she feels, which small movements go with it in between and how often (SMALL), and what she
would like to do for a while, up to six things and when: where to go, where to sit, whether to ask a friend over, or nothing at all. What
turns out not to be possible she is told, and why. One question lasts for half an hour or so, and none is asked while you are not at the
computer. No model, no answer: she stays where she is and as she was; before her first answer her movements are habits (motions.py).
Without 自己在屏幕上走动, and as Live2D, she keeps her place and nobody comes; the rest is the same."""
import ctypes
import json
import random
import re
import threading
import time

from PyQt5.QtCore import QObject, QTimer, pyqtSignal

import motions
from brain import now_text

LEAST = 25 * 60      # s between two questions to the model
SOON = 90            # s after start, or after the switch is turned on, before the first
STALE = 60 * 60      # s after which she thinks anew even if something is left of her plan
GONE = 10 * 60       # s without mouse and keys: you are not there
MOST = 6             # things thought out at a time
SMALL = 10           # small movements to choose from until the next time
EVERY = 8, 120       # s between two of them: what she may ask for
CANNOT = {"left": "已经在最左边了", "right": "已经在最右边了", "other": "没有别的屏幕", "back": "已经在那里了", "mouse": "鼠标就在旁边或够不着", "run": "够不着鼠标", "seat": "现在没有能坐的窗口",
          "down": "你没有坐在窗口上", "poke": "够得到的地方没有窗口侧边", "walk": "没有地方走"}   # by the words of stroll.py
RULES = """【现在要做的】
你在主人的电脑桌面上，这会儿他没有在和你说话。接下来半小时到一小时，你是什么状态、想在桌面上做点什么，由你自己决定，没有人替你安排。
看现在的时间、你的心情、主人在忙什么、刚才做过什么来想：主人专心时可以安静待着，无聊了去走走，想看他在做什么就坐到窗口上，想朋友了就叫她来一下，累了就不动。
不要为了做而做，几件事之间隔开一些；什么都不想做就给空的列表，也很好。不重复刚做过的，做事要有自己的缘由。
做这些事之外的时候，人也不会一动不动：从【小动作】里挑 5 到 8 个合你此刻状态的（少了会来回重复；困了、无聊、开心、专心陪着，各有各的样子），再说大约隔几秒来一个：安静就久一点，活泼就短一点。
只输出一个 JSON：{"feel": "你这会儿的状态，十个字以内", "small": ["小动作名", …], "every": 秒数, "steps": [{"do": "名字", "after": 分钟, "why": "为什么想做，十个字左右"}, …]}
steps 最多 6 件。do 只能用【能做的事】里的名字；after 是和上一件事隔几分钟（第一件是从现在起算），0 到 30；every 在 8 到 120 之间。不要输出别的。"""


def away():
    """Seconds since you last touched the mouse or a key."""
    class Last(ctypes.Structure):
        _fields_ = [("size", ctypes.c_uint), ("at", ctypes.c_uint)]
    try:
        last = Last(ctypes.sizeof(Last))
        ctypes.windll.user32.GetLastInputInfo(ctypes.byref(last))
        return ((ctypes.windll.kernel32.GetTickCount() - last.at) & 0xFFFFFFFF) / 1000
    except (AttributeError, OSError):
        return 0.0


def read(answer, can, small=()):
    """{"steps": [(name, seconds after the one before, why)], "small": [name], "every": seconds, "feel": words}, or None if that is no plan.
    can, small: the names there are"""
    def known(name, among):
        name = str(name or "").strip(" []【】")
        name = name if name in among else (motions.resolve_tag(name) or ("", ""))[1]
        return name if name in among else ""

    def words(text, most):
        return re.sub(r"\s+", " ", str(text or "")).strip()[:most]
    found = re.search(r"\{.*\}", answer or "", re.S)
    try:
        d = json.loads(found[0])
        steps = [(known(s.get("do"), can), max(0.0, min(30.0, float(s.get("after") or 0))) * 60, words(s.get("why"), 40)) for s in d["steps"][:MOST]]
        few = d.get("small") if isinstance(d.get("small"), list) else []
        return {"steps": [s for s in steps if s[0]], "small": list(dict.fromkeys(n for n in (known(x, small) for x in few) if n))[:SMALL],
                "every": max(EVERY[0], min(EVERY[1], float(d.get("every") or 20))), "feel": words(d.get("feel"), 16)}
    except (TypeError, KeyError, ValueError, AttributeError):
        return None


def small_ones():
    """{name: what it is} of the movements that may come again and again: none that moves her about, brings somebody or is rather rough."""
    leave = set(motions.OUTFIT_ACTIONS) | {"YES枕头", "NO枕头", "惊吓"}
    if motions.form() == "3d":
        from body3d import acts
        leave |= set(acts.MOVED) | set(acts.ROUGH)
    return {n: hint for n, (hint, _, _) in motions.actions().items() if n not in leave}


class DeskLife(QObject):
    _thought = pyqtSignal(object)   # from the thread that asks

    def __init__(self, host, form):
        super().__init__()
        self.host, self.form = host, form
        self.plan, self.due, self.did = [], 0.0, []     # [(name, seconds, why)] still to come; when the next is; [(when, what)] done
        self.few, self.every, self.feel, self.last = [], 0.0, "", ""   # her small movements, seconds between them, how she feels, the last of them
        self.next, self.thinking = time.time() + SOON, False
        self._thought.connect(self._planned)
        self.timer = QTimer(self)
        self.timer.timeout.connect(self._tick)
        self.timer.start(3000)

    def switched(self, on):
        """自己在屏幕上走动"""
        self.plan = [s for s in self.plan if not self._goes(s[0])]
        if on:
            self.next = min(self.next, time.time() + SOON)

    def _tick(self):
        try:
            self.tick()
        except Exception as e:  # noqa: BLE001 - PyQt5 ends the program on an error in here
            print(f"[desk] {type(e).__name__}: {e}")
            self.plan, self.next = [], time.time() + LEAST

    def tick(self):
        solid, now = self.host.avatar.solid, time.time()
        if self.host.home.at_home:  # there she lives by home_plan.py; back here she thinks anew
            self.plan, self.feel, self.next = [], "", max(self.next, now + SOON)
            return
        if solid is not None and solid.body is None or not self.form.at_leisure():
            return
        if self.plan and now < self.next + STALE - LEAST:
            if now >= self.due:
                self._do(solid, *self.plan.pop(0))
                self.due = now + (self.plan[0][1] if self.plan else 0)
        elif not self.thinking and now >= self.next and self.host.engine_ready and away() < GONE:
            self._think(solid)

    # ----- thinking -----
    @staticmethod
    def _goes(name):
        """"way" for what moves her window, "friend" for what brings somebody, "" for all else (and for all of it as Live2D)."""
        if motions.form() != "3d":
            return ""
        from body3d import acts
        return "way" if name in acts.STROLLS else "friend" if name in acts.DUETS else ""

    def can(self, solid):
        """{name: what it is} of all she could do now."""
        def now(name):
            goes = self._goes(name)
            if goes == "way":
                from body3d import acts
                return self.form.strolls() and solid is not None and solid.stroll.can(acts.STROLLS[name])
            return not goes or solid is not None and self.form.strolls()
        return {n: hint for n, (hint, _, _) in motions.actions().items() if n not in motions.OUTFIT_ACTIONS and now(n)}

    def _manner(self):
        """What she is like, as in motions.prompt_section."""
        if motions.form() != "3d":
            return ""
        from body3d.acts import GRACEFUL
        return f"你的举止像文静的淑女，意思差不多时优先选文雅的：{'、'.join(n for n in GRACEFUL if n in motions.actions())}。"

    def _think(self, solid):
        self.thinking, self.next = True, time.time() + LEAST
        engine, can, small = self.host.engine, self.can(solid), small_ones()
        told = {"way": [], "friend": [], "": []}
        for n, w in can.items():
            told[self._goes(n)].append(n if w == n else f"{n}={w}")
        ways = f"去哪里：{'；'.join(told['way'])}\n" if told["way"] else "（你这会儿就待在原地，不走动。）\n"
        friends = f"叫朋友来一下（十来秒就走）：{'；'.join(told['friend'])}\n" if told["friend"] else ""
        before = f"\n你上一次想的状态：{self.feel}，小动作：{'、'.join(self.few)}。" if self.few else ""
        lately = "；".join(f"{time.strftime('%H:%M', time.localtime(t))} {what}" for t, what in self.did[-6:]) or "（还没做什么）"
        user = (f"【现在】{now_text()}。你{'坐在主人的窗口上沿' if solid is not None and solid.stroll.sitting else '站在主人的电脑桌面上'}，主人{round((time.time() - self.host.last_activity) / 60)} 分钟没和你说话了。\n{self.host.situation()}\n"
                f"【刚才做过】{lately}{before}\n【能做的事】\n{ways}{friends}身体动作：{'；'.join(told[''])}\n【小动作】{'、'.join(small)}。{self._manner()}")

        def work():
            try:
                mind = read(engine.ask(f"{engine.persona}\n\n{RULES}", user, max_tokens=600, temperature=1.0, timeout=(5, 60)), can, small)
                if mind is None:
                    print("[desk] that was no plan; she goes on as she was")
            except Exception as e:  # noqa: BLE001 - no network, model down...
                print(f"[desk] {type(e).__name__}: {e}")
                mind = None
            self._thought.emit(mind)
        threading.Thread(target=work, daemon=True).start()

    def _planned(self, mind):
        self.thinking = False
        if not mind or self.host.home.at_home:
            return
        if mind["small"]:
            self.few, self.every = mind["small"], mind["every"]
        self.feel = mind["feel"]
        self.plan = [s for s in mind["steps"] if self.form.strolls() or not self._goes(s[0])]
        self.due = time.time() + (self.plan[0][1] if self.plan else 0)

    # ----- doing -----
    def _do(self, solid, name, _, why):
        how = ""
        if self._goes(name) == "way":
            from body3d import acts
            how = acts.STROLLS[name]
        done = solid is not None and solid.stroll.go(how) if how else name in motions.actions() and (solid is not None or not self._goes(name))
        if done and not how:
            self.host.avatar.play(name)
        self.did = [*self.did[-11:], (time.time(), (f"{name}（{why}）" if why else name) if done else f"想{name}，没做成：{CANNOT.get(how, '现在做不了')}")]

    def small(self, hour):
        """(the next small movement, seconds until the one after it): one of those she has chosen for now, not the same twice running."""
        solid = self.host.avatar.solid
        up = solid is not None and solid.stroll.sitting
        few = [n for n in self.few if n in motions.actions()]     # (she may have another body since)
        if up:
            from body3d import acts
            few = [n for n in few if n not in acts.GROUND]        # nothing she would have to come down for
        if not few:
            name = motions.pick_idle_action(hour)
            return solid.idle(name) if solid is not None else name, random.uniform(10, 25)
        self.last = random.choice([n for n in few if n != self.last] or few)
        return self.last, self.every * random.uniform(0.7, 1.4)

    def words(self):
        """What she is at, for her answers (status.py)."""
        solid = self.host.avatar.solid
        if solid is not None and solid.body is None:
            return ""
        lately = [f"{max(1, round((time.time() - t) / 60))} 分钟前{what}" for t, what in self.did[-3:] if time.time() - t < 1800]
        return ("坐在主人的窗口上沿" if solid is not None and solid.stroll.sitting else "站在桌面上陪着主人") + (f"，{self.feel}" if self.feel else "") + (f"；刚才你自己：{'，'.join(lately)}" if lately else "")
