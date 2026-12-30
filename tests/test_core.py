"""Fast checks that need no model, microphone, camera or network.
Run from the project folder:  venv\\Scripts\\python.exe -m unittest discover tests"""
import os
import re
import subprocess
import sys
import time
import types
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))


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
        old = self.format(["喜欢：猫", "喜欢：咖啡", "在做：ATRI项目"])
        new = self.parse(self.merge(old, "- 删除：主人"))
        self.assertEqual(len(new), 3)

    def test_single_valued_is_replaced(self):
        old = self.format(["住在：北京"])
        self.assertEqual(self.parse(self.merge(old, "- 住在：上海")), ["住在：上海"])


class ReplyLengthTest(unittest.TestCase):
    """She does not make a speech every time (reply_length.py)."""

    def test_each_turn_gets_its_measure(self):
        import reply_length as r
        long, short = {"role": "assistant", "content": "[开心]" + "好" * 60}, {"role": "assistant", "content": "[开心]嗯！"}
        self.assertEqual(r.measure("我回来了", dice=lambda: 0.1), r.SHORT)
        self.assertEqual(r.measure("我回来了", dice=lambda: 0.9), r.SOME)
        self.assertEqual(r.measure("给我讲讲潮汐", [long, long]), r.FULL)
        self.assertEqual(r.measure("今天好累", [long, long]), r.WARM)
        self.assertEqual(r.measure("嗯嗯", [long, long], lambda: 0.9), r.SHORT)
        self.assertEqual(r.measure("嗯嗯", [short, short], lambda: 0.1), r.SOME)
        self.assertEqual(r.measure("（摸了摸你的头）"), "")

    def test_only_the_model_sees_it(self):
        import reply_length as r
        messages = [{"role": "system", "content": "a"}, {"role": "user", "content": "你好"}]
        self.assertTrue(r.add(messages, "你好")[-1]["content"].startswith("你好\n（"))
        self.assertEqual(messages[0]["content"], "a")


class IntentionsTest(unittest.TestCase):
    def setUp(self):
        import tempfile
        from intentions import Intentions
        self.dir = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.dir.name, "intentions.json")
        self.it = Intentions(self.path)
        self.now = time.mktime((2026, 12, 7, 9, 0, 0, 0, 0, -1))

    def tearDown(self):
        self.dir.cleanup()

    def test_parse_skip_past_and_duplicates(self):
        answer = ("- 2026-12-07 12:00 | 中午提醒主人吃饭\n"
                  "- 2026-12-06 08:00 | 已经过去的事\n"
                  "- 2026-12-08 08:30 | 问主人睡得好不好\n"
                  "随便一句不是格式的话\n"
                  "- 2026-12-08 09:00 | 问主人睡得好不好呀")
        self.assertEqual(self.it.add_from(answer, now=self.now), 2)
        self.assertEqual(self.it.add_from("无", now=self.now), 0)
        from intentions import Intentions
        self.assertEqual(len(Intentions(self.path).items), 2)  # saved

    def test_due_then_done_and_stale_dropped(self):
        self.it.add_from("- 2026-12-07 09:30 | 问问汇报准备得怎么样", now=self.now)
        self.assertIsNone(self.it.due(now=self.now))
        item = self.it.due(now=self.now + 3600)
        self.assertIn("汇报", item["text"])
        self.it.done(item)
        self.assertIsNone(self.it.due(now=self.now + 3600))
        self.it.add_from("- 2026-12-07 10:00 | 提醒主人喝水", now=self.now)
        self.assertIsNone(self.it.due(now=self.now + 3 * 86400))  # too old: dropped
        self.assertEqual(self.it.items, [])

    def test_remove_from_the_list(self):
        self.it.add_from("- 2026-12-07 12:00 | 中午提醒主人吃饭\n- 2026-12-08 08:30 | 问主人睡得好不好",
                         now=self.now)
        first = self.it.snapshot()[0]
        self.it.remove([first])
        from intentions import Intentions
        self.assertEqual([i["text"] for i in Intentions(self.path).items], ["问主人睡得好不好"])


