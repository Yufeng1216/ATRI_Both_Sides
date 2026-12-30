"""她的家: left alone for much longer than it takes her to chat, peek or play, she turns into
a small icon and goes home: the little planets you made for her in a real Minecraft world on this
computer, where she lives by herself. The model chosen for her decides each thing she does there and
writes her letters. A window shows her; while you are in there too, you can talk to her by
keyboard or voice exactly as on the desktop (the same her, the same conversation), wherever on the
planets you two are, together or each on another one. The others who live there never hear that; what they say is heard only close by.

She comes back when you leave by the gear in the window (退出), click her icon (there once you closed the window) or call her on the desktop, and tells you what she did if she was there alone.
进入 Home in the menu lets you walk in yourself at any time.

The world runs in home_world.py, what she does is decided in home_plan.py, what stays from one
time to the next is in home_life.py."""
import ctypes
import ctypes.wintypes
import json
import re
import threading
import time

from PyQt5.QtCore import QTimer, pyqtSignal
from PyQt5.QtWidgets import QApplication

import home_company
import home_eyes
import home_life
import home_neighbours
import home_pace
import home_plan
import home_residents
import home_truth
import home_world
import passing
import resident_manner
import silence
from brain import now_text
from home_icon import HomeIcon
from home_residents import HER_FILE

from .base import Behavior, guarded

RELOAD = 40         # s a page may take to come back while its window is still open
DIED = 12           # s without it, and without a word of it going: it has died, the window is opened anew
WARM_UP = 60        # s before she leaves: the world starts already, so the window opens at once
KEEP = 180          # s an unused world stays up
STUCK = 300         # s after which an outing is given up
SIZE = (960, 660)
TALKING = 120       # s after the last word of either of you during which she starts nothing new and says nothing to herself (home/hush.js)
TOUCH = 40          # s between two answers in words to being patted or hugged
TOUCHED = {"pat": "撒娇", "hug": "撒娇", "asleep": "困倦"}  # in what tone she says the small words of home/touch.js
FEELS = 1800        # s after which how she feels is mentioned again though it has not changed
TOOL = "at_home"
TO_HOME = re.compile(r"星球|小岛|(你|亚托莉|萝卜子)的?家|回家看|鲸鱼|大肥鱼|\bhome\b|minecraft|我的世界", re.IGNORECASE)
AT_HOME = re.compile(r"去|来|走|坐|做|玩|陪|一起|换|弹|画|写|看|找|吃|喝|钓|抓|睡|跳|唱|放|骑|飞|游|上|下|跟|过|回|带|帮|堆|捡|拿|给|递|扔|抱|牵|摸|停|等|站|蹲|躺|穿|脱|用|浇|喂|荡|吹|练|晒")


def full_screen():
    """A film or a game covers the screen: not the moment to open a window."""
    user = ctypes.windll.user32
    hwnd = user.GetForegroundWindow()
    name = ctypes.create_unicode_buffer(64)
    user.GetClassNameW(hwnd, name, 64)
    if not hwnd or name.value in ("Progman", "WorkerW", "Shell_TrayWnd"):
        return False
    r = ctypes.wintypes.RECT()
    user.GetWindowRect(hwnd, ctypes.byref(r))
    ctypes.windll.user32.MonitorFromWindow.restype = ctypes.c_void_p
    class Info(ctypes.Structure):
        _fields_ = [("size", ctypes.c_ulong), ("all", ctypes.wintypes.RECT), ("work", ctypes.wintypes.RECT), ("flags", ctypes.c_ulong)]
    info = Info(size=ctypes.sizeof(Info))
    ctypes.windll.user32.GetMonitorInfoW(ctypes.c_void_p(ctypes.windll.user32.MonitorFromWindow(hwnd, 2)), ctypes.byref(info))
    m = info.all
    return r.left <= m.left and r.top <= m.top and r.right >= m.right and r.bottom >= m.bottom


