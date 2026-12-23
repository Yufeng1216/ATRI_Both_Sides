"""她的家: you, when you are in there too: on which planet, how close to her, and whether what you
ask means going together. The two of you need not be on the same planet; whether she keeps you
company is up to her (home_plan.py)."""
import re

import home_plan

TOGETHER = re.compile(r"一起|我们|咱|陪我|带我|跟我|带上我|载我")


class Company:
    def __init__(self):
        self.leave()

    def enter(self):
        self.here, self.near = True, True

    def leave(self):
        self.here = self.near = False
        self.planet, self.asked, self.does = "", "", ""

    def moved(self, planet, near, does=""):
        """does: what you are at, if anything: "坐在栈桥尽头看海" (home/seats.js)."""
        self.planet, self.near, self.does = planet, bool(near), does

    def together(self):
        """Your last words asked her to go with you, not only to go."""
        return self.here and bool(TOGETHER.search(self.asked))

    def words(self, hers):
        """Where you are, as it is told to her; hers: the planet she is on."""
        if not self.here:
            return "主人没有来，你一个人在这里，他也没在跟你说话。"
        does = f"，正{self.does}" if self.does else ""
        if self.planet and self.planet != hers:
            return f"主人也来玩了，不过他在另一颗星球：{home_plan.PLANETS.get(self.planet, '')}{does}。"
        return f"主人也来玩了，就在你身边{does}。" if self.near else f"主人也来玩了，和你在同一颗星球上，离你有一段路{does}。"
