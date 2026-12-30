"""她的家 (home_plan, home_life, features/home.py): what she may do there and when she goes.
Neither a model nor the world runs here."""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import unittest
from types import SimpleNamespace
from unittest import mock

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "app"), os.path.join(ROOT, "tests")]

import moved  # noqa: E402  before Qt
from PyQt5.QtCore import QRect  # noqa: E402

import home_company  # noqa: E402
import home_eyes  # noqa: E402
import home_life  # noqa: E402
import home_pace  # noqa: E402
import home_plan  # noqa: E402
import home_world  # noqa: E402
from brain import tool_allowed  # noqa: E402
from features import Home  # noqa: E402
from shares import SHARES, shares, side_by_side  # noqa: E402
from status import Status  # noqa: E402

app = moved.application()
WHERE = {"sea": "home", "sleep": "home", "rose": "prince", "meet_prince": "prince", "burger": "sponge"}
CAN = [*WHERE, "dance", "greet", "follow"]


def node(code):
    out = subprocess.run(["node", "-e", code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
    if out.returncode:
        raise AssertionError(out.stderr)
    return json.loads(out.stdout)


def node_shares(code):  # a long list, each share of it in a process of its own: all the answers in one list
    found = []
    for code_, out, err in shares(code, os.path.join(ROOT, "home")):
        if code_:
            raise AssertionError(err[-1500:])
        found += json.loads(out)
    return found


class PlanTest(unittest.TestCase):
    def decide(self, answer, **more):
        self.asked = []
        ask = lambda system, user, **k: self.asked.append((system, user)) or answer  # noqa: E731
        return home_plan.decide(ask, "P", CAN, WHERE, "now", 15, "sailor", [], [], **more)

    def test_the_model_decides(self):
        self.assertEqual(self.decide('好的 {"do": "rose", "say": "去看看她"}'), ("rose", "去看看她", {}))
        self.assertIn("B-612", self.asked[0][1])
        self.assertIn("主人在电脑里给你搭了一个小世界", self.asked[0][0])

    def test_she_may_go_her_own_way_while_you_are_there(self):
        you = home_company.Company()
        you.enter()
        you.moved("tokyo", False)
        what = self.decide('{"do": "rose", "say": "", "then": "风好大"}', with_you=True, you=you.words("home"))
        self.assertEqual(what, ("rose", "", {"then": "风好大"}))
        self.assertIn("另一颗星球：东京", self.asked[0][1])
        self.assertIn("follow", self.decide('{"do": "follow"}', with_you=True)[0])
        self.assertNotEqual(self.decide('{"do": "follow"}')[0], "follow")  # nobody there to follow

    def test_the_names_are_written_once(self):
        told = home_plan.PLACE + home_plan.STORY + json.dumps(home_plan.NPCS, ensure_ascii=False)
        for name in ("萝卜星", "B-612", "比奇堡", "双日星", "东京", "和平谷"):
            self.assertIn(name, home_plan.STORY)
        for old in ("风铃谷", "团子山", "发条镇", "云栖山", "会馆", "竹隐镇"):
            self.assertNotIn(old, told)

    def test_habit_when_the_model_fails(self):
        def broken(*a, **k):
            raise OSError("down")
        step = home_plan.decide(broken, "P", CAN, WHERE, "now", 15, "sailor", [], [])
        self.assertIn(step[0], CAN)
        self.assertNotIn(step[0], home_plan.WITH_YOU)

    def test_meeting_somebody(self):
        made = home_plan.create(lambda s, u, **k: "[开心]我从萝卜星来！" if made_line(s) else "", "P", "meet_prince", "now", "sailor", [])
        self.assertIn(made["line"], home_plan.NPCS["prince"]["lines"])
        self.assertEqual(made["reply"], "我从萝卜星来！")

    def test_painting(self):
        rows = ["b" * 12] * 12
        made = home_plan.create(lambda *a, **k: json.dumps({"title": "海", "rows": rows}), "P", "paint", "now", "sailor", [])
        self.assertEqual(made, {"title": "海", "picture": rows})
        self.assertIsNone(home_plan.picture('{"rows": ["b"]}'))


def made_line(system):
    return any(line in system for line in home_plan.NPCS["prince"]["lines"])


class LifeTest(unittest.TestCase):
    def test_kept(self):
        with tempfile.TemporaryDirectory() as d:
            life = home_life.Life(d)
            life.outfit, life.seen = "sundress", True
            life.made("letter", {"text": "主人你好"})
            again = home_life.Life(d)
            self.assertEqual((again.outfit, again.seen), ("sundress", True))
            self.assertTrue(again.letters[0].startswith("主人你好"))
            with open(os.path.join(d, "小本子.md"), encoding="utf-8") as f:
                self.assertIn("给主人的信", f.read())


class PaceTest(unittest.TestCase):
    def test_she_takes_her_time(self):
        for _ in range(20):
            self.assertGreaterEqual(home_pace.rest(True, True, 0), 70)  # longest after a wish of yours
            self.assertLess(home_pace.rest(False, True, 0), 60)
        self.assertGreater(home_pace.rest(False, False, 4 * 3600), home_pace.rest(False, False, 60))

    def test_she_does_not_go_to_bed_on_you(self):
        self.assertTrue(home_pace.awake(True, 60))
        self.assertFalse(home_pace.awake(True, home_pace.UP + 1))
        self.assertFalse(home_pace.awake(False, 60))

    def test_what_she_comes_from(self):
        self.assertEqual(home_pace.before([], True, 1), "")
        self.assertIn("主人叫你做的", home_pace.before(["浇了花"], True, 2))
        self.assertNotIn("主人叫你", home_pace.before(["浇了花"], False, 0))


class HomeTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.dir, True)
        for name, value in (("DATA", self.dir), ("missing", lambda: "")):
            p = mock.patch.object(home_world, name, value)
            p.start()
            self.addCleanup(p.stop)
        self.sent, self.tools, self.shown, self.lived = [], {}, [True], []
        engine = SimpleNamespace(tools=SimpleNamespace(vision=False, add=lambda s, run: self.tools.update(
            {"look": run} if s["function"]["name"] == home_eyes.TOOL else {"schema": s, "run": run})),
                                 asks_tools=[], ask=None, persona="P", lived=self.lived.append)
        h = self.host = SimpleNamespace(
            engine=engine, floor=SimpleNamespace(last=0.0), last_activity=time.time(), state={}, gated=False,
            avatar=SimpleNamespace(place=lambda: QRect(500, 300, 200, 300)), save_state=lambda: None,
            ears=SimpleNamespace(listening=False), input_bar=SimpleNamespace(isVisible=lambda: False),
            visible=lambda: self.shown[0], busy=lambda: False, typing=lambda: False, on_call=lambda: False,
            on_phone=lambda: False, hush=lambda: None, system_line=lambda t: None, on_status=lambda t: None,
            toggle_avatar=lambda: self.shown.__setitem__(0, not self.shown[0]),
            send=lambda *a, **k: self.sent.append(a), voice=mock.Mock())
        self.home = Home(h, {"home_after_minutes": 45})
        self.addCleanup(self.home.stop)
        self.world = self.home.world = mock.Mock(ready=False, running=False, url="", where=WHERE, can=CAN)
        self.home.window = mock.Mock()
        p = mock.patch("features.home.full_screen", lambda: False)
        p.start()
        self.addCleanup(p.stop)

    def alone(self, minutes):
        self.home.user_at = self.host.last_activity = time.time() - minutes * 60

    def test_she_leaves_it_at_your_talk(self):  # nothing new and no word to herself while you two talk, nor right after
        self.home.go(visit=True)
        self.world.ready, self.home.next_at = True, 0.0
        self.home.step = ("tea", "", {})  # her own idea, from before
        self.home._on_world({"event": "chat", "text": "你好"})
        self.assertIsNone(self.home.step)
        self.assertTrue(self.home.talking())
        self.home.step, self.home.wished = ("tea", "", {}), True  # but what you asked for is done
        self.home._converse()
        self.assertIsNotNone(self.home.step)
        self.home.talk_at = time.time() - 121
        self.assertFalse(self.home.talking())
        script = ("const { Hush } = require('./home/hush'); let l = {}; const h = new Hush(() => l); const o = [h.on(9e6)]; h.talk(9e6);"
                  "o.push(h.on(9e6 + 119e3), h.on(9e6 + 121e3)); l = { call: true }; o.push(h.on(2e7)); l = {}; o.push(h.on(2e7 + 5e4), h.on(3e7)); console.log(JSON.stringify(o))")
        out = subprocess.run(["node", "-e", script], cwd=ROOT, capture_output=True, text=True).stdout
        self.assertEqual(json.loads(out), [False, True, False, True, True, False])

    def test_her_words_are_held_against_what_is_so(self):
        home, calls = self.home, []
        home.go(visit=True)
        self.world.ready, self.world.can, self.world.where = True, [*CAN, "car", "getout", "taiyaki"], {**WHERE, "car": "tokyo", "taiyaki": "tokyo"}
        home.planet = "tokyo"
        home.you.moved("tokyo", True, "坐在自己的黑色小车里")
        self.assertIn("你还在车外", home.context())
        home._think = lambda step=None: calls.append(step[0])
        home.heard_you("快上车")
        self.assertTrue(home.asks("快上车"))
        home.truth.said("嘿嘿，我坐好啦，出发！")  # she is not: then she comes
        self.assertEqual(calls, ["car"])
        home._on_world({"event": "her", "planet": "tokyo", "walks": False, "car": True})
        self.assertIn("副驾驶", home.context())
        self.assertIn("副驾驶", dict(home.status())["位置"])
        self.assertIn("已经坐在", home.ask("car"))
        with mock.patch("home_truth.threading.Thread", lambda target, args, daemon: SimpleNamespace(start=lambda: target(*args))):
            asked = self.host.engine.ask = mock.Mock(return_value="taiyaki")
            calls.clear()
            time.sleep(0.02)
            home.heard_you("去吃个鲷鱼烧吧")
            home.truth.said("好呀，我这就去买！")  # promised, and nobody started
            self.assertEqual(calls, ["taiyaki"])
            home.truth.said("好呀，我这就去买！")  # once for one answer
            home.heard_you("今天真冷")
            home.truth.said("是呢，我也觉得好冷了。")
            self.assertEqual(asked.call_count, 1)
        home.doing = ("car", time.time(), {"asked": True})
        home._on_world({"event": "done", "what": "car", "ok": False, "text": "追不上，没能上车", "planet": "tokyo"})
        self.assertIn("没能上车", self.sent[-1][1])
        self.assertIn("没能上车", self.lived[-1])

    def test_goes_only_after_long(self):
        self.alone(20)
        self.home.tick()
        self.assertFalse(self.home.at_home)
        self.world.start.assert_not_called()
        self.alone(44.5)
        self.home.tick()
        self.world.start.assert_called()  # already warming up
        self.assertFalse(self.home.at_home)
        self.alone(46)
        self.home.tick()
        self.assertTrue(self.home.at_home)
        self.assertFalse(self.shown[0])

    def test_her_own_remarks_do_not_count_as_you(self):
        self.alone(46)
        self.host.last_activity = self.host.floor.last = time.time()
        self.assertGreater(self.home.quiet(), 45 * 60)

    def test_quit_on_the_icon_shuts_the_world(self):  # you inside or not
        for visit in (False, True):
            self.home.go(visit=visit)
            self.home.did = ["弹了钢琴"]
            self.assertEqual([t for t, _ in self.home.icon.actions_], ["进入世界", "退出"])
            self.world.quit.reset_mock()
            self.home.window.close.reset_mock()
            self.home.shut()
            self.assertFalse(self.home.at_home or self.home.visiting or self.home.icon.isVisible())
            self.home.window.close.assert_called()
            self.world.quit.assert_called_once()
        self.assertEqual(self.sent, [])

    def test_a_new_world_waits_for_the_old_one(self):  # which hangs, and is ended by force
        def program(*a, **k):
            return popen([sys.executable, "-c", "import time; time.sleep(30)"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        popen, world = subprocess.Popen, home_world.World()
        with mock.patch.object(home_world.subprocess, "Popen", side_effect=program), mock.patch.object(home_world, "PATIENCE", 0.5), \
                mock.patch.object(home_world.subprocess, "run", side_effect=lambda *a, **k: old.kill()):
            world.start()
            old = world.proc
            world.quit()
            world.start()
            self.assertFalse(world.running)
            end = time.time() + 10
            while not world.running and time.time() < end:
                time.sleep(0.05)
            self.assertTrue(world.running and old.poll() is not None and world.proc is not old)
            new = world.proc
            new.kill()
            new.wait()

    def test_her_icon_is_there_only_without_a_window(self):
        self.home.go()
        with mock.patch("features.home.QTimer.singleShot", lambda ms, f: f()):
            self.assertFalse(self.home.icon.isVisible())
            self.home._on_world({"event": "pages", "n": 1})
            self.assertFalse(self.home.icon.isVisible())
            self.home._on_world({"event": "pages", "n": 0})  # you closed the window, she stays
            self.assertTrue(self.home.at_home and self.home.icon.isVisible())
            self.home._on_world({"event": "pages", "n": 1})
            self.assertFalse(self.home.icon.isVisible())

    def test_a_page_that_begins_again_does_not_end_the_visit(self):  # however long it takes, as long as Edge has the window
        waits = []
        with mock.patch.object(self.home, "available", lambda: True), mock.patch("features.home.QTimer.singleShot", lambda ms, f: waits.append(f)):
            self.home.visit()
            self.home._on_world({"event": "pages", "n": 1})
            self.home.window.open = True
            self.home._on_world({"event": "pages", "n": 0})
            for _ in range(12):
                waits.pop()()
            self.assertTrue(self.home.visiting)
            self.home.window.open = False  # and now it is really shut
            waits.pop()()
            self.assertFalse(self.home.visiting)

    def test_a_page_that_dies_is_opened_again_and_one_that_only_goes_is_not(self):  # (no memory left while a festival was being put up)
        for word, opened in ((False, 2), (True, 1)):
            waits = []
            with mock.patch.object(self.home, "available", lambda: True), mock.patch("features.home.QTimer.singleShot", lambda ms, f: waits.append(f)):
                self.home.died, self.world.url = [], "x"
                self.home.window.show.reset_mock()
                self.home.visit()
                self.home._on_world({"event": "page", "url": "x"})
                self.home.window.show.reset_mock()
                self.home._on_world({"event": "pages", "n": 1})
                self.home.window.open = True
                if word:
                    self.home._on_world({"event": "bye"})
                self.home._on_world({"event": "pages", "n": 0})
                for _ in range(20):
                    waits.pop()()
                self.assertEqual(self.home.window.show.call_count, opened - 1)
                self.assertTrue(self.home.visiting)
                self.home._on_world({"event": "pages", "n": 1})
                self.home.come_back()

    def test_you_are_let_in_as_soon_as_there_is_a_page_and_she_stays_where_she_lives(self):
        with mock.patch.object(self.home, "available", lambda: True):
            self.home.visit()
        self.world.url = "x"
        self.home._on_world({"event": "page", "url": "x"})  # her little server is still starting
        self.home._on_world({"event": "ready"})
        self.assertEqual([c for c in self.world.send.call_args_list if c.args[0] == "enter"], [mock.call("enter")])
        self.assertEqual(self.home.window.show.call_args.args[0], "x?visit")
        self.home._on_world({"event": "entered"})
        self.assertIsNone(self.home.step)  # on the carrot star: she does not fly over unasked

    def test_the_gear_in_the_window_leads_in_and_out(self):
        self.home.go()
        with mock.patch.object(self.home, "available", lambda: True):
            self.home._on_world({"event": "door", "way": "in"})
        self.assertTrue(self.home.at_home and self.home.visiting)
        self.home._on_world({"event": "door", "way": "out"})
        self.assertFalse(self.home.at_home or self.home.visiting)
        self.world.quit.assert_called()

    def test_the_phone_rests_while_you_are_in_there(self):
        import phone_call
        call = [False]
        h, sent = self.host, []
        h.call = SimpleNamespace(active=False, remote=True)
        h.home, h.toggle_call = self.home, lambda remote=False: (call.__setitem__(0, not call[0]), setattr(h.call, "active", call[0]))
        pc = phone_call.PhoneCall(h, {})
        pc.server = SimpleNamespace(send=sent.append)
        self.home.visited.connect(pc.home_changed)
        h.on_phone = lambda: pc.active
        self.home.go()  # alone: the phone works, and a call does not fetch her back
        self.shown[0] = False
        pc._on_event("start", {})
        self.home._live(time.time())
        self.assertTrue(pc.active and self.home.at_home)
        with mock.patch.object(self.home, "available", lambda: True):
            self.home.visit()  # you come in: that line is closed
            self.assertFalse(pc.active)
            self.assertEqual(sent[-1]["call"], "together")
            pc._on_event("start", {})
            self.assertFalse(pc.active)
        self.home.come_back(tell=False)
        self.assertEqual(sent[-1]["call"], "idle")
        pc._on_event("start", {})
        self.assertTrue(pc.active)

    def test_the_icon_brings_her_back(self):
        self.home.go()
        self.home.did = ["弹了一首钢琴曲"]
        self.home.icon.clicked.emit()
        self.assertFalse(self.home.at_home or self.home.icon.isVisible())
        self.assertTrue(self.shown[0])
        self.assertIn("弹了一首钢琴曲", self.sent[0][1])
        self.assertIn("弹了一首钢琴曲", self.home.context())

    def test_what_her_tool_offers(self):
        what = lambda: self.tools["schema"]["function"]["parameters"]["properties"]["what"]["enum"]  # noqa: E731
        self.assertEqual(what(), ["go"])
        self.home.go()
        one = self.tools["schema"]["function"]["parameters"]["properties"]["steps"]["items"]["properties"]
        self.assertIn("give", one["do"]["enum"])
        self.assertIn("meet_sponge", one["what"]["description"])
        self.assertIn("prince", one["what"]["description"])
        self.home.come_back(tell=False)
        self.assertEqual(what(), ["go"])
        self.assertTrue(tool_allowed("at_home", "我们去你家玩吧"))
        self.assertFalse(tool_allowed("at_home", "（主人摸了摸你）"))
        self.assertTrue(self.home.asks("带我去你的星球看看"))
        self.assertFalse(self.home.asks("今天好累啊"))

    def test_her_own_eyes(self):
        self.assertIn("不在小星球上", self.tools["look"]({})[0])
        self.home.at_home = True
        eyes = self.home.eyes
        self.world.send = lambda what, id: eyes.heard({"id": id, "picture": "abc", "names": [["雷门", 5]]})
        for sees in (True, False):  # a model that cannot see gets it in words only
            eyes.vision = sees
            text, images = self.tools["look"]({})
            self.assertIn("雷门（约 5 步）", text)
            self.assertEqual(images, ["abc"] if sees else [])
        self.assertEqual(eyes.waiting, {})

    def test_you_pat_and_hug_her(self):
        self.home.at_home = True
        for kind in ("pat", "hug"):
            self.home._on_world({"event": "touch", "kind": kind, "asleep": False})
        self.assertEqual(len(self.sent), 1)  # she speaks of it once in a while, not every time
        self.assertIn("摸了摸你的头", self.sent[0][1])
        self.assertEqual(self.lived, ["主人摸了摸你的头"])
        self.home.touched_at = 0.0
        self.home._on_world({"event": "touch", "kind": "pat", "asleep": True})
        self.assertEqual(len(self.sent), 1)  # she sleeps on
        self.assertIn("睡着了", self.lived[-1])

    def test_what_she_lets_out_while_you_hold_her_is_heard_too(self):
        self.home.at_home, said, speaking = True, [], [False]
        self.host.murmur = lambda text, tone: not speaking[0] and (said.append((text, tone)) or True)
        self.home._on_world({"event": "touch_word", "kind": "pat", "text": "诶嘿嘿……"})
        self.assertEqual(said, [("诶嘿嘿……", "撒娇")])
        self.world.send.assert_called_once_with("word", text="诶嘿嘿……")
        speaking[0] = True   # in the middle of saying something else: neither seen nor heard
        self.home._on_world({"event": "touch_word", "kind": "hug", "text": "抓到你啦"})
        self.world.send.assert_called_once()
        keeps = self.host.voice = mock.Mock()
        self.home._on_world({"event": "ready", "words": {"pat": ["诶嘿嘿……"], "asleep": ["嗯……唔……"]}})
        keeps.keep_ready.assert_called_once_with([("诶嘿嘿……", "撒娇"), ("嗯……唔……", "困倦")])

    def test_asked_to_ride(self):
        self.home.go(visit=True)
        self.world.ready, self.world.url = True, "x"
        with mock.patch.object(self.home, "_think") as think:
            self.assertTrue(self.home.asks("我们一起去小王子那里吧"))
            self.tools["run"]("ride_prince")
            think.assert_called_with(("ride", "", {"to": "prince", "together": True, "asked": True}))
            self.home.asks("你去换睡衣")
            self.tools["run"]("dress_pajamas")
            think.assert_called_with(("dress", "", {"outfit": "pajamas", "together": False, "asked": True}))
            self.tools["run"]("meet_droid")
            think.assert_called_with(("meet_droid", "", {"together": False, "asked": True}))
            think.reset_mock()
            self.assertIn("没听懂", self.tools["run"]("fly_moon"))
            think.assert_not_called()

    def test_a_voice_chat_stays_on_its_side_of_the_door(self):
        h, call = self.host, [False]
        h.on_call, h.toggle_call, h.hush = lambda: call[0], lambda: call.__setitem__(0, not call[0]), mock.Mock()
        h.ears = SimpleNamespace(listening=False, cancel=mock.Mock())
        call[0] = True  # opened on the desktop
        self.home.go(visit=True)
        self.assertFalse(call[0])
        call[0] = h.ears.listening = True  # opened in there
        self.home.did = ["弹了钢琴"]
        self.home.come_back()
        self.assertFalse(call[0])
        h.ears.cancel.assert_called()
        h.hush.assert_called_once()
        self.assertEqual(self.sent, [])  # and she does not start talking on the desktop
        self.assertIn("弹了钢琴", self.home.told)  # but she remembers

    def test_you_on_the_whale_without_her(self):
        self.home.go(visit=True)
        self.world.ready, self.world.url = True, "x"
        with mock.patch.object(self.home, "_think") as think:
            self.home._on_world({"event": "ride", "to": "tokyo", "along": False})
            think.assert_not_called()  # she goes on with what she does
            self.home._on_world({"event": "you", "planet": "tokyo", "near": False})
            self.assertIn("另一颗星球：东京", dict(self.home.status())["主人"])
            self.home._on_world({"event": "ride", "to": "bamboo", "along": True})
            think.assert_called_with(("ride", "", {"to": "bamboo", "together": True, "asked": True}))

    def test_she_knows_where_she_is_now_not_where_she_said_she_was(self):
        h = self.host
        h.home, h.away, h.runner = self.home, lambda: self.home.at_home, SimpleNamespace(playing=lambda: False)
        h.form = SimpleNamespace(life=SimpleNamespace(words=lambda: "坐在主人的窗口上沿"), wish=lambda: "他想让你叫雪纺来")
        status = Status(h, os.path.join(self.dir, "status.md"))
        self.addCleanup(lambda: status.timer.stop())
        now = lambda: dict(status.lines())  # noqa: E731
        self.assertIn("桌面", now()["位置"])
        self.assertEqual((now()["正在做"], now()["主人刚说的"]), ("坐在主人的窗口上沿", "他想让你叫雪纺来"))
        self.home.go(visit=True)
        self.world.ready, self.world.url = True, "x"
        self.home._on_world({"event": "her", "planet": "tokyo", "ride": ""})
        self.home._on_world({"event": "you", "planet": "tokyo", "near": True})
        self.assertIn("东京", now()["位置"])
        self.assertIn("就在你身边", now()["主人"])
        self.home.step = ("sleep", "好困，回家啦", {})
        self.home._begin()
        self.assertIn("正要坐大肥鱼巴士去萝卜星", now()["正在做"])
        self.home._on_world({"event": "her", "planet": "tokyo", "ride": "home"})
        self.assertIn("飞往萝卜星", now()["位置"])
        self.home._on_world({"event": "her", "planet": "home", "ride": ""})  # she sleeps for hours: nothing is "done" yet
        self.assertIn("萝卜星", now()["位置"])
        self.assertNotIn("东京", now()["位置"])
        self.assertIn(home_plan.WHAT["sleep"][0], now()["正在做"])
        self.assertNotIn("走路", now()["正在做"])
        self.home._on_world({"event": "her", "planet": "home", "ride": "", "walks": True})
        self.assertIn("这会儿正在走路", now()["正在做"])
        self.assertIn("另一颗星球：东京", now()["主人"])
        words = status.beside("你在哪？")
        self.assertTrue(words.startswith("你在哪？\n"))
        self.assertIn("以这里为准", words)
        status.save()
        with open(status.path, encoding="utf-8") as f:
            self.assertIn("萝卜星", f.read())
        self.assertEqual([x for x in self.lived if "萝卜星" in x], ["坐大肥鱼巴士到了萝卜星"])
        self.assertIn("说了一句“好困，回家啦”", self.lived)
        self.home.come_back(tell=False)
        self.assertIn("已经不在星球上", now()["位置"])
        self.assertIn("主人的桌面", self.lived[-1])

    def test_she_knows_what_you_are_at(self):
        self.home.go(visit=True)
        self.home._on_world({"event": "you", "planet": "home", "near": True, "does": "坐在栈桥尽头看海"})
        self.assertIn("就在你身边，正坐在栈桥尽头看海", dict(self.home.status())["主人"])

    def test_the_hour_you_turn_is_not_hers(self):  # she is told it only looks so, and what the weather is where she is
        self.home.go(visit=True)
        self.home._on_world({"event": "sky", "hour": 22})
        self.home._on_world({"event": "weather", "told": "下着大雪"})
        self.assertIn("现实时间没有变", dict(self.home.status())["天色"])
        self.assertNotIn("天气", dict(self.home.status()))
        self.home.planet = "tokyo"
        self.assertIn("下着大雪", dict(self.home.status())["天气"])
        self.home._on_world({"event": "sky", "hour": None})
        self.assertNotIn("天色", dict(self.home.status()))

    def test_what_she_did_goes_into_the_chat(self):
        self.home.go()
        self.home.doing = ("gacha", time.time(), {})
        self.home._on_world({"event": "done", "what": "gacha", "ok": True, "planet": "tokyo", "text": "坐大肥鱼巴士去了东京，扭了一个扭蛋"})
        self.assertEqual(self.lived[-1], "扭了一个扭蛋")

    def test_nobody_talks_to_her_there_while_you_only_watch(self):
        self.home.go()
        with mock.patch.object(self.home, "_on_talk") as talk:
            self.home._on_world({"event": "chat", "text": "喂"})
            talk.assert_not_called()
            self.home.go(visit=True)
            self.home._on_world({"event": "chat", "text": "喂"})
            talk.assert_called_with("chat", "喂")
        self.assertIn("和平谷", self.home.context())

    def test_on_the_desktop_she_knows_the_planets(self):
        for name in home_plan.NAMES.values():
            self.assertIn(name, self.home.context())

    def test_she_hears_the_others_only_when_told_so(self):
        self.home.go(visit=True)
        self.assertNotIn("你好呀", self.home.context())
        self.home._on_world({"event": "heard", "who": "小王子", "text": "你好呀"})
        self.assertIn("小王子说“你好呀”", self.home.context())


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class WorldTest(unittest.TestCase):
    def test_camera_ease(self):
        result = node("""
        const C = require('./page/camera_ease'), assert = require('node:assert/strict')
        const E = require('./page/eye'), o = require('./page/planet').get('home')
        const wall = (width, high) => {
          const field = E.field(o), p = (x, y) => ({x, y: o.r + 1 + y, z: 3})
          const a = p(-width/2, 0), b = p(width/2, high)
          field.fill(a, b, p(a.x, high)); field.fill(a, b, p(b.x, 0))
          E.data.home = field.done()
          const at = {x: 2, y: 65.55, z: 3}, dir = {x: 0, y: 0, z: 1}
          return E.clear('home', at, dir, 6, () => 64).limit
        }
        assert.equal(wall(.2, 4), 99); assert.equal(wall(.8, 1.7), 99)
        assert(wall(3, 4) < 3)
        const walk = fps => {
          const dt = 1 / fps
          let s = C.step(null, 5, 99, 99, dt)
          const move = (hit, side = 99, far = 5) => {
            s = C.step(s, far, hit, side, dt)
            assert(s.now <= hit && s.now <= far)
            return s.now
          }
          for (let i = 0; i < fps * 25; i++) assert.equal(move(99), 5)
          let along = null
          for (let i = 0; i < fps; i++) {
            const at = {x: 2 + i / fps, y: 65.55, z: 5.5}
            const hit = E.clear('home', at, {x: 1, y: 0, z: 0}, 5, () => 64)
            along = C.follow(along, 5, true, false, false, true, hit, dt)
            assert.equal(along.now, 5)
          }
          const wheel = far => {
            along = C.follow(along, far, true, false, false, true, {limit: 2}, dt)
            return along.now
          }
          assert.equal(wheel(16), 2)
          assert(wheel(17) > 2 && along.now < 17)
          for (let i = 0; i < fps * 3; i++) wheel(17)
          assert.equal(along.now, 17)
          assert(wheel(15) < 17 && along.now > 2)
          for (let i = 0; i < fps * 3; i++) wheel(15)
          assert.equal(along.now, 2)
          for (let i = 0; i < fps; i++) move(5 - 2 * i / fps)
          move(3)
          const held = s.now
          for (let i = 0; i < fps; i++) assert(Math.abs(move(i % 3 ? 3.08 : 99) - held) < .13)
          const before = s.now
          for (let i = 0; i < fps; i++) { move(99); if (i < fps * .25) assert.equal(s.now, before) }
          for (let i = 0; i < fps * 3; i++) {
            const last = s.now
            assert(move(99) - last <= 7.2 * dt)
          }
          const out = s.now
          assert(out > 4 && out < 5)
          assert.equal(move(99, 99, 2), 2)
          assert.equal(move(3, 99, 7), 3)
          return out
        }
        console.log(JSON.stringify([30, 60, 144].map(walk)))
        """)
        self.assertLess(max(result) - min(result), 0.04)

    def test_both_sides_know_the_same_things(self):
        if not os.path.isdir(os.path.join(ROOT, "home", "node_modules")):
            self.skipTest("run setup_home.bat")
        d = node("const l=require('./life');const P=require('./page/planet');"
                 "console.log(JSON.stringify({can:l.ACTIVITIES,where:l.WHERE,planets:P.LIST.map(o=>o.key)}))")
        self.assertEqual(set(d["can"]) - {"ride"}, set(home_plan.WHAT))
        self.assertEqual(set(d["planets"]), set(home_plan.PLANETS))
        self.assertLessEqual(set(d["where"].values()), set(d["planets"]))

    def test_every_planet_is_whole(self):  # somebody lives there, there is something to do, and one can walk to it
        if not os.path.isdir(os.path.join(ROOT, "home", "node_modules")):
            self.skipTest("run setup_home.bat")
        self.assertEqual(node("require('./check').check().then((w) => console.log(JSON.stringify(w)))"), [])

    def test_the_tabby_bus_keeps_to_the_clock(self):  # the page and the world work out alike where it is, and it never jumps
        way = node("const Tabby = require('./page/tabby'); const W = require('./page/walk'); const o = require('./page/planet').get('tokyo'); const at = (t) => { const p = Tabby.at(t * 1000); return { x: o.mid[0] + p.x, z: o.mid[1] + p.z } }; let far = 0; for (let t = 0; t < 600; t += 0.5) far = Math.max(far, W.apart(o, at(t), at(t + 0.5))); console.log(far / (0.5 * require('./page/tokyo_map').cat.LONG / (Tabby.ROUND - Tabby.WAIT)))")
        self.assertLess(way, 1.3)  # never much faster than it walks

    def test_walking_straight_on_leads_round_the_planet(self):  # nothing in the way: back where you began, on the ground, no wall anywhere
        d = node("""const W=require('./page/walk');const P=require('./page/planet');const out=[];
            for(const o of P.LIST){W.data[o.key]=new Uint8Array(W.size(o)).fill(120);const me={x:o.mid[0]+3,y:64,z:o.mid[1],yaw:0.4,fall:0};const at={x:me.x,z:me.z};let far=0;let back=99;
              for(let i=0;i<9000&&back>1;i++){W.step(o,me,{forward:true},0.016);const d=W.apart(o,at,me);far=Math.max(far,d);if(far>o.r*2.9)back=Math.min(back,d)}out.push([far/o.r,back])}
            console.log(JSON.stringify(out))""")
        for far, back in d:
            self.assertGreater(far, 2.9)  # the far side is pi radii away
            self.assertLess(back, 1.5)

    def test_the_sky_keeps_still_while_you_walk_straight_on(self):  # it turns as much on the map as you do, so on the screen not at all
        off = node("""
            const W = require('./page/walk'); const P = require('./page/planet'); let off = 0; let most = 0
            for (const o of P.LIST) for (let i = 0; i < 24; i++) { // nothing in the way
              W.data[o.key] = new Uint8Array(W.size(o)).fill(W.level(64)); const a = i * 1.9; const r = 2 + i * 2.2
              const me = { x: o.mid[0] + Math.cos(a) * r, y: 64, z: o.mid[1] + Math.sin(a) * r, yaw: i * 0.7, fall: 0 }; const yaw = me.yaw; let sky = 0; let v = W.way(o, me.x, me.z)
              for (let n = 0; n < 300; n++) { W.step(o, me, { forward: 1 }, 1 / 30); const w = W.way(o, me.x, me.z); sky += W.veer(v, w); v = w }
              const d = me.yaw - yaw - sky; off = Math.max(off, Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))); most = Math.max(most, Math.abs(sky))
            }
            console.log(JSON.stringify([off, most]))""")
        self.assertLess(off[0], 0.02)
        self.assertGreater(off[1], 1)  # and that is a lot, on a little planet

    def test_the_little_globe_has_you_in_the_middle_and_ahead_above(self):
        off = node("""
            global.Walk = require('./page/walk'); const G = require('./page/globe'); const P = require('./page/planet'); let mid = 0; let up = 0
            for (const o of P.LIST) { G.MARKS[o.key].forEach((m) => { if (Math.abs(Math.hypot(...G.spot(o, m)) - 1) > 1e-6) mid = 9 })
              for (let i = 0; i < 20; i++) { // two steps ahead of you, whichever way you look, lies straight above you on it
                const x = o.mid[0] + Math.cos(i) * i; const z = o.mid[1] + Math.sin(i) * i; const me = { x, y: 64, z, yaw: i * 0.7, fall: 0 }; const see = G.view(o, x, z, me.yaw)
                mid = Math.max(mid, Math.hypot(...see(Walk.way(o, x, z)).slice(0, 2))); Walk.data[o.key] = new Uint8Array(Walk.size(o)).fill(Walk.level(64)); for (let n = 0; n < 15; n++) Walk.step(o, me, { forward: 1 }, 1 / 30)
                const at = see(Walk.way(o, me.x, me.z)); up = Math.max(up, Math.abs(at[0])); if (at[1] < 0.02) up = 9
              } }
            console.log(JSON.stringify([mid, up]))""")
        self.assertLess(off[0], 1e-6)
        self.assertLess(off[1], 0.01)

    def test_there_is_a_way_to_every_place_of_every_planet(self):  # from the whale's stop, as the golden dust shows it
        far = node("""
            const P = require('./page/planet'); const Walk = global.Walk = require('./page/walk'); const G = require('./page/globe'); const { aim, way } = require('./guide_work'); const bad = []
            for (const o of P.LIST) { const from = Walk.open(o, { x: o.stop[0] + 1, z: o.stop[2] + 1 }); for (const m of G.MARKS[o.key]) {
              const [x, z] = Walk.flat(o, G.spot(o, m)); aim({ key: o.key, x, z }); const r = way(from); const e = r && r.out[r.out.length - 1]; const off = e ? Walk.apart(o, { x: e[0], z: e[1] }, { x, z }) : 99
              if (off > (m[0] === '自由女神像' ? 11 : 7)) bad.push([o.key, m[0], off]) } } // (the statue stands in the water)
            console.log(JSON.stringify(bad))""")
        self.assertEqual(far, [])

    def test_a_nod_is_a_nod(self):
        said = node("""global.window = {}; global.THREE = require('three'); const E = require('./page/vr_eyes.js'); const T = (pitch, yaw) => Array.from({ length: 90 }, (_, i) => [i * 14, yaw(i * 0.014), pitch(i * 0.014)]); const { sin, min, max } = Math; const still = () => 0
            console.log(JSON.stringify([E.read(T((t) => 0.12 * sin(t * 14), (t) => 0.01 * sin(t * 5))), E.read(T((t) => 0.02 * sin(t * 9), (t) => 0.2 * sin(t * 12))), E.read(T((t) => 0.1 * t, (t) => 0.6 * t)), E.read(T((t) => -0.4 * min(1, t * 2), still)), E.read(T((t) => (t < 0.63 ? -0.25 * sin(t * 5) : 0), still), true), E.read(T(still, (t) => 0.5 * max(0, sin(t * 4))), true)]))""")
        self.assertEqual(said, ["nod", "shake", "", "", "nod", ""])  # looking about, down at one's feet, or aside is no answer

    def test_every_place_on_the_map_has_its_picture(self):
        r = subprocess.run(["node", "-e", """global.window = {}; require('./page/globe_signs.js'); const G = window.GlobeSigns; const M = require('./page/globe').MARKS; const bad = []
            for (const [k, l] of Object.entries(M)) for (const m of l) if (!G.of(k, m[0])) bad.push(k + ' ' + m[0]); for (const k in G.S) if (/undefined|NaN/.test(G.S[k])) bad.push(k); if (bad.length) { console.log(bad.join()); process.exit(1) }"""], cwd=os.path.join(ROOT, "home"), capture_output=True, text=True, encoding="utf-8", timeout=60)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)

    def test_the_globe_is_as_big_as_its_planet(self):
        wide = node("const G = require('./page/globe'); const o = {}; for (const p of require('./page/planet').LIST) o[p.key] = [p.r, G.wide(p)]; console.log(JSON.stringify(o))")
        self.assertEqual(wide["prince"][1], 116)
        by_size = sorted(wide.values())
        self.assertEqual([w for _, w in by_size], sorted(w for _, w in by_size))
        self.assertGreater(wide["tokyo"][1], wide["home"][1])
        self.assertLess(wide["tokyo"][1], 300)

    def test_every_seat_can_be_walked_to_and_left(self):
        wrong = node_shares("""
            let k = 0; const { SEATS, near } = require('./seats'); const Lookout = require('./page/lookout'); const { route } = require('./route'); const { load } = require('./bake'); const Walk = require('./page/walk'); const P = require('./page/planet'); load('ground.bin'); const wrong = []
            for (const o of P.LIST) for (const s of SEATS[o.key].filter(() => k++ % SHARES === SHARE)) {
              if (o.key === 'tokyo' && s.at[1] > Lookout.Y - 1) { const p = { x: s.at[0], y: Lookout.Y, z: s.at[2] }; if (near(o.key, p, null) !== s) wrong.push('roof: ' + s.does); continue } // one is on the roof already (test_home_town.py)
              if (o.key === 'tokyo' && (s.at[1] > 66 || s.at[1] < 63)) continue // up in the hotel, in the tower of flats, under the streets (test_home_town.py)
              const from = Walk.open(o, { x: o.spawn[0] + 0.5, z: o.spawn[2] + 0.5 }); const goal = { x: s.at[0], z: s.at[2] }; const way = route(o, { ...from, y: 64 }, goal); const end = way[way.length - 1] || from
              const p = { x: end.x, y: Walk.high(Walk.at(o, Walk.way(o, end.x, end.z))), z: end.z }; if (s.own ? Walk.apart(o, end, goal) > 1.6 : !near(o.key, p, null)) wrong.push(o.key + ' ' + s.does + ' ' + Walk.apart(o, end, goal).toFixed(1))
              if (near(o.key, { x: goal.x, y: s.at[1], z: goal.z }, goal) === s) wrong.push('hers: ' + s.does) }
            console.log(JSON.stringify(wrong))""")
        self.assertEqual(wrong, [])

    def test_she_gets_everywhere_on_foot(self):  # all she can do, once, with a clock of its own
        home = os.path.join(ROOT, "home")
        does = json.loads(subprocess.run(["node", "-p", "JSON.stringify(Object.keys(require('./life').DO))"], cwd=home, capture_output=True, encoding="utf-8", check=True).stdout)
        does = [d for d in does if d not in ("car", "getout")]  # those need your car and you in it: test_home_car.py
        size = -(-len(does) // SHARES)
        for code, out, err in side_by_side([["node", "rehearse.js", *does[n:n + size]] for n in range(0, len(does), size)], home):  # one after the other within a share, from where the last thing left her
            self.assertEqual(code, 0, out[-2000:] + err[-1500:])

    def test_the_graphics_card_bends_like_the_camera(self):
        d = node("""const P=require('./page/planet');const out=[];
            const V=(x,y,z)=>({x,y,z,clone(){return V(this.x,this.y,this.z)},lerp(o,k){this.x+=(o.x-this.x)*k;this.y+=(o.y-this.y)*k;this.z+=(o.z-this.z)*k;return this}});
            for(const o of P.LIST){const top=P.bend(V(o.mid[0],63,o.mid[1]));const side=P.bend(V(o.mid[0]+o.r*Math.PI/2,63,o.mid[1]));
              out.push([top.y-o.space[1]-o.r, side.x-o.space[0]-o.r, side.y-o.space[1]])}
            console.log(JSON.stringify(out))""")
        self.assertLess(max(abs(v) for row in d for v in row), 3)  # on the ball, a quarter round it
        self.assertLess(max(abs(v) for row in d[1:2] for v in row), 1e-6)


class PrivacyTest(unittest.TestCase):
    def test_only_this_computer(self):
        for name in ("server.js", "view.js"):
            with open(os.path.join(ROOT, "home", name), encoding="utf-8") as f:
                self.assertTrue(re.search(r"127\.0\.0\.1", f.read()), name)


if __name__ == "__main__":
    unittest.main()
