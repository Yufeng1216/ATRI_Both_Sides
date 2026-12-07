"""允许她自己上网逛逛: now and then, when you are quiet, she searches the web for
something she is curious about (her own interests, or what you are working on) and
comes over to share what she found.

Only the search words leave the computer; they are picked from her interests and the
work-related lines of her memory (never private ones), see pick_query."""
import random
import threading
import time

from PyQt5.QtCore import pyqtSignal

from brain import now_text, parse_memory

from .base import Behavior, guarded

RECENT = 12  # searches remembered, so she does not repeat herself
RULES = """亚托莉住在主人的电脑里，闲着的时候会自己上网逛逛。替她想一个她现在好奇、想搜一搜的关键词。
可以来自她自己的兴趣，也可以和主人最近在做的事有关，换着来。
关键词要是公开、普通的话题：不要包含人名、隐私或成人内容；和【最近搜过的】不要重复。
只输出关键词本身（2 到 12 个字），不要别的。"""
# Her own interests (the persona names most of them).
INTERESTS = ["大海", "螃蟹", "天气和季节", "机器人和仿生人", "人类的感情", "可爱的动物", "好吃的东西",
             "星空和宇宙", "有趣的冷知识", "柴犬"]
# Memory categories that may shape a search. Never 私人偏好 / 喜欢 / 边界: searches leave the computer.
FROM_MEMORY = ("在做", "项目", "计划", "身份")


def pick_query(ask, memory, recent):
    """A search she might feel like doing now (ask: brain.ChatEngine.ask). Raises on errors."""
    work = [it for it in parse_memory(memory) if it.partition("：")[0] in FROM_MEMORY]
    answer = ask(RULES, f"【现在】{now_text()}\n【她的兴趣】{'、'.join(INTERESTS)}\n"
                        f"【主人最近在做的事】{'；'.join(work) or '（不清楚）'}\n"
                        f"【最近搜过的】{'、'.join(recent) or '（没有）'}",
                 max_tokens=40, temperature=1.0, timeout=(5, 60))
    lines = answer.splitlines()
    return (lines[0] if lines else "").strip(" \"'“”「」《》#*-")[:30]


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
                query = pick_query(engine.ask, engine.memory, recent)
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
