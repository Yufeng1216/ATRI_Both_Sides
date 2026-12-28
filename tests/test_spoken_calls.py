"""A tool call that came as text is a call: never shown, never read aloud (app/spoken_calls.py)."""
import os
import sys
import unittest
from json import dumps
from unittest import mock

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "app"), os.path.join(ROOT, "tests")]
import spoken_calls  # noqa: E402
import test_core  # noqa: E402

B = "<｜｜DSML｜｜ "
E = "</｜｜DSML｜｜ "
CALL = f'{B}calls>\n{B}invoke name="at_home">\n{B}parameter name="steps" string="false">[{{"do": "ride", "what": "tokyo"}}]{E}parameter>\n{E}invoke>\n{E}calls>'


def run(text, size):
    got = list(spoken_calls.pieces((text[i:i + size], []) for i in range(0, len(text), size)))
    return "".join(t for t, _ in got), [c for _, calls in got for c in calls]


class SpokenCallsTest(unittest.TestCase):
    def test_taken_out_however_it_is_cut(self):
        for size in (1, 2, 3, 7, 50, 1000):
            text, calls = run("好呀，这就走！" + CALL, size)
            self.assertEqual(text, "好呀，这就走！", size)
            self.assertEqual([c["function"] for c in calls], [{"name": "at_home", "arguments": {"steps": [{"do": "ride", "what": "tokyo"}]}}], size)

    def test_other_forms(self):
        one = '<|DSML|function_calls><|DSML|invoke name="get_weather"><|DSML|parameter name="city" string="true">123</|DSML|parameter></|DSML|invoke><|DSML|invoke name="b"></|DSML|invoke></|DSML|function_calls>'
        self.assertEqual([c["function"] for c in run(one, 5)[1]], [{"name": "get_weather", "arguments": {"city": "123"}}, {"name": "b", "arguments": {}}])
        self.assertEqual(run(CALL[:-40], 9)[1][0]["function"]["name"], "at_home")  # cut off at the end

    def test_words_are_left_alone(self):
        for text in ("1 < 2 | 3 > 2", "我<3你", "结尾是<", "a <| b"):
            for size in (1, 4, 99):
                self.assertEqual(run(text, size), (text, []))
        self.assertEqual(spoken_calls.words(CALL), "")

    def test_real_calls_go_through(self):
        self.assertEqual(list(spoken_calls.pieces([("嗯", []), ("", [{"id": "1"}])])), [("嗯", []), ("", [{"id": "1"}])])


class ChatTest(unittest.TestCase):
    def test_she_does_it_and_says_only_words(self):
        engine = next(getattr(c(), "_engine") for c in vars(test_core).values() if isinstance(c, type) and hasattr(c, "_engine"))("openai")
        ran, shown, sent = [], [], []
        engine.tools.add({"type": "function", "function": {"name": "at_home", "description": "", "parameters": {"type": "object", "properties": {}}}}, lambda a: ran.append(a) or "好，你现在就动身。")
        engine._plan_tools = lambda words: []

        def post(url, json=None, **k):
            sent.append(json)
            words = CALL if len(sent) == 1 else "我们走吧！"
            r = mock.MagicMock(status_code=200)
            r.__enter__.return_value = r
            r.iter_lines.return_value = [("data: " + dumps({"choices": [{"delta": {"content": words[i:i + 6]}}]})).encode() for i in range(0, len(words), 6)] + [b"data: [DONE]"]
            return r
        with mock.patch("brain.requests.post", post):
            engine.chat("陪我去东京", "陪我去东京", lambda: True, lambda *a: shown.append(a))
        self.assertEqual(ran, [[{"do": "ride", "what": "tokyo"}]])
        self.assertNotIn("DSML", str(shown))
        self.assertEqual(engine.history[-1]["content"], "我们走吧！")


if __name__ == "__main__":
    unittest.main()
