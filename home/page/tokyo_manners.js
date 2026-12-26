// Good manners in Tokyo's streets, so that nobody walks into a car and no car drives into anybody. Whoever wants to cross waits at the
// kerb until every lane stays free for as long as they need, for the cars that go round by the clock (tokyo_traffic.js) and for yours
// (car.js); the cars stop for whoever stands in their lane, for your car and for one another, and make up for it later.
/* global CarHorn, Traffic, TokyoMap, Crowd */
'use strict'
const Manners = (() => {
  const M = { mine: () => null, folk: () => [] } // mine: your car { v, t, long, wide, speed }; folk: the ways of all who walk about on their own
  const { min, max, abs, hypot, sqrt, random, floor } = Math; const R = () => TokyoMap.R + 1
  const STEP = 0.4; const MANY = 30; const WIDE = 0.98; const smooth = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x) }; const mod = (x, m) => (x % m + m) % m
  const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * R()
  let own = null; let asked = -9; const yours = () => { const t = performance.now(); if (t - asked > 4) { asked = t; own = M.mine() } return own } // once a frame, not once for everybody
  let cars = []; let ways = []; let turn = 0; let last = 0

  // ----- who crosses which lane, and where -----
  // every way gets lanes: [{ a, b: from and to where along it, on: the round, s0, s1: which piece of that }]
  M.lanes = function * (list, routes) {
    const cell = (v) => v.map((q) => floor(q * R() / 2)); const bin = new Map()
    routes.forEach((r) => r.loop.points.forEach((p, i) => { const k = cell(p).join(); if (!bin.has(k)) bin.set(k, []); bin.get(k).push([p, r, r.loop.far[i]]) })); yield
    for (const [n, w] of list.entries()) {
      if (n % 40 === 39) yield
      w.lanes = []; const each = w.len / (w.run.length - 1); const open = new Map()
      w.run.forEach(({ v }, i) => {
        const c = cell(v); const seen = new Map(); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const [p, r, s] of bin.get([c[0] + x, c[1] + y, c[2] + z].join()) || []) if (far(p, v) < WIDE) { if (!seen.has(r)) seen.set(r, []); seen.get(r).push(s) }
        for (const [r, all] of seen) for (const s of all) { // the same round may pass twice, there and back
          const list = open.get(r) || []; open.set(r, list); const { LONG } = r.loop; let q = list.find((q) => abs(mod(s - q.mid + LONG / 2, LONG) - LONG / 2) < 3.2); if (!q) { q = { a: i * each, b: i * each, on: r, mid: s, lo: 0, hi: 0 }; list.push(q); w.lanes.push(q) }
          const d = mod(s - q.mid + LONG / 2, LONG) - LONG / 2; q.lo = min(q.lo, d); q.hi = max(q.hi, d); q.b = i * each
        }
      })
      w.lanes.sort((a, b) => a.a - b.a); w.kerb = w.lanes.length ? max(0.05, w.lanes[0].a - 0.3) : 0; w.over = w.lanes.reduce((n, q) => max(n, q.b), 0) + 0.2
    }
    return list
  }
  M.start = (list, people) => { cars = list; ways = people; for (const c of cars) c.next = new Float32Array(MANY) }

  // ----- the cars -----
  const ghost = { v: [0, 0, 0], t: [0, 0, 0] }
  const foresee = (c, now) => { ghost.route = c.route; ghost.kind = c.kind; ghost.offset = c.offset; for (let k = 0; k < MANY; k++) c.next[k] = Traffic.locate(ghost, now + k * STEP * 1000).s; c.from = now } // where it will be, by its timetable
  // Before they are placed: whoever has somebody in the way falls behind its timetable
  M.drive = (now) => {
    const dt = min(0.2, max(0, (now - last) / 1000)); last = now; if (!cars.length || !cars[0].next) return
    for (let k = 0; k < 4; k++) foresee(cars[turn++ % cars.length], now); if (!dt) return
    const mine = yours(); const who = M.folk().map((v) => [v, 0.75, 1]); if (mine) for (const k of [-0.75, 0, 0.75]) who.push([mine.v.map((q, i) => q + mine.t[i] * mine.long * k / R()), mine.wide + 0.55, 0])
    for (const w of ways) for (const p of w.on || []) if (p.s > w.kerb && p.s < w.over && p.v) who.push([p.v, 0.95, 1])
    for (const c of cars) {
      let free = 1; let by = 0
      if (c.v[0] || c.v[1]) {
        const { v, t } = c; const r = R(); const own = Traffic.half[c.kind]; const right = [t[1] * v[2] - t[2] * v[1], t[2] * v[0] - t[0] * v[2], t[0] * v[1] - t[1] * v[0]]
        for (const [q, wide, kind] of who) { const x = (q[0] - v[0]) * r; const y = (q[1] - v[1]) * r; const z = (q[2] - v[2]) * r; if (abs(x) > 8 || abs(y) > 8 || abs(z) > 8) continue; const ahead = x * t[0] + y * t[1] + z * t[2]; if (ahead < own * 0.4 || ahead > own + 5.4 || abs(x * right[0] + y * right[1] + z * right[2]) > wide) continue; const f = smooth((ahead - own - 0.85) / 3); if (f < free) { free = f; by = kind + 1 } }
        const { LONG } = c.route.loop; for (const d of cars) if (d !== c && d.route === c.route) { const gap = mod(d.s - c.s, LONG); if (gap < LONG / 2) { const f = smooth((gap - own - Traffic.half[d.kind] - 0.5) / 2.2); if (f < free) { free = f; by = 0 } } }
      }
      if (by && free < 0.12) { c.patience = (c.patience || 0) + dt; if (c.patience > (by === 1 ? 5 : 9)) c.past = now + 5000 } else if (free > 0.5) c.patience = 0 // round it, at last (it fades there)
      if (c.past > now && by) free = 1
      const was = c.pace === undefined ? 1 : c.pace; c.pace = was + max(-dt * 3.4, min(dt * 0.9, free - was)); c.offset -= (1 - c.pace) * dt
    }
  }
  // how much of a car is there beside those it could not wait for
  M.fade = (c) => { let k = 1; if (c.past > last) for (const v of M.folk()) { const d = far(v, c.v); if (d < 4) k = min(k, smooth((d - Traffic.half[c.kind] - 0.3) / 0.6)) } return k }

  // ----- those who cross -----
  // does every lane stay free while somebody walks over it from s on
  function clear (w, s, pace, now) {
    for (const q of w.lanes) {
      if (q.b < s) continue; const t0 = max(0, (q.a - s) / pace - 0.35); const t1 = (q.b - s) / pace + 0.4; const { LONG } = q.on.loop
      for (const c of cars) if (c.route === q.on && c.next && c.from) {
        const l = Traffic.half[c.kind] + 0.3; const past = (now - c.from) / 1000; const a = floor((t0 + past) / STEP); const b = Math.ceil((t1 + past) / STEP); let before = null
        for (let k = max(0, a); k <= min(MANY - 1, b); k++) { const d = mod(c.next[k] - q.mid + LONG / 2, LONG) - LONG / 2; if ((d > q.lo - l && d < q.hi + l) || (before !== null && before < q.lo - l && d > q.hi + l && d - before < 9)) return false; before = d }
        const d = mod(c.s - q.mid + LONG / 2, LONG) - LONG / 2; if (c.pace < 0.9 && d > q.lo - l - 1.5 && d < q.hi + l) return false // it stands there, or is about to go on
      }
    }
    const m = yours(); if (m) { const r = R(); const right = [m.t[1] * m.v[2] - m.t[2] * m.v[1], m.t[2] * m.v[0] - m.t[0] * m.v[2], m.t[0] * m.v[1] - m.t[1] * m.v[0]]; const reach = m.long + 1 + max(0, m.speed) * ((w.over - s) / pace + 0.6); const n = w.run.length - 1
      for (let i = floor(max(0, s) / w.len * n); i <= min(n, w.over / w.len * n); i += 2) { const { v } = w.run[i]; const x = (v[0] - m.v[0]) * r; const y = (v[1] - m.v[1]) * r; const z = (v[2] - m.v[2]) * r; if (abs(x) + abs(y) + abs(z) > 60) continue; const ahead = x * m.t[0] + y * m.t[1] + z * m.t[2]; if (ahead > -m.long - 0.5 && ahead < reach && abs(x * right[0] + y * right[1] + z * right[2]) < m.wide + 0.6) return false } }
    return true
  }
  // a car right before the feet of somebody on the way over
  function blocked (w, s) {
    const n = w.run.length - 1; const r = R(); const own = yours()
    for (const ahead of [0.35, 0.8]) {
      const { v } = w.run[min(n, Math.round((s + ahead) / w.len * n))]
      const in_ = (c, long, wide) => { const x = (v[0] - c.v[0]) * r; const y = (v[1] - c.v[1]) * r; const z = (v[2] - c.v[2]) * r; if (abs(x) > 3 || abs(y) > 3 || abs(z) > 3) return false; const along = x * c.t[0] + y * c.t[1] + z * c.t[2]; return abs(along) < long && x * x + y * y + z * z - along * along < wide * wide }
      if (own && own.speed < 0.5 && in_(own, own.long + 0.25, own.wide + 0.25)) return true; for (const q of w.lanes) for (const c of cars) if (c.route === q.on && c.fade > 0.3 && in_(c, Traffic.half[c.kind] + 0.35, 0.86)) return true
    } return false
  }
  // What goes on around somebody on the pavement (never on the way over: that is timed): they slow down and let you or her by, but do not
  // wait for ever; they hurry in the rain; at night one or the other stops a while for the fireworks. How fast: 0 stands, 1 as ever.
  let about = null; const around = (now) => (about && about.at === now ? about : (about = { at: now, folk: M.folk(), rain: window.Crowd && Crowd.brolly ? Crowd.brolly.value : 0, night: window.Sky ? Sky.night || 0 : 0 })) // once for all of them
  M.minds = (p, dt, air) => {
    const w = p.path; if (!p.v || (w.lanes.length && p.s > w.kerb - 0.6 && p.s < w.over)) return 1
    let d = 9; for (const v of air.folk) if (abs(v[0] - p.v[0]) + abs(v[1] - p.v[1]) + abs(v[2] - p.v[2]) < 6 / R()) d = min(d, far(v, p.v))
    if (d > 3) p.let = 0; else if (d < 2.2 && (p.let || 0) < 2.5) { p.let = (p.let || 0) + dt; return d < 1.2 ? 0 : 0.45 }
    if (air.rain > 0.2) return 1 + 0.3 * min(1, air.rain)
    if (p.gaze > 0) { p.gaze -= dt; return 0 }
    if (air.night > 0.6 && random() < dt / 90) p.gaze = 4 + random() * 5
    return 1
  }
  // One of them, a little later: p { path, pace } gets s: how far, still: standing, seen: 0…1
  M.walk = (p, now) => {
    const w = p.path; if (p.s === undefined) { p.s = 0; p.wait = random() * (w.len / p.pace + 5); p.at = now; p.stood = 0; (w.on = w.on || []).push(p) }
    const dt = min(0.2, max(0, (now - p.at) / 1000)); p.at = now; p.still = false
    if (p.wait > 0) { p.wait -= dt; p.seen = 0; return }
    const minds = M.minds(p, dt, around(now)); if (!minds) { p.still = true; p.seen = smooth(min(p.s + (w.kerb < 0.3 ? 0 : p.stood) * 1.4, w.len - p.s) / 0.85); return }
    const step = p.pace * minds * dt * (p.s > w.kerb ? CarHorn.hurry(p.v, yours()) : 1); const row = w.on.reduce((n, q) => n + (q !== p && q.stood && !(q.wait > 0) && (q.stood > p.stood || (q.stood === p.stood && q.offset < p.offset)) ? 1 : 0), 0); const line = max(0.02, w.kerb - row * 0.46)
    if (p.s <= w.kerb && p.s + step > line && w.lanes.length) {
      if (!p.look || now > p.look) { p.look = now + 180 + random() * 160; p.go = clear(w, p.s, p.pace, now) }
      if (!p.go || now > p.look) { p.s = max(p.s, min(line, p.s + step)); p.still = true; p.stood += dt; if (p.stood > 22) { p.leaving = (p.leaving || 0) + dt; if (p.leaving > 0.6) { p.s = 0; p.wait = 3 + random() * 8; p.stood = p.leaving = 0 } } p.seen = w.kerb < 0.3 ? 0 : smooth(p.stood * 1.6) * (1 - smooth((p.leaving || 0) / 0.6)); return }
    }
    if (p.s > w.kerb && p.s < w.over && blocked(w, p.s)) { p.still = true; const { v } = w.run[min(w.run.length - 1, Math.round(p.s / w.len * (w.run.length - 1)))]; const hit = w.lanes.some((q) => cars.some((c) => c.route === q.on && far(c.v, v) < Traffic.half[c.kind] + 0.9 && (() => { const d = [0, 1, 2].map((i) => (v[i] - c.v[i]) * R()); const z = d[0] * c.t[0] + d[1] * c.t[1] + d[2] * c.t[2]; return abs(z) < Traffic.half[c.kind] + 0.3 && d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - z * z < 0.64 })())); p.seen = max(0, min(1, p.seen + (hit ? -5 : 2) * dt)) || 0.001; return }
    const first = w.kerb < 0.3 ? 0 : p.stood; p.s += step; p.seen = smooth(min(p.s + first * 1.4, w.len - p.s) / 0.85); if (p.s > w.kerb + 0.3) p.over = true
    if (p.s >= w.len) { p.s = 0; p.wait = 0.4 + random() * 5; p.stood = 0; p.look = 0; p.over = false; p.seen = 0 }
  }
  // Is one of the cars at v (looking along t) that many seconds from now; from, to: where the asker is and looks. For whoever drives by itself.
  const then = { v: [0, 0, 0], t: [0, 0, 0] }
  M.meets = (v, t, secs, from, to) => {
    const r = R()
    for (const c of cars) {
      if (!c.next || !c.from || c.fade < 0.3) continue; if (abs(c.v[0] - v[0]) * r > 26 || abs(c.v[1] - v[1]) * r > 26 || abs(c.v[2] - v[2]) * r > 26) continue
      const d = [0, 1, 2].map((i) => (c.v[i] - from[i]) * r); const ahead = d[0] * to[0] + d[1] * to[1] + d[2] * to[2]; const same = c.t[0] * to[0] + c.t[1] * to[1] + c.t[2] * to[2]
      if (ahead < -0.5 || (same > 0.6 && d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - ahead * ahead < 1.2)) continue // behind it, or before it in its own lane
      const k = min(MANY - 1.01, (secs + (last - c.from) / 1000) / STEP); const a = floor(k); const { LONG } = c.route.loop; let s1 = c.next[a + 1]; const s0 = c.next[a]; if (s1 - s0 > LONG / 2) s1 -= LONG; else if (s0 - s1 > LONG / 2) s1 += LONG
      c.route.loop.sample(c.pace < 0.3 ? c.s : s0 + (s1 - s0) * (k - a), then)
      for (const m of [-1.1, 0, 1.1]) { const q = [0, 1, 2].map((i) => (v[i] + t[i] * m / r - then.v[i]) * r); const z = q[0] * then.t[0] + q[1] * then.t[1] + q[2] * then.t[2]; if (abs(z) < Traffic.half[c.kind] + 0.7 && q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - z * z < 1.12) return true }
    }
    return false
  }
  // Those on foot in the street round about, for whoever drives by itself (car.js)
  M.crossing = (v) => { const all = []; for (const w of ways) for (const p of w.on || []) if (p.v && p.s > w.kerb && p.s < w.over && p.seen > 0.3 && far(p.v, v) < 9) all.push(p.v); return all }
  // How much of a passer-by there is beside your car: whoever is run at is not there, as they are not where you walk
  M.beside = (x, y, z) => { const m = yours(); if (!m) return 1; const r = R(); const a = (x - m.v[0]) * r; const b = (y - m.v[1]) * r; const c = (z - m.v[2]) * r; if (abs(a) > 3 || abs(b) > 3 || abs(c) > 3) return 1; const along = a * m.t[0] + b * m.t[1] + c * m.t[2]; const side = sqrt(max(0, a * a + b * b + c * c - along * along)); return smooth(max(abs(along) - m.long, side - m.wide) / 0.45) }
  return M
})()
window.Manners = Manners
