"""换模型 (modes.py): from the menu, the phone page and her own tool."""
import os
import sys
import time
import unittest
from types import SimpleNamespace
from unittest import mock

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

from PyQt5.QtWidgets import QApplication

import modes

app = QApplication.instance() or QApplication([])


def config():
    return {"mode": "cloud", "ollama_url": "http://x/api/chat", "cloud_api_key": "k", "modes": {
        "high": {"label": "高性能", "chat_model": "ATRI:latest"},
        "low": {"label": "低性能", "chat_model": "ATRI-lite:latest"},
        "cloud": {"label": "DeepSeek Flash 4", "api": "openai", "chat_model": "deepseek-flash"},
        "opus": {"label": "Opus 5.6 Low", "cli": "claude", "cli_model": "claude-opus-5-6", "api": "openai",
                 "chat_model": "deepseek-flash"},
        "helium": {"label": "Helium Low", "cli": "agy", "cli_model": "gemini-helium-low", "api": "openai",
                   "chat_model": "deepseek-flash"}}}


class FindTest(unittest.TestCase):
    def test_names(self):
        c = config()
        for asked, name in (("Opus 5.6 Low", "opus"), ("opus", "opus"), ("deepseek", "cloud"),
                            ("高性能模式", "high"), ("Helium", "helium"), ("low", "low"), ("", None),
                            ("性能", None), ("gpt", None)):
            self.assertEqual(modes.find(c, asked), name, asked)


class SwitchTest(unittest.TestCase):
    def setUp(self):
        self.config = config()
        self.host = SimpleNamespace(state={}, generating=False, engine=mock.Mock(), save_state=mock.Mock(),
                                    system_line=mock.Mock(), note=mock.Mock(), on_status=mock.Mock())
        self.modes = modes.Modes(self.host, self.config)
        self.seen = []
        self.modes.changed.connect(lambda name, state, note: self.seen.append((name, state)))
        patch = mock.patch.object(modes.cli_backend, "find", return_value="x")
        self.find = patch.start()
        self.addCleanup(patch.stop)

    def wait(self, state):
        until = time.time() + 3
        while time.time() < until and not (self.seen and self.seen[-1][1] == state):
            app.processEvents()
            time.sleep(0.01)
        self.assertEqual(self.seen[-1][1], state)

    def test_waits_for_her_to_finish(self):
        self.host.generating = True
        self.modes.set("opus")
        time.sleep(0.3)
        self.host.engine.set_mode.assert_not_called()
        self.host.generating = False
        self.wait("ready")
        self.host.engine.set_mode.assert_called_once()
        self.assertEqual(self.host.state["mode"], "opus")

    def test_the_last_choice_wins(self):
        self.host.generating = True
        self.modes.set("opus")
        self.modes.set("helium")
        self.host.generating = False
        self.wait("ready")
        time.sleep(0.3)
        self.assertEqual(self.modes.loaded, "helium")
        self.host.engine.set_mode.assert_called_once()

    def test_not_installed_goes_back(self):
        self.find.return_value = None
        self.modes.set("opus")
        self.wait("failed")
        self.assertEqual(self.config["mode"], "cloud")
        self.host.engine.set_mode.assert_not_called()

    def test_her_tool(self):
        self.assertIn("Helium Low", self.modes.ask("helium"))
        self.wait("ready")
        self.assertEqual(self.config["mode"], "helium")
        self.assertIn("可以换的有", self.modes.ask("别的"))
        self.assertIn("不用换", self.modes.ask("Helium Low"))

    def test_only_when_you_ask(self):
        from brain import needs_tools, tool_allowed
        self.assertTrue(tool_allowed(modes.TOOL, "换成 Opus"))
        self.assertTrue(needs_tools("换成 Opus"))
        self.assertFalse(tool_allowed(modes.TOOL, "今天好累"))
        self.assertFalse(tool_allowed(modes.TOOL, "（主动找主人聊天，换个话题）"))

    def test_phone(self):
        import phone_call
        self.host.gated, self.host.modes = True, self.modes
        phone = phone_call.PhoneCall(self.host, self.config)
        phone.server = mock.Mock()
        phone._on_event("mode", {"name": "nonsense"})
        self.assertEqual(self.config["mode"], "cloud")
        phone._on_event("mode", {"name": "opus"})
        self.wait("ready")
        sent = phone.server.send.call_args[0][0]
        self.assertEqual((sent["type"], sent["now"], sent["state"], len(sent["list"])), ("modes", "opus", "ready", 5))


if __name__ == "__main__":
    unittest.main()
