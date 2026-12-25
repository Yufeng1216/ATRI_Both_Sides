"""Kyoto and the bullet train (home/bullet_ride.js, home/residents_rail.js): getting there and back on foot and by the clock,
for you, for ATRI and for the residents; what is hidden from the other city; that everybody there can reach what their day has."""
import os
import subprocess
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLOCK = """
const assert = require('assert'); const real = Date.now.bind(Date); const b0 = real(); const FAST = %d; const T0 = new Date(2026, 11, 26, 10, 0, 0).getTime()
const RD = Date; global.Date = class extends RD { constructor (...a) { if (a.length) super(...a); else super(RD.now()) } static now () { return T0 + (real() - b0) * FAST } }
require('./sleep').sleep = (ms) => new Promise((r) => setTimeout(r, ms / FAST)); const wait = (ms) => new Promise((r) => setTimeout(r, ms))
require('./bake').load('ground.bin'); const P = require('./page/planet'); const W = require('./page/walk'); const S = require('./page/shinkansen')
const until = async (f, secs) => { const t = real(); while (!f() && real() - t < secs * 1000) await wait(4); return !!f() }
"""


def node(script, fast=40, secs=60):
    r = subprocess.run(["node", "-e", CLOCK % fast + script], cwd=os.path.join(ROOT, "home"), capture_output=True, text=True, encoding="utf-8", timeout=secs)
    if r.returncode:
        raise AssertionError((r.stdout + r.stderr)[-1500:])
    return r.stdout


class TrainTest(unittest.TestCase):
    def test_two_trains_pass_half_way_and_never_jump(self):
        node("""
        for (const train of [0, 1]) { let last = null; for (let t = 0; t < S.ROUND * 1000; t += 100) { const c = S.car(T0 + t, train, 1); if (last) { const d = Math.hypot(...c.pos.map((q, i) => q - last[i])); assert(d < 25, `jumps ${d} at ${t}`) } last = c.pos } }
        for (let t = 0; t < S.ROUND * 1000; t += 500) { const a = S.at(T0 + t, 0); const b = S.at(T0 + t, 1); if (a.city) assert.notStrictEqual(a.city, b.city) } // one in each city
        """)

    def test_you_get_on_and_off_by_foot(self):
        node("""
        const { Guest } = require('./guest'); const g = new Guest({ tell () {}, play () {} }); let on = 0; g.onBullet = () => on++; g.enter(); const p = S.platform('tokyo', 1); g.put(P.get('tokyo'), p.x, p.z)
        ;(async () => {
          const can = (re) => { const [text, run] = g.offer(); return run && re.test(text) ? run : null }
          assert(await until(() => can(/坐上新干线/), 12), 'no train came'); can(/坐上新干线/)(); assert.strictEqual(g.inCab, S); assert.strictEqual(on, 1)
          assert(await until(() => can(/京都到了/), 12), 'never there'); can(/京都到了/)(); assert.strictEqual(g.inCab, false); assert.strictEqual(g.planet().key, 'kyoto')
          assert(W.free(P.get('kyoto'), g.pos.x, g.pos.z)); assert(W.apart(P.get('kyoto'), g.pos, S.platform('kyoto')) < 1.5); process.exit()
        })().catch((e) => { console.log(e.stack); process.exit(1) })
        """)

    def test_she_walks_in_and_out_of_it(self):
        node("""
        const { Body } = require('./body'); const B = require('./bullet_ride'); const b = Object.create(Body.prototype); const k = P.get('kyoto'); const q = W.open(k, S.platform('kyoto', -9))
        Object.assign(b, { at: { pos: { x: q.x, y: 64, z: q.z, yaw: 0, fall: 0 }, yaw: 0, pitch: 0 }, turn: 1, lifting: null, touched: null, riding: '', view: { tell () {} }, server: { run () {} }, residents: null, master: () => null }); b.emptyHand = async () => {}; b._door = () => {}; b.swing = () => {}
        ;(async () => { assert.strictEqual(await Promise.race([B.travel(b, 1), wait(25000)]), true); assert.strictEqual(b.planet().key, 'tokyo'); assert(W.free(b.planet(), b.at.pos.x, b.at.pos.z)); assert.strictEqual(b.riding, ''); process.exit() })().catch((e) => { console.log(e.stack); process.exit(1) })
        """)

    def test_no_planet_shows_another_but_on_the_way(self):
        node("""
        let d = {}; const things = Object.fromEntries(P.LIST.map(({ key }) => [key, [{ visible: true, userData: {} }, { visible: true, userData: { key } }]])); global.window = global; global.Planet = P; global.Ink = {}; let ready = () => true
        global.Bullet = { above: (key) => d[key] ?? 1e4 }; global.Worlds = { ready: (key) => ready(key), things: () => [] }; global.Sky = { about: (key) => things[key] }; require('./page/apart'); const A = global.Apart; const seen = () => P.LIST.map((o) => o.key).filter((key) => !A.hidden(key)).join()
        for (const { key } of P.LIST) { d = { [key]: 2 }; A.tick(null, key, null, 0.03); assert.strictEqual(seen(), key); assert.strictEqual(Ink.veil, null); for (const o of P.LIST) assert(o.key === key || !things[o.key][1].visible) }
        for (const [from, to, whale] of [['tokyo', 'kyoto', 0], ['home', 'bamboo', 1], ['tokyo', 'prince', 1]]) {
          A.tick(null, from, null, 0.03); const way = { from, to, a: whale }; let last = { [from]: 1, [to]: 0 }; let alone = 0; const N = 700
          for (let i = 0; i <= N; i++) {
            const s = 400 * i / N + 9 * Math.sin(i / 9); d = { [from]: Math.max(0, s), [to]: Math.max(0, 400 - s) }; ready = (key) => key !== to || i > 300; A.tick(way, i < 350 ? from : to, null, 0.05)
            assert(A.share[from] <= last[from] + 1e-9 && A.share[to] >= last[to] - 1e-9, 'it comes and goes'); assert(Math.abs(A.share[from] - last[from]) < 0.05 && Math.abs(A.share[to] - last[to]) < 0.05, 'at one go'); if (!seen()) { alone++; if (whale) assert(A.dark > 0) } ; last = { ...A.share }
          }
          assert(alone > 20, 'both at once'); assert.strictEqual(seen(), to); assert.strictEqual(A.share[to], 1); A.tick(null, to, null, 0.03); assert.strictEqual(seen(), to); assert.strictEqual(A.dark, 0)
        }
        """)


