"""Her two bodies on the desktop: Live2D and 3D (form.py, body3d/). What is only true of the author's own model is left out where that is not there."""
import json
import math
import os
import re
import subprocess
import sys
import types
import unittest
from unittest import mock

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "app"))

import home_plan  # noqa: E402
import motions  # noqa: E402
import outfits  # noqa: E402
import reactions  # noqa: E402
import silence  # noqa: E402
from body3d import acts, pack  # noqa: E402
from body3d.avatar import Acts  # noqa: E402
from body3d.body import Body, Now  # noqa: E402
import numpy as np  # noqa: E402
from body3d.rig import local, matrices  # noqa: E402
from body3d.stroll import SIDE, Stroll  # noqa: E402

KEYS = {"ax", "ay", "az", "bx", "by", "bz", "ex", "ey", "open", "smile", "mouth", "mopen", "_dy", "_scale", "whirl", "sink"}


class FormTest(unittest.TestCase):
    def tearDown(self):
        motions.use("live2d")

    def test_whatever_one_body_can_do_the_other_has_something_for(self):
        for form, other in (("3d", motions.ACTIONS), ("live2d", acts.ACTIONS)):
            motions.use(form)
            for name in other:
                self.assertIn(motions.can(name), motions.actions(), (form, name))
            self.assertEqual(motions.can("没有的动作"), "")

    def test_habits_and_reactions_know_the_3d_names(self):
        for pool in (acts.IDLE_ACTIONS, acts.NIGHT_IDLE_ACTIONS, motions.IDLE_ACTIONS, motions.NIGHT_IDLE_ACTIONS):
            for name, _ in pool:
                motions.use("3d")
                self.assertTrue(motions.can(name), name)
        for _, _, ways in reactions.REACTIONS.values():
            for _, actions, _, _ in ways:
                self.assertTrue(set(actions) <= set(acts.ACTIONS), actions)
        for table in (acts.CLIPS, acts.ANGLES, acts.LOOKS, acts.SLOW, acts.INWARD, acts.HOPS, acts.STROLLS):
            self.assertTrue(set(table) <= set(acts.ACTIONS), set(table) - set(acts.ACTIONS))
        self.assertTrue(set(acts.FACES) <= set(motions.EXPRESSIONS) - {"平静"})

    def test_small_moves_begin_and_end_with_her_standing(self):
        for name, (_, long, fn) in acts.ACTIONS.items():
            for t in (0.0, long) if fn else ():
                for k, v in fn(t, long).items():
                    turn = abs(math.remainder(v, 2 * math.pi)) if k == "whirl" else 0 if k in ("open", "ex", "ey", "mopen") else abs(v) / (12 if k in ("ax", "ay", "az", "bx", "by", "bz") else 1)
                    self.assertLess(turn, 0.3, (name, k, t))

    def test_what_she_is_told_follows_the_body(self):
        flat = motions.prompt_section()
        motions.use("3d")
        with mock.patch.object(outfits, "_solid", {"柠檬连衣裙": {"hint": "", "id": "lemon_dress", "sleeps": False}}):
            solid = motions.prompt_section()
        for word in ("挥手", "坐下", "走走", "3D"):
            self.assertIn(word, solid)
            self.assertNotIn(word + "=", flat)
        self.assertIn("小鸟", flat)
        self.assertNotIn("小鸟", solid)
        self.assertEqual(motions.resolve_tag("NO枕头"), ("action", "摇头"))
        self.assertEqual(motions.resolve_tag("轻轻挥了挥手"), ("action", "挥手"))
        motions.use("live2d")
        self.assertEqual(motions.resolve_tag("挥手")[0], "action")

    def test_what_is_added_to_the_lists_is_in_the_prompt_by_itself(self):
        motions.use("3d")
        with mock.patch.object(outfits, "_solid", {"雨衣": dict(hint="下雨", id="rain", sleeps=False)}), mock.patch.dict(acts.ACTIONS, {"倒立": ("用手站着", 3.0, None)}):
            told = motions.prompt_section()
            self.assertIn("倒立=用手站着", told)
            self.assertIn("雨衣=下雨", told)
            self.assertEqual(outfits.named("雨衣"), "雨衣")
            for name in ("水手服", "睡衣", "泳装", "连衣裙"):
                self.assertNotIn(name, told)
        with mock.patch.object(outfits, "_solid", {}), mock.patch.dict(acts.ACTIONS, {"站好": ("站直", 3.0, None)}, clear=True):  # nothing is named that she does not have
            told = motions.prompt_section()
            self.assertFalse([n for n in motions.ACTIONS if f"[{n}]" in told])

    def test_a_full_cupboard_is_hung_by_occasion_and_nothing_is_lost(self):
        few = {n: dict(hint="日常", id=n, sleeps=False) for n in ("a", "b")}
        many = {f"{when}{i}": dict(hint=f"{when}、别的", id="x", sleeps=False) for i in range(6) for when in ("日常", "睡觉", "雪天")}
        motions.use("3d")
        with mock.patch.object(outfits, "_solid", few):
            self.assertEqual(outfits.shelves(), [("", ["a", "b"])])
        with mock.patch.object(outfits, "_solid", many):
            got = outfits.shelves()
        self.assertEqual([title for title, _ in got], ["日常", "睡衣和家居", "雪天"])
        self.assertEqual(sorted(n for _, names in got for n in names), sorted(many))

    def test_the_menus_can_ask_which_body_there_is(self):  # they do so while they are built
        with open(os.path.join(ROOT, "app", "gui.py"), encoding="utf-8") as f:
            code = f.read()
        self.assertLess(code.index("self.form = Form("), code.index("self.menus = Menus("))

    def test_only_tags_that_there_are_stand_in_the_prompts(self):
        for form in motions.FORMS:
            motions.use(form)
            with mock.patch.object(outfits, "_solid", {"雨衣": dict(hint="下雨", id="rain", sleeps=False)}):
                tags = re.findall(r"\[([^\[\]]+)\]", motions.prompt_section() + silence.MAY)
            strange = [t for t in tags if t not in motions.EXPRESSIONS and t not in motions.actions() and t != "名字" and not t.startswith("换装:")]
            self.assertEqual(strange, [], form)

    def test_her_home_tells_what_there_is(self):
        with mock.patch.object(home_plan, "OUTFITS", {"sailor": "水手服"}), mock.patch.object(home_plan, "MOVES", []):
            home_plan.hangs({"rain": "雨衣（黄色，长袖），适合雨天"}, ["倒立"])
            asked = []
            home_plan.decide(lambda *a, **k: asked.append(a) or "{}", "", ["dress"], {}, "下午", 15, "rain2", [], [])
            told = "\n".join(map(str, asked[0]))
            self.assertIn("rain 雨衣（黄色，长袖），适合雨天", told)
            self.assertIn("【身体会做的动作】倒立", told)
            for name in ("水手服", "睡衣", "泳装"):
                self.assertNotIn(name, told)

    def test_clothes_of_either_cupboard(self):
        self.assertEqual(outfits.named("泳衣") or "泳装", "泳装")
        have = {"赤脚水手服": dict(hint="", id="sailor", sleeps=False, also=["水手服"]), "水手服和便鞋": dict(hint="", id="sailor_shoes", sleeps=False, also=["上学水手服"]), "姐姐给的睡衣": dict(hint="", id="p", sleeps=True)}
        with mock.patch.object(outfits, "_solid", have):
            motions.use("3d")
            self.assertEqual((outfits.named("水手服"), outfits.named("上学水手服"), outfits.named("睡衣"), outfits.named("宇航服")), ("赤脚水手服", "水手服和便鞋", "姐姐给的睡衣", ""))
            self.assertEqual((outfits.everyday(), outfits.for_night()), ("赤脚水手服", "姐姐给的睡衣"))
            self.assertTrue(outfits.is_for_night("姐姐给的睡衣"))
        motions.use("live2d")
        self.assertTrue(outfits.is_for_night(outfits.for_night()))
        self.assertFalse(outfits.is_for_night(outfits.everyday()))

    def test_in_home_the_new_names_have_a_gesture_too(self):
        self.assertEqual(silence.HOME["比心"], "heart")