class ReactionsTest(unittest.TestCase):
    def test_every_face_and_move_exists(self):
        import reactions
        from motions import ACTIONS, EXPRESSIONS
        for kind, (_, _, ways) in reactions.REACTIONS.items():
            for expression, actions, way, when in ways:
                self.assertIn(expression, EXPRESSIONS, kind)
                self.assertTrue(set(actions) <= set(ACTIONS), (kind, actions))
                self.assertIn(when, (None, "upset", "close", "late", "again"), kind)
        for expression, actions, _ in reactions.LIFTED:
            self.assertIn(expression, EXPRESSIONS)
            self.assertTrue(set(actions) <= set(ACTIONS))

    def test_moments_shape_the_pick(self):
        import reactions
        self.assertEqual(reactions.moments("很喜欢", "平常", 14, 1), {"close"})
        self.assertEqual(reactions.moments("很喜欢", "委屈", 1, 3), {"upset", "late", "again"})
        angry = {w[2] for w in reactions.REACTIONS["private"][2] if w[3] == "again"}
        for _ in range(30):  # poked there again and again: only the angry ways
            self.assertIn(reactions.pick("private", {"again"})[4], angry)
        calm = {w[2] for w in reactions.REACTIONS["head"][2] if w[3] is None}
        for _ in range(30):  # nothing special: never the sulky or sleepy ways
            self.assertIn(reactions.pick("head", set())[4], calm)
        last = reactions.pick("face", set())[4]
        self.assertNotEqual(reactions.pick("face", set(), last)[4], last)