class Home(Behavior):
    key = "home"
    label = "很久不理她就回 Home"
    name = "Home"
    default = True
    interval = 2000
    said_on, said_off = "开（很久没人理她，她就回自己的小星球待着）", "关"

    planned = pyqtSignal(int, object)  # which stay, (what, thought, more)
    went = pyqtSignal(bool)            # True: she left the desktop for Home, False: she is back
    visited = pyqtSignal()             # you went in there, or came out
    asked = pyqtSignal(str)            # what you asked her to do there (her tool, the whale stop)

    def __init__(self, host, config):
        self.config = config
        self.missing_now = home_world.missing()  # looked up once: context() is asked with every message
        self.after = max(1.0, float(config.get("home_after_minutes", 45))) * 60
        self.world = home_world.World()
        self.window = home_world.Window()
        self.residents = home_residents.Residents(config, self.world, home_world.DATA, look=lambda who: self.eyes.look(who))
        self.residents.model.choose(host.state.get("resident_model", ""))
        self.neighbours = home_neighbours.Neighbours(self)
        self.icon = None
        self.at_home = False
        self.visiting = False     # you are in there too
        self.bye, self.died = False, []  # whether the page said that it goes; when one has died
        self.you = home_company.Company()
        self.stay = 0             # number of this stay; answers for an older one are ignored
        self.left_at = 0.0
        self.user_at = time.time()
        self.unused_since = 0.0
        self.life = home_life.Life(home_world.DATA)
        self.time = passing.Passing(self.life.last)  # how long everything has been going on
        self.deeds = ("", 0.0)    # what she has seen you do with your body, and when (home/deeds.js)
        self.felt = ("", 0.0)     # how she felt when it was last told to the model, and when
        self.step = None          # (what, thought, more) to do next
        self.plan = []            # ... and what comes after it
        self.told_to = ("", 0.0)  # the last plan her tool was given, and when
        self.around, self.holds = [], ""  # what there is to use where she stands, what she has in her hand (home/acts.js)
        self.did, self.recent = [], []
        self.planet = "home"      # which planet she is on
        self.ride = ""            # in the air: the planet she is flying to
        self.at, self.by = "", []  # the place there she is closest to, who stands about (home/nearby.js)
        self.in_car = False       # she sits in your car, really (home/passenger.js)
        self.walks = False        # on her way on foot to what she is going to do
        self.there_at = 0.0       # when she got to this planet
        self.heard = []           # what the others said close to her
        self.sensed, self.feel, self.pulls = "", "", {}  # what she has just noticed, how she is, what would do her good (home/her_senses.js)
        self.doing = None         # (what, since, more)
        self.thinking = False     # the model is deciding
        self.wished = False       # ... on something you asked for
        self.inside = False  # you have been let in (_enter)
        self.talk_at = 0.0        # when you last said something to her there
        self.to_resident = False
        self.front = True         # the Home window is the one you are using
        self.shown = {}           # what the window's voice buttons show
        self.words, self.words_due = "", False
        self.next_at = 0.0
        self.missed = 0           # how many things in a row did not work
        self.done_at, self.asked_at, self.wish = 0.0, 0.0, False  # when the last thing ended; your last wish; whether that was one
        self.back_at, self.told = 0.0, ""
        self.had_page = False
        self.hour_at = self.touched_at = 0.0
        self.truth = home_truth.Truth(self)
        super().__init__(host)
        self.world.event.connect(self._on_world)
        self.planned.connect(self._on_planned)
        self.asked.connect(self._on_asked)
        if host.engine.tools:
            self.tool = self.schema()
            host.engine.tools.add(self.tool, self.ask)
            host.engine.asks_tools.append(self.asks)
        self.eyes = home_eyes.Eyes(self, host.engine.tools, bool(host.engine.tools and host.engine.tools.vision))

    def available(self):
        return not home_world.missing()

    def missing(self):
        return f"Home 还缺：{home_world.missing()}"

    def context(self):
        if self.at_home:
            return (f"{home_plan.PLACE}\n" + (f"你做过：{self.time.lately()}。" if self.time.did else "") + self.time.words(self._talked())
                    + (f"刚才你听见{'；'.join(self.heard)}。" if self.heard else "") + (f"你注意到{self.sensed}。" if self.sensed else "")
                    + (f"你亲眼看到主人{passing.just(self.deeds[1])}{self.deeds[0]}。" if self.deeds[0] and time.time() - self.deeds[1] < 60 else "") + self._feels() + (silence.ASLEEP if self.you.asleep else "")
                    + "你和主人说话是你们俩的专线，隔多远、在不在同一颗星球都听得见，别人听不见。跟不跟着他看你的心情，你也有自己想玩的。"
                    + f"主人叫你去做什么、或你们说好一起做什么时，用工具 {TOOL} 真的去做，别只是嘴上说。" + (f"你手里拿着{self.holds}。" if self.holds else "") + (f"你身边有：{'；'.join(self.around[:6])}。" if self.around else "")
                    + home_truth.RULE + self.truth.now()
                    + f"眼前是什么样你可以自己看：想看、或他问你看到什么时，用工具 {home_eyes.TOOL}。"
                    + "你不在主人的桌面上（桌面形态、鼠标碰你、看他的窗口，都是在桌面时的事）：看不到他的屏幕和摄像头，也不能替他开程序、操作电脑或玩桌面小游戏。他要你做这些，就说等回到桌面再做。")
        if self.told and time.time() - self.back_at < 1800:
            return f"{home_plan.STORY}。你刚从那里回来，在那个虚拟世界里：{self.told}。"
        if self.enabled and not self.missing_now:
            return f"{home_plan.STORY}；" + ("主人很久不理你时你就回去待着。你现在在他桌面上，不在家。" if self.life.seen else "你还没去看过，很期待。")
        return ""

    def _talked(self):
        """When you last said something to her."""
        return getattr(self.host.engine, "last_talk", 0) or 0

    def _feels(self):
        """How she is, only when it is news: told with every message, she would speak of nothing else."""
        feel, now = "；".join(f for f in self.feel.split("；") if f and f != "精神很好"), time.time()
        if not feel or (feel == self.felt[0] and now - self.felt[1] < FEELS):
            return ""
        self.felt = (feel, now)
        return f"你现在{feel}（只是背景，不用说出来，更别每次都提）。{resident_manner.moment(HER_FILE, feel)}"

    def status(self):
        """How it is with her while she is here, for status.py."""
        what, since, more = self.doing or ("", 0, {})
        if self.in_car:
            what = "car"
        goal = more.get("to") if what == "ride" else self.world.where.get(what, "")
        place, doing = home_plan.now(self.planet, self.ride, what, goal or "")
        if not doing:
            doing = "刚做完一件事，在原地歇一会儿，想想接下来做什么" if self.did else "刚到，四处看看"
        elif self.walks and not self.ride and what not in home_plan.WITH_YOU:
            doing += "，这会儿正在走路"
        if not self.ride:
            place += "，坐在主人的黑色小车副驾驶上" if self.in_car else (f"，在{self.at}" if self.at else "") + (f"，身边有{'、'.join(self.by)}" if self.by else "")
        return [("位置", place + (f"，{time.strftime('%H:%M', time.localtime(self.there_at))} 到的" if self.there_at and not self.ride else "")),
                ("正在做", doing + (f"（{time.strftime('%H:%M', time.localtime(since))} 开始）" if since else "")),
                ("穿着", home_plan.OUTFITS.get(self.life.outfit, "")), ("主人", self.you.words(self.planet)),
                *[(k, v) for k, v in (("天气", self.you.air(self.planet)), ("天色", self.you.daylight())) if v], ("刚做过", "；".join(self.did[-3:]))]

    # ----- when -----
    def quiet(self):
        """Seconds since YOU did something with her; her own remarks do not count."""
        last = self.host.last_activity
        if abs(last - self.host.floor.last) > 1.5:
            self.user_at = max(self.user_at, last)
        return time.time() - self.user_at

    def _may_leave(self):
        h = self.host
        return (h.visible() and not h.gated and not h.busy() and not h.typing() and not h.on_call() and not h.on_phone()
                and not full_screen())

    def tick(self):
        now, quiet = time.time(), self.quiet()
        if self.world.ready:
            self.neighbours.tick()
            self.residents.now_and_then()
        if self.at_home:
            self.life.last = now
            self._live(now)
            return
        if quiet >= self.after and self._may_leave():
            self.go()
        elif quiet >= self.after - WARM_UP and self.host.visible():
            self.unused_since = now
            self.world.start()
        elif self.world.running and now - self.unused_since > KEEP:
            self.world.quit()

    # ----- going and coming -----
    @guarded
    def go(self, visit=False):
        """She goes home; with visit, you come along."""
        if visit and not self.visiting:
            self._part()
            self.visiting = True
            self.visited.emit()
        if visit:
            self.you.enter()
            if self.at_home:
                self.time.visit()
        if self.at_home:
            self._open(quietly=not visit)
            if visit:
                self._enter()
            return
        self.at_home = True
        self.went.emit(True)
        self.stay += 1
        self.left_at = self.there_at = time.time()
        self.time.last = self.life.last
        self.time.arrive()
        if visit:
            self.time.visit()
        self.felt = ("", 0.0)
        self.plan = []
        self.step, self.did, self.doing, self.thinking, self.next_at, self.had_page = None, [], None, False, 0.0, False
        self.talk_at, self.shown, self.heard, self.sensed, self.feel = 0.0, {}, [], "", ""
        self.done_at, self.asked_at, self.wish = 0.0, 0.0, False
        self.ride = ""
        self.host.engine.lived("主人和你一起去了你的小星球" if visit else "回自己的小星球待着")
        self._offer()
        avatar = self.host.avatar.place()
        if self.icon is None:
            self.icon = HomeIcon(self.config.get("home_icon", "assets/icons/1.jpg"),
                                 [("进入世界", self.visit), ("退出", self.shut)])
            self.icon.clicked.connect(self.come_back)
        if self.host.visible():
            self.host.toggle_avatar()
        spot = avatar.center()
        spot.setY(avatar.bottom() - 60)
        self.icon.put(spot)  # seen only once the window is closed (_window_gone)
        self.host.system_line("你去了 Home" if visit else "很久没人理她，她回 Home 了")
        self.world.start()
        self._open(quietly=not visit)
        if visit:
            self._enter()

    def _enter(self):
        """You come in, always before the door of your own flat, as soon as there is a page: the little Minecraft server, which only
        she and the animals need, may still be starting. She is where she lives, on the carrot star, or wherever she has got to."""
        if self.world.url and not self.inside:
            self.inside = True
            self.world.send("enter")

    @guarded
    def visit(self, *_):
        """进入 Home, from the menu."""
        if self.host.gated:
            self.host.gate_needs_typing()
            return
        if not self.available():
            self.host.system_line(self.missing())
            self.host.show_history()
            return
        self.go(visit=True)

    def _open(self, quietly):
        if not self.world.url:
            return  # it opens as soon as there is a page to show
        area = (QApplication.screenAt(self.icon.geometry().center()) or QApplication.primaryScreen()).availableGeometry()
        w, h = min(SIZE[0], area.width() - 40), min(SIZE[1], area.height() - 60)
        x = min(max(self.icon.x() - w - 16, area.left() + 10), area.right() - w)
        y = min(max(self.icon.y() + self.icon.height() - h, area.top() + 10), area.bottom() - h)
        self.window.show(self.world.url + ("?visit" if self.visiting else ""), x, y, w, h, quietly=quietly)

    @guarded
    def come_back(self, *_, tell=True):
        if not self.at_home:
            return
        with_you = self.visiting
        self._part()
        if with_you and not self.host.visible():
            self.host.hush()  # what she was saying in there ends there
        self.at_home = self.visiting = self.inside = False
        self.went.emit(False)
        if with_you:
            self.visited.emit()
        self.you.leave()
        self.stay += 1
        self._offer()
        self.world.send("stop")
        self.world.send("leave")
        self.window.close()
        self.unused_since = self.user_at = time.time()  # the world stays a little, in case you go again
        self.icon.hide()
        if not self.host.visible():
            self.host.toggle_avatar()
        self.back_at, self.told = time.time(), "；".join(self.did[-8:])
        self.life.last = self.back_at
        self.life.save()
        self.host.engine.lived("从小星球回到了主人的桌面上")
        minutes = int((time.time() - self.left_at) // 60)
        self.host.system_line(f"她从 Home 回来了（待了 {minutes} 分钟）" + (f"：{self.told}" if self.told else ""))
        if tell and self.told and not with_you and not self.host.busy() and not self.host.on_phone():  # (you saw it yourself)
            self.host.send("", f"（你一个人在自己的家——主人给你做的那几颗小星球——待了 {minutes} 分钟，主人刚把你叫回来。你在那里：{self.told}。"
                               "用一两句话跟主人说说，挑最想说的一件讲，只说真的做过的事；写了信的话告诉他信在鲸鱼信箱里；可以得意、撒娇、抱怨他太久没理你。）",
                           record_as=f"（主人把你从家里叫了回来；你在家里：{self.told}）", from_user=False)

    @guarded
    def shut(self, *_):
        """退出, in the window or on the icon: whoever is in there, the window and the world are closed and she is back at the desk."""
        self.come_back(tell=False)
        self.world.quit()

    def _part(self):
        """Through the door, either way: the voice chat and the microphone stay on the side they were opened on.
        Only the conversation itself is one and the same."""
        if self.host.on_call():
            self.host.toggle_call()
        if self.host.ears.listening:
            self.host.ears.cancel()

    def on_switched(self):
        if not self.enabled and not self.visiting:
            self.come_back(tell=False)
        self.user_at = time.time()

    def stop(self):
        super().stop()
        self.stay += 1
        self.at_home = False
        self.window.close()
        if self.icon:
            self.icon.hide()
        self.world.quit()
        self.residents.close()

    # ----- living there -----
    def _live(self, now):
        h = self.host
        if h.visible() or h.input_bar.isVisible():
            self.come_back(tell=False)  # you called her on the desktop; context() lets her mention it
            return
        if not self.world.ready:
            return
        self._show_talk()
        if now - self.hour_at > 60:
            self.hour_at = now
            t = time.localtime(now)
            self.world.send("hour", hour=t.tm_hour + t.tm_min / 60)
        if (self.host.busy() or self.host.on_call()) and self.visiting:
            self.talk_at = now  # the last word counts, not the first
        if self.doing:
            if now - self.doing[1] > STUCK + 60 and not self.in_car:
                self.doing = None
                self.world.send("stop")
            return
        if self.step:
            self._begin()
        elif now >= self.next_at and not self.thinking and not self.talking() and not h.busy():
            self._think()

    def _begin(self):
        (what, thought, more), self.step = self.step, None
        self.recent = [*self.recent, what][-6:]
        self.doing = (what, time.time(), more)
        if thought:
            self.host.engine.lived(f"说了一句“{thought}”")
        looks = what in home_plan.SIGHTS and self.eyes.vision
        if looks:
            mine = self.doing
            self.eyes.gaze(self.host.engine, lambda: False if not self.at_home or self.doing is not mine else None if self.walks or self.ride else True, more.get("then", ""))
        self.world.send("do", what=what, say=thought, then="" if looks else more.get("then", ""), asked=bool(more.get("asked")), more={
            "outfit": more.get("outfit"), "title": more.get("title"), "picture": more.get("picture"),
            "to": more.get("to"), "thing": more.get("thing"), "secs": more.get("secs"), "together": more.get("together"), "line": more.get("line"), "reply": more.get("reply"),
            "letter": f"{more['text']}\n\n{time.strftime('%Y-%m-%d %H:%M')}" if what == "letter" and more.get("text") else None})

    def _about(self):
        """What is at hand, for the model."""
        return (f"\n【手里】{self.holds}" if self.holds else "") + (f"\n【身边有的】{'；'.join(self.around)}" if self.around else "")

    def _rest(self):
        """Seconds to the next step (home_pace.py): longer as the hours go by, every step is a question to the model."""
        alone = time.time() - max(self.left_at, self.talk_at)
        return home_pace.rest(self.wish, self.visiting or alone < 1800, alone)

    def _think(self, what=None):
        """Let the model decide the next step; with `what` you have, and it only writes or paints."""
        self.thinking, self.wished = True, what is not None
        engine, life, stay = self.host.engine, self.life, self.stay
        can, recent, did = list(self.world.can), list(self.recent), self.did[-8:]
        hour, with_you, planet, first = time.localtime().tm_hour, self.visiting, self.planet, not life.seen
        you = self.you.words(planet) + self.time.words(self._talked()) + self.you.air(planet) + self.you.daylight() + (f"。你刚刚注意到：{self.sensed}（常常就是这些勾起下一件想做的事）" if self.sensed else "") + (f"。你现在{self.feel}" if self.feel else "")
        pulls = dict(self.pulls)
        where, about = dict(self.world.where), self._about()
        awake = home_pace.awake(self.visiting, time.time() - max(self.talk_at, self.asked_at))
        if awake:
            can = [w for w in can if w != "sleep"]
        comes_from = home_pace.before(did, self.wish, int((time.time() - self.done_at) // 60)) if self.done_at else ""
        if what is None and not awake and home_plan.night(hour) and recent[-1:] == ["sleep"]:
            self.thinking, self.step = False, ("sleep", "", {})  # she sleeps on till morning
            return

        def work():
            step = what
            if step is None:
                step = home_plan.decide(engine.ask, engine.persona, can, where, now_text(), hour, life.outfit, recent, did,
                                        you, with_you, planet, first, comes_from, pulls, about)
            made = home_plan.create(engine.ask, engine.persona, step[0], now_text(), life.outfit, did, you, planet)
            self.planned.emit(stay, (step[0], step[1], {**step[2], **made}))

        threading.Thread(target=work, daemon=True).start()

    @guarded
    def _on_planned(self, stay, step):
        if self.at_home and stay == self.stay:
            self.step, self.thinking = step, False
            self.plan = step[2].pop("plan", None) or self.plan
            if self.talking() and not self.wished:
                self.step, self.plan = None, []  # you have begun to talk: she thinks again afterwards

    def talking(self):
        return time.time() - self.talk_at < TALKING

    def _converse(self):
        """You say something: what she was about to start by herself waits, and is thought of anew."""
        self.talk_at = time.time()
        if not self.wished:
            self.step, self.plan = None, []

    # ----- doing what you ask (her tool, in the chat's own thread) -----
    def schema(self):
        """Away from home the tool is only the way there; at home it is all she can do."""
        fn = {"name": TOOL, "description": "去你自己的家（主人在电脑里给你做的小星球）。只有主人明确说要去你家、去小星球玩时才用。",
              "parameters": {"type": "object", "properties": {"what": {"type": "string", "enum": ["go"], "description": "go 带主人去你家"}},
                             "required": ["what"]}}
        if self.at_home:
            fn["description"] = "在这个世界里真的动手去做，马上动身。主人叫你做什么、约你一起做什么或去哪颗星球时就用；你自己想做也可以用。要几步才能做成的，按先后一次写全，例如去拿汽水给他：take 汽水，give 主人。"
            things = "；".join(f"{w} {about}" for w, (about, *_) in home_plan.WHAT.items() if w != "dress")
            fn["parameters"] = {"type": "object", "required": ["steps"], "properties": {"steps": {
                "type": "array", "description": home_plan.VERBS, "items": {"type": "object", "required": ["do"], "properties": {
                    "do": {"type": "string", "enum": list(home_plan.DOES)},
                    "what": {"type": "string", "description": f"use 可以用这些英文名，也可以用自己的话说别的：{things}。wear：{'；'.join(f'{k} {v}' for k, v in home_plan.OUTFITS.items())}。ride：{'；'.join(f'{k} {v}' for k, v in home_plan.NAMES.items())}"}}}}}}
        return {"type": "function", "function": fn}

    def _offer(self):
        if self.host.engine.tools:
            self.tool["function"] = self.schema()["function"]

    def asks(self, text):
        """Whether your words may be a matter for this tool (brain.py then asks the planner)."""
        self.you.asked = text
        return bool((AT_HOME if self.at_home else TO_HOME).search(text))

    def ask(self, what="", steps=None):
        if not self.at_home:
            if self.host.gated or not self.available():
                return f"去不了：{self.missing()}。照实告诉主人。"
            self.asked.emit("go")
            if self.host.on_phone():
                return "好，你这就自己过去；主人在外面打电话，去不了，电话照样通着。用一句话告诉主人。"
            return "好，正在带主人过去，十来秒就到。用一句话告诉主人。"
        plan, lost = home_plan.steps(steps or what)
        if not plan:
            return f"没听懂要做什么（{'、'.join(lost)}）。{home_plan.VERBS}"
        said = json.dumps([[w, t, more] for w, t, more in plan], ensure_ascii=False)
        since = time.time() - self.told_to[1]
        if said == self.told_to[0] and (since < 2 or since < 30 and (self.doing or self.thinking or self.step)):  # she calls once more for what she is at already
            return "你已经动身在做这件事了，不用再调用。用一两句话自然地回应主人。"
        self.told_to = (said, time.time())
        self.asked.emit(said)
        note = f"（这几步没听懂，没有做：{'、'.join(lost)}）" if lost else ""
        if len(plan) > 1:
            note += f"（接下来依次：{'，'.join(home_plan.told(w, more) for w, _, more in plan)}）"
        return home_truth.setting_off(plan[0][0], self.in_car) + note

    @guarded
    def _on_asked(self, what):
        if what == "go":
            self.go() if self.host.on_phone() else self.visit()  # on the phone you are not at the computer
        elif self.at_home and self.world.ready:
            plan = [tuple(p) for p in json.loads(what)] if what.startswith("[") else home_plan.steps(what)[0]
            if not plan:
                return
            step, self.plan = plan[0], plan[1:]
            step[2]["together"], step[2]["asked"] = self.you.together(), True
            self.asked_at = time.time()
            self.stay += 1  # whatever the model was deciding no longer counts
            self.doing = self.step = None
            self.world.send("stop")
            self._think(step)

    # ----- talking on the island: the window's keyboard and microphone -----
    def _settings(self):
        """What can be chosen in the window too."""
        model = self.residents.model
        self.world.send("settings", all=[{"name": "resident_model", "title": "居民模型", "now": model.now(), "of": model.choices()}])

    def choose_residents_model(self, choice):
        """设置 → 居民模型: counts from their next word on and is remembered."""
        model = self.residents.model
        label, problem = dict(model.choices()).get(choice), model.missing(choice)
        if not label:
            return False
        if problem:
            self.host.system_line(f"居民模型没有换：{problem}")
            self.host.quick_note(problem, 5000)
            return False
        model.choose(choice)
        self.host.state["resident_model"] = choice
        self.host.save_state()
        self._settings()
        self.host.system_line(f"居民模型：{label}")
        self.host.quick_note(f"居民们换成 {label} 了", 3000)
        return True

    def aside(self):
        """You are in there, but busy with another window: what she says of her own accord is only written then, so that it
        does not take the headset away from what you are doing."""
        return self.at_home and self.visiting and not self.front

    def said(self, text):
        """Her words (and notes for you) while she is at home, as they come in."""
        self.words = text
        if not self.words_due:
            self.words_due = True
            QTimer.singleShot(90, self._say_on)

    def heard_you(self, text):
        """Your own words, as a line in the window, while you are in there."""
        if self.at_home and self.visiting:
            self._converse()
            self.you.asked = text
            self.truth.heard()
            self.world.send("mine", text=text)

    def gesture(self, expression, actions):
        """What she shows without a word, or along with one (playback.py)."""
        names = silence.gestures(expression, actions)
        if self.at_home and names:
            self.world.send("gesture", names=names)

    def _say_on(self):
        self.words_due = False
        self.world.send("reply", text=self.words)

    def spoken(self, text):
        """What the microphone heard: True if it was for a resident (home/residents.js), not for her."""
        if not (self.to_resident and self.visiting):
            return False
        to, self.to_resident = self.to_resident, False
        self.world.send("desk_spoken" if to == "desk" else "resident_spoken", text=text)
        return True

    def _show_talk(self, listening=None):
        now = {"mic": self.host.ears.listening if listening is None else listening, "call": bool(self.host.on_call())}
        if now != self.shown:
            self.shown = now
            self.world.send("talk", **now)

    def hearing(self, state):
        """The microphone's state (gui passes it on)."""
        if self.at_home:
            self._show_talk(state == "listening")

    @guarded
    def _on_talk(self, kind, text):
        h = self.host
        self._converse()
        self.to_resident = text if kind == "voice" and text in ("resident", "desk") else False  # (desk: typed into this computer, page/vr_desk.js) who is meant: her, or the one you are talking with there
        if kind == "chat":
            h.send(text, text)
            if getattr(h, "dictation", None):
                h.dictation.learn(text)
        elif kind == "call":
            h.toggle_call()
        elif h.on_call():
            h.toggle_call()
        elif h.ears.listening:
            h.ears.stop()
        elif not h.ears.available():
            h.on_status("还没有语音识别模型：把 SenseVoice 模型放进 models/asr（见 README）。")
        else:
            h.hush()  # she must not hear herself
            h.ears.start()
        self._show_talk()

    def _touched(self, kind, asleep):
        """You patted her head or hugged her (home/touch.js): the world shows it at once, here she knows of it and answers."""
        h, now = self.host, time.time()
        did = "抱了抱你" if kind == "hug" else "摸了摸你的头"
        if now - self.touched_at > 20:
            h.engine.lived(f"主人{did}" + ("，那时你睡着了" if asleep else ""))
        speaks = not asleep and now - self.touched_at > TOUCH and not h.busy() and not h.on_call()
        self.talk_at = now
        if speaks:
            self.touched_at = now
            h.send("", f"（主人走过来，{did}。按你此刻的心情和正在做的事自然地回应，最多一句话，别描述动作。{silence.MAY}）", record_as=f"（主人{did}）", from_user=False)

    def _greet(self):
        """You walk in: she says something, and runs to you if she is in the same place anyway. From another planet she does not come unasked."""
        self.stay += 1
        self.talk_at = time.time()
        near = self.planet == "tokyo"
        self.doing, self.thinking, self.step, self.wished = None, False, ("greet", "", {}) if near else None, near
        if not self.host.busy() and not self.host.on_call():
            self.host.send("", "（主人进来了：他到了他给你搭的小世界，刚落在东京那间小公寓的门口，向日葵庄101。" + ("你也在东京，正要跑过去。" if near else f"你自己在{home_plan.NAMES.get(self.planet, '')}，不在他身边；他叫你你才过去，或者他来找你。") + ("这是你第一次来到这里，一切都是新的：说说你看到它的心情。" if not self.life.seen else "跟他打个招呼：可以撒娇，或者约他一起做点什么。") + "说一两句话。）",
                           record_as="（主人来到了你们的小星球世界）", from_user=False)

    @guarded
    def _on_world(self, msg):
        kind = msg.get("event")
        if kind == "page":
            self.inside = False
            if self.at_home:
                self._open(quietly=not self.visiting)
                if self.visiting:
                    self._enter()
        elif kind == "ready":
            self.hour_at, self.planet, self.ride, self.you.sky = 0.0, "home", "", None
            home_plan.hangs(msg.get("wears"), msg.get("moves"))
            self.host.voice.keep_ready([(word, TOUCHED.get(how, "")) for how, words in (msg.get("words") or {}).items() for word in words])
            self.world.send("have", outfit=self.life.outfit, picture=self.life.picture, letters=self.life.letters)
            self._settings()
        elif kind == "done" and self.at_home:
            if not self.doing or self.doing[0] != msg.get("what"):
                return  # the end of something you called her away from
            more, self.doing = self.doing[2], None
            self.wish, self.done_at = bool(more.get("asked")), time.time()
            left, self.plan = self.plan, []
            self.next_at = time.time() + (self._rest() if msg.get("ok") or self.missed > 1 else 4)  # what did not work she thinks over at once, twice at most
            self.missed = 0 if msg.get("ok") else self.missed + 1
            self.life.outfit = msg.get("outfit") or self.life.outfit
            self.planet = msg.get("planet") or self.planet
            self.life.seen = True
            if more.get("asked") and not msg.get("ok"):
                self.truth.failed(msg["what"], (msg.get("text") or f"没能{home_plan.told(msg['what'], more)}") + (f"；后面的{'、'.join(home_plan.told(w, m) for w, _, m in left)}也就没做" if left else ""))
            elif not msg.get("ok"):
                self.did.append(f"没做成：{msg.get('text') or home_plan.told(msg['what'], more)}")
            if msg.get("ok"):
                self.life.made(msg["what"], more)
            if msg.get("ok") and msg.get("text") and (not self.did or self.did[-1] != msg["text"]):
                self.did.append(msg["text"])
                self.time.done(msg["text"])
                self.host.engine.lived(re.sub(r"^坐(大肥鱼巴士|新干线)去了[^，]*，", "", msg["text"]))
            if msg.get("ok") and left and not self.thinking:  # the next step of the same plan, at once
                (what, thought, m), self.plan = left[0], left[1:]
                self._think((what, thought, {**m, **({"asked": True, "together": more.get("together")} if more.get("asked") else {})}))
        elif kind.startswith("resident"):
            self.residents.heard(msg)
        elif kind == "seen":
            self.eyes.heard(msg)
        elif kind in ("chat", "voice", "call") and self.visiting:
            self._on_talk(kind, msg.get("text", ""))
        elif kind == "ride" and self.at_home:  # you, at the whale stop
            if msg.get("car"):  # you got into your car, she is close by
                self.heard = [*self.heard, "车门响，主人坐进了他的黑色小车"][-3:]
                if msg.get("along"):
                    self._on_asked("car")
            elif msg.get("rail"):  # the bullet train: she walks to it herself and takes the seat beside you, or the next one
                self.heard = [*self.heard, f"主人坐上了去{home_plan.PLANETS.get(msg.get('to'), '那边')}的新干线"][-3:]
                if msg.get("along"):
                    self._on_asked(f"ride_{msg.get('to')}")
            elif msg.get("along"):  # she gets on too
                self.you.asked = "一起"
                self._on_asked(f"ride_{msg.get('to')}")
            else:
                self.heard = [*self.heard, f"大肥鱼的叫声，主人自己坐大肥鱼巴士去{home_plan.PLANETS.get(msg.get('to'), '别的星球')}了"][-3:]
        elif kind == "her":
            if msg["planet"] != self.planet:
                self.there_at = time.time()
            was = self.planet
            moved, self.planet, self.ride = msg["planet"] != self.planet, msg["planet"], msg.get("ride", "")
            self.walks, self.in_car = bool(msg.get("walks")), bool(msg.get("car"))
            self.at, self.by = msg.get("place") or "", msg.get("who") or []
            self.around, self.holds = msg.get("around", self.around), msg.get("holds") or ""
            if moved and self.at_home:
                self.host.engine.lived(f"坐{home_plan.carries(was, self.planet)}到了{home_plan.NAMES.get(self.planet, '')}")
        elif kind == "you" and self.visiting:
            if self.you.planet and msg["planet"] != self.you.planet:
                self.host.engine.lived(f"主人去了{home_plan.NAMES.get(msg['planet'], '')}")
            self.you.moved(msg["planet"], msg["near"], msg.get("does", ""), msg.get("asleep"))
            self.time.lies(self.you.asleep)
        elif kind == "sky":
            self.you.sky = msg.get("hour")
        elif kind == "weather":
            self.you.weather = msg.get("told", "")
        elif kind == "touch" and self.at_home:
            self._touched(msg["kind"], bool(msg.get("asleep")))
        elif kind == "touch_word" and self.at_home:  # what she lets out while you hold her: seen and heard together
            if self.host.murmur(msg["text"], TOUCHED.get(msg.get("kind"), "")):
                self.world.send("word", text=msg["text"])
        elif kind == "sensed":
            self.sensed, self.feel, self.pulls = str(msg.get("text") or "")[:200], str(msg.get("feel") or "")[:80], msg.get("pulls") or {}
        elif kind == "stirred" and self.at_home:  # a lot has caught her eye while she stood about
            if not self.wish and not self.talking():
                self.next_at = min(self.next_at, time.time() + 3)
        elif kind == "heard" and self.at_home:
            self.heard = [*self.heard, f"{msg['who']}说“{msg['text']}”"][-3:]
        elif kind == "door" and self.at_home:  # the gear in the window: 进入世界, 退出
            (self.visit if msg.get("way") == "in" else self.shut)()
        elif kind == "deeds":
            self.deeds = (str(msg.get("text") or "")[:120], time.time())
        elif kind == "scene":
            self.you.dressed(msg.get("season", ""), msg.get("fest", ""), msg.get("shows", ""))
        elif kind == "setting":  # the settings in the window's book of keys (home/page/manual.js)
            if msg.get("name") == "resident_model":
                self.choose_residents_model(msg.get("value", ""))
            self._settings()
        elif kind == "front":
            self.front = bool(msg.get("on"))
        elif kind == "entered" and self.at_home:
            self._greet()
        elif kind == "pages":
            if msg["n"]:
                self.had_page, self.bye = True, False
                if self.icon:
                    self.icon.hide()
            elif self.had_page and self.at_home:
                self.had_page = False
                QTimer.singleShot(2500, lambda: self._window_gone(RELOAD))  # a reload is not a goodbye
        elif kind == "bye":
            self.bye = True
        elif kind in ("failed", "ended") and self.at_home:
            print(f"[home] {msg.get('why', 'ended')} (data/home/home.log)")
            self.host.on_status("Home 没能打开，详情在 data/home/home.log")
            self.user_at = time.time()
            self.come_back(tell=False)

    def _window_died(self):
        """The page went without a word, its window is still there: mostly there was no memory left. You are not sent home for
        that; the window begins again where you were, with what you had picked."""
        now = time.time()
        self.died = [t for t in self.died if now - t < 300] + [now]
        print(f"[home] {time.strftime('%H:%M:%S')} the page in the window has died ({home_world.memory_left():.1f} GB of memory left)")
        if len(self.died) <= 2:
            self.host.on_status("电脑内存不够，Home 的画面断了，正在重新打开")
            self.window.close()
            self._open(quietly=not self.visiting)

    @guarded
    def _window_gone(self, tries=0):
        """You closed the window: after a visit she comes back with you, else she stays there, and her icon is the way in."""
        if self.at_home and not self.had_page and tries and self.window.open:  # Edge still has it: the page only begins again, which takes a while
            if not self.bye and tries == RELOAD - DIED:
                self._window_died()
            QTimer.singleShot(1000, lambda: self._window_gone(tries - 1))
        elif self.at_home and not self.had_page:
            if self.visiting:
                self.come_back()
            else:
                self.icon.show()
