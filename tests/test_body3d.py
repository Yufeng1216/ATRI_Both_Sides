"""Her two bodies on the desktop: Live2D and 3D (form.py, body3d/). What needs her model's files is left out where they are not there."""
import json
import math
import os
import subprocess
import sys
import types
import unittest
from unittest import mock

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "app"))

import motions  # noqa: E402
import outfits  # noqa: E402
import reactions  # noqa: E402
import silence  # noqa: E402
from body3d import acts, pack  # noqa: E402
from body3d.avatar import Acts  # noqa: E402
from body3d.body import Body, Now  # noqa: E402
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
        self.assertEqual(set(acts.FACES), set(motions.EXPRESSIONS) - {"平静"})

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

    def test_clothes_of_either_cupboard(self):
        self.assertEqual(outfits.named("泳衣") or "泳装", "泳装")
        have = {"水手服和便鞋": dict(hint="", id="sailor_shoes", sleeps=False), "姐姐给的睡衣": dict(hint="", id="p", sleeps=True)}
        with mock.patch.object(outfits, "_solid", have):
            motions.use("3d")
            self.assertEqual((outfits.named("水手服"), outfits.named("睡衣"), outfits.named("宇航服")), ("水手服和便鞋", "姐姐给的睡衣", ""))
            self.assertEqual((outfits.everyday(), outfits.for_night()), ("水手服和便鞋", "姐姐给的睡衣"))
            self.assertTrue(outfits.is_for_night("姐姐给的睡衣"))
        motions.use("live2d")
        self.assertTrue(outfits.is_for_night(outfits.for_night()))
        self.assertFalse(outfits.is_for_night(outfits.everyday()))

    def test_in_home_the_new_names_have_a_gesture_too(self):
        self.assertEqual(silence.HOME["比心"], "heart")


class ActsTest(unittest.TestCase):
    def test_one_after_the_other_and_only_when_she_is_ready(self):
        a, yes, no = Acts(), lambda n: True, lambda n: False
        a.play("挥手", 0.0)
        a.play("坐下", 0.1)
        self.assertEqual(a.step(0.2, no), ("挥手", ""))   # she gets ready for it first
        self.assertEqual(a.step(0.3, yes), ("", "挥手"))
        self.assertEqual(a.step(0.5, yes), ("", ""))       # and it is seen before the next breaks it off
        self.assertFalse(a.cut)
        self.assertEqual(a.step(0.3 + a.SEEN + 0.1, no), ("坐下", ""))
        self.assertTrue(a.cut and a.busy(2.1) and not a.actions)
        self.assertEqual(a.step(0.3 + 2 * a.SEEN + a.WAIT, no), ("", "坐下"))  # nothing keeps her waiting for ever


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


class HomeCupboardTest(unittest.TestCase):
    """home/her_wardrobe.js: with the files of her model she dresses from her own cupboard, without them from the doll's."""

    def ask(self, code, files):
        fake = "require('fs').existsSync = (p) => " + ("true" if files else "!/atri\\./.test(String(p))") + ";"
        out = subprocess.run(["node", "-e", fake + "const W = require('./her_wardrobe');" + code], cwd=os.path.join(ROOT, "home"), capture_output=True, text=True, encoding="utf-8", timeout=30)
        self.assertEqual(out.returncode, 0, out.stderr)
        return json.loads(out.stdout)

    def test_without_the_files_it_is_the_doll(self):
        got = self.ask("console.log(JSON.stringify([W.all(), W.suits({ bed: true }), W.named('sailor')]))", False)
        self.assertIn("winter", got[0])
        self.assertEqual(got[1:], ["pajamas", "sailor"])

    @unittest.skipUnless(pack.there(), "her 3D model is not on this computer")
    def test_with_them_it_is_her_own_and_the_old_names_still_mean_something(self):
        got = self.ask("console.log(JSON.stringify([W.all(), W.suits({ bed: true }), Object.keys(W.DOLL).map(W.named), W.out('sailor', 'tokyo'), W.out('sailor', 'home')]))", True)
        self.assertNotIn("nightgown", got[0])
        self.assertIn(got[1], got[0])
        self.assertTrue(all(n in got[0] for n in got[2]), got[2])
        self.assertEqual(got[3:], ["sailor_shoes", "sailor"])


@unittest.skipUnless(pack.there(), "her 3D model is not on this computer")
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
        self.assertNotIn("nightgown", pack.closet())

    def test_from_one_action_to_the_next_without_a_leap_and_back_to_the_front(self):
        b, a, now = self.body(), Acts(), Now()
        plan, before = {0.2: "坐下", 4.0: "蹲下", 8.5: "踢腿", 11.5: "转圈", 13.2: "背手"}, None
        for i in range(int(25 * 40)):
            t = i / 40
            for k, name in plan.items():
                if abs(k - t) < 0.0125:
                    a.play(name, 50 + t)
            now.then, _ = a.step(50 + t, b.ready_for)
            now.small, dy, scale = a.frame(50 + t)
            now.small = {**now.small, "_dy": dy, "_scale": scale}
            now.cut, a.cut = now.cut or a.cut, False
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