class ActsTest(unittest.TestCase):
    def test_the_next_takes_over_at_once_when_the_one_before_has_been_seen(self):
        a = Acts()
        a.play("挥手", 0.0)
        a.play("坐下", 0.1)
        self.assertEqual(a.step(0.2), "挥手")
        self.assertEqual(a.step(0.5), "")   # it is seen before the next breaks it off
        self.assertEqual(a.step(0.2 + a.SEEN + 0.1), "坐下")
        self.assertEqual([n for n, _ in a.actions], ["坐下"])   # nothing in between

    def test_from_the_ground_she_gets_up_before_she_hops_or_walks_off(self):
        a = Acts()
        for name in ("蹦跳", "走走"):
            a.play(name, 0.0)
            self.assertEqual(a.step(0.1, up=False), "")
            self.assertTrue(a.busy(0.1))
            self.assertEqual(a.step(0.2, up=True), name)
            a.actions = []
        a.play("蹦跳", 10.0)
        self.assertEqual(a.step(10.1 + a.WAIT, up=False), "蹦跳")  # nothing keeps her waiting for ever
        a.actions = []
        a.play("挥手", 20.0)
        self.assertEqual(a.step(20.0, up=False), "挥手")


class FlatTest(unittest.TestCase):
    """The Live2D form (motions.Animator): from the pose she has into the next action."""

    def run_(self, plan, secs):
        a, out, plan = motions.Animator(), [], list(plan)
        for i in range(int(secs * 60)):
            t = i / 60
            while plan and plan[0][0] <= t:
                a.play(plan.pop(0)[1], 100 + t)
            p, dy, scale = a.frame(100 + t)
            out.append({**p, "_dy": dy * 500, "_scale": scale * 100})
        return a, out

    def test_never_a_jump_however_quickly_one_follows_the_other(self):
        names = [n for n, (_, _, fn) in motions.ACTIONS.items() if fn]
        for shift in range(1, len(names), 5):
            for gap in (0.13, 0.37, 0.9):
                plan = [(1 + i * gap, names[(i * shift) % len(names)]) for i in range(8)]
                _, out = self.run_(plan, 9)
                for i, (x, y) in enumerate(zip(out, out[1:])):
                    for k in set(x) | set(y):
                        most = 12.0 if k in ("Param39", "Param8", "Param11", "_dy") else 9.0
                        self.assertLess(abs(x.get(k, 0) - y.get(k, 0)), most, (plan, i / 60, k))

    def test_the_same_pose_again_stays_where_it_is_and_a_like_one_is_gone_to_directly(self):
        for second, deep in (("低头", 18), ("鞠躬", 22)):
            _, out = self.run_([(0, "低头"), (1.5, second)], 2.4)
            on_the_way = [-p["ParamAngleY"] for p in out[80:140]]
            self.assertGreater(min(on_the_way), 14, second)    # not by way of standing straight
            self.assertLess(max(on_the_way), deep + 0.5, second)  # nor lower than either

    def test_what_is_asked_for_in_one_breath_is_done_together_and_all_of_it_ends(self):
        a, out = self.run_([(0, "踢腿"), (0, "晃腿")], 0.5)
        self.assertEqual([n for n, _ in a.actions], ["踢腿", "晃腿"])
        _, out = self.run_([(0, "低头"), (0.5, "歪头")], 4)
        self.assertEqual(out[-1], {"_dy": 0.0, "_scale": 0.0})

    def test_her_legs_dangle_beside_whatever_else_she_does(self):
        a = motions.Animator()
        a.play("惊吓", 0.0)
        a.play("晃腿", 0.3, along=True)
        a.play("踢腿", 0.6)
        self.assertEqual([n for n, _ in a.actions], ["晃腿", "踢腿"])


