"""操作电脑 (hands.py, desktop.py) without touching the real mouse, keyboard or screen."""
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

import desktop  # noqa: E402
import hands  # noqa: E402


def fake_look(names=("搜索", "播放", "发送"), title="网易云音乐", exe="cloudmusic.exe"):
    elements = [("Button", n, (100 * i, 100, 100 * i + 80, 140)) for i, n in enumerate(names, 1)]
    return desktop.Look("IMG", elements, (0, 0), 0.5, title, exe)


class Scripted:
    """A model that answers the given actions in turn."""

    def __init__(self, *answers):
        self.answers, self.seen = list(answers), []

    def __call__(self, system, text, images):
        self.seen.append(text)
        return self.answers.pop(0)


class HandsTest(unittest.TestCase):
    def setUp(self):
        self.clicks, self.typed, self.keys = [], [], []
        patches = [
            mock.patch.object(desktop, "look", lambda hwnd: self.look),
            mock.patch.object(desktop, "foreground", lambda skip_pid=None: 1),
            mock.patch.object(desktop, "click", lambda x, y, **k: self.clicks.append((x, y))),
            mock.patch.object(desktop, "type_text", self.typed.append),
            mock.patch.object(desktop, "press", self.keys.append),
            mock.patch.object(hands.time, "sleep", lambda s: None),
            mock.patch.object(desktop, "window_at", lambda x, y: 1),
            mock.patch.object(desktop, "is_window", lambda h: bool(h)),
            mock.patch.object(desktop, "bring_front", lambda h: True),
        ]
        for p in patches:
            p.start()
            self.addCleanup(p.stop)
        self.look = fake_look()

    def hands(self, model, confirm=None):
        h = hands.Hands({}, model)
        h.confirm_fn = confirm
        return h

    def test_plays_a_song_step_by_step(self):
        model = Scripted('{"do":"click","id":1,"why":"点搜索框"}', '{"do":"type","text":"晴天"}',
                         '{"do":"key","keys":"enter"}', '好的 {"do":"click","id":2}',
                         '{"do":"done","say":"开始放晴天了"}')
        report = self.hands(model).run("在网易云放晴天")
        self.assertIn("操作完成", report)
        self.assertIn("开始放晴天了", report)
        self.assertEqual(self.clicks, [(140, 120), (240, 120)])  # the middles of buttons 1 and 2
        self.assertEqual(self.typed, ["晴天"])
        self.assertEqual(self.keys, ["enter"])  # Enter in a music app is not risky
        self.assertIn("点搜索框", model.seen[1])  # she sees what she has done so far

    def test_risky_step_waits_for_a_yes(self):
        asked = []
        model = Scripted('{"do":"click","id":3}', '{"do":"done","say":"发好了"}')
        report = self.hands(model, confirm=lambda t: asked.append(t) or True).run("把这个发出去")
        self.assertEqual(len(asked), 1)
        self.assertIn("发送", asked[0])
        self.assertEqual(self.clicks, [(340, 120)])
        self.assertIn("操作完成", report)

    def test_no_means_nothing_is_pressed(self):
        model = Scripted('{"do":"click","id":3}')
        report = self.hands(model, confirm=lambda t: False).run("发出去")
        self.assertEqual(self.clicks, [])
        self.assertIn("没有同意", report)

    def test_on_a_phone_call_risky_steps_are_not_done(self):
        model = Scripted('{"do":"click","id":3}')
        report = self.hands(model, confirm=lambda t: None).run("发出去")
        self.assertEqual(self.clicks, [])
        self.assertIn("没法问主人", report)

    def test_enter_in_a_chat_app_and_closing_are_risky(self):
        chat = fake_look(title="微信", exe="WeChat.exe")
        self.assertTrue(hands.is_risky({"do": "key", "keys": "enter"}, chat))
        self.assertFalse(hands.is_risky({"do": "key", "keys": "enter"}, self.look))
        self.assertTrue(hands.is_risky({"do": "key", "keys": "alt+f4"}, self.look))
        self.assertTrue(hands.is_risky({"do": "click", "id": 1, "risky": True}, self.look))
        self.assertFalse(hands.is_risky({"do": "type", "text": "你好"}, chat))

    def test_never_types_into_the_wrong_window(self):
        model = Scripted('{"do":"type","text":"你好"}', '{"do":"fail","say":"切不过去"}')
        with mock.patch.object(desktop, "bring_front", lambda h: False):
            report = self.hands(model).run("写你好")
        self.assertEqual(self.typed, [])
        self.assertIn("没有打字", report)

    def test_stops_when_you_talk_again(self):
        model = Scripted('{"do":"click","id":1}', '{"do":"click","id":2}')
        h = self.hands(model)
        calls = iter([False, True])
        h.stop_fn = lambda: next(calls)
        report = h.run("放首歌")
        self.assertEqual(len(self.clicks), 1)
        self.assertIn("又说话了", report)

    def test_password_windows_are_not_touched(self):
        self.look = fake_look(title="KeePass - 密码库", exe="KeePass.exe")
        model = Scripted('{"do":"click","id":1}')
        report = self.hands(model).run("打开第一个")
        self.assertEqual(self.clicks, [])
        self.assertIn("不碰", report)
        self.assertEqual(model.seen, [])  # the window is not even sent to the model

    def test_nonsense_answers_stop_safely(self):
        self.assertIsNone(hands.parse("我觉得应该点搜索"))
        self.assertEqual(hands.parse('{"do":"key","keys":"enter"}\n\n{"do":"key","keys":"enter"}')["do"], "key")
        report = self.hands(Scripted("嗯……")).run("放首歌")
        self.assertIn("操作停下了", report)
        self.assertEqual(self.clicks, [])

    def test_unknown_number_and_keys_are_reported(self):
        model = Scripted('{"do":"click","id":99}', '{"do":"key","keys":"ctrl+banana"}', '{"do":"fail","say":"找不到"}')
        report = self.hands(model).run("点一下")
        self.assertEqual(self.clicks, [])
        self.assertIn("没有这个编号", report)
        self.assertIn("不认识的按键", report)


