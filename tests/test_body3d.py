"""Her two bodies on the desktop: Live2D and 3D (form.py, body3d/). What is only true of the author's own model is left out where that is not there."""
import json
import math
import os
import re
import subprocess
import sys
import time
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
from PyQt5.QtCore import QRect  # noqa: E402
from body3d import acts, duet, friends, ledges, pack  # noqa: E402
from body3d.avatar import Acts  # noqa: E402
from body3d.body import FEET, SEAT, Body, Now  # noqa: E402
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
    """Her window: 440 by 500, so that a metre is 312 points; her soles are 41 over its lower edge."""
    _press_global, _dragged = None, False

    def __init__(self, x, y=892):
        self.at, self.up, self.moved = x, y, types.SimpleNamespace(emit=lambda: None)

    x, y = lambda s: s.at, lambda s: s.up
    width, height = lambda s: 440, lambda s: 500

    def move(self, x, y):
        self.at, self.up = x, y


def screen(left, top, right, bottom):
    return types.SimpleNamespace(left=lambda: left, top=lambda: top, right=lambda: right - 1, bottom=lambda: bottom - 1)


class StrollTest(unittest.TestCase):
    ONE, TWO = screen(0, 0, 2560, 1392), screen(2560, 0, 5120, 1528)

    def one(self, x=700, y=892, seen=(), mouse=None, screens=None, may=lambda alone: True):
        """(her window, her way about, what is on the screen: change it as you like)"""
        w, there, screens = Window(x, y), dict(seen), screens or [self.ONE]
        s = Stroll(w, lambda: next(r for r in screens if r.left() <= w.at + 220 <= r.right() + 1), may, lambda: screens, lambda: mouse, lambda: list(there.items()), there.get)
        return w, s, there

    def run_(self, s, secs, until=lambda: False):
        """→ where her window was at each moment"""
        out = []
        for i in range(int(secs * 60)):
            s.tick(i / 60, 1 / 60)
            out.append((s.avatar.at, s.avatar.up))
            if until():
                break
        return out

    def test_she_goes_sideways_within_the_screen_and_turns_back(self):
        for start in (0, 700, 2100):
            w, s, _ = self.one(start)
            self.assertTrue(s.go())
            right = s.to > start + 220
            while s.on:
                before = w.at
                s.tick(0, 1 / 60)
                self.assertEqual(s.way, (SIDE if right else -SIDE) if s.on else 0.0)
                self.assertLess(abs(w.at - before), 14)  # no leap
                self.assertTrue(-111 <= w.at <= 2560 - 440 + 111 and w.up == 892)
            self.assertEqual((s.pace, s.way), (0.0, 0.0))
            self.assertGreater(abs(w.at - start), 200)

    def test_she_stops_when_something_comes_up_and_keeps_still_on_a_small_screen(self):
        go = [True]
        w, s, _ = self.one(may=lambda alone: go[0])
        s.go()
        go[0] = False
        s.tick(0, 0.02)
        self.assertFalse(s.on)
        self.assertFalse(self.one(0, screens=[screen(0, 0, 440, 1392)])[1].go())

    def test_on_to_the_next_screen_and_back_over_the_step_between_them(self):
        w, s, _ = self.one(2000, screens=[self.ONE, self.TWO])
        s.home = 2220, 1392
        s._walk(3500)
        self.run_(s, 60, lambda: not s.on)
        self.assertEqual((round(w.at, -1), w.up), (3280, 892))
        w, s, _ = self.one(3000, 1028, screens=[self.ONE, self.TWO])   # where that one is lower
        s.home = 3220, 1528
        s._walk(1500)
        way = self.run_(s, 60, lambda: not s.on)
        self.assertEqual((round(w.at, -1), w.up), (1280, 892))
        self.assertTrue(all(y <= 892 for x, y in way if x + 220 < 2400))

    def test_she_sits_on_a_window_goes_along_with_it_and_comes_down_when_it_is_gone(self):
        w, s, there = self.one(700, seen={7: (400, 400, 1600, 1200)})
        self.assertTrue(s.go("seat"))
        self.run_(s, 40, lambda: bool(s.seat))
        sits = w.up + 500 - (SEAT + FEET) * s.metre
        self.assertAlmostEqual(sits, 400, delta=1)
        self.assertTrue(400 <= w.at + 220 <= 1600)
        at = w.at, w.up
        for i in range(10):
            there[7] = tuple(v + d * (i + 1) for v, d in zip((400, 400, 1600, 1200), (9, 5, 9, 5)))
            s.tick(0, 1 / 60)
        self.assertEqual((w.at - at[0], w.up - at[1]), (90, 50))
        there[8] = (0, 0, 2560, 1392)       # another one is opened over it
        there_ = [(8, there[8]), (7, there[7])]
        s.seen = lambda: there_
        self.run_(s, 5, lambda: not s.seat and not s.on)
        self.assertEqual((s.seat, w.up), (None, 892))
        s.seen = lambda: [(7, there[7])]
        s.go("seat")
        self.run_(s, 40, lambda: bool(s.seat))
        there.pop(7)                         # closed
        fell = self.run_(s, 5, lambda: not s.seat and not s.on)
        self.assertEqual((w.up, s.wants), (892, "惊吓"))
        self.assertGreater(len(fell), 15)    # she falls, she is not simply there

    def test_set_down_on_an_edge_she_sits_there_and_elsewhere_she_stays_where_you_put_her(self):
        w, s, _ = self.one(700, 100, seen={7: (400, 480, 1600, 1200)})
        s.put()
        self.assertEqual(s.seat[0], 7)
        self.run_(s, 400)
        self.assertEqual(s.seat[0], 7)       # not by herself: you put her there
        w.move(700, 700)
        s.put()
        self.assertEqual((s.seat, s.home, w.up), (None, (920, 1200), 700))
        w.move(700, 100)
        s.put()
        s.leave()
        self.assertEqual((s.seat, w.up), (None, 700))

    def test_to_the_mouse_and_to_the_side_of_a_window(self):
        for at, does in (((1800, 1340), "蹲下"), ((1800, 1150), "按按钮"), ((1800, 700), "抬头"), ((1800, 100), "指路")):
            w, s, _ = self.one(700, mouse=at)
            self.assertTrue(s.go("mouse"))
            self.run_(s, 30, lambda: not s.on)
            self.assertEqual((s.wants, s.side), (does, 1))
            self.assertAlmostEqual(1800 - w.at - 220, 0.42 * s.metre, delta=6)
        self.assertFalse(self.one(1450, mouse=(1800, 900))[1].go("mouse"))    # she is there already
        w, s, _ = self.one(700, seen={7: (1500, 300, 2300, 1300)})
        self.assertTrue(s.go("poke"))
        self.run_(s, 30, lambda: not s.on)
        self.assertEqual((s.wants, s.side), ("按按钮", 1))
        self.assertAlmostEqual(1500 - w.at - 220, 0.36 * s.metre, delta=6)

    def test_caught_in_the_air_and_let_go_without_a_drag(self):
        w, s, _ = self.one(700, seen={7: (400, 400, 1600, 1200)})
        s.go("seat")
        self.run_(s, 40, lambda: s.air and s.air[4] > 0.4)
        w._press_global, w._dragged = (0, 0), True
        self.run_(s, 1)
        self.assertEqual((s.on, w.up < 892), (False, True))
        w._press_global, w._dragged = None, False
        self.run_(s, 4)
        self.assertEqual((s.on, w.up), (False, 892))

    def test_what_there_is_to_sit_on(self):
        seen = [(1, (100, 300, 500, 900)), (2, (300, 200, 900, 800)), (3, (0, 210, 1000, 1000))]
        self.assertEqual(ledges.tops(seen), [(1, 300, 100, 500), (2, 200, 300, 900), (3, 210, 0, 300), (3, 210, 900, 1000)])
        self.assertEqual(ledges.sides(seen, 700), [(100, 1), (500, -1), (900, -1), (0, 1), (1000, -1)])
        self.assertTrue(ledges.is_one("Chrome_WidgetWin_1", 0x280100, 1400, 900))
        for no in (("Progman", 0x200080, 5120, 1600), ("Shell_TrayWnd", 0x88, 2560, 48), ("CEF-OSC-WIDGET", 0x8080080, 2559, 1440), ("HwndWrapper", 0x80008, 645, 567), ("Tiny", 0x100, 100, 40)):
            self.assertFalse(ledges.is_one(*no), no)

    def test_what_there_is_no_place_for_she_is_told_and_by_itself_nothing_begins(self):
        w, s, _ = self.one()
        self.assertFalse(any(s.can(k) or s.go(k) for k in ("seat", "poke", "down", "other", "back")))
        self.assertEqual(set(self.run_(s, 1200)), {(700, 892)})       # twenty minutes: the program has no ideas of its own
        w, s, _ = self.one(700, seen={7: (400, 400, 1600, 1200)})
        self.assertTrue(s.go("seat"))
        self.run_(s, 40, lambda: bool(s.seat))
        self.run_(s, 600)
        self.assertEqual(s.seat[0], 7)       # nor does it fetch her down
        self.assertTrue(s.can("down"))

    def test_to_either_side_to_the_other_screen_and_back(self):
        w, s, _ = self.one(700, screens=[self.ONE, self.TWO])
        for what, where in (("left", (0, 400)), ("right", (1900, 2400)), ("other", (2560, 5120)), ("back", (900, 940))):
            self.assertTrue(s.can(what) and s.go(what), what)
            self.run_(s, 90, lambda: not s.on)
            self.assertTrue(where[0] <= w.at + 220 <= where[1], (what, w.at))
            self.assertFalse(s.can(what) and what != "other", what)