class Window:
    def __init__(self, x):
        self.at, self.moved = x, types.SimpleNamespace(emit=lambda: None)

    x, y = lambda s: s.at, lambda s: 500
    width, height = lambda s: 500, lambda s: 550

    def move(self, x, y):
        self.at = x


class StrollTest(unittest.TestCase):
    def test_she_goes_sideways_within_the_screen_and_turns_back(self):
        area = types.SimpleNamespace(left=lambda: 0, right=lambda: 1920)
        for start in (0, 700, 1420):
            for run in (False, True):
                w = Window(start)
                s = Stroll(w, lambda: area, lambda alone: True)
                s.next = 1e9
                self.assertTrue(s.go(run))
                right, steps = s.to > start, []
                for i in range(60 * 30):
                    s.tick(i / 60, 1 / 60)
                    if not s.on:
                        break
                    self.assertEqual(s.way, SIDE if right else -SIDE)
                    steps.append(w.at)
                self.assertFalse(s.on)
                self.assertEqual((s.pace, s.way), (0.0, 0.0))
                self.assertTrue(-126 <= min(steps) and max(steps) <= 1920 - 500 + 126)
                self.assertLess(max(abs(b - a) for a, b in zip(steps, steps[1:])), 14)  # no leap
                self.assertGreater(abs(w.at - start), 200)

    def test_she_stops_when_something_comes_up_and_keeps_still_on_a_small_screen(self):
        go = [True]
        s = Stroll(Window(300), lambda: types.SimpleNamespace(left=lambda: 0, right=lambda: 1920), lambda alone: go[0])
        s.go()
        go[0] = False
        s.tick(0, 0.02)
        self.assertFalse(s.on)
        self.assertFalse(Stroll(Window(0), lambda: types.SimpleNamespace(left=lambda: 0, right=lambda: 500), lambda alone: True).go())