class PhoneCallTest(unittest.TestCase):
    """手机通话: the phone's audio goes through the same listening as the microphone."""

    def test_remote_call_hears_phone_audio(self):
        import numpy as np
        import call as call_mod
        heard = []
        c = call_mod.Call({"asr_threshold": 0.02}, on_level=lambda v: None,
                          on_speech=lambda: heard.append("speech"), on_text=lambda t: None, on_error=print)
        import tempfile
        log = os.path.join(tempfile.mkdtemp(), "call_log.txt")
        with mock.patch.object(call_mod, "started") as mic, mock.patch.object(call_mod, "LOG_FILE", log):
            self.assertTrue(c.start(remote=True))
            mic.assert_not_called()  # no device is opened here
        c.feed(np.zeros(1000, dtype=np.float32))
        self.assertEqual(len(c.pending), 1000 - call_mod.BLOCK)  # whole 50 ms blocks only
        loud = np.sin(np.arange(call_mod.RATE) / 3.0).astype(np.float32) * 0.3
        c.feed(loud)
        time.sleep(0.2)
        self.assertTrue(c.talking)
        self.assertIn("speech", heard)
        c.hang_up()
        self.assertFalse(c.remote)
        c.feed(loud)  # after hanging up: ignored
        self.assertFalse(c.talking)

    def _over_her(self, mic, gain):
        """She talks for 3 s; mic(i) is what else the microphone hears from block i on. Did it cut her off?"""
        import numpy as np
        import call as call_mod
        cut = []
        c = call_mod.Call({"asr_threshold": 0.02}, on_level=lambda v: None, on_speech=lambda: cut.append(1),
                          on_text=lambda t: None, on_error=print)
        c.active, n, clock = True, call_mod.BLOCK, [1000.0]
        rng = np.random.default_rng(1)
        with mock.patch.object(call_mod.time, "time", lambda: clock[0]):
            c.play_env, c.play_started = np.full(60, 0.2, dtype=np.float32), clock[0]
            for i in range(60):
                clock[0] += 0.05
                t = np.arange(i * n, (i + 1) * n) / call_mod.RATE
                her = np.sin(2 * np.pi * 260 * t) * 0.2 * 1.41 * gain
                c._block((her + rng.normal(0, 0.0004, n) + mic(i, t, rng)).astype(np.float32))
        time.sleep(0.05)
        return bool(cut)

    def test_a_soft_voice_cuts_in_on_headphones(self):
        import numpy as np
        voice = lambda i, t, rng: 0.011 * sum(np.sin(2 * np.pi * 140 * k * t) / k for k in (1, 2, 3)) * (i >= 30)
        keys = lambda i, t, rng: rng.normal(0, 0.012, len(t)) * (i >= 30 and i % 2) * np.exp(-np.arange(len(t)) / 200)
        self.assertTrue(self._over_her(voice, 0.001))
        self.assertFalse(self._over_her(keys, 0.001))  # typing does not
        self.assertFalse(self._over_her(lambda i, t, rng: 0, 0.001))
        self.assertFalse(self._over_her(lambda i, t, rng: 0, 0.3))  # nor does she herself, out of the speakers

    def test_a_new_icon_has_a_new_address(self):  # or the phone keeps the old one
        import asyncio
        import tempfile

        import phone
        with tempfile.TemporaryDirectory() as d:
            icon, pages = os.path.join(d, "icon.png"), []
            server = phone.PhoneServer.__new__(phone.PhoneServer)
            server.config, server.image = {"phone_icon": icon}, icon
            for picture in (b"one", b"one", b"two"):
                with open(icon, "wb") as f:
                    f.write(picture)
                pages.append(re.findall(r'"(/icon\.png[^"]*)"', asyncio.run(server._index(None)).text))
        self.assertEqual([len(p) for p in pages], [2, 2, 2])
        self.assertEqual(pages[0], pages[1])
        self.assertNotEqual(pages[1], pages[2])

    def test_phone_line_waits_for_the_start_up_question(self):
        from types import SimpleNamespace
        import phone_call
        host = SimpleNamespace(state={"phone_on": True}, gated=True)
        with mock.patch.object(phone_call.PhoneCall, "switch") as switch:
            pc = phone_call.PhoneCall(host, {})
            switch.assert_not_called()  # nothing listens before the question is answered
            pc.unlocked()
            switch.assert_called_once_with(True)

    def test_no_window_comes_up_for_a_phone_line_left_on(self):
        from types import SimpleNamespace
        import phone_call
        lines, shown = [], []
        host = SimpleNamespace(state={"phone_on": True}, gated=True, system_line=lines.append, on_status=lines.append,
                               show_history=lambda: shown.append(1), save_state=lambda: None, call=SimpleNamespace(active=False, remote=False))
        server = mock.Mock(url="https://her.example", pin="000000")
        with mock.patch.object(phone_call, "PhoneServer", return_value=server), mock.patch.object(phone_call.tunnel_mod, "wanted", return_value=False):
            pc = phone_call.PhoneCall(host, {})
            pc.unlocked()
            pc._on_ready(server.url, "")
            self.assertEqual((shown, any("000000" in line for line in lines)), ([], True))  # the code is written there all the same
            pc.switch(False)
            pc.switch(True)  # by hand: you want to see it
            pc._on_ready(server.url, "")
            self.assertEqual(shown, [1])


class TunnelConfigTest(unittest.TestCase):
    def test_routes_phone_host_to_the_page(self):
        import json, tempfile
        import tunnel
        d = tempfile.mkdtemp()
        creds = os.path.join(d, "abc.json")
        with open(creds, "w") as f:
            json.dump({"TunnelID": "abc-123"}, f)
        with mock.patch.object(tunnel, "CONFIG_FILE", os.path.join(d, "t.yml")):
            path = tunnel.write_config({"phone_host": "atri.example.com", "phone_port": 8765}, creds)
            import yaml
            with open(path, encoding="utf-8") as f:
                cfg = yaml.safe_load(f)
        self.assertEqual(cfg["tunnel"], "abc-123")
        self.assertEqual(cfg["ingress"][0], {"hostname": "atri.example.com", "service": "http://localhost:8765"})
        self.assertEqual(cfg["ingress"][-1], {"service": "http_status:404"})
        self.assertTrue(tunnel.wanted({"phone_tunnel_credentials": creds}))
        self.assertFalse(tunnel.wanted({}))


