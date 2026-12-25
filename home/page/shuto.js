// The expressway above the roofs of Tokyo, as something one can drive on: a ring of two lanes, one way round, and its ramps
// (shuto_line.js says where). A second floor over the streets: whoever is up there does not meet what is below. It answers how
// high the road is under a wheel (car_drive.js), and finds ways that go over it (car.js). What it looks like: tokyo_shuto.js.
'use strict'
const Shuto = (() => {
  const node = typeof module !== 'undefined'
  const M = node ? require('./tokyo_map') : window.TokyoMap; const LINE = node ? require('./shuto_line') : window.ShutoLine
  const { hypot, abs, min, max, floor, ceil } = Math; const R = M.R + 1; const FLOOR = 64
  const S = { HALF: 2, RAMP: 1.2, PACE: 10.5, DOWN: 5.2 } // half its width, that of a ramp; how fast a car goes by itself up there, and on a ramp
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const add = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
  const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * R

  function strip (list, half, closed, more) {
    const v = []; const h = []; for (let i = 0; i < list.length; i += 4) { v.push(unit([list[i], list[i + 1], list[i + 2]])); h.push(list[i + 3] / 100) }
    const n = v.length; const from = [0]; for (let i = 1; i <= (closed ? n : n - 1); i++) from.push(from[i - 1] + far(v[i % n], v[i - 1]))
    const at = (i) => closed ? (i % n + n) % n : max(0, min(n - 1, i)); const t = v.map((p, i) => { const d = add(v[at(i + 1)], v[at(i - 1)], -1); return unit(add(d, p, -dot(d, p))) })
    return { v, h, t, n, half, closed, from, long: from[from.length - 1], at, ...more }
  }
  S.loop = strip(LINE.loop, S.HALF, true, { kind: 'loop', k: 0 })
  S.ramps = LINE.ramps.map((r, k) => strip(r.p, S.RAMP, false, { kind: r.kind, i: r.i, right: r.right, ward: r.ward, k: k + 1 }))
  S.strips = [S.loop, ...S.ramps]; S.piers = LINE.piers
  for (const s of S.ramps) { s.foot = s.kind === 'on' ? 0 : s.n - 1; s.name = '首都高 ' + M.WARDS[M.no[s.ward]].name + (s.kind === 'on' ? '入口' : '出口'); const [x, y, z] = s.v[s.foot]; const k = Math.acos(y) * M.R / hypot(x, z); s.where = [x * k, z * k] } // where: its foot, from the middle of the planet's map
  // a spot of a strip s blocks along it, `off` to the right: { v, t, h }
  S.spot = (q, s, off = 0) => {
    if (q.closed) s = (s % q.long + q.long) % q.long; else s = max(0, min(q.long, s)); let a = 0; let b = q.from.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (q.from[m] <= s) a = m; else b = m }
    const j = q.at(a + 1); const k = (s - q.from[a]) / (q.from[a + 1] - q.from[a] || 1); const v = unit(add(q.v[a], add(q.v[j], q.v[a], -1), k)); const d = add(q.t[a], add(q.t[j], q.t[a], -1), k); const t = unit(add(d, v, -dot(d, v)))
    return { v: off ? unit(add(v, cross(t, v), off / R)) : v, t, h: q.h[a] + (q.h[j] - q.h[a]) * k }
  }

  // ----- what is under a wheel -----
  const CELL = 4; const bins = new Map(); const cell = (v) => [0, 1, 2].map((j) => floor(v[j] * R / CELL)); const no = (a, b, c) => (a + 64) * 16384 + (b + 64) * 128 + c + 64
  S.strips.forEach((q) => q.v.forEach((v, i) => { const [a, b, c] = cell(v); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const k = no(a + x, b + y, c + z); if (!bins.has(k)) bins.set(k, []); const l = bins.get(k); let e = l.find((p) => p.q === q); if (!e) l.push(e = { q, list: [], low: 99, high: 0 }); e.list.push(i); e.low = min(e.low, q.h[i]); e.high = max(e.high, q.h[i]) } }))
  const near = ({ q, list }, v) => { // where of that strip v is, or null when beside it
    let i = -1; let best = Infinity; for (const j of list) { const p = q.v[j]; const d = (p[0] - v[0]) ** 2 + (p[1] - v[1]) ** 2 + (p[2] - v[2]) ** 2; if (d < best) { best = d; i = j } }
    if (Math.sqrt(best) * R > q.half + 1) return null; const p = q.v[i]; const t = q.t[i]; const d = add(v, p, -1); const z = dot(d, t) * R; const off = dot(d, cross(t, p)) * R
    if (!q.closed && ((i === 0 && z < -0.05) || (i === q.n - 1 && z > 0.05))) return null; const j = q.at(i + (z < 0 ? -1 : 1)); const k = min(1, abs(z)); return { q, i, s: q.from[i] + z, off, h: q.h[i] + (q.h[j] - q.h[i]) * k }
  }
  S.about = (v) => { const l = bins.get(no(...cell(v))); return l ? l.map((e) => near(e, v)).filter(Boolean) : [] }
  // the road there for something that is at height y: how high it is, or null: none within reach
  S.over = (v, y) => { const l = bins.get(no(...cell(v))); let got = null; if (l) for (const e of l) { if (y - FLOOR < e.low - 0.7 || y - FLOOR > e.high + 0.7) continue; const q = near(e, v); if (q && abs(q.off) <= q.q.half + 0.06 && abs(FLOOR + q.h - y) < 0.62 && (got === null || q.h > got)) got = q.h } return got === null ? null : FLOOR + got }
  // what of it somebody at height y is on: { q, i, s, off, h }, or null when that is the street
  S.on = (v, y) => { if (!(y > FLOOR + 0.35)) return null; let got = null; for (const q of S.about(v)) if (abs(q.off) <= q.q.half + 0.3 && abs(FLOOR + q.h - y) < 0.9 && (!got || abs(q.off) - q.q.half < abs(got.off) - got.q.half)) got = q; return got }
  const posts = LINE.piers.flatMap(([k, i, ...legs]) => legs.map((a) => S.spot(S.strips[k], S.strips[k].from[i], a).v))
  // whether one of its piers, or the wall of a ramp, stands there: people walk round it (tokyo_crowd.js)
  S.stands = (v) => posts.some((p) => far(p, v) < 0.6) || S.about(v).some((q) => q.q.kind !== 'loop' && q.h > 0.3 && q.h < 1.95 && abs(q.off) < q.q.half + 0.35)
  // where its ramps come down into the streets nothing else may stand
  S.taken = (v) => S.about(v).some((q) => q.q.kind !== 'loop' && q.h < 4.8 && abs(q.off) < q.q.half + 0.4)

  // ----- ways over it -----
  const LEFT = -0.95; const put = (line, q, s0, s1, off, pace) => { const n = max(1, ceil((s1 - s0) * 2)); for (let i = 0; i <= n; i++) { const p = S.spot(q, s0 + (s1 - s0) * i / n, typeof off === 'function' ? off(i / n) : off); line.push({ v: p.v, t: p.t, pace: typeof pace === 'function' ? pace(p) : pace }) } }
  const ahead = (a, b) => ((b - a) % S.loop.long + S.loop.long) % S.loop.long; const edge = (r) => S.loop.from[S.loop.at(r.i + (r.kind === 'on' ? 12 : -12))] // where on the ring one leaves it, or is on it
  const smooth = (k) => k * k * (3 - 2 * k)
  // from s on the ring to where that ramp parts, over to its side, and down
  function down (line, s, off, r) {
    const all = ahead(s, edge(r)); const side = r.right; const slow = min(all, 26); put(line, S.loop, s, s + all, (k) => { const d = k * all; const a = off + (LEFT - off) * smooth(min(1, d / 12)); const b = smooth(max(0, min(1, (d - all + slow) / slow))); return a + (side - a) * b }, (p) => S.PACE)
    put(line, r, 0, r.long, 0, S.DOWN)
  }
  const mend = (line) => { // no corner where one piece ends and the next begins, half a block from spot to spot, and which way it goes
    let p = line.filter((q, i) => !i || far(q.v, line[i - 1].v) > 0.2); for (let k = 0; k < 6; k++) p = p.map((q, i) => i && i < p.length - 1 ? { ...q, v: unit([0, 1, 2].map((j) => q.v[j] * 0.5 + (p[i - 1].v[j] + p[i + 1].v[j]) * 0.25)) } : q)
    return p.map((q, i) => { const d = add(p[min(p.length - 1, i + 1)].v, p[max(0, i - 1)].v, -1); return { v: q.v, t: unit(add(d, q.v, -dot(d, q.v))), pace: q.pace } })
  }
  // round and round, for whoever only wants to drive: { line }
  S.cruise = (on, times = 12) => { const line = []; let s = on.s; let off = on.off; if (on.q.kind === 'on') { put(line, on.q, on.s, on.q.long, 0, S.DOWN); s = edge(on.q); off = on.q.right } else if (on.q.kind === 'off') return null
    put(line, S.loop, s, s + S.loop.long * times, (k) => off + (LEFT - off) * smooth(min(1, k * S.loop.long * times / 12)), S.PACE); return mend(line) }
  // the exit that comes next, for whoever is up there
  S.exit = (on) => { if (on.q.kind === 'off') return on.q; const s = on.q.kind === 'on' ? edge(on.q) : on.s; return S.ramps.filter((r) => r.kind === 'off').sort((a, b) => ahead(s, edge(a)) - ahead(s, edge(b))).find((r) => ahead(s, edge(r)) > 3) }

  // A way as Drive.way makes one, over the expressway where that is quicker, or because the car is on it already. y: how high it stands
  S.way = function * (D, from, t, to, onward, y) {
    const on = S.on(from, y); const street = (a, b) => far(a, b) * 1.45 / D.CRUISE; const ups = S.ramps.filter((r) => r.kind === 'on'); const downs = S.ramps.filter((r) => r.kind === 'off'); let best = null
    const ride = (s, r) => ahead(s, edge(r)) / S.PACE + r.long / S.DOWN; const foot = (r) => r.v[r.foot]
    if (on) for (const r of downs) { if (on.q.kind === 'off' && r !== on.q) continue; const s = on.q.kind === 'on' ? edge(on.q) : on.s; const c = (on.q === r ? 0 : ride(s, r)) + street(foot(r), to); if (!best || c < best.c) best = { c, r } }
    else { for (const u of ups) for (const r of downs) { const c = street(from, foot(u)) + u.long / S.DOWN + ride(edge(u), r) + street(foot(r), to) + 6; if (!best || c < best.c) best = { c, u, r } } const direct = street(from, to); if (direct < 14 || best.c > direct * 1.8) best = null } // a longer trip rather goes over the roofs, even if it takes a little longer
    if (!best) return yield * D.way(from, t, to, onward)
    const { u, r } = best; const line = []
    if (on) { if (on.q === r) put(line, r, on.s, r.long, 0, S.DOWN); else { let { s, off } = on; if (on.q.kind === 'on') { put(line, on.q, on.s, on.q.long, 0, S.DOWN); s = edge(on.q); off = on.q.right } down(line, s, off, r) } } else {
      const first = yield * D.way(from, t, foot(u), onward, u.t[0]); if (!first) return yield * D.way(from, t, to, onward); line.push(...first); while (line.length > 2 && dot(add(line[line.length - 1].v, foot(u), -1), u.t[0]) * R > -1.2) line.pop()
      put(line, u, 0, u.long, 0, S.DOWN); down(line, edge(u), u.right, r)
    }
    if (far(foot(r), to) > 3) { const last = yield * D.way(foot(r), r.t[r.n - 1], to, true); if (last) { let i = 0; while (i < last.length - 2 && dot(add(last[i].v, foot(r), -1), r.t[r.n - 1]) * R < 1.2 && far(last[i].v, foot(r)) < 3) i++; line.push(...last.slice(i)) } }
    return mend(line)
  }
  return S
})()
if (typeof module !== 'undefined') module.exports = Shuto; else window.Shuto = Shuto
