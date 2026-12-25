// The expressway as one sees it (shuto.js says where it runs): a slim deck above the roofs with rails one looks through, its piers,
// its ramps down to the streets with a gate for the toll, green boards that say where it goes, lamps, and arrows in the bends.
// Everything is drawn in short pieces, each laid out on the spot below it, and bends with the road.
/* global THREE, Shapes, Shuto, ShutoWalls, TokyoMap, Walk, Planet */
'use strict'
const ShutoArt = (() => {
  const { PI, max, min, abs, hypot, floor, round, sqrt } = Math; const R = TokyoMap.R + 1; const S = Shuto
  const ROAD = 0x565c70; const EDGE = 0xd9d6de; const SIDE = [0xa9a7b4, 0xcfccd6]; const BELOW = 0x9a98a8; const STEEL = 0xc3ccd8; const DARK = 0x3a3f52; const WHITE = 0xf2f1ee; const SUN = 0xffd04a; const GREEN = '#0f7a52'; const MINT = 0x8fffd0; const LAMP = 0xffe2ae
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const A = { JOINT: 9 } // from one gap in the road to the next (car.js: one feels them)

  // where a piece stands: local +x is the way it goes, +z its right side
  const place = ({ v, t }) => { const o = Planet.get('tokyo'); const [x, z] = Walk.flat(o, v); const g = Walk.turned(v, t, true); return [x - o.mid[0], z - o.mid[1], Math.atan2(-g[2], g[0])] }
  const LOW = 1.3; const follow = (h) => { const k = max(0, min(1, (h - 0.3) / (LOW - 0.3))); return 1 - k * k * (3 - 2 * k) } // as Scene.bed does it: what is low sinks with the ball
  // spots of strip q seen from the one the piece stands on: (s, to the right, above the road) → [x, y, z]
  const seen = (q, mid) => { const c = S.spot(q, mid); const r = cross(c.t, c.v); return (s, off, up = 0, high = null) => {
    const p = S.spot(q, s, off); const l = R + (high === null ? p.h + up : high); const x = dot(p.v, c.t) * l; const z = dot(p.v, r) * l; const y = dot(p.v, c.v) * l - R; const drop = R - sqrt(R * R - x * x - z * z); let h = y; for (let k = 0; k < 8 && h < LOW + 0.1; k++) h = y + drop * follow(h); return [x, h, z] } }
  // a band along the road: across are [off, up] from left to right, over (so that its upper side is the outer one)
  function band (f, on, ss, across, color, kind) {
    const at = []; const index = []; const m = across.length; const get = (a, s) => typeof a === 'function' ? a(s) : a
    for (const s of ss) for (const a of across) at.push(...on(s, ...get(a, s)))
    for (let i = 0; i + 1 < ss.length; i++) for (let j = 0; j + 1 < m; j++) { const a = i * m + j; const b = a + m; index.push(a, a + 1, b, a + 1, b + 1, b) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); const e = g.toNonIndexed(); e.computeVertexNormals(); const add = () => f.add(e, color); if (kind) f.as(kind, add); else add()
  }
  const steps = (a, b, d = 1) => { const n = max(1, Math.ceil((b - a) / d - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n) }

  // is there road beyond that edge (side: 1 right, -1 left), so that nothing parts the two
  const beside = (q, s, side) => { for (const e of [0, 0.38]) { const p = S.spot(q, s, side * (q.half + e)); if (S.about(p.v).some((n) => n.q !== q && abs(n.off) <= n.q.half + 0.1 && abs(n.h - p.h) < 0.5)) return true } return false }
  const runs = (q, a, b, side) => { const out = []; let from = null; const ss = steps(a, b, 0.5); ss.forEach((s, i) => { const shut = !beside(q, s, side) && !(q.kind !== 'loop' && S.spot(q, s).h < 0.3); if (shut && from === null) from = s; if (from !== null && (!shut || i === ss.length - 1)) { if ((shut ? s : ss[i - 1]) - from > 0.2) out.push([from, shut ? s : ss[i - 1]]); from = null } }); return out }
  const bend = (s) => { const [a, b] = [S.spot(S.loop, s - 3), S.spot(S.loop, s + 3)]; const c = S.spot(S.loop, s); return dot(b.t, cross(a.t, c.v)) } // the sine of how far it turns to the right within six blocks

  function deck (f, q, a, b) {
    if (q.kind === 'on') while (a < b - 0.3 && S.spot(q, a).h < 0.03) a += 0.2; else if (q.kind === 'off') while (a < b - 0.3 && S.spot(q, b).h < 0.03) b -= 0.2 // where it is the street already
    const on = seen(q, (a + b) / 2); const w = q.half; const ss = steps(a, b); const lies = q.kind === 'loop' ? 0 : -0.012
    band(f, on, ss, [[-w - 0.12, lies], [w + 0.12, lies]], ROAD)
    // its underside: thin at the edges, a flat box below the middle; near the ground it is a wall
    const low = (s) => S.spot(q, s).h
    const parts = []; let from = 0; for (let i = 1; i < ss.length; i++) { const now = low((ss[i] + ss[i - 1]) / 2) < 2.7; const next = i + 1 < ss.length ? low((ss[i] + ss[i + 1]) / 2) < 2.7 : null; if (next !== now) { parts.push([ss.slice(from, i + 1), now]); from = i } }
    for (const [part, solid] of parts) {
      if (solid) for (const k of [1, -1]) { const p = [(s) => [k * (w + 0.12), lies], (s) => [k * (w + 0.12), -min(0.26, low(s) + 0.02)], (s) => [k * (w + 0.06), -low(s) - 0.03]]; band(f, on, part, k > 0 ? p : p.reverse(), SIDE) } else {
        band(f, on, part, [[w + 0.12, lies], [w + 0.12, -0.24], [w - 0.5, -0.32]], SIDE); band(f, on, part, [[-w + 0.5, -0.32], [-w - 0.12, -0.24], [-w - 0.12, lies]], SIDE); band(f, on, part, [[w - 0.5, -0.32], [w - 0.62, -0.52], [-w + 0.62, -0.52], [-w + 0.5, -0.32]], BELOW)
      }
    }
    for (const side of [1, -1]) {
      for (const [c, d] of runs(q, a, b, side)) {
        const part = steps(c, d); const p = [[side * (w + 0.13), -0.02], [side * (w + 0.11), 0.27], [side * (w - 0.01), 0.27], [side * (w - 0.08), 0]]; band(f, on, part, side > 0 ? p.reverse() : p, SIDE)
        f.as('small', () => { f.tube(part.map((s) => on(s, side * (w + 0.05), 0.54)), 0.022, STEEL); if (q.kind === 'loop') ShutoWalls.draw(f, on, band, c, d, side, w); for (let s = Math.ceil(c / 2.4) * 2.4; s < d; s += 2.4) if (q.kind !== 'loop' || !ShutoWalls.at(s, side)) { const [x, y, z] = on(s, side * (w + 0.05), 0.4); f.box(0.035, 0.32, 0.035, STEEL, x, y, z) } })
        f.as('glow', () => { for (let s = Math.ceil(c / 3) * 3; s < d; s += 3) { const [x, y, z] = on(s, side * (w - 0.035), 0.19); f.box(0.09, 0.035, 0.02, side > 0 ? 0xffb35a : 0xfff0d0, x, y, z) } })
        if (d - c > 0.6) band(f, on, part, [[side * (w - 0.2) - 0.03, 0.012], [side * (w - 0.2) + 0.03, 0.012]], WHITE)
      }
      for (let s = Math.ceil(a / 1.2) * 1.2; s < b - 0.1; s += 1.2) if (q.kind === 'loop' && beside(q, s, side)) band(f, on, [s, min(b, s + 0.6)], [[side * (w - 0.1) - 0.05, 0.012], [side * (w - 0.1) + 0.05, 0.012]], WHITE) // broken where one may cross it
    }
    if (q.kind === 'loop') for (let s = Math.ceil(a / 3) * 3; s < b - 0.1; s += 3) band(f, on, steps(s, min(b, s + 1.3), 0.65), [[-0.032, 0.012], [0.032, 0.012]], WHITE)
    for (let s = Math.ceil(a / A.JOINT) * A.JOINT; s < b - 0.1; s += A.JOINT) { band(f, on, [s, s + 0.1], [[-w + 0.06, 0.008], [w - 0.06, 0.008]], DARK); for (const k of [-0.06, 0.12]) band(f, on, [s + k, s + k + 0.03], [[-w + 0.06, 0.01], [w - 0.06, 0.01]], STEEL) }
  }

  // a pier: one leg, or a gate over a street; [strip, where, off, the other leg]
  const legs = ([k, i, a, b]) => { const q = S.strips[k]; const c = S.spot(q, q.from[i]); return { q, i, h: c.h, front: place(c), a, b, c } }
  function pier (f, { q, h, a, b }) {
    const top = h - 0.5; const w = q.half; const leg = (z, r) => { f.shade(0.62, 0, z); f.rod(r, r * 1.12, top - 0.1, [0xa3a0ae, 0xc9c6d0], 0, (top - 0.1) / 2, z); f.rod(r * 1.5, r * 1.62, 0.16, 0x8d8a99, 0, 0.08, z); f.rod(r * 1.13, r * 1.15, 0.34, SUN, 0, 0.62, z); f.as('small', () => { for (const y of [0.53, 0.71]) f.rod(r * 1.15, r * 1.17, 0.07, DARK, 0, y, z) }) }
    if (b === undefined) {
      leg(a, w > 1.5 ? 0.3 : 0.22); const l = w * 0.72; f.turn(0, top - 0.26, 0, 0, 0, 0, () => { f.box(0.62, 0.34, l * 2, [0xb0adba, 0xcfccd6], 0, 0.12, 0); f.box(0.52, 0.34, l * 1.05, [0xa3a0ae, 0xbdbac6], 0, -0.16, a * 0.75) })
    } else { leg(a, 0.2); leg(b, 0.2); f.box(0.5, 0.42, b - a + 0.5, [0xb0adba, 0xcfccd6], 0, top - 0.18, (a + b) / 2) }
  }

  // a lamp on the rail, bending over the road; k: which side
  const lamp = (f, h, w, k) => { f.at(0, h, 0, () => { f.tube([[0, 0.1, k * (w + 0.05)], [0, 1.5, k * (w + 0.09)], [0, 2.08, k * (w - 0.06)], [0, 2.22, k * (w - 0.5)]], 0.03, 0xe2e6ec, 0.022); f.box(0.12, 0.05, 0.46, 0xe2e6ec, 0, 2.24, k * (w - 0.66)); f.as('glow', () => f.box(0.09, 0.03, 0.4, LAMP, 0, 2.205, k * (w - 0.66))) }) }

  // whoever drives sees it: a board across the way
  const board = (f, t, y, z, w, h, more = {}) => { f.box(0.06, h + 0.06, w + 0.06, 0xe9eef0, 0.045, y, z); f.at(0, y, z, -PI / 2, () => f.sign({ t, at: [0, 0, 0.012], w, h, bg: GREEN, fg: '#ffffff', dots: 130, ...more })) }
  function gantry (f, h, w, list) { // [[words, how far to the right]]
    f.at(0, h, 0, () => { for (const k of [1, -1]) f.rod(0.045, 0.06, 2.96, STEEL, 0.1, 1.48, k * (w + 0.05)); for (const y of [2.46, 2.86]) f.rod(0.03, 0.03, 2 * w + 0.1, STEEL, 0.1, y, 0, PI / 2); for (const [t, z, wide, more] of list) { board(f, t, 2.64, z, wide, 0.62, more); f.as('glow', () => f.box(0.05, 0.025, wide * 0.8, 0xfff4d8, -0.16, 2.3, z)) } })
  }
  const arrow = (f, h, off, right) => f.at(0, h + 0.44, off, -PI / 2, () => { f.box(0.66, 0.36, 0.04, 0x2a2f3e, 0, 0, -0.03); f.sign({ t: right ? '＞＞' : '＜＜', at: [0, 0, 0.004], w: 0.6, h: 0.3, bg: '#ffd04a', fg: '#20242f', dots: 130 }) })

  // the gate of the toll, over a ramp up; the bar is alive (add)
  function toll (f, h) {
    const w = S.RAMP; f.as('small', () => f.at(0, h, 0, () => { // thin enough for the camera behind you to pass
      for (const k of [1, -1]) { f.box(0.34, 2.2, 0.13, [0xc9cdd8, 0xf0f2f6], 0, 1.0, k * (w + 0.1)); f.box(0.36, 0.3, 0.15, SUN, 0, 0.42, k * (w + 0.1)) }
      f.box(1.2, 0.09, 2 * w + 0.9, [0xe8ebf2, 0xffffff], 0, 2.14, 0); f.box(1.24, 0.05, 2 * w + 0.94, 0x6a5bd0, 0, 2.2, 0); f.as('glow', () => { for (const x of [-0.3, 0.3]) f.box(0.06, 0.02, 1.7, 0xfdf6ff, x, 2.085, 0); f.box(0.05, 0.05, 2 * w + 0.9, 0xb59cff, -0.62, 2.12, 0) })
      f.box(0.08, 0.5, 1.96, 0xe9eef0, -0.5, 2.5, 0); f.at(-0.55, 2.5, 0, -PI / 2, () => f.sign({ t: 'ETC　専用', at: [0, 0, 0.002], w: 1.86, h: 0.42, bg: '#5a48c0', fg: '#ffffff', dots: 130 }))
      f.box(0.1, 0.3, 0.12, DARK, -0.1, 1.5, w - 0.02); f.as('glow', () => f.rod(0.045, 0.045, 0.02, MINT, -0.16, 1.56, w - 0.02, 0, 0, PI / 2))
    }))
  }
  const bar = (h) => (g) => { // it goes up for whoever comes
    const arm = Shapes.form((f) => { f.box(0.05, 0.05, 1.9, 0xf4f4f6, 0, 0, -0.98); for (let k = 0; k < 4; k++) f.box(0.054, 0.054, 0.2, 0xe2574c, 0, 0, -0.3 - k * 0.44) }); arm.position.set(0.1, h + 0.62, S.RAMP - 0.06); g.add(arm); let up = 0
    const v = new THREE.Vector3(); return (t, dt) => { const m = window.Traffic && window.Traffic.mine && window.Traffic.mine(); let near = false; if (m) { const o = Planet.get('tokyo'); arm.getWorldPosition(v); near = v.lengthSq() > 0 && hypot(o.space[0] + m.v[0] * (R + (m.h || 0)) - v.x, o.space[1] + m.v[1] * (R + (m.h || 0)) - v.y, o.space[2] + m.v[2] * (R + (m.h || 0)) - v.z) < 6 } up += max(-dt * 1.4, min(dt * 3.2, (near ? 1 : 0) - up)); arm.rotation.x = up * 1.42 }
  }

  const lamps = () => { const all = []; for (const q of S.strips) for (let s = 6, k = 1; s < q.long - 5; s += q.kind === 'loop' ? 13 : 15, k = -k) { if (S.spot(q, s).h < 1.2) continue; const side = [k, -k].find((e) => !beside(q, s, e) && !(q.kind === 'loop' && ShutoWalls.arched(s, e))); if (side) all.push({ q, s, side }) } return all }
  A.lights = () => lamps().map(({ q, s, side }) => S.spot(q, s, side * (q.half - 0.7)).v) // for tokyo_glow.js

  A.add = (put, live) => {
    for (const q of S.strips) { const n = round(q.long / 3.6); put(0.4, 0, (f, i) => deck(f, q, i * q.long / n, (i + 1) * q.long / n), Array.from({ length: n }, (_, i) => place(S.spot(q, (i + 0.5) * q.long / n)))) }
    const all = S.piers.map(legs); put(0.4, 0, (f, i) => pier(f, all[i]), all.map((p) => p.front))
    const at = (q, s, more = {}) => { const c = S.spot(q, s); return { front: place(c), h: c.h, s, q, ...more } }; const several = (list, draw) => { if (list.length) put(0.4, 0, (f, i) => draw(f, list[i]), list.map((p) => p.front)) }
    const loop = S.loop; const wrap = (s) => (s % loop.long + loop.long) % loop.long
    several(lamps().map(({ q, s, side }) => at(q, s, { side })), (f, p) => lamp(f, p.h, p.q.half, p.side))
    // what the boards say: the exit that comes, and the wards after it
    const sign = (key) => TokyoMap.WARDS[TokyoMap.no[key]].sign; const outs = S.ramps.filter((r) => r.kind === 'off'); const ins = S.ramps.filter((r) => r.kind === 'on')
    const wards = []; loop.v.forEach((v, i) => { const key = TokyoMap.WARDS[TokyoMap.ward(v)].key; if (!wards.length || wards[wards.length - 1].key !== key) wards.push({ key, s: loop.from[i] }) }); if (wards.length > 1 && wards[0].key === wards[wards.length - 1].key) wards.shift()
    const next = (s, n) => wards.slice().sort((a, b) => wrap(a.s - s) - wrap(b.s - s)).filter((w) => wrap(w.s - s) > 6).slice(0, n).map((w) => sign(w.key)).join('・')
    const gates = outs.map((r) => { const s = wrap(loop.from[loop.at(r.i)] - 17); return at(loop, s, { list: [[next(s + 14, 2) + '　↑', -0.98, 1.9], ['出口　' + sign(r.ward) + '　↗', 1, 1.9, { bg: '#0b6a8c' }]] }) }); several(gates, (f, p) => gantry(f, p.h, loop.half, p.list))
    several(ins.map((r) => at(loop, wrap(loop.from[loop.at(r.i)] + 15), { t: '都心環状線　' + next(loop.from[loop.at(r.i)] + 15, 1) + '方面' })), (f, p) => gantry(f, p.h, loop.half, [[p.t, 0, 2.9]]))
    several(outs.map((r) => at(r, 17, { r })), (f, p) => { const k = -p.r.right * (S.RAMP + 0.2); f.at(0, p.h, 0, () => { f.rod(0.035, 0.035, 1.3, STEEL, 0.12, 0.65, k); board(f, '出口', 1.35, k, 0.72, 0.36) }) })
    several(ins.map((r) => at(r, r.long - 12.5, { r })), (f, p) => { f.at(0, p.h, 0, () => { f.rod(0.03, 0.03, 1.1, STEEL, 0.1, 0.55, S.RAMP + 0.08); board(f, '合流', 1.2, S.RAMP + 0.08, 0.6, 0.36, { bg: '#ffd04a', fg: '#20242f' }) }) })
    // the arrows of its bends, on the outer rail
    const bends = []; for (let s = 0; s < loop.long; s += 2.6) { const k = bend(s); const side = k > 0 ? -1 : 1; if (abs(k) > 0.4 && !beside(loop, s, side) && !gates.some((g) => abs(wrap(g.s - s + 9) - 9) < 2)) bends.push(at(loop, s, { side, right: k > 0 })) }; several(bends, (f, p) => arrow(f, p.h, p.side * (loop.half + 0.02), p.right))
    // down in the streets: what it is called, and where one may not go up
    const words = (f, p) => { const z = p.z; f.rod(0.05, 0.06, 2.9, STEEL, 0.14, 1.45, z); f.shade(0.3, 0.14, z); board(f, p.t, 2.62, z, 1.7, 0.46, p.more); f.box(0.08, 0.42, 1.76, 0xe9eef0, 0.045, 2.12, z); f.at(0, 2.12, z, -PI / 2, () => f.sign({ t: p.u, at: [0, 0, 0.012], w: 1.66, h: 0.34, bg: '#ffffff', fg: '#0f5a3e', dots: 130 })); f.as('glow', () => f.box(0.05, 0.03, 1.5, 0xfff4d8, -0.14, 2.9, z)) }
    several(ins.map((r) => at(r, 5.5, { t: '首都高速', u: '入口　' + sign(r.ward), z: -(S.RAMP + 0.5) })), words)
    several(outs.map((r) => at(r, r.long - 5, { r })), (f, p) => { f.at(0, p.h, 0, PI, () => { for (const k of [1, -1]) { f.rod(0.03, 0.03, 1.2, STEEL, 0.1, 0.6, k * (S.RAMP + 0.12)); board(f, '進入禁止', 1.32, k * (S.RAMP + 0.12), 0.66, 0.34, { bg: '#ffffff', fg: '#c8332f' }) } }) })
    const tolls = ins.map((r) => { let s = r.long * 0.36; while (S.spot(r, s).h < 1.7) s += 0.5; return at(r, s) }); A.tolls = tolls; several(tolls, (f, p) => toll(f, p.h)); for (const p of tolls) live(0.4, bar(p.h), [p.front])
    void floor
  }
  return A
})()
window.ShutoArt = ShutoArt
