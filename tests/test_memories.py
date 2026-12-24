"""What she remembers: memories.py, and her_memory.py with its readable file. No model, temp folders."""
import json
import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

from her_memory import HerMemory
from memories import DAY, Memories


class Folder(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dir = folder.name


class MemoriesTest(Folder):
    def setUp(self):
        super().setUp()
        self.m = Memories(os.path.join(self.dir, "m.db"))

    def texts(self, cue, **more):
        return [m["text"] for m in self.m.recall(cue, **more)]

    def test_one_happening_is_one_memory(self):
        a = self.m.add("经历", "我们一起去看了海", event="walk 1")
        self.assertEqual(self.m.add("经历", "去了海边散步", event="walk 1"), a)
        self.assertNotEqual(self.m.add("经历", "我们一起去看了海", event="walk 2"), a)
        self.assertEqual(len(self.m.all("经历")), 2)

    def test_recall_by_words_place_and_weather(self):
        old = time.time() - 5 * DAY
        self.m.add("经历", "我和主人在灯塔下面看烟花", at=old, place="海边", weather="晴", weight=4)
        self.m.add("经历", "我给花园里的郁金香浇了水", at=old, place="花园", weather="雨", weight=4)
        self.assertEqual(self.texts("还记得在灯塔下面看烟花吗"), ["我和主人在灯塔下面看烟花"])
        self.assertEqual(self.texts("嗯", place="花园", weather="雨"), ["我给花园里的郁金香浇了水"])
        self.assertEqual(self.texts("帮我算一道微积分"), [])

    def test_what_did_you_do_today(self):
        self.m.add("经历", "我在书桌前读完了一本小说", at=time.time() - 3600)
        self.m.add("经历", "我和邻居钓到了大鱼", at=time.time() - 20 * DAY)
        self.assertEqual(self.texts("今天做了什么"), ["我在书桌前读完了一本小说"])

    def test_corrected_and_forgotten_never_come_back(self):
        a = self.m.add("经历", "我和主人在灯塔下面看烟花")
        b = self.m.add("认识", "主人住在北京海淀", people="主人")
        self.m.mark([a], "forgotten")
        self.m.correct(b, "主人住在上海徐汇")
        self.assertEqual(self.texts("灯塔 烟花"), [])
        self.assertEqual(self.texts("主人住在北京海淀吗"), ["主人住在上海徐汇"])

    def test_survives_reopening(self):
        self.m.add("经历", "我们一起去看了海", feeling="开心")
        self.assertEqual(Memories(self.m.path).all()[0]["feeling"], "开心")

    def test_what_only_looks_alike_is_kept(self):
        for text in ("喜欢：猫", "喜欢：狗", "喜欢：猫"):
            self.m.add("认识", text)
        self.assertEqual([m["text"] for m in self.m.all("认识")], ["喜欢：猫", "喜欢：狗"])


class HerMemoryTest(Folder):
    def setUp(self):
        super().setUp()
        self.view = os.path.join(self.dir, "memory.md")
        self.write("## 偏好与习惯\n\n- 喜欢：猫\n- 喜欢：狗\n")
        self.mind = HerMemory(self.view)

    def write(self, text):
        with open(self.view, "w", encoding="utf-8") as f:
            f.write(text)

    def read(self):
        with open(self.view, encoding="utf-8") as f:
            return f.read()

    def facts(self):
        return [m["text"] for m in self.mind.known()]

    def test_the_file_from_before_is_taken_over_whole(self):
        self.assertEqual(self.facts(), ["喜欢：猫", "喜欢：狗"])
        self.assertIn("- 喜欢：狗", self.read())

    def test_hand_edits_both_ways(self):
        self.mind.lived("我和主人在灯塔下面看烟花", feeling="舍不得走")
        self.mind.lived("我给郁金香浇了水")
        self.assertIn("我和主人在灯塔下面看烟花（舍不得走）", self.read())
        lines = [x for x in self.read().splitlines() if "郁金香" not in x and "喜欢：狗" not in x]
        self.write("\n".join(["## 基本资料", "", "- 住在：上海", *lines, "- 2026-05-01：我们去了海边"]))
        self.assertEqual(self.facts(), ["住在：上海", "喜欢：猫"])
        self.assertEqual([m["text"] for m in self.mind.experiences()], ["我和主人在灯塔下面看烟花", "我们去了海边"])
        self.assertEqual(self.mind.recall("郁金香浇水"), [])

    def test_forget(self):
        i = self.mind.lived("我和主人在灯塔下面看烟花", event="home 1")
        self.mind.forget([i, self.mind.known()[0]["id"]])
        self.assertEqual(self.read().strip(), "## 偏好与习惯\n\n- 喜欢：狗")
        self.assertEqual(self.mind.db.get(i)["status"], "forgotten")
        self.assertEqual(self.mind.recall("灯塔 烟花 猫"), [])
        self.mind.save("- 喜欢：猫\n- 喜欢：狗\n- 喜欢：雨")  # the model reads it once more in the same talk
        self.mind.lived("我和主人在灯塔下面看烟花", event="home 1")
        again = HerMemory(self.view)
        self.assertEqual([m["text"] for m in again.known()], ["喜欢：狗", "喜欢：雨"])
        self.assertEqual(again.experiences(), [])

    def test_forget_takes_the_older_copy_too(self):
        self.mind.save("- 喜欢：狗")  # 猫 had to make room
        self.mind.save("- 喜欢：狗\n- 喜欢：猫")
        self.mind.forget([m["id"] for m in self.mind.known() if m["text"] == "喜欢：猫"])
        self.assertEqual([m["text"] for m in self.mind.db.all(status=("active", "faint"))], ["喜欢：狗"])

    def test_edit(self):
        cat = self.mind.known()[0]["id"]
        self.mind.edit(cat, "喜欢: 鱼 ")
        self.assertEqual(sorted(self.facts()), ["喜欢：狗", "喜欢：鱼"])
        self.assertEqual(self.mind.db.get(cat)["status"], "corrected")
        self.assertIn("喜欢：鱼", self.mind.facts())
        self.assertNotIn("猫", self.read())
        for text in ("", "  ", "# "):
            self.mind.edit(self.mind.known()[0]["id"], text)
        self.assertEqual(len(self.facts()), 2)  # an empty line changes nothing

    def test_live_after_a_talk(self):
        talk = [{"role": "user", "content": "我们去看烟花", "t": 1000.0 + i} for i in range(3)]
        lived = json.dumps({"lived": [{"what": "我和主人在灯塔下面看烟花", "feeling": "嘴上说无聊，其实舍不得走", "weight": 3}]})
        self.assertTrue(self.mind.live("", talk, lambda *a, **k: lived))
        self.assertTrue(self.mind.live("", talk, lambda *a, **k: self.fail("asked twice")))
        self.assertEqual(self.mind.experiences()[0]["feeling"], "嘴上说无聊，其实舍不得走")
        self.mind.forget([self.mind.experiences()[0]["id"]])
        later = [{**m, "t": m["t"] + 100} for m in talk]
        self.assertTrue(self.mind.live("", later, lambda *a, **k: lived))
        self.assertEqual(self.mind.experiences(), [])


if __name__ == "__main__":
    unittest.main()