class VisionTest(unittest.TestCase):
    """Pictures (看屏幕, the camera) go with one request, in each backend's own form."""

    def test_encode_shrinks(self):
        import base64, io
        from PIL import Image
        import vision
        b64 = vision.encode(Image.new("RGB", (3000, 1500), "white"))
        self.assertEqual(Image.open(io.BytesIO(base64.b64decode(b64))).size, (1024, 512))

    def _engine(self, api):
        import tempfile
        import brain
        d = tempfile.mkdtemp()
        persona = os.path.join(d, "p.md")
        with open(persona, "w", encoding="utf-8") as f:
            f.write("persona")
        config = {"history_file": os.path.join(d, "h.json"), "persona_file": persona,
                  "memory_file": os.path.join(d, "m.md"), "history_max_messages": 10,
                  "num_ctx": 4096, "num_predict": 100, "keep_alive": "1m", "chat_model": "m",
                  "chat_url": "http://x", "api": api, "tools_enabled": True, "user_name": "主人"}
        return brain.ChatEngine(config)

    def test_both_backends_get_the_picture_and_history_does_not(self):
        import brain
        for api in ("ollama", "openai"):
            engine = self._engine(api)
            with mock.patch.object(brain, "cloud_api_key", lambda c: "k"):
                body = engine._body(engine._messages("看看", ["QUJD"]), stream=True)
            last = body["messages"][-1]
            if api == "ollama":
                self.assertEqual(last["images"], ["QUJD"])
            else:
                self.assertEqual(last["content"][1]["image_url"]["url"], "data:image/jpeg;base64,QUJD")
            self.assertNotIn("images", engine._messages("下一句")[-1])

    def test_tool_pictures_follow_the_results(self):
        engine = self._engine("ollama")
        engine.tools.run = lambda name, args, **k: ("窗口文字", [], ["SU1H"])
        messages = []
        engine._run_tool_calls([{"function": {"name": "look_at_screen", "arguments": {}}}],
                               messages, [], lambda *a: None, asked="看看我的屏幕")
        self.assertEqual(messages[-1]["role"], "user")
        self.assertEqual(messages[-1]["images"], ["SU1H"])

    def test_only_your_own_words_decide_tools(self):
        """The phone hint ("在哪", "看不见你") must not send every sentence through the planner."""
        import phone_call
        engine = self._engine("ollama")
        planned = []
        engine._plan_tools = lambda words: planned.append(words) or []
        engine._stream = lambda *a, **k: ("嗯嗯", [], True)
        noop = lambda *a: None
        engine.chat(f"今天好累\n{phone_call.HINT}", "今天好累", lambda: True, noop)
        self.assertEqual(planned, [])
        engine.chat(f"明天天气怎么样\n{phone_call.HINT}", "明天天气怎么样", lambda: True, noop)
        self.assertEqual(planned, ["明天天气怎么样"])

    def test_messages_sent_in_a_row_all_reach_her(self):
        """Sending again before she answers cuts the first reply off, not your first words."""
        engine = self._engine("openai")
        engine.tools = None
        seen = []
        current = {"n": 1}

        def stream(payload, parser, is_current, on_event, retries):
            seen.append([m["content"] for m in payload["messages"][1:]])
            if current["n"] == 1:  # the first reply is cut off after a few words
                current["n"] = 2
                return "嗯？你", [], True
            return "好的，两件事都记下了。", [], True

        engine._stream = stream
        engine._body = lambda messages, stream, **k: {"messages": messages}
        first = {"n": 1}
        engine.chat("帮我记一下买牛奶", "帮我记一下买牛奶", lambda: first["n"] == 1, lambda *a: None)
        first["n"] = 2
        engine.chat("还有鸡蛋", "还有鸡蛋", lambda: True, lambda *a: None)
        self.assertTrue(any("帮我记一下买牛奶" in c for c in seen[-1]))  # still has the first words
        self.assertEqual([m["content"] for m in engine.history],
                         ["帮我记一下买牛奶", "嗯？你", "还有鸡蛋", "好的，两件事都记下了。"])

    def test_tools_without_pictures_still_give_three(self):
        from tools import Tools
        t = Tools({"vision": True})
        self.assertEqual(len(t.run("play_game", {})), 3)
        camera = next(s for s in t.schemas if s["function"]["name"] == "look_through_camera")
        self.assertIn("画面", camera["function"]["description"])


