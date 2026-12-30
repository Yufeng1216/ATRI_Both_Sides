"""她现在的状态: one short text that says how it is with her this moment: where she is and since
when, what she is doing, what she wears, where you are, what she did last. The program keeps it
(the model never writes it), and it goes with every turn right after your words: whatever was
said earlier in the chat ("我在东京呢"), these are the last lines she reads. It is not kept in
the history. Also in data/status.md, to look at: 右键 → 陪伴 → 她现在的状态."""
import os
import time

import outfits
from PyQt5.QtCore import QObject, QTimer

HEAD = ("【你现在的状态】（程序记的，以这里为准：前面聊天里说过的位置和在做的事可能早就过去了。"
        "这不是主人说的话，不用特意念出来。）")


def clock(t):
    return time.strftime("%H:%M", time.localtime(t))


class Status(QObject):
    def __init__(self, host, path=os.path.join("data", "status.md")):
        super().__init__()
        self.host, self.path, self.saved = host, path, ""
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.save)
        self.timer.start(3000)

    def lines(self):
        """[(what about her, how it is)], nothing for what there is nothing to say about."""
        h = self.host
        return [(k, v) for k, v in (h.home.status() if h.away() else self._on_the_desktop()) if v]

    def _on_the_desktop(self):
        h = self.host
        if h.on_phone():
            doing, you = "和主人打电话", "在外面，用手机和你通话，不在电脑前"
        else:
            doing = "和主人语音聊天" if h.on_call() else "自己玩跑酷小游戏" if h.runner.playing() else h.form.life.words() or "没有特别的事，在桌面上陪着主人"
            you = ""
        back = h.home.back_at
        return [("位置", "主人的电脑桌面上" + (f"（{clock(back)} 从小星球回来的，已经不在星球上了）" if back else "")),
                ("正在做", doing), ("穿着", outfits.worn(h.state)), ("主人", you), ("主人刚说的", h.form.wish())]

    def text(self):
        return "\n".join(f"- {k}：{v}" for k, v in self.lines())

    def beside(self, prompt):
        return f"{prompt}\n\n{HEAD}\n{self.text()}"

    def save(self):
        text = self.text()
        if text == self.saved:
            return
        try:
            os.makedirs(os.path.dirname(self.path) or ".", exist_ok=True)
            with open(self.path, "w", encoding="utf-8") as f:
                f.write(f"# 她现在的状态\n\n{text}\n\n（{time.strftime('%Y-%m-%d %H:%M:%S')}）\n")
            self.saved = text
        except OSError as e:
            print(f"[status] {e}")

    def show(self):
        self.saved = ""
        self.save()
        os.startfile(os.path.abspath(self.path))
