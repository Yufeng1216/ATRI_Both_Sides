"""Conversation engine: Ollama /api/chat streaming, history, expression/action tags, sentence splitting."""

import datetime
import json
import os
import re
import threading

import requests

from motions import prompt_section, resolve_tag

# Any short bracketed tag: known ones drive the avatar, unknown CJK ones are hidden.
TAG_RE = re.compile(r"\[([^\[\]\n]{1,8})\]")
MAX_TAG_LEN = 8

# Characters that end a spoken sentence. Commas only split very long sentences.
SENTENCE_END = set("。！？!?…~～\n")
SOFT_BREAK = set("，,、；;")
SOFT_SPLIT = 8  # speakable characters before a comma may end a chunk
MAX_STAGE_LEN = 40  # longest （stage direction） the parser waits for
MIN_SENTENCE = 4  # speakable characters before a sentence may be sent to TTS
TRAILING = set("”」』）)♡♥❤ ")

WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"]

MEMORY_RULES = """你负责整理一份“关于主人这个人”的备忘录。根据【已有记忆】和【主人最近说的话】，输出更新后的完整清单。
只记主人本人的、以后聊天用得上的信息：名字和身份、在做的事和项目、喜欢和讨厌的东西、作息和近况、计划，以及主人和亚托莉之间的约定（写清日期）。
不要记亚托莉（萝卜子）自己的性格、愿望或台词，不要记寒暄和一次性的小事，不要猜测或编造主人没说过的内容。
每条一行，以“- ”开头，写成“类别：内容”，例如“- 名字：小明”“- 喜欢：草莓蛋糕”“- 约定：下周六一起去看海”。
【已有记忆】里的每一条都要原样保留，除非主人的新话推翻了它（那就改成新的）；再把新信息加进去。
最多 20 条，超过时合并相近的条目或删掉最不重要的。
只输出清单本身，不要任何别的文字。"""

# Synthetic turns the pet adds itself; not worth remembering.
_SYNTHETIC_TURN = re.compile(r"^（主人(安静了|把你叫了出来)")
MAX_MEMORY_LINES = 20

STYLE_RULES = """【说话方式】
像真人聊天一样口语化、简短，一般 1~3 句话，不要长篇大论，不要列清单。
不要用括号描写动作或神态，动作请用下面的标签表达。
要演出人设里的性格：主人提到别的女孩子时一定会吃醋（用 [吃醋] [气鼓鼓]，严重时 [病娇]），被冷落时会委屈、黏人。"""


def strip_tags(text):
    """Remove avatar tags (and hallucinated CJK tags) from text meant for display."""
    def repl(m):
        tag = m.group(1)
        if resolve_tag(tag) or re.fullmatch(r"[一-鿿]{1,6}", tag):
            return ""
        return m.group(0)
    return TAG_RE.sub(repl, text)


def _period(hour):
    if hour < 5:
        return "深夜"
    if hour < 9:
        return "早上"
    if hour < 12:
        return "上午"
    if hour < 14:
        return "中午"
    if hour < 18:
        return "下午"
    if hour < 23:
        return "晚上"
    return "深夜"


def now_text():
    now = datetime.datetime.now()
    return (f"{now.year}年{now.month}月{now.day}日 星期{WEEKDAYS[now.weekday()]} "
            f"{_period(now.hour)} {now.hour:02d}:{now.minute:02d}")


_SPEAKABLE = re.compile(r"[一-鿿぀-ヿA-Za-z0-9]")


def has_speakable(text):
    return _SPEAKABLE.search(text) is not None


def speakable_count(text):
    return len(_SPEAKABLE.findall(text))


def has_chinese(text):
    return re.search(r"[一-鿿]", text) is not None


