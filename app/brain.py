"""Conversation engine: streaming chat (local Ollama, or a cloud model with an
OpenAI-compatible API such as DeepSeek), history, expression/action tags, sentence splitting."""

import datetime
import difflib
import json
import os
import re
import threading
import time

import requests

from cli_mode import CliMode
from last_session import LastSession
from motions import prompt_section, resolve_tag
from tools import TOOL_RULES, Tools
import vision

MAX_TOOL_ROUNDS = 3   # tool calls per reply before she must answer
MAX_SOURCES = 5

# The persona prompt makes the model start talking at once, so it rarely stops to call a
# tool and sometimes pretends it looked something up. A short, persona-free planning call
# decides on tools first; the persona then answers with the real results in front of it.
# Only messages that look like they ask for information get the planning call; plain
# chat skips it, so it stays as fast as before.
_NEEDS_INFO = re.compile(
    r"查|搜|找一?下|天气|气温|下雨|带伞|冷不冷|热不热|新闻|最新|最近发生|"
    r"价格|多少钱|股价|汇率|几点|什么时候|哪一?年|哪里|在哪|是谁|谁是|是什么|什么是|怎么|如何|为什么|"
    r"多少|几个|教程|攻略|推荐|网址|链接|官网|版本|发布|上映|比分|排名|"
    r"看看|看一?下|帮我看|屏幕|窗口|这段|报错|打开|开一?下|放首|b站|哔哩|摄像头|镜头|看得见|看得到|看到我|游戏|跑酷|陪我玩|一起玩|玩一?[局把会下]|"
    r"播放|放一?首|暂停|切歌|下一首|上一首|点一?下|点开|帮我.{0,8}(写|发|输入|搜|放|点|找|关|填)|在.{1,10}(里|上)(搜|放|写|找|点|输入|打开)|"
    r"操作|音量|模型|模式|[换切](成|到|回|个大脑)|切换|opus|astra|helium|deepseek|"
    r"search|weather|news|how|what|when|where|who|why", re.IGNORECASE)

# Questions about dated or changing facts. If the planner (a small model in low mode, say)
# still decides not to look anything up, a web search runs anyway rather than letting
# the persona make up a date or a price.
_MUST_LOOK_UP = re.compile(
    r"什么时候|哪一?年|哪天|几月|几号|发布|上市|上映|最新|新闻|价格|多少钱|股价|汇率|比分|排名|版本|"
    r"是谁|谁是|官网|when|release|price|latest|news", re.IGNORECASE)


# Tools that act on your computer run only when your own message asks for them, so text
# she reads on a web page or on screen cannot make her open things.
_ASKS_TO_OPEN = re.compile(r"打开|开一?下|帮我开|搜|放首|open", re.IGNORECASE)
_ASKS_TO_LOOK = re.compile(r"看|屏幕|窗口|代码|报错|错误|这段|这个|look|screen", re.IGNORECASE)
_ASKS_CAMERA = re.compile(r"摄像头|镜头|看看?我|看一?下我|瞧瞧我|看得见我|看到我|camera|webcam", re.IGNORECASE)
_ASKS_GAME = re.compile(r"玩|游戏|跑酷|game|play", re.IGNORECASE)
_ASKS_MODEL = re.compile(r"换|切|改|用|模型|模式|switch|model|change", re.IGNORECASE)
# 操作电脑: doing things in programs. Risky steps still wait for a yes (hands.py).
_ASKS_TO_OPERATE = re.compile(
    r"打开|开一?下|帮我|播放|放一?首|放首|放点|暂停|切歌|下一首|上一首|点一?下|点开|输入|写|搜|找|发给|发送|"
    r"关掉|关闭|切到|操作|音量|调|在.{1,10}(里|上)|open|play|click|type|search", re.IGNORECASE)


def tool_allowed(name, asked):
    """Whether a tool call may run for the user message `asked`."""
    own = bool(asked) and not asked.startswith("（")  # "（…" turns are written by the pet itself
    if name == "open_app":
        return own and bool(_ASKS_TO_OPEN.search(asked))
    if name == "look_at_screen":
        return own and bool(_ASKS_TO_LOOK.search(asked))
    if name == "look_through_camera":
        return own and bool(_ASKS_CAMERA.search(asked))
    if name == "play_game":
        return own and bool(_ASKS_GAME.search(asked))
    if name == "at_home":
        return own
    if name == "switch_model":
        return own and bool(_ASKS_MODEL.search(asked))
    if name == "use_computer":
        return own and bool(_ASKS_TO_OPERATE.search(asked))
    return True


NOT_ASKED = "主人这句话没有让你这样做，所以没有执行。"


def needs_tools(text):
    return bool(_NEEDS_INFO.search(text.strip()))


PLANNER_RULES = """你是工具调度员，只负责判断：回答主人最后一句话之前，需不需要先调用工具。
需要最新信息、天气、新闻、价格、具体事实或资料时，就调用合适的工具（可以同时调用多个）。
主人让你看屏幕、看代码或报错时调用 look_at_screen；让你打开程序或网站时调用 open_app。
主人让你用摄像头看看他（“看看我”“你看得见我吗”“我今天看起来怎么样”）时调用 look_through_camera，不是 look_at_screen。
主人让你玩小游戏、想和你一起玩、要跟你比跑酷时调用 play_game。
主人让你换模型、换模式（比如“换成 Opus”“切到高性能”）时调用 switch_model；换衣服不算。
主人让你在电脑上的某个程序里做事（放歌、搜东西、点按钮、打字、发消息、调设置）时调用 use_computer，task 写清楚完整要做什么；只是打开程序或网站用 open_app。
主人说要去亚托莉的家、去小星球，或者（她在小星球上时）叫她做事、约她一起做什么、去哪颗星球时调用 at_home。
闲聊、撒娇、情感交流、问亚托莉自己的事、或者凭常识就能回答时，不调用工具，只回复“不需要”。"""

