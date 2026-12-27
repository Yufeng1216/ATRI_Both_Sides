"""The year in Home's Tokyo (home/page/season.js, tokyo_feast.js, weather.js): which festival when, how long the days are, and what you may choose."""
import json
import os
import shutil
import subprocess
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "app")]

import home_company  # noqa: E402


def node(code):
    done = subprocess.run(["node", "-e", code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
    if not done.stdout:
        raise AssertionError(done.stderr[-800:])
    return json.loads(done.stdout)


PAGE = "global.document = {}; const kept = { scene: %s }; global.localStorage = { getItem: (k) => kept[k] || null, setItem (k, v) { kept[k] = v }, removeItem (k) { delete kept[k] } }; const S = require('./page/season');"


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class SeasonTest(unittest.TestCase):
    def test_every_festival_stays_six_days(self):
        days = node("""const S = require('./page/season'); const n = {}; for (let i = 0; i < 365; i++) { const d = new Date(2027, 0, 1 + i, 12); const k = S.festOf(d); (n[k] = n[k] || []).push(d.getMonth() * 100 + 100 + d.getDate()) } console.log(JSON.stringify(n))""")
        self.assertEqual(set(days) - {""}, {"hanabi", *home_company.FESTS})
        for key in ("setsubun", "valentine", "hina", "kodomo", "tanabata", "obon", "tsukimi", "shichigosan"):
            self.assertEqual(len(days[key]), 6, key)
        self.assertEqual(days["kodomo"], [502, 503, 504, 505, 506, 507])
        self.assertIn(1231, days["newyear"])
        self.assertGreater(len(days[""]), 200, "most of the year is an ordinary day")

    def test_the_great_fireworks_are_once_a_month(self):
        nights = node("""const S = require('./page/season'); const n = []; for (let i = 0; i < 365; i++) { const d = new Date(2027, 0, 1 + i, 20); if (S.hanabi(d)) n.push([d.getMonth(), d.getDay(), S.festOf(d), S.hanabi(new Date(2027, 0, 1 + i, 15))]) } console.log(JSON.stringify(n))""")
        self.assertEqual([n[0] for n in nights], list(range(12)))
        self.assertTrue(all(n[1:] == [6, "hanabi", False] for n in nights), nights)

    def test_the_days_are_as_long_as_they_really_are(self):
        for season, rise, set_ in (("winter", 6.8, 16.7), ("green", 4.45, 18.95), ("summer", 4.8, 18.8)):
            up, down, *light = node(PAGE % json.dumps(json.dumps({"season": season})) + "console.log(JSON.stringify([...S.day, S.sun(0), S.sun(12), S.sun(S.day[1]), S.sun(23.9)]))")
            self.assertAlmostEqual(up, rise, delta=0.25)
            self.assertAlmostEqual(down, set_, delta=0.25)
            self.assertEqual(light, sorted(light))

    def test_what_you_choose_is_shown_and_given_back(self):
        out = node(PAGE % "'{\"fest\":\"tanabata\"}'" + "const a = [S.fest, S.now, S.month]; S.choose({ season: 'winter' }); const b = kept.scene; S.choose({}); console.log(JSON.stringify([a, b, kept.scene || null]))")
        self.assertEqual(out, [["tanabata", "summer", 6], '{"season":"winter"}', None])
        self.assertEqual(node(PAGE % "'{\"fest\":\"nonsense\",\"season\":5}'" + "console.log(JSON.stringify([S.pick, S.month]))"), [{}, None])
        wet = node("const W = require('./page/weather'); const n = [0, 7].map((m) => { W.month = m; const k = {}; for (let i = 0; i < 2000; i++) { const w = W.at(1.8e12 + i * 108e5); k[w.kind] = (k[w.kind] || 0) + 1 } return k }); console.log(JSON.stringify(n))")
        self.assertTrue(wet[0].get("snow", 0) > 100 and not wet[1].get("snow") and wet[1]["rain"] > 200, wet)

    def test_she_knows_it_only_looks_so(self):
        c = home_company.Company()
        c.weather = "晴"
        c.dressed("sakura", "", "")
        self.assertIn("只是看上去这样", c.air("tokyo"))
        c.dressed("", "", "christmas")
        self.assertEqual(c.air("tokyo"), "东京这会儿晴。街上挂着圣诞节的装饰。")
        self.assertEqual(c.air("home"), "")


if __name__ == "__main__":
    unittest.main()
