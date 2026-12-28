"""Home's clockwork and places (home/*.js, home/page/*.js), without a world or a window: trains, lift, wheel and buses go by
the clock, doors shut, everything with a name stands where one can get to it, and the songs can be played."""
import json
import os
import shutil
import subprocess
import sys
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [os.path.join(ROOT, "app"), os.path.join(ROOT, "tests")]

import home_plan  # noqa: E402
from shares import shares  # noqa: E402

START = """
const W = require('./page/walk'); const P = require('./page/planet'); const Sites = require('./page/tokyo_sites'); const T = P.get('tokyo'); const wrong = []
const say = (x) => { process.stdout.write(JSON.stringify(x), () => process.exit(0)) }; const flat = () => { for (const o of P.LIST) W.data[o.key] = new Uint8Array(W.size(o)).fill(W.level(64)) }
const hour = (u) => { let h = 0; while (u.when && h < 24 && !u.when(h)) h += 0.5; return h } // when that can be done
const apart = (v, w) => Math.acos(Math.max(-1, Math.min(1, v[0] * w[0] + v[1] * w[1] + v[2] * w[2]))) * (T.r + 1)
"""


def node(code):
    out = subprocess.run(["node", "-e", START + code], cwd=os.path.join(ROOT, "home"), capture_output=True, encoding="utf-8")
    if out.returncode:
        raise AssertionError(out.stderr[-1500:])
    return json.loads(out.stdout)


