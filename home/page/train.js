// The railway of Tokyo: it winds between the wards right round the planet and stops at every one (its way: tokyo_map.js).
// Four trains of two cars, a quarter of the timetable apart. Like the tabby bus (tabby.js) they are where the
// clock says, so the world (node) and the window agree about them.
/* global Folk, Planet, Shapes, TokyoMap, Walk */
'use strict'
const Train = (() => {
  const { PI } = Math; const H = PI / 2; const pm = [-1, 1]
  const node = typeof module !== 'undefined'; const Map = node ? require('./tokyo_map') : window.TokyoMap; const W = node ? require('./walk') : window.Walk; const o = (node ? require('./planet') : window.Planet).get('tokyo'); const Line = Map.rail
  const STEP = 5.3 // from one car to the next
  const WAIT = 14; const PACE = 4.4; const SLOW = 2.4 // seconds at a station; blocks a second; seconds of getting going, and of stopping
  const FLOOR = 0.72; const SEATS = [[-0.52, 0.6, 0], [0.52, -0.6, PI]] // in the first car: along it, across, turned
  const STOPS = Map.WARDS.map(({ name, sign, kana, key, s, side }) => ({ name, sign, kana, key, s, side })) // side: which one gets off on (1: the right)
  const N = STOPS.length; let ROUND = 0
  STOPS.forEach((s, i) => { s.way = (STOPS[(i + 1) % N].s - s.s + Line.LONG) % Line.LONG; s.run = s.way / PACE + SLOW; s.from = ROUND; ROUND += WAIT + s.run }) // from: when in the round it stops there
  const R = { MID: o.mid, ROUND, WAIT, STEP, STOPS, TRAINS: 4 }
  const gone = (t, { run, way }) => t < SLOW ? PACE * t * t / 2 / SLOW : t > run - SLOW ? way - gone(run - t, { run, way }) : PACE * (t - SLOW / 2) // softly off, softly in
  R.time = (now, train = 0) => (now / 1000 + train * ROUND / R.TRAINS) % ROUND
  // now: milliseconds, train: 0 to 3, car: 0 or 1 → x, z from the planet's middle, how it is turned, the station it stands
  // at or comes to next (stop), for how long it still waits, how long until it stops there, how far its doors are open
  R.at = (now, train = 0, car = 0) => {
    const t = R.time(now, train); let i = N - 1; while (STOPS[i].from > t) i--
    const s = STOPS[i]; const on = t - s.from; const waits = Math.max(0, WAIT - on); const p = Line.at(s.s + (waits ? 0 : gone(on - WAIT, s)) + (0.5 - car) * STEP)
    return { x: p.x, z: p.z, yaw: p.yaw, v: p.v, waits, stop: waits ? i : (i + 1) % N, left: waits ? 0 : WAIT + s.run - on, open: waits ? Math.min(1, Math.max(0, Math.min(on - 0.6, WAIT - 1.4 - on))) : 0, side: s.side }
  }
  const all = (f) => { const list = []; for (let k = 0; k < R.TRAINS; k++) for (let i = 0; i < 2; i++) list.push(f(k, i)); return list }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  R.left = (now, i) => Math.min(...[...Array(R.TRAINS).keys()].map((k) => { const l = (STOPS[i].from - R.time(now, k) + ROUND) % ROUND; return ROUND - l < WAIT ? 0 : l })) // seconds until one stops there
  R.near = (now, x, z) => { const v = W.way(o, o.mid[0] + x, o.mid[1] + z); return all((k, i) => ({ train: k, car: i, ...R.at(now, k, i) })).sort((a, b) => dot(b.v, v) - dot(a.v, v))[0] }
  // where one sits, face to face: n 0 or 1
  R.seat = (now, n, train = 0) => { const [along, across, turned] = SEATS[n]; const p = R.at(now, train); const q = W.on(o, [p.x, p.z, p.yaw], [along, FLOOR + 0.27, across], turned); return { pos: { x: q.x, y: q.y, z: q.z }, yaw: q.yaw } }
  // where the residents sit (../residents.js), car by car: the single seats a step from the inner doors; the benches are the others'
  R.SITS = [[[-2.2, 0.62, 0], [-2.2, -0.62, PI]], [[2.2, 0.62, 0], [2.2, -0.62, PI]]]
  R.sits = (now, train, car, n) => { const [along, across, turned] = R.SITS[car][n]; const p = R.at(now, train, car); const q = W.on(o, [p.x, p.z, p.yaw], [along, FLOOR + 0.27, across], turned); return { pos: { x: q.x, y: q.y, z: q.z }, yaw: q.yaw } }
  const beside = (s, side) => { const p = Line.at(s, side * 1.62); return { x: o.mid[0] + p.x, z: o.mid[1] + p.z } }
  R.platform = (i, along = 0) => beside(STOPS[i].s + along, STOPS[i].side)
  R.rails = (i) => beside(STOPS[i].s, 0) // what one looks at while waiting
  R.door = (now, train = 0) => { const p = R.at(now, train); return beside(Line.near(p.v)[0], p.waits ? p.side : STOPS[p.stop].side) } // where one gets off
  R.soon = (now, v) => all((k, i) => dot(R.at(now, k, i).v, v)).some((c) => c > Math.cos(9 / (o.r + 1))) // is one coming, or just past: the crossings close
  // Whoever is on the rails as it comes steps aside. me: { x, y, z } on the map
  R.aside = (now, me, wide = 1.36) => { // wide: how far from the middle of the rails that is
    if (me.y > 65.5 || me.y < 63.3) return
    const v = W.way(o, me.x, me.z); if (!all((n, i) => R.at(now, n, i)).some((c) => dot(c.v, v) > Math.cos((1.74 + wide) / (o.r + 1)))) return
    const [s, off] = Line.near(v); if (Math.abs(off) > wide - 0.02 || !all((n, i) => R.at(now, n, i)).some((c) => { const d = Math.abs(Line.near(c.v)[0] - s); return Math.min(d, Line.LONG - d) < 2.75 })) return
    const p = Line.at(s, off < 0 ? -wide : wide); const [x, z] = [o.mid[0] + p.x - me.x, o.mid[1] + p.z - me.z]; const k = Math.min(1, 0.45 / Math.hypot(x, z)); me.x += x * k; me.z += z * k // in quick steps
  }

  // ----- in the window -----
  const steel = [0xaab6c4, 0xeef3f7]; const green = 0x8fc93a; const dark = [0x2b2e38, 0x4a4f5e]; const cream = [0xe6e2d6, 0xfffdf4]; const seat = [0x3f8f55, 0x86cf7c]; const bar = [0xb8c2cc, 0xf4f8fb]
  const LONG = 4.94; const WIDE = 0.98; const SILL = 1.62; const HEAD = 2.62; const DOORS = [-1.52, 1.52]
  function car (f, i) {
    f.shade(1.2, 0, 0, 2.4); f.box(4.62, 0.3, 1.7, dark, 0, 0.5, 0); f.box(LONG - 0.06, 0.08, 1.98, [0x8a8f98, 0xb4b9c0], 0, FLOOR - 0.04, 0)
    for (const u of pm) for (const s of pm) f.rod(0.29, 0.29, 1.54, dark, u * 1.54 + s * 0.33, 0.37, 0, H)
    f.soft(LONG + 0.06, 0.3, 2.12, 0.13, [0x8d97a4, 0xd6dde4], 0, 3.16, 0); f.box(LONG - 0.1, 0.05, 1.9, cream, 0, 3.0, 0)
    f.as('glow', () => { for (const s of pm) f.box(4.3, 0.04, 0.16, 0xfffbe6, 0, 2.965, s * 0.36) })
    for (const s of pm) { // its sides: a door, windows over a bench, a door
      f.soft(LONG, 0.36, 0.1, 0.03, steel, 0, 2.81, s * WIDE); f.box(LONG - 0.1, 0.1, 0.03, green, 0, 2.74, s * (WIDE + 0.055))
      for (const [x, w] of [[0, 2.02], [-2.24, 0.42], [2.24, 0.42]]) {
        f.soft(w, SILL - 0.62, 0.1, 0.03, steel, x, (SILL + 0.62) / 2, s * WIDE); f.box(w - 0.03, 0.2, 0.03, green, x, 1.42, s * (WIDE + 0.05)); f.box(w - 0.05, SILL - 0.8, 0.02, cream, x, (SILL + 0.78) / 2, -s * -(WIDE - 0.055))
        f.box(w, 0.05, 0.14, bar, x, SILL, s * WIDE)
      }
      for (const x of [-2.42, -2.05, -0.99, 0, 0.99, 2.05, 2.42]) f.box(0.09, HEAD - SILL + 0.04, 0.1, steel, x, (HEAD + SILL) / 2, s * WIDE)
      f.as('glass', () => { for (const x of [-0.5, 0.5]) f.box(0.9, HEAD - SILL, 0.02, 0xbfe4f2, x, (HEAD + SILL) / 2, s * WIDE) })
      f.soft(1.94, 0.12, 0.44, 0.05, seat, 0, FLOOR + 0.42, s * 0.7); f.soft(1.94, 0.46, 0.1, 0.05, seat, 0, FLOOR + 0.72, s * 0.89); f.box(1.9, 0.36, 0.34, bar, 0, FLOOR + 0.18, s * 0.74)
      for (const x of [-0.98, 0.98]) { f.rod(0.018, 0.018, 2.24, bar, x, FLOOR + 1.12, s * 0.5); f.tube([[x, 1.9, s * 0.5], [x, 1.9, s * 0.9]], 0.018, bar) }
      for (const x of [-2.2, 2.2]) { f.soft(0.4, 0.1, 0.4, 0.04, [0xc65a72, 0xf2a3b2], x, FLOOR + 0.42, s * 0.72); f.soft(0.4, 0.44, 0.09, 0.04, [0xc65a72, 0xf2a3b2], x, FLOOR + 0.7, s * 0.88) } // the seats for those who need them
      f.rod(0.016, 0.016, 2.0, bar, 0, 2.62, s * 0.46, 0, 0, H)
      for (let k = 0; k < 6; k++) { const x = (k - 2.5) * 0.34; f.box(0.022, 0.24, 0.012, 0xf6f1e2, x, 2.5, s * 0.46); f.ring(0.062, 0.013, [0xf2f4f6, 0xffffff], x, 2.33, s * 0.46, 0, H) }
      for (const x of DOORS) { f.box(0.6, 0.13, 0.05, dark, x, 2.72, s * (WIDE - 0.08)); f.as('glow', () => f.box(0.5, 0.06, 0.02, [0x7be07a, 0xffc24a][(i + (x > 0)) % 2], x, 2.72, s * (WIDE - 0.112))) }
      for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.62; f.box(0.54, 0.24, 0.015, 0xffffff, x, 2.8, s * (WIDE - 0.06)); f.box(0.48, 0.09, 0.018, [0xff8f6b, 0x5fbde4, 0xffd35e, 0xb58ae0, 0x7fd0a8, 0xf59ab0][k + (s > 0 ? 3 : 0)], x, 2.84, s * (WIDE - 0.064)); f.box(0.34, 0.03, 0.018, 0x6a6f7a, x, 2.75, s * (WIDE - 0.064)) }
    }
    for (const x of [-0.75, 0.75]) { f.box(0.015, 0.34, 0.5, 0xffffff, x, 2.72, 0); for (const s of pm) { f.box(0.018, 0.2, 0.42, x < 0 ? 0xf7a8c0 : 0x8fd0ec, x + s * 0.003, 2.76, 0); f.box(0.019, 0.04, 0.3, 0x4a4f5e, x + s * 0.004, 2.61, 0) } } // what hangs from the ceiling: 中吊り
    for (const s of pm) f.at(s * (LONG / 2 - 0.03), 0, 0, s * H, () => { // its ends
      f.soft(1.98, SILL - 0.62, 0.1, 0.03, steel, 0, (SILL + 0.62) / 2, 0); f.soft(1.98, 0.36, 0.1, 0.03, steel, 0, 2.81, 0); f.box(1.9, 0.2, 0.03, green, 0, 1.42, 0.05); for (const x of [-0.94, -0.33, 0.33, 0.94]) f.box(0.09, HEAD - SILL + 0.04, 0.1, steel, x, (HEAD + SILL) / 2, 0)
      f.as('glass', () => f.box(1.8, HEAD - SILL, 0.02, 0xbfe4f2, 0, (HEAD + SILL) / 2, 0))
      for (const u of pm) f.rod(0.1, 0.1, 0.06, bar, u * 0.73, 1.1, 0.05, H); f.as('glow', () => { for (const u of pm) f.rod(0.075, 0.075, 0.07, (i ? -s : s) > 0 ? 0xfff4c0 : 0xff5a4a, u * 0.73, 1.1, 0.06, H); f.box(0.62, 0.14, 0.04, 0x8fe07a, 0, 2.82, 0.05) })
      f.box(0.3, 0.14, 0.3, dark, 0, 0.56, 0.12)
    })
    for (const s of pm) for (const u of pm) f.box(0.06, 0.94, 0.06, dark, s * 0.4, 3.78 + u * 0.24, 0, 0, 0, s * u * 1.01) // the pantograph
    f.box(0.2, 0.05, 1.3, dark, 0, 4.24, 0)
  }
  function leaf (f) { // half a door
    f.soft(0.47, SILL - 0.62, 0.05, 0.02, steel, 0, (SILL + 0.62) / 2, 0); f.box(0.46, 0.2, 0.06, green, 0, 1.42, 0); f.box(0.47, 0.06, 0.05, steel, 0, HEAD, 0)
    for (const x of pm) f.box(0.06, HEAD - SILL, 0.05, steel, x * 0.205, (HEAD + SILL) / 2, 0); f.as('glass', () => f.box(0.36, HEAD - SILL, 0.02, 0xbfe4f2, 0, (HEAD + SILL) / 2, 0))
  }
  const made = {}; const form = (key, draw) => { made[key] = made[key] || Shapes.form(draw); return made[key].clone() } // the same few shapes for all of them
  // who rides along, [who, along, across, high]: two at a time on a bench, the others by the doors (tokyo_people.js). The two seats of SEATS stay free.
  const ON = FLOOR + 0.04
  const RIDERS = [[['asleep', 0.5, 0.62, ON], ['cards', -0.5, -0.62, ON], ['commuter', 1.72, 0.2, ON], ['satchel', -1.7, -0.3, ON], ['baseball', -1.55, 0.42, ON]],
    [['reader', -0.5, 0.62, ON], ['briefcase', 0.5, 0.62, ON], ['furoshiki', 0, -0.62, ON], ['laughing', 1.42, -0.3, ON], ['bubbletea', 1.86, 0.36, ON]]]
  R.RIDERS = RIDERS
  R.move = (g, random, no) => { // no: which car of all
    const [train, i] = [no >> 1, no % 2]
    g.userData.walks = true; g.add(form('car' + i, (f) => car(f, i))) // by the clock: nothing of it is part of the ground (bake.js)
    const doors = DOORS.flatMap((x) => pm.flatMap((s) => pm.map((u) => { const m = form('leaf', leaf); g.add(m); m.position.set(x + u * 0.235, 0, s * WIDE); return { m, x: x + u * 0.235, u, s } }))) // only those to the platform open
    const riders = Folk.riders(g, RIDERS[i], train * 3 + i)
    return (t, dt, night) => {
      const now = Date.now(); const p = R.at(now, train, i); g.position.set(p.x, p.waits ? 0 : abs(Math.sin(now / 90)) * 0.012, p.z); g.rotation.y = p.yaw
      for (const d of doors) d.m.position.x = d.x + (d.s === p.side ? d.u * 0.42 * p.open : 0)
      riders(t, dt, night)
    }
  }
  const abs = Math.abs
  return R
})()
if (typeof module !== 'undefined') module.exports = Train; else window.Train = Train
