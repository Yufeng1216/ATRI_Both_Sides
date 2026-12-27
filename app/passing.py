"""时间在走: a model has no feeling for time; it knows the hour if one tells it, but not that an hour has gone by. Here it is put into
words, for ATRI and for the residents of Home: how long somebody has been at something, since when it is dark, that you two have
been silent for a while, that you have slept, how long nobody was here."""
import time

PARTS = ((5, "深夜"), (7, "清晨"), (11, "上午"), (13, "中午"), (17, "下午"), (19, "傍晚"), (23, "晚上"), (24, "深夜"))


def part(t):
    h = time.localtime(t).tm_hour
    return next(name for until, name in PARTS if h < until)


def long(seconds):
    """'20 分钟' / '1 个半小时' / '3 天'"""
    m = max(0, seconds) / 60
    if m < 1:
        return "一小会儿"
    if m < 55:
        return f"{round(m / 5) * 5 if m > 10 else round(m)} 分钟"
    if m < 600:
        halves = round(m / 30)
        return "1 个小时" if halves == 2 else f"{halves // 2} 个{'半' if halves % 2 else ''}小时"
    return f"{round(m / 60)} 个小时" if m < 36 * 60 else f"{round(m / 1440)} 天"


def turned(since, now):
    """The day has gone on meanwhile: '来的时候还是下午，现在已经是晚上了', or ''."""
    if now - since < 1800 or part(since) == part(now):
        return ""
    return f"那时还是{part(since)}，现在已经是{part(now)}了"


def quiet(last, now, who="你们"):
    """How long since the last word, when it is worth a thought."""
    return f"{who}已经 {long(now - last)}没说话了" if last and now - last > 600 else ""


def just(t, now=None):
    """'刚刚' / '20 秒前'"""
    s = (now or time.time()) - t
    return "刚刚" if s < 5 else f"{int(s)} 秒前"


class Passing:
    """Her time in Home. path-free: features/home.py keeps `last` in life.json."""

    def __init__(self, last=0.0):
        self.last = last          # when she was here the last time
        self.came = self.yours = 0.0  # when she came, when you came
        self.lay = 0.0            # since when you have been lying asleep
        self.woke = (0.0, 0.0)    # (when you got up, how long you had slept)
        self.did = []             # [(when it was over, what)]

    def arrive(self, now=None):
        self.away = (now or time.time()) - self.last if self.last else 0.0
        self.came, self.yours, self.lay, self.woke, self.did = now or time.time(), 0.0, 0.0, (0.0, 0.0), []

    def visit(self, now=None):
        self.yours = now or time.time()

    def lies(self, asleep, now=None):
        """You lie in a bed, or no longer."""
        now = now or time.time()
        if asleep and not self.lay:
            self.lay = now
        elif not asleep and self.lay:
            slept, self.lay = now - self.lay, 0.0
            if slept > 300:
                self.woke = (now, slept)

    def done(self, what, now=None):
        self.did = [*self.did, (now or time.time(), what)][-12:]

    def words(self, talked=0.0, now=None):
        """talked: when the last word between you two was."""
        now, out = now or time.time(), []
        if self.came:
            out.append(f"你在小星球上已经待了 {long(now - self.came)}" + (f"（{turned(self.came, now)}）" if turned(self.came, now) else ""))
            if self.away > 6 * 3600 and now - self.came < 1200:
                out.append(f"上次来是 {long(self.away)}前")
        if self.yours and now - self.yours > 600:
            out.append(f"主人进来 {long(now - self.yours)}了")
        if self.lay:
            out.append(f"主人躺下睡了 {long(now - self.lay)}")
        elif self.woke[0] and now - self.woke[0] < 1200:
            out.append(f"主人刚睡醒，睡了 {long(self.woke[1])}")
        elif quiet(talked, now):
            out.append(quiet(talked, now))
        return "；".join(out) + "。" if out else ""

    def lately(self, count=5, now=None):
        """What she did, and how long ago: '40 分钟前弹了钢琴'."""
        now = now or time.time()
        return "；".join(f"{'刚刚' if now - t < 120 else long(now - t) + '前'}{what}" for t, what in self.did[-count:])


__all__ = ["Passing", "just", "long", "part", "quiet", "turned"]