class GateTest(unittest.TestCase):
    def test_the_start_up_question_is_asked_by_live2d(self):
        from form import Form
        for chosen, after in (("3d", ["3d"]), ("live2d", [])):
            f = Form(mock.Mock(gated=True, state={"form": chosen}), {})
            with mock.patch.object(f, "_change") as change, mock.patch.object(f, "_dress"):
                f.begin()
                change.assert_not_called()
                f.host.gated = False
                f.begin()
                self.assertEqual([c.args[0] for c in change.call_args_list], after)


class ClockTest(unittest.TestCase):
    """form.py: something for the night at 23, and back at 7, in either form."""

    def tearDown(self):
        motions.use("live2d")

    def test_she_changes_when_the_night_begins_and_ends_even_if_she_was_off_then(self):
        from form import Form
        hung = {"毛衣": dict(hint="日常", id="a", sleeps=False), "睡裙": dict(hint="睡觉", id="b", sleeps=True), "裙子": dict(hint="日常", id="c", sleeps=False)}
        for form, day, night, other in (("3d", "毛衣", "睡裙", "裙子"), ("live2d", "水手服", "睡衣", "泳装")):
            motions.use(form)
            with mock.patch.object(outfits, "_solid", hung):
                state = {}

                def start(wears, gated=False):
                    h = mock.Mock(gated=gated, state=state)
                    h.avatar.outfit.name = wears
                    f = Form(h, {})

                    def put_on(name, save=True):
                        h.avatar.outfit.name = name
                        f.wears(name)
                    h.set_outfit = put_on
                    return f, lambda: h.avatar.outfit.name
                f, wears = start(day)
                f.wears(day)
                f.by_the_clock(22)
                self.assertEqual(wears(), day)
                f.by_the_clock(23)
                self.assertEqual(wears(), night, form)
                f.host.set_outfit(other)      # what you choose in the night stays
                f.by_the_clock(2)
                self.assertEqual(wears(), other)
                f.host.set_outfit(night)
                f.by_the_clock(7)
                self.assertEqual(wears(), other)   # the last thing that was not for the night
                f, wears = start(other, gated=True)   # started again in the middle of the next night
                f.by_the_clock(1)
                self.assertEqual(wears(), other)
                f.host.gated = False
                f.by_the_clock(1)
                self.assertEqual(wears(), night)


class AskedToChangeTest(unittest.TestCase):
    """What she writes when you ask her to put something on, letter by letter as it comes from the model."""

    def tearDown(self):
        motions.use("live2d")

    def test_long_names_and_clothes_without_the_word_before_them(self):
        from brain import ReplyParser, strip_tags
        hung = {n: dict(hint="日常", id=n, sleeps=False) for n in ("Spindle Waltz 连衣裙", "LOVE-CORE 女仆装", "睡裙")}
        motions.use("3d")
        with mock.patch.object(outfits, "_solid", hung):
            for tag, want in (*((f"换装:{n}", n) for n in hung), ("换装：LOVE-CORE 女仆装", "LOVE-CORE 女仆装"), ("睡裙", "睡裙"), ("换上睡裙", "睡裙")):
                p, events = ReplyParser(), []
                for c in f"[开心][{tag}]好呀，这就换给主人看。":
                    events += p.feed(c)
                events += p.finish()
                acts = [a for e in events if e[0] == "sentence" for a in e[3]]
                self.assertEqual(acts, [f"换装:{want}"], tag)
                self.assertEqual("".join(e[1] for e in events if e[0] == "text"), "好呀，这就换给主人看。", tag)
                self.assertEqual(strip_tags(f"[{tag}]好"), "好", tag)
            self.assertEqual(motions.resolve_tag("挥手"), ("action", "挥手"))
            self.assertEqual(motions.resolve_tag("开心"), ("expression", "开心"))


