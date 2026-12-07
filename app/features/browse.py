"""允许她自己上网逛逛: now and then, when you are quiet, she searches the web for
something she is curious about (her own interests, or what you are working on) and
comes over to share what she found.

Only the search words leave the computer; they are picked from her interests and the
work-related lines of her memory (never private ones), see brain.browse_query."""
import random
import threading
import time

from PyQt5.QtCore import pyqtSignal

from .base import Behavior, guarded

RECENT = 12  # searches remembered, so she does not repeat herself


class Browse(Behavior):
    key = "browse_web"
    label = "允许她自己上网逛逛"
    name = "上网逛逛"
    default = True
    interval = 30000
    said_on = "开（闲着时她会自己上网搜点感兴趣的东西，再跑来跟你分享；只会搜普通话题）"
    said_off = "关"
    bubble_on = "好耶！萝卜子要去网上探险啦~"
    bubble_off = "切，不让逛就不逛嘛。"
    MINUTES = (40, 90)  # between two outings

    found = pyqtSignal(str, str)  # query, search results (empty: nothing found)

    def __init__(self, host, config):
        super().__init__(host)
        self.next_time = time.time() + 20 * 60
        self.running = False
        self.found.connect(self._on_found)

    def available(self):
        return self.host.engine.tools is not None

    def missing(self):
        return "上网逛逛需要打开工具（config.yaml 里 tools_enabled: true）。"

    def on_switched(self):
        if self.enabled:
            self.next_time = time.time() + 10 * 60

    def tick(self):
        now = time.time()
        if self.running or now < self.next_time or not self.host.floor.free(quiet=120, gap=600):
            return
        self.next_time = now + random.uniform(*self.MINUTES) * 60
        self.running = True
        recent = list(self.host.state.get("browse_recent", []))
        engine = self.host.engine

        def work():
            query, text = "", ""
            try:
                query = engine.browse_query(recent)
                if query:
                    text, _ = engine.tools.web_search(query, max_results=5)
                    if text.startswith(("没有搜到", "搜索关键词")):
                        text = ""
            except Exception as e:  # noqa: BLE001 - no network, model down...
                print(f"[browse] {e}")
            self.found.emit(query, text)

        threading.Thread(target=work, daemon=True).start()

    @guarded
    def _on_found(self, query, text):
        self.running = False
        if not query or not text:
            return
        recent = (self.host.state.get("browse_recent", []) + [query])[-RECENT:]
        self.host.state["browse_recent"] = recent
        self.host.save_state()
        if not self.host.floor.free(quiet=120):
            return  # you started talking to her meanwhile
        self.host.floor.speak(
            f"（你刚才闲着没事，自己上网搜了「{query}」，看到了这些：\n{text[:1500]}\n"
            "挑一个你觉得最有意思的点，用一两句话跑来跟主人分享，带上你自己的看法或感想"
            "（可以惊讶、得意、吐槽）。像是你自己逛到的：不要念标题、不要给链接，"
            "不要提到“系统提示”“搜索结果”。）",
            record_as=f"（萝卜子自己上网逛了逛，搜了「{query}」）", kind="browse")