class ReplyParser:
    """Turns streamed model text into events.

    Events:
      ("text", str)                          text for display, tags removed
      ("expression", name)                   an expression tag was seen (for immediate feedback)
      ("sentence", text, expression, [acts]) a sentence ready for TTS, with the tags that go with it;
                                             text may be "" for tags left at the very end
    A tag placed before or inside a sentence's opening (no words yet) belongs to that
    sentence; a tag after words have started belongs to the next sentence.
    Hides any <think>...</think> block.
    """

    def __init__(self):
        self.pending = ""
        self.sentence = ""
        self.started = False
        self.in_think = False
        self.ready = False
        self.expr = None
        self.acts = []
        self.next_expr = None
        self.next_acts = []
        self.emitted = False

    def feed(self, chunk):
        events = []
        self.pending += chunk
        while self.pending:
            if self.in_think:
                end = self.pending.find("</think>")
                if end < 0:
                    self.pending = self.pending[-8:]
                    return events
                self.pending = self.pending[end + len("</think>"):].lstrip()
                self.in_think = False
                continue
            if not self.started:
                stripped = self.pending.lstrip()
                if not stripped:
                    return events
                if "<think>".startswith(stripped) and len(stripped) < len("<think>"):
                    return events  # might be the start of a think block
                if stripped.startswith("<think>"):
                    self.pending = stripped[len("<think>"):]
                    self.in_think = True
                    self.started = True
                    continue
                self.pending = stripped
                self.started = True

            marks = [k for k in (self.pending.find("["), self.pending.find("（")) if k >= 0]
            i = min(marks) if marks else -1
            if i < 0:
                self._emit_text(self.pending, events)
                self.pending = ""
                break
            if i > 0:
                self._emit_text(self.pending[:i], events)
                self.pending = self.pending[i:]
            if self.pending.startswith("（"):
                # Stage directions like （轻轻揉揉太阳穴）: the body shows them via tags, so hide
                # them. Bracketed text without Chinese (kaomoji etc.) is kept.
                j = self.pending.find("）")
                if j < 0:
                    if len(self.pending) <= MAX_STAGE_LEN and "\n" not in self.pending:
                        break  # wait for the closing bracket
                    self._emit_text("（", events)
                    self.pending = self.pending[1:]
                    continue
                inner = self.pending[1:j]
                if not has_chinese(inner):
                    self._emit_text(self.pending[:j + 1], events)
                self.pending = self.pending[j + 1:]
                continue
            j = self.pending.find("]")
            if j < 0:
                if len(self.pending) <= MAX_TAG_LEN + 1 and "\n" not in self.pending:
                    break  # wait for the rest of a possible tag
                self._emit_text("[", events)
                self.pending = self.pending[1:]
                continue
            tag = self.pending[1:j]
            resolved = resolve_tag(tag) if j <= MAX_TAG_LEN + 1 else None
            if resolved:
                self._add_tag(*resolved, events)
            elif j <= 7 and re.fullmatch(r"[一-鿿]{1,6}", tag):
                pass  # made-up tag: hide it rather than show or speak it
            else:
                self._emit_text(self.pending[:j + 1], events)
            self.pending = self.pending[j + 1:]
        return events

    def finish(self):
        events = []
        if self.pending and not self.in_think:
            self._emit_text(self.pending, events)
        self.pending = ""
        self._flush_sentence(events)
        if self.next_expr:
            self.expr = self.next_expr
        acts = self.acts + self.next_acts
        if acts or self.next_expr or (self.expr and not self.emitted):
            # Tags left after the last sentence: play them once it has been spoken.
            events.append(("sentence", "", self.expr, acts))
        self.acts, self.next_acts, self.next_expr = [], [], None
        return events

    def _add_tag(self, kind, name, events):
        # Tags in the first few words ("主人[脸红]最好啦") still belong to this sentence.
        before_words = speakable_count(self.sentence) < 6
        if kind == "expression":
            events.append(("expression", name))
            if before_words:
                self.expr = name
            else:
                self.next_expr = name
        else:
            (self.acts if before_words else self.next_acts).append(name)

    def _emit_text(self, text, events):
        if not text:
            return
        events.append(("text", text))
        for ch in text:
            # A sentence is cut only once the next real character arrives, so trailing
            # punctuation like "……" or "！！" stays with the sentence it ends.
            if self.ready and ch not in SENTENCE_END and ch not in TRAILING:
                self._flush_sentence(events)
            self.sentence += ch
            # The first chunk of a reply may also end at a comma: TTS runs at about real time on
            # the CPU, so a short opening clip is what makes her start talking sooner.
            # Later chunks split at commas too once they have SOFT_SPLIT characters: even-sized
            # clips let synthesis keep pace with playback instead of stalling on a long sentence.
            long_enough = speakable_count(self.sentence) >= SOFT_SPLIT or not self.emitted
            if ch in SENTENCE_END or (ch in SOFT_BREAK and long_enough):
                if speakable_count(self.sentence) >= MIN_SENTENCE:
                    self.ready = True

    def _flush_sentence(self, events):
        if has_speakable(self.sentence):
            events.append(("sentence", self.sentence, self.expr, list(self.acts)))
            self.emitted = True
            self.sentence = ""
            self.acts = []
            if self.next_expr:
                self.expr = self.next_expr
            self.acts, self.next_acts = self.next_acts, []
            self.next_expr = None
        self.ready = False