class HomeCupboardTest(unittest.TestCase):
    """home/her_wardrobe.js: she dresses from the cupboard of the model she is."""

    def ask(self, code, order):
        fake = "const fs = require('fs'); const real = fs.readFileSync; fs.readFileSync = (p, ...a) => (/which.json$/.test(String(p)) ? %s : real(p, ...a));" % json.dumps(json.dumps(order))
        out = subprocess.run(["node", "-e", fake + "const W = require('./her_wardrobe');" + code], cwd=os.path.join(ROOT, "home"), capture_output=True, text=True, encoding="utf-8", timeout=30)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_the_first_model_whose_files_are_here(self):
        got = self.ask("console.log(JSON.stringify([W.who, W.all(), W.suits({ bed: true }), W.named('sailor'), W.suits({}), W.named('lemon_dress'), [1, 4, 7, 10].map((m) => W.suits({ now: new Date(2026, m - 1, 9, 14) }))]))", ["nobody", "doll", "atri"])
        self.assertEqual(got[0], "doll")
        self.assertIn("winter", got[1])
        self.assertEqual(got[2:4], ["pajamas", "sailor"])
        self.assertTrue(got[4] in got[1] and all(got[1].values()), got)
        self.assertIn(got[5], ("sundress", ""))  # what she wore as another model still means something
        self.assertFalse({"winter"} & set(got[6][1:3]) or {"summer"} & set(got[6][::3]), got[6])

    @unittest.skipUnless(any(m["id"] == "atri" for m in pack.models()), "the author's model is not on this computer")
    def test_the_authors_own_and_the_old_names_still_mean_something(self):
        doll = pack._read("doll.json")["wardrobe"]
        got = self.ask("console.log(JSON.stringify([W.all(), W.suits({ bed: true }), %s.map(W.named)]))" % json.dumps([o["id"] for o in doll]), ["atri", "doll"])
        self.assertIn("nightgown", got[0])
        self.assertIn(got[1], got[0])
        self.assertTrue(all(n in got[0] for n in got[2]), got[2])
        self.assertEqual(got[2][0], "sailor")
        told, moves, one = self.ask("const A = require('./acts'); console.log(JSON.stringify([W.told(), A.moves, [A.gesture('nod'), A.gesture('挥手'), A.gesture('托着下巴琢磨'), A.gesture('翻跟斗')]]))", ["atri", "doll"])
        self.assertEqual(set(told), set(got[0]))
        self.assertTrue(all("适合" in v for v in told.values()) and "点头" in moves)
        self.assertEqual(one, ["nod", "wave", "think", ""])


