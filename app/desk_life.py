"""What she does on the desktop of her own accord. She decides, the program only carries it out (as in Home: home_plan.py): now and then her
model is told how things stand and thinks out what she would like to do for a while, up to six things and when: where to go, where to sit,
whether to ask a friend over, or nothing at all. What turns out not to be possible she is told, and why. One question lasts for half an
hour or so, and none is asked while you are not at the computer. No model, no answer: she simply stays where she is."""
import ctypes
import json
import re
import threading
import time

from PyQt5.QtCore import QObject, QTimer, pyqtSignal

import motions
from brain import now_text

LEAST = 25 * 60      # s between two questions to the model
SOON = 90            # s after start, or after the switch is turned on, before the first
GONE = 10 * 60       # s without mouse and keys: you are not there
MOST = 6             # things thought out at a time
CANNOT = {"left": "已经在最左边了", "right": "已经在最右边了", "other": "没有别的屏幕", "back": "已经在那里了", "mouse": "鼠标就在旁边或够不着", "run": "够不着鼠标", "seat": "现在没有能坐的窗口",
          "down": "你没有坐在窗口上", "poke": "够得到的地方没有窗口侧边", "walk": "没有地方走"}   # by the words of stroll.py
RULES = """【现在要做的】
你在主人的电脑桌面上，这会儿他没有在和你说话。接下来半小时到一小时，你想在桌面上做点什么，由你自己决定，没有人替你安排。
看现在的时间、你的心情、主人在忙什么、刚才做过什么来想：主人专心时可以安静待着，无聊了去走走，想看他在做什么就坐到窗口上，想朋友了就叫她来一下，累了就不动。
不要为了做而做，几件事之间隔开一些；什么都不想做就给空的列表，也很好。不重复刚做过的，做事要有自己的缘由。
只输出一个 JSON：{"steps": [{"do": "名字", "after": 分钟, "why": "为什么想做，十个字左右"}, …]}
最多 6 件。do 只能用【能做的事】里的名字；after 是和上一件事隔几分钟（第一件是从现在起算），0 到 30。不要输出别的。"""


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


def read(answer, can):
    """[(name, seconds after the one before, why)], or None if that is no plan. can: the names there are"""
    found = re.search(r"\{.*\}", answer or "", re.S)
    try:
        steps = json.loads(found[0])["steps"]
        out = []
        for s in steps[:MOST]:
            name = str(s.get("do") or "").strip(" []【】")
            if name not in can:
                name = (motions.resolve_tag(name) or ("", ""))[1]
            if name in can:
                out.append((name, max(0.0, min(30.0, float(s.get("after") or 0))) * 60, re.sub(r"\s+", " ", str(s.get("why") or ""))[:40]))
        return out
    except (TypeError, KeyError, ValueError, AttributeError):
        return None


class DeskLife(QObject):
    _thought = pyqtSignal(object)   # from the thread that asks

    def __init__(self, host, form):
        super().__init__()
        self.host, self.form = host, form
        self.plan, self.due, self.did = [], 0.0, []     # [(name, seconds, why)] still to come; when the next is; [(when, what)] done
        self.next, self.thinking = time.time() + SOON, False
        self._thought.connect(self._planned)
        self.timer = QTimer(self)
        self.timer.timeout.connect(self._tick)
        self.timer.start(3000)

    def switched(self, on):
        """自己在屏幕上走动"""
        self.plan = []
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
        if solid is None or solid.body is None or not self.form.may_walk(True):
            return
        if self.plan:
            if now >= self.due:
                self._do(solid, *self.plan.pop(0))
                self.due = now + (self.plan[0][1] if self.plan else 0)
        elif not self.thinking and now >= self.next and away() < GONE:
            self._think(solid)

    # ----- thinking -----
    def can(self, solid):
        """{name: what it is} of all she could do now."""
        from body3d import acts
        return {n: hint for n, (hint, _, _) in acts.ACTIONS.items() if n not in motions.OUTFIT_ACTIONS and (n not in acts.STROLLS or solid.stroll.can(acts.STROLLS[n]))}

    def _think(self, solid):
        from body3d import acts
        self.thinking, self.next = True, time.time() + LEAST
        engine, can = self.host.engine, self.can(solid)
        ways, friends, rest = [], [], []
        for n, w in can.items():
            (ways if n in acts.STROLLS else friends if n in acts.DUETS else rest).append(n if w == n else f"{n}={w}")
        lately = "；".join(f"{time.strftime('%H:%M', time.localtime(t))} {what}" for t, what in self.did[-6:]) or "（还没做什么）"
        user = (f"【现在】{now_text()}。你{'坐在主人的窗口上沿' if solid.stroll.sitting else '站在主人的电脑桌面上'}，主人{round((time.time() - self.host.last_activity) / 60)} 分钟没和你说话了。\n{self.host.situation()}\n"
                f"【刚才做过】{lately}\n【能做的事】\n去哪里：{'；'.join(ways)}\n叫朋友来一下（十来秒就走）：{'；'.join(friends) or '（现在叫不到）'}\n身体动作：{'；'.join(rest)}")

        def work():
            try:
                steps = read(engine.ask(f"{engine.persona}\n\n{RULES}", user, max_tokens=500, temperature=1.0, timeout=(5, 60)), can)
                if steps is None:
                    print("[desk] that was no plan; she stays where she is")
            except Exception as e:  # noqa: BLE001 - no network, model down...
                print(f"[desk] {type(e).__name__}: {e}")
                steps = None
            self._thought.emit(steps)
        threading.Thread(target=work, daemon=True).start()

    def _planned(self, steps):
        self.thinking = False
        if steps and self.form.strolls():
            self.plan, self.due = list(steps), time.time() + steps[0][1]

    # ----- doing -----
    def _do(self, solid, name, _, why):
        from body3d import acts
        how = acts.STROLLS.get(name, "")
        done = solid.stroll.go(how) if how else name in motions.actions()
        if done and not how:
            solid.play(name)
        self.did = [*self.did[-11:], (time.time(), (f"{name}（{why}）" if why else name) if done else f"想{name}，没做成：{CANNOT.get(how, '现在做不了')}")]

    def words(self):
        """What she is at, for her answers (status.py)."""
        solid = self.host.avatar.solid
        if solid is None or solid.body is None:
            return ""
        lately = [f"{max(1, round((time.time() - t) / 60))} 分钟前{what}" for t, what in self.did[-3:] if time.time() - t < 1800]
        return ("坐在主人的窗口上沿" if solid.stroll.sitting else "站在桌面上陪着主人") + (f"；刚才你自己：{'，'.join(lately)}" if lately else "")
