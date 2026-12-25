"""The CLI modes (cli_backend.py, atri_mcp.py) without any CLI or network beyond 127.0.0.1."""
import os
import queue
import sys
import tempfile
import threading
import unittest
from unittest import mock

import requests

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

import agy_acp
import cli_backend
import picture_notes
from cli_mode import CliMode
from atri_mcp import AtriMcp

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
        self.mcp = AtriMcp(lambda: [SCHEMA])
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


class FakeAgy:
    """`agy acp`: answers each prompt with `script(prompt, self)`, a list of session updates."""
    def __init__(self, script):
        self.script, self.lines, self.prompts, self.permits, self.up, self.opened = script, queue.Queue(), [], [], True, 0

    def alive(self):
        return self.up

    def kill(self):
        self.up = False
        self.lines.put(None)

    def send(self, m):
        method = m.get("method")
        if method is None:  # its answer to a question of ours
            self.permits.append(m["result"]["outcome"])
            return
        result = {}
        if method == "session/new":
            self.opened += 1
            result = {"sessionId": f"0000000{self.opened}-89ab-cdef-0123-456789abcdef"}
        if method == "session/prompt":
            self.prompts.append(m["params"]["prompt"])
            for update in self.script(self.prompts[-1], self):
                self.lines.put({"method": "session/update", "params": {"sessionId": m["params"]["sessionId"], "update": update}})
        self.lines.put({"id": m["id"], "result": result})

    def ask(self, tool):
        self.lines.put({"id": "1", "method": "session/request_permission", "params": {"toolCall": {"name": tool}, "options": [
            {"optionId": "no", "kind": "reject_once"}, {"optionId": "yes", "kind": "allow_once"}]}})


def words(text, message="step-1"):
    return {"sessionUpdate": "agent_message_chunk", "messageId": message, "content": {"type": "text", "text": text}}


