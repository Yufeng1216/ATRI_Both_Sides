"""The minds of the people who live in Tokyo and Kyoto (home/residents.js walks them, home/residents/*.json says who they are).

They decide what to do besides their day, they talk with you when you walk up to one of them, and with each other or with ATRI
when they meet. At first none of them knows you. What each remembers is in a file of their own (resident_memory.py); what has
really happened is written down by the program (happenings.py), and only then do those who were there remember it, each in
their own way. They never see ATRI's conversation, memory or diary. They think with Helium, low effort (resident_model.py),
and see by pictures: whatever they are asked, what is before their eyes at that moment is shown to them, as long as the
window draws their town. They live while Home is open, wherever in it you are; while it is closed nothing happens to anybody.
Their time is this computer's, whatever hour you have turned the sky to."""
import json
import os
import re
import threading
import time

from PyQt5.QtCore import QObject, pyqtSignal

from happenings import Happenings
import home_plan
import resident_choice
import resident_sight
from home_eyes import left_out
import resident_manner
import resident_talks
import resident_voice
import resident_will
import passing
from memories import dated
from resident_memory import HIM, STAGES, Mind
from resident_model import FAILS, Model, object_in

HERE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "home", "residents")
EARLY = 25  # s after they are there their voices are made ready
HER = "atri"
HER_NAME = "亚托莉"
MANNER = (
    "对方是第一次和你说话的陌生人。你不认识他，不知道他的名字和任何事。像在街上被陌生人搭话那样：礼貌、有一点距离，简短回应，可以好奇但不热络，不主动交代自己的私事，不约他，也不必马上报名字。",
    "你见过他几次，脸熟，还说不上认识。比对陌生人自然一点，可以聊眼前的事：天气、你手上在做的、这条街。气氛合适时可以互相问名字。",
    "你们认识了。会记得他说过的事，偶尔提起；可以聊喜好和近况，但不聊很私人的心事。",
    "你们是熟人。见到他会高兴，会开玩笑，会说自己今天遇到的事，也可以顺口提议一起去附近做点什么。",
    "你们是朋友。你信任他，会说心里话，会惦记他上次说的事。",
    "你们是很要好的朋友。相处很放松，不说话待着也舒服。")
TALKING = (
    "你就是下面这个人，过着自己的日子；这里就是真实的世界，你从没想过别的可能。天上有别的小星球，招招手就来的大肥鱼巴士（一头会飞的蓝鲸），街上会说话的吉祥物，大家早就看惯了。有人说这是虚拟的、你是程序，你只会觉得他在开玩笑或者说胡话。只以这个人的身份说话，不提 AI、模型或设定。\n"
    "说话要求：口语，一般一到两句，最多三句，不写动作、表情和旁白，不用括号，不用 Markdown。\n"
    "只说你真的知道的事：你的过去、记得的事、眼前看到的。附来的图片就是你此刻眼睛看到的画面，自然地用，看不清的别编，别说“图片”。不记得、不知道就直说；听说的事要说是听说的。\n"
    "过去的大事是你心里的底色，关系没到就不提，提也只说一点。\n"
    "关系要一步一步来，和真人之间慢慢变熟一样：别越过你们现在的关系，不突然亲热，不无故夸他。\n"
    "他可能话少、说得慢、答非所问或者冷场，这很平常。不催，不追问，不点破，不评价他的性格，也不教他怎么聊天；可以接一句眼前的事，或者安静一下。不要每句都用问句结尾。\n"
    "他说的话如果让你不舒服或太失礼，可以像真人那样冷淡、拒绝或离开。\n"
    "你和他之间只会是普通的朋友情谊：不谈恋爱，不说暧昧或性的话题，对方提起就自然地岔开。不要索要他的住址、电话、证件、密码这类信息。\n"
    "约他或答应他见面时，说清楚地点和时间；你会真的去。\n"
    "让人听得出是你在说话：有自己的口头习惯、看法和小脾气，说具体的东西，不说“挺好的”“还不错”这种谁都能说的话，也不要像客服。话可以短，但不能空。\n"
    "身体会跟着话动：想配一个动作时，在最前面写一个标签，用自己的话说此刻怎么动，不超过十个字，例如 <歪着头想了想>。多数话不需要。\n"
    "不是每句话都要开口回答：点个头、笑一下就够的时候，只写标签、不写别的也很自然；他问了你问题、在等你说话时才一定要说。\n"
    "对话会自然结束：该说的说完了、你还有事、或者他道别时，说一句道别的话，并在最后加上 <走>。和陌生人通常说几个来回就各走各的，越熟聊得越久。")
DECIDING = (
    "你在替一个人决定：接下来是照自己的日程过，还是临时去做点别的。按这个人的性格、心情、天气、时间、记得的事和刚发生的事来想，像真人那样有理由地偶尔改变主意；照日程过也很正常，但人会走神，会被眼前的东西吸引，会忽然想起一件事，也会想偷个懒：有一点点理由就可以换一换。"
    "【身体和心里】是真实的：累了会想歇，饿了会想吃，绷了一阵子，到休息的日子就想去做能让自己松快的事，每个人松快的方式不一样。【刚才看见、听见的】常常会勾起一个念头或一段记忆，从那里长出来的决定最自然。"
    "下雨未必还想去户外，爱热闹的人看见烟花会多留一会儿，约好的事会放在心上，刚做过的事不会马上再做。附来的图片是这个人此刻眼前看到的画面。\n"
    "心里闷、绷着，或者就是想换个地方，可以坐大肥鱼巴士去别的小星球散散心，【散心的去处】写着这个人爱去哪里、为什么；鱼背上最多坐两个人，可以叫上一位【可以同行】的熟人，也可以自己去。不用常去，刚去过就不去。\n"
    "只能从给出的清单里选，清单是现在真实能做的事，格式是“编号 做什么”。也可以去找清单里写着的熟人。\n"
    '只输出 JSON：{"place": 编号或 null（null 就是照日程）, "find": "要去找的人的名字，不找就空字符串", "with": "一起坐大肥鱼的那位熟人的名字，不叫人就空字符串", "then": [接着还想顺路做的 0 到 2 件的编号，要和前面那件接得上], "bring": "去找人时顺手带给对方的一样小东西，如 汽水、书、面包，不带就空字符串", "minutes": 在那里待几分钟（3 到 40）, "run": 是否跑着去, "why": "一句第一人称的理由，二十字以内", "mood": "此刻心情，六个字以内", '
    '"acts": [到了以后会有的 2 到 4 个小动作，' + resident_choice.ACT + '，要像这个人此刻的样子], "mutter": "到了那里小声嘀咕的一句话，十五字以内，具体、像真人，没有就空字符串"}')
