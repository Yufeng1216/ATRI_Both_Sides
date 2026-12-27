"""Her own eyes in Home: when she wants to know what is before her, or you ask what she sees,
the window draws one picture from where she stands (home/page/her_eyes.js) and she looks at it,
as she does with 看屏幕 on the desktop. Without a picture (no window, a model that cannot see)
she gets who and what is before her in words. Nothing is kept."""
import itertools
import threading
import time

import home_plan
from brain import now_text

TOOL = "look_around"
WAIT = 6  # s for the window to answer
SCHEMA = {"type": "function", "function": {
    "name": TOOL,
    "description": ("用你自己的眼睛看一眼：你会看到你此刻在小星球上眼前的真实画面。想知道自己在哪、周围是什么样、面前有谁，"
                    "或者主人问“你看到什么了”“你那边什么样”“你旁边是什么”“风景好看吗”时用，不要凭空描述。"),
    "parameters": {"type": "object", "properties": {}, "required": []}}}


def left_out(seen):
    """Who stands there though the picture does not show them (home/page/her_eyes.js), as a sentence, or ""."""
    who = "；".join(f"{side}约 {far} 步有{name}，{doing}" for name, far, side, doing in seen.get("hidden") or [])
    return f"\n（画面里没有画出来、但确实在那里的人：{who}。当作亲眼看见，别提画面里没有。）" if who else ""


class Eyes:
    def __init__(self, home, tools, vision):
        self.home, self.vision = home, vision
        self.ids = itertools.count(1)
        self.waiting = {}  # number of the question: [an Event, the answer]
        if tools:
            tools.add(SCHEMA, lambda _: self.tool())

    def heard(self, msg):
        """The window's answer, passed on by features/home.py."""
        got = self.waiting.get(msg.get("id"))
        if got:
            got[1] = msg
            got[0].set()

    def look(self, who=""):
        """{"picture": base64 JPEG, "names": [[name, blocks]]}, or {}. Waits: not for the window's own thread.
        who: one of the residents instead of her."""
        n = next(self.ids)
        got = self.waiting[n] = [threading.Event(), {}]
        try:
            self.home.world.send("look", id=n, **({"who": who} if who else {}))
            got[0].wait(WAIT)
            return got[1]
        finally:
            del self.waiting[n]

    def around(self):
        """(in words, [picture])"""
        seen = self.look()
        where = "；".join(f"{k}：{v}" for k, v in self.home.status()[:2] if v)
        names = "、".join(f"{name}（约 {far} 步）" for name, far in seen.get("names") or [])
        text = where + (f"。这个方向从左到右有：{names}（可能被挡住）" if names else "")
        text += left_out(seen)
        return text, [seen["picture"]] if self.vision and seen.get("picture") else []

    def tool(self):
        if not self.home.at_home:
            return "你现在不在小星球上。", []
        text, images = self.around()
        if images:
            return f"你眼前的画面附在后面，是从你眼睛的位置看出去的。{text}。照画面自然地说看到的，看不清的别编。", images
        return f"这会儿看不到画面，只知道：{text}。照这些说，别编细节。", []

    def gaze(self, engine, still, otherwise=""):
        """Once she has got to something worth looking at, she says what she sees. still(): whether she is there
        (None: on her way, False: called away); otherwise: her words if there is no picture."""
        def work():
            time.sleep(4)  # till she has set off
            end = time.time() + 180
            while still() is None and time.time() < end:
                time.sleep(1)
            time.sleep(7)  # she sits down first
            if not still() or self.home.talking():
                return
            try:
                words = self.remark(engine, now_text())
            except Exception as e:  # noqa: BLE001 - no network, model down...
                print(f"[home] {type(e).__name__}: {e}")
                words = ""
            if still() and (words or otherwise):
                self.home.world.send("remark", text=words or otherwise)

        threading.Thread(target=work, daemon=True).start()

    def remark(self, engine, now):
        """What she says to herself about the view (her own doing, 'gaze' in home_plan.py), or ""."""
        text, images = self.around()
        if not images:
            return ""
        return home_plan.clean(engine.see(
            f"{engine.persona}\n\n{home_plan.PLACE}\n\n你停下来看风景。看着眼前这张画面，自言自语说一句真的看到的东西和心情，25 个字以内。只输出这句话。",
            f"现在 {now}。{text}", images, max_tokens=120), 60)
