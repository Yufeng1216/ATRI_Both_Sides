"""她的家: you, when you are in there too: on which planet, how close to her, and whether what you
ask means going together. The two of you need not be on the same planet; whether she keeps you
company is up to her (home_plan.py)."""
import re

import home_plan

SEASONS = {"winter": "冬天", "sakura": "樱花季", "green": "初夏", "summer": "盛夏", "autumn": "深秋"}
FESTS = {"hanabi": "花火大会", "newyear": "新年", "setsubun": "节分", "valentine": "情人节", "hina": "女儿节", "kodomo": "儿童节", "tanabata": "七夕", "obon": "盂兰盆节", "tsukimi": "十五夜", "halloween": "万圣节", "shichigosan": "七五三", "christmas": "圣诞节"}
TOGETHER = re.compile(r"一起|我们|咱|陪我|带我|跟我|带上我|载我")


class Company:
    def __init__(self):
        self.sky = None  # the hour you turned the world to, for its looks only; None: the real one (home/world_clock.js)
        self.picked, self.shows = "", ""  # the season or festival you have Tokyo look like; the festival its streets are dressed for (home/page/season.js)
        self.weather = ""  # over Tokyo (home/page/weather.js)
        self.leave()

    def enter(self):
        self.here, self.near = True, True

    def leave(self):
        self.here = self.near = self.asleep = False
        self.planet, self.asked, self.does = "", "", ""

    def moved(self, planet, near, does="", asleep=False):
        """does: what you are at, if anything: "坐在栈桥尽头看海" (home/seats.js); asleep: you lie in a bed."""
        self.planet, self.near, self.does, self.asleep = planet, bool(near), does, bool(asleep)

    def dressed(self, season, fest, shows):
        self.picked = SEASONS.get(season, "") or FESTS.get(fest, "")
        self.shows = FESTS.get(shows, "")

    def daylight(self):
        """Why it may look like another hour in there; her own time is the real one."""
        return "" if self.sky is None else f"主人把这个世界的天色拨到了{self.sky}点左右，只是看上去这样，现实时间没有变，你的作息照现实时间来。"

    def air(self, planet):
        """The weather where she is; only Tokyo has one."""
        if planet != "tokyo":
            return ""
        return ((f"东京这会儿{self.weather}。" if self.weather else "") + (f"街上挂着{self.shows}的装饰。" if self.shows else "")
                + (f"（主人把东京的样子拨成了{self.picked}，只是看上去这样，今天的日期没有变。）" if self.picked else ""))

    def together(self):
        """Your last words asked her to go with you, not only to go."""
        return self.here and bool(TOGETHER.search(self.asked))

    def words(self, hers):
        """Where you are, as it is told to her; hers: the planet she is on."""
        if not self.here:
            return "主人没有来，你一个人在这里，他也没在跟你说话。"
        does = (f"，正{self.does}" if self.does else "") + ("，已经睡着了" if self.asleep else "")
        if self.planet and self.planet != hers:
            return f"主人也来玩了，不过他在另一颗星球：{home_plan.PLANETS.get(self.planet, '')}{does}。"
        return f"主人也来玩了，就在你身边{does}。" if self.near else f"主人也来玩了，和你在同一颗星球上，离你有一段路{does}。"
