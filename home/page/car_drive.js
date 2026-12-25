// How your car moves: over the ball like everything here (walk.js), with a body that is stopped by what stands in the way; and how it
// drives by itself: a way through the streets of Tokyo (tokyo_roads.js), on the left, round what is parked there, and it waits for
// trains, for people and for whoever drives ahead. No picture here (car_model.js, car.js); node runs it too (tests).
'use strict'
const Drive = (() => {
  const node = typeof module !== 'undefined'
  const W = node ? require('./walk') : window.Walk; const P = node ? require('./planet') : window.Planet
  const S = node ? require('./shuto') : window.Shuto // the expressway: a second floor over the streets
  const roads = () => (node ? require('./tokyo_roads') : window.Roads)
  const { sin, cos, tan, abs, min, max, hypot, atan2, ceil, floor } = Math
  const run = (g) => { for (;;) { const q = g.next(); if (q.done) return q.value } }
  const SIZE = 1 // how large the car is: the only place that says so (its pattern, car_model.js, is three blocks long)
  const D = { SIZE, LONG: 1.5 * SIZE, WIDE: 0.627 * SIZE, FAST: 26, PULL: 12, STOP: 22, BACK: 5, EASY: 12, CRUISE: 5.6 }
  const AXLE = 2.03; const STEP = 0.45
  const rim = (w, l) => { const p = []; for (let k = -9; k <= 9; k++) p.push([-w, k * l / 9.4], [w, k * l / 9.4]); for (let k = -4; k <= 4; k++) p.push([k * w * 0.23, l], [k * w * 0.23, -l]); return p } // [to the right, ahead], so close that no post slips through
  const SKIN = rim(D.WIDE, D.LONG); const ROOM = rim(D.WIDE + 0.14, D.LONG + 0.4)
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
  const unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
  const clock = () => performance.now(); const wrap = (a) => atan2(sin(a), cos(a))
  const flatten = (t, v) => unit(add(t, v, -dot(t, v)))
  const nose = (yaw) => [-sin(yaw), 0, -cos(yaw)]
  D.wrap = wrap; D.run = run

  // ----- the body on the ground -----
  // how much of its rim is where it cannot be; roomy: with a hand's breadth to spare all round, as a way is chosen
  const deck = (o, v, y) => (o.key === 'tokyo' ? S.over(v, y) : null)
  D.stuck = (o, v, t, y, roomy = false) => {
    const r = cross(t, v); const R = o.r + 1; let n = 0
    for (const [a, b] of roomy ? ROOM : SKIN) { const q = unit(add(add(v, r, a / R), t, b / R)); if (deck(o, q, y) !== null) continue; const k = W.at(o, q); if (k === 255 || k === 0 || abs(W.high(k) - y) > STEP) n++ }
    return n
  }
  const ground = (o, v, y) => { const h = deck(o, v, y); if (h !== null) return h; const k = W.at(o, v); return k === 255 || k === 0 ? y : W.high(k) }

  // One step of c { x, y, z, yaw, v, steer, tilt }; ctl: { gas: -1…1, turn: -1…1 (left is +), hold } ; tells { hit: how hard, scrape, bump: how high a kerb }
  D.step = (o, c, ctl, dt) => {
    const R = o.r + 1; const out = { hit: 0, scrape: 0, bump: 0 }
    if (ctl.pose) { // turning round by itself: along the bits that were thought out
      const q = ctl.pose; const g = W.turned(q.v, q.t, true); const k = 1 - Math.exp(-dt * 12); [c.x, c.z] = W.flat(o, q.v); c.yaw = atan2(-g[0], -g[2]); c.v = ctl.v; c.steer = (c.steer || 0) + (q.steer - (c.steer || 0)) * k; c.y += (ground(o, q.v, c.y) - c.y) * k; c.tilt = (c.tilt || 0) * (1 - k); return out
    }
    let gas = max(-1, min(1, ctl.gas || 0)); if (ctl.hold) gas = 0
    if (!ctl.calm) { // you drive: as far as the pedal goes down, so hard it pulls or brakes, all the way; and so fast it gets in the end
      const roll = 2.2 * dt; const top = D.FAST * gas
      if (ctl.hold) c.v -= min(abs(c.v), D.STOP * dt) * Math.sign(c.v)
      else if (gas > 0) c.v = c.v < 0 ? min(0, c.v + D.STOP * gas * dt) : c.v < top ? min(top, c.v + D.PULL * gas * dt) : max(top, c.v - roll)
      else if (gas < 0) c.v = c.v > 0.05 ? max(0, c.v + D.STOP * gas * dt) : max(D.BACK * gas, c.v + 6 * gas * dt)
      else c.v -= min(abs(c.v), roll) * Math.sign(c.v)
    } else if (gas > 0) c.v += (c.v < 0 ? 13 : 6.4 * max(0, 1 - c.v / (D.EASY * (0.35 + 0.65 * gas)))) * gas * dt; else if (gas < 0) c.v = c.v > 0.05 ? max(0, c.v + 13 * gas * dt) : max(D.BACK * gas, c.v + 4 * gas * dt); else c.v -= min(abs(c.v), (ctl.hold ? 13 : 2.6) * dt) * Math.sign(c.v)
    const most = 0.78 / (1 + abs(c.v) * 0.11); c.steer = (c.steer || 0) + (max(-1, min(1, ctl.turn || 0)) * most - (c.steer || 0)) * (1 - Math.exp(-dt * 7))
    const v = W.way(o, c.x, c.z); let yaw = c.yaw + c.v / AXLE * tan(c.steer) * dt
    if (abs(c.v) > 0.004) {
      const now = D.stuck(o, v, W.turned(v, nose(yaw)), c.y); let went = false
      for (const a of [0, 0.05, -0.05, 0.13, -0.13, 0.24, -0.24]) { // along a wall it scrapes past
        const t0 = W.turned(v, nose(yaw + a)); const s = Math.sign(c.v); const [q, t1] = W.along(v, t0.map((x) => x * s), abs(c.v) * dt / R); const t = t1.map((x) => x * s); const y = ground(o, q, c.y); const is = D.stuck(o, q, t, c.y); if (is && is >= now) continue
        if (abs(y - c.y) > 0.07 && deck(o, q, c.y) === null) out.bump = abs(y - c.y)
        const g = W.turned(q, t, true); yaw = atan2(-g[0], -g[2]); [c.x, c.z] = W.flat(o, q); went = true; if (a) { out.scrape = abs(c.v); c.v *= 1 - min(0.9, abs(a) * 9 * dt) } break
      }
      if (!went) { out.hit = abs(c.v); c.v = abs(c.v) > 1.2 ? -c.v * 0.22 : 0; yaw = c.yaw }
    }
    const w = W.way(o, c.x, c.z); const t = W.turned(w, nose(yaw)); const [f, b] = [1, -1].map((s) => ground(o, unit(add(w, t, s * 1.02 / R)), c.y)); const k = 1 - Math.exp(-dt * 14)
    c.y += ((f + b) / 2 - c.y) * (deck(o, w, c.y) === null ? k : 1); // (up there the road is even: no springs)
    c.tilt = (c.tilt || 0) + (atan2(f - b, AXLE) - (c.tilt || 0)) * k; c.yaw = wrap(yaw); return out
  }

  // ----- the way by the streets -----
  let net = null
  D.net = (graph) => { // once: every edge knows whether the car gets through
    if (net) return net; net = graph || roads().build(); return net
  }
  const R1 = () => P.get('tokyo').r + 1
  const on = (e, k) => unit(add(e.a.v, add(e.b.v, e.a.v, -1), k))
  // the spot of the street nearest to v: { e, k, d }
  D.nearest = (v) => {
    let best = null; for (const e of D.net().edges) { const d = add(e.b.v, e.a.v, -1); const k = max(0, min(1, dot(add(v, e.a.v, -1), d) / dot(d, d))); const q = on(e, k); const far = hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) * R1(); if (!best || far < best.d - 1e-6) best = { e, k, d: far } }
    return best
  }
  // A way from here (heading t) to there: [{ v, t }] every half block, on the left, clear of what stands in the street; null: there is none
  // Made bit by bit (a generator), so that no frame has to wait for it. onward: rather a long way round than turning back.
  D.way = function * (from, t, to, onward = false, facing = null) { // facing: which way it shall look when it gets there
    const o = P.get('tokyo'); const a = D.nearest(from); const b = D.nearest(to); if (!a || !b) return null
    const starts = [[a.e, a.k], [a.e.back, 1 - a.k]]; const ends = [[b.e, b.k], [b.e.back, 1 - b.k]].filter(([e]) => !facing || dot(e.t, facing) > 0); const cost = new Map(); const came = new Map(); const open = []
    let goal = null; let least = Infinity; const done = (c, e, k, first) => { if (c < least) { least = c; goal = { e, k, first } } }
    const push = (e, c, by) => { if (c < (cost.has(e) ? cost.get(e) : Infinity)) { cost.set(e, c); came.set(e, by); open.push([c, e]) } }
    for (const [e, k] of starts) { const turn = dot(e.t, t) < -0.2 ? (onward ? 400 : 40) : 0; for (const [q, m] of ends) if (q === e && m >= k) done(turn + (m - k) * e.length, e, m, k); push(e, turn + (1 - k) * e.length, null) } // cost: to the end of that edge
    while (open.length) {
      let i = 0; for (let j = 1; j < open.length; j++) if (open[j][0] < open[i][0]) i = j; const [c, e] = open.splice(i, 1)[0]; if (c > cost.get(e) || c > least) continue
      for (const n of e.b.out) { if (n === e.back && e.b.out.length > 1) continue; const c1 = c + 1.5 * (1 - dot(e.t, n.t)); for (const [q, m] of ends) if (q === n && c1 + m * n.length < least) { least = c1 + m * n.length; goal = { e: n, k: m, by: e } } push(n, c1 + n.length, e) }
    }
    if (!goal) return null
    const list = [[goal.e, goal.first === undefined ? 0 : goal.first, goal.k]]; for (let e = goal.by; e; e = came.get(e)) list.unshift([e, 0, 1]); if (goal.by) { const s = starts.find(([e]) => e === list[0][0]); if (s) list[0][1] = s[1] }
    // the middle of the street, its corners rounded
    let mid = []; for (const [e, k0, k1] of list) { const n = max(1, ceil((k1 - k0) * e.length / 0.5)); for (let i = mid.length ? 1 : 0; i <= n; i++) mid.push(on(e, k0 + (k1 - k0) * i / n)) }
    if (mid.length < 2) return null; for (let r = 0; r < 24; r++) mid = mid.map((p, i) => (i && i < mid.length - 1 ? unit([0, 1, 2].map((j) => p[j] * 0.4 + (mid[i - 1][j] + mid[i + 1][j]) * 0.3)) : p))
    // how far to the left, everywhere: near the lane, no sudden swerve, never into something
    const OFF = []; for (let k = -1.6; k <= 2.4; k += 0.2) OFF.push(+k.toFixed(1)); const N = mid.length; let sum = OFF.map((k) => abs(k - 1) * 0.5); const back = []
    const tan3 = mid.map((p, i) => flatten(add(mid[min(N - 1, i + 1)], mid[max(0, i - 1)], -1), p)); const pick = (i, k) => unit(add(mid[i], cross(mid[i], tan3[i]), k / R1()))
    for (let i = 0; i < N; i++) {
      if (i % 6 === 5) yield
      const next = []; const row = []; OFF.forEach((k, j) => {
        const p = pick(i, k); const n = W.at(o, p); const bad = n === 255 || n === 0 ? 12 : D.stuck(o, p, tan3[i], W.high(n), true); let best = Infinity; let from = j
        for (let m = max(0, j - 2); m <= min(OFF.length - 1, j + 2); m++) { const c = sum[m] + (m - j) ** 2 * 0.6; if (c < best) { best = c; from = m } }
        next.push(best + (k - 1) ** 2 * 0.12 + bad * 6); row.push(from)
      }); sum = next; back.push(row)
    }
    let j = sum.indexOf(min(...sum)); const ks = new Array(N); for (let i = N - 1; i >= 0; i--) { ks[i] = OFF[j]; j = back[i][j] }
    for (let r = 0; r < 6; r++) for (let i = 1; i < N - 1; i++) ks[i] = (ks[i - 1] + ks[i] * 2 + ks[i + 1]) / 4
    const line = ks.map((k, i) => pick(i, k)); return line.map((p, i) => ({ v: p, t: flatten(add(line[min(N - 1, i + 1)], line[max(0, i - 1)], -1), p) }))
  }

  // The way bent aside round somebody who stays in it: from i on, to the side where there is room; null: there is none
  D.round = (o, line, i, who) => {
    const R = o.r + 1; let at = -1; let near = 1.6; for (let k = i; k < min(line.length - 3, i + 22); k++) { const p = line[k].v; const d = hypot(p[0] - who[0], p[1] - who[1], p[2] - who[2]) * R; if (d < near) { near = d; at = k } } if (at < 0) return null
    const off = (k, w) => { const { v, t } = line[k]; return unit(add(v, cross(v, t), w / R)) }; const s = dot(add(who, line[at].v, -1), cross(line[at].v, line[at].t)) * R // to its left
    let best = null; for (const side of [1, -1]) for (const extra of [1.45, 1.75]) { const w = s + side * extra; const list = line.slice(); let bad = 0; for (let k = max(i, at - 11); k <= min(line.length - 1, at + 11); k++) { const e = w * (0.5 + 0.5 * cos(Math.PI * max(0, abs(k - at) - 3) / 8)); const v = off(k, e); const h = ground(o, v, W.high(W.at(o, line[k].v))); bad += D.stuck(o, v, line[k].t, h) ? 1 : 0; list[k] = { v, t: line[k].t } } if (bad) continue; for (let k = max(i, at - 11); k <= min(line.length - 2, at + 11); k++) list[k] = { v: list[k].v, t: flatten(add(list[k + 1].v, list[max(0, k - 1)].v, -1), list[k].v) }; if (!best || abs(w) < best.w) best = { w: abs(w), list } }
    return best && best.list
  }

  // Out of a tight spot: forward, back, the wheel this way or that, until it stands on the line and looks along it. Every bit of the way, or null.
  const BIT = 0.12
  D.turn = function * (o, c, line, from) {
    const R = o.r + 1; const v0 = W.way(o, c.x, c.z); const t0 = W.turned(v0, nose(c.yaw)); const r0 = cross(t0, v0); const touch = D.stuck(o, v0, t0, c.y); const seen = new Set(); const heap = []; let done = 0
    const far = (q) => { let best = 99; let at = 0; for (let i = from; i < min(line.length, from + 60); i++) { const p = line[i].v; const d = hypot(p[0] - q.v[0], p[1] - q.v[1], p[2] - q.v[2]) * R; if (d < best) { best = d; at = i } } q.near = at; q.gap = best; return best }
    const put = (q) => { const d = far(q); q.rank = q.cost + max(d * 1.1, 1.6 * (1 - dot(line[q.near].t, q.t))); let i = heap.push(q) - 1; while (i) { const j = (i - 1) >> 1; if (heap[j].rank <= q.rank) break; heap[i] = heap[j]; i = j } heap[i] = q }
    const take = () => { const top = heap[0]; const q = heap.pop(); const n = heap.length; if (n) { let i = 0; for (;;) { let j = i * 2 + 1; if (j >= n) break; if (j + 1 < n && heap[j + 1].rank < heap[j].rank) j++; if (heap[j].rank >= q.rank) break; heap[i] = heap[j]; i = j } heap[i] = q } return top }
    put({ v: v0, t: t0, y: c.y, cost: 0, gear: 0, steer: 0, by: null, bits: [] })
    while (heap.length && done < 9000) {
      if (done % 60 === 59) yield
      const q = take(); const d = add(q.v, v0, -1); const key = [dot(d, r0) * R / 0.3, dot(d, t0) * R / 0.3, atan2(dot(q.t, r0), dot(q.t, t0)) / 0.16].map(Math.round).join(); if (seen.has(key)) continue; seen.add(key); done++
      if (q.by && q.gap < 0.45 && dot(line[q.near].t, q.t) > 0.93) { const all = []; for (let e = q; e; e = e.by) all.unshift(...e.bits); return all }
      for (const gear of [1, -1]) for (const steer of [0, 0.6, -0.6]) {
        let [v, t, y] = [q.v, q.t, q.y]; const bits = []
        for (let k = 0; k < 6; k++) { // as far as there is room, be it a hand's breadth
          const a = gear * BIT / AXLE * tan(steer); t = unit(add([t[0] * cos(a), t[1] * cos(a), t[2] * cos(a)], cross(v, t), sin(a))); const [w, u] = W.along(v, [t[0] * gear, t[1] * gear, t[2] * gear], BIT / R); const n = [u[0] * gear, u[1] * gear, u[2] * gear]
          const h = ground(o, w, y); if (D.stuck(o, w, n, h) > touch) break; v = w; t = n; y = h; bits.push({ v, t, gear, steer })
        }
        if (bits.length) put({ v, t, y, bits, gear, steer, by: q, cost: q.cost + bits.length * BIT * (gear < 0 ? 1.35 : 1) + (q.gear && q.gear !== gear ? 1.6 : 0) + abs(steer - q.steer) * 0.25 })
      }
    }
    if (D.debug) D.debug(done, heap.length, touch); return null
  }

  // ----- by itself -----
  // world: { gates: the level crossings, people: [ways], cars: [{ v, t }], now }
  const between = (a, b, R) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * R
  // Cars that will be where it is about to be: world.meets(way, seconds from now) says whether one is there then
  class Pilot {
    constructor (line) { this.line = line; this.i = 0; this.still = 0; this.tries = 0; this.turns = null; this.think = null; this.says = '' }
    get left () { return (this.line.length - 1 - this.i) * 0.5 }
      // what it does with the wheel and the pedal this moment; null when it has arrived, false when it cannot get on
    tick (o, c, world, dt) { const ctl = this._tick(o, c, world, dt); if (ctl) ctl.calm = true; return ctl }
    _tick (o, c, world, dt) {
      const R = o.r + 1; const v = W.way(o, c.x, c.z); const t = W.turned(v, nose(c.yaw)); const r = cross(t, v); const { line } = this; const gap = (p) => hypot(p[0] - v[0], p[1] - v[1], p[2] - v[2]) * R
      let best = Infinity; for (let i = max(0, this.i - 4); i < min(line.length, this.i + 14); i++) { const d = gap(line[i].v); if (d < best) { best = d; this.i = i } }
      if (this.i >= line.length - 2 || (this.i >= line.length - 5 && gap(line[line.length - 1].v) < 0.9)) return abs(c.v) < 0.15 ? null : { gas: 0, turn: 0, hold: true }
      if (this.think) { // a few milliseconds of every frame
        if (abs(c.v) < 0.05) { const end = clock() + 5; do { const q = this.think.next(); if (q.done) { this.think = null; this.turns = q.value; this.n = 0; if (!this.turns || ++this.tries > 9) return false; break } } while (clock() < end) } return { gas: 0, turn: 0, hold: true }
      }
      if (this.turns) { // forward and back, as it was thought out
        const list = this.turns; const q = list[min(list.length - 1, floor(this.n))]; const next = list[min(list.length - 1, floor(this.n) + 4)]; this.says = '掉头'
        for (const p of world.people || []) { const d = add(p, v, -1); const z = dot(d, t) * R * q.gear; if (z > 0 && z < 2.9 && abs(dot(d, r)) * R < 1.3) { this.says = '等人走过去'; return { gas: 0, turn: 0, hold: true, pose: q, v: 0 } } }
        this.n += dt * (next.gear !== q.gear ? 0.7 : 1.7) / BIT; if (this.n >= list.length) { this.turns = null; this.think = null; this.still = 0; return { gas: 0.2, turn: 0 } }
        return { gas: 0, turn: 0, pose: q, v: q.gear * 1.5 }
      }
      { const l = line[min(line.length - 1, this.i + 1)]; if ((this.i < 3 && best > 1.1) || dot(l.t, t) < 0.6 || best > 2.2 || this.stops) { this.stops = false; this.think = D.turn(o, c, line, this.i); return { gas: 0, turn: 0, hold: true } } }
      const reach = (steer) => [0.25, 0.5, 1, 1.6].find((far) => { let [p, u] = [v, t]; for (let k = 0; k < 4; k++) { const a = far / 4 / AXLE * tan(steer); u = unit(add([u[0] * cos(a), u[1] * cos(a), u[2] * cos(a)], cross(p, u), sin(a))); [p, u] = W.along(p, u, far / 4 / R) } return D.stuck(o, p, u, ground(o, p, c.y)) }); let near = reach(c.steer || 0) // it would touch something: slowly, and closer to the line; right before it: stop and think
      if (near < 0.4) { if (abs(c.v) < 0.1) this.stops = true; return { gas: 0, turn: 0, hold: true } }
      const ahead = min(line.length - 1, this.i + Math.round(2 * (near ? 1.1 : 1.5 + abs(c.v) * 0.24))); const g = add(line[ahead].v, v, -1); const [x, z] = [dot(g, r) * R, dot(g, t) * R]; const bend = atan2(-x, z); let turn = max(-1, min(1, atan2(2 * AXLE * sin(bend), hypot(x, z)) / (0.78 / (1 + abs(c.v) * 0.11))))
      if (near) { const most = 0.78 / (1 + abs(c.v) * 0.11); let free = near; for (const d of [0, 0.22, -0.22, 0.45, -0.45, 0.8, -0.8, 1.3, -1.3]) { const k = max(-1, min(1, turn + d)); const n = reach(k * most) || 9; if (n > free) { free = n; turn = k; if (n === 9) break } } if (free === 9 && near >= 1) near = undefined } // a little more this way or that, and it gets by
      const base = line[this.i].pace || D.CRUISE; let want = base; for (let i = this.i; i < min(line.length, this.i + 40); i += 4) if (line[i].pace && line[i].pace < base) want = min(want, line[i].pace + (i - this.i) * 0.3); for (let i = this.i; i < min(line.length, this.i + 12); i += 3) want = min(want, base * max(0.34, (dot(line[i].t, t) - 0.35) / 0.65) + (i - this.i) * 0.06)
      want = min(want, 0.7 + this.left * 0.8); if (near) want = min(want, 1.1); if (abs(bend) > 1.2) want = min(want, 1.6); this.says = ''
      for (const q of world.gates || []) if (q.shut) { const d = add(q.v, v, -1); const z = dot(d, t) * R; if (z > 1.5 && z < 9 && abs(dot(d, r)) * R < 3.4) { want = min(want, max(0, z - 5) * 0.9); this.says = '等电车过去' } }
      const road = this.line; for (const p of world.people || []) { const d = add(p, v, -1); const z = dot(d, t) * R; const width = this.passes > this.i ? 0.95 : 1.15; let by = 9; for (let k = this.i; k < min(road.length, this.i + 16); k++) by = min(by, between(road[k].v, p, R)); if (z > 0 && z < 6.4 && by < width) { want = min(want, max(0, z - 2.7) * 1.1); this.says = '前面有人'; this.who = p } }
      if (this.says === '前面有人' && abs(c.v) < 0.12) { this.waits = (this.waits || 0) + dt; if (this.waits > 2.6 && !world.stays) { this.waits = 0; const way = D.round(o, line, this.i, this.who); if (way) { this.line = way; this.passes = this.i + 26; this.stops = false } } } else if (!this.says) this.waits = 0
      for (const q of world.cars || []) { if (dot(q.t, t) < 0.4) continue; const d = add(q.v, v, -1); const z = dot(d, t) * R; if (z > 1 && z < 7 && abs(dot(d, r)) * R < 0.95) want = min(want, max(0, z - 3.6) * 1.3) }
      if (world.meets) { // whoever comes across, or towards it in its lane: it lets them pass first
        const pace = max(1.6, c.v); let clash = 0; for (let k = 3; k < 15 && !clash; k += 2) { const q = line[min(line.length - 1, this.i + k)]; if (world.meets(q.v, q.t, k * 0.5 / pace, v, t)) clash = k * 0.5 }
        if (clash && !(this.bold > 0)) { want = min(want, max(0, clash - 2.6) * 1.1); this.says = '让车先走'; if (abs(c.v) < 0.15) { this.lets = (this.lets || 0) + dt; if (this.lets > 5) { this.lets = 0; this.bold = 3 } } } else if (!clash) this.lets = 0
        if (this.bold > 0) this.bold -= dt
      }
      const gas = want < 0.12 ? -1 : c.v > want + 0.25 ? -min(1, (c.v - want) * 0.7) : min(1, max(0, (want - c.v) * 0.9 + 0.12))
      if (want > 0.5 && abs(c.v) < 0.2) { this.still += dt; if (this.still > 0.7) { this.still = 0; this.stops = true } } else if (c.v > 1.5) { this.still = 0; if (this.tries && this.i > (this.at || 0) + 4) { this.tries = 0; this.at = this.i } }
      return gas < 0 && c.v < 0.05 ? { gas: 0, turn, hold: true } : { gas, turn }
    }
  }
  D.Pilot = Pilot
  // is there somebody right before it, for whom it stops whoever drives
  D.saves = (o, c, people) => { if (c.v < 0.4) return false; const v = W.way(o, c.x, c.z); const t = W.turned(v, nose(c.yaw)); const r = cross(t, v); const R = o.r + 1; return people.some((p) => { const d = add(p, v, -1); const z = dot(d, t) * R; return z > 0 && z < 2.1 + c.v * c.v / 22 && abs(dot(d, r)) * R < 0.95 }) }
  // how far p is from its side; 0: at it
  D.gap = (o, c, p) => { const v = W.way(o, c.x, c.z); const w = W.way(o, p.x, p.z); if (dot(v, w) < 0.99) return 99; const t = W.turned(v, nose(c.yaw)); const r = cross(t, v); const d = add(w, v, -1); return hypot(max(0, abs(dot(d, r) * (o.r + 1)) - D.WIDE), max(0, abs(dot(d, t) * (o.r + 1)) - D.LONG)) }
  // for walk.js: whether that way leads into it
  D.block = (o, c) => { const v = W.way(o, c.x, c.z); const t = W.turned(v, nose(c.yaw)); const r = cross(t, v); const { y } = c; const R = o.r + 1; return (q, w, h) => { if (q !== o || w[0] * v[0] + w[1] * v[1] + w[2] * v[2] < 0.998 || abs(h - y) > 1.2) return false; const d = add(w, v, -1); return abs(dot(d, r)) * R < D.WIDE + 0.2 && abs(dot(d, t)) * R < D.LONG + 0.2 } }
  // you on foot do not walk into it: put beside it
  D.aside = (o, c, at, wide = 0.3) => { if (abs(at.y - c.y) > 1.2) return false; const v = W.way(o, c.x, c.z); const w = W.way(o, at.x, at.z); if (dot(v, w) < 0.99) return false; const t = W.turned(v, nose(c.yaw)); const r = cross(t, v); const R = o.r + 1; const d = add(w, v, -1); const x = dot(d, r) * R; const z = dot(d, t) * R; const a = D.WIDE + wide - abs(x); const b = D.LONG + wide - abs(z); if (a <= 0 || b <= 0) return false
    const q = a < b ? add(w, r, Math.sign(x || 1) * a / R) : add(w, t, Math.sign(z || 1) * b / R); const [fx, fz] = W.flat(o, unit(q)); if (!W.free(o, fx, fz)) return false; at.x = fx; at.z = fz; return true }
  // a spot beside it: 1 the right side (the driver's), -1 the left
  D.beside = (o, c, side = 1, far = 1.15, ahead = 0.1) => { const v = W.way(o, c.x, c.z); const t = W.turned(v, nose(c.yaw)); const r = cross(t, v); const R = o.r + 1; const [x, z] = W.flat(o, unit(add(add(v, r, side * far / R), t, ahead / R))); return { x, z } }
  // where it stands when Home is opened: in the street by a spot, on the left, along it
  D.parked = (at) => {
    const o = P.get('tokyo'); const s = D.nearest(W.way(o, at.x, at.z)); let best = null
    for (const e of [s.e, s.e.back]) for (let m = 0; m <= e.length; m += 0.4) for (const k of [1.6, 1.4, 1.2, 1, 1.8]) { const p = on(e, m / e.length); const t = flatten(e.t, p); const q = unit(add(p, cross(p, t), k / R1())); const n = W.at(o, q); if (n === 255 || n === 0 || ![0, 0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8, 3.2, 3.6, 4, 4.4].every((s) => { const [w, u] = W.along(q, t, s / R1()); return !D.stuck(o, w, u, ground(o, w, W.high(n)), true) })) continue; const [x, z] = W.flat(o, q); const d = W.apart(o, { x, z }, at); if (d < 2.4) continue; const c = d + abs(k - 1.4); if (!best || c < best.c) { const g = W.turned(q, t, true); best = { c, x, y: W.high(n), z, yaw: atan2(-g[0], -g[2]) } } }
    return best && { x: best.x, y: best.y, z: best.z, yaw: best.yaw, v: 0, steer: 0, tilt: 0 }
  }
  return D
})()
if (typeof module !== 'undefined') module.exports = Drive; else window.Drive = Drive
