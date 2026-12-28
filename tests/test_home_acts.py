"""What she and the residents do with their hands and feet: a few verbs, several steps at once, what came of them told back
(app/home_plan.py, home/acts.js), and the residents on the whale bus (home/residents_whale.js)."""
import json
import os
import subprocess
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "app"), os.path.join(ROOT, "tests")]
import home_plan  # noqa: E402
import test_home  # noqa: E402

START = "require('./bake').load('./ground.bin'); const Clock = require('./world_clock'); Clock.real = () => 15; const say = (x) => { console.log(JSON.stringify(x)); process.exit() };"


def node(code):
    out = subprocess.run(["node", "-e", START + code], cwd=os.path.join(ROOT, "home"), capture_output=True, text=True, encoding="utf-8", timeout=100)
    if out.returncode or not out.stdout.strip():
        raise AssertionError(out.stderr[-1500:])
    return json.loads(out.stdout.strip().splitlines()[-1])


class StepsTest(unittest.TestCase):
    def test_verbs_and_words(self):
        got, lost = home_plan.steps([{"do": "take", "what": "汽水"}, {"do": "give", "what": "主人"}, {"do": "use", "what": "tea"}, {"do": "wear", "what": "睡衣"}, {"do": "go", "what": "tokyo"}, {"do": "fly"}])
        self.assertEqual([w for w, _, _ in got], ["take", "give", "tea", "dress", "ride"])
        self.assertEqual((got[0][2], got[1][2], got[3][2], got[4][2]), ({"thing": "汽水"}, {"to": "主人"}, {"outfit": "pajamas"}, {"to": "tokyo"}))
        self.assertEqual(lost, ["fly"])
        self.assertEqual(home_plan.steps('[{"do": "take", "what": "书"}]')[0], [("take", "", {"thing": "书"})])

    def test_nothing_is_hidden_after_a_meal(self):
        seen = []
        home_plan.decide(lambda s, u, **k: seen.append(u) or '{"steps": [{"do": "use", "what": "sea"}]}', "P", list(home_plan.WHAT), {}, "now", 15, "sailor", ["taiyaki"], [])
        self.assertIn("你刚吃过", seen[0])
        self.assertIn("ramen", seen[0])


class PlanTest(test_home.HomeTest):
    def setUp(self):
        super().setUp()
        self.home.go(visit=True)
        self.world.ready, self.world.url = True, "x"

    def done(self, **more):
        self.home._on_world({"event": "done", "planet": "home", **more})

    def ask(self):
        self.home._think = lambda step=None: self.home._on_planned(self.home.stay, step)
        self.tools["run"](steps=[{"do": "take", "what": "汽水"}, {"do": "give", "what": "主人"}])
        self.home._begin()

    def test_one_step_after_the_other(self):
        self.ask()
        self.assertEqual(self.home.doing[0], "take")
        self.done(what="take", ok=True, text="拿起了汽水")
        self.assertEqual(self.home.step[0], "give")
        self.assertTrue(self.home.step[2]["asked"])

    def test_the_way_the_chat_calls_it(self):  # through tools.py, as the model sends it
        from tools import Tools
        t = Tools({})
        t.add(self.tools["schema"], self.tools["run"])
        self.home._think = lambda step=None: self.home._on_planned(self.home.stay, step)
        steps = [{"do": "take", "what": "汽水"}, {"do": "give", "what": "主人"}]
        self.assertIn("动身", t.run("at_home", {"steps": steps})[0])
        self.assertEqual((self.home.step[0], [w for w, _, _ in self.home.plan]), ("take", ["give"]))
        self.assertIn("已经动身", t.run("at_home", {"steps": steps})[0])  # once more for the same: she goes on
        self.assertEqual(self.home.step[0], "take")

    def test_what_fails_ends_the_plan(self):
        self.ask()
        self.done(what="take", ok=False, text="这里没有汽水")
        self.assertIsNone(self.home.step)
        self.assertEqual(self.home.plan, [])
        self.assertTrue(any("没有汽水" in str(s) and "递给主人" in str(s) for s in self.sent))


