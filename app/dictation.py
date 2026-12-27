"""录音错别字助手: what the speech recogniser wrote is looked over before anything is done with it. It hears well but spells
names by ear: 亚托利, 秋叶园, 色古. Words that sound the same as one that is known here (her and the residents' names, planets
and wards, programs you can open, what you use to type) are put right; only when it is quite sure, for a mistake left in is
better than a right word spoilt. Numbers, Latin letters and addresses are never touched. No model is asked, it takes about a
millisecond. With `dictation_ai: true` a sentence that still looks odd may go to the model she runs on, for a second at most.

    Dictation(config).fix("我们去秋叶园吧")   ->  "我们去秋叶原吧"
    .learn("你打字说的话")                      words of yours, kept in data/dictation.json"""
import difflib
import glob
import json
import logging
import os
import re
import threading

import safe_file

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOME = os.path.join(ROOT, "home")
HAN = re.compile(r"[一-鿿]+")
OWN = ("亚托莉", "萝卜子", "浅草", "上野", "秋叶原", "池袋", "新宿", "原宿", "涩谷", "台场", "六本木", "银座", "两国", "京都", "小王子", "海绵宝宝", "章鱼哥", "派大星", "主人", "星星睡衣", "向日葵庄", "大肥鱼巴士", "橘猫巴士", "高性能", "仲见世", "竹下通", "歌舞伎町", "雷门", "浅草寺", "晴空塔", "东京塔", "隅田川", "国技馆", "明治神宫",
       "虎之门之丘", "首都高", "山手线", "新干线", "清水寺", "金阁寺", "岚山", "渡月桥", "鸭川", "伏见稻荷", "千本鸟居", "花见小路", "米花町", "思い出横丁")
COMMON = {"在见": "再见", "在来一": "再来一", "因该": "应该", "以经": "已经", "一但": "一旦", "在说一": "再说一", "做标": "坐标", "迫不急待": "迫不及待", "在接在厉": "再接再厉"}
SOFT = (("zh", "z"), ("ch", "c"), ("sh", "s"))
MANY = 60      # a word of the dictionary used that often is taken to be meant
KEPT = 400     # words of yours that are kept
ASK = "下面是语音识别写出的一句话，可能有同音错字。只改同音或近音的错字，不改意思、不增删内容、不回答它。只输出改好的这句话；没有错就原样输出。"


def _soft(p):
    """A syllable without what is often heard wrong: n/l, zh/z, in/ing, en/eng."""
    for a, b in SOFT:
        if p.startswith(a):
            p = b + p[len(a):]
            break
    if p.startswith("n") and p[1:2] != "g":
        p = "l" + p[1:]
    return re.sub(r"(i|e)ng$", r"\1n", p)


