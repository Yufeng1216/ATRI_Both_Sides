"""主动找我聊天: when you have been quiet for a while, she says something on her own.
It is also the master switch for every other proactive behaviour (see Floor.master)."""
import random
import time

from .base import Behavior


class IdleTalk(Behavior):
    label = "主动找我聊天"
    part = "speaks"
    name = "主动聊天"
    interval = 5000
    said_on, said_off = "开", "关"
    bubble_on = "好哦~ 主人安静一会儿的话，萝卜子会主动来找你聊天！"
    bubble_off = "哼，不找你就不找你……想我了自己来哦。"

    def __init__(self, host, config):
        self.config = config
        self.default = bool(config["idle_chat_enabled"])
        super().__init__(host)
        host.floor.master = lambda: self.enabled
        self.next_idle = self._delay()

    def _delay(self):
        lo, hi = float(self.config["idle_min_minutes"]), float(self.config["idle_max_minutes"])
        return random.uniform(lo, hi) * 60 * (1.6 ** self.host.floor.in_a_row)

    def on_switched(self):
        if self.enabled:
            self.host.floor.in_a_row = 0
            self.next_idle = 60.0  # first remark after about a minute of quiet
            self.host.last_activity = time.time()

    def tick(self):
        silent = time.time() - self.host.last_activity
        if self.host.away() and silent < 240:
            return  # in Home she has enough to do; nothing right after you have talked
        if silent < self.next_idle or not self.host.floor.free(quiet=0, during_call=True):
            return
        minutes = max(1, int(silent // 60))
        self.host.floor.speak(
            (f"（系统提示：主人在你的小星球上玩，已经 {minutes} 分钟没有和你说话了。"
             "请你主动对他说一两句话：聊聊你们现在各自在的地方、你手上正在做的事、想约他一起去哪或做什么，"
             if self.host.away() else
             f"（系统提示：主人已经 {minutes} 分钟没有和你说话了，可能在忙别的事。"
             "请你以亚托莉的身份主动对主人说一两句话：可以撒娇、吐槽、分享你自己在想的事，关心主人、聊聊现在的时间，")
            + "或者接着之前的话题。不要提到“系统提示”。）",
            record_as=f"（主人安静了 {minutes} 分钟）", kind="idle")
        self.next_idle = self._delay()