class SmokeTest(unittest.TestCase):
    def test_the_cloud_she_comes_in_as_3d_lies_where_her_window_will_be(self):
        import moved
        self.app = moved.application(sys.argv)
        import gui
        w = types.SimpleNamespace(solid=types.SimpleNamespace(WIDE=0.88, HIGH=1.237), SHAPE=0.75, feet_x=0.5, veiled=True, _size=None, _plain=None, now=QRect(900, 600, 291, 388),
                                  moved=types.SimpleNamespace(emit=lambda: None), update=lambda: None)
        w.geometry, w.setGeometry = lambda: w.now, lambda g: setattr(w, "now", g)
        w._fitting, w._fit = lambda: gui.AtriWidget._fitting(w), lambda: gui.AtriWidget._fit(w)
        place = lambda: gui.AtriWidget.place(w, coming=True)  # noqa: E731
        before = place()
        self.assertGreater(before.height(), 388)
        gui.AtriWidget.unveil(w)
        self.assertEqual((place(), w.now), (before, before))


class StandInTest(unittest.TestCase):
    def test_her_window_is_empty_while_it_changes_and_a_picture_of_her_stands_there(self):
        import moved
        self.app = moved.application(sys.argv)
        from PyQt5.QtGui import QImage
        import stand_in
        picture = QImage(40, 50, QImage.Format_ARGB32_Premultiplied)
        picture.fill(0xffff0000)
        seen, s = [], stand_in.StandIn()
        her = types.SimpleNamespace(blank=False, geometry=lambda: QRect(10, 20, 40, 50), winId=lambda: 0, grabFramebuffer=lambda: picture, repaint=lambda: seen.append((her.blank, s.picture is picture)))
        with mock.patch.object(stand_in, "shown", lambda: None):
            s.ready(her)
            s.change(her, lambda: seen.append("changes"))
        self.assertEqual(seen[:3], [(True, True), "changes", (False, True)])
        self.assertEqual((her.blank, s.picture, s.geometry()), (False, None, QRect(10, 20, 40, 50)))
        s.hide()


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