class Dictation:
    def __init__(self, config, path=os.path.join("data", "dictation.json"), ask=None):
        self.on, self.ai = bool(config.get("dictation", True)), bool(config.get("dictation_ai", False))
        self.config, self.path, self.ask = config, path, ask
        self.lock, self.ready, self.jieba = threading.RLock(), False, None
        self.words, self.used = {}, {}  # {(length): {sound: word}}, exact and soft; your own words: how often

    # ----- what is known -----
    def load(self):
        with self.lock:
            if self.ready:
                return
            import jieba
            jieba.setLogLevel(logging.WARNING)
            jieba.initialize()
            self.jieba = jieba
            from pypinyin import Style, lazy_pinyin
            self._sound = lambda text: tuple(lazy_pinyin(text, style=Style.NORMAL, errors=lambda x: list(x)))
            for w in [*OWN, *self._names(), *[str(w) for w in self.config.get("dictation_words") or []]]:
                self._know(w)
            try:
                with open(self.path, encoding="utf-8") as f:
                    self.used = {str(k): int(v) for k, v in json.load(f).items()}
            except (OSError, ValueError, AttributeError):
                self.used = {}
            for w, n in self.used.items():
                if n >= 2 and len(w) >= 2:
                    self._know(w)
            self.ready = True

    def preload(self):
        if self.on:
            threading.Thread(target=self._quietly, daemon=True).start()

    def _quietly(self):
        try:
            self.load()
        except Exception as e:  # noqa: BLE001 - then nothing is put right
            print(f"[dictation] {type(e).__name__}: {e}")

    def _names(self):
        out = []
        for path in glob.glob(os.path.join(HOME, "residents", "*.json")):
            with open(path, encoding="utf-8") as f:
                d = json.load(f)
            out += [d.get("name"), d.get("nick")]
        with open(os.path.join(HOME, "npcs.json"), encoding="utf-8") as f:
            out += [n.get("name") for n in json.load(f).values()]
        with open(os.path.join(HOME, "page", "planet.js"), encoding="utf-8") as f:
            out += re.findall(r"name: '([^']+)'", f.read())
        with open(os.path.join(HOME, "page", "tokyo_map.js"), encoding="utf-8") as f:
            out += re.findall(r"name: '([^']+)'", f.read())
        for name, app in (self.config.get("apps") or {}).items():
            out += [name, *(app.get("aliases") or [] if isinstance(app, dict) else [])]
        return [w for w in out if w]

    def _know(self, word):
        word = str(word).strip()
        if not re.fullmatch(r"[一-鿿]{2,7}", word):
            return
        s = self._sound(word)
        book = self.words.setdefault(len(word), ({}, {}))
        book[0].setdefault(s, set()).add(word)
        if len(word) >= 3:
            book[1].setdefault(tuple(map(_soft, s)), set()).add(word)

    def learn(self, text):
        """What you type is spelt as you mean it: words the dictionary does not have are remembered."""
        if not self.on or not text or text.startswith("（"):
            return
        with self.lock:
            if not self.ready:
                return  # never worth waiting for
            fresh = {w for part in HAN.findall(text[:300]) for w in self.jieba.cut(part, HMM=True) if 2 <= len(w) <= 5 and not self.jieba.get_FREQ(w)}
            if not fresh:
                return
            for w in fresh:
                self.used[w] = self.used.get(w, 0) + 1
                if self.used[w] == 2:
                    self._know(w)
            self.used = dict(sorted(self.used.items(), key=lambda x: -x[1])[:KEPT])
            try:
                safe_file.write_json(self.path, self.used)
            except OSError as e:
                print(f"[dictation] {e}")

    # ----- putting right -----
    def _meant(self, text, i, n):
        """Whether text[i:i+n] is there on purpose: a word one uses, or the end of one and the beginning of the next."""
        at = 0
        for w in self.jieba.cut(text, HMM=False):
            end = at + len(w)
            if len(w) > 1 and at < i + n and end > i:
                if at < i or end > i + n:
                    return True  # it would cut a word in two
                if (self.jieba.get_FREQ(w) or 0) >= (MANY if len(w) == n else 3000):
                    return True
            at = end
        return False

    def _run(self, text):
        for wrong, right in COMMON.items():
            text = text.replace(wrong, right)
        for n in sorted(self.words, reverse=True):
            exact, soft = self.words[n]
            i = 0
            while i + n <= len(text):
                piece = text[i:i + n]
                s = self._sound(piece)
                found = exact.get(s) or (soft.get(tuple(map(_soft, s))) if n >= 3 else None)
                if found and piece not in found and len(found) == 1:
                    word = next(iter(found))
                    same = sum(a == b for a, b in zip(piece, word))
                    if (n >= 3 or same) and not self._meant(text, i, n):  # two characters: one of them at least was right
                        text = text[:i] + word + text[i + n:]
                        i += n
                        continue
                i += 1
        return text

    def fix(self, text):
        """The sentence as it was most likely meant."""
        if not self.on or not text:
            return text
        try:
            self.load()
            with self.lock:
                out = HAN.sub(lambda m: self._run(m.group(0)), text)
            if out != text:
                print(f"[dictation] {len(text)} characters looked over, put right")  # not what was said
            return self._asked(out) if self.ai and self.ask and self.odd(out) else out
        except Exception as e:  # noqa: BLE001 - what was heard is still what was said
            print(f"[dictation] {type(e).__name__}: {e}")
            return text

    # ----- the second look -----
    def odd(self, text):
        """Many characters that stand alone and are rare as such: something was probably heard wrong."""
        words = [w for part in HAN.findall(text) for w in self.jieba.cut(part, HMM=False)]
        lone = [w for w in words if len(w) == 1 and (self.jieba.get_FREQ(w) or 0) < 5000]
        return len(words) > 2 and len(lone) >= 2

    def _asked(self, text, seconds=1.0):
        box = []
        t = threading.Thread(target=lambda: box.append(self._try(text)), daemon=True)
        t.start()
        t.join(seconds)
        return box[0] if box and box[0] else text

    def _try(self, text):
        try:
            answer = str(self.ask(ASK, text, max_tokens=len(text) * 2 + 20, temperature=0.0, timeout=(1, 2)) or "").strip().strip("“”\"")
        except Exception:  # noqa: BLE001 - no network
            return ""
        return answer if self.close(text, answer) else ""

    def close(self, a, b):
        """Only spelling was changed: as long as before, sounding the same, numbers and letters untouched."""
        bare = lambda s: re.sub(r"[^\w]", "", s)  # noqa: E731
        a, b = bare(a), bare(b)
        if len(a) != len(b) or re.sub(r"[一-鿿]", "", a) != re.sub(r"[一-鿿]", "", b):
            return False
        x, y = (list(map(_soft, self._sound(s))) for s in (a, b))
        return difflib.SequenceMatcher(None, x, y).ratio() > 0.9


_one = {"is": None}


def shared(config, ask=None):
    """One for every way of speaking to her."""
    if _one["is"] is None:
        _one["is"] = Dictation(config)
    if ask:
        _one["is"].ask = ask
    return _one["is"]