class DesktopTest(unittest.TestCase):
    def test_find_program(self):
        listing = [("网易云音乐", "netease!App"), ("卸载网易云音乐", "uninst"), ("Microsoft Edge", "edge"),
                   ("记事本", "Microsoft.WindowsNotepad_8wekyb3d8bbwe!App"), ("计算器", "calc")]
        self.assertEqual(desktop.find_program("网易云", listing), ("网易云音乐", "netease!App"))
        self.assertEqual(desktop.find_program("edge", listing), ("Microsoft Edge", "edge"))
        self.assertEqual(desktop.find_program("记事本", listing)[0], "记事本")
        self.assertEqual(desktop.find_program("notepad", listing)[0], "记事本")  # by its app id
        self.assertIsNone(desktop.find_program("photoshop", listing))

    def test_picture_points_map_back_to_the_screen(self):
        look = desktop.Look("IMG", [], (1920, 0), 0.5, "", "")  # second monitor, shown at half size
        self.assertEqual(look.to_screen(100, 50), (2120, 100))

    def test_keys(self):
        self.assertTrue(desktop.keys_valid("ctrl+shift+t"))
        self.assertFalse(desktop.keys_valid("ctrl+banana"))


class OpenAppTest(unittest.TestCase):
    def test_only_listed_programs_when_off(self):
        import screen
        apps = {"UU远程": {"open": "x.exe", "aliases": ["远程"]}}
        with mock.patch.object(screen.webbrowser, "open") as browser, \
                mock.patch.object(desktop, "start_program") as start:
            said = screen.open_app(apps, "记事本")
        self.assertIn("不在程序列表里", said)
        browser.assert_not_called()
        start.assert_not_called()


class AllowedTest(unittest.TestCase):
    def test_only_when_you_ask(self):
        from brain import tool_allowed
        self.assertTrue(tool_allowed("use_computer", "在网易云放首晴天"))
        self.assertTrue(tool_allowed("use_computer", "帮我把音量调小一点"))
        self.assertFalse(tool_allowed("use_computer", "今天好累啊"))
        self.assertFalse(tool_allowed("use_computer", "（主人让你看了他的屏幕）"))


if __name__ == "__main__":
    unittest.main()
