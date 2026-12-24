"""The CLI modes (cli_backend.py, pet_mcp.py) without any CLI or network beyond 127.0.0.1."""
import os
import sys
import tempfile
import threading
import unittest
from unittest import mock

import requests

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

import cli_backend
from cli_mode import CliMode
from pet_mcp import PetMcp

SCHEMA = {"type": "function", "function": {"name": "get_weather", "description": "天气",
                                           "parameters": {"type": "object", "properties": {}}}}


class PromptTest(unittest.TestCase):
    def test_fixed_part_is_apart_from_what_changes(self):
        fixed, text, images = cli_backend.split_prompt([
            {"role": "system", "content": "人设\n\n【当前信息】\n现在是九点。"},
            {"role": "user", "content": "早"}, {"role": "assistant", "content": "早呀"},
            {"role": "user", "content": "这是什么", "images": ["abc"]}])
        self.assertEqual(fixed, "人设")
        self.assertIn("主人：早\n你：早呀", text)
        self.assertIn("现在是九点", text)
        self.assertTrue(text.endswith("这是什么"))
        self.assertEqual(images, ["abc"])


    def test_task_with_a_picture_in_openai_form(self):
        from brain import _openai_messages
        messages = _openai_messages([{"role": "system", "content": "看图"},
                                     {"role": "user", "content": "这是什么", "images": ["abc"]}])
        self.assertEqual(cli_backend.split_prompt(messages), ("看图", "这是什么", ["abc"]))


class McpTest(unittest.TestCase):
    def setUp(self):
        self.mcp = PetMcp(lambda: [SCHEMA])
        self.addCleanup(self.mcp.close)

    def post(self, method, params=None, headers=None):
        return requests.post(self.mcp.url, json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params or {}},
                             headers=self.mcp.headers if headers is None else headers, timeout=5)

    def test_needs_the_token(self):
        self.assertEqual(self.post("tools/list", headers={}).status_code, 401)

    def test_lists_and_calls(self):
        self.assertEqual(self.post("tools/list").json()["result"]["tools"][0]["name"], "get_weather")
        call = {"name": "get_weather", "arguments": {"city": "北京"}}
        self.assertIn("不能使用", self.post("tools/call", call).json()["result"]["content"][0]["text"])
        self.mcp.run = lambda name, args: (args["city"] + "晴", ["pic"])
        content = self.post("tools/call", call).json()["result"]["content"]
        self.assertEqual((content[0]["text"], content[1]["data"]), ("北京晴", "pic"))


class CommandTest(unittest.TestCase):
    """The agents' own tools must stay off."""
    def command(self, cls):
        with tempfile.TemporaryDirectory() as folder, mock.patch.object(cli_backend, "WORK_DIR", folder):
            backend = cls("x.exe", "m", "low", lambda: [SCHEMA])
            self.addCleanup(backend.close)
            return backend.command("人设")

    def test_claude(self):
        cmd = self.command(cli_backend.ClaudeCode)
        self.assertEqual(cmd[cmd.index("--tools") + 1], "")
        self.assertIn("--strict-mcp-config", cmd)

    def test_agy(self):
        cmd = self.command(cli_backend.Antigravity)
        self.assertIn("command(*)", cmd[cmd.index("--settings") + 1])

    def test_paid_keys_are_not_passed_on(self):
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": "x", "OPENAI_API_KEY": "x"}), \
                mock.patch.object(cli_backend.subprocess, "Popen") as popen:
            popen.return_value.stdout = popen.return_value.stderr = []
            cli_backend._Process(["x"], ".")
        self.assertFalse({"ANTHROPIC_API_KEY", "OPENAI_API_KEY"} & set(popen.call_args[1]["env"]))


class FakeCli:
    def __init__(self, script):
        self.script = script

    def stream(self, system, text, images, run_tool, is_current):
        for step in self.script:
            if isinstance(step, Exception):
                raise step
            if isinstance(step, tuple):
                self.answer = run_tool(*step)
                yield None
            else:
                yield step


class ReplyTest(unittest.TestCase):
    def chat(self, script, words="北京天气怎么样"):
        import brain
        engine = brain.ChatEngine.__new__(brain.ChatEngine)
        engine.config = {"cli": "claude", "label": "Opus", "chat_model": "deepseek", "cloud_api_key": "k"}
        fake = FakeCli(script)
        with mock.patch.object(cli_backend, "make", return_value=fake):
            engine.cli = CliMode(engine.config, lambda: [], lambda: True)
        engine.mind, engine.minded = mock.Mock(), []
        engine.first_min = 4
        engine.tools = mock.Mock()
        engine.tools.run.return_value = ("晴", [("站", "http://x")], [])
        engine.lock, engine.history = threading.Lock(), []
        for name in ("save_history", "_save_last_talk", "_maybe_update_memory"):
            setattr(engine, name, mock.Mock())
        engine._messages = lambda prompt, images=None: [{"role": "system", "content": "s"},
                                                        {"role": "user", "content": prompt}]
        engine._payload = lambda *a, **k: {}
        engine._plan_tools = mock.Mock(return_value=[])
        engine._run_tool_calls = mock.Mock()
        engine._stream = mock.Mock(return_value=("云端回答", [], True))
        self.events = []
        engine.chat(words, words, lambda: True, lambda *e: self.events.append(e))
        return engine

    def test_tool_and_history(self):
        engine = self.chat(["我看看。", ("get_weather", {"city": "北京"}), "今天是晴天哦。"])
        self.assertEqual(engine.cli.talk.answer[0], "晴")
        self.assertEqual([m["content"] for m in engine.history], ["北京天气怎么样", "我看看。今天是晴天哦。"])
        self.assertIn("sources", [e[0] for e in self.events])
        engine._stream.assert_not_called()

    def test_tool_you_did_not_ask_for_is_refused(self):
        engine = self.chat([("open_app", {"name": "UU远程"}), "好的。"])
        engine.tools.run.assert_not_called()

    def test_failure_falls_back_and_rests(self):
        engine = self.chat([cli_backend.CliError("limit reached")])
        engine._stream.assert_called_once()
        self.assertEqual(engine.history[-1]["content"], "云端回答")
        self.assertFalse(engine.cli.ready())

    def test_what_she_starts_herself_uses_the_cli_too(self):
        engine = self.chat(["在忙吗？"], words="（主动找主人聊天）")
        engine._stream.assert_not_called()
        self.assertEqual(engine.history[-1]["content"], "在忙吗？")

    def test_tasks_use_the_cli_too(self):
        engine = self.chat(["好"])
        body = {"messages": [{"role": "system", "content": "s"}, {"role": "user", "content": "写日记"}]}
        with mock.patch("brain.requests.post") as post:
            self.assertEqual(engine._complete(body, 5), ("好", []))
            post.assert_not_called()


if __name__ == "__main__":
    unittest.main()