class DuetTest(unittest.TestCase):
    """A friend drops in for a moment (body3d/duet.py)."""

    def test_nobody_leaps_and_both_hands_are_where_they_meet(self):
        for kind in duet.LONG:
            for size in friends.SIZE.values():
                for side in (1, -1):
                    was = None
                    for i in range(int(duet.ends(kind) * 60)):
                        now = duet.script(kind, i / 60, side, size)
                        if was:
                            for a, b in zip(was, now):
                                self.assertLess(math.hypot(a.x - b.x, a.z - b.z), 0.03, (kind, i / 60))
                                self.assertLess(abs(math.remainder(a.way - b.way, 2 * math.pi)), 1.2, (kind, i / 60))    # (she turns there by and by: body.py)
                                self.assertTrue(all(abs(a.hands[o][1] - b.hands[o][1]) < 0.05 for o in set(a.hands) & set(b.hands)))
                        was = now
                    self.assertEqual((now[0].x, now[0].z), (0.0, 0.0))    # she stands where she stood
                    self.assertAlmostEqual(now[0].way, 0.0, 2)
        she, friend = duet.script("dance", duet.COMES + duet.WALKS + 4, 1, 1.07)
        for hers, theirs in (("left", "right"), ("right", "left")):
            self.assertLess(math.dist(she.hands[hers][0], friend.hands[theirs][0]), 0.13)

    @unittest.skipUnless(friends.there() and pack.there(), "the models are not here")
    def test_a_hand_goes_where_it_is_told(self):
        for who in friends.there():
            with mock.patch.object(pack.Dress, "_picture", staticmethod(lambda name: None)):
                dress = pack.Dress(friends.wears(who), who)
            b, now = Body(pack.Moves(), friends.faces(who)), Now()
            b.wear(dress)
            now.still = True
            self.assertLessEqual({k for f in ("开心", "温柔", "大笑", "期待") for k in acts.FACES[f]} - set(b.look["face"].looks), {"星星眼1"})
            spot = (0.12, 0.72, 0.22)
            b.hands = {"left": (spot, 1.0, (0.0, 0.0, 1.0), (0.0, -1.0, 0.0), 0.0)}
            for _ in range(40):
                b.tick(now, 1 / 30)
            hand = dress.human["leftHand"]
            self.assertLess(math.dist(b.rig.P[hand], spot), 0.01)
            turned = b.rig.W[hand]
            self.assertAlmostEqual(abs(np.linalg.det(turned)), 1.0, 4)

    def test_what_a_friend_wears_goes_with_the_season(self):
        for who in friends.there():
            with open(os.path.join(friends.FOLDER, who + ".closet.json"), encoding="utf-8") as f:
                closet = json.load(f)
            for month in range(1, 13):
                for day in (3, 12, 21, 27):
                    at = time.struct_time((2027, month, day, 12, 0, 0, 0, month * 30 + day, 0))
                    o = closet[friends.wears(who, at) or "original"]
                    self.assertNotIn(o["group"], ("睡衣居家", "运动"))
                    if month in (12, 1, 2) and not (month == 12 and day == 21):
                        self.assertGreater(o["sleeve"], 0.3, (who, month, o["name"]))
            at = time.struct_time((2027, 12, 29, 12, 0, 0, 0, 363, 0))
            worn = [friends.wears(who, at) for _ in range(30)]
            self.assertTrue(all(a != b for a, b in zip(worn, worn[1:])), worn)    # another one each time
            self.assertGreater(len(set(worn)), 3)

    def visit(self, **more):
        said = []
        solid = types.SimpleNamespace(avatar=types.SimpleNamespace(place=lambda: QRect(300, 200, 400, 500)), kept=(None,),
                                      body=types.SimpleNamespace(rig=types.SimpleNamespace(P={0: (0, 0.98, 0)}), dress=types.SimpleNamespace(human={"head": 0})))
        with mock.patch.object(duet.Duet, "_read", lambda self: None):
            d = duet.Duet(solid, "pat", "eku", lambda where, then: said.append((where(), then, where)))
        d.body = types.SimpleNamespace(tick=lambda now, dt: None, facing=0.0)
        d.begin(1)
        return d, said

    def test_she_comes_and_goes_in_a_puff_of_smoke(self):
        d, puffs = self.visit()
        now, seen = Now(), 0
        for i in range(int(duet.ends("pat") * 30) + 1):
            now.small = {}
            d.step(now, 1 / 30)
            seen += d.seen
        self.assertEqual(len(puffs), 2)
        self.assertGreater(seen, 200)
        self.assertGreater(puffs[0][0][0], 500)    # to the right of the middle of the window
        self.assertEqual(puffs[0][0], puffs[0][2]())    # and the smoke stays where she came, whatever way she has gone since
        puffs[1][1]()
        self.assertTrue(d.over and not d.seen and not d.on)

    def test_taken_up_by_the_mouse_the_friend_is_gone(self):
        d, puffs = self.visit()
        d.step(Now(), 1 / 30)
        d.cut()
        d.cut()
        self.assertEqual(len(puffs), 2)
        puffs[1][1]()
        self.assertFalse(d.on)

    def test_what_is_a_call_for_a_friend_and_what_only_talk_of_her(self):
        for words, want in (("叫雪纺来", ("", "chiffon")), ("让库库过来陪你跳个舞", ("dance", "eku")), ("把chiffon叫出来", ("", "chiffon")), ("召唤eku", ("", "eku")), ("叫 Eku 来摸摸你的头", ("pat", "eku")),
                            ("雪纺快来", ("", "chiffon")), ("你能叫雪纺来吗？", ("", "chiffon")), ("叫雪纺。", ("", "chiffon")), ("叫你的好朋友来玩", ("", "")), ("叫个朋友来陪你吧", ("", "")),
                            ("想看你和雪纺跳舞", ("dance", "chiffon")), ("和库库击个掌", ("clap", "eku")), ("让裤裤出来一下", ("", "eku")), ("雪坊过来", ("", "chiffon")), ("你和雪纺跳支舞吧", ("dance", "chiffon"))):
            self.assertEqual(friends.called(words), want, words)
        for words in ("雪纺是什么料子", "刚才雪纺来了吗", "不要叫库库来", "刚刚来的是谁", "我叫朋友来家里吃饭", "为什么叫不出来雪纺", "你和雪纺跳过舞吗", "库库喜欢看书吗", "今天下雨", "叫我起床"):
            self.assertIsNone(friends.called(words), words)

    @unittest.skipUnless(acts.DUETS, "her friends are not here")
    def test_however_she_writes_it_the_one_she_names_comes(self):
        self.addCleanup(motions.use, "live2d")
        motions.use("3d")
        for tag, kind, who in (("叫雪纺来", None, "chiffon"), ("雪纺", None, "chiffon"), ("召唤库库", None, "eku"), ("和库库一起跳舞", "dance", "eku"), ("库库摸摸头", "pat", "eku"), ("和雪纺跳舞", "dance", "chiffon"), ("和朋友跳舞", "dance", None)):
            for _ in range(8):
                what, name = motions.resolve_tag(tag)
                self.assertEqual(what, "action")
                self.assertIn(kind, (None, acts.DUETS[name][0]), tag)
                self.assertIn(who, (None, acts.DUETS[name][1]), tag)
        self.assertEqual(motions.resolve_tag("跳舞"), ("action", "跳舞"))

    @unittest.skipUnless(acts.DUETS, "her friends are not here")
    def test_you_ask_for_a_friend_and_whether_she_calls_her_is_up_to_atri(self):
        from body3d.avatar import Solid
        form, host = desk(None)
        avatar = host.avatar
        form.heard("叫雪纺来")
        self.assertIn("3D", form.wish())             # she is Live2D: nobody can come, and she says so
        solid = avatar.solid = Solid(avatar, lambda: StrollTest.ONE, lambda alone: True)
        solid.body = object()
        self.assertEqual((form.heard("今天好冷"), form.wish()), (None, ""))
        for words, there, not_there in (("叫雪纺来", ["[和雪纺跳舞]", "[雪纺击掌]", "猫耳"], ["库库"]), ("eku过来陪陪她", ["[库库摸头]"], ["雪纺"]), ("和雪纺跳个舞", ["[和雪纺跳舞]"], ["摸头", "库库"]),
                                        ("叫你的好朋友来跳舞", ["[和雪纺跳舞]", "[和库库跳舞]"], ["击掌"])):
            form.heard(words)
            told = form.wish()
            self.assertTrue(all(w in told for w in there) and not any(w in told for w in not_there), told)
            self.assertIn("由你决定", told)
            self.assertEqual((solid.anim.line, solid.duet), ([], None))     # the program calls nobody
        solid.play("库库击掌")
        solid.play("和雪纺跳舞")
        self.assertEqual(solid.anim.line, ["库库击掌"])       # one visit at a time
        with mock.patch.object(duet.Duet, "_read", lambda self: None):
            solid._invite("库库击掌")
        form.heard("叫雪纺来")
        self.assertIn("库库这会儿已经在你旁边了", form.wish())
        self.assertIn("现在库库来和你击了个掌", form.context())
        self.assertIn("棕色长发", form.context())
        host.home.at_home = True
        form.heard("叫雪纺来")
        self.assertEqual(form.wish(), "")


