"""她的家: what she says and what is so. The world itself knows where she is and whether something she
set out for has come true (home/body.js, home/passenger.js); she is told that with every message (now).
And once she has answered you, her words are held against it: a deed she says she is at, or promises,
that nobody has started is started then; one that cannot be, or that failed, she is told of and owns up
to. Only her answers to something you asked for are looked at: plain chat costs nothing."""
import re
import threading
import time

import home_plan

RULE = "你在哪里、坐没坐上车、一件事做没做完，都以这里写的为准：没有发生的，别说成已经发生。"
IN_CAR = re.compile(r"上(来|车)[了啦咯]|坐(好|稳|进来|上来|进车里|上车)[了啦咯]?|系(好|上)[^，。]{0,4}安全带|副驾驶?(坐|上|了|座)")
NOT_IN = re.compile(r"没(有)?(能)?(上车|坐)|还没|等(等|一下)|马上|这就|正(在)?(走|过)|上不(去|来|了)|下车|想(上车|坐)|[?？]")
CLAIM = re.compile(r"我(这就|马上|现在|已经|正在|来|去|也|先)|[了啦咯](?=[，。！!~～…]|$)|这就|走吧|出发|来啦|好[，,的呀啊嘞]|马上")
CHECK = """你是核对员。主人在一个小世界里对亚托莉说了一句话，她回答了，但世界里还没有任何动作开始。
看她的回答：她有没有说自己正在做、这就去做、或者已经做了【能做的事】里的某一件？
有，就只输出那件事的英文名；没有、拒绝了、只是聊天或谈以前的事，就只输出 none。"""


def setting_off(what, in_car):
    """What her tool answers the moment she sets out."""
    if what == "car":
        return ("你已经坐在副驾驶上了。用一句话自然地回应主人。" if in_car else
                "好，你现在正朝车门走过去，还没有坐进去。用一句话回应主人，可以说这就过来，不要说已经坐好了。")
    return "好，你现在就动身去做了。用一两句话自然地回应主人，还没做完，不要编结果。"


class Truth:
    def __init__(self, home):
        self.home, self.turn = home, 0.0  # turn: when you last said something that is not answered yet

    def now(self):
        """The one thing she got wrong most, in plain words, as long as it matters."""
        h = self.home
        if h.in_car:
            return "此刻你真的坐在主人的黑色小车副驾驶上。"
        if "小车" in h.you.does and h.you.planet == h.planet:
            on = h.doing and h.doing[0] == "car"
            return "主人坐在他的黑色小车里，你还在车外" + ("，正往车门走。" if on else "；要上车就用工具，别只说上来了。")
        return ""

    def heard(self):
        self.turn = time.time()

    def said(self, reply):
        """Her whole answer. Runs in the window's thread; the model is only asked in one of its own."""
        h, turn = self.home, self.turn
        self.turn = 0.0
        if not (turn and h.at_home and h.world.ready) or h.asked_at >= turn or not h.asks(h.you.asked):
            return
        if not h.in_car and not (h.doing and h.doing[0] == "car") and "小车" in h.you.does and IN_CAR.search(reply) and not NOT_IN.search(reply):
            h.asked.emit("car")  # she says she is in: then she comes
            return
        if CLAIM.search(reply):
            threading.Thread(target=self.check, args=(h.you.asked, reply, turn), daemon=True).start()

    def check(self, asked, reply, turn):
        h = self.home
        can = {**{w: about[0] for w, about in home_plan.WHAT.items() if w in h.world.can},
               **{f"ride_{k}": f"去{name}" for k, name in home_plan.PLANETS.items() if k != h.planet}}
        try:
            answer = h.host.engine.ask(CHECK, f"【能做的事】\n{'；'.join(f'{w} {about}' for w, about in can.items())}\n\n【她此刻】{h.status()[0][1]}，{h.status()[1][1]}\n"
                                         f"【主人说】{asked}\n【她回答】{reply}", max_tokens=20, temperature=0.0, timeout=(5, 30))
        except Exception as e:  # noqa: BLE001 - no network: then her words stay words
            print(f"[home] {type(e).__name__}: {e}")
            return
        found = re.search(r"[a-z]+(?:_[a-z]+)*", answer or "")
        what = found.group() if found else ""
        busy = h.doing[0] if h.doing else ""
        if what in can and what != busy and h.at_home and h.asked_at < turn and self.turn in (0.0, turn):
            h.asked.emit(what)

    def failed(self, what, why):
        """What you asked for did not come true: she says so, now if nobody is talking, else with her next words."""
        h = self.home
        why = why or f"没能{home_plan.WHAT.get(what, ('做成',))[0]}"
        h.host.engine.lived(f"没做成：{why}")
        if h.visiting and not h.host.busy() and not h.host.on_call():
            h.host.send("", f"（你刚才答应主人的事没有做成：{why}。照实告诉他，一句话就好，别描述动作。）", record_as="（刚才那件事没有做成）", from_user=False)
