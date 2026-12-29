"""Things that make her feel like she lives with you: affection and mood, anniversaries,
and (opt-in) knowing what you are doing on the computer. No Qt here; gui.py drives it."""
import ctypes
import datetime
import os
import re
import time
from ctypes import wintypes

# ---------------------------------------------------------------- affection & mood
# (lowest affection, name, how she behaves) — the model is told the name and behaviour.
LEVELS = [
    (0, "赌气", "被冷落太久，有点赌气：话变少、带点刺，可心里还是盼着主人来哄她"),
    (25, "不安", "有点委屈和不安，会小心试探主人是不是不要她了"),
    (45, "亲近", "平常的样子：活泼、有主见，爱斗嘴也爱撒娇"),
    (70, "很喜欢", "很黏主人、常常撒娇，但该管主人的时候照样管、照样顶嘴"),
    (90, "最喜欢", "满心都是主人，想被一直记着；甜归甜，嘴上还是不肯认输"),
]
MOOD_MINUTES = 25  # a mood fades back to normal after this long
DAILY_GAIN_CAP = 15.0  # chatting alone cannot max her out in one day
DAILY_LOSS_CAP = 12.0  # ...and teasing her cannot sink it in one day either
PER_MESSAGE = 1.0     # just talking to her makes her a little happier

# What the user says -> (affection change, mood, reason). First match wins.
TEXT_RULES = [
    (re.compile(r"不要你了|卸载你|删掉你|删了你|讨厌你|烦死你|给我滚|你滚|滚开|闭嘴|没用的?机器人|"
                r"你(是|这个)?(废物|垃圾)"),
     -3.0, "委屈", "主人说了很伤人的话"),
    (re.compile(r"女生|女孩|妹子|女人|女朋友|女同事|学妹|学姐|小姐姐"),
     0.0, "吃醋", "主人提到了别的女孩子"),
    (re.compile(r"喜欢你|爱你|亲亲|抱抱|最喜欢|嫁给我|宝贝|心里.*(有你|位置)"), 3.0, "害羞", "主人说了让人心跳加速的话"),
    (re.compile(r"可爱|好乖|真乖|真棒|厉害|聪明|谢谢|辛苦了|多亏|帮大忙|晚安|早安|我回来了"), 2.0, "开心", "主人对她很好"),
    (re.compile(r"笨蛋|笨死|好蠢|小傻瓜"), -0.5, "气鼓鼓", "被主人说笨"),
]

# Touches: region -> (affection change, mood, reason)
TOUCH_RULES = {
    "head": (2.0, "开心", "被主人摸头了"),
    "face": (0.5, "气鼓鼓", "脸被主人戳了"),
    "hand": (1.5, "害羞", "被主人牵了手"),
    "feet": (0.5, "开心", "脚心被挠了"),
    "body": (0.3, None, None),
    "legs": (-0.5, "气鼓鼓", "腿被主人摸了"),
    "private": (-1.0, "生气", "被主人碰了不许碰的地方"),
}