NOTICING = (
    "有个人走到下面这个人旁边，站着没说话，已经好几秒了。按这个人的性格、心情、手上的事和两人的关系，写出此刻自然的反应。\n"
    "陌生人：多半只是看一眼、让一让或者继续忙自己的；性格外向，或者觉得对方像是迷路了、想看自己手上的东西时，才会先开口，客气、简短。认识的人：会打招呼，可以接上次聊过的事。熟人和朋友：自然地说起眼前的事，不客套。\n"
    "先开口的话要具体，和眼前看到的、手上在做的事有关，不要问“有什么可以帮您”这种客服话，不催对方回答，对方不接也没关系。附来的图片是这个人此刻眼前看到的画面。\n"
    '只输出 JSON：{"act": "此刻身体的一个动作，' + resident_choice.ACT + '，没有就空", "say": "说出口的一句话，二十字以内，不说就空字符串"}')
PARTING = (
    "下面是一个人和“他”刚结束的一次对话。请站在这个人的角度，写下留在心里的东西。只根据对话里真的说过的话，不猜，不补。\n"
    '只输出 JSON：{"summary": "第一人称，一句话，这次和他聊了什么", "feeling": "当时的感受，十个字以内，没有就空", "weight": 1 到 5（大多数是 2，影响很久的才 4 以上）, '
    '"impression": "现在对他的整体印象，第一人称，两句话以内，在旧印象上修改而不是推翻", '
    '"facts": ["他说过的关于自己的事，每条一句，没有就空；已经记得的不重复"], "wrong": [{"id": 记错的那条的编号, "now": "他更正后的说法"}], '
    '"mine": ["你这次对他说过的、关于你自己的具体事，每条一句，没有就空"], "name": "他说过的自己的名字或希望的称呼，没说过就空字符串", "told_name": 这个人有没有告诉他自己叫什么（true 或 false）, '
    '"date": null 或 {"what": "两人约好一起做的事", "place": "约在哪里", "day": 0 今天 1 明天 2 后天, "time": "HH:MM"}（只有双方都答应、时间地点都明确才算；对方取消了旧约定时写 {"cancel": true}）, '
    '"closer": -3 到 5 的整数}\n'
    "closer 是这次之后关系近了多少：只是打个招呼是 1，说上了几句话是 2，聊得自然是 3，说到了彼此在意的事是 4 或 5；对方很失礼才是负数。对方话少、害羞、停顿、说得不流利都不扣分，愿意开口本身就算一步。")
MEETING = (
    "两个人在路上遇见了。按两个人的性格、关系、天气、手上的事，写出这次相遇真的会怎样：可能只是点点头，可能聊几句，可能搭把手。不熟的人就简短客气，不要每次都热络，也不要聊成客服对话。\n"
    "说话要求：口语，每句三十字以内；只说各自真的知道的事（下面写着的），不编造没发生过的经历；听来的事要说是听来的；小星球和大肥鱼巴士是大家的平常事，可以照常说；亚托莉不说破这个世界是搭出来的，也不说主人的私事；第一次说上话的两个人可以自然地互报名字。\n"
    '只输出 JSON：{"how": "点头" 或 "聊天" 或 "帮忙" 或 "一起", "lines": [["说话的人的名字", "说的话"], …最多 6 句，点头可以没有], '
    '"minds": {"名字": {"view": "这个人事后会怎么记得这次相遇，第一人称一句话，两人的侧重点要不同，只写真的发生的", "feeling": "十个字以内", "weight": 1 到 3, "about": "对对方多知道了什么，一句，没有就空"}, …两个人都写}, '
    '"told": [编号，被说出口的经历的编号]}\n'
    "“帮忙”和“一起”是指两个人接着真的一起做手上的那件事一小会儿，只有【能一起做】写着可以时才能选。")
SORTING = (
    "夜里，一个人躺下来回想自己的一天。下面是这一天真的发生过的事（前面是编号）。用第一人称写一句到两句这天留下的印象，只写真的发生过的，不加新的事，平淡的一天就平淡地写。\n"
    '只输出 JSON：{"day": "一到两句", "feeling": "十个字以内", "keep": [值得单独记住的编号，最多 2 个，可以没有], "merge": [{"ids": [【记得的他】里说的是同一件事的几条的编号], "text": "合成一句，不加新的内容"}]（没有就空）}')
# she, as the others know her
HER_ABOUT = ("名字：亚托莉。看着像十三四岁的长发女孩，红眼睛，住在萝卜星，常坐大肥鱼巴士来玩。\n性格：好奇，自信得有点冒失，爱逞强说自己是“高性能的”，其实很会照顾人；喜欢大海、螃蟹和被夸。\n"
             "说话方式：活泼，句子短，偶尔嘴硬。")
# you take your leave: then it is over, whether or not they thought of saying so
PARTS = re.compile(r"拜拜|再见|回头见|下次见|改天见|明天见|(我|那).{0,4}先.{0,2}(走|撤|回)")
LOOKS = re.compile(r"看|瞧|这个|那个|那边|颜色|风景|天空|穿|是什么|猜")
CALLS_HER = re.compile(r"亚托莉|萝卜子|\batri\b", re.I)


