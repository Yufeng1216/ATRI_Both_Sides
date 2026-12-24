"""What is left of a picture: she answers with the picture itself before her eyes; afterwards a few words of what was on it
stay with that turn of the chat, and the picture is thrown away (agy_pictures.py)."""

ASK = ("（图片马上会删掉，以后你只能靠这段文字想起它。客观写下图片里有什么：主要的东西、位置、颜色，重要的文字和数字；"
       "看不清的不写，密码、密钥、证件号这类内容不要写。不超过六十个字，不要用工具，不要用角色的语气，只输出这段描述。）")
MOST = 160  # characters


def with_note(message):
    """A message of the history as she is to read it."""
    seen = message.get("seen")
    return f"{message['content']}（图片里是：{seen}）" if seen else message["content"]


class Note:
    """The words and the entry they belong to come in any order: the description takes a second or two."""
    def __init__(self, engine):
        self.engine, self.entry, self.words = engine, None, ""

    def belongs(self, entry):
        self.entry = entry
        self._put()

    def seen(self, words):
        self.words = " ".join(words.split())[:MOST]
        self._put()

    def _put(self):
        engine = self.engine
        with engine.lock:
            if not self.words or not any(m is self.entry for m in engine.history):  # cleared meanwhile
                return
            self.entry["seen"] = self.words
        engine.save_history()
