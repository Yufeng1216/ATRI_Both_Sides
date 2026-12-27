"""Your car: driving, driving by itself, and where it is left (home/car.js, home/page/car_drive.js). No window and no network here."""
import json
import os
import shutil
import subprocess
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORLD = """
require('./bake').load('ground.bin'); const Walk = require('./page/walk'); const Planet = require('./page/planet'); const Drive = require('./page/car_drive'); const Doors = require('./page/doors'); const M = require('./page/tokyo_map'); const { Guest } = require('./guest')
const o = Planet.get('tokyo'); const told = []; const view = { tell (k, d) { told.push([k, d]) }, play () {} }; const guest = new Guest(view); const { car } = guest
const way = (c) => Walk.way(o, c.x, c.z); const nose = (c) => Walk.turned(way(c), [-Math.sin(c.yaw), 0, -Math.cos(c.yaw)]); const out = (d) => { process.stdout.write(JSON.stringify(d)); process.exit() }
"""


def world(js):
    done = subprocess.run(["node", "-e", WORLD + ";(async () => {" + js + "})()"], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8", timeout=90)
    return json.loads(done.stdout or "null"), done.stderr[-1500:]


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class CarTest(unittest.TestCase):
    def test_it_stands_by_your_house_and_stays_where_it_is_left(self):
        got, err = world("""
            guest.enter(); const first = { ...car.at }; const far = Walk.apart(o, first, Doors.before('yours', 1.7)); const p = Drive.beside(o, car.at, 1, 1.15, 0); const blocked = !Walk.free(o, car.at.x, car.at.z)
            guest.put(o, p.x, p.z); const say = guest.offer()[0]; guest.act(); const inside = guest.inCab === car; const s = Drive.beside(o, car.at, 0, 0, 2); guest.on('car', { ...car.at, x: s.x, z: s.z, v: 3, steer: 0, tilt: 0 }, 'a'); const rolls = guest.offer()[0]
            guest.on('car', { ...car.at, x: s.x + 60 }, 'a'); guest.on('car', { x: 'here' }, 'a'); const kept = Walk.apart(o, car.at, s) < 0.01
            guest.on('car', { ...car.at, v: 0 }, 'a'); guest.act(); const beside = Walk.apart(o, guest.pos, car.at); const free = Walk.free(o, guest.pos.x, guest.pos.z)
            guest.on('car', { ...car.at, v: 2 }, 'b'); guest.leave(); guest.enter(); out({ far, blocked, say, inside, rolls, kept, beside, free, same: Walk.apart(o, car.at, s) < 0.01, moved: Walk.apart(o, first, car.at) })""")
        self.assertTrue(got, err)
        self.assertLess(got["far"], 6)
        self.assertTrue(got["blocked"] and got["inside"] and got["kept"] and got["free"] and got["same"], got)
        self.assertIn("上车", got["say"])
        self.assertEqual(got["rolls"], "", "nobody gets out while it rolls")
        self.assertLess(got["beside"], 2.4)
        self.assertGreater(got["moved"], 1.5)

    def test_atri_really_gets_in_rides_along_and_gets_out(self):
        got, err = world("""
            const { Body } = require('./body'); const body = new Body(0, view, { run () {} }); body.bot = { entity: { position: { y: 64, distanceTo: () => 0 } }, inventory: { slots: [] }, setQuickBarSlot () {}, blockAt: () => null, lookAt () {}, heldItem: null }
            guest.enter(); body.car = car; body.driven = () => guest.inCab === car; body.master = () => guest.pos; const near = Drive.beside(o, car.at, -1, 4, 5); body._set(near.x, near.z, 0); setInterval(() => body._tell(), 50); const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
            const p = Drive.beside(o, car.at, 1, 1.15, 0); guest.put(o, p.x, p.z); guest.inCab = car; const first = Walk.apart(o, body.at.pos, car.at); const trip = body.do('car'); let secs = 0; while (!body.inCar && secs < 45) { await sleep(100); secs += 0.1 }
            const inside = body.inCar; await sleep(150); const pose = told.filter((t) => t[0] === 'her').pop()[1].pose; for (let i = 0; i < 20; i++) { const s = Drive.beside(o, car.at, 0, 0, 0.25); car.heard({ ...car.at, x: s.x, z: s.z, v: 3, steer: 0, tilt: 0 }, 'a', true); await sleep(60) }
            const along = Walk.apart(o, body.at.pos, car.hers()); const away = Walk.apart(o, car.at, near)
            const other = body.do('getout'); await sleep(500); const rolls = body.inCar; car.at.v = 0; const out1 = await other; const free = Walk.free(o, body.at.pos.x, body.at.pos.z); const still = await body.do('getout'); const old = await trip
            const again = body.do('follow'); secs = 0; while (!body.inCar && secs < 25) { await sleep(100); secs += 0.1 } const back = body.inCar; guest.act(); const end = await again
            out({ first, inside, pose, along, away, rolls, out1, free, still, old, back, end, after: body.inCar })""")
        self.assertTrue(got, err)
        self.assertTrue(got["inside"] and got["free"] and got["back"], got)
        self.assertIn("car", got["pose"])
        self.assertLess(got["along"], 0.1, "she goes where the car goes")
        self.assertGreater(got["away"], 3)
        self.assertTrue(got["rolls"], "nobody gets out while it rolls")
        self.assertEqual((got["out1"]["ok"], got["still"]["ok"], got["old"]), (True, False, {"stopped": True}))
        self.assertIn("兜了风", got["end"]["text"])
        self.assertFalse(got["after"])

    def test_it_finds_its_own_way_through_the_whole_city_and_touches_nothing(self):
        got, err = world("""
            const c = { ...car.start() }; const bad = []; let all = 0
            for (let i = 0; i < 12; i++) {
                const to = M.way((i * 5 + 3) % 12, i * 7 % 9 - 4, i * 3 % 9 - 4); const line = Drive.run(Drive.way(way(c), nose(c), to)); let p = new Drive.Pilot(line); let ctl = {}; let hits = 0; let s = 0
                for (; s < 160 && ctl; s += 1 / 33) { ctl = p.tick(o, c, {}, 1 / 33); if (ctl && Drive.step(o, c, ctl, 1 / 33).hit > 0.3) hits++ }
                const end = line[line.length - 1].v; const v = way(c); if (ctl !== null || hits || Math.hypot(...end.map((q, j) => q - v[j])) * 61 > 1.5) bad.push([i, ctl, hits, s | 0]); all += line.length / 2
            } out({ bad, all })""")
        self.assertTrue(got, err)
        self.assertEqual(got["bad"], [])
        self.assertGreater(got["all"], 1200)

    def test_it_stops_at_walls_and_waits_for_people_and_trains(self):
        got, err = world("""
            const c = { ...car.start() }; let hit = 0; for (let s = 0; s < 9; s += 1 / 33) hit = Math.max(hit, Drive.step(o, c, { gas: 1, turn: 0 }, 1 / 33).hit); const open = Drive.stuck(o, way(c), nose(c), c.y) === 0
            const d = { ...car.at }; const line = Drive.run(Drive.way(way(d), nose(d), M.way(0, 0, 0))); const ahead = line[14].v; let least = 99
            const run = (world, secs) => { const q = { ...car.at }; const p = new Drive.Pilot(line); for (let s = 0; s < secs; s += 1 / 33) { const a = p.tick(o, q, world, 1 / 33); if (!a) break; Drive.step(o, q, a, 1 / 33); const v = way(q); least = Math.min(least, Math.hypot(...ahead.map((x, j) => x - v[j])) * 61) } return { v: q.v, says: p.says, i: p.i } }
            const people = run({ people: [ahead], stays: true }, 14); const near = least; least = 99; const round = run({ people: [ahead] }, 20); const passed = least; const gate = run({ gates: [{ v: line[20].v, shut: true }] }, 14); const saves = Drive.saves(o, { ...car.at, v: 5 }, [way(Drive.beside(o, car.at, 0, 0, 2.6))])
            out({ hit, open, people, near, round, passed, gate, saves })""")
        self.assertTrue(got, err)
        self.assertGreater(got["hit"], 2)
        self.assertTrue(got["open"] and got["saves"], got)
        self.assertLess(abs(got["people"]["v"]), 0.2)
        self.assertGreater(got["near"], 1.7, "nobody is touched")
        self.assertIn("有人", got["people"]["says"])
        self.assertGreater(got["round"]["i"], 14, "somebody who stays there is driven round")
        self.assertGreater(got["passed"], 0.95, "and not touched")
        self.assertIn("电车", got["gate"]["says"])

    def test_it_drives_itself_as_softly_as_an_old_hand(self):
        got, err = world("""
            const dt = 1 / 33; const start = { ...car.start() }; const line = Drive.run(Drive.way(way(start), nose(start), M.way(3, 0, 0))); const R = o.r + 1
            const ride = (secs, world) => { const c = { ...start }; const p = new Drive.Pilot(line); let v0 = 0; let a0 = 0; let brake = 0; let jerk = 0; let gap = 99; let s = 0
              for (; s < secs; s += dt) { const w = world(s, c, p); const ctl = p.tick(o, c, w, dt); if (!ctl) break; Drive.step(o, c, ctl, dt); if (ctl.pose) { v0 = c.v; continue } const a = (c.v - v0) / dt; brake = Math.max(brake, -a); if (s > 1 && c.v > 0.3) jerk = Math.max(jerk, Math.abs(a - a0) / dt); a0 = a; v0 = c.v; if (w.at) gap = Math.min(gap, Math.hypot(...way(c).map((x, j) => x - w.at[j])) * R) } return { brake, jerk, gap, v: c.v, i: p.i } }
            // somebody ahead who slows down from cruising to standing, and drives on
            let k = 24; let lead = null; const follow = ride(30, (s) => { const speed = s < 6 ? 5 : s < 9 ? Math.max(0, 5 - (s - 6) * 1.7) : s < 14 ? 0 : 4; k = Math.min(line.length - 1, k + speed * dt * 2); const i = Math.floor(k); lead = lead || {}; lead.v = line[i].v; lead.t = line[i].t; return { cars: [lead], at: lead.v } })
            const far = line[60].v; const calm = ride(25, () => ({ people: [far], stays: true, at: far }))
            let spot = null; const sudden = ride(12, (s, c, p) => { if (s > 6 && !spot) spot = line[Math.min(line.length - 1, p.i + 8)].v; return spot ? { people: [spot], stays: true, at: spot } : {} })
            out({ follow, calm, sudden })""")
        self.assertTrue(got, err)
        for name in ("follow", "calm"):
            self.assertLess(got[name]["brake"], 3.2, (name, got))
            self.assertLess(got[name]["jerk"], 12, (name, got))
        self.assertGreater(got["follow"]["gap"], 3.05, "it never touches the one ahead")
        self.assertGreater(got["follow"]["i"], 60)
        self.assertGreater(got["calm"]["gap"], 1.7)
        self.assertLess(got["calm"]["v"], 0.1)
        self.assertGreater(got["sudden"]["gap"], 1.6, "who steps out right before it is not touched")

    def test_it_comes_free_wherever_it_is_caught(self):
        got, err = world("""
            const c = { ...car.start() }; let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647; let caught = 0; const lost = []; let worst = 0; let most = 0
            for (let n = 0; n < 900 && caught < 60; n++) { const w = M.way(n % 12, r() * 16 - 8, r() * 16 - 8); const [x, z] = Walk.flat(o, w); const k = Walk.at(o, w); if (!k || k === 255 || Math.abs(Walk.high(k) - 64) > 0.5) continue
              const q = { x, y: Walk.high(k), z, yaw: r() * 6.28, v: 0, steer: 0, tilt: 0 }; const near = Drive.nearest(w); if (near.d > 3.2 || !Drive.stuck(o, way(q), nose(q), q.y)) continue; caught++
              const t = performance.now(); const f = Drive.freed(o, q); most = Math.max(most, performance.now() - t); if (!f) { lost.push(near.d); continue } worst = Math.max(worst, Walk.apart(o, q, f)); const g = { ...f, v: 0, steer: 0, tilt: 0 }; if (Drive.stuck(o, way(g), nose(g), g.y)) lost.push('stuck') }
            out({ caught, lost, worst, most })""")
        self.assertTrue(got, err)
        self.assertGreater(got["caught"], 40)
        self.assertLess(len(got["lost"]), got["caught"] * 0.06, got)
        self.assertLessEqual(got["worst"], 3.1)
        self.assertLess(got["most"], 120)

    def test_the_whale_under_the_roof_swings_as_the_car_pushes_it(self):
        done = subprocess.run(["node", "-e", """
            const C = require('./page/car_charm'); const run = (secs, a, side) => { for (let s = 0; s < secs; s += 1 / 30) C.swing(1 / 30, a, side) }; const got = {}
            run(6, 3, 0); got.away = C.x; run(12, 0, 0); got.rest = Math.abs(C.x) + Math.abs(C.z); run(6, -3, 0); got.brake = C.x; run(12, 0, 0); run(6, 0, 3); got.left = C.z; run(3, 14, 14); got.most = Math.max(Math.abs(C.x), Math.abs(C.z)); console.log(JSON.stringify(got))"""],
                              cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
        got = json.loads(done.stdout or "null")
        self.assertTrue(got, done.stderr)
        self.assertLess(got["away"], -0.2, "back when the car pulls away")
        self.assertGreater(got["brake"], 0.2)
        self.assertGreater(got["left"], 0.2, "outward, to the right, in a bend to the left")
        self.assertLess(got["rest"], 0.02)
        self.assertLess(got["most"], 1.06)


if __name__ == "__main__":
    unittest.main()