# Any short bracketed tag: known ones drive the avatar, unknown CJK ones are hidden.
TAG_RE = re.compile(r"\[([^\[\]\n]{1,8})\]")
MAX_TAG_LEN = 8

# Characters that end a spoken sentence. Commas only split very long sentences.
SENTENCE_END = set("。！？!?…~～\n")
SOFT_BREAK = set("，,、；;")
SOFT_SPLIT = 8  # speakable characters before a comma may end a chunk
MAX_STAGE_LEN = 40  # longest （stage direction） the parser waits for
MIN_SENTENCE = 5  # speakable characters before a sentence may be sent to TTS
TRAILING = set("”」』）)♡♥❤ ")

WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"]

DIARY_DIR = "data/diary"
DIARY_RECALL = 220  # characters of her last entry she keeps in mind
DIARY_RULES = """现在你要写今天的日记。读下面你和主人这次相处的记录，用你自己的口吻写一篇私人日记。
- 日记是写给自己看的，不是对主人说话：不要问候主人、不要对主人喊话，用“主人”指他。
- 第一人称“我”。日记是你卸下嘴硬的地方：当面的你爱逞强、顶嘴、不肯认输，日记里的你却很坦白，写当时嘴上没说出口的真心话——其实很在意、很开心、很不安、很想被夸，或者其实是故意找茬想让主人多理你。
- 着重写这种反差：“当时我说了……，其实心里……”。语气比平时安静、柔软、真诚，少用感叹号和“哼”，不要再在日记里嘴硬或者吐槽主人；可以有一点点害羞的自言自语。
- 事情发生的时间以【这次聊天】为准，不要说错是今天还是昨天。
- 只写记录里真的发生过的事和你的感受，不要编造没有发生的事情。
- 写你在意的一两件事和你的心情，不要逐条复述对话；150 到 300 字。
- 不要写出密码、账号、地址、电话之类的隐私原文。
- 只输出日记正文：不要标题、不要日期、不要动作或表情标签。"""


MEMORY_RULES = """你负责更新一份“关于主人这个人”的备忘录。读【主人最近说的话】，找出值得长期记住的**新信息或变化**。
只记主人本人亲口说过、以后聊天用得上的事：名字和身份、在做的事和项目、喜好、作息和近况、计划，以及主人和亚托莉之间的约定。
不要记亚托莉自己的事、寒暄、玩笑、一次性的小事；不要猜测或编造主人没说过的内容。【已有记忆】里已经有的不要再输出。
日期要换算成具体的年月日：以【今天】的日期和星期为准仔细推算（比如“下周六”就是下一个星期六），算不准就照原话写。
输出格式：每条一行，写成“- 类别：内容”。类别只能用：名字、身份、生日、住在、家人朋友、在做、项目、计划、喜欢、讨厌、作息、私人偏好、约定、边界、近况、其他。（边界：主人不希望你做或提起的事。）
只有主人明确说某条已有记忆不对或已经变了，才先输出“- 删除：”加上那条记忆一字不差的原文，再输出新的那条；不确定就不要删。
同一件事只记一条（计划和约定不要重复记）。主人开玩笑、角色扮演、测试你时说的话不要记。
没有值得记的新信息时，只输出“无”。只输出这些行，不要别的文字。"""

# The memory file's layout: sections, each holding "- 类别：内容" lines in this order.
# A line in a section without a known category belongs to the section itself (written as is).
MEMORY_SECTIONS = [
    ("基本资料", ["名字", "身份", "生日", "住在", "家人朋友"]),
    ("学习与项目", ["在做", "项目", "计划"]),
    ("偏好与习惯", ["喜欢", "讨厌", "作息", "私人偏好"]),
    ("约定与边界", ["约定", "边界"]),
    ("近况与其他", ["近况", "其他"]),
]
MEMORY_CATEGORIES = [c for _, cats in MEMORY_SECTIONS for c in cats]
_SECTION_OF = {c: name for name, cats in MEMORY_SECTIONS for c in cats}
_SECTION_NAMES = [name for name, _ in MEMORY_SECTIONS]


def parse_memory(text):
    """Memory items as "类别：内容" (or "区：内容" for a line with no category), from the
    sectioned file, the older one-heading-per-category file, or plain "- 类别：内容" lines."""
    items, under = [], None
    for line in text.splitlines():
        line = line.strip()
        if not line:
            continue
        head = re.match(r"^#+\s*(.+?)\s*$", line)
        if head:
            under = head.group(1)
            continue
        line = re.sub(r"^[-*•]\s*", "", line).replace(":", "：")
        key = line.split("：", 1)[0].strip() if "：" in line else ""
        if key in MEMORY_CATEGORIES or (key and key in _SECTION_NAMES):
            items.append(line)
        elif under in MEMORY_CATEGORIES or under in _SECTION_NAMES:
            items.append(f"{under}：{line}")
        else:
            items.append(f"其他：{line}")
    return items


def format_memory(items):
    """The sectioned file: ## 区, then its lines, categories in a fixed order."""
    sections = {name: [] for name in _SECTION_NAMES}
    for it in items:
        cat, _, value = it.partition("：")
        cat, value = cat.strip(), value.strip()
        if cat in _SECTION_NAMES:  # a line that belongs to the section itself
            sections[cat].append((len(MEMORY_CATEGORIES), value))
        elif cat in _SECTION_OF:
            sections[_SECTION_OF[cat]].append((MEMORY_CATEGORIES.index(cat), f"{cat}：{value}"))
        else:  # a category the model made up: keep it, under 近况与其他
            sections["近况与其他"].append((len(MEMORY_CATEGORIES), f"{cat}：{value}"))
    blocks = []
    for name in _SECTION_NAMES:
        lines = [text for _, text in sorted(sections[name], key=lambda x: x[0])]
        if lines:
            blocks.append(f"## {name}\n\n" + "\n".join(f"- {t}" for t in lines))
    return "\n\n".join(blocks)