class SlotTest(unittest.TestCase):
    """home/page/her: any of the models there can be her."""

    def test_the_doll_is_always_there(self):
        self.assertIn("doll", [m["id"] for m in pack.models()])

    def test_every_model_stands_walks_and_does_what_its_list_says(self):
        for m in pack.models():
            code = """
import json, os, sys
sys.path.insert(0, "app")
from body3d import pack
pack._model = next(m for m in pack.models() if m["id"] == %r)
pack.Dress._picture = staticmethod(lambda name: None)
from body3d import acts
from body3d.body import Body, Now
moves, faces = pack.Moves(), pack.faces()
for c in [c for l in (*acts.CLIPS.values(), acts.IDLE, acts.TALK, acts.WALK, acts.WALK_LATE, acts.RUN) for c in l]:
    assert c in moves.clips, c
assert acts.IDLE_ACTIONS and acts.NIGHT_IDLE_ACTIONS and all(h for n, (h, s, f) in acts.ACTIONS.items()), "a hint is missing"
assert all(not v or v in acts.ACTIONS for v in acts.INSTEAD.values())
for wears in pack.closet():
    b, now = Body(moves, faces), Now()
    b.wear(pack.Dress(wears))
    assert all(set(l) <= set(b.look["face"].looks) for t in (acts.FACES, acts.LOOKS) for l in t.values()), wears
    for _ in range(40):
        b.tick(now, 1 / 20)
    head = b.rig.P[b.dress.human["head"]][1]
    assert 0.8 < head < 1.1 and abs(b._lowest()) < 0.05, (wears, head, b._lowest())
    now.act = ("坐下", 1.0)
    for _ in range(60):
        b.tick(now, 1 / 20)
    assert b.rig.P[b.dress.human["head"]][1] < 0.7 or "坐下" not in acts.CLIPS
""" % m["id"]
            out = subprocess.run([sys.executable, "-X", "utf8", "-c", code], cwd=ROOT, capture_output=True, text=True, encoding="utf-8", timeout=90)
            self.assertEqual(out.returncode, 0, m["id"] + out.stderr[-900:])


class BodyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with mock.patch.object(pack.Dress, "_picture", staticmethod(lambda name: None)):
            cls.dress = {i: pack.Dress(i) for i in list(pack.closet())[:3]}
        cls.moves, cls.faces = pack.Moves(), pack.faces()

    def body(self):
        b = Body(self.moves, self.faces)
        b.wear(next(iter(self.dress.values())))
        return b

    def test_the_names_of_the_tables_are_in_her_files(self):
        looks = set(self.body().look["face"].looks)
        for table in (acts.FACES, acts.LOOKS):
            for name, face in table.items():
                self.assertTrue(set(face) <= looks, (name, face))
        for c in [c for l in (*acts.CLIPS.values(), acts.IDLE, acts.TALK, acts.WALK, acts.WALK_LATE, acts.RUN) for c in l]:
            self.assertIn(c, self.moves.clips)
        self.assertIn("nightgown", pack.closet())

    def test_from_one_action_to_the_next_without_a_leap_and_back_to_the_front(self):
        b, a, now = self.body(), Acts(), Now()
        plan, before = {0.2: "坐下", 4.0: "蹲下", 8.5: "踢腿", 11.5: "转圈", 13.2: "背手"}, None
        for i in range(int(25 * 40)):
            t = i / 40
            for k, name in plan.items():
                if abs(k - t) < 0.0125:
                    a.play(name, 50 + t)
            a.step(50 + t, b.up)
            now.small, dy, scale = a.frame(50 + t)
            now.small = {**now.small, "_dy": dy, "_scale": scale}
            now.act = a.actions[-1] if a.actions else None
            b.tick(now, 1 / 40)
            W, P = b.rig.W[b.number].copy(), b.rig.P[b.number].copy()
            if before is not None:
                turned = max(math.degrees(math.acos(max(-1, min(1, (float((x * y).sum()) - 1) / 2)))) for x, y in zip(W, before[0]))
                self.assertLess(turned, 30, (t, now.act))     # degrees in 1/40 s
                self.assertLess(abs(P - before[1]).max(), 0.12, (t, now.act))
            self.assertTrue(-0.05 < b._lowest() < 0.09, (t, now.act, b._lowest()))
            before = W, P
        ahead = sum(-b.rig.W[b.dress.human[n]][:, 2] for n in ("hips", "chest"))
        self.assertLess(abs(math.atan2(ahead[0], ahead[2])), 0.25)

    def test_she_stands_with_her_legs_together_and_straight_and_flat_on_the_ground(self):
        b = self.body()
        n, up = b.dress.human, self.moves.up

        def stands(q, high):
            b.rig.pose({b.number[i]: m for i, m in enumerate(matrices(q))}, np.eye(3), np.array([0.0, high * b.hips, 0.0]))
            P, across = b.rig.P, b.rig.P[n["rightUpperLeg"]] - b.rig.P[n["leftUpperLeg"]]
            x = np.array([across[0], 0, across[2]]) / math.hypot(across[0], across[2])
            bow = []
            for side, k in (("left", -1), ("right", 1)):
                hip, knee, foot = (P[n[side + j]] for j in ("UpperLeg", "LowerLeg", "Foot"))
                bow.append(float((knee - hip - (foot - hip) * (knee - hip)[1] / (foot - hip)[1]) @ x) * k)
            return float((P[n["rightFoot"]] - P[n["leftFoot"]]) @ x), b._lowest(), b.rig.W[n["leftFoot"]][1].copy(), max(bow)
        for kind, clips in (("stand", acts.IDLE), ("talk", acts.TALK), *((k + "@1", acts.CLIPS[k]) for k in ("点头", "摇头", "挥手", "抱胳膊", "叉腰") if k in acts.CLIPS)):
            for b.clip in sorted(set(clips)):
                for t in (0.0, 0.7, 1.4):
                    q, high = self.moves.pose(b.clip, t, kind.count("@") == 0)
                    _, ground, sole, _ = stands(local(q, up), high)
                    apart, now, flat, bow = stands(*b._pose(kind, t, kind.count("@") == 0))
                    self.assertTrue(-0.01 < apart < 0.13, (kind, b.clip, apart))
                    self.assertAlmostEqual(ground, now, delta=0.012)
                    self.assertLess(abs(sole - flat).max(), 0.05)
                    self.assertLess(bow, 0.012, (kind, b.clip))    # no knee stands outside the line from hip to foot

    def test_she_does_not_stand_up_straight_between_two_gestures(self):
        b, now = self.body(), Now()
        hand = lambda: b.rig.P[b.dress.human["rightHand"]][1]  # noqa: E731
        for i in range(80):
            b.tick(now, 1 / 40)
        down = hand()
        both = lambda name: [c for c in acts.CLIPS[name] if self.hands(b, c) > down + 0.1]  # noqa: E731 - some hearts are made with one hand
        with mock.patch.dict(acts.CLIPS, {n: both(n) for n in ("抱胳膊", "比心")}):
            self.assertTrue(acts.CLIPS["抱胳膊"] and acts.CLIPS["比心"])
            for name, start in (("抱胳膊", 1.0), ("比心", 3.0), ("抱胳膊", 5.0)):
                now.act, high = (name, start), []
                for i in range(80):
                    b.tick(now, 1 / 40)
                    high.append(hand())
                if start > 1:
                    self.assertGreater(min(high), down + 0.1, name)  # her hand does not hang by her side on the way

    def hands(self, b, clip):
        """How high the lower of her two hands is, all through the first two seconds of a motion."""
        low = []
        for i in range(9):
            q, high = self.moves.pose(clip, i / 4, loop=False)
            b.rig.pose(dict(zip(b.number, matrices(local(q, self.moves.up)))), np.eye(3), np.array([0.0, high * b.hips, 0.0]))
            low += [b.rig.P[b.dress.human[s + "Hand"]][1] for s in ("left", "right")]
        return min(low)

    def test_her_arms_go_round_her_not_through_her(self):
        b, q = self.body(), lambda n: local(self.moves.pose(acts.CLIPS[n][0], 1.5)[0], self.moves.up)
        for name in ("抱胳膊", "比心", "打电话"):
            self.assertGreater(max(b.arms.way_round(q("背手"), q(name)).values()), 0.2, name)
        self.assertEqual(max(b.arms.way_round(q("叉腰"), q("叉腰")).values()), 0.0)

    def test_she_walks_a_quarter_turn_from_the_front(self):
        b, now = self.body(), Now()
        now.pace, now.way = 0.55, SIDE
        for _ in range(120):
            b.tick(now, 1 / 40)
        ahead = -b.rig.W[b.dress.human["hips"]][:, 2]
        self.assertGreater(ahead[0], 0.9)  # to the right of the screen

    def test_where_she_is_touched(self):
        b, now = self.body(), Now()
        for _ in range(40):
            b.tick(now, 1 / 40)
        s = b.spots(512, 557)
        for bone, want in (("head", "face"), ("leftHand", "hand"), ("leftFoot", "feet"), ("chest", "body"), ("leftLowerLeg", "legs")):
            self.assertEqual(b.region(*(s[bone] if bone != "head" else (s[bone][0], s[bone][1] - 5)), 512, 557), want, bone)


if __name__ == "__main__":
    unittest.main()