class ResidentsTest(unittest.TestCase):
    def test_everything_in_their_day_and_on_their_visits_can_be_reached(self):
        node("""
        const { places } = require('./places'); const { Residents } = require('./residents'); const R = new Residents({ tell () {} }, { pos: null, planet: () => P.get('tokyo'), inCab: false }, () => {})
        // the way ends at the spot itself, not somewhere before a wall
        const gets = async (key, from, spot) => { const out = await R.ways.find(key, from, spot); if (!out) return false; const [x, z] = out[out.length - 1]; return W.apart(P.get(key), { x, z }, spot) < 1.7 }
        ;(async () => {
          assert.deepStrictEqual(R.all.filter((p) => p.key === 'kyoto').map((p) => p.id).sort(), ['a', 'shino'])
          for (const p of R.all) {
            const away = p.key === 'tokyo' ? 'kyoto' : 'tokyo'
            for (const w of p.who.visit) { const q = places(away).find((q) => q.does.includes(w)); assert(q && !q.home, `${p.id}: ${w}`); assert(await gets(away, W.open(P.get(away), S.platform(away)), q.spots[0]), `${p.id} cannot get to ${w}`) }
            if (p.key === 'kyoto') { assert(p.bed, 'no bed'); for (const b of p.who.day) assert.strictEqual((p.day.find((d) => d.name === b.name).go).length, (b.go || []).length, b.name); for (const q of new Set([...p.day.flatMap((b) => b.go), p.bed])) assert(await gets('kyoto', p.door, q.spots[0]), `${p.id} cannot get to ${q.does}`) }
          }
          process.exit()
        })().catch((e) => { console.log(e.stack); process.exit(1) })
        """, fast=1)

    def test_a_day_out_by_train_and_home_again(self):
        node("""
        require('./world_clock').real = () => 11; const { places } = require('./places'); const { Residents } = require('./residents'); const R = new Residents({ tell () {} }, { pos: null, planet: () => P.get('tokyo'), inCab: false }, () => {}); R.set.think_every_minutes_alone = 1e9
        ;(async () => {
          const p = R.get('maya'); p.asked = Date.now(); p.extra = null; const kinds = []; const beat = setInterval(() => { R.tick(); const d = R.doing(p); if (kinds[kinds.length - 1] !== d) kinds.push(d) }, 12)
          R.go(p, places('tokyo').find((q) => q.travel), 5, false); assert(await until(() => p.key === 'kyoto' && p.state.kind === 'at' && !p.trip && p.place, 25), kinds.join('|'))
          assert(kinds.some((k) => /站台等去京都/.test(k)) && kinds.some((k) => /坐在新干线上，去京都/.test(k)), kinds.join('|')); assert((p.who.visit || []).some((w) => p.place.does.includes(w)))
          p.away.until = 0; p.until = 0; p.place = null; R._next(p); assert(await until(() => p.key === 'tokyo' && p.state.kind !== 'ride', 25), kinds.join('|')); clearInterval(beat); process.exit()
        })().catch((e) => { console.log(e.stack); process.exit(1) })
        """)

    def test_nobody_says_whose_home_it_is(self):
        node("""
        const Spots = require('./page/kyoto_spots'); for (const q of [...Spots.seats(), ...Spots.uses()]) assert(!/紫乃|纱月|Shino|Satsuki/.test(q.say + q.does), q.does)
        const G = require('./page/globe'); assert(!JSON.stringify(G.MARKS.kyoto).match(/紫乃|纱月|老町屋|茶铺/))
        process.exit()
        """.replace("const G = require", "global.Walk = W; const G = require"), fast=1)


if __name__ == "__main__":
    unittest.main()
