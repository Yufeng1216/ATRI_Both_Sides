"""What rests while she is in Home (at_desk.py): tools, her own peeking, hotkeys, menu."""
import os
import sys
import time
import unittest
from types import SimpleNamespace
from unittest import mock

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

import moved  # noqa: E402  before Qt
from PyQt5.QtCore import QObject, pyqtSignal  # noqa: E402
from PyQt5.QtWidgets import QMenu  # noqa: E402

import at_desk  # noqa: E402
from features import Browse, CameraGlance, Floor, IdleTalk, Peek, RunnerPlay, Thoughts  # noqa: E402
from tools import Tools  # noqa: E402

app = moved.application()


class FakeHome(QObject):
    went = pyqtSignal(bool)
    at_home = False

    def move(self, away):
        self.at_home = away
        self.went.emit(away)


class AtDeskTest(unittest.TestCase):
    def setUp(self):
        self.home, self.lines = FakeHome(), []
        self.tools = Tools({"computer_control": True})
        self.host = SimpleNamespace(home=self.home, away=lambda: self.home.at_home, engine=SimpleNamespace(tools=self.tools),
                                    runner=SimpleNamespace(window=mock.Mock()), system_line=self.lines.append, state={}, gated=False)
        self.desk = at_desk.AtDesk(self.host)

    def names(self):
        return {s["function"]["name"] for s in self.tools.schemas}

    def test_tools(self):
        self.assertTrue(set(at_desk.TOOLS) <= self.names())
        self.home.move(True)
        self.assertFalse(set(at_desk.TOOLS) & self.names())
        self.assertIn("web_search", self.names())
        with mock.patch.object(self.tools, "look_at_screen") as look, mock.patch.object(self.tools, "look_through_camera") as camera:
            for name in at_desk.TOOLS:  # asked for all the same
                self.assertIn("不在主人的桌面上", self.tools.run(name, {})[0])
            look.assert_not_called()
            camera.assert_not_called()
        self.home.move(False)
        self.assertTrue(set(at_desk.TOOLS) <= self.names())

    def test_a_tool_added_later_is_offered_there_too(self):
        self.home.move(True)
        self.tools.add({"type": "function", "function": {"name": "at_home"}}, lambda what: "好")
        self.assertIn("at_home", self.names())
        self.assertEqual(self.tools.run("at_home", {"what": "sea"})[0], "好")

    def test_hotkeys_menu_and_game(self):
        run, menu = mock.Mock(), QMenu()
        self.desk.only(menu)
        self.home.move(True)
        self.desk.key("Ctrl+Alt+S", run)
        run.assert_not_called()
        self.assertIn("Ctrl+Alt+S", self.lines[0])
        self.assertFalse(menu.isEnabled())
        self.host.runner.window.stop.assert_called_once()
        self.home.move(False)
        self.desk.key("Ctrl+Alt+S", run)
        run.assert_called_once()
        self.assertTrue(menu.isEnabled())

    def test_which_of_her_own_things_rest(self):
        self.assertTrue(all(b.at_desk for b in (Peek, CameraGlance, RunnerPlay)))
        self.assertFalse(any(b.at_desk for b in (IdleTalk, Thoughts, Browse)))

    def test_she_speaks_up_there_only_while_you_are_there(self):
        there = [False]
        host = SimpleNamespace(visible=lambda: False, with_you=lambda: there[0], away=lambda: True, busy=lambda: False, typing=lambda: False,
                               on_call=lambda: False, last_activity=time.time() - 900, state={}, sent=[], gated=False)
        host.send = lambda d, prompt, **k: host.sent.append(prompt)
        host.floor = Floor(host, 3)
        idle = IdleTalk(host, {"idle_chat_enabled": True, "idle_min_minutes": 3, "idle_max_minutes": 8})
        self.addCleanup(idle.stop)
        idle.tick()
        self.assertEqual(host.sent, [])
        there[0] = True
        idle.tick()
        self.assertIn("在你的小星球上玩", host.sent[0])

    def test_peeking(self):
        self.host.state["watch_windows"] = True
        peek = Peek(self.host, {"watch_windows": True})
        self.addCleanup(lambda: (peek.track_timer.stop(), peek.stop()))
        peek.activity.label = "写代码"
        self.assertIn("写代码", peek.context())
        self.home.move(True)
        with mock.patch.object(peek, "tick") as tick:
            peek._tick()
            tick.assert_not_called()
            self.assertEqual(peek.context(), "")
            self.home.move(False)
            peek._tick()
            tick.assert_called_once()
        # Back after long: the time you spent there is not counted as work.
        peek.polled, peek.activity.since = time.time() - 3600, time.time() - 9000
        self.host.floor = SimpleNamespace(since=lambda *k: 0, free=lambda **k: False)
        with mock.patch("companion.foreground_window", lambda: ("", "")):
            peek.tick()
        self.assertLess(peek.activity.minutes(), 1)


if __name__ == "__main__":
    unittest.main()