# Categories that hold one value: a new item replaces the old one instead of adding to it.
SINGLE_VALUED = {"名字", "身份", "生日", "住在", "作息", "近况"}

MAX_MEMORY_LINES = 30

STYLE_RULES = """【说话方式】
像真人聊天一样口语化、简短，一般 1~3 句话，不要长篇大论，不要列清单。
不要用括号描写动作或神态，动作请用下面的标签表达。
说话要有情绪起伏，像在演戏：开心时多用“哇”“嘿嘿”“好耶！”和“~”，撒娇时拖长音“嘛~”“好不好嘛”，难过时多用“……”和短句，惊讶时用“诶？！”，生气时用短促的“哼！”“才不要！”。
要演出人设里的性格：主人提到别的女孩子时一定会吃醋（用 [吃醋] [气鼓鼓]，严重时 [病娇]），被冷落时会委屈、黏人。
她有自己的主见：不要一味附和和顺从主人，该反驳就反驳，该吐槽就吐槽。"""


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


def now_text(t=None):
    now = datetime.datetime.fromtimestamp(t) if t else datetime.datetime.now()
    return (f"{now.year}年{now.month}月{now.day}日 星期{WEEKDAYS[now.weekday()]} "
            f"{_period(now.hour)} {now.hour:02d}:{now.minute:02d}")


def ago_text(seconds):
    """'5 分钟' / '3 个小时' / '2 天': how long ago, in words."""
    seconds = max(0, seconds)
    if seconds < 3600:
        return f"{max(1, int(seconds // 60))} 分钟"
    if seconds < 86400:
        return f"{int(seconds // 3600)} 个小时"
    return f"{int(seconds // 86400)} 天"


def when_text(t):
    """'12月3日 晚上 22:10' (today: '今天 晚上 22:10')."""
    d = datetime.datetime.fromtimestamp(t)
    day = "今天" if d.date() == datetime.date.today() else (
        "昨天" if d.date() == datetime.date.today() - datetime.timedelta(days=1) else f"{d.month}月{d.day}日")
    return f"{day} {_period(d.hour)} {d.hour:02d}:{d.minute:02d}"


LIVED = 8  # things she did by herself that one history entry holds
TIME_GAP = 20 * 60  # a pause longer than this is marked in the history she sees

TIME_RULES = ("注意时间：问候和话题要符合现在的时间段（早上、深夜……）；隔了很久主人才来说话，要有反应"
              "（想念、问他去哪了、做了什么）；刚聊过就不要说“好久不见”。聊天记录里（…）括起来的时间是那句话说的时间。")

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

    def __init__(self, first_min=MIN_SENTENCE):
        self.first_min = first_min  # on a call the opening chunk may be shorter, to answer sooner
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
                if speakable_count(self.sentence) >= (MIN_SENTENCE if self.emitted else self.first_min):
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


def cloud_api_key(config):
    """The cloud API key: cloud_api_key in config, else the first line of the file named by
    cloud_api_key_file, else the ATRI_API_KEY environment variable. Never logged."""
    key = (config.get("cloud_api_key") or "").strip()
    path = config.get("cloud_api_key_file")
    if not key and path:
        try:
            with open(os.path.expanduser(path), "r", encoding="utf-8-sig") as f:
                key = next((line.strip() for line in f if line.strip()), "")
        except OSError:
            key = ""
    return key or os.environ.get("ATRI_API_KEY", "").strip()


class _ModelError(Exception):
    """The model service answered with an error in the middle of a stream."""


def _error_text(resp):
    try:
        data = resp.json()
        err = data.get("error")
        return (err.get("message") if isinstance(err, dict) else err) or resp.text[:200]
    except ValueError:
        return resp.text[:200]


def _normal_tool_calls(calls):
    """Tool calls as {"id", "type", "function": {"name", "arguments": dict}}, from either
    backend (the cloud API sends arguments as a JSON string and needs the id back)."""
    out = []
    for i, call in enumerate(calls or []):
        fn = dict(call.get("function") or {})
        args = fn.get("arguments") or {}
        if isinstance(args, str):
            try:
                args = json.loads(args) if args.strip() else {}
            except ValueError:
                args = {}
        out.append({"id": call.get("id") or f"call_{i}", "type": "function",
                    "function": {"name": fn.get("name", ""), "arguments": args}})
    return out


def _openai_messages(messages):
    """History in OpenAI form: tool calls carry JSON-string arguments, results their call id,
    and pictures (a message's "images", vision.py) become image_url parts."""
    out = []
    for m in messages:
        if m.get("tool_calls"):
            calls = [{"id": c["id"], "type": "function",
                      "function": {"name": c["function"]["name"],
                                   "arguments": json.dumps(c["function"]["arguments"], ensure_ascii=False)}}
                     for c in _normal_tool_calls(m["tool_calls"])]
            out.append({"role": "assistant", "content": m.get("content") or "", "tool_calls": calls})
        elif m.get("role") == "tool":
            out.append({"role": "tool", "tool_call_id": m.get("tool_call_id", "call_0"), "content": m["content"]})
        elif m.get("images"):
            parts = [{"type": "text", "text": m["content"]}]
            parts += [{"type": "image_url", "image_url": {"url": vision.data_url(i)}} for i in m["images"]]
            out.append({"role": m["role"], "content": parts})
        else:
            out.append({"role": m["role"], "content": m["content"]})
    return out


def _ollama_pieces(resp):
    """(text piece, finished tool calls) from Ollama's JSON-lines stream."""
    for line in resp.iter_lines():
        if not line:
            continue
        data = json.loads(line)
        if "error" in data:
            raise _ModelError(data["error"])
        message = data.get("message", {})
        yield message.get("content", ""), message.get("tool_calls") or []
        if data.get("done"):
            return


