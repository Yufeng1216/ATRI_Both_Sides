"""A long talk in a short window. A model takes in only so much at a time; what falls out at the far end used to be simply gone until
it became a memory. Now it is folded: the last words stay as they were said, what came before them becomes a few lines that are carried
along and written on. ATRI (brain.py) and the residents (resident_model.py) use the same. So what a model has before it is, from the
outside in: who one is · how one is and what one notices now · what one remembers that fits · the folded part · the last words."""
import threading

STEP = 10  # so many messages are folded at a time: one small question to the model for five exchanges
MOST = 700
RULES = ("把一段还在进行的对话的前面部分压成备忘，给对话里的“我”接着聊时用。保留：聊过哪些事、说定或答应了什么、对方提到的名字数字和喜好、还没说完的话头、气氛。"
         "已有的备忘要并进去，过时的删掉。只写对话里真的有的，不评论，三百字以内，直接输出备忘。")


class Fold:
    def __init__(self, lines):
        self.lines = lines  # messages -> their text
        self.first, self.done, self.text, self.busy = None, 0, "", threading.Lock()

    def _same(self, messages):
        if not messages or messages[0] is not self.first or self.done > len(messages):  # another conversation
            self.first, self.done, self.text = messages[0] if messages else None, 0, ""

    def window(self, messages, limit):
        """(the folded part, the last messages): together never more than `limit` messages."""
        self._same(messages)
        return self.text, messages[max(self.done, len(messages) - limit):] if limit > 0 else []

    def due(self, messages, limit):
        self._same(messages)
        return limit > STEP and len(messages) - self.done > limit

    def fold(self, messages, limit, ask):
        """Asks the model; does nothing when it is being done or not needed. ask(system, text) -> text."""
        if not self.due(messages, limit) or not self.busy.acquire(blocking=False):
            return False
        try:
            first, upto = self.first, len(messages) - (limit - STEP)
            text = ask(RULES, f"【已有的备忘】\n{self.text or '（没有）'}\n\n【接下来的对话】\n{self.lines(messages[self.done:upto])}")
            if text and first is self.first:
                self.text, self.done = text.strip()[:MOST], upto
            return bool(text)
        except Exception as e:  # noqa: BLE001 - another time; until then the last messages have to do
            print(f"[context] {type(e).__name__}")
            return False
        finally:
            self.busy.release()

    def later(self, messages, limit, ask):
        if self.due(messages, limit) and not self.busy.locked():
            threading.Thread(target=self.fold, args=(list(messages), limit, ask), daemon=True).start()


def told(text):
    return f"\n【这次更早聊过的（备忘）】\n{text}" if text else ""
