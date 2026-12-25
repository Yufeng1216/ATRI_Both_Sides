"""The expressway of Tokyo (home/page/shuto.js): a second floor one can drive on, up and down again. No window and no network here."""
import json
import shutil
import subprocess
import unittest

from tests.test_home_car import ROOT, WORLD

DRIVE = """
const S = require('./page/shuto');
const start = (q, s, off = 0) => { const p = S.spot(q, s, off); const [x, z] = Walk.flat(o, p.v); const g = Walk.turned(p.v, p.t, true); return { x, y: 64 + p.h, z, yaw: Math.atan2(-g[0], -g[2]), v: 0, steer: 0, tilt: 0 } };
const ride = (c, line, most = 90) => { const p = new Drive.Pilot(line); let hits = 0; let top = 0; for (let t = 0; t < most; t += 1 / 30) { const ctl = p.tick(o, c, {}, 1 / 30); if (!ctl) return { there: ctl === null, hits, top, t }; if (Drive.step(o, c, ctl, 1 / 30).hit > 0.5) hits++; top = Math.max(top, c.y) } return { there: false, hits, top } };
"""


def world(js):
    done = subprocess.run(["node", "-e", WORLD + DRIVE + ";(async () => {" + js + "})()"], cwd=ROOT + "/home", capture_output=True, encoding="utf-8", timeout=90)
    return json.loads(done.stdout or "null"), done.stderr[-1500:]


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class ShutoTest(unittest.TestCase):
    def test_every_ramp_leads_up_or_down_and_it_goes_all_round(self):
        got, err = world("""
            const all = []; for (const r of S.ramps) {
              if (r.kind === 'on') { const c = start(r, 1); all.push([r.name, ride(c, S.cruise({ q: r, s: 1, off: 0 }, 1)), !!S.on(way(c), c.y)]) } else { const c = start(S.loop, S.loop.from[S.loop.at(r.i - 30)], -0.95); all.push([r.name, ride(c, Drive.run(S.way(Drive, way(c), nose(c), r.v[r.foot], false, c.y))), c.y < 64.2]) } }
            out(all)""")
        self.assertTrue(got, err)
        self.assertEqual({name[-2:] for name, *_ in got}, {"入口", "出口"})
        for name, run, right in got:
            self.assertTrue(run["there"] and right and not run["hits"] and run["top"] > 69, (name, run))

    def test_it_is_not_the_railway_and_stands_in_nobodys_way(self):
        got, err = world("""
            let beside = 0; let over = 0; let was = 0; for (let s = 0; s < S.loop.long; s += 1) { const [, off] = M.rail.near(S.spot(S.loop, s).v); if (Math.abs(off) < 5) beside++; if (was * off < 0 && Math.abs(off) < 3) over++; was = off }
            let lifted = 0; let holes = 0; for (const q of S.strips) for (let s = 0; s < q.long; s += 0.7) for (const off of [-1.1, 0, 1.1]) { const p = S.spot(q, s, off); if (S.over(p.v, 64 + p.h) === null) holes++; if (p.h > 2.5 && S.about(p.v).every((n) => n.h > 1) && S.over(p.v, 64) !== null) lifted++ }
            const net = Drive.net(); let posts = 0; for (const [k, i, ...legs] of S.piers) for (const a of legs) { const q = S.strips[k]; const p = S.spot(q, q.from[i], a); if (Math.abs(M.rail.near(p.v)[1]) < 2.4 || Drive.nearest(p.v).d < 2.8) posts++ }
            out({ beside, long: S.loop.long, over, lifted, holes, posts, high: Math.max(...S.loop.h) })""")
        self.assertTrue(got, err)
        self.assertLess(got["beside"], got["long"] * 0.2, "it must not simply follow the railway")
        self.assertEqual([got["over"] % 2, got["lifted"], got["holes"], got["posts"]], [0, 0, 0, 0], got)
        self.assertLess(got["high"], 7.6, "nor stand before the skyline")

    def test_foot_down_against_the_rail_nobody_falls_off_and_nobody_gets_out(self):
        got, err = world("""
            const drops = []; for (const turn of [0.5, -0.5, 1]) { const c = start(S.loop, 120, -0.9); let drop = 0; for (let t = 0; t < 9; t += 1 / 60) { const y = c.y; Drive.step(o, c, { gas: 1, turn }, 1 / 60); drop = Math.max(drop, y - c.y) } drops.push([drop, !!S.on(way(c), c.y)]) }
            guest.enter(); Object.assign(car.at, start(S.loop, 200, -0.9)); guest.inCab = car; const say = guest.offer()[0]; const doing = car.riding(); guest.act(); const still = guest.inCab === car
            const next = { ...car.at, ...start(S.loop, 203, -0.9), v: 20 }; guest.on('car', next, 'a'); out({ drops, say, doing, still, fast: car.at.v, high: car.at.y })""")
        self.assertTrue(got, err)
        for drop, on in got["drops"]:
            self.assertTrue(drop < 0.15 and on, got["drops"])
        self.assertIn("出口", got["say"])
        self.assertIn("首都高", got["doing"])
        self.assertTrue(got["still"] and got["fast"] == 20 and got["high"] > 68, got)

    def test_walls_stand_only_where_houses_are_and_leave_the_view(self):
        got, err = world("""
            const N = require('./page/shuto_walls'); let walls = 0; let grey = 0; const meets = []
            for (const side of [1, -1]) for (let s = 0; s < S.loop.long; s += 0.5) { const r = N.at(s, side); if (!r) continue; walls++; if (r[3].some(([a, b]) => s > a && s < b)) grey++; if (r[3].some(([a, b]) => a < r[2] && b > r[2] + 0.01 || a < r[1] - 0.01)) meets.push(r) }
            out({ share: walls / (S.loop.long * 4), grey: grey / walls, meets })""")
        self.assertTrue(got, err)
        self.assertLess(got["share"], 0.35, "most of the ring stays open")
        self.assertLess(got["grey"], 0.5, "more clear panes than louvres")
        self.assertEqual(got["meets"], [])

    def test_those_who_drive_there_keep_apart_and_pass_you(self):
        got, err = world("""
            global.Shuto = S; global.window = global; global.Traffic = { half: { taxi: 1.29, kei: 1.05, truck: 1.45, post: 1.09, family: 1.19, limo: 1.54 } }; const C = require('./page/shuto_cars'); const list = C.list(); const p = S.spot(S.loop, 100, -0.95); const mine = { v: p.v, t: p.t, h: p.h, speed: 0 }
            let close = 99; let passed = new Set(); let was = list.map((c) => c.s); for (let t = 0; t < 120; t += 1 / 30) { C.move(1e6 + t * 1000, mine); list.forEach((c, i) => { if (was[i] < 98 && c.s > 98 || was[i] < 100 && c.s > 100 && c.s < 110) passed.add(i); was[i] = c.s; for (const d of list) if (d !== c && Math.abs(d.off - c.off) < 1) close = Math.min(close, Math.abs(d.s - c.s) - Traffic.half[c.kind] - Traffic.half[d.kind]) }) }
            out({ close, passed: passed.size, all: list.length })""")
        self.assertTrue(got, err)
        self.assertGreater(got["close"], 0)
        self.assertGreaterEqual(got["passed"], got["all"] - 1, got)


if __name__ == "__main__":
    unittest.main()
