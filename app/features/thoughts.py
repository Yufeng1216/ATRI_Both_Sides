"""记着心事主动提起: while you talk (and when you quit) she notes what she wants to bring
up later, e.g. "明早问主人睡得好不好" or "汇报结束后问问怎么样" (intentions.py, kept in
data/intentions.json). When one is due and the floor is free, she brings it up on her own;
one due at start-up goes into her greeting."""
from intentions import Intentions

from .base import Behavior


class Thoughts(Behavior):
    key = "bring_up_thoughts"
    label = "记着心事主动提起"
    part = "speaks"
    name = "心事"
    default = True
    interval = 20000
    said_on = "开（聊天时她会记下之后想做的事，比如明早问你睡得好不好，到时候主动来说）"
    said_off = "关"
    bubble_on = "萝卜子记性可好了，到时候会来找你的~"
    bubble_off = "哼，那我什么都不记了……"

    def __init__(self, host, config):
        super().__init__(host)
        self.list = Intentions(config.get("intentions_file", "data/intentions.json"))
        host.engine.review_hooks.append(self._review)

    def _review(self, dialogue, turns):
        """After a stretch of talk and on 退出 (worker thread): note new thoughts."""
        if not self.enabled or turns < 2:
            return
        added = self.list.plan(self.host.engine.ask, dialogue)
        if added:
            print(f"[thoughts] {added} new")

    def context(self):
        return self.list.prompt_text() if self.enabled else ""

    def take_due(self):
        """For the greeting: the thought that is due now, taken off the list (or None)."""
        if not self.enabled:
            return None
        item = self.list.due()
        if item:
            self.list.done(item)
        return item

    def tick(self):
        item = self.list.due()
        if not item or not self.host.floor.free(quiet=45, gap=180):
            return
        self.list.done(item)
        self.host.floor.speak(
            f"（你心里一直记着一件事：{item['text']}。现在到时候了，主动跟主人说起来或者问问他，"
            "用你自己的话，一两句就好。不要提到“系统提示”“记着的事”这类词。）",
            record_as=f"（萝卜子想起了一件心事：{item['text']}）", kind="thought")