def desk(solid, **state):
    """(form.py's Form, a host as she has on the desktop)"""
    import moved
    moved.application(sys.argv)
    from form import Form
    signal, no = types.SimpleNamespace(connect=lambda f: None), lambda *a: False
    avatar = types.SimpleNamespace(broken=signal, arrived=signal, isVisible=lambda: True, solid=solid, expect=lambda: None, _press_global=None, underMouse=no, anim=types.SimpleNamespace(busy=no))
    host = types.SimpleNamespace(avatar=avatar, home=types.SimpleNamespace(at_home=False), state=state, save_state=lambda: None, gated=False, typing=no, busy=no, on_call=no, on_phone=no, preview=None,
                                 runner=types.SimpleNamespace(playing=no), input_bar=types.SimpleNamespace(isVisible=no), ears=types.SimpleNamespace(listening=False), situation=lambda: "心情很好", engine_ready=True,
                                 last_activity=time.time() - 600, engine=types.SimpleNamespace(persona="你是亚托莉", ask=None))
    form = Form(host, {"idle_animations": True})
    form.life.timer.stop()
    return form, host


class DeskLifeTest(unittest.TestCase):
    def setUp(self):
        import desk_life
        motions.use("3d")
        self.addCleanup(motions.use, "live2d")
        self.module, self.went, self.did, self.asked = desk_life, [], [], []
        stroll = types.SimpleNamespace(sitting=False, on=False, can=lambda how: how != "down", go=lambda how: how != "seat" and not self.went.append(how), stop=lambda: None)
        solid = types.SimpleNamespace(body=object(), company=False, stroll=stroll, idle=lambda name: "晃腿" if stroll.sitting else name, met=[])
        self.form, self.host = desk(solid)
        self.host.avatar.play = self.did.append
        self.life = self.form.life
        self.answer = "{}"
        self.host.engine.ask = lambda system, user, **_: self.asked.append((system, user)) or self.answer
        for name, v in (("away", lambda: 5.0),):
            p = mock.patch.object(desk_life, name, v)
            p.start()
            self.addCleanup(p.stop)

    def think(self):
        self.life.next = 0
        with mock.patch.object(self.module.threading, "Thread", lambda target, daemon: types.SimpleNamespace(start=target)):
            self.life.tick()

    @unittest.skipUnless(acts.DUETS and "坐上窗口" in acts.STROLLS, "her model is not here")
    def test_she_thinks_it_out_once_and_the_program_carries_it_out_at_her_times(self):
        self.answer = '好的 {"steps": [{"do": "走走", "after": 0, "why": "活动一下"}, {"do": "坐上窗口", "after": 5}, {"do": "[和雪纺跳舞]", "after": 10, "why": "想她了"}, {"do": "飞上月亮", "after": 1}]}'
        self.think()
        system, user = self.asked[0]
        self.assertTrue("你是亚托莉" in system and "由你自己决定" in system)
        self.assertTrue(all(w in user for w in ("心情很好", "走走", "和库库跳舞", "10 分钟没和你说话")) and "跳下来" not in user)     # only what she can do now
        now = time.time()
        with mock.patch.object(self.module.time, "time", lambda: now + 1):
            self.life.tick()
            self.life.tick()
        self.assertEqual((self.went, self.did), (["walk"], []))
        with mock.patch.object(self.module.time, "time", lambda: now + 310):
            self.life.tick()
        with mock.patch.object(self.module.time, "time", lambda: now + 920):
            self.life.tick()
            words = self.life.words()
        self.assertEqual(self.did, ["和雪纺跳舞"])
        self.assertTrue("想坐上窗口，没做成：现在没有能坐的窗口" in words and "和雪纺跳舞（想她了）" in words, words)
        self.assertEqual((len(self.asked), self.life.plan), (1, []))
        self.life.plan, self.life.due = [("走走", 0, "")], now + 9e9
        self.life.next = now - 2400         # what she thought an hour ago is no longer how she feels
        with mock.patch.object(self.module.threading, "Thread", lambda target, daemon: types.SimpleNamespace(start=target)):
            self.life.tick()
        self.assertEqual(len(self.asked), 2)

    def test_nothing_is_asked_or_done_while_you_are_away_or_it_is_switched_off_or_no_answer_comes(self):
        with mock.patch.object(self.module, "away", lambda: 3600.0):
            self.think()
        self.host.engine_ready = False       # her model is not there yet, or this is only the preview
        self.think()
        self.host.engine_ready = True
        self.assertEqual(self.asked, [])
        for self.answer in ("嗯……不知道", '{"steps": []}', '{"steps": "走走"}', '{"steps": [3]}'):
            self.think()
            self.assertEqual((self.life.plan, self.life.thinking), ([], False), self.answer)
            self.assertGreater(self.life.next, time.time() + 1000)       # not again and again

        def fails(*_, **__):
            raise OSError("no network")
        self.host.engine.ask = fails
        self.think()
        self.assertEqual((self.life.plan, self.life.thinking, self.went), ([], False, []))
        self.life.plan = [("走走", 0, "")]
        self.form.let_stroll(False)
        self.life.tick()
        self.assertEqual((self.life.plan, self.went), ([], []))

    @unittest.skipUnless(acts.DUETS and "坐上窗口" in acts.STROLLS, "her model is not here")
    def test_her_small_movements_are_those_she_has_chosen(self):
        stroll = self.host.avatar.solid.stroll
        self.assertIn(self.life.small(15)[0], dict(acts.IDLE_ACTIONS))      # habits, until she has thought
        self.answer = '{"feel": "有点困", "small": ["打哈欠", "[托腮]", "抖腿", "走走", "和雪纺跳舞", "托腮", "背手", "转圈"], "every": 40, "steps": []}'
        self.think()
        offered = self.asked[0][1].split("【小动作】")[1].split("。")[0].split("、")
        self.assertFalse({"抖腿", "踢腿", "晃腿", "蹲下", "走走", "和雪纺跳舞", "换睡衣"} & set(offered))     # like a young lady, and in her place
        self.assertTrue({"托腮", "背手", "歪头", "打哈欠"} <= set(offered))
        got = [self.life.small(15) for _ in range(200)]
        self.assertEqual({n for n, _ in got}, {"打哈欠", "托腮", "背手", "转圈"})
        self.assertTrue(all(a[0] != b[0] for a, b in zip(got, got[1:])) and all(28 <= p <= 56 for _, p in got))
        self.assertIn("有点困", self.life.words())
        stroll.sitting = True
        self.assertEqual({self.life.small(15)[0] for _ in range(60)} & acts.GROUND, set())
        self.life.few = ["转圈"]
        self.assertEqual(self.life.small(15)[0], "晃腿")
        self.answer = "唔"
        self.think()
        self.assertEqual((self.life.few, self.life.feel), (["转圈"], "有点困"))      # no answer: as she was

    def test_home_and_the_desktop_do_not_meddle_with_each_other(self):
        import gui
        shown, faces = [], []
        her = types.SimpleNamespace(home=types.SimpleNamespace(at_home=True, gesture=lambda face, acts: shown.append(acts)), avatar=self.host.avatar, set_outfit=self.did.append)
        her.avatar.set_expression = lambda *a, **k: faces.append(a)
        gui.Atri._animate(her, "微笑", ["坐上窗口", "和雪纺跳舞", "换装:水手服", "换睡衣", "点头"])
        self.assertEqual((shown, self.did, faces), ([["点头"]] if acts.DUETS else shown, [], []))     # in Home: a nod, and nothing on the desktop
        for form in ("3d", "live2d"):
            motions.use(form)
            here, there = motions.prompt_section(), motions.prompt_section(away=True)
            self.assertTrue("换装:" in here and "点头" in here and "点头" in there)
            self.assertFalse([w for w in ("换装:", "桌面形态", *acts.MOVED) if re.search(rf"(?<![\u4e00-\u9fff]){w}=|{w}:|\[{w}\]|桌面形态", there) and w in there], form)
        import at_desk
        import brain
        import tools
        for text in (tools.TOOL_RULES, brain.PLANNER_RULES):
            self.assertEqual(tools.rules_for(text, ("look_around",)), text)
            there = tools.rules_for(text, at_desk.TOOLS)
            self.assertFalse([w for w in (*at_desk.TOOLS, "屏幕", "摄像头") if w in there])
            self.assertGreater(len(there), 100)
        hidden = types.SimpleNamespace(isVisible=lambda: False, solid=types.SimpleNamespace(play=self.did.append))
        gui.AtriWidget.play(hidden, "凑近")
        self.assertEqual(self.did, [])
        motions.use("3d")
        solid, self.host.home.at_home = self.host.avatar.solid, True
        solid.met = [("库库击掌", time.time())] if acts.DUETS else []
        self.life.plan, self.life.feel = [("走走", 0, "")], "想散步"
        self.think()
        self.assertEqual((self.asked, self.went, self.life.plan, self.life.feel, self.form.context()), ([], [], [], "", ""))
        self.life._planned({"steps": [("走走", 0, "")], "small": ["点头"], "every": 9, "feel": "闷"})     # an answer that comes when she has left
        self.assertEqual((self.life.plan, self.life.few), ([], []))
        self.host.home.at_home = False
        self.assertGreater(self.life.next, time.time() + 60)

    def test_without_leave_to_walk_and_as_live2d_she_only_keeps_her_place(self):
        self.answer = '{"feel": "开心", "small": ["摇摆", "歪头"], "every": 1, "steps": [{"do": "走走"}, {"do": "和雪纺跳舞"}, {"do": "伸懒腰"}]}'
        for solid, form in ((self.host.avatar.solid, "3d"), (None, "live2d")):
            motions.use(form)
            self.host.avatar.solid, self.host.state["strolls"], self.life.few, self.life.plan = solid, form != "3d", [], []
            self.did.clear()
            self.think()
            self.assertNotIn("去哪里", self.asked[-1][1])
            self.assertNotIn("雪纺", self.asked[-1][1])
            for _ in range(3):
                self.life.tick()
            self.assertEqual((self.went, self.did[-1], self.life.few), ([], "伸懒腰", ["摇摆", "歪头"]), form)
            self.assertFalse(set(self.did) & set(acts.MOVED))
            self.assertGreaterEqual(self.life.small(15)[1], 5)
            self.assertIn("开心", self.life.words())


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

    def test_up_on_a_window_her_legs_hang_whatever_her_arms_do(self):
        b, now = self.body(), Now()
        n = b.dress.human
        now.seat = True
        for i in range(40 * 9):
            t = i / 40
            now.act, now.small = (("挥手", 3.0), {}) if 3 <= t < 6 else (None, {})
            b.tick(now, 1 / 40)
            if t > 1.5:
                self.assertAlmostEqual(b.rig.P[n["hips"]][1], 0.43, delta=0.04)
                for side in ("left", "right"):
                    hip, knee, foot = (b.rig.P[n[side + k]] for k in ("UpperLeg", "LowerLeg", "Foot"))
                    self.assertLess(abs(knee[1] - hip[1]), 0.12)            # thighs level
                    self.assertGreater(knee[1] - foot[1], 0.2)              # shins down
                self.assertLess(np.linalg.norm(b.rig.P[n["leftLowerLeg"]] - b.rig.P[n["rightLowerLeg"]]), 0.1)    # her knees together
                self.assertGreater(abs(b.facing), 0.3)                      # and not straight to the front
            if t == 4.5:
                self.assertTrue(b.kind.startswith("挥手"))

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