class ChatEngine:
    def __init__(self, config):
        self.config = config
        self.url = config["chat_url"]
        self.history_path = config["history_file"]
        self.lock = threading.Lock()
        self.history = self._load_history()
        with open(config["persona_file"], "r", encoding="utf-8") as f:
            self.persona = f.read().strip()
        self.memory_path = config.get("memory_file", "data/memory.md")
        self.memory = self._load_memory()
        self.memory_every = int(config.get("memory_every", 8))
        self.turns_since_memory = 0
        self.memory_busy = threading.Lock()

    # ---------- history ----------
    def _load_history(self):
        try:
            with open(self.history_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return [m for m in data if m.get("role") in ("user", "assistant")]
        except (OSError, ValueError):
            return []

    def save_history(self):
        os.makedirs(os.path.dirname(self.history_path) or ".", exist_ok=True)
        with self.lock:
            data = self.history[-200:]
        tmp = self.history_path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
        os.replace(tmp, self.history_path)

    def clear_history(self):
        with self.lock:
            self.history = []
        self.save_history()

    # ---------- long-term memory ----------
    def _load_memory(self):
        try:
            with open(self.memory_path, "r", encoding="utf-8") as f:
                return f.read().strip()
        except OSError:
            return ""

    def _save_memory(self, text):
        os.makedirs(os.path.dirname(self.memory_path) or ".", exist_ok=True)
        tmp = self.memory_path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(text + "\n" if text else "")
        os.replace(tmp, self.memory_path)
        self.memory = text

    def clear_memory(self):
        self._save_memory("")

    @staticmethod
    def clean_memory(text):
        """Keep only '- ' list lines from the model's answer, at most MAX_MEMORY_LINES."""
        text = re.sub(r"<think>.*?</think>", "", text, flags=re.S)
        lines = []
        for line in text.splitlines():
            line = line.strip()
            if re.match(r"^[-*•]\s*", line):
                item = re.sub(r"^[-*•]\s*", "", line).strip()
                value = re.split(r"[：:]", item, maxsplit=1)[-1].strip(" （）()")
                if value in ("", "暂无", "无", "未知", "不详", "没有"):
                    continue  # placeholder lines like "喜欢：（暂无）"
                if item and item not in lines:
                    lines.append(item)
        return "\n".join(f"- {item}" for item in lines[:MAX_MEMORY_LINES])

    def _transcript(self, messages):
        """Only the user's own words: facts about the user come from them, and her long
        in-character replies otherwise crowd them out of the summary."""
        lines = []
        for m in messages:
            if m["role"] != "user":
                continue
            content = strip_tags(m["content"]).strip()
            if not content or _SYNTHETIC_TURN.match(content) or content.startswith("（系统提示"):
                continue
            lines.append(f"- {content}")
        return "\n".join(lines)

    def update_memory(self):
        """Fold recent conversation into the memory list. Blocking; returns True on success."""
        if not self.memory_busy.acquire(blocking=False):
            return False
        try:
            with self.lock:
                recent = self.history[-(max(self.memory_every, 8) * 2 + 4):]
            transcript = self._transcript(recent)
            if not transcript:
                return False
            payload = {
                "model": self.config["chat_model"],
                "stream": False,
                "keep_alive": self.config["keep_alive"],
            "think": False,  # Qwen3.5 thinks by default; replies must start right away
                "options": {"num_ctx": int(self.config["num_ctx"]), "num_predict": 700, "temperature": 0.3},
                "messages": [
                    {"role": "system", "content": MEMORY_RULES},
                    {"role": "user", "content": f"【已有记忆】\n{self.memory or '（还没有）'}\n\n【今天】{now_text()}（“下周六”这类说法要换算成具体日期再记）\n\n【主人最近说的话】\n{transcript}"},
                ],
            }
            resp = requests.post(self.url, json=payload, timeout=(5, 180))
            resp.raise_for_status()
            new = self.clean_memory(resp.json().get("message", {}).get("content", ""))
            if not new:
                return False  # never wipe memory because of a bad answer
            self._save_memory(new)
            return True
        except (requests.RequestException, ValueError) as e:
            print(f"Memory update failed: {e}")
            return False
        finally:
            self.memory_busy.release()

    def _maybe_update_memory(self):
        self.turns_since_memory += 1
        if self.memory_every > 0 and self.turns_since_memory >= self.memory_every:
            self.turns_since_memory = 0
            threading.Thread(target=self.update_memory, daemon=True).start()

    # ---------- prompt ----------
    def system_prompt(self):
        info = (f"【当前信息】\n现在是 {now_text()}。\n"
                f"主人的名字是{self.config['user_name']}。")
        memory = f"\n\n【你记得的关于主人的事】\n{self.memory}" if self.memory else ""
        return f"{self.persona}\n\n{info}{memory}\n\n{STYLE_RULES}\n\n{prompt_section()}"

    def _messages(self, model_prompt):
        limit = int(self.config["history_max_messages"])
        with self.lock:
            recent = self.history[-limit:] if limit > 0 else []
        msgs = [{"role": "system", "content": self.system_prompt()}]
        msgs += recent
        msgs.append({"role": "user", "content": model_prompt})
        return msgs

    def _payload(self, messages):
        return {
            "model": self.config["chat_model"],
            "messages": messages,
            "stream": True,
            "keep_alive": self.config["keep_alive"],
            "think": False,  # Qwen3.5 thinks by default; replies must start right away
            "options": {
                "num_ctx": int(self.config["num_ctx"]),
                "num_predict": int(self.config["num_predict"]),
            },
        }

    def warm_up(self):
        """Load the model and run the system prompt once, so the first reply starts quickly.

        The very first computation on the GPU is slow (kernel setup, ~50 s on an RTX 3070
        laptop), and the ~2000-token persona prompt is the same for every request: doing
        both here means the prompt cache already holds it when the user first talks.
        """
        payload = self._payload(self._messages("（预热）"))
        payload["stream"] = False
        payload["options"]["num_predict"] = 1
        try:
            requests.post(self.url, json=payload, timeout=(5, 600))
        except requests.RequestException as e:
            print(f"Warm-up failed: {e}")

    # ---------- chat ----------
    def chat(self, model_prompt, history_entry, is_current, on_event, retries=3):
        """Stream one reply. Runs in a worker thread.

        model_prompt: what the model sees as the user turn.
        history_entry: what is stored in history for that turn.
        is_current(): False once a newer request has replaced this one.
        on_event(kind, *args): receives parser events plus ("done", full) / ("error", msg).
        """
        messages = self._messages(model_prompt)
        payload = self._payload(messages)
        raw = ""
        parser = ReplyParser()
        for attempt in range(retries):
            try:
                with requests.post(self.url, json=payload, stream=True,
                                   timeout=(5, 120)) as resp:
                    if resp.status_code != 200:
                        on_event("error", f"Ollama 返回 {resp.status_code}: {resp.text[:200]}")
                        return
                    for line in resp.iter_lines():
                        if not is_current():
                            break
                        if not line:
                            continue
                        data = json.loads(line)
                        if "error" in data:
                            on_event("error", f"Ollama: {data['error']}")
                            return
                        piece = data.get("message", {}).get("content", "")
                        if piece:
                            raw += piece
                            for ev in parser.feed(piece):
                                on_event(*ev)
                        if data.get("done"):
                            break
                break
            except (requests.ConnectionError, requests.Timeout) as e:
                if raw or attempt == retries - 1:
                    on_event("error", f"连接 Ollama 失败: {e}")
                    break
                on_event("retry", attempt + 2, retries)
                threading.Event().wait(1.5 * (attempt + 1))
            except Exception as e:  # noqa: BLE001 - surface anything to the UI
                on_event("error", f"请求异常: {e}")
                return

        for ev in parser.finish():
            on_event(*ev)

        reply = re.sub(r"<think>.*?</think>", "", raw, flags=re.S).strip()
        if reply:
            with self.lock:
                self.history.append({"role": "user", "content": history_entry})
                self.history.append({"role": "assistant", "content": reply})
            self.save_history()
        on_event("done", reply)
        if reply and not _SYNTHETIC_TURN.match(history_entry):
            self._maybe_update_memory()