class PhonePhotoTest(unittest.TestCase):
    """拍照分享: a photo from the phone on a call."""

    def _jpeg_with_exif(self):
        import base64, io
        from PIL import Image
        img = Image.new("RGB", (2000, 1000), "red")
        exif = Image.Exif()
        exif[0x010F] = "PhoneMaker"  # any metadata: it must not reach the model
        buf = io.BytesIO()
        img.save(buf, "JPEG", exif=exif)
        return base64.b64encode(buf.getvalue()).decode()

    def test_checked_shrunk_and_metadata_dropped(self):
        import base64, io
        from PIL import Image
        import phone_photo
        out = phone_photo.picture(self._jpeg_with_exif())
        img = Image.open(io.BytesIO(base64.b64decode(out)))
        self.assertEqual(img.size, (1024, 512))
        self.assertEqual(len(img.getexif()), 0)
        self.assertIsNone(phone_photo.picture("not base64!"))
        self.assertIsNone(phone_photo.picture(base64.b64encode(b"just text").decode()))

    def test_photo_on_hold_resumes_quietly_and_reaches_her(self):
        from types import SimpleNamespace
        import phone_call
        sent, lines = [], []
        call = SimpleNamespace(active=True, remote=True, pause=lambda: None)
        host = SimpleNamespace(state={}, gated=True, call=call, reply_text="", busy=lambda: False,
                               hush=lambda: None, system_line=lines.append,
                               send=lambda *a, **k: sent.append((a, k)))
        pc = phone_call.PhoneCall(host, {})
        pc.server = SimpleNamespace(send=lambda obj: None)
        pc._on_event("picking", {})
        pc._hold()  # the camera hid the page
        pc.held_since -= 60  # long enough that a plain return would get a "line dropped" remark
        pc._on_event("photo", {"data": self._jpeg_with_exif()})
        self.assertFalse(pc.held)
        self.assertEqual(len(sent), 1)  # only the photo turn, no remark
        args, kwargs = sent[0]
        self.assertEqual(len(kwargs["images"]), 1)
        self.assertIn("照片", args[1])
        self.assertIn("拍照", lines[0])


