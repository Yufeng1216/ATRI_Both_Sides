"""允许她偷偷窥屏 (watch_windows): she follows which window you are in and now and then
comes over to comment on it, reading that window's text first. Also 看屏幕 (Ctrl+Alt+S,
or asking her to take a look), which reads the window right away.

Screen text is read on this computer (UI Automation, else OCR), and with vision on
(vision.py) she also gets a screenshot of the window. Both go to the model only when you
ask or when she comes over, are never saved, and password and payment windows are skipped."""
import random
import threading
import time

from PyQt5.QtCore import QTimer, pyqtSignal

import screen as screen_mod
import vision
from companion import Activity
from screen import WindowTracker

from .base import Behavior, guarded

RULE = "不要提到“系统提示”和“窗口标题”这几个字。）"


class Peek(Behavior):
    key = "watch_windows"
    label = "允许她偷偷窥屏"
    part = "looks"
    at_desk = True
    interval = 5000
    said_on = "开（平时只看窗口标题；她过来搭话时会看一眼那个窗口）"
    said_off = "关"
    bubble_on = "嘿嘿，萝卜子会偷偷看着主人在忙什么的~"
    bubble_off = "切，不看就不看嘛。"
    COOLDOWN = 15 * 60  # after a remark about your windows, or through the camera

    seen = pyqtSignal(object)  # a window was read (in a worker thread)

    def __init__(self, host, config):
        self.config = config
        self.default = bool(config["watch_windows"])
        super().__init__(host)
        self.activity = Activity()
        self.polled = time.time()
        self.said = {}       # label -> when she last talked about it
        self.last_talk = 0.0
        # 看屏幕: the last window that is not hers, to look at when asked (always on)
        self.tracker = WindowTracker()
        self.track_timer = QTimer(self)
        self.track_timer.timeout.connect(self.tracker.tick)
        self.track_timer.start(1000)
        self.seen.connect(self._on_seen)

    def context(self):
        if self.on() and self.activity.label:
            return self.activity.prompt_text()
        return ""

    def tick(self):
        now = time.time()
        if now - self.polled > 60:  # she was in Home (or the computer slept): what you did meanwhile she did not see
            self.activity = Activity()
        self.polled = now
        self.activity.poll()
        label = self.activity.label
        floor = self.host.floor
        recent = min(now - self.last_talk, floor.since("camera"))
        if not label or recent < self.COOLDOWN or not floor.free(quiet=90, during_call=True):
            return
        if self.host.on_phone():
            return  # you are away from the computer: what is on its screen is not your doing
        minutes = self.activity.minutes()
        hour = time.localtime(now).tm_hour
        title = self.activity.title.strip()[:50]
        state = self.host.state
        if 1 <= hour < 5 and state.get("late_nag") != time.strftime("%Y-%m-%d"):
            state["late_nag"] = time.strftime("%Y-%m-%d")
            prompt = (f"（系统提示：已经凌晨 {hour} 点了，主人还在{label}。"
                      "请又担心又有点生气地催主人快去睡觉。" + RULE)
        elif minutes >= 120 and now - self.said.get(label + "#long", 0) > 2 * 3600:
            self.said[label + "#long"] = now
            prompt = (f"（系统提示：主人已经连续{label} {minutes} 分钟了。"
                      "请关心地提醒主人休息一下、喝口水、活动活动。" + RULE)
        elif 3 <= minutes and now - self.said.get(label, 0) > 60 * 60 and random.random() < 0.5:
            self.said[label] = now
            prompt = (f"（系统提示：主人现在正在{label}（窗口标题：{title}）。请你像在旁边偷看一样，"
                      "用一两句话自然地搭个话、好奇地问问或者小小吐槽，别打扰太久。" + RULE)
            # Peek at what is in the window, so the remark is about it and not just the title.
            self.last_talk = now
            self._read(watch=(label, prompt))
            return
        else:
            return
        self.last_talk = now
        floor.speak(prompt, record_as=f"（主人在{label}，萝卜子凑过来搭话）", kind="peek")

    # ----- 看屏幕 -----
    @guarded
    def look_now(self):
        """看屏幕 (Ctrl+Alt+S): she reads the window you were using and talks about it."""
        self.tracker.tick()
        if not self.host.visible():
            self.host.avatar.show()
        self.host.quick_note("让萝卜子看看~", 0)
        self._read()

    def _read(self, watch=None):
        """Read the last window you used in a worker thread; _on_seen gets the result."""
        skip = self.config.get("screen_skip", screen_mod.DEFAULT_SKIP)
        hwnd = self.tracker.hwnd
        image = vision.enabled(self.config)

        def work():
            try:
                found = screen_mod.read_window(hwnd, skip, image=image)
            except Exception as e:  # noqa: BLE001
                found = {"error": f"读不了这个窗口：{e}"}
            found["watch"] = watch
            self.seen.emit(found)

        threading.Thread(target=work, daemon=True).start()

    @guarded
    def _on_seen(self, seen):
        if seen.get("watch"):  # a remark of her own about what is on screen
            label, prompt = seen["watch"]
            if not self.host.floor.free(quiet=90, during_call=True):
                return  # you started talking to her meanwhile
            images = [seen["image"]] if seen.get("image") else None
            if images:
                prompt += "\n（附上了那个窗口的截图，可以挑一点具体看到的东西说。）"
            if seen.get("text"):
                prompt += f"\n（窗口里能看到的内容，可以挑一点具体的说：「{seen['text'][:800]}」）"
            self.host.floor.speak(prompt, record_as=f"（主人在{label}，萝卜子凑过来搭话）", kind="peek",
                                  images=images)
            return
        if "error" in seen:
            self.host.quick_note(seen["error"], 5000)
            return
        images = [seen["image"]] if seen.get("image") else None
        content = seen["text"] or ("（读不出文字，看截图）" if images else "（读不出文字）")
        shot = "窗口截图也附上了，以截图为准。" if images else ""
        prompt = (f"（系统提示：主人按了快捷键，让萝卜子看看他现在的屏幕。他正在用「{seen['title']}」"
                  f"（{seen['exe']}）。下面是窗口里的文字（{seen['how']}得到的，可能有识别错误）。{shot}"
                  "请先说一句你看到了什么，再给出有用的点评或帮助：是代码就看看有没有问题，是报错就解释原因和改法，"
                  "是文章网页就简单总结，是聊天或视频就自然地聊两句。简短，不要用 Markdown，不要提到“系统提示”。）"
                  + f"\n「{content}」")
        self.host.send(f"（看屏幕：{seen['title'][:30]}）", prompt,
                       record_as=f"（主人让你看了他的屏幕：「{seen['title']}」）", images=images)