def _cloud_pieces(resp):
    """(text piece, finished tool calls) from an OpenAI-style server-sent-event stream.
    Tool calls arrive in fragments (name first, then the arguments a few characters at
    a time) and are handed over whole once the stream ends."""
    calls = {}
    for line in resp.iter_lines():
        if not line or not line.startswith(b"data:"):
            continue
        data = line[5:].strip()
        if data == b"[DONE]":
            break
        chunk = json.loads(data)
        if chunk.get("error"):
            err = chunk["error"]
            raise _ModelError(err.get("message") if isinstance(err, dict) else err)
        for choice in chunk.get("choices") or []:
            delta = choice.get("delta") or {}
            for part in delta.get("tool_calls") or []:
                slot = calls.setdefault(part.get("index", len(calls)), {"id": "", "name": "", "arguments": ""})
                slot["id"] = part.get("id") or slot["id"]
                fn = part.get("function") or {}
                slot["name"] += fn.get("name") or ""
                slot["arguments"] += fn.get("arguments") or ""
            # reasoning_content (a thinking model's notes) is not part of her reply
            if delta.get("content"):
                yield delta["content"], []
    if calls:
        yield "", _normal_tool_calls([{"id": c["id"], "function": {"name": c["name"], "arguments": c["arguments"]}}
                                      for _, c in sorted(calls.items())])