class LatencyTest(unittest.TestCase):
    def test_one_line_per_turn_waits_for_the_phone(self):
        import tempfile
        from latency import Trace
        path = os.path.join(tempfile.mkdtemp(), "latency.txt")
        trace = Trace(path)
        trace.mark("play")  # no turn yet: ignored
        now = time.time()
        trace.begin(now - 1.0, now - 0.4, now - 0.1, phone=True)
        for step in ("first_word", "first_word", "first_sentence", "voice", "play"):
            trace.mark(step)
        self.assertFalse(os.path.exists(path))  # still waiting for the phone
        trace.mark("phone")
        with open(path, encoding="utf-8") as f:
            lines = f.read().splitlines()
        self.assertEqual(len(lines), 1)
        self.assertIn("heard 0.60  asr 0.90  first_word 1.", lines[0])
        self.assertIn("phone 1.", lines[0])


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
    on_phone = lambda self: False
    typing = lambda self: self._typing

    def send(self, display, prompt, record_as=None, from_user=True, images=None):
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

    def test_closed_until_the_start_question_is_answered(self):
        self.host.gated = True
        self.assertFalse(self.floor.free())
        self.host.gated = False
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
            md.requires("onnxruntime-gpu")
        except md.PackageNotFoundError:
            self.skipTest("onnxruntime not installed")
        self.assertTrue(any("语音合成" in f for f in found))

    def test_the_voice_loads_after_qt(self):  # moved.py: Qt's old C++ runtime must not be the first
        for first in ("moved, PyQt5.QtWidgets", "moved, PyQt5.QtWidgets, sherpa_onnx", "moved, home_world"):
            r = subprocess.run([sys.executable, "-c", f"import {first}, onnxruntime"], cwd=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"), capture_output=True, text=True, errors="replace")
            self.assertEqual(r.returncode, 0, first + r.stderr[-300:])

    def test_current_install_is_fine(self):
        import selfcheck
        self.assertEqual(selfcheck.problems(), [])


class SwitchTest(unittest.TestCase):
    """陪伴: what she says when you switch something is heard too."""
    def test_every_switch_speaks_and_only_the_last_word_counts(self):
        import moved
        moved.application(sys.argv)
        import gui
        from features.idle_talk import IdleTalk
        from features.base import Floor
        host, said, notes = FakeHost(), [], []
        host.floor, host.system_line, host.say_line = Floor(host, 3), lambda t: None, lambda text, face: said.append((text, face))
        b = IdleTalk(host, {"idle_chat_enabled": True, "idle_min_minutes": 5, "idle_max_minutes": 9})
        b.timer.stop()
        b.set_enabled(False)
        b.set_enabled(True)
        self.assertEqual(said, b.lines()[::-1])
        her = types.SimpleNamespace(gen_id=4, lined=None, on_phone=lambda: False, _busy=lambda: False, quick_note=lambda *a: notes.append(a))
        her._say_line = lambda text, face: (setattr(her, "gen_id", her.gen_id + 1), notes.append(text))
        say = lambda text: gui.Atri.say_line(her, text, "开心")  # noqa: E731
        say("一")
        her._busy = lambda: True
        say("二")                 # she is still at the last one: this takes its place
        her.gen_id += 1           # an answer to you has begun
        say("三")
        self.assertEqual(notes, ["一", "二"])


class MurmurTest(unittest.TestCase):
    """voice.py: a small fixed word comes from the cache at once, beside the reply, and is not taken for it."""

    def test_from_the_cache_or_not_at_all(self):
        import tempfile
        import voice
        from subtitles import Subtitles
        with tempfile.TemporaryDirectory() as d, mock.patch.object(voice, "CACHE_DIR", d), mock.patch.object(voice, "AUDIO_DIR", d):
            v = voice.Voice.__new__(voice.Voice)
            v.enabled, v.ready, v.cache_tag, v.lines, heard = True, True, "t", [("问题", "期待")], []
            v.on_audio = lambda *a: heard.append(a)
            v.keep_ready([("抓到你啦", "撒娇"), ("问题", "期待")])
            self.assertEqual(v.lines, [("问题", "期待"), ("抓到你啦", "撒娇")])
            self.assertFalse(v.murmur(3, "抓到你啦", "撒娇"))
            open(v._line_path("抓到你啦", "撒娇"), "wb").close()
            self.assertTrue(v.murmur(3, "抓到你啦", "撒娇"))
            self.assertFalse(v.murmur(3, "（睡着了，嘴角弯了一下）", "困倦"))   # nothing to be heard there
            self.assertEqual([(a[0], a[2], a[3]) for a in heard], [(3, "", [])])
            held, shown = Subtitles(v), []
            held.put(lambda: shown.append(1))
            held.began(heard[0][1])
            self.assertEqual(shown, [])
            held.began("tts_1.wav")
            self.assertEqual(shown, [1])


if __name__ == "__main__":
    unittest.main()