class PictureTest(unittest.TestCase):
    """agy sees pictures only over ACP (agy_pictures.py)."""
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.kept = os.path.join(folder.name, "brain")
        self.script = lambda prompt, agy: [words("左边有个绿色三角形" if picture_notes.ASK in prompt[0]["text"] else "一个绿三角。")]
        for patch in (mock.patch.object(cli_backend, "WORK_DIR", folder.name), mock.patch.object(cli_backend, "AGY_KEPT", self.kept),
                      mock.patch.object(cli_backend, "find", return_value="agy.exe"), mock.patch.object(agy_acp.subprocess, "run"),
                      mock.patch.object(cli_backend, "_Process", side_effect=self.start)):
            patch.start()
            self.addCleanup(patch.stop)
        self.backend = cli_backend.Antigravity("agy.exe", "m", "low", lambda: [SCHEMA])
        self.addCleanup(self.backend.close)

    def start(self, cmd, cwd):
        self.assertIn("acp", cmd)
        self.assertIn("command(*)", cmd[cmd.index("--settings") + 1])
        self.agy = FakeAgy(lambda prompt, agy: self.script(prompt, agy))
        return self.agy

    def tidied(self):
        for t in threading.enumerate():
            if t is not threading.current_thread() and not t.daemon:
                t.join(5)

    def test_a_picture_you_send_goes_with_your_words(self):
        os.makedirs(os.path.join(self.kept, "00000001-89ab-cdef-0123-456789abcdef", ".user_uploaded"))
        out = list(self.backend.stream("人设", "这是什么", ["abc"], None, lambda: True))
        self.assertEqual(out, ["一个绿三角。"])
        self.assertEqual(self.agy.prompts, [[{"type": "text", "text": "这是什么"},
                                             {"type": "image", "mimeType": "image/jpeg", "data": "abc"}]])
        self.tidied()
        self.assertEqual(os.listdir(self.kept), [])  # agy keeps the picture itself: not of ours

    def test_a_few_words_of_it_stay(self):
        told = []
        self.backend.on_seen = told.append
        list(self.backend.stream("人设", "这是什么", ["abc"], None, lambda: True))
        self.tidied()
        self.assertEqual(told, ["左边有个绿色三角形"])
        self.assertEqual([len(p) for p in self.agy.prompts], [2, 1])  # asked in the same conversation, the picture is there

    def test_a_few_words_of_it_stay_when_she_was_cut_off(self):
        told = []
        self.backend.on_seen = told.append
        list(self.backend.stream("人设", "这是什么", ["abc"], None, lambda: False))
        self.tidied()
        self.assertEqual(told, ["左边有个绿色三角形"])

    def test_plain_conversations_are_deleted_too(self):
        ours, yours = "11111111-89ab-cdef-0123-456789abcdef", "22222222-89ab-cdef-0123-456789abcdef"
        for name in (ours, yours):
            os.makedirs(os.path.join(self.kept, name))
        self.backend.forget({ours, "..", ""})
        self.assertEqual(os.listdir(self.kept), [yours])

    def test_only_her_own_tools_are_allowed(self):
        def script(prompt, agy):
            for tool in ("mcp_atri_get_weather", "mcp_atri_other", "run_command"):
                agy.ask(tool)
            return [words("好。")]
        self.script = script
        list(self.backend.stream("人设", "这是什么", ["abc"], None, lambda: True))
        self.assertEqual([p["outcome"] for p in self.agy.permits], ["selected", "cancelled", "cancelled"])
        self.assertEqual(self.agy.permits[0]["optionId"], "yes")

    def test_a_picture_from_a_tool_is_shown_in_a_second_round(self):
        def blind(system, text, images, run, is_current):
            yield "我看看。"
            self.told = run("look_at_screen", {})
            self.assertFalse(is_current())
            yield "看不到。"
        out = list(self.backend.eyes.stream(blind, "人设", "屏幕上是什么", [], lambda name, args: ("标题：画图", ["abc"]), lambda: True))
        self.assertEqual(out, ["我看看。", None, "一个绿三角。"])
        self.assertEqual(self.told, ("标题：画图", []))
        text, picture = self.agy.prompts[0]
        self.assertEqual(picture["data"], "abc")
        for part in ("屏幕上是什么", "look_at_screen：标题：画图", "我看看。"):
            self.assertIn(part, text["text"])

    def test_without_pictures_nothing_changes(self):
        def blind(system, text, images, run, is_current):
            self.assertEqual((system, text), ("人设", "天气"))
            yield "我看看。"
            self.assertEqual(run("get_weather", {}), ("晴", []))
            self.assertTrue(is_current())
            yield None
            yield "晴天。"
        out = list(self.backend.eyes.stream(blind, "人设", "天气", [], lambda name, args: ("晴", []), lambda: True))
        self.assertEqual(out, ["我看看。", None, "晴天。"])
        cli_backend._Process.assert_not_called()

    def test_cut_off(self):
        self.assertEqual(list(self.backend.stream("人设", "这是什么", ["abc"], None, lambda: False)), [])

    def test_the_program_dies(self):
        self.script = lambda prompt, agy: agy.kill() or []
        with self.assertRaises(cli_backend.CliError):
            list(self.backend.stream("人设", "这是什么", ["abc"], None, lambda: True))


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

    def test_what_was_on_a_picture_stays_with_your_words(self):
        for words in ("这是什么", "（偷看了主人一眼）"):
            engine = self.chat(["一只猫。"], words)
            engine.cli.talk.on_seen("桌上有\n一只橘猫")
            self.assertEqual(engine.history[0], {**engine.history[0], "content": words, "seen": "桌上有 一只橘猫"})
            self.assertIn(words + "（图片里是：桌上有 一只橘猫）", engine._dialogue(engine.history))
            engine.history = []
            engine.cli.talk.on_seen("晚了")  # the chat was cleared
            self.assertEqual(engine.history, [])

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