class ChatEngine:
    def __init__(self, config):
        self.config = config
        self.first_min = MIN_SENTENCE  # set lower on a call so she starts talking sooner
        self.history_path = config["history_file"]
        self.lock = threading.Lock()
        self.saving = threading.Lock()  # one writer of the history file at a time
        self.history = self._load_history()
        self.last_talk = self._load_last_talk()
        # Whatever is still here was not closed with 退出: a new start is a new conversation.
        self.last_session = LastSession(os.path.join(os.path.dirname(self.history_path) or ".", "last_session.json"))
        self._put_away()
        self.persona = self._read_persona(config["persona_file"])
        self.memory_path = config.get("memory_file", "data/memory.md")
        self.memory = self._load_memory()
        self.last_diary = self._load_last_diary()
        self.memory_every = int(config.get("memory_every", 8))
        self.turns_since_memory = 0
        self.memory_busy = threading.Lock()
        self.tools = Tools(config) if config.get("tools_enabled", True) else None
        self.asks_tools = []  # more reasons to plan tools first: f(your words) -> bool, from other modules
        if self.tools and config.get("computer_control", False):
            from hands import Hands  # 操作电脑: she looks with this same model
            self.tools.hands = Hands(config, self.see)
        self.cli = CliMode(config, lambda: self.tools.schemas if self.tools else [],
                           lambda: bool(cloud_api_key(self.config)))
        self.context_fn = None  # gui sets it: mood, anniversaries, what the user is doing
        # Called with (the conversation as text, how many turns were yours) after a stretch
        # of talk and on 退出, in a worker thread: behaviours that learn from it (心事).
        self.review_hooks = []

    # ---------- backends ----------
    # "ollama": the local model (config chat_url = .../api/chat).
    # "openai": any OpenAI-compatible cloud API, e.g. DeepSeek (chat_url = .../chat/completions,
    #           key from cloud_api_key, cloud_api_key_file or the ATRI_API_KEY variable).
    # A mode with `cli:` goes through cli_mode.py first; these are then only its fallback.
    def _cloud(self):
        return self.config.get("api", "ollama") == "openai"

    def _backend_name(self):
        return "云端模型" if self._cloud() else "Ollama"

    def _headers(self):
        if not self._cloud():
            return {}
        return {"Authorization": f"Bearer {cloud_api_key(self.config)}", "Content-Type": "application/json"}

    def _body(self, messages, stream, tools=False, max_tokens=None, temperature=None):
        """The request body for the active backend."""
        max_tokens = int(max_tokens or self.config["num_predict"])
        if self._cloud():
            # Cloud models may reason first, and that counts against max_tokens: without
            # room for it a short request (memory, 心事) comes back empty.
            max_tokens += int(self.config.get("cloud_reasoning_tokens", 2000))
            body = {"model": self.config["chat_model"], "messages": _openai_messages(messages),
                    "stream": stream, "max_tokens": max_tokens}
            if temperature is not None:
                body["temperature"] = temperature
            if tools and self.tools:
                body["tools"] = self.tools.schemas
            body.update(self.config.get("cloud_extra") or {})  # provider-specific switches
            return body
        options = {"num_ctx": int(self.config["num_ctx"]), "num_predict": max_tokens}
        if temperature is not None:
            options["temperature"] = temperature
        body = {"model": self.config["chat_model"], "messages": messages, "stream": stream,
                "keep_alive": self.config["keep_alive"],
                "think": False,  # Qwen3.5 thinks by default; replies must start right away
                "options": options}
        if tools and self.tools:
            body["tools"] = self.tools.schemas
        return body

    def _complete(self, body, timeout):
        """One non-streamed request: (content, tool_calls). Raises on failure."""
        if self.cli.ready() and not body.get("tools"):
            answer = self.cli.complete(body["messages"])
            if answer:
                return answer, []
            if not cloud_api_key(self.config):
                raise requests.RequestException("命令行没有回答")
        resp = requests.post(self.config["chat_url"], json=body, headers=self._headers(), timeout=timeout)
        resp.raise_for_status()
        data = resp.json()
        message = data["choices"][0]["message"] if self._cloud() else data.get("message", {})
        return message.get("content") or "", _normal_tool_calls(message.get("tool_calls"))

    @staticmethod
    def _read_persona(path):
        with open(path, "r", encoding="utf-8") as f:
            return f.read().strip()

    def set_mode(self, settings):
        """Switch model / persona / context size (a performance mode). Unloads the previous
        model so its VRAM is free for the new one; warm_up() loads the new one."""
        old_model, old_url, was_local = self.config["chat_model"], self.config["chat_url"], not self._cloud()
        persona = self._read_persona(settings.get("persona_file", self.config["persona_file"]))
        self.config.update(settings)
        self.persona = persona
        self.cli.switch()
        if was_local and old_model != self.config["chat_model"]:
            try:  # keep_alive 0 = unload now (a cloud mode then uses no VRAM at all)
                requests.post(old_url, json={"model": old_model, "messages": [], "keep_alive": 0},
                              timeout=(5, 30))
            except requests.RequestException as e:
                print(f"Unloading {old_model} failed: {e}")

    # ---------- history ----------
    def _last_talk_path(self):
        return os.path.join(os.path.dirname(self.history_path) or ".", "last_talk.txt")

    def _load_last_talk(self):
        """When you last talked to her: kept apart from the chat, which 退出 clears."""
        try:
            with open(self._last_talk_path(), "r", encoding="utf-8") as f:
                return float(f.read().strip())
        except (OSError, ValueError):
            times = [m.get("t") for m in self.history if m.get("role") == "user" and m.get("t")]
            return max(times) if times else None

    def _save_last_talk(self, t):
        self.last_talk = t
        try:
            with open(self._last_talk_path(), "w", encoding="utf-8") as f:
                f.write(str(t))
        except OSError:
            pass

    def _load_history(self):
        try:
            with open(self.history_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            return [m for m in data if m.get("role") in ("user", "assistant")]
        except (OSError, ValueError):
            return []

    def save_history(self):
        os.makedirs(os.path.dirname(self.history_path) or ".", exist_ok=True)
        with self.saving:
            with self.lock:
                data = [dict(m) for m in self.history[-200:]]
            tmp = self.history_path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=1)
            os.replace(tmp, self.history_path)

    def _put_away(self):
        """End this conversation: over to last_session, and an empty chat."""
        with self.lock:
            session, self.history = self.history, []
        if session:
            self.last_session.add(session)
            self.save_history()

    def lived(self, what):
        """Something she did or somewhere she went by herself (Home): it goes between your words
        in the history, so that what she said before it ("我在东京呢") is seen to be over.
        What follows on each other is one entry, only the last few things of it."""
        now = time.time()
        with self.lock:
            entry = self.history[-1] if self.history and self.history[-1].get("lived") else None
            if entry is None:
                entry = {"role": "user", "lived": []}
                self.history.append(entry)
            entry["lived"] = [*entry["lived"], f"{time.strftime('%H:%M', time.localtime(now))} {what}"][-LIVED:]
            entry["content"], entry["t"] = f"（你自己的经历，不是主人说的话：{'；'.join(entry['lived'])}。）", now
        self.save_history()

    def clear_history(self):
        """Forget the conversation only; long-term memory is kept as it is."""
        with self.lock:
            self.history = []
        self.turns_since_memory = 0
        self.save_history()

    # ---------- long-term memory ----------
    def _load_memory(self):
        try:
            with open(self.memory_path, "r", encoding="utf-8") as f:
                text = f.read().strip()
            return format_memory(parse_memory(text))  # also tidies a file written by hand
        except OSError:
            return ""

    def _save_memory(self, text):
        os.makedirs(os.path.dirname(self.memory_path) or ".", exist_ok=True)
        if self.memory and text != self.memory:  # the previous version, in case an update goes wrong
            try:
                with open(self.memory_path + ".prev", "w", encoding="utf-8") as f:
                    f.write(self.memory)
            except OSError:
                pass
        tmp = self.memory_path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            f.write(text + "\n" if text else "")
        os.replace(tmp, self.memory_path)
        self.memory = text

    def _transcript(self, messages):
        """Only the user's own words: facts about the user come from them, and her long
        in-character replies otherwise crowd them out of the summary."""
        lines = []
        for m in messages:
            if m["role"] != "user":
                continue
            content = strip_tags(m["content"]).strip()
            # Touches, proactive talk, clipboard requests, window comments... are all
            # written as "（…）" by the pet itself: they are not things the user said.
            if not content or (content.startswith("（") and content.endswith("）")):
                continue
            lines.append(f"- {content}")
        return "\n".join(lines)

    @staticmethod
    def merge_memory(old_text, answer):
        """Apply the model's additions / deletions to the existing list (never a rewrite,
        so nothing is lost when it only saw a few new lines). Returns the new text."""
        def split(item):
            cat, _, value = item.partition("：")
            return (cat.strip(), value.strip()) if value else ("其他", item.strip())

        def norm(text):
            return re.sub(r"[\s，,。.、；;！!？?“”\"'（）()]", "", text)

        def likeness(a, b):
            """0..1: how alike two memory values are. Containment counts only when the
            shorter one is most of the longer, so "主人" never matches every item."""
            a, b = norm(a), norm(b)
            if not a or not b:
                return 0.0
            if a == b:
                return 1.0
            short, long_ = sorted((a, b), key=len)
            if short in long_ and len(short) >= 0.6 * len(long_):
                return 0.9
            return difflib.SequenceMatcher(None, a, b).ratio()

        items = parse_memory(old_text)
        for line in answer.splitlines():
            line = line.strip()
            if not re.match(r"^[-*•]\s*", line):
                continue
            item = re.sub(r"^[-*•]\s*", "", line).strip().replace(":", "：")
            cat, value = split(item)
            if not value or value.strip(" （）()") in ("", "暂无", "无", "未知", "不详", "没有"):
                continue
            if cat == "删除":
                # One line deletes at most one item: the one it clearly names.
                target = split(value)[1] if "：" in value else value
                scores = [max(likeness(split(it)[1], target), likeness(it, value)) for it in items]
                if scores and max(scores) >= 0.75:
                    del items[scores.index(max(scores))]
                continue
            moved = [i for i, it in enumerate(items) if split(it)[0] != cat and likeness(split(it)[1], value) >= 0.9]
            if moved:  # the same fact under another category: move it to this one
                items[moved[0]] = f"{cat}：{value}"
                continue
            same_cat = [i for i, it in enumerate(items) if split(it)[0] == cat]
            best = max(same_cat, key=lambda i: likeness(split(items[i])[1], value), default=None)
            if best is not None and likeness(split(items[best])[1], value) >= 0.75:
                if len(norm(value)) > len(norm(split(items[best])[1])):
                    items[best] = f"{cat}：{value}"  # the same thing, said in more detail
                continue  # already known
            if cat in SINGLE_VALUED:
                items = [it for it in items if split(it)[0] != cat]
            items.append(f"{cat}：{value}")
        while len(items) > MAX_MEMORY_LINES:  # drop the oldest passing detail first
            for i, it in enumerate(items):
                if split(it)[0] in ("近况", "其他", "在做"):
                    del items[i]
                    break
            else:
                del items[0]
        return format_memory(items)

    def update_memory(self, wait=False, messages=None):
        """Fold recent conversation (or `messages`) into the memory list. Blocking; returns True on success.
        With wait, an update already running is waited for instead of skipped."""
        if not self.memory_busy.acquire(blocking=wait):
            return False
        try:
            if messages is None:
                with self.lock:
                    messages = list(self.history)
            recent = messages[-(max(self.memory_every, 8) * 2 + 4):]
            transcript = self._transcript(recent)
            if not transcript:
                return False
            body = self._body([
                {"role": "system", "content": MEMORY_RULES},
                {"role": "user", "content": f"【已有记忆】\n{self.memory or '（还没有）'}\n\n【今天】{now_text(self._ended(recent))}\n\n【主人最近说的话】\n{transcript}"},
            ], stream=False, max_tokens=400, temperature=0.2)
            content, _ = self._complete(body, timeout=(5, 180))
            answer = re.sub(r"<think>.*?</think>", "", content, flags=re.S)
            new = self.merge_memory(self.memory, answer)
            old_count, new_count = len(parse_memory(self.memory)), len(parse_memory(new))
            if old_count >= 4 and new_count < old_count // 2:
                print(f"Memory update would drop {old_count - new_count} of {old_count} items; ignored.")
                return True
            if new != self.memory:
                self._save_memory(new)
            return True
        except (requests.RequestException, ValueError, KeyError, IndexError) as e:
            print(f"Memory update failed: {e}")
            return False
        finally:
            self.memory_busy.release()

    def remember_and_forget(self):
        """On 退出: clear the chat, then write the diary and fold the talk into long-term
        memory. What does not get done in time is done at the next start."""
        self._put_away()
        return self.finish_last_session()

    def finish_last_session(self):
        """Diary, memory and 心事 of sessions that are over. Blocking; True when all is done."""
        def remember(messages):
            review = threading.Thread(target=self._review, args=(messages[-40:],), daemon=True)
            review.start()
            recent = messages[-(max(self.memory_every, 8) * 2 + 4):]
            ok = not self._transcript(recent) or self.update_memory(wait=True, messages=messages)
            review.join(timeout=30)
            return ok

        return self.last_session.finish(self.write_diary, remember)

    # ---------- diary ----------
    @staticmethod
    def _dialogue(messages, limit=4000):
        """The session as she lived it: what the user said, what she said, what happened."""
        lines = []
        for m in messages:
            content = re.sub(r"\s+", " ", strip_tags(m["content"])).strip()
            if not content:
                continue
            if m["role"] == "user":
                event = content.startswith("（") and content.endswith("）")
                lines.append(content if event else f"主人：{content}")
            else:
                lines.append(f"我：{content}")
        return "\n".join(lines)[-limit:]

    @staticmethod
    def _span(messages):
        """When this session's talk took place, so the entry gets 今天/刚才/昨晚 right."""
        times = [m["t"] for m in messages if m.get("t")]
        if not times:
            return ""
        return f"\n【这次聊天】从{when_text(min(times))}到{when_text(max(times))}"

    @staticmethod
    def _ended(messages):
        """When this talk ended, if that was a while ago; None = just now."""
        last = max((m["t"] for m in messages if m.get("t")), default=None)
        return last if last and time.time() - last > 3600 else None

    def write_diary(self, messages):
        """Her diary entry for this session, appended to data/diary/<date>.md. Returns the
        text, or "" when there was too little to write about or the model failed."""
        if sum(1 for m in messages if m["role"] == "user") < 3:
            return ""
        ended = self._ended(messages)
        body = self._body([
            {"role": "system", "content": f"{self.persona}\n\n{DIARY_RULES}"},
            {"role": "user", "content": f"【现在】{now_text(ended)}{self._span(messages)}\n\n"
                                        f"【这次相处的记录】\n{self._dialogue(messages)}"},
        ], stream=False, max_tokens=600, temperature=0.8)
        try:
            content, _ = self._complete(body, timeout=(5, 120))
        except (requests.RequestException, ValueError, KeyError, IndexError) as e:
            print(f"Diary failed: {e}")
            return ""
        text = strip_tags(re.sub(r"<think>.*?</think>", "", content, flags=re.S)).strip()
        if len(text) < 20:
            return ""
        os.makedirs(DIARY_DIR, exist_ok=True)
        at = time.localtime(ended)  # None = now
        path = os.path.join(DIARY_DIR, time.strftime("%Y-%m-%d", at) + ".md")
        head = "" if os.path.exists(path) else f"# {time.strftime('%Y-%m-%d', at)}\n"
        with open(path, "a", encoding="utf-8") as f:
            f.write(f"{head}\n## {time.strftime('%H:%M', at)}\n\n{text}\n")
        self.last_diary = text
        return text

    @staticmethod
    def _load_last_diary():
        """Her most recent entry, so she remembers how last time felt."""
        try:
            names = sorted(n for n in os.listdir(DIARY_DIR) if n.endswith(".md"))
        except OSError:
            return ""
        if not names:
            return ""
        with open(os.path.join(DIARY_DIR, names[-1]), encoding="utf-8") as f:
            parts = re.split(r"^## .*$", f.read(), flags=re.M)
        return parts[-1].strip() if len(parts) > 1 else ""

    def _maybe_update_memory(self):
        self.turns_since_memory += 1
        if self.memory_every > 0 and self.turns_since_memory >= self.memory_every:
            self.turns_since_memory = 0
            with self.lock:
                recent = self.history[-(max(self.memory_every, 8) * 2 + 4):]

            def work():
                self.update_memory()
                self._review(recent)

            threading.Thread(target=work, daemon=True).start()

    def _review(self, messages):
        turns = sum(1 for m in messages if m["role"] == "user")
        text = self._dialogue(messages, 3000)
        for hook in list(self.review_hooks):
            try:
                hook(text, turns)
            except Exception as e:  # noqa: BLE001 - one hook must not stop the others
                print(f"Review hook failed: {e}")

    def ask(self, system, user, max_tokens=300, temperature=0.3, timeout=(5, 120)):
        """One short request without the persona (for behaviours: 心事, 上网逛逛).
        Returns the answer text; raises on a network or model error."""
        body = self._body([{"role": "system", "content": system}, {"role": "user", "content": user}],
                          stream=False, max_tokens=max_tokens, temperature=temperature)
        content, _ = self._complete(body, timeout=timeout)
        return re.sub(r"<think>.*?</think>", "", content, flags=re.S).strip()

    def see(self, system, text, images, max_tokens=300):
        """One request with pictures and without the persona (操作电脑, hands.py)."""
        body = self._body([{"role": "system", "content": system},
                           {"role": "user", "content": text, "images": list(images or [])}],
                          stream=False, max_tokens=max_tokens, temperature=0.1)
        content, _ = self._complete(body, timeout=(5, 90))
        return re.sub(r"<think>.*?</think>", "", content, flags=re.S).strip()

    # ---------- prompt ----------
    def system_prompt(self):
        # What never changes comes first and what changes every minute comes last, so
        # Ollama can reuse the cached prompt up to the 【当前信息】 part.
        memory = f"\n\n【你记得的关于主人的事】\n{self.memory}" if self.memory else ""
        tools = f"\n\n{TOOL_RULES}" if self.tools else ""
        if self.last_diary:
            excerpt = self.last_diary[:DIARY_RECALL] + ("…" if len(self.last_diary) > DIARY_RECALL else "")
            memory += ("\n\n【你上一篇日记的开头（你自己写的）】\n" + excerpt +
                       "\n（不必刻意提起；聊到相关的事、或你主动找主人聊天时，可以自然地想起。）")
        info = f"【当前信息】\n现在是 {now_text()}。\n主人的名字是{self.config['user_name']}。"
        if self.last_talk:
            gap = time.time() - self.last_talk
            info += f"\n主人上一次跟你说话是{when_text(self.last_talk)}（{ago_text(gap)}前）。"
        info += "\n" + TIME_RULES
        extra = self.context_fn() if self.context_fn else ""
        if extra:
            info += "\n" + extra
        return f"{self.persona}\n\n{STYLE_RULES}{tools}\n\n{prompt_section()}{memory}\n\n{info}"

    def _messages(self, model_prompt, images=None):
        limit = int(self.config["history_max_messages"])
        with self.lock:
            recent = self.history[-limit:] if limit > 0 else []
        msgs = [{"role": "system", "content": self.system_prompt()}]
        prev = None
        for m in recent:  # mark long pauses, so she knows when each part was said
            t, content = m.get("t"), m["content"]
            if t and m["role"] == "user" and (prev is None or t - prev > TIME_GAP):
                content = f"（{when_text(t)}）{content}"
            prev = t or prev
            msgs.append({"role": m["role"], "content": content})
        last = {"role": "user", "content": model_prompt}
        if images:  # only in this request: history keeps the words
            last["images"] = list(images)
        msgs.append(last)
        return msgs

    def _payload(self, messages, tools=False):
        return self._body(messages, stream=True, tools=tools)

    def warm_up(self):
        """Load the model and run the system prompt once, so the first reply starts quickly.

        The very first computation on the GPU is slow (kernel setup, ~50 s on an RTX 3070
        laptop), and the ~2000-token persona prompt is the same for every request: doing
        both here means the prompt cache already holds it when the user first talks.
        """
        if self.cli.active():
            self.cli.warm_up(self._messages("（预热）"))
            return
        if self._cloud():
            return  # nothing to load; the provider caches the prompt by itself
        # Same tools as a real request, so the cached prompt prefix matches.
        body = self._body(self._messages("（预热）"), stream=False, tools=True, max_tokens=1)
        try:
            requests.post(self.config["chat_url"], json=body, timeout=(5, 600))
        except requests.RequestException as e:
            print(f"Warm-up failed: {e}")

    # ---------- chat ----------
    def _stream(self, payload, parser, is_current, on_event, retries):
        """One streamed request. Returns (content, tool_calls, ok)."""
        content, tool_calls = "", []
        name = self._backend_name()
        for attempt in range(retries):
            try:
                with requests.post(self.config["chat_url"], json=payload, headers=self._headers(), stream=True,
                                   timeout=(5, 120)) as resp:
                    if resp.status_code != 200:
                        on_event("error", f"{name}返回 {resp.status_code}: {_error_text(resp)}")
                        return content, [], False
                    pieces = _cloud_pieces(resp) if self._cloud() else _ollama_pieces(resp)
                    for piece, calls in pieces:
                        if not is_current():
                            break
                        tool_calls += calls
                        if piece:
                            content += piece
                            for ev in parser.feed(piece):
                                on_event(*ev)
                return content, tool_calls, True
            except (requests.ConnectionError, requests.Timeout) as e:
                if content or attempt == retries - 1:
                    on_event("error", f"连接{name}失败: {e}")
                    return content, [], False
                on_event("retry", attempt + 2, retries)
                threading.Event().wait(1.5 * (attempt + 1))
            except _ModelError as e:
                on_event("error", f"{name}: {e}")
                return content, [], False
            except Exception as e:  # noqa: BLE001 - surface anything to the UI
                on_event("error", f"请求异常: {e}")
                return content, [], False
        return content, [], False

    def _plan_tools(self, model_prompt):
        """Ask the model, without the persona, which tools (if any) to call first."""
        with self.lock:
            recent = self.history[-6:]
        context = [{"role": m["role"], "content": strip_tags(m["content"])} for m in recent]
        home = self.tools.home_city or "未知"
        system = f"{PLANNER_RULES}\n现在是 {now_text()}。主人常住的城市：{home}。"
        body = self._body([{"role": "system", "content": system}] + context
                          + [{"role": "user", "content": model_prompt}],
                          stream=False, tools=True, max_tokens=128, temperature=0.1)
        try:
            return self._complete(body, timeout=(5, 60))[1]
        except (requests.RequestException, ValueError, KeyError, IndexError) as e:
            print(f"Tool planning failed: {e}")
            return []

    def _run_tool_calls(self, tool_calls, messages, sources, on_event, asked="", is_current=None):
        """Run the calls, appending the assistant call and tool results to `messages`.
        Pictures a tool took (看屏幕, the camera) follow as one user message: both backends
        take images there."""
        tool_calls = _normal_tool_calls(tool_calls)
        pictures = []
        messages.append({"role": "assistant", "content": "", "tool_calls": tool_calls})
        for call in tool_calls:
            fn = call.get("function", {})
            name, args = fn.get("name", ""), fn.get("arguments") or {}
            if isinstance(args, str):
                try:
                    args = json.loads(args)
                except ValueError:
                    args = {}
            if not tool_allowed(name, asked):
                print(f"[tools] {name} refused: not asked for in this message")
                messages.append({"role": "tool", "tool_name": name, "tool_call_id": call["id"],
                                 "content": NOT_ASKED})
                continue
            result, images = self._use_tool(name, args, sources, on_event, is_current)
            pictures += images
            messages.append({"role": "tool", "tool_name": name, "tool_call_id": call["id"], "content": result})
        if pictures:
            messages.append({"role": "user", "content": "（这是你刚才看到的画面。）", "images": pictures})

    def _use_tool(self, name, args, sources, on_event, is_current):
        on_event("tool", name, self.tools.status_text(name, args))
        stop = (lambda: not is_current()) if is_current else None
        result, found, images = self.tools.run(name, args, stop=stop)
        sources += [src for src in found if src not in sources]
        return result, images

    def chat(self, model_prompt, history_entry, is_current, on_event, retries=3, images=None):
        """Stream one reply, running tools when needed. Runs in a worker thread.

        model_prompt: what the model sees as the user turn.
        history_entry: what is stored in history for that turn.
        is_current(): False once a newer request has replaced this one.
        on_event(kind, *args): parser events plus ("tool", name, status text),
            ("sources", [(title, url)]), ("done", full) and ("error", msg).
        images: pictures for her to see with this turn (vision.py); not kept in history.

        Your own words go into the history at once, not only with her reply: when you
        send again before she answers, this turn is cut off, and the next one must still
        see what you said here. What she had said by then goes right after it.
        """
        messages = self._messages(model_prompt, images)
        own = bool(history_entry) and not history_entry.startswith("（")
        entry = None
        if own:
            entry = {"role": "user", "content": history_entry, "t": time.time()}
            with self.lock:
                self.history.append(entry)
            self.save_history()
            self._save_last_talk(entry["t"])
        raw = ""
        sources = []
        rounds = 0
        # Whether tools are needed, and allowed, is judged by your own words only
        # (history_entry), not by the hints the pet adds: the phone hint says "在哪", and
        # that alone used to send every phone sentence through the tool planner first.
        # Turns the pet writes itself — touches, proactive talk, clipboard — start with "（".
        asked = history_entry or ""
        answered = False
        if self.cli.ready():
            def use_tool(name, args):
                if not tool_allowed(name, asked):
                    print(f"[tools] {name} refused: not asked for in this message")
                    return NOT_ASKED, []
                return self._use_tool(name, args, sources, on_event, is_current)

            raw, answered = self.cli.reply(messages, use_tool, lambda: ReplyParser(self.first_min),
                                           on_event, is_current)
        if not answered and self.tools and not asked.startswith("（") and (
                needs_tools(asked) or any(f(asked) for f in self.asks_tools)):
            planned = self._plan_tools(asked)
            if not planned and _MUST_LOOK_UP.search(asked):
                planned = [{"function": {"name": "web_search", "arguments": {"query": asked.strip()[:60]}}}]
            if planned and is_current():
                self._run_tool_calls(planned, messages, sources, on_event, asked, is_current)
                rounds = 1
        parser = ReplyParser(self.first_min)
        while not answered and is_current():
            # Once out of rounds no tools are offered, so she has to answer with what she found.
            payload = self._payload(messages, tools=rounds < MAX_TOOL_ROUNDS)
            content, tool_calls, ok = self._stream(payload, parser, is_current, on_event, retries)
            raw += content
            if not ok or not tool_calls or not is_current():
                break
            # Speak whatever she said before the tool call while it runs.
            for ev in parser.finish():
                on_event(*ev)
            parser = ReplyParser(self.first_min)
            if content:
                messages.append({"role": "assistant", "content": content})
            self._run_tool_calls(tool_calls, messages, sources, on_event, asked, is_current)
            rounds += 1

        for ev in parser.finish():
            on_event(*ev)
        if sources:
            on_event("sources", sources[:MAX_SOURCES])

        reply = re.sub(r"<think>.*?</think>", "", raw, flags=re.S).strip()
        if reply:
            now = time.time()
            with self.lock:
                if entry is not None:
                    # Right after your words, even if you have said more since (cut off).
                    at = next((i for i in range(len(self.history) - 1, -1, -1)
                               if self.history[i] is entry), None)
                    if at is not None:
                        self.history.insert(at + 1, {"role": "assistant", "content": reply, "t": now})
                elif is_current():  # her own turns (touches, remarks): only if not cut off
                    self.history.append({"role": "user", "content": history_entry, "t": now})
                    self.history.append({"role": "assistant", "content": reply, "t": now})
            self.save_history()
        on_event("done", reply)
        if reply and own:
            self._maybe_update_memory()
