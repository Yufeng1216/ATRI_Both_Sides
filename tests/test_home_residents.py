"""The residents (home/residents.js, app/home_residents.py): their files, their day, and how they get to know somebody.
No model and no network runs here."""
import json
import os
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
sys.path[:0] = [os.path.join(ROOT, "app")]

import moved  # noqa: E402

import home_residents  # noqa: E402
import resident_model  # noqa: E402
import resident_sight  # noqa: E402
from cli_backend import CliError  # noqa: E402

app = moved.application()
WHO = {"id": "vivi", "name": "薇薇", "nick": "薇薇", "age": 19, "about": "甜点学徒。", "character": "爱撒娇。", "likes": "草莓。", "speech": "软软的。", "home": {"city": "tokyo"}, "looks": "穿绿围裙的女孩",
       "past": [{"when": "十一岁", "what": "给妈妈做的蛋糕，晚上在垃圾桶里看见了它", "felt": "脸很烫", "weight": 5, "trust": 3}]}
MAYA = {**WHO, "id": "maya", "name": "玛雅", "nick": "玛雅", "looks": "紫色长发的女孩", "past": []}


class World:
    def __init__(self):
        self.got = []

    def send(self, cmd, **more):
        self.got.append((cmd, more))


class MindTest(unittest.TestCase):
    """No model answers here unless the test gives its words: self.says is what it is asked and answers."""
    def setUp(self):
        self.dir = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.dir, True)
        self.world, self.asked, self.answer = World(), [], ""
        self.start()

    def start(self):
        self.r = r = home_residents.Residents({}, self.world, self.dir)
        r.model.once = lambda kind, system, text, images=(): self.asked.append(text) or self.answer
        r.model.say = lambda key, text, images=(): self.asked.append(text) or self.answer
        r.model.open = lambda key, system: self.asked.append(system)
        r.model.shut = lambda key: None
        r.model.ready = lambda: True
        r.tidy = lambda: None  # (it works in a thread of its own)
        r._work = lambda work, msg: r._try(work, msg)
        r.heard({"event": "residents", "who": [WHO, MAYA], "places": [{"key": "tokyo", "list": [[7, "银座", "在银座的花店看花"], [8, "涩谷", "在涩谷的唱片店听歌"]]}]})
        self.m = r.mind["vivi"]

    def lines(self, who="vivi", kind="经历"):
        return [m["text"] for m in self.r.mind[who].all(kind)]

    # ----- getting to know you -----
    def test_strangers_take_their_time(self):
        self.assertIn(("resident_bonds", {"all": {"vivi": {"stage": 0, "named": False}, "maya": {"stage": 0, "named": False}}}), self.world.got)
        self.assertIn("没有说过话", self.m.about_you())
        for _ in range(9):
            self.m.met()
        self.assertEqual(self.m.stage, 1)  # a face one has seen, never more from passing by
        for n in range(10):
            self.m.learn({"summary": "聊天", "closer": 5}, f"talk {n}")
        self.assertEqual((self.m.number("points"), self.m.stage), (3 + home_residents.Mind.__init__.__globals__["DAILY"], 2))  # however long one day's talk
        self.start()
        self.assertEqual(self.m.stage, 2)  # and Home closed in between

    def test_their_past_is_for_those_they_trust(self):
        self.assertEqual(self.m.comes_to_mind("你给妈妈做过蛋糕吗"), [])
        self.m.note("points", 60)
        self.assertIn("垃圾桶", self.m.comes_to_mind("你给妈妈做过蛋糕吗")[0]["text"])

    def test_they_look_into_their_own_cupboard(self):
        import resident_choice as c
        msg = {"closet": [["a", "毛衣"], ["b", "裙子"]], "wore": ["a", "b"], "wearing": "a"}
        self.assertIn("1 毛衣；2 裙子", c.cupboard(msg))
        self.assertIn("最近穿过：裙子", c.cupboard(msg))
        self.assertEqual([c.chosen(msg, x) for x in (2, "1", 3, 0, None, True)], ["b", "a", "", "", "", ""])
        self.assertEqual(c.cupboard({}), "")
        self.assertEqual([c.said(x) for x in ("<歪着头，想了想>诶？", "<走>", "<带路 面包店><点头>走吧")], ["歪着头想了想", "", "点头"])
        self.assertEqual(c.acts(["伸懒腰", "", None, "（笑）", "看云"]), ["伸懒腰", "笑"])

    def test_what_they_saw_stays_in_words(self):
        self.r.eyes = lambda who: (["jpeg"], "")
        self.answer = "雪好大。<挥手><看到 银座的街上积着雪>"
        got = self.r._say({"id": "vivi", "kind": "open"})
        self.assertEqual(got["text"], "雪好大。")
        self.assertIn("银座的街上积着雪", self.r._say({"id": "vivi", "kind": "talk", "text": "嗯"}) and resident_sight.told(self.m))
        self.answer = '{"act": "", "say": "", "seen": "一辆电车"}'
        self.r._notice({"id": "vivi"})
        self.assertIn("一辆电车", resident_sight.told(self.m))
        self.assertEqual(resident_sight.apart("走吧<看到 半句"), ("走吧", "半句"))

    def test_only_who_has_the_picture_is_asked_what_was_on_it(self):
        model = resident_model.Model({}, self.dir)
        agy = mock.Mock(**{"once.return_value": ("{}", {}), "say.return_value": ("好", {})})
        model.helium, model._cloud = lambda: agy, mock.Mock(return_value="")
        model.once("decide", "s", "t", ["jpeg"])
        model.once("part", "s", "t")
        self.assertEqual([c[0][0] for c in agy.once.call_args_list], ["s" + resident_sight.IN_JSON, "s"])
        agy.once.side_effect = CliError("没有额度")
        model.once("decide", "s", "t", ["jpeg"])
        self.assertEqual(model._cloud.call_args[0][1][0]["content"], "s")

    def test_you_choose_what_they_think_with(self):
        config = {"modes": {"high": {"chat_model": "x"}, "cloud": {"label": "DeepSeek", "api": "openai", "chat_model": "d", "chat_url": "u"}, "other": {"label": "别家", "api": "openai", "chat_model": "o", "chat_url": "v"},
                            "helium": {"label": "Helium Low", "cli": "agy", "cli_model": "gemini-helium-low", "api": "openai", "chat_model": "d"}}}
        model = resident_model.Model(config, self.dir)
        with mock.patch.object(resident_model, "cloud_api_key", return_value="k"), mock.patch.object(resident_model, "find", return_value="agy"), mock.patch.object(resident_model, "Agy") as agy:
            self.assertEqual([k for k, _ in model.choices()], ["api:cloud", "api:other", "agy:helium"])
            self.assertEqual((model.now(), model.cloud()["chat_model"], model.helium()), ("api:cloud", "d", None))  # DeepSeek unless you say otherwise
            model.count, model._cloud = mock.Mock(), mock.Mock(return_value="好")
            model.open("vivi", "s")
            model.say("vivi", "你好")
            model.choose("agy:helium")  # in the middle of a talk
            agy.return_value.say.return_value = ("嗯", {})
            self.assertEqual(model.say("vivi", "还在吗"), "嗯")
            self.assertIn("他：你好", agy.return_value.begin.call_args[0][1])
            self.assertEqual((model.now(), agy.call_args[0][0]), ("agy:helium", "gemini-helium-low"))
            model.choose("api:other")
            self.assertEqual((model.now(), model.cloud()["chat_model"]), ("api:other", "o"))
            self.assertEqual(model.say("vivi", "再说一句"), "好")
            model.choose("api:gone")  # a mode that is no longer in the file
            self.assertEqual(model.now(), "api:cloud")
        with mock.patch.object(resident_model, "find", return_value=None), mock.patch.object(resident_model, "cloud_api_key", return_value=""):
            self.assertTrue(model.missing("agy:helium") and model.missing("api:cloud"))

    def test_the_other_model_sees_too(self):
        model = resident_model.Model({}, self.dir)
        model.helium, model.cloud, model.count = lambda: None, lambda: {"chat_model": "m", "chat_url": "u"}, mock.Mock()
        answer = mock.Mock(**{"json.return_value": {"choices": [{"message": {"content": "好"}}]}})
        with mock.patch.object(model.web, "post", return_value=answer) as post, mock.patch.object(resident_model, "cloud_api_key", return_value="k"):
            sent = lambda: post.call_args[1]["json"]["messages"]
            model.open("vivi", "s")
            for call, ask in ((lambda: model.once("decide", "s", "t", ["jpeg"]), resident_sight.IN_JSON), (lambda: model.say("vivi", "t", ["jpeg"]), resident_sight.IN_TALK)):
                call()
                words, picture = sent()[-1]["content"]
                self.assertEqual((words["text"], picture["image_url"]["url"]), ("t" + ask, "data:image/jpeg;base64,jpeg"))
            model.say("vivi", "u")  # only with its own turn
            self.assertEqual([m["content"] for m in sent()], ["s", "t", "好", "u"])
        self.assertEqual([c[0][2] for c in model.count.call_args_list], [1, 1, 0])

    def test_a_line_that_broke_is_tried_once_more(self):  # and not another model for ten minutes
        model = resident_model.Model({}, self.dir)
        model.helium, model.cloud, model.count = lambda: None, lambda: {"chat_model": "m", "chat_url": "u"}, mock.Mock()
        answer = mock.Mock(**{"json.return_value": {"choices": [{"message": {"content": "好"}}]}})
        with mock.patch.object(model.web, "post", side_effect=[resident_model.requests.ConnectTimeout(), answer]), mock.patch.object(resident_model, "cloud_api_key", return_value="k"):
            self.assertEqual(model.once("decide", "s", "t"), "好")

    def test_a_talk_is_remembered_once_and_corrected(self):
        self.m.learn({"summary": "他说他养了一只狗", "facts": ["他养了一只狗", "他怕打雷"], "name": "小枫", "told_name": "yes", "closer": "x"}, "talk 1")
        self.m.learn({"summary": "他说他养了一只狗", "facts": ["他养了一只狗"], "closer": 3}, "talk 1")
        self.assertEqual((self.lines(), self.lines(kind="认识"), self.m.number("talks"), self.m.bond()["named"]), (["他说他养了一只狗"], ["他养了一只狗", "他怕打雷"], 1, False))
        dog = self.m.all("认识")[0]["id"]
        self.m.learn({"summary": "他说其实是猫", "wrong": [{"id": dog, "now": "他养的是一只猫"}], "facts": []}, "talk 2")
        self.start()
        self.assertEqual(sorted(self.lines(kind="认识")), ["他养的是一只猫", "他怕打雷"])
        self.assertNotIn("一只狗", self.m.about_you().split("他说过的")[1].split("\n")[0])

    def test_rain_brings_back_the_rain(self):
        self.m.add("经历", "突然下雨，和他一起躲在书店门口", people="他", place="银座", weather="下着雨", weight=3)
        self.assertEqual([m["place"] for m in self.m.comes_to_mind("下着雨 银座 走在路上", place="银座", weather="下着雨")], ["银座"])
        self.assertEqual(self.m.comes_to_mind("天气晴朗 涩谷 走在路上", place="涩谷", weather="天气晴朗"), [])
        self.m.told([m["id"] for m in self.m.all("经历")])
        self.assertEqual(self.m.comes_to_mind("下着雨 涩谷 走在路上", place="涩谷", weather="下着雨"), [])  # told today already

    # ----- talking -----
    def test_a_talk(self):
        self.answer = "你好呀。"
        self.r.heard({"event": "resident_ask", "kind": "open", "id": "vivi", "ward": "银座", "doing": "看花", "near": ["maya"]})
        self.assertIn("第一次和你说话的陌生人", self.asked[0])
        self.assertIn("紫色长发的女孩", self.asked[0])  # she does not know her
        self.assertNotRegex(self.asked[0], "ATRI|亚托莉|搭出来|虚拟的世界")  # the planets are everyday to them; that somebody built them is not
        self.assertNotIn("垃圾桶", self.asked[0])
        self.answer = "慢走呀。"
        self.r.heard({"event": "resident_ask", "kind": "talk", "id": "vivi", "text": "我先走了", "ward": "银座"})
        self.assertTrue(self.world.got[-1][1]["end"])
        self.answer = '{"summary": "他来打了个招呼", "closer": 1, "date": {"what": "看花", "place": "银座的花店", "day": 1, "time": "15:00"}}'
        self.r.heard({"event": "resident_ask", "kind": "part", "id": "vivi"})
        self.assertEqual(self.lines(), ["他来打了个招呼"])
        dates = [m for c, m in self.world.got if c == "resident_dates" and m["all"]][-1]
        self.assertEqual((dates["id"], dates["all"][0]["place"], time.strftime("%H:%M", time.localtime(dates["all"][0]["due"] / 1000))), ("vivi", 7, "15:00"))
        self.r.heard({"event": "resident_date", "id": "vivi", "n": dates["all"][0]["n"], "kept": True})
        self.r.heard({"event": "resident_date", "id": "vivi", "n": dates["all"][0]["n"], "kept": True})
        self.assertEqual((len(self.lines()), self.lines(kind="约定")), (2, []))

    def test_three_of_you(self):
        to_her = []
        self.r.to_her.connect(lambda text, before: to_her.append((text, before)))
        self.answer = "你好。"
        self.r.heard({"event": "resident_ask", "kind": "open", "id": "vivi", "ward": "银座", "her": True, "near": ["atri"]})
        self.r.heard({"event": "resident_ask", "kind": "talk", "id": "vivi", "text": "亚托莉你觉得呢", "ward": "银座", "her": True})
        self.assertEqual((to_her[0][0], self.world.got[-1][1]["text"]), ("亚托莉你觉得呢", ""))  # she answers, not the other
        self.r.she_said("高性能的我觉得很好！")
        self.r.heard({"event": "resident_ask", "kind": "talk", "id": "vivi", "text": "你呢", "ward": "银座", "her": True})
        self.assertIn("高性能的我觉得很好", self.asked[-1])

    # ----- among themselves -----
    def meet(self, n="met 1", who=("vivi", "maya"), together=""):
        self.r.asked["meet"].clear()
        self.r.heard({"event": "resident_meet", "n": n, "who": list(who), "at": {i: {"doing": "看花"} for i in who}, "ward": "银座", "weather": "晴", "together": together})

    def test_two_tell_the_same_thing_differently(self):
        self.answer = json.dumps({"how": "帮忙", "lines": [["薇薇", "帮我扶一下这桶花好吗？"], ["玛雅", "行。"]], "minds": {
            "薇薇": {"view": "玛雅帮我把一桶花搬进了店里", "about": "玛雅力气很大"}, "玛雅": {"view": "在花店门口搭了把手，水洒了一鞋", "feeling": "还行"}}}, ensure_ascii=False)
        self.meet(together="在花店搬花")
        self.assertEqual(self.world.got[-1][0], "resident_scene")
        self.assertEqual(self.lines(), [])  # nothing is remembered before it has happened
        for _ in range(2):
            self.r.heard({"event": "resident_met_done", "n": "met 1", "said": 2, "done": True})
        self.assertEqual(self.lines(), ["玛雅帮我把一桶花搬进了店里"])
        self.assertEqual(self.lines("maya"), ["（和薇薇）在花店门口搭了把手，水洒了一鞋"])
        self.assertEqual({m["event"] for i in ("vivi", "maya") for m in self.r.mind[i].all("经历")}, {"met 1"})
        self.assertEqual(self.lines(kind="认识"), ["玛雅力气很大"])

    def test_what_was_cut_short_is_not_made_up(self):
        self.answer = '{"how": "帮忙", "lines": [["薇薇", "你好"], ["玛雅", "嗨"]], "minds": {"薇薇": {"view": "一起搬完了花"}}}'
        self.meet(together="在花店搬花")
        self.r.heard({"event": "resident_met_done", "n": "met 1", "said": 1, "done": False})
        self.assertEqual(self.lines(), ["在银座遇见玛雅，聊了几句"])
        self.meet("met 2")
        self.r.heard({"event": "resident_met_done", "n": "met 2", "said": 0, "done": False})
        self.meet("met 3")  # no word came of it at all: the window says nothing
        self.assertEqual(len(self.lines()), 1)

    def test_hearsay_is_hearsay_and_the_absent_know_nothing(self):
        here = self.m.add("经历", "在银座看见一只白猫", event="did 1")
        self.answer = json.dumps({"how": "聊天", "lines": [["薇薇", "我今天看见一只白猫！"], ["玛雅", "哦？"]], "minds": {}, "told": [f"{here}v"]}, ensure_ascii=False)
        self.assertNotIn("白猫", "".join(self.lines("maya")))
        self.meet()
        self.r.heard({"event": "resident_met_done", "n": "met 1", "said": 2, "done": True})
        heard = [m for m in self.r.mind["maya"].all("经历") if m["source"] == "听说"]
        self.assertEqual([m["text"] for m in heard], ["听薇薇说：在银座看见一只白猫"])
        self.assertIn("听说的", self.m.line(heard[0]))

    def test_with_her_both_remember_and_what_you_said_in_private_stays(self):
        her, mine = [], self.m.add("经历", "他说他最近失眠", people="他", event="talk 9")
        self.r.she_met.connect(her.append)
        self.r.her_memory = lambda name: [(3, "在海边捡了贝壳")]
        self.answer = '{"how": "聊天", "lines": [["亚托莉", "这是什么花？"], ["薇薇", "郁金香呀。"]], "minds": {"亚托莉": {"view": "帮薇薇认了花"}, "薇薇": {"view": "亚托莉问了我花的名字"}}, "told": ["a3"]}'
        self.meet(who=("vivi", "atri"))
        self.assertNotIn("失眠", self.asked[-1])
        self.r.heard({"event": "resident_met_done", "n": "met 1", "said": 2, "done": True})
        self.assertEqual((her[0]["event"], her[0]["text"], self.lines()[-2:]), ("met 1", "帮薇薇认了花", ["亚托莉问了我花的名字", "听亚托莉说：在海边捡了贝壳"]))
        self.assertTrue(mine)

    # ----- their day -----
    def test_the_day_is_thought_over_once(self):
        now = time.time()
        for n in range(6):
            self.r.facts.add(f"did {n}", "日常", ["vivi"], f"第{n}件事")
            self.m.did(f"did {n}", f"做了第{n}件不一样的事", now - 86400 + n)
        self.m.did("did 9", "做了第1件不一样的事", now - 86400 + 50)
        self.assertEqual(len(self.lines()), 6)
        day = next(iter(self.m.unsorted(time.strftime("%Y-%m-%d", time.localtime(now)))))
        for _ in range(2):
            self.m.sort(day, {"day": "平常的一天，面包都卖完了", "keep": [self.m.all("经历")[2]["id"]] if self.m.unsorted("9999") else []})
        self.assertEqual(self.lines(), ["做了第2件不一样的事", "平常的一天，面包都卖完了"])

    def test_only_who_stood_there_saw_it(self):
        self.r.heard({"event": "resident_saw", "what": "hug", "who": ["maya"], "n": "saw 1", "ward": "银座"})
        self.assertEqual((self.lines(), self.lines("maya")), ([], ["在银座看见一个没见过的人和一个长头发的女孩在一起，她抱了他一下"]))

    def test_deciding(self):
        self.answer = '好 {"place": 7, "minutes": 9, "why": "想看花", "find": "玛雅"}'
        ask = {"id": "vivi", "n": 3, "ward": "银座", "doing": "歇着", "open": [8, 7], "others": [{"id": "maya", "doing": "听歌", "ward": "涩谷"}]}
        a = self.r._decide(ask)
        self.assertEqual((a["place"], a["minutes"], a["n"], a["find"]), (7, 9, 3, "maya"))
        self.assertIn(time.strftime("%H:%M"), self.asked[-1])  # this computer's time
        self.assertEqual([self.r.may("decide") for _ in range(25)].count(True), 24)

    def test_nothing_is_asked_without_a_model(self):
        self.r.model.ready = lambda: False
        for kind in ("decide", "open"):
            self.r.heard({"event": "resident_ask", "kind": kind, "id": "vivi", "n": 1})
        self.meet()
        self.assertEqual((self.asked, self.world.got[-1][1]["lines"]), ([], []))


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class DayTest(unittest.TestCase):
    maxDiff = None

    def test_the_files_name_what_there_is(self):
        out = subprocess.run(["node", "-e", """
            require('./bake').load('ground.bin'); const fs = require('fs'); const { places } = require('./places'); const bad = []
            for (const f of fs.readdirSync('residents').filter((f) => f.endsWith('.json') && f !== 'settings.json')) {
              const w = require('./residents_years').on(JSON.parse(fs.readFileSync('residents/' + f))); if (!w.needs) for (const k of ['bin', 'webp']) if (!fs.existsSync(`page/residents/${w.model}.${k}`)) bad.push([f, w.model])
              for (const b of w.day) for (const g of b.go || []) { const q = places(w.home.city).find((q) => q.does.includes(g)); if (!q || (q.adult && w.age < 20)) bad.push([f, g]) }
            }
            process.stdout.write(JSON.stringify(bad)); process.exit()"""], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        self.assertEqual(json.loads(out.stdout), [], out.stderr)

    def test_they_walk_every_step(self):  # half an hour of all of them, no jump, and back to the day when nobody answers
        out = subprocess.run(["node", "-e", """
            require('./bake').load('ground.bin'); const { Residents } = require('./residents'); const Planet = require('./page/planet'); const Walk = require('./page/walk'); const Clock = require('./world_clock')
            const t0 = Date.now(); let extra = 0; Date.now = () => t0 + extra; Clock.real = () => 15.8 + (Date.now() - t0) / 36e5; const o = Planet.get('tokyo')
            const R = new Residents({ tell () {} }, { pos: { x: 1141, y: 64, z: -20 }, planet: () => o }, () => {}); const last = {}; let jumps = 0; let went = 0
            ;(async () => {
              for (let i = 0; i < 3600; i++) {
                extra += 500; R.tick(); if (i % 5 === 0) await new Promise((r) => setImmediate(r)); while (R.ways.busy) await new Promise((r) => setTimeout(r, 2))
                for (const p of R.all) { const q = R.where(p); const l = last[p.id]; const rides = p.state.kind === 'ride' || (l && l.k === 'ride'); if (l && l.k !== 'in' && Walk.apart(o, l, q) > (rides ? 4.6 : 3.4)) jumps++; if (p.state.kind === 'walk') went++; last[p.id] = { x: q.x, z: q.z, k: p.state.kind } }
              }
              process.stdout.write(JSON.stringify({ jumps, went: went > 200, n: R.all.length >= 4 })); process.exit()
            })()"""], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        self.assertEqual(json.loads(out.stdout or "null"), {"jumps": 0, "went": True, "n": True}, out.stderr)

    def test_paths_cross_now_and_then(self):  # you stand before your door: somebody comes by on an errand of their own, and only if wished
        out = subprocess.run(["node", "-e", """
            require('./bake').load('ground.bin'); const { Residents } = require('./residents'); const Planet = require('./page/planet'); const Walk = require('./page/walk'); const Clock = require('./world_clock'); const Doors = require('./page/doors')
            const t0 = Date.now(); let extra = 0; Date.now = () => t0 + extra; Clock.real = () => 14 + (Date.now() - t0) / 36e5; const o = Planet.get('tokyo'); const at = Doors.before('yours', 1.7)
            const all = [0, 5].map((every) => { const R = new Residents({ tell () {} }, { pos: { x: at.x, y: 64, z: at.z }, planet: () => o }, () => {}); R.set.cross_every_minutes = every; return R })
            ;(async () => {
              const sent = [0, 0]; const near = [99, 99]
              for (let i = 0; i < 1800; i++) {
                extra += 500; for (const [k, R] of all.entries()) { R.tick(); while (R.ways.busy) await new Promise((r) => setTimeout(r, 2)); sent[k] = R.paths.sent.length; for (const [p, , t] of R.paths.sent) near[k] = Math.min(near[k], Walk.apart(o, R.guest.pos, R.where(p))) }
              }
              process.stdout.write(JSON.stringify([sent[0], sent[1] > 0, near[1] < 26 && near[1] > 1])); process.exit()
            })()"""], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        self.assertEqual(json.loads(out.stdout or "null"), [0, True, True], out.stderr)

    def test_what_you_say_aloud_reaches_the_one_you_talk_with(self):
        """A pad has no keyboard: the voice button types for you, to the resident and not to ATRI."""
        import types
        from features.home import Home
        sent = []
        h = types.SimpleNamespace(to_resident=True, visiting=True, world=types.SimpleNamespace(send=lambda cmd, **kw: sent.append((cmd, kw))))
        self.assertTrue(Home.spoken(h, "你好"))
        self.assertEqual(sent, [("resident_spoken", {"text": "你好"})])
        self.assertFalse(Home.spoken(h, "ATRI"))  # the next one is hers again
        h.to_resident = "desk"  # with a headset on, at the computer: only typed there
        self.assertTrue(Home.spoken(h, "abc"))
        self.assertEqual(sent[1:], [("desk_spoken", {"text": "abc"})])


class VoiceTest(unittest.TestCase):
    """No sound is made here: what is said in which mood and in what parts, and who speaks when the good engine is not there."""
    def test_the_mood_of_a_line(self):
        from resident_gsv import feel
        for text, mood in (("你来了！太好了！", "happy"), ("没关系，慢慢来。", "soft"), ("今天有点冷。", "calm"), ("诶，等一下！", "lively"), ("我有点想哭。", "sad"), ("你别笑我……", "shy")):
            self.assertEqual(feel(text), mood, text)

    def test_a_long_sentence_begins_at_its_comma(self):
        from resident_gsv import begin
        self.assertEqual(begin(["我早上去河边走了一大圈，看到好多人在放风筝。", "好玩。"]), ["我早上去河边走了一大圈，", "看到好多人在放风筝。", "好玩。"])
        self.assertEqual(begin(["你好呀，今天的风好舒服。"]), ["你好呀，今天的风好舒服。"])  # short enough, or too little before the comma
        self.assertEqual(begin(["嗯，我刚才一直在想晚上到底吃点什么。"]), ["嗯，我刚才一直在想晚上到底吃点什么。"])
        self.assertEqual(begin([]), [])

    def test_a_clip_made_ready_is_kept(self):
        import numpy as np
        import resident_gsv
        a = SimpleNamespace(sound=(np.ones((1, 4), "f4"), np.ones((1, 2), "f4")), **{k: np.arange(3) for k in resident_gsv.KEPT[:-1]}, global_emb_advanced=None)
        with tempfile.TemporaryDirectory() as d:
            for name in ("prompt_encoder_fp16.bin", "vivi.calm.flac"):
                with open(os.path.join(d, name), "wb") as f:
                    f.write(b"x")
            with mock.patch.object(resident_gsv, "MODEL", d), mock.patch.object(resident_gsv, "CLIPS", d):
                g = resident_gsv.Gsv()
                g.said = {"calm": "你好"}
                g._keep("vivi", "calm", a)
                b = g._kept("vivi", "calm")
                self.assertEqual((b.ssl_content.tolist(), b.global_emb_advanced, b.sound[1].shape), ([0, 1, 2], None, (1, 2)))
                g.said = {"calm": "再见"}
                self.assertIsNone(g._kept("vivi", "calm"))  # other words: it has to be made again

    def test_whole_sentences(self):
        from resident_gsv import sentences
        self.assertEqual(sentences("嗯。今天风很大，你冷不冷？我请你喝茶。"), ["嗯。今天风很大，你冷不冷？", "我请你喝茶。"])
        self.assertEqual(sentences("我们一起去看海吧。好。"), ["我们一起去看海吧。好。"])
        self.assertEqual(sentences("好。"), ["好。"])
        self.assertEqual(sentences(""), [])

    def test_everybody_has_a_clip_for_every_mood(self):
        import resident_gsv
        with open(os.path.join(resident_gsv.CLIPS, "said.json"), encoding="utf-8") as f:
            moods = json.load(f)
        folder = os.path.join(ROOT, "home", "residents")
        for who in (f[:-5] for f in os.listdir(folder) if f.endswith(".json") and f != "settings.json"):
            with open(os.path.join(folder, who + ".json"), encoding="utf-8") as f:
                if (json.load(f).get("voice") or {"own": True}).get("own"):
                    continue  # only words over the head, or a voice that is not in the repository
            for mood in moods:
                self.assertTrue(os.path.isfile(os.path.join(resident_gsv.CLIPS, f"{who}.{mood}.flac")), (who, mood))

    def test_the_card_speaks_only_while_it_can(self):  # voice_card.py: no room, or it fails in the middle: the processor
        from unittest import mock
        import voice_card
        made = []

        def make(providers):
            card = providers != voice_card.CPU
            made.append(card)
            return SimpleNamespace(get_providers=lambda: ["CUDAExecutionProvider" if card else "CPUExecutionProvider"],
                                   run=mock.Mock(side_effect=RuntimeError) if card else lambda *a: ["sound"])
        with mock.patch.object(voice_card, "there", return_value=False):
            self.assertEqual(voice_card.Sound(make).run(None, {}), ["sound"])
        with mock.patch.object(voice_card, "there", return_value=True):
            s = voice_card.Sound(make)
        self.assertEqual([s.run(None, {}), s.run(None, {})], [["sound"], ["sound"]])
        self.assertEqual(made, [False, True, False])

    def test_a_broken_engine_hands_over_to_the_other(self):
        from unittest import mock
        import resident_gsv
        import resident_voice
        v = resident_voice.Voices(lambda **kw: None)
        v.folder, v._load = "there", lambda: "kokoro"
        with mock.patch.object(resident_gsv.Gsv, "ready", staticmethod(lambda: True)), mock.patch.object(resident_gsv.Gsv, "load", side_effect=OSError):
            self.assertFalse(v._ready_for("vivi"))
        self.assertEqual((v.gsv, v.tts), (False, "kokoro"))


if __name__ == "__main__":
    unittest.main()
