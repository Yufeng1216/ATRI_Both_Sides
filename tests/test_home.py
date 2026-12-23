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
sys.path.insert(0, os.path.join(ROOT, "app"))

from PyQt5.QtCore import QRect  # noqa: E402
from PyQt5.QtWidgets import QApplication  # noqa: E402

import home_company  # noqa: E402
import home_life  # noqa: E402
import home_plan  # noqa: E402
import home_world  # noqa: E402
from brain import tool_allowed  # noqa: E402
from features import Home  # noqa: E402

app = QApplication.instance() or QApplication([])
WHERE = {"sea": "home", "sleep": "home", "rose": "prince", "meet_prince": "prince", "burger": "sponge"}
CAN = [*WHERE, "dance", "greet", "follow"]


def node(code):
    out = subprocess.run(["node", "-e", code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
    if out.returncode:
        raise AssertionError(out.stderr)
    return json.loads(out.stdout)


class PlanTest(unittest.TestCase):
    def decide(self, answer, **more):
        self.asked = []
        ask = lambda system, user, **k: self.asked.append((system, user)) or answer  # noqa: E731
        return home_plan.decide(ask, "P", CAN, WHERE, "now", 15, "sailor", [], [], **more)

    def test_the_model_decides(self):
        self.assertEqual(self.decide('好的 {"do": "rose", "say": "去看看她"}'), ("rose", "去看看她", {}))
        self.assertIn("B-612", self.asked[0][1])
        self.assertIn("主人在电脑里给你做了一个家", self.asked[0][0])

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


class HomeTest(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.dir, True)
        for name, value in (("DATA", self.dir), ("missing", lambda: "")):
            p = mock.patch.object(home_world, name, value)
            p.start()
            self.addCleanup(p.stop)
        self.sent, self.tools, self.shown = [], {}, [True]
        engine = SimpleNamespace(tools=SimpleNamespace(add=lambda s, run: self.tools.update(schema=s, run=run)),
                                 asks_tools=[], ask=None, persona="P")
        h = self.host = SimpleNamespace(
            engine=engine, floor=SimpleNamespace(last=0.0), last_activity=time.time(), state={}, gated=False,
            pet=SimpleNamespace(geometry=lambda: QRect(500, 300, 200, 300)), save_state=lambda: None,
            ears=SimpleNamespace(listening=False), input_bar=SimpleNamespace(isVisible=lambda: False),
            visible=lambda: self.shown[0], busy=lambda: False, typing=lambda: False, on_call=lambda: False,
            on_phone=lambda: False, system_line=lambda t: None, on_status=lambda t: None,
            toggle_pet=lambda: self.shown.__setitem__(0, not self.shown[0]),
            send=lambda *a, **k: self.sent.append(a))
        self.home = Home(h, {"home_after_minutes": 45})
        self.addCleanup(self.home.stop)
        self.world = self.home.world = mock.Mock(ready=False, running=False, url="", where=WHERE, can=CAN)
        self.home.window = mock.Mock()
        p = mock.patch("features.home.full_screen", lambda: False)
        p.start()
        self.addCleanup(p.stop)

    def alone(self, minutes):
        self.home.user_at = self.host.last_activity = time.time() - minutes * 60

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
        self.assertTrue(self.home.at_home and self.home.icon.isVisible())
        self.assertFalse(self.shown[0])

    def test_her_own_remarks_do_not_count_as_you(self):
        self.alone(46)
        self.host.last_activity = self.host.floor.last = time.time()
        self.assertGreater(self.home.quiet(), 45 * 60)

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
        self.assertIn("ride_prince", what())
        self.assertIn("meet_sponge", what())
        self.home.come_back(tell=False)
        self.assertEqual(what(), ["go"])
        self.assertTrue(tool_allowed("at_home", "我们去你家玩吧"))
        self.assertFalse(tool_allowed("at_home", "（主人摸了摸你）"))
        self.assertTrue(self.home.asks("带我去你的星球看看"))
        self.assertFalse(self.home.asks("今天好累啊"))

    def test_asked_to_ride(self):
        self.home.go(visit=True)
        self.world.ready, self.world.url = True, "x"
        with mock.patch.object(self.home, "_think") as think:
            self.assertTrue(self.home.asks("我们一起去小王子那里吧"))
            self.tools["run"]("ride_prince")
            think.assert_called_with(("ride", "", {"to": "prince", "together": True}))
            self.home.asks("你去换睡衣")
            self.tools["run"]("dress_pajamas")
            think.assert_called_with(("dress", "", {"outfit": "pajamas", "together": False}))
            self.tools["run"]("meet_droid")
            think.assert_called_with(("meet_droid", "", {"together": False}))
            think.reset_mock()
            self.assertIn("做不了", self.tools["run"]("fly_moon"))
            think.assert_not_called()

    def test_you_on_the_whale_without_her(self):
        self.home.go(visit=True)
        self.world.ready, self.world.url = True, "x"
        with mock.patch.object(self.home, "_think") as think:
            self.home._on_world({"event": "ride", "to": "tokyo", "along": False})
            think.assert_not_called()  # she goes on with what she does
            self.home._on_world({"event": "you", "planet": "tokyo", "near": False})
            self.assertIn("另一颗星球：东京", self.home.context())
            self.home._on_world({"event": "ride", "to": "bamboo", "along": True})
            think.assert_called_with(("ride", "", {"to": "bamboo", "together": True}))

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
        way = node("const Tabby = require('./page/tabby'); const at = []; for (let t = 0; t < 600; t += 0.5) { const p = Tabby.at(t * 1000); at.push([p.x, p.z]) } console.log(JSON.stringify(at))")
        self.assertLess(max(abs(a[0] - b[0]) + abs(a[1] - b[1]) for a, b in zip(way, way[1:])), 3)

    def test_walking_straight_on_leads_round_the_planet(self):  # nothing in the way: back where you began, on the ground, no wall anywhere
        d = node("""const W=require('./page/walk');const P=require('./page/planet');const out=[];
            for(const o of P.LIST){W.data[o.key]=new Uint8Array(W.size(o)).fill(120);const me={x:o.mid[0]+3,y:64,z:o.mid[1],yaw:0.4,fall:0};const at={x:me.x,z:me.z};let far=0;let back=99;
              for(let i=0;i<4000;i++){W.step(o,me,{forward:true},0.016);const d=W.apart(o,at,me);far=Math.max(far,d);if(far>o.r*2.9)back=Math.min(back,d)}out.push([far/o.r,back])}
            console.log(JSON.stringify(out))""")
        for far, back in d:
            self.assertGreater(far, 2.9)  # the far side is pi radii away
            self.assertLess(back, 1.5)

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
