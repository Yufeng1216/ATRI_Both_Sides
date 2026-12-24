"""A finished session: cleared at once, remembered now or at the next start."""
import json
import os
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

import brain


class LastSessionTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dir = folder.name
        self.pending = os.path.join(self.dir, "last_session.json")

    def path(self, name):
        return os.path.join(self.dir, name)

    def engine(self, works=True):
        persona = self.path("persona.md")
        with open(persona, "w", encoding="utf-8") as f:
            f.write("人设")
        engine = brain.ChatEngine({"history_file": self.path("history.json"), "memory_file": self.path("memory.md"),
                                   "persona_file": persona, "tools_enabled": False, "api": "openai",
                                   "chat_model": "m", "num_predict": 100, "user_name": "主人"})
        self.asked = []

        def complete(body, timeout):
            text = body["messages"][-1]["content"]
            self.asked.append(text)
            if not works:
                raise brain.requests.ConnectionError("down")
            return ('{"lived": [{"what": "我和主人聊了一晚上的猫", "feeling": "其实很开心", "weight": 2}]}'
                    if "这段时间的记录" in text else "- 喜欢：猫"), []
        engine._complete = complete
        return engine

    def talk(self, ago):
        t = time.time() - ago
        with open(self.path("history.json"), "w", encoding="utf-8") as f:
            json.dump([{"role": r, "content": f"我喜欢猫{i}", "t": t} for i in range(3)
                       for r in ("user", "assistant")], f)
        return t

    def saved_history(self):
        with open(self.path("history.json"), encoding="utf-8") as f:
            return json.load(f)

    def left_by_the_old_version(self, **marks):
        with open(self.pending, "w", encoding="utf-8") as f:
            json.dump([{"messages": [{"role": "user", "content": "我喜欢猫", "t": time.time()}] * 3, **marks}], f)

    def test_what_she_did_by_herself_is_in_the_history(self):
        engine = self.engine()
        engine.history = [{"role": "user", "content": "你在哪", "t": 1}, {"role": "assistant", "content": "在东京呢", "t": 2}]
        for i in range(brain.LIVED + 3):
            engine.lived(f"第{i}件事")
        self.assertEqual(len(engine.history), 3)  # what follows on each other is one entry, the last few things of it
        last = self.saved_history()[-1]["content"]
        self.assertIn("不是主人说的话", last)
        self.assertNotIn("第2件事", last)
        self.assertIn(f"第{brain.LIVED + 2}件事", last)

    def test_left_by_a_shutdown(self):
        t = self.talk(3 * 86400)
        engine = self.engine()
        self.assertEqual(engine.history, [])
        self.assertEqual(self.saved_history(), [])
        self.assertTrue(engine.finish_last_session())
        self.assertIn("猫", engine.memory)
        lived = engine.mind.experiences()
        self.assertEqual([(m["at"], m["feeling"]) for m in lived], [(t, "其实很开心")])  # when it was
        self.assertFalse(os.path.exists(self.pending))

    def test_model_down_on_quit_is_finished_next_time(self):
        self.engine()
        engine = self.engine(works=False)
        engine.history = [{"role": "user", "content": "我喜欢猫", "t": time.time()}] * 3
        self.assertFalse(engine.remember_and_forget())
        self.assertEqual(self.saved_history(), [])  # cleared all the same
        again = self.engine()
        self.assertTrue(again.finish_last_session())
        self.assertIn("猫", again.memory)
        self.assertEqual(len(again.mind.experiences()), 1)
        self.assertFalse(os.path.exists(self.pending))

    def test_file_of_the_version_with_a_diary(self):
        for marks in ({"diary": True}, {"diary": False}):
            self.left_by_the_old_version(**marks)
            engine = self.engine()
            self.assertTrue(engine.finish_last_session())
            self.assertIn("猫", engine.memory)
            self.assertFalse(os.path.exists(self.pending))
        self.assertFalse(os.path.exists(self.path("diary")))

    def test_what_you_say_meanwhile_is_kept(self):
        self.talk(10)
        engine = self.engine()
        engine.history.append({"role": "user", "content": "早", "t": time.time()})
        engine.finish_last_session()
        self.assertEqual(len(engine.history), 1)

    def test_nothing_said(self):
        self.assertTrue(self.engine().remember_and_forget())
        self.assertEqual(self.asked, [])


if __name__ == "__main__":
    unittest.main()