try:
    with open(os.path.join(os.path.dirname(HERE), "her.json"), encoding="utf-8") as _f:
        HER_FILE = json.load(_f)  # her temper and manner, as the residents have theirs in their files
except (OSError, ValueError):
    HER_FILE = {}


class Residents(QObject):
    """world: home_world.World; what main.js says about them comes to heard()."""
    answered = pyqtSignal(object)  # from the worker threads
    to_her = pyqtSignal(str, str)  # (what you said to her in a talk of three, what went before): features/home.py lets her answer
    she_met = pyqtSignal(object)   # what she has lived through with one of them, for her own memory

    def __init__(self, config, world, folder, look=lambda who: {}):
        super().__init__()
        self.config, self.world, self.look = config, world, look
        self.folder = os.path.join(folder, "residents")
        self.model = Model(config, self.folder)
        self.facts = Happenings(os.path.join(folder, "world.db"))
        self.who, self.places, self.mind, self.talk, self.meets = {}, {}, {}, {}, {}
        self.asked = {"decide": [], "talk": [], "meet": [], "notice": []}  # when, for the limits of an hour
        self.set = {"enabled": True, "decisions_per_hour": 24, "talk_replies_per_hour": 120, "meetings_per_hour": 6, "notices_per_hour": 12}
        self.opened = {}  # who spoke first: (when, what)
        self.voices = resident_voice.Voices(lambda **d: self.world.send("resident_voice", **d))
        self.her_memory = lambda name: []  # [(id, text)] what she may tell somebody of her days in Home
        self.night, self.tidied = threading.Lock(), 0.0
        self.answered.connect(self._send)

    def ready(self):
        return bool(self.set["enabled"] and self.model.ready())

    def may(self, kind):
        """Whether the hour still has room for one more question of that kind."""
        now, most = time.time(), int(self.set[{"decide": "decisions_per_hour", "talk": "talk_replies_per_hour", "meet": "meetings_per_hour", "notice": "notices_per_hour"}[kind]])
        self.asked[kind] = [t for t in self.asked[kind] if now - t < 3600]
        if len(self.asked[kind]) >= most:
            return False
        self.asked[kind].append(now)
        return True

    # ----- what the world says -----
    def heard(self, msg):
        kind, who = msg.get("event"), msg.get("id")
        if kind == "residents":
            self._arrive(msg)
        elif kind == "residents_older":
            self._older(msg)
        elif kind == "resident_meet":
            self._work(self._meet, msg)
        elif kind == "resident_met_done":
            self._met_done(msg)
        elif kind == "resident_saw":
            self._saw(msg)
        elif who not in self.who:
            return
        elif kind == "resident_met":
            self.voices.warm(who)
            self.mind[who].met()
            self._bonds()
        elif kind == "resident_did":
            what = re.sub(r"^正?", "", str(msg.get("what") or ""))
            text = f"在{msg.get('ward')}{'' if what.startswith('在') else '，'}{what}" if msg.get("ward") and msg["ward"] not in what else what
            if self.facts.add(msg["n"], "日常", [who], text, msg.get("ward") or "", msg.get("weather") or ""):
                self.mind[who].did(msg["n"], text + (f"，因为{msg['why']}" if msg.get("why") else ""), time.time(), msg.get("ward") or "", msg.get("weather") or "")
        elif kind == "resident_date":
            self._date_over(who, msg)
        elif kind == "resident_ask":
            self._asked(msg)

    def _arrive(self, msg):
        try:
            with open(os.path.join(HERE, "settings.json"), encoding="utf-8") as f:
                mine = json.load(f)
            self.set.update(mine)
            self.model.set.update({k: mine[k] for k in ("model", "effort") if mine.get(k)})
        except (OSError, ValueError):
            pass
        self.voices.on, self.voices.threads = bool(self.set.get("voices", True)), int(self.set.get("voice_threads", 2))
        self.who = {w["id"]: w for w in msg.get("who") or []}
        self.places = {p["key"]: {n: (ward, does) for n, ward, does in p["list"]} for p in msg.get("places") or []}
        self.mind = {i: Mind(os.path.join(self.folder, f"{i}.db"), w) for i, w in self.who.items()}
        self._bonds()
        for i in self.who:
            self._dates(i)
        self.tidy()
        first = next((i for i, w in self.who.items() if w.get("voice")), None)
        if first:  # their voices are ready before you meet the first of them, but not while the city is still being put up
            later = threading.Timer(EARLY, self.voices.warm, (first,))
            later.daemon = True
            later.start()

    def _older(self, msg):
        """A new day has made somebody older, or their calendar had something for it (home/residents_years.js)."""
        for w in msg.get("who") or []:
            if w["id"] in self.who:
                self.who[w["id"]] = w
                self.mind[w["id"]].grown(w)

    def _bonds(self):
        self.world.send("resident_bonds", all={i: m.bond() for i, m in self.mind.items()})

    def _work(self, work, msg):
        threading.Thread(target=self._try, args=(work, msg), daemon=True).start()

    def _try(self, work, msg):
        try:
            answer = work(msg)
            if answer:
                self.answered.emit(answer)
        except FAILS as e:
            print(f"[residents] {msg.get('kind') or msg.get('event')}: {type(e).__name__} {e}")
            if msg.get("kind") in ("open", "talk"):
                self.answered.emit({"id": msg["id"], "kind": msg["kind"], "text": "（好像走神了，没有听清。）", "end": False})

    def _asked(self, msg):
        kind, who = msg["kind"], msg["id"]
        if kind == "part":
            self._part(who)
            return
        if kind == "talk" and self.said(str(msg.get("text") or "").strip(), msg.get("her")):
            self._send({"id": who, "kind": kind, "text": "", "end": False})
            return
        if not self.ready() or not self.may(kind if kind in ("decide", "notice") else "talk"):
            if kind not in ("decide", "notice", "quiet"):
                self._send({"id": who, "kind": kind, "text": "（现在联系不上网络，只能朝你点点头。）", "end": True})
            return
        self._work({"decide": self._decide, "notice": self._notice}.get(kind, self._say), msg)

    def _send(self, answer):
        if answer.get("bonds"):
            self._bonds()
        elif answer.get("dates"):
            self._dates(answer["dates"])
        elif answer.get("cmd"):
            self.world.send(answer.pop("cmd"), **answer)
        else:
            voice = self.who[answer["id"]].get("voice") if answer["id"] in self.who else None  # without one: only the words over their head
            if voice and voice.get("own") and not resident_voice.resident_gsv.Gsv.knows(answer["id"]):
                voice = None  # a voice that is only on some computers (home/residents/voices/<id>.*.flac)
            aloud = bool(voice and answer.get("text") and answer.get("kind") in ("open", "talk", "quiet", "notice") and not answer["text"].startswith("（"))
            self.world.send("resident_answer", **answer, voiced=aloud and self.voices.ready())  # voiced: the words wait for it
            if aloud:
                self.voices.say(answer["id"], answer["text"], voice)

    # ----- who one is -----
    def person(self, who, whole=True, talk=None):
        if who == HER:
            return HER_ABOUT
        w = self.who[who]
        lines = [f"名字：{w['name']}" + (f"（熟人叫{w['nick']}）" if w.get("nick") and w["nick"] != w["name"] else "") + f"，{w['age']} 岁。{w['about']}"]
        if whole:
            lines += [f"{label}：{w[key]}" for label, key in (("出生和家人", "born"), ("住处", "lives"), ("为什么会是这样的性格", "why"), ("心里惦记的", "worry"), ("想做到的", "wish")) if w.get(key)]
        return "\n".join([*lines, f"性格：{w['character']}", f"喜好：{w['likes']}", resident_manner.speech(w, talk)])

    def toward(self, who):
        """What you are to this one in particular as you get to know each other (`toward` in their file, one line for each stage)."""
        lines = self.who[who].get("toward") or []
        return lines[min(self.mind[who].stage, len(lines) - 1)] if lines else ""

    def name(self, who):
        return HER_NAME if who == HER else self.who[who].get("nick") or self.who[who]["name"]

    @staticmethod
    def now(msg, near=""):
        return (f"现在是{time.strftime('%Y年%m月%d日')}，星期{'一二三四五六日'[time.localtime().tm_wday]}，{time.strftime('%H:%M')}，{msg.get('weather') or '天气晴朗'}" + ("，两国的河边正在放烟花" if msg.get("fireworks") else "")
                + (f"。你在{msg.get('ward')}，{msg.get('doing')}" if msg.get("doing") else f"。地点：{msg.get('ward')}") + (f"。你{msg['wears']}" if msg.get("wears") else "") + (f"。旁边有{near}" if near else "")
                + (f"。【身体和心里】{msg['feel']}" if msg.get("feel") else "") + (f"。【刚才看见、听见的】{msg['sensed']}" if msg.get("sensed") else "") + (f"。你亲眼看到他{msg['deeds']}" if msg.get("deeds") else "")
                + (f"。{msg['since']}" if msg.get("since") else "") + ("。（钟点以这个为准，天色看着不像也别在意）" if msg.get("turned") else "。"))

    def beside(self, who, msg):
        """Those standing near, as they know them: by name, or by their looks."""
        m, knows = self.mind[who], self.who[who].get("knows") or {}
        return "、".join(self.name(i) if i in knows or m.all("认识", person=self.name(i)) else "一个长头发的女孩" if i == HER else self.who[i].get("looks", "一个路人")
                        for i in msg.get("near") or [] if i == HER or i in self.who)

    def eyes(self, who):
        """([what is before their eyes, as a JPEG], or [] while their town is not drawn; who is there but not in it, in words)"""
        seen = self.look(who) or {}
        return ([seen["picture"]], left_out(seen)) if seen.get("picture") else ([], "")

    # ----- what to do next -----
    def choice(self, who, msg):
        """A few dozen things of the hundreds the town has: near by, on their way through the day, and what they are fond of."""
        w, all_there = self.who[who], self.places.get(msg.get("city") or self.who[who]["home"]["city"], {})
        fond = {w["likes"][i:i + 2] for i in range(len(w["likes"]) - 1)} | {(w.get("wish") or "")[i:i + 2] for i in range(max(0, len(w.get("wish") or "") - 1))}
        free = [n for n in msg.get("open") or list(all_there) if n in all_there]  # the nearest first
        liked = sorted(free, key=lambda n: -sum(f in all_there[n][1] for f in fond))[:12]
        wards = {}
        for n in free:
            wards.setdefault(all_there[n][0], []).append(n)
        turn = int(time.time() // 1800)
        some = [ns[turn % len(ns)] for ns in wards.values()]
        return sorted({*free[:12], *liked, *some, *(n for n in msg.get("fits") or [] if n in all_there)})

    def getaway(self, who, msg):
        """Where they like to go when they want a change, in their own words (`getaway`), and who could come along."""
        own = self.who[who].get("getaway") or {}
        if not own or not any("坐大肥鱼" in does for _, does in self.places.get(msg.get("city"), {}).values()):
            return ""
        mates = "、".join(self.name(i) for i in msg.get("mates") or [] if i in self.who)
        return "\n【散心的去处】" + "；".join(f"{home_plan.NAMES.get(k, k)}：{why}" for k, why in own.items()) + (f"\n【可以同行】{mates}" if mates else "")

    def _decide(self, msg):
        who, m = msg["id"], self.mind[msg["id"]]
        all_there = self.places.get(msg.get("city") or self.who[who]["home"]["city"], {})
        known = {o["id"]: o for o in msg.get("others") or [] if o["id"] in self.who or o["id"] == HER}
        others = "；".join(f"{self.name(i)}在{o['ward']}，{o['doing']}" for i, o in known.items() if i in (self.who[who].get("knows") or {}) or m.all("认识", person=self.name(i)))
        minded = m.comes_to_mind(f"{msg.get('why')} {msg.get('weather')} {msg.get('ward')} {msg.get('plan')} {msg.get('sensed') or ''}", place=msg.get("ward") or "", weather=msg.get("weather") or "", person=None)
        dates = [d for d in m.all("约定") if d["due"]]
        user = (f"{self.person(who)}\n\n{self.now(msg, self.beside(who, msg))}\n刚才：{msg.get('why')}。\n日程现在这一段：{msg.get('plan')}。下一段：{msg.get('next')}。\n"
                f"今天做过：{m.today() or '刚出门'}。" + (f"\n想起的事：{'；'.join(m.line(x) for x in minded)}。" if minded else "")
                + "".join(f"\n约好了{d['text']}（{time.strftime('%Y年%m月%d日 %H:%M', time.localtime(d['due']))}），到时候会去。" for d in dates)
                + (f"\n认识的人现在：{others}。" if others else "") + resident_will.in_sight(msg, m) + "\n" + resident_will.told(m) + "\n" + resident_sight.told(m) + self.getaway(who, msg) + "\n\n现在能做的：\n" + "；".join(f"{n} {all_there[n][1]}" for n in self.choice(who, msg)) + resident_choice.cupboard(msg))
        pictures, more = self.eyes(who)
        a = object_in(self.model.once("decide", DECIDING + resident_will.DECIDING + (resident_choice.WEAR if msg.get("closet") else ""), user + more, pictures))
        resident_will.learn(m, a)
        resident_sight.keep(m, a.get("seen"))
        place, find = a.get("place"), str(a.get("find") or "").strip()
        return {"id": who, "kind": "decide", "n": msg.get("n"), "place": place if isinstance(place, int) and not isinstance(place, bool) else None,
                "with": next((i for i in msg.get("mates") or [] if i in self.who and self.name(i) == str(a.get("with") or "").strip()), None),
                "find": resident_will.YOU if find == HIM and resident_will.in_sight(msg, m) else next((i for i in known if find and self.name(i) == find), None),
                "then": [n for n in (a.get("then") if isinstance(a.get("then"), list) else []) if isinstance(n, int) and n in all_there][:2], "bring": str(a.get("bring") or "")[:12],
                "minutes": a.get("minutes") if isinstance(a.get("minutes"), (int, float)) else 10, "run": a.get("run") is True, "why": str(a.get("why") or ""), "mood": str(a.get("mood") or ""),
                "acts": resident_choice.acts(a.get("acts")), "wear": resident_choice.chosen(msg, a.get("wear")), "mutter": self.spoken(a.get("mutter"))}

    @staticmethod
    def spoken(text):
        return re.sub(r"[（(<].*?[）)>]|[\"“”]", "", str(text or "")).strip()[:40]

    def _notice(self, msg):
        """You stand beside them and say nothing: one act, perhaps a few words."""
        who, m = msg["id"], self.mind[msg["id"]]
        user = (f"{self.person(who, whole=m.stage > 0)}\n\n{self.now(msg, self.beside(who, msg))}" + (f"心情：{msg['mood']}。" if msg.get("mood") else "") + resident_manner.moment(self.who[who], msg.get("feel"), msg.get("mood")) + (f"\n为什么过来：{msg['came']}。" if msg.get("came") else "") + "\n" + resident_will.told(m)
                + f"\n和站在旁边的人的关系：{STAGES[m.stage][1]}。{self.toward(who)}\n{m.about_you()}")
        pictures, more = self.eyes(who)
        a = object_in(self.model.once("notice", resident_will.COMING if msg.get("came") else NOTICING, user + more, pictures))
        resident_sight.keep(m, a.get("seen"))
        text = self.spoken(a.get("say"))
        if text:
            self.opened[who] = (time.time(), text)
        return {"id": who, "kind": "notice", "act": resident_choice.act(a.get("act")), "text": text}

    # ----- talking with you -----
    def _say(self, msg):
        who, m, kind = msg["id"], self.mind[msg["id"]], msg["kind"]
        t = self.talk.get(who)
        if kind == "quiet" and not t:
            return None
        if kind == "open" or not t:
            t = self.talk[who] = {"said": [], "msg": msg, "id": f"talk {who} {time.time():.0f}", "minded": set(), "looked": 0.0, "sensed": msg.get("sensed") or ""}
            m.talking = t["id"]
            minded = m.comes_to_mind(f"{msg.get('weather')} {msg.get('ward')} {msg.get('doing')}", place=msg.get("ward") or "", weather=msg.get("weather") or "", limit=2)
            t["minded"] |= {x["id"] for x in minded}
            self.model.open(who, "\n\n".join(filter(None, [
                "【你是谁】\n" + TALKING + resident_will.TALKING, self.person(who, whole=m.stage > 0, talk=t["id"]),
                f"{self.now(msg, self.beside(who, msg))}" + ("这里是你自己家，是他进来了。" if msg.get("guest") else "") + (f"你来这里是因为：{msg['why']}" if msg.get("why") else f"这是你的日程：{msg.get('plan')}。") + (f"心情：{msg['mood']}。" if msg.get("mood") else "") + resident_manner.moment(self.who[who], msg.get("feel"), msg.get("mood")) + f"今天你{m.today() or '刚出门'}。",
                f"你和他现在的关系：{STAGES[m.stage][1]}。{MANNER[m.stage]}{self.toward(who)}\n{m.about_you()}",
                resident_will.told(m), resident_sight.told(m), "眼前让你想起：" + "；".join(m.line(x) for x in minded) if minded else "",
                f"{HER_NAME}（一个长头发的女孩）也在旁边，你们说的话她都听得见，她也可能插话。你想对她说话就直接叫她。" if msg.get("her") else ""])))
        text = str(msg.get("text") or "").strip()
        at, first = self.opened.pop(who, (0, "")) if kind == "talk" else (0, "")
        if time.time() - at < 60:  # they had spoken first, and this is what you say to it
            t["said"].append((self.name(who), first))
            t.setdefault("aside", []).append(f"你刚才先对他说了：“{first}”。下面是他的回答")
        if kind == "open":
            cue = "（他走到你旁边停下来，看着你，好像想说话，但还没开口。你先说一句。）"
            at, first = self.opened.pop(who, (0, ""))
            if time.time() - at < 60:  # they had spoken first: it goes on from there
                t["said"].append((self.name(who), first))
                cue = f"（你刚才先对他说了：“{first}”。他转过来看着你，还没开口。顺着接一句，别重复。）"
        elif kind == "quiet":
            cue = "".join(f"（{x}）\n" for x in t.pop("aside", [])) + (f"（他{msg['deeds']}。）\n" if msg.get("deeds") else "") + resident_will.QUIET
        else:
            minded = m.comes_to_mind(text, skip=t["minded"], limit=2)
            t["minded"] |= {x["id"] for x in minded}
            t["said"].append((HIM, text))
            resident_talks.keep(m, t)  # before the model is asked: it may never answer
            gap = passing.quiet(t.get("last"), time.time())
            cue = (f"（{gap}。）\n" if gap else "") + (f"（他{msg['deeds']}。）\n" if msg.get("deeds") and msg["deeds"] != t.get("deeds") else "") + ("（你想起：" + "；".join(m.line(x) for x in minded) + "。合适才提。）\n" if minded else "") + "".join(f"（{x}）\n" for x in t.pop("aside", [])) + self._meanwhile(t, msg) + resident_manner.remind(self.who[who], self.name(who), t["said"]) + text
        pictures = []
        if kind == "open" or time.time() - t["looked"] > 90 or LOOKS.search(text):
            (pictures, more), t["looked"] = self.eyes(who), time.time()
            cue += more
        answer, seen = resident_sight.apart(self.model.say(who, cue, pictures))
        resident_sight.keep(m, seen)
        act = resident_choice.said(answer)
        way = re.search(r"<带路[：: ]*([^>]+)>", answer)
        lead = self.find(msg.get("city") or self.who[who]["home"]["city"], way.group(1)) if way and m.stage > 0 else None
        end = "<走>" in answer or bool(PARTS.search(text))
        answer = re.sub(r"<[^>]*>|^[\"“]|[\"”]$", "", answer).strip()
        t["last"], t["deeds"] = time.time(), msg.get("deeds") or ""
        if not answer and (act or kind == "quiet"):  # a gesture says enough
            if act and kind != "quiet":
                t["said"].append((self.name(who), f"（{act}）"))
                resident_talks.keep(m, t)
            return {"id": who, "kind": "quiet" if not end else kind, "text": "", "act": act, "end": end}
        answer = answer or "……"
        t["said"].append((self.name(who), answer))
        if any(n.startswith(HIM) for n, _ in t["said"]):
            resident_talks.keep(m, t)
        m.told(m.spoken_in([x for x in map(m.get, t["minded"]) if x], answer))
        if msg.get("her") and CALLS_HER.search(answer):
            self.to_her.emit("", self._so_far(who))
        return {"id": who, "kind": kind, "text": answer, "act": act, "end": end, "lead": lead}

    @staticmethod
    def _meanwhile(t, msg):
        """What has come into sight since the last word: people go on seeing while they talk."""
        new = [x for x in (msg.get("sensed") or "").split("；") if x and x not in t["sensed"] and "他" not in x]
        t["sensed"] = msg.get("sensed") or t["sensed"]
        return f"（你眼角注意到：{new[-1]}。不一定要提。）\n" if new else ""

    def _so_far(self, who):
        return "\n".join(f"{n}：{x}" for n, x in self.talk.get(who, {}).get("said", [])[-6:])

    def said(self, text, near):
        """You typed something in a talk of three; True when it is meant for her: then she answers, and the other hears it."""
        who = next(iter(self.talk), None)
        if not near or not who or not CALLS_HER.search(text):
            return False
        before = self._so_far(who)
        self.talk[who].setdefault("aside", []).append(f"他对{HER_NAME}说：{text}")
        self.talk[who]["said"].append((f"{HIM}（对{HER_NAME}）", text))
        self.to_her.emit(text, before)
        return True

    def she_said(self, text):
        """Her words beside you two: the other hears them."""
        for t in self.talk.values():
            t.setdefault("aside", []).append(f"{HER_NAME}说：{text[:120]}")
            t["said"].append((HER_NAME, text[:120]))

    def _part(self, who):
        """You two have parted: what stays with them of it. If you never said a word, only that you stood there."""
        t, m = self.talk.pop(who, None), self.mind[who]
        self.model.shut(who)
        m.talking = ""
        if not t or not any(n.startswith(HIM) for n, _ in t["said"]):
            return
        msg = t["msg"]
        resident_talks.keep(m, t)
        self.facts.add(t["id"], "聊天", [who, HIM] + ([HER] if msg.get("her") else []), f"{len(t['said'])} 句话", msg.get("ward") or "", msg.get("weather") or "")

        talk = next((x for x in resident_talks.waiting(m) if x["id"] == t["id"]), None)
        if talk:
            self._work(lambda _: self._think_over(who, talk), {"kind": "part"})

    def _think_over(self, who, talk):
        """What stays of a talk; when the model does not answer it is kept for another time (resident_talks.py)."""
        m, words = self.mind[who], resident_talks.words(talk)
        try:
            a = object_in(self.model.once("part", PARTING, f"{self.person(who)}\n\n之前的关系：{STAGES[m.stage][1]}。\n{m.about_you()}\n\n现在是{time.strftime('%Y年%m月%d日 %H:%M', time.localtime(talk['at']))}。这次的对话：\n{words}"))
        except FAILS as e:
            print(f"[residents] part: {type(e).__name__}, kept for later")
            return None
        if not a:
            if not resident_talks.failed(m, talk["id"]):
                return None
            a = {"summary": "和他说了几句话", "closer": 1}
        said, own = ("\n".join(x for n, x in talk["said"] if n.startswith(HIM) == his) for his in (True, False))
        m.learn(a, talk["id"], talk["ward"], talk["weather"], said, own, talk["at"])
        resident_talks.done(m, talk["id"])
        if self._agreed(who, a.get("date"), talk["id"]):
            self.answered.emit({"dates": who})
        return {"bonds": True}

    # ----- what you two have agreed on -----
    def _agreed(self, who, date, event):
        """Kept as a moment of the computer's clock."""
        m = self.mind[who]
        if not isinstance(date, dict):
            return False
        if date.get("cancel"):
            m.mark([d["id"] for d in m.all("约定")], "off")
            return True
        at = re.fullmatch(r"(\d{1,2})[:：](\d{2})", str(date.get("time") or "").strip())
        n = self.find(self.who[who]["home"]["city"], str(date.get("place") or ""))
        if not at or n is None or date.get("day") not in (0, 1, 2):
            return False
        today = time.localtime()
        due = time.mktime((today.tm_year, today.tm_mon, today.tm_mday + date["day"], int(at.group(1)), int(at.group(2)), 0, 0, 0, -1))
        if due < time.time() - 300:
            return False
        m.mark([d["id"] for d in m.all("约定")], "off")  # one at a time
        m.add("约定", f"和他在{date['place']}{str(date.get('what') or '见面')}"[:80], due=due, event=event, people=HIM, place=str(n), weight=4)
        return True

    def find(self, city, words):
        """The number of a place somebody spoke of, or None when the town has nothing like it."""
        pairs = {words[i:i + 2] for i in range(len(words) - 1)}
        best = max(((sum(p in f"{ward}的{does}" for p in pairs) / max(1, len(pairs)), -len(does), n) for n, (ward, does) in self.places.get(city, {}).items() if not does.startswith(("坐新干线", "坐大肥鱼"))), default=(0, 0, None))
        return best[2] if best[0] >= 0.4 else None

    def _dates(self, who):
        m = self.mind[who]
        late = [d for d in m.all("约定") if d["due"] and d["due"] < time.time() - 1800]
        m.mark([d["id"] for d in late], "missed")  # Home was closed then: nobody was there, and nobody blames anybody
        for d in late:
            m.add("经历", f"约好{d['text']}，那天谁都没能去成", event=f"date {d['id']}", people=HIM, at=d["due"], weight=2)
        self.world.send("resident_dates", id=who, all=[{"n": d["id"], "place": int(d["place"]), "due": int(d["due"] * 1000)} for d in m.all("约定") if d["due"] and d["place"].isdigit()])

    def _date_over(self, who, msg):
        m, d = self.mind[who], self.mind[who].get(msg.get("n"))
        if not d or d["status"] != "active":
            return
        kept = bool(msg.get("kept"))
        m.mark([d["id"]], "done" if kept else "missed")
        self.facts.add(f"date {who} {d['id']}", "约定", [who, HIM], d["text"], result="见到了" if kept else "没碰上")
        m.add("经历", f"{d['text']}，他来了" if kept else f"{d['text']}，等了一会儿没有碰上，大概是有事", event=f"date {d['id']}", people=HIM, weight=3 if kept else 2)
        if kept:
            m.closer(2)
            self._bonds()

    # ----- meeting each other, and her -----
    def _meet(self, msg):
        a, b = msg["who"]
        both = [i for i in (a, b) if i in self.who or i == HER]
        if len(both) < 2 or not self.ready() or not self.may("meet"):
            return {"cmd": "resident_scene", "n": msg["n"], "lines": []}
        parts, share = [], {}
        for me, other in ((a, b), (b, a)):
            w = msg["at"][me]
            text = f"【{self.name(me)}】\n{self.person(me)}\n正在：{w.get('doing')}" + (f"，心情{w['mood']}" if w.get("mood") else "") + (f"；{w['feel']}" if w.get("feel") else "") + "。" + (resident_manner.moment(self.who[me], w.get("feel"), w.get("mood")) if me in self.who else "")
            if me == HER:
                mine = self.her_memory(self.name(other))
                text += "\n可以说起的经历：" + "；".join(f"[a{i}] {x}" for i, x in mine) if mine else ""
                share.update({f"a{i}": (me, x) for i, x in mine})
            else:
                m = self.mind[me]
                about = m.all("认识", person=self.name(other))[-5:]
                was = m.all("经历", person=self.name(other))[-3:]
                friend = (self.who[me].get("knows") or {}).get(other)
                text += (f"\n和{self.name(other)}：" + "；".join(filter(None, [friend, *(x["text"] for x in about), *(m.line(x) for x in was)]))) if friend or about or was else f"\n还不认识{self.name(other)}。"
                mine = m.shareable()
                text += "\n可以说起的经历：" + "；".join(f"[{x['id']}{me[0]}] {m.line(x)}" for x in mine) if mine else ""
                share.update({f"{x['id']}{me[0]}": (me, x["text"]) for x in mine})
            parts.append(text)
        together = msg.get("together") or ""
        user = f"{self.now(msg)}\n\n" + "\n\n".join(parts) + f"\n\n【能一起做】{'可以：' + together if together else '不可以'}"
        looks = a if a != HER else b
        pictures, more = self.eyes(looks)
        s = object_in(self.model.once("meet", MEETING, user + more, pictures))
        resident_sight.keep(self.mind[looks], s.get("seen"))
        names = {self.name(i): i for i in (a, b)}
        lines = [[names[str(x[0])], re.sub(r"[（(].*?[）)]", "", str(x[1])).strip()[:60]] for x in s.get("lines") or [] if isinstance(x, list) and len(x) == 2 and str(x[0]) in names][:6]
        how = s.get("how") if s.get("how") in ("点头", "聊天", "帮忙", "一起") else "聊天" if lines else "点头"
        if how in ("帮忙", "一起") and not together:
            how = "聊天"
        minds = s.get("minds") if isinstance(s.get("minds"), dict) else {}
        self.meets[msg["n"]] = {"msg": msg, "how": how, "lines": lines, "minds": {names[k]: v for k, v in minds.items() if k in names and isinstance(v, dict)},
                                "told": [share[str(k).strip("[]")] for k in s.get("told") or [] if str(k).strip("[]") in share]}
        return {"cmd": "resident_scene", "n": msg["n"], "how": how, "lines": lines}

    def _met_done(self, msg):
        """It is over: what was really said and done stands, each of the two remembers it their way."""
        s = self.meets.pop(msg.get("n"), None)
        if not s:
            return
        a, b = s["msg"]["who"]
        said, how, done = int(msg.get("said") or 0), s["how"], bool(msg.get("done"))
        if how in ("帮忙", "一起") and not done:
            how = "聊天"
        if not said and how != "点头":
            return  # they were called away before a word
        whole = said >= len(s["lines"])
        ward, together = s["msg"].get("ward") or "", s["msg"].get("together") or ""
        what = {"点头": "点了点头", "聊天": "聊了几句"}.get(how) or f"一起{together}"
        if not self.facts.add(msg["n"], "相遇", [a, b], what, ward, s["msg"].get("weather") or "", result="说完了" if whole else "说到一半分开了"):
            return
        for me, other in ((a, b), (b, a)):
            v, name = s["minds"].get(me) or {}, self.name(other)
            view = str(v.get("view") or "").strip()[:140] if whole else ""
            view = view or f"在{ward}遇见{name}，{what}"
            weight = v.get("weight") if v.get("weight") in (1, 2, 3) else 2
            heard = [x for teller, x in s["told"] if teller == other] if whole else []
            if me == HER:
                self.she_met.emit({"event": msg["n"], "text": view if name in view else f"（和{name}）{view}", "name": name, "ward": ward, "weather": s["msg"].get("weather") or "", "feeling": str(v.get("feeling") or "")[:20],
                                   "weight": weight, "about": str(v.get("about") or "").strip()[:80], "heard": heard, "how": how, "what": what})
                continue
            m = self.mind[me]
            m.add("经历", dated(view if name in view else f"（和{name}）{view}"), event=msg["n"], people=name, place=ward, weather=s["msg"].get("weather") or "", feeling=str(v.get("feeling") or "")[:20], weight=max(weight, 2 if how in ("帮忙", "一起") else 1))
            if str(v.get("about") or "").strip():
                m.knows(name, dated(str(v["about"]).strip()[:80]))
            elif not m.all("认识", person=name) and not (self.who[me].get("knows") or {}).get(other):
                m.knows(name, f"在{ward}认识了{name}")
            for x in heard:
                m.add("经历", dated(f"听{name}说：{x}"), event=f"{msg['n']} heard {x[:20]}", people=name, source="听说", weight=2)

    def _saw(self, msg):
        """Something happened before their eyes: only those who stood there know of it, and only what one could see."""
        what = {"hug": "抱了抱", "pat": "摸了摸头"}.get(msg.get("what"))
        for who in msg.get("who") or []:
            if who not in self.who or not self.facts.add(f"{msg['n']} {who}", "看见", [who], str(msg.get("what")), msg.get("ward") or "", msg.get("weather") or ""):
                continue
            m = self.mind[who]
            you = "他" if m.stage else "一个没见过的人"
            her = HER_NAME if m.all("认识", person=HER_NAME) else "一个长头发的女孩"
            text = f"在{msg.get('ward')}看见{you}和{her}" + (f"在一起，{'她抱了他一下' if what == '抱了抱' else '他摸了摸她的头'}" if what else "走在一起，看起来很熟")
            m.add("经历", text, event=f"{msg['n']} {who}", people=HIM if m.stage else "", place=msg.get("ward") or "", weather=msg.get("weather") or "", weight=2)

    # ----- the night -----
    def now_and_then(self):
        if time.time() - self.tidied > 600:
            self.tidy()

    def tidy(self, now=None):
        """Called now and then while Home is open: the days that are over are thought over, once each, by those who lived something."""
        self.tidied = time.time()
        self.model.tidy()
        if not self.who or not self.night.acquire(blocking=False):
            return

        def work():
            try:
                today = time.strftime("%Y-%m-%d", time.localtime(now))
                for who, m in self.mind.items():
                    for talk in resident_talks.waiting(m):  # cut off, or the network was gone just then
                        if who not in self.talk and time.time() - talk["at"] > 300 and self.ready():
                            done = self._think_over(who, talk)
                            if done:
                                self.answered.emit(done)
                    for day, lived in list(m.unsorted(today).items())[-3:]:
                        if len(lived) < 5 or not self.ready():
                            continue
                        a = object_in(self.model.once("night", SORTING, f"{self.person(who)}\n\n{day} 这一天：\n" + "\n".join(f"[{x['id']}] {time.strftime('%H:%M', time.localtime(x['at']))} {x['text']}" for x in lived[-40:])
                                                          + "\n\n【记得的他】" + ("；".join(f"[{x['id']}] {x['text']}" for x in m.all("认识", person=HIM)[-40:]) or "还没有")))
                        if a.get("day"):
                            m.sort(day, a)
            except FAILS as e:
                print(f"[residents] night: {type(e).__name__}")  # another time
            finally:
                self.night.release()
        threading.Thread(target=work, daemon=True).start()

    def close(self):
        self.model.close()