def node_shares(code):  # a long list, each share of it in a process of its own: all the answers in one list
    found = []
    for code_, out, err in shares(code, os.path.join(ROOT, "home"), START):
        if code_:
            raise AssertionError(err[-1500:])
        found += json.loads(out)
    return found


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class ClockTest(unittest.TestCase):
    def test_the_trains_stop_everywhere_and_never_jump(self):
        d = node("""
            const R = require('./page/train'); const stops = new Set(); let jump = 0; let close = 99; let off = 0
            for (let t = 0; t < R.ROUND * 1.01; t += 0.25) {
              const a = R.at(t * 1000); const b = R.at(t * 1000 + 250); jump = Math.max(jump, apart(a.v, b.v)); if (a.waits) { stops.add(a.stop); off = Math.max(off, R.left(t * 1000, a.stop)) }
              for (let k = 1; k < R.TRAINS; k++) close = Math.min(close, apart(a.v, R.at(t * 1000, k).v)) }
            const pace = Math.max(...R.STOPS.map((s) => s.way / s.run)); say([stops.size, R.STOPS.length, jump / 0.25 / pace, close / R.STEP, off])""")
        self.assertEqual(d[0], d[1])
        self.assertLess(d[2], 1.6)  # softly off and in, so a little faster in between
        self.assertGreater(d[3], 2)  # cars; one train is two long
        self.assertEqual(d[4], 0)  # it stands there: nothing to wait for

    def test_the_trains_never_meet_the_cat_or_the_whale(self):
        cat, whale = node("""
            const M = require('./page/tokyo_map'); const rail = []; for (let s = 0; s < M.rail.LONG; s += 0.5) rail.push(M.rail.at(s).v); let cat = 99; let whale = 99
            for (let s = 0; s < M.cat.LONG; s += 0.5) { const v = M.cat.at(s).v; for (const r of rail) cat = Math.min(cat, apart(v, r)) }
            const stop = W.way(T, T.stop[0], T.stop[2]); for (const r of rail) whale = Math.min(whale, apart(stop, r)); say([cat, whale])""")
        self.assertGreater(cat, 4)
        self.assertGreater(whale, 4)

    def test_the_lift_goes_up_and_down(self):
        d = node("""
            const L = require('./page/lookout'); let jump = 0; let low = 99; let top = 0; for (let t = 0; t < L.ROUND * 1.1; t += 0.1) { const h = L.at(t * 1000).h; jump = Math.max(jump, Math.abs(h - L.at(t * 1000 + 100).h)); low = Math.min(low, h); top = Math.max(top, h) }
            const open = [true, false].map((up) => { const now = 5000; const w = L.until(now, up); const a = L.at(now + w * 1000 + 50); return a.waits > 0 && a.top === up }); say([low, top, L.HIGH, jump / (0.1 * L.HIGH / L.RIDE), open])""")
        self.assertEqual(d[0], 0)
        self.assertAlmostEqual(d[1], d[2], delta=0.2)
        self.assertLess(d[3], 1.7)
        self.assertEqual(d[4], [True, True])

    def test_one_cannot_fall_off_the_roof(self):
        self.assertEqual(node("""
            const L = require('./page/lookout'); flat(); const from = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]].find(([x, z]) => { const p = W.on(T, L.PLACE, [x, L.HIGH, z]); return !L.shut(W.way(T, p.x, p.z)) }); for (let i = 0; i < 16; i++) { const p = W.on(T, L.PLACE, [from[0], L.HIGH, from[1]], i * 0.4); const me = { x: p.x, y: L.Y, z: p.z, yaw: p.yaw, fall: 0 }
              for (let n = 0; n < 400; n++) W.step(T, me, { forward: 1, sprint: 1, jump: n % 90 === 0 }, 1 / 60); const [x, z] = L.spot(W.way(T, me.x, me.z)); if (me.y < L.Y - 0.01 || Math.abs(x) > L.HALF || Math.abs(z) > L.HALF) wrong.push([i, me.y, x, z]) }
            say(wrong)"""), [])

    def test_the_wheel(self):
        d = node("""
            const R = require('./page/wheel'); let low = 99; let jump = 0; for (let t = 0; t < R.ROUND; t += 0.5) { const k = R.lowest(t * 1000); low = Math.min(low, R.cabin(t * 1000, k)[1] - R.HIGH); const [a, b] = [R.seat(t * 1000, 0, 3).pos, R.seat(t * 1000 + 500, 0, 3).pos]; jump = Math.max(jump, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)) }
            say([low, jump])""")
        self.assertGreater(d[0], 0)  # not into the ground
        self.assertLess(d[1], 0.5)

    def test_one_whale(self):  # who comes second waits; she is let go when it has landed
        d = node("""
            const real = setTimeout; const waits = []; global.setTimeout = (f, ms) => { waits.push(ms); return real(f, 1) }; const { Bus } = require('./bus'); const bus = new Bus({ tell () {} }); let up = 0
            const [a, b] = [P.get('home'), T]; Promise.all([bus.fly(a, b, { her: true }, () => up++), bus.fly(b, a, { you: true }, () => up++)]).then((r) => say([r, up, waits.reduce((x, y) => x + y, 0), bus.busy]))""")
        self.assertEqual(d[:2] + d[3:], [[True, False], 1, False])
        self.assertGreater(d[2], 20000)


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class PlaceTest(unittest.TestCase):
    def test_a_shut_door_is_in_the_way(self):
        d = node("""
            flat(); const D = require('./page/doors'); const out = []; D.set(Object.fromEntries(Object.keys(D.ALL).map((n) => [n, true])))
            for (const [name, a] of Object.entries(D.ALL)) {
              const o = P.get(a.key); const before = Buffer.from(W.data[a.key]).toString('hex'); const m = D.middle(name); const roof = a.y && require('./page/storeys').list.find((h) => Object.values(h.doors || {}).includes(name)); const floor = roof && +Object.keys(roof.doors).find((n) => roof.doors[n] === name)
              const free = () => roof ? roof.free(floor, ...roof.local(m, floor)) : W.free(o, m.x, m.z)
              if (roof && D.near(o, { ...m, y: 64 }, 1)) throw Error('door on the wrong floor')
              const all = [free()]; D.set({ [name]: false }); all.push(free(), D.through(free), free(), D.near(o, m, 1)[1] === name); D.set({ [name]: true }); out.push([...all, before === Buffer.from(W.data[a.key]).toString('hex')]) }
            say(out)""")
        self.assertEqual(d, [[True, False, True, False, True, True]] * 12)  # hers, yours, six front doors, two inner doors and two up in the mansion

    def test_the_homes_of_the_residents(self):  # one walks in from the street, the door knows who lives there, nobody else is sent in
        d = node("""
            require('./bake').load('ground.bin'); const D = require('./page/doors'); D.fresh(); const Homes = require('./homes'); const { route } = require('./route'); const { places } = require('./places'); const out = []; const all = places('tokyo')
            for (const id of Homes.IDS) {
              const h = Homes.of(id); const lift = Homes.lift(id); const y = (p) => W.high(W.at(T, W.way(T, p.x, p.z)))
              const ground = (p, q) => D.through(() => route(T, { ...p, y: y(p) }, q)).at(-1) || p
              const go = (p, q) => {
                if (!lift) return ground(p, q)
                const path = Homes.path(id, p, q); const [x, z] = path.at(-1)
                if (path.some((v) => v.length !== 2 || !v.every(Number.isFinite))) wrong.push('bad way')
                return { x, z, y: lift.y }
              }
              if (!!lift !== ['victoria', 'chiffon', 'eku'].includes(id)) wrong.push(id + ' lift')
              if (lift) {
                const S = require('./page/storeys'); const L = require('./levels')
                if (lift.secs !== S.SECS || L.of({ ...lift.top, y: lift.y }) !== Homes.UP[id][2] || L.hers(Homes.UP[id][2])) wrong.push('storey')
                for (const [a, b] of [[h.step, lift.foot], [lift.foot, h.step]]) if (W.apart(T, ground(a, b), b) > 0.6) wrong.push('lobby')
              }
              const start = lift ? lift.top : h.step
              if (W.apart(T, go(start, h.inside), h.inside) > 0.6) wrong.push(id + ' cannot get in')
              for (const s of h.spots) {
                const e = go(start, s)
                if (!h.holds(e.x, e.z) || W.apart(T, e, s) > (s.from || 1.6)) wrong.push(s.does + ' ' + W.apart(T, e, s).toFixed(2))
                if (W.apart(T, go(e, start), start) > 0.6) wrong.push('stuck at ' + s.does)
              }
              const mine = all.filter((q) => q.home === id); const other = Homes.IDS.find((n) => n !== id); const at = (n, p) => [{ id: n, x: p.x, z: p.z }]
              const door = []
              for (const name of Object.keys(D.ALL).filter((n) => D.ALL[n].home === id)) {
                const m = D.middle(name); const before = D.before(name, 1.3)
                if (Homes.pass(at(other, before))) wrong.push('wrong owner')
                Homes.pass(at(id, before)); if (!D.open[name]) wrong.push('shut ' + name)
                Homes.pass(at(id, m)); if (!D.open[name]) wrong.push('shut on owner')
                Homes.pass([], [m]); if (!D.open[name]) wrong.push('shut on guest')
                Homes.pass(at(id, h.bed)); if (D.open[name]) wrong.push('left open ' + name)
                Homes.pass([]); D.set({ [name]: true }); if (Homes.pass([]) || !D.open[name]) wrong.push('manual door')
                D.set({ [name]: false }); door.push(name)
              }
              out.push([h.holds(h.inside.x, h.inside.z), h.holds(h.step.x, h.step.z), Homes.at(h.bed.x, h.bed.z) === id, h.bed.own, mine.length === h.spots.length, mine.filter((q) => q.bed).length, mine.filter((q) => !q.own).length >= 2, mine.filter((q) => q.own).length >= 4, door]) }
            say([wrong, out])""")
        self.assertEqual(d[0], [])
        self.assertEqual(d[1], [[True, False, True, True, True, 2 if doors == ["chiffon"] else 1, True, True, doors] for doors in
                                [["shibu", "shibu.room"], ["vivi", "vivi.room"], ["victoria"], ["maya"], ["chiffon"]]])

    def test_their_own_words_and_cupboard(self):  # what they say they do finds a motion; what they choose to wear they wear, but not to bed
        d = node("""
            const M = require('./page/motions'); const { names, ACTS } = require('./page/resident_alive'); const C = require('./residents_closet'); const R = require('./residents').Residents.prototype
            for (const n in M.ALSO) if (!ACTS[n]) wrong.push(n); for (const n of names) if (M.find(n, names) .split('|')[0] !== n) wrong.push('itself ' + n)
            const said = ['踮着脚四处张望', '害羞地拉拉衣角', '轻轻点了点头', '吐了吐舌头', '盯着烤箱看'].map((t) => M.find(t, names)); const vivi = { ...require('./residents/vivi.json'), id: 'vivi' }
            const dress = (picked, bed) => { const p = { who: vivi, picked, outfit: '', at: {}, key: 'tokyo' }; R._dress.call({ guest: {}, _here: () => false }, p, { home: true, bed, does: bed ? '睡觉' : '烤面包' }, true); return p.outfit }
            say([wrong, said, M.find('在空中转三圈蹲下种花', names, { 47: '蹲下种花' }), C.shown(vivi).length > 3, dress({ id: 'knit', at: Date.now() }), dress({ id: 'knit', at: Date.now() }, true) !== 'knit', dress({ id: 'gone', at: Date.now() }) !== 'gone'])""")
        self.assertEqual(d[0], [])
        self.assertEqual(d[1], ["东张西望", "拉衣角|shy", "点头", "|tongue", ""])
        self.assertEqual(d[2:], ["#47", True, "knit", True, True])

    def test_manner(self):  # sad, tired or before a stranger nobody skips about; the eyes look away as long as people's do; words bring their gestures
        d = node("""
            const M = require('./page/manner'); const { ACTS } = require('./page/resident_alive')
            const share = (now, re) => { const m = {}; let t = 0; let n = 0; let all = 0; while (t < 40000) { t += M.pause(now); const a = M.next(m, t, now, { habits: ['小跳', '转圈', '东张西望'], can: (x) => !!ACTS[x] }); if (a) { all++; if (re.test(a)) n++; t += ACTS[a].secs } } return n / all }
            const away = (phase) => { const g = {}; let n = 0; for (let t = 0; t < 4000; t += 0.1) if (M.eyes(g, t, phase, {})) n++; return n / 40000 }
            for (const k of [...Object.keys(M.FITS), ...Object.keys(M.THEN), ...Object.values(M.THEN).flat(), ...M.SAYS.map((s) => s[1])]) if (!ACTS[k]) wrong.push(k)
            const merry = /小跳|转圈/; const f = {}; let n = 0; while (M.face(f, { glad: 1 }, 0.05)) n++
            say([wrong, [share({ glad: 1 }, merry), share({ sad: 1 }, merry), share({ tired: 0.95 }, merry), share({ shy: 1, near: 1 }, merry)], ['think', 'speak', 'listen'].map(away), M.words('谢谢你！明天见！').map((q) => q.act), M.words('').length, n * 0.05])""")
        self.assertEqual(d[0], [])
        self.assertTrue(all(d[1][0] > 1.8 * x for x in d[1][1:]), d[1])
        for got, least, most in zip(d[2], (0.6, 0.22, 0.08), (0.92, 0.45, 0.28)):
            self.assertTrue(least < got < most, d[2])
        self.assertEqual(d[3:5], [["鞠躬", "挥手"], 0])
        self.assertAlmostEqual(d[5], 0.5, delta=0.11)

    def test_pat_and_hug(self):
        d = node("""
            flat(); const { Touch } = require('./touch'); const told = []; const o = P.get('home'); const [x, z] = o.mid
            const make = (far, pose = '', more = {}) => { const body = { at: { pos: { x, y: 64, z }, yaw: 0, pitch: 0 }, pose, seated: !!pose, ...more }; const guest = { pos: { x: x + far, y: 64, z }, planet: () => o, sit (s) { this.sat = s } }; return new Touch(body, guest, { tell () {} }, (e) => told.push(e)) }
            const near = make(1); const could = [near.can(), make(3).can(), make(1, 'sleep').can(), make(1, '', { riding: true }).can(), make(1, 'sleep').start('hug'), make(1, 'sleep').start('hug', true), make(1, 'sit').start('hug')]
            const did = near.start('hug'); say([could, did, near.guest.sat.pose, near.can(), told.slice(-1), make(1).start('pat', true), told.length])""")
        self.assertEqual(d[0], ["yes", "", "asleep", "", True, False, True])  # sitting or asleep she can be held too
        self.assertEqual(d[1:4], [True, "embrace", ""])
        self.assertEqual(d[4], [{"event": "touch", "kind": "hug", "asleep": False}])
        self.assertEqual(d[6], 3)  # what she does herself is no news to her

    def test_where_only_you_go(self):  # she waits before the door
        d = node("""
            const V = require('./private'); const at = Sites.at('hotel'); const s = require('./seats').SEATS.tokyo.find((q) => q.does.includes('酒店')); const bed = { x: s.at[0], y: s.at[1], z: s.at[2] }; const deep = Sites.SIZE.hotel[2]; const out = { ...W.on(T, at, [0, 0, deep + 3]), y: 64 }; const by = V.beside(bed)
            say([V.inside(bed), V.inside(out), V.inside(by), V.beside(out) === out, W.apart(T, by, { x: T.mid[0] + at[0], z: T.mid[1] + at[1] }) - Math.hypot(...Sites.SIZE.hotel.slice(0, 3))])""")
        self.assertEqual(d[:4], [True, False, False, True])
        self.assertLess(d[4], 2)

    def test_everything_stands_in_its_ward_and_off_the_rails(self):
        self.assertEqual(node("""
            const M = require('./page/tokyo_map'); for (const key in Sites.WARDS) for (const { name, i, p } of Sites.each(key)) {
              const size = Sites.SIZE[name]; if (!size) { wrong.push(name + ' has no size'); continue } const q = Sites.at(name, i, key); const v = W.way(T, T.mid[0] + q[0], T.mid[1] + q[1]); const [x, z] = Sites.local(M.no[key], v)
              if (Math.hypot(x - p[0], z - p[1]) > 0.1) wrong.push(name + ' is elsewhere'); if (Math.abs(M.rail.near(v)[1]) < 1.3 + Math.min(...size.slice(0, 3))) wrong.push(name + ' on the rails of ' + key) }
            say(wrong)"""), [])

    def test_every_use_can_be_walked_to(self):
        self.assertEqual(node_shares("""
            let k = 0; const { USES, near } = require('./uses'); const { route } = require('./route'); require('./bake').load('ground.bin')
            for (const o of P.LIST) for (const u of (USES[o.key] || []).filter((u) => !u.roof && !u.y && k++ % SHARES === SHARE)) { const from = W.open(o, { x: o.spawn[0] + 0.5, z: o.spawn[2] + 0.5 }); const goal = { x: o.mid[0] + u.at[0], z: o.mid[1] + u.at[1] }; const way = route(o, { ...from, y: 64 }, goal); const end = way[way.length - 1] || from
              if (W.apart(o, end, goal) >= u.from) wrong.push(`${o.key} ${u.say} ${u.does} ${W.apart(o, end, goal).toFixed(1)}`); else if (!u.own && !near(o, { ...end, y: W.high(W.at(o, W.way(o, end.x, end.z))) }, hour(u))) wrong.push('near: ' + u.does) }
            const L = require('./page/lookout'); for (const u of USES.tokyo.filter((u) => u.roof && k++ % SHARES === SHARE)) { let best = 99; for (let x = -L.HALF; x < L.HALF; x += 0.1) for (let z = -L.HALF; z < L.HALF; z += 0.1) { const p = W.on(T, L.PLACE, [x, L.HIGH, z]); if (!L.shut(W.way(T, p.x, p.z))) best = Math.min(best, W.apart(T, p, { x: T.mid[0] + u.at[0], z: T.mid[1] + u.at[1] })) } if (best > u.from - 0.3) wrong.push('roof: ' + u.does) }
            say(wrong)"""), [])

    def test_resident_lift_journey(self):
        self.assertEqual(node("""
            const guide = require('./guide_work'); const H = require('./homes'); const S = require('./page/stroll')
            for (const [id, does, top, rise] of [['victoria', '画纸样', 81, 18], ['chiffon', '打发蛋白', 80, 16]]) {
            const h = H.of(id); const lift = H.lift(h.id)
            const work = require('./places').places('tokyo').find((q) => q.home === h.id && q.does.includes(does)).spots[0]
            const street = { ...h.step, y: 64 }
            for (const [from, to, count] of [[street, h.bed, 1], [h.bed, work, 0], [work, street, 1]]) {
              guide.aim({ key: 'tokyo', x: to.x, z: to.z })
              const { out } = guide.way({ ...from, whole: true })
              for (const pace of [1.9, 3.6]) {
                const leg = S.ready({ key: 'tokyo', t0: 0, out: [[from.x, from.z], ...out], pace })
                let last = from; let middle = 0
                for (let ms = 0; ms <= S.long(leg) * 1000 / pace + 50; ms += 50) {
                  const p = S.at(leg, ms)
                  if (Math.abs(p.y - last.y) > 0.4 || W.apart(T, last, p) > 0.21) wrong.push('jump')
                  if (p.y > 65 && p.y < top) {
                    if (W.apart(T, p, lift.foot) > 1.15) wrong.push('outside lift')
                    middle++
                  }
                  last = p
                }
                if (Math.abs(middle * 0.05 - count * lift.secs * (top - 65) / rise) > 0.1) wrong.push('ride time')
                if (W.apart(T, last, to) > (to.seat ? 1.6 : 0.6) || Math.abs(last.y - to.y) > 0.75) wrong.push('arrival')
              }
            } }
            say(wrong)"""), [])

    def test_home_hints_and_names(self):
        self.assertEqual(node("""
            const { Guest } = require('./guest'); const D = require('./page/doors'); const F = require('./page/tokyo_family')
            const g = new Guest({ tell () {} }); flat(); D.fresh(); g._cat = () => false // (the tabby bus may just be stopping there)
            for (const [name, d] of Object.entries(F.DOORS)) {
              g.pos = D.before(name, 0.43)
              if (g.offer()[0] !== 'E  开门') wrong.push(name + ' ' + g.offer()[0])
            }
            for (const s of require('./seats').SEATS.tokyo.filter((s) => s.home && !s.own)) {
              const name = F.ALL[s.home].name
              for (const named of [null, false, true]) {
                g.residents = named === null ? null : { get: (id) => id === s.home && { bond: { named } } }
                g.sit(s)
                if (g.sat.does.includes(name) !== !!named || g.sat.say.includes(name)) wrong.push(s.home)
              }
            }
            say(wrong)"""), [])

    def test_the_storeys_of_the_houses(self):  # out of the lift one gets to every seat and to everything there is to do, and stays up
        d = node("""
            const S = require('./page/storeys'); const { USES } = require('./uses'); const { SEATS } = require('./seats'); const out = []
            require('./page/doors').set({ victoria: true, bay: true, chiffon: true })
            for (const [h, n] of S.list.flatMap((h) => h.HIGH.slice(1).map((_, i) => [h, i + 1]))) {
              const d = h.door(n); const been = new Map([['', { ...d, yaw: 0, fall: 0 }]]); const todo = ['']
              while (todo.length) { const a = been.get(todo.shift()); for (const yaw of [0, 1, 2, 3].map((k) => k * Math.PI / 2)) { const m = { ...a, yaw }; for (let t = 0; t < 2; t++) W.step(T, m, { forward: true, free: true }, 0.034)
                const key = Math.round(m.x / 0.12) + ',' + Math.round(m.z / 0.12); if (Math.hypot(m.x - a.x, m.z - a.z) > 0.08 && !been.has(key)) { been.set(key, m); todo.push(key) } } }
              const all = [...been.values()]; const near = (x, z) => Math.min(...all.map((m) => W.apart(T, m, { x, z }))); let k = 0
              for (const s of SEATS.tokyo) if (s.at[1] > 65.5 && Math.abs(s.at[1] - d.y) < 1.5 && W.apart(T, d, { x: s.at[0], z: s.at[2] }) < 9) { k++; if (near(s.at[0], s.at[2]) > 1.8) wrong.push(s.does) }
              for (const u of USES.tokyo) if (u.y && Math.abs(u.y - d.y) < 0.5 && W.apart(T, d, { x: T.mid[0] + u.at[0], z: T.mid[1] + u.at[1] }) < 12) { k++; if (near(T.mid[0] + u.at[0], T.mid[1] + u.at[1]) >= u.from) wrong.push(u.does) }
              out.push([k, all.length < 9000, Math.max(...all.map((m) => Math.abs(m.y - d.y)))]) }
            say([wrong, out])""")
        self.assertEqual(d[0], [])
        self.assertEqual(d[1][0][0] + d[1][1][0], 23)
        self.assertEqual([q[0] for q in d[1][2:]], [8, 15, 18, 10])
        for _, inside, off in d[1]:
            self.assertTrue(inside)
            self.assertLess(off, 0.4)

    def test_under_the_streets(self):  # down the stairs to everything there is to do, and up again to the door; no hole to fall into
        self.assertEqual(node("""
            require('./bake').load('ground.bin'); const C = require('./page/cellars'); const L = require('./levels'); const { near } = require('./uses'); const { SEATS } = require('./seats')
            const go = (me, to) => { for (let i = 0; i < 400 && W.apart(T, me, to) > 0.2; i++) { me.yaw = W.towards(T, me, to); W.step(T, me, { forward: true }, 1 / 30) } return W.apart(T, me, to) <= 0.2 }
            for (const c of C.list) {
              const d = c.door(); const me = { x: d.x, y: 64, z: d.z, yaw: 0, fall: 0 }; if (!W.free(T, d.x, d.z)) wrong.push(c.key + ': the door is blocked')
              for (const to of [c.stair(-2.4), c.at([0, c.room.long - 0.8])]) if (!go(me, to)) wrong.push(c.key + ': no way down'); if (Math.abs(me.y - 64 - c.floor) > 0.4 || L.of(me) !== c.key) wrong.push(c.key + ': not down at ' + me.y)
              for (const u of c.room.USES) { for (const p of L.way(c.key, me, c.at(u.at))) go(me, p); const n = near(T, me, hour(u)); if (!n || n[1].say !== u.say) wrong.push(u.does) }
              for (const s of SEATS.tokyo.filter((s) => s.at[1] < 63)) { const p = { x: s.at[0], y: s.at[1], z: s.at[2] }; if (L.of(p) === c.key && W.apart(T, L.stand(c.key, p), p) > 1.2) wrong.push(s.does) }
              for (const p of [...L.way(c.key, me, c.at([0, c.room.long - 0.3])), c.stair(-2.4), c.stair(1.2), d]) go(me, p); if (Math.abs(me.y - 64) > 0.1 || L.of(me)) wrong.push(c.key + ': not up again') }
            const bar = C.list.find((c) => c.key === 'bar'); if (L.of(require('./private').beside(bar.at([0, 0])))) wrong.push('she follows into the bar'); say(wrong)"""), [])

    def test_up_the_open_house_in_ginza(self):  # by its stairs to the roof and down again, storey by storey
        got = node("""flat(); const G = require('./page/tokyo_park'); const p = G.at(1, [2.45, -2.1]); const me = { x: p.x, y: p.y, z: p.z, yaw: 0 }
            for (const [n, x, z] of [[1, -2.45, -2.1], [2, -2.45, 2.1], [2, 2.45, 2.1], [3, 2.45, -2.1], [3, -2.45, -2.1], [3, 2.45, -2.1], [2, 2.45, 2.1], [2, -2.45, 2.1], [1, -2.45, -2.1]]) {
              const to = G.at(n, [x, z]); for (let i = 0; i < 400 && W.apart(T, me, to) > 0.15; i++) { me.yaw = W.towards(T, me, to); W.step(T, me, { forward: true }, 1 / 60) }
              for (let i = 0; i < 60; i++) W.step(T, me, {}, 1 / 60); wrong.push([W.apart(T, me, to) < 0.2, Math.abs(me.y - to.y) < 0.2]) }
            const been = []; for (let n = 1; n <= 3; n++) for (let x = -2.6; x <= 2.6; x += 0.2) for (let z = -2.6; z <= 2.6; z += 0.2) been.push(G.at(n, [x, z]))
            say([wrong, G.uses().filter((u) => !been.some((q) => Math.abs(q.y - u.y) < 0.5 && W.apart(T, q, { x: T.mid[0] + u.at[0], z: T.mid[1] + u.at[1] }) < u.from)).map((u) => u.does)])""")
        self.assertEqual(got, [[[True, True]] * 9, []])

    def test_no_board_too_often(self):  # what is dealt to the houses of Tokyo is on three boards at most, then there is none
        self.assertEqual(node("""
            global.window = global; require('./page/tokyo_ads'); const seen = {}; const KINDS = ['tenant', 'shop', 'family', 'estate', 'maison', 'picture']; if (Ads.reset) Ads.reset()
            for (const kind of KINDS) for (let k = 0; k < 9000; k++) { const q = Ads[kind](k); if (!q || (typeof q !== 'string' && !q.t)) continue; const t = typeof q === 'string' ? q : JSON.stringify([q.t, q.sub, q.img, q.rows]); seen[t] = (seen[t] || 0) + 1 }
            say([Object.keys(seen).length > 1000, Object.keys(seen).filter((t) => seen[t] > 3)])"""), [True, []])

    def test_she_knows_places_by_name(self):
        d = node("""
            const { nearby } = require('./nearby'); const G = require('./page/globe'); const L = require('./page/lookout'); for (const o of P.LIST) for (const m of G.MARKS[o.key]) { const [x, z] = W.flat(o, G.spot(o, m)); if (!nearby({ x, y: 64, z }).place.endsWith('旁边')) wrong.push(o.key + ' ' + m[0]) }
            const up = W.on(T, L.PLACE, [0, L.HIGH, 0]); say([wrong, nearby({ x: up.x, y: L.Y, z: up.z }).place])""")
        self.assertEqual(d[0], [])
        self.assertIn("SHIBUYA SKY", d[1])

    def test_the_hour_you_turned(self):  # the world's own; it goes on from there and comes back; shops go by it
        d = node("""
            const C = require('./world_clock'); const { USES, near } = require('./uses'); const near0 = (a, b) => Math.abs(a - b) < 0.02 || Math.abs(a - b) > 23.98; const out = [near0(C.hour(), C.real())]
            C.set(20); out.push(near0(C.hour(), 20), near0(C.hour(C.real() + 1), 21)); const u = USES.tokyo.find((q) => q.say === '吃碗关东煮'); const p = { x: T.mid[0] + u.at[0], y: 64, z: T.mid[1] + u.at[1] }; out.push(near(T, p)[1].say === u.say)
            C.set(6); out.push(near(T, p)[1].say !== u.say); for (const bad of [null, 'x', NaN]) { C.set(3); C.set(bad); out.push(C.shift === 0) }
            const K = require('./page/tokyo_corners'); for (let h = 0; h < 24; h += 0.25) out.push(!!K.at(h)); say(out)""")
        self.assertTrue(all(d), d)

    def test_weather_and_seasons(self):  # the same for everybody who asks, some of each in a year, snow on Christmas Eve
        d = node("""
            const A = require('./page/weather'); const S = require('./page/season'); const seen = {}; const at = (m, d, h = 12) => new Date(2027, m - 1, d, h)
            for (let t = +at(1, 1); t < +at(12, 31); t += 3 * 36e5) { const w = A.at(t); seen[w.kind] = (seen[w.kind] || 0) + 1; if (JSON.stringify(w) !== JSON.stringify(A.at(t))) wrong.push(t); if (w.kind === 'snow' && [5, 6, 7, 8, 9].includes(new Date(t).getMonth() + 1)) wrong.push('snow in summer'); if (!A.told(w)) wrong.push('no word') }
            say([wrong, Object.keys(seen).sort(), A.at(+at(12, 24, 20)).kind, [[4, 1], [7, 20], [11, 20], [12, 23]].map(([m, k]) => [S.of(at(m, k)), S.lights(at(m, k)), S.feast(at(m, k))])])""")
        self.assertEqual(d, [[], ["clear", "cloud", "rain", "snow"], "snow", [["sakura", False, "sakura"], ["summer", False, "matsuri"], ["autumn", True, "autumn"], ["winter", True, "christmas"]]])

    def test_what_no_map_tells_of(self):  # the hidden corners: there, but on no board, sign or map
        out = node("""
            const N = require('./page/tokyo_nooks'); const fs = require('fs'); const names = [...Object.keys(N.SIZE), 'wintercherry']; const told = []
            for (const f of ['page/globe.js', 'page/globe_art.js', 'page/tokyo_wayfind.js', 'guide.js']) { const s = fs.readFileSync(f, 'utf8'); for (const n of names) if (s.includes(n)) told.push([f, n]) }
            say({ told, all: names.every((n) => Number.isFinite(N.place(Sites, n)[0])), uses: N.uses(Sites, (p, ...at) => at).length })""")
        self.assertEqual(out["told"], [])
        self.assertTrue(out["all"])
        self.assertGreater(out["uses"], 12)

    def test_up_the_red_stair(self):  # from the street to the top and down again, through no rail
        out = node("""
            require('./bake').load('ground.bin'); const S = require('./page/tokyo_stair'); const at = Sites.at('redstair'); const top = S.uses()[0]; const goal = { x: T.mid[0] + top.at[0], z: T.mid[1] + top.at[1] }
            const s = W.on(T, at, [0.75, 0, 3.0]); const me = { x: s.x, y: 64.05, z: s.z, yaw: 0 }; let most = 0; let steep = 0
            const walk = (to, secs) => { for (let i = 0; i < secs * 33; i++) { if (W.apart(T, me, to) < 0.25) break; me.yaw = W.toward(T, me, to); const y = me.y; W.step(T, me, { forward: true, pace: 2 }, 1 / 33); most = Math.max(most, me.y); steep = Math.max(steep, Math.abs(me.y - y)) } return W.apart(T, me, to) }
            const mid = W.on(T, at, [0.75, 0, -1.2]); const up = walk({ x: mid.x, z: mid.z }, 9) + walk(goal, 4); const high = me.y; const side = { ...me, yaw: 0 }
            for (let i = 0; i < 99; i++) { side.yaw = W.toward(T, side, W.on(T, at, [4, 0, -1.7])); W.step(T, side, { forward: true, pace: 3 }, 1 / 33) } const kept = W.apart(T, side, goal)
            const down = walk({ x: mid.x, z: mid.z }, 4) + walk({ x: s.x, z: s.z }, 9); say({ up, high, kept, down, end: me.y, steep })""")
        self.assertLess(out["up"], 0.6, out)
        self.assertGreater(out["high"], 66.6, out)
        self.assertLess(out["kept"], 1.6, "nobody falls off the side")
        self.assertLess(out["down"], 0.6, out)
        self.assertLess(out["end"], 64.3, out)

    def test_the_paving_is_light_for_the_graphics_card(self):
        # With all streets written into the shader Windows took minutes over it, and Edge ended the card's process: a black window
        d = node("""
            global.window = {}; global.Planet = P; global.Sites = Sites; global.TokyoMap = require('./page/tokyo_map'); global.Town = require('./page/town'); require('./page/tokyo_ground')
            const G = window.TokyoGround; const { data, long, rows } = G.sheet(); const roads = TokyoMap.WARDS.map((w, i) => data[(7 * long + i) * 4 + 3] - data[(6 * long + i) * 4 + 3])
            say([G.LAND.length, /const \\w+ \\w+\\[/.test(G.LAND), data.length === long * rows * 4, data.some(Number.isNaN), long <= 4096, Math.min(...roads) > 2])""")
        self.assertLess(d[0], 12000)
        self.assertEqual(d[1:], [False, True, False, True, True])

    def test_her_outings_have_a_name(self):
        d = node("const O = require('./outings'); say([Object.keys(O.DO), O.WHERE])")
        self.assertLessEqual(set(d[0]), set(home_plan.WHAT))
        self.assertEqual(set(d[0]), set(d[1]))

    maxDiff = None

    def test_the_people_of_tokyo(self):  # each is drawn, and is there once
        d = node("""
            const fs = require('fs'); global.window = {}; global.THREE = { Vector3: class {}, Matrix4: class {} }; require('./page/tokyo_people'); const WHO = window.Folk.WHO
            const placed = Object.values(Sites.WARDS).flatMap((w) => (w.people || []).flatMap(([who]) => who)); const at = (file, from, to) => { const s = fs.readFileSync('page/' + file, 'utf8'); const i = s.indexOf(from); return s.slice(i, s.indexOf(to, i)) }
            const more = [at('train.js', 'const RIDERS', ']]]'), at('tokyo_livehouse.js', 'Folk.riders(', ']]')].flatMap((s) => [...s.matchAll(/'(\\w+)'/g)].map((m) => m[1])).concat(Sites.PICNIC.flat().map((q) => q[0]), Object.values(Sites.STAFF).map((q) => q[0])); const all = [...placed, ...more]
            say({ unknown: all.filter((k) => !WHO[k]), twice: all.filter((k, i) => all.indexOf(k) !== i), nowhere: Object.keys(WHO).filter((k) => !all.includes(k)), undrawn: Object.keys(WHO).filter((k) => !fs.existsSync(`page/folk/${k}.webp`)) })""")
        self.assertEqual(d, {"unknown": [], "twice": [], "nowhere": [], "undrawn": []})


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class SongTest(unittest.TestCase):
    def test_every_song_is_whole(self):
        d = node("""
            const S = require('./page/songs'); const I = require('./page/instruments'); const leads = {}
            for (const [key, s] of Object.entries(S.all)) { const long = s.chords.length * s.beats; s.tune.forEach((v, i) => { if (Math.abs(v.long - long) > 1e-6) wrong.push(`${key}: verse ${i} is ${v.long} beats, not ${long}`) })
              for (const who of [s.lead[0], s.lead[2] || s.lead[0], ...s.back.map((b) => b[0])]) if (!I[who]) wrong.push(`${key}: no ${who}`); (leads[key.split('.')[0]] ||= []).push(s.lead[0]) }
            for (const o of P.LIST) for (let h = 0; h < 24; h++) if (!S.at(o.key, h)) wrong.push(o.key + ' is silent at ' + h); say([wrong, leads])""")
        self.assertEqual(d[0], [])
        who = [set(v) for v in d[1].values()]
        self.assertEqual(sum(map(len, who)), len(set().union(*who)))  # no two planets sing with the same voice

    def test_every_song_can_be_played(self):  # into a context that only checks what it is told
        self.assertEqual(node("""
            global.window = global; global.Songs = require('./page/songs'); global.Instruments = require('./page/instruments'); const Music = require('./page/music'); let key = ''; const bad = new Set(); const good = (n) => typeof n === 'number' && isFinite(n) && n >= 0
            const param = () => ({ set value (v) { if (!isFinite(v)) bad.add(key + ' value') }, setValueAtTime (v, t) { if (!isFinite(v) || !good(t)) bad.add(key + ' set') }, linearRampToValueAtTime (v, t) { if (!isFinite(v) || !good(t)) bad.add(key + ' line') }, exponentialRampToValueAtTime (v, t) { if (!(v > 0) || !good(t)) bad.add(key + ' curve') } })
            const thing = () => ({ frequency: param(), gain: param(), Q: param(), detune: param(), playbackRate: param(), connect () {}, disconnect () {}, start (t) { if (!good(t)) bad.add(key + ' start') }, stop (t) { if (!good(t)) bad.add(key + ' stop') } })
            const ctx = { sampleRate: 800, currentTime: 0, createOscillator: thing, createGain: thing, createBiquadFilter: thing, createBufferSource: thing, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) }
            for (key in Songs.all) for (let round = 0; round < 6; round++) Music.draft({ ctx, out: {}, hall: {} }, key, 1e4, round); say([...bad])"""), [])


if __name__ == "__main__":
    unittest.main()