class Mood:
    """Affection (0-100, kept across days) and a short-lived mood. Lives in state.json."""

    def __init__(self, state):
        self.state = state
        s = state.setdefault("mood", {})
        s.setdefault("affection", 50.0)
        s.setdefault("name", "平常")
        s.setdefault("reason", "")
        s.setdefault("until", 0)
        s.setdefault("last_talk", time.time())
        s.setdefault("gain_day", "")
        s.setdefault("gain_today", 0.0)
        s.setdefault("neglect_day", "")
        s.setdefault("loss_day", "")
        s.setdefault("loss_today", 0.0)
        if s.get("version", 1) < 2:
            # Version 1 capped gains but not losses, so affection could only sink.
            s.update(affection=max(float(s["affection"]), 50.0), gain_today=0.0, version=2)
        self.last_delta = 0.0
        self.s = s

    # ----- reading -----
    @property
    def affection(self):
        return float(self.s["affection"])

    def level(self):
        name, desc = LEVELS[0][1], LEVELS[0][2]
        for floor, n, d in LEVELS:
            if self.affection >= floor:
                name, desc = n, d
        return name, desc

    def current(self):
        if self.s["name"] != "平常" and time.time() > self.s["until"]:
            self.s.update(name="平常", reason="")
        return self.s["name"], self.s["reason"]

    def prompt_text(self):
        level, desc = self.level()
        mood, reason = self.current()
        text = f"对主人的好感：{level}（{desc}）。"
        if mood != "平常":
            text += f"\n此刻的心情：{mood}（{reason}），说话要带着这个情绪。"
        return text

    def status_line(self):
        level, _ = self.level()
        mood, reason = self.current()
        hearts = "♥" * (int(self.affection) // 20) + "♡" * (5 - int(self.affection) // 20)
        line = f"好感度 {self.affection:.0f}/100 {hearts}（{level}）"
        return line + (f"\n心情：{mood}——{reason}" if mood != "平常" else "\n心情：平常")

    # ----- changing -----
    def _change(self, delta, mood=None, reason=None, minutes=MOOD_MINUTES):
        """Returns the new level name if the level changed, else None."""
        before = self.level()[0]
        today = datetime.date.today().isoformat()
        if self.s["gain_day"] != today:
            self.s.update(gain_day=today, gain_today=0.0)
        if self.s["loss_day"] != today:
            self.s.update(loss_day=today, loss_today=0.0)
        if delta > 0:
            delta = min(delta, max(0.0, DAILY_GAIN_CAP - self.s["gain_today"]))
            self.s["gain_today"] += delta
        elif delta < 0:
            delta = -min(-delta, max(0.0, DAILY_LOSS_CAP - self.s["loss_today"]))
            self.s["loss_today"] -= delta
        old = self.affection
        self.s["affection"] = round(max(0.0, min(100.0, self.affection + delta)), 2)
        self.last_delta = self.affection - old
        if mood:
            self.s.update(name=mood, reason=reason or "", until=time.time() + minutes * 60)
        after = self.level()[0]
        return after if after != before else None

    def on_user_text(self, text):
        self.s["last_talk"] = time.time()
        for pattern, delta, mood, reason in TEXT_RULES:
            if pattern.search(text):
                return self._change(delta + PER_MESSAGE, mood, reason)
        return self._change(PER_MESSAGE)

    def on_touch(self, region, repeats=1):
        self.s["last_talk"] = time.time()
        delta, mood, reason = TOUCH_RULES.get(region, (0.0, None, None))
        if region == "private" and repeats >= 3:
            mood, reason, delta = "生气", "主人一直戳不该碰的地方，太过分了", -2.0
        return self._change(delta, mood, reason)

    def check_neglect(self):
        """Once a day: lose affection for every day without a word, and feel lonely."""
        today = datetime.date.today().isoformat()
        if self.s["neglect_day"] == today:
            return None
        self.s["neglect_day"] = today
        days = (time.time() - float(self.s["last_talk"])) / 86400
        if days < 1:
            return None
        changed = self._change(-min(12.0, 3.0 * int(days)), "寂寞",
                               f"主人已经 {int(days)} 天没理她了", minutes=60)
        return changed


# ---------------------------------------------------------------- anniversaries
def parse_anniversaries(lines):
    """'12-16 主人的生日' lines -> [{"date": "12-16", "name": "主人的生日"}]."""
    out = []
    for line in lines:
        m = re.match(r"\s*(\d{1,2})[-./月](\d{1,2})日?\s+(.+?)\s*$", line)
        if m:
            month, day = int(m.group(1)), int(m.group(2))
            if 1 <= month <= 12 and 1 <= day <= 31:
                out.append({"date": f"{month:02d}-{day:02d}", "name": m.group(3)})
    return out


def _next_date(mm_dd, today):
    month, day = (int(x) for x in mm_dd.split("-"))
    for year in (today.year, today.year + 1):
        try:
            d = datetime.date(year, month, day)
        except ValueError:  # 02-29 in a normal year
            d = datetime.date(year, 3, 1)
        if d >= today:
            return d
    return today


def anniversaries_today(items, today=None):
    today = today or datetime.date.today()
    return [a["name"] for a in items if _next_date(a["date"], today) == today]


def anniversaries_soon(items, today=None, within=7):
    today = today or datetime.date.today()
    soon = []
    for a in items:
        days = (_next_date(a["date"], today) - today).days
        if 0 < days <= within:
            soon.append((a["name"], days))
    return sorted(soon, key=lambda x: x[1])


def anniversary_list(items, first_met=None, today=None):
    """Every anniversary with its date and how far away it is, for questions about them."""
    today = today or datetime.date.today()
    parts = []
    for a in items:
        nxt = _next_date(a["date"], today)
        days = (nxt - today).days
        when = "就是今天" if days == 0 else f"还有 {days} 天"
        parts.append(f"{int(a['date'][:2])}月{int(a['date'][3:])}日 {a['name']}（{when}）")
    if first_met:
        met = datetime.date.fromisoformat(first_met)
        parts.append(f"{met.year}年{met.month}月{met.day}日 你第一次醒来、见到主人（到今天第 {(today - met).days + 1} 天）")
    return "；".join(parts)


def anniversary_prompt(items, first_met=None, today=None):
    today = today or datetime.date.today()
    items = list(items)
    if first_met:
        met = datetime.date.fromisoformat(first_met)
        if met.year < today.year:
            items.append({"date": met.strftime("%m-%d"), "name": f"和主人相遇 {today.year - met.year} 周年纪念日（你第一次醒来、见到主人的日子）"})
    lines = []
    listed = anniversary_list([a for a in items if not a["name"].startswith("和主人相遇")], first_met, today)
    if listed:
        lines.append(f"你记着的纪念日（被问到时照这个回答，不要编）：{listed}。")
    lines += [f"今天是{name}！" for name in anniversaries_today(items, today)]
    lines += [f"再过 {days} 天就是{name}了。" for name, days in anniversaries_soon(items, today)]
    return "\n".join(lines)


# ---------------------------------------------------------------- what is on screen
_user32 = ctypes.windll.user32 if os.name == "nt" else None
_kernel32 = ctypes.windll.kernel32 if os.name == "nt" else None


def foreground_window():
    """(title, exe name) of the window in front, or ("", "") if it cannot be read."""
    if not _user32:
        return "", ""
    hwnd = _user32.GetForegroundWindow()
    if not hwnd:
        return "", ""
    length = _user32.GetWindowTextLengthW(hwnd)
    buf = ctypes.create_unicode_buffer(length + 1)
    _user32.GetWindowTextW(hwnd, buf, length + 1)
    pid = wintypes.DWORD()
    _user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    if pid.value == os.getpid():
        return "", "self"
    exe = ""
    handle = _kernel32.OpenProcess(0x1000, False, pid.value)  # PROCESS_QUERY_LIMITED_INFORMATION
    if handle:
        size = wintypes.DWORD(1024)
        path = ctypes.create_unicode_buffer(1024)
        if _kernel32.QueryFullProcessImageNameW(handle, 0, path, ctypes.byref(size)):
            exe = path.value
        _kernel32.CloseHandle(handle)
    return buf.value, exe


# (what to match, where: "exe" path or window "title", what she calls it)
ACTIVITIES = [
    (r"steamapps|epic games|genshin|yuanshen|starrail|zenless|riot games|leagueclient|minecraft|wegame",
     "exe", "打游戏"),
    (r"\\steam\.exe$", "exe", "逛 Steam"),
    (r"bilibili|哔哩哔哩", "title", "看 B 站"),
    (r"youtube", "title", "看 YouTube"),
    (r"爱奇艺|腾讯视频|优酷|netflix|potplayer|vlc|mpv", "title", "看视频"),
    (r"\\(code|cursor|pycharm64|idea64|devenv|clion64|webstorm64|sublime_text|notepad\+\+)\.exe$", "exe", "写代码"),
    (r"\\(windowsterminal|cmd|powershell|pwsh|wezterm-gui|alacritty)\.exe$", "exe", "在终端里敲命令"),
    (r"\\claude\.exe$", "exe", "和 AI 助手一起干活"),
    (r"\\winword\.exe$", "exe", "写文档"),
    (r"\\excel\.exe$", "exe", "做表格"),
    (r"\\powerpnt\.exe$", "exe", "做 PPT"),
    (r"\.pdf|acrobat|sumatra|zotero|arxiv", "title", "看论文 / PDF"),
    (r"\\(wechat|weixin|qq|telegram|discord|slack|teams|dingtalk|feishu|lark)\.exe$", "exe", "和别人聊天"),
    (r"\\(cloudmusic|qqmusic|spotify|kugou)\.exe$", "exe", "听歌"),
    (r"\\(chrome|msedge|firefox|brave|opera)\.exe$", "exe", "上网"),
    (r"\\explorer\.exe$", "exe", "整理文件"),
]


def describe_activity(title, exe):
    """What the user is doing, in her words, or "" if unknown."""
    if exe == "self" or not (title or exe):
        return ""
    for pattern, where, label in ACTIVITIES:
        if re.search(pattern, exe if where == "exe" else title, re.IGNORECASE):
            return label
    return "用电脑"


class Activity:
    """Tracks the foreground window over time (poll() every few seconds)."""

    def __init__(self):
        self.label = ""
        self.title = ""
        self.since = time.time()

    def poll(self):
        title, exe = foreground_window()
        label = describe_activity(title, exe)
        if not label:  # her own windows, or nothing readable: keep the last one
            return
        if label != self.label:
            self.label, self.since = label, time.time()
        self.title = title

    def minutes(self):
        return int((time.time() - self.since) // 60)

    def prompt_text(self):
        if not self.label:
            return ""
        title = self.title.strip()
        title = f"（窗口：{title[:50]}）" if title else ""
        return f"主人现在在{self.label}{title}，已经 {self.minutes()} 分钟了。"
