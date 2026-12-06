"""Fast checks that need no model, microphone, camera or network.
Run from the project folder:  venv\\Scripts\\python.exe -m unittest discover tests"""
import os
import sys
import time
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class MemoryTest(unittest.TestCase):
    def setUp(self):
        from brain import ChatEngine, format_memory, parse_memory
        self.merge, self.parse, self.format = ChatEngine.merge_memory, parse_memory, format_memory

    def test_sections_round_trip(self):
        items = ["名字：小明", "喜欢：猫", "计划：下周去海边", "边界：不要提前任"]
        text = self.format(items)
        self.assertIn("## 基本资料", text)
        self.assertEqual(sorted(self.parse(text)), sorted(items))

    def test_add_and_delete_one(self):
        old = self.format(["喜欢：猫", "喜欢：咖啡"])
        new = self.parse(self.merge(old, "- 喜欢：下雨天\n- 删除：喜欢：咖啡"))
        self.assertEqual(sorted(new), ["喜欢：下雨天", "喜欢：猫"])

    def test_short_delete_does_not_wipe(self):
        old = self.format(["喜欢：猫", "喜欢：咖啡", "在做：桌宠项目"])
        new = self.parse(self.merge(old, "- 删除：主人"))
        self.assertEqual(len(new), 3)

    def test_single_valued_is_replaced(self):
        old = self.format(["住在：北京"])
        self.assertEqual(self.parse(self.merge(old, "- 住在：上海")), ["住在：上海"])


class CameraTest(unittest.TestCase):
    def test_describe_against_usual_position(self):
        import camera
        g = camera.Glancer({})
        base = dict(faces=1, dark=False, profile=False, cat=False, size=0.25, height=0.5, eyes=2, smiling=False)
        for _ in range(4):
            g._learn(base)
        self.assertEqual(g.describe(base), "主人在电脑前")
        self.assertIn("近", g.describe(dict(base, size=0.4)))
        self.assertIn("低", g.describe(dict(base, height=0.7)))
        self.assertIn("不在", g.describe(dict(base, faces=0, size=None)))
        self.assertIn("猫", g.describe(dict(base, faces=0, size=None, cat=True)))


class FakeHost:
    def __init__(self):
        self.state, self.sent = {}, []
        self.last_activity = time.time() - 600
        self._busy = self._call = self._typing = False
        self._visible = True

    visible = lambda self: self._visible
    busy = lambda self: self._busy
    on_call = lambda self: self._call
    typing = lambda self: self._typing

    def send(self, display, prompt, record_as=None, from_user=True):
        self.sent.append(prompt)


class FloorTest(unittest.TestCase):
    def setUp(self):
        from features.base import Floor
        self.host = FakeHost()
        self.floor = Floor(self.host, max_in_a_row=2)

    def test_free_when_quiet(self):
        self.assertTrue(self.floor.free())

    def test_blocked_while_busy_typing_calling_or_hidden(self):
        for attr in ("_busy", "_typing", "_call"):
            setattr(self.host, attr, True)
            self.assertFalse(self.floor.free(), attr)
            setattr(self.host, attr, False)
        self.host._visible = False
        self.assertFalse(self.floor.free())

    def test_voice_chat_only_when_allowed(self):
        self.host._call = True
        self.assertFalse(self.floor.free())
        self.assertTrue(self.floor.free(during_call=True))

    def test_master_switch(self):
        self.floor.master = lambda: False
        self.assertFalse(self.floor.free())

    def test_gap_between_remarks_and_limit(self):
        self.floor.speak("a", "（a）", kind="camera")
        self.assertFalse(self.floor.free(gap=60))    # too soon after the last one
        self.assertTrue(self.floor.free())
        self.assertLess(self.floor.since("peek", "camera"), 5)   # peek's cooldown sees it
        self.assertGreater(self.floor.since("idle"), 1e6)
        self.floor.speak("b", "（b）")
        self.assertFalse(self.floor.free())          # two in a row: wait for the user
        self.floor.user_spoke()
        self.assertTrue(self.floor.free())

    def test_recent_user_activity_blocks(self):
        self.host.last_activity = time.time()
        self.assertFalse(self.floor.free(quiet=90))


class GuardedTest(unittest.TestCase):
    def test_error_is_contained(self):
        from features.base import guarded

        class Thing:
            @guarded
            def boom(self):
                raise ValueError("x")

        with mock.patch("sys.stderr"), mock.patch("builtins.print"):
            self.assertIsNone(Thing().boom())


class SelfCheckTest(unittest.TestCase):
    def test_numpy_2_is_reported(self):
        import importlib.metadata as md
        import selfcheck
        real = md.version
        with mock.patch.object(md, "version", lambda d: "2.0.2" if d == "numpy" else real(d)):
            found = selfcheck.problems()
        try:
            md.requires("onnxruntime")
        except md.PackageNotFoundError:
            self.skipTest("onnxruntime not installed")
        self.assertTrue(any("语音合成" in f for f in found))

    def test_current_install_is_fine(self):
        import selfcheck
        self.assertEqual(selfcheck.problems(), [])


class LockTest(unittest.TestCase):
    def test_password_hash_and_throttle(self):
        import tempfile
        from lock import PasswordLock
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "lock.json")
            lock = PasswordLock(path)
            self.assertFalse(lock.is_set())
            self.assertTrue(lock.check("anything"))      # no password: open
            lock.set("团子2026")
            self.assertNotIn("团子", open(path, encoding="utf-8").read())  # only the hash
            self.assertTrue(PasswordLock(path).check("团子2026"))
            for _ in range(3):
                self.assertFalse(lock.check("wrong"))
            self.assertGreater(lock.wait_left(), 0)
            self.assertFalse(lock.check("团子2026"))     # waiting, even if right
            lock.blocked_until = 0
            self.assertTrue(lock.check("团子2026"))
            lock.clear()
            self.assertFalse(lock.is_set())

    def test_floor_closed_while_locked(self):
        from features.base import Floor
        host = FakeHost()
        floor = Floor(host, 2)
        host.locked = True
        self.assertFalse(floor.free())
        host.locked = False
        self.assertTrue(floor.free())


if __name__ == "__main__":
    unittest.main()
