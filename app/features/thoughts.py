"""记着心事主动提起: while you talk (and when she writes her diary) she notes what she
wants to bring up later, e.g. "明早问主人睡得好不好" or "汇报结束后问问怎么样"
(brain.ChatEngine.plan_intentions, kept in data/intentions.json). When one is due and
the floor is free, she brings it up on her own."""
from .base import Behavior


class Thoughts(Behavior):
    key = "bring_up_thoughts"
    label = "记着心事主动提起"
    name = "心事"
    default = True
    interval = 20000
    said_on = "开（聊天时她会记下之后想做的事，比如明早问你睡得好不好，到时候主动来说）"
    said_off = "关"
    bubble_on = "萝卜子记性可好了，到时候会来找你的~"
    bubble_off = "哼，那我什么都不记了……"

    def __init__(self, host, config):
        super().__init__(host)
        host.engine.plan_enabled = lambda: self.enabled

    def take_due(self):
        """For the greeting: the thought that is due now, taken off the list (or None)."""
        if not self.enabled:
            return None
        item = self.host.engine.intentions.due()
        if item:
            self.host.engine.intentions.done(item)
        return item

    def tick(self):
        intentions = self.host.engine.intentions
        item = intentions.due()
        if not item or not self.host.floor.free(quiet=45, gap=180):
            return
        intentions.done(item)
        self.host.floor.speak(
            f"（你心里一直记着一件事：{item['text']}。现在到时候了，主动跟主人说起来或者问问他，"
            "用你自己的话，一两句就好。不要提到“系统提示”“记着的事”这类词。）",
            record_as=f"（萝卜子想起了一件心事：{item['text']}）", kind="thought")