for name in [n for n in dir(test_home.HomeTest) if n.startswith("test")]:  # only its setting is wanted here
    setattr(PlanTest, name, None)


class WorldTest(unittest.TestCase):
    def test_things_are_found_by_words(self):
        got = node("""
          const A = require('./acts'); const P = require('./page/planet'); const o = P.get('home'); const body = { at: { pos: { x: o.stop[0], z: o.stop[2] } }, planet: () => o }
          const f = (t) => { const p = A.place(body, t); return p && [p.o.key, p.q.does] }
          say({ tea: f('院子的茶桌喝茶'), far: f('冰淇淋车旁边吃冰淇淋'), none: f('火星上的游泳池'), items: ['喝汽水', '一本漫画书', '石头'].map(A.item), near: A.around({ ...body, at: { pos: { x: o.mid[0], z: o.mid[1] } } }).length })""")
        self.assertEqual((got["tea"][0], got["far"][0], got["none"], got["items"]), ("home", "sponge", None, ["soda", "book", ""]))
        self.assertGreater(got["near"], 0)

    @unittest.skipUnless(all(os.path.exists(os.path.join(ROOT, "home", "page", "residents", w + ".bin")) for w in ("chiffon", "eku")), "the two sisters are not in the repository")
    def test_two_on_the_whale_there_and_back(self):
        got = node("""
          const { Residents } = require('./residents'); const Fish = require('./residents_whale'); const { places } = require('./places'); const P = require('./page/planet')
          const R = new Residents({ tell () {} }, { pos: null, planet: () => P.get('tokyo'), yaw: 0 }, () => {}); let off = 0; const real = Date.now.bind(Date); Date.now = () => real() + off; const rides = []
          R.bus = { busy: false, async fly (a, b, o, up) { this.busy = true; up(); rides.push([b.key, o.who.length]); await new Promise((r) => setTimeout(r, 30)); off += 28000; this.busy = false; return true } }
          const e = R.get('eku'); const c = R.get('chiffon'); for (const p of [e, c]) { p.trip = p.extra = null; p.asked = Date.now() + 9e9; p.day = [{ from: 0, name: '', stay: 3, at: '00:00', go: places('tokyo').filter((q) => !q.home && !q.travel && !q.adult).slice(0, 3) }]; p.block = p.day[0] }
          const alone = Fish.may(c); const max = []; e.ask = 1; e.wait = Date.now() + 1e6; R.decided({ id: 'eku', n: 1, place: places('tokyo').find((q) => q.travel === 'prince').id, with: 'chiffon', minutes: 10 }); let there = false
          ;(async () => { for (let i = 0; i < 3600; i++) { off += 2000; for (const p of [e, c]) R._live(p, Date.now()); await new Promise((r) => setTimeout(r, i % 10 ? 0 : 15)); max.push(R.all.filter((p) => p.state.line === 'whale').length); if (e.key === 'prince' && c.key === 'prince') there = true; if (there && e.key === 'tokyo' && c.key === 'tokyo') break } say({ alone, there, back: e.key === 'tokyo' && c.key === 'tokyo', rides, most: Math.max(...max) }) })()""")
        self.assertEqual((got["alone"], got["there"], got["back"]), (False, True, True))
        self.assertEqual(got["rides"][0], ["prince", 2])
        self.assertLessEqual(got["most"], 2)

    def test_everybody_likes_to_get_away_somewhere(self):
        folder = os.path.join(ROOT, "home", "residents")
        for f in os.listdir(folder):
            if f.endswith(".json"):
                with open(os.path.join(folder, f), encoding="utf-8") as h:
                    who = json.load(h)
                if "day" in who:
                    self.assertTrue(set(who.get("getaway") or {}) & set(home_plan.NAMES), f)


if __name__ == "__main__":
    unittest.main()
