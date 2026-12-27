// The lie of the land in Kyoto: how high it is anywhere, where water, stone, gravel and moss are, and which of the four
// seasons it is there. One set of heights for the ground that is drawn, for what stands on it and for whoever walks.
'use strict'
const KyotoLand = (() => {
  const M = typeof module !== 'undefined' ? require('./kyoto_map') : window.KyotoMap
  const { R, dot, cross, unit } = M; const L = { WATER: -1.15, POND: -0.42 }
  const { PI, sin, cos, sqrt, max, min, abs, hypot, floor, acos, asin, atan2, round, exp } = Math
  const smooth = (a, b, x) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
  L.smooth = smooth

  // ----- the four seasons: spring to the front (z), summer where x is, autumn behind, winter opposite the summer -----
  const wild = (v) => 0.055 * sin(v[1] * 9 + v[0] * 3) + 0.04 * sin(v[1] * 23 + 1.7) + 0.02 * sin(v[0] * 31 + v[2] * 27)
  const SOFT = 0.13
  L.seasons = (v) => { // how much of each there is
    const a = atan2(v[0], v[2]) / (PI / 2) + wild(v) * 0.8; const out = [0, 0, 0, 0]
    for (let i = 0; i < 4; i++) { let d = abs(((a - i + 6) % 4) - 2); d = min(d, 4 - d); out[i] = 1 - smooth(0.5 - SOFT, 0.5 + SOFT, d) }
    return out
  }
  L.season = (v) => { const s = L.seasons(v); return s.indexOf(max(...s)) }
  L.snow = (v) => L.seasons(v)[3]

  // ----- distances, in metres: below 0 is inside -----
  const piece = (p, a, b, n, long) => { // p to the way from a to b (n: across it): [how far, how much of the way]
    const s = dot(p, n); const t = atan2(dot(p, cross(n, a)), dot(p, a)); if (t >= 0 && t <= long) return [asin(max(-1, min(1, abs(s)))) * R, t / long]
    const u = M.apart(p, a); const w = M.apart(p, b); return u < w ? [u, 0] : [w, 1]
  }
  const bend = (line) => { // corners rounded off
    const out = { ...line, v: [], h: [], w: line.w }; const n = line.v.length; const wide = Array.isArray(line.w); if (wide) out.w = []
    const c = (a, b, c1, d, t) => 0.5 * (2 * b + (c1 - a) * t + (2 * a - 5 * b + 4 * c1 - d) * t * t + (3 * b - a - 3 * c1 + d) * t * t * t)
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k < 4; k++) {
      const t = k / 4; const q = [i - 1, i, i + 1, i + 2].map((j) => max(0, min(n - 1, j))); const on = (list) => c(...q.map((j) => list[j]), t)
      out.v.push(unit([0, 1, 2].map((m) => c(...q.map((j) => line.v[j][m]), t)))); if (line.h) out.h.push(line.h[i] === undefined ? undefined : on(line.h)); if (wide) out.w.push(on(line.w))
    }
    out.v.push(line.v[n - 1]); if (line.h) out.h.push(line.h[n - 1]); if (wide) out.w.push(line.w[n - 1]); return out
  }
  const ROUND = /二年坂|音羽|千本鳥居|奥の道|清水裏|竹の道|金閣の池|紅葉坂|川端|^南$|嵯峨/
  const pieces = (line) => { const list = []; for (let i = 0; i + 1 < line.v.length; i++) { const [a, b] = [line.v[i], line.v[i + 1]]; list.push({ a, b, n: unit(cross(a, b)), long: M.apart(a, b) / R, i }) } return list }
  L.LANES = M.LANES.map((l) => { const q = ROUND.test(l.name) ? bend(l) : l; return { ...q, pieces: pieces(q) } })
  L.RIVER = bend({ ...M.RIVER, h: null }); L.RIVER.pieces = pieces(L.RIVER)
  L.lane = (name, n = 0) => L.LANES.filter((l) => l.name === name)[n]
  // so far along a lane, so far to its right: where that is, and which way the lane goes there
  L.along = (lane, s, off = 0) => {
    let k = 0; const p = lane.pieces; while (k < p.length - 1 && s > p[k].long * R) s -= p[k++].long * R
    const { a, n, long, i } = p[k]; const t = cross(n, a); const [v, f] = M.go(a, t, s, t); const q = max(0, min(1, s / (long * R))); const right = cross(f, v)
    return { v: off ? M.go(v, right, off) : v, f, right, h: lane.h && lane.h[i] !== undefined ? lane.h[i] + (lane.h[i + 1] - lane.h[i]) * q : undefined }
  }
  L.long = (lane) => lane.pieces.reduce((n, p) => n + p.long * R, 0)
  const toLine = (v, line, far = 9) => { let best = [far, 0, 0]; for (const p of line.pieces) { if (p.far !== far) { p.far = far; p.cos = cos(p.long + far / R) } if (dot(v, p.a) < p.cos) continue; const [d, t] = piece(v, p.a, p.b, p.n, p.long); if (d < best[0]) best = [d, p.i, t] } return best }
  L.river = (v) => { const [d, i, t] = toLine(v, L.RIVER, 12); const w = L.RIVER.w; return d - (w[i] + (w[i + 1] - w[i]) * t) }
  const circles = (v, list) => { let d = 9; let q = 0; for (const [c, w] of list) { const e = M.apart(v, c) - w; q += exp(-e * 2.2); d = min(d, e) } return d > 8 ? d : -Math.log(q) / 2.2 }
  L.isle = (v) => circles(v, M.ISLES)
  L.pond = (v) => { let d = 9; for (const k in M.PONDS) d = min(d, circles(v, M.PONDS[k])); return max(d, -L.isle(v)) }
  L.water = (v) => min(L.river(v), L.pond(v))
  const box = (v, s, more = 0) => { const c = dot(v, s.v); if (c < 0.6) return 9; const x = dot(v, s.right) / c * R; const z = dot(v, s.f) / c * R; const a = abs(x) - s.w - more; const b = (z > 0 ? z - s.front : -z - s.back) - more; return hypot(max(a, 0), max(b, 0)) + min(0, max(a, b)) }
  L.box = box
  const flatBox = (v, { on, box: [a, b, c, d] }) => { const s = M.SHEETS[on]; if (dot(v, s.c) < 0.6) return 9; const [x, z] = M.on(on, v); const p = max(a - x, x - c); const q = max(b - z, z - d); return hypot(max(p, 0), max(q, 0)) + min(0, max(p, q)) }
  L.lanes = (v, laid = '') => { let d = 9; for (const l of L.LANES) if (!laid || l.laid === laid) d = min(d, toLine(v, l)[0] - l.w); return d } // to the nearest lane's edge

  // ----- heights above the ball -----
  const hills = M.HILLS.map(([on, x, z, a, b, h, top]) => ({ on, x, z, a, b, h, top }))
  function rough (v) { // the hills alone
    let sum = 0; for (const q of hills) { if (dot(v, M.SHEETS[q.on].c) < 0.35) continue; const [x, z] = M.on(q.on, v); const e = hypot((x - q.x) / q.a, (z - q.z) / q.b); if (e < 1) sum += (q.h * (1 - smooth(q.top, 1, e))) ** 6 }
    let h = sum ** (1 / 6); const [on, x, z, a, b] = M.HOLLOW; if (dot(v, M.SHEETS[on].c) > 0.5) { const [p, q] = M.on(on, v); h *= 1 - 0.93 * (1 - smooth(0.72, 1, hypot((p - x) / a, (q - z) / b))) }
    return h
  }
  const near = (d) => max(0, 1 - d / 1.6) ** 2 / (max(d, 0) + 0.04)
  function lanes (v, base) { // with the lanes that climb laid in: [height, how much they have to say, inside one]
    let w = 0.4; let h = base * w; for (const l of L.LANES) { if (l.h[0] === undefined) continue; const [d, i, t] = toLine(v, l, 4); const e = d - l.w; const own = l.h[i] + (l.h[i + 1] - l.h[i]) * t; if (e <= 0) return [own, 1, true]; const k = near(e); h += own * k; w += k }
    return [h / w, w, false]
  }
  const sites = Object.values(M.SITES)
  for (const s of sites) if (s.h === undefined) { const v = M.go(s.v, s.f, s.front + 0.2); s.h = max(0, round(lanes(v, rough(v))[0] * 20) / 20) }
  const plane = (x, z) => sqrt(R * R + x * x + z * z) - R
  function build (v) {
    const base = rough(v); let [h, , inside] = lanes(v, base); let w = 1; let sum = h; let pad = null
    for (const s of sites) { if (s.key === 'eki' || dot(v, s.v) < 0.93) continue; const d = box(v, s, 0.3); if (d <= 0) { pad = s.h; break } if (d < 1.6) { const k = near(d) * (inside ? 0.02 : 1); sum += s.h * k; w += k } }
    h = pad === null ? sum / w : pad
    if (v[1] > 0.8) { // the station stands level, however round the ball: its rails are straight
      const x = v[0] / v[1] * R; const z = v[2] / v[1] * R; const e = max(abs(x) - 10.6, z > 0 ? z - 5.6 : -z - 9.2, 0); const k = 1 - smooth(0, 4, e); h += plane(x, z) * k
    }
    const river = L.river(v); if (river < 0.8) h = L.WATER + (h - L.WATER) * smooth(0, 0.42, river)
    const pond = L.pond(v); if (pond < 1.4) h = L.POND + (h - L.POND) * smooth(0, 1.1, pond)
    const [kx, kz] = M.on('kamo', v); if (kx > -8.4 && kx < -3 && abs(kz) < 10 && river >= 0) h = min(h, max(-0.62, -0.62 + 0.62 * smooth(-7.7, -8.3, kx) + 0.62 * smooth(9, 9.9, abs(kz)))) // the lower bank under the platforms
    return h
  }
  // kept on a net of 1.125 degrees; the ground is drawn from the same corners (kyoto_ground.js)
  const NX = 320; const NZ = 160; L.NET = [NX, NZ]; let net = null
  L.corner = (i, j) => { const a = i * 2 * PI / NX; const b = j * PI / NZ; return [sin(b) * sin(a), cos(b), sin(b) * cos(a)] }
  L.net = () => { if (net) return net; const laid = typeof module !== 'undefined' ? process.env.LAID !== 'no' && require('./laid').kyoto : window.Laid && window.Laid.kyoto; if (laid) return (net = new Float32Array(Uint8Array.from(atob(laid), (c) => c.charCodeAt(0)).buffer)); net = new Float32Array(NX * (NZ + 1)); for (let j = 0; j <= NZ; j++) for (let i = 0; i < NX; i++) net[j * NX + i] = j === 0 || j === NZ ? (i ? net[j * NX] : build(L.corner(0, j))) : build(L.corner(i, j)); return net }
  L.high = (v) => { const n = L.net(); const a = (atan2(v[0], v[2]) / (2 * PI) + 1) % 1 * NX; const b = min(NZ - 1e-6, acos(max(-1, min(1, v[1]))) / PI * NZ); const i = floor(a) % NX; const j = floor(b); const u = a - floor(a); const w = b - j; const k = (i + 1) % NX
    const p = n[j * NX + i]; const q = n[j * NX + k]; const s = n[(j + 1) * NX + i]; const t = n[(j + 1) * NX + k]; return u + w < 1 ? p + (q - p) * u + (s - p) * w : t + (s - t) * (1 - u) + (q - t) * (1 - w) } // the same two triangles as are drawn
  L.deck = (v) => { let h = -9; for (const d of M.DECKS) if (flatBox(v, d) < 0) h = max(h, typeof d.h === 'number' ? d.h : d.h(v)); return h }
  // how high one stands there: ../bake.js, for whoever walks; -1.9: one swims
  L.rise = (v) => { const h = L.deck(v); if (h > -9) return h; return L.water(v) < 0.02 ? -1.9 : L.high(v) }
  L.stand = (v) => { const h = L.deck(v); return h > -9 ? h : L.high(v) }

  // ----- what the ground is painted from: a sheet all round the ball, [stone, water, earth, gravel], how far from the edge of each -----
  L.sheeting = function * (long = 1024, rows = 512) { // a little at a time
    const data = new Uint8Array(long * rows * 4).fill(255); const code = (d, wide) => max(0, min(255, round((d / wide * 0.5 + 0.5) * 255)))
    const ways = Array.from({ length: long }, (_, i) => { const a = (i + 0.5) * 2 * PI / long; return [sin(a), cos(a)] })
    const paint = (v, reach, k, wide, fn) => { // everything within reach of v
      const b = acos(max(-1, min(1, v[1]))); const a = (atan2(v[0], v[2]) + 2 * PI) % (2 * PI); const e = reach / R; const j0 = max(0, floor((b - e) / PI * rows)); const j1 = min(rows - 1, floor((b + e) / PI * rows)); const c = cos(e)
      for (let j = j0; j <= j1; j++) { const t = (j + 0.5) * PI / rows; const s = sin(t); const y = cos(t); const q = (c - y * cos(b)) / (s * sin(b) || 1e-9); if (q > 1) continue; const n = q < -1 ? long / 2 : Math.ceil(acos(q) / (2 * PI) * long); const m = floor(a / (2 * PI) * long)
        for (let i = -n; i < n; i++) { const x = (m + i + long) % long; const at = (j * long + x) * 4 + k; const d = code(fn([s * ways[x][0], y, s * ways[x][1]]), wide); if (d < data[at]) data[at] = d } }
    }
    for (const l of L.LANES) for (const p of l.pieces) { paint(unit(p.a.map((q, i) => q + p.b[i])), p.long * R / 2 + l.w + 1.6, l.laid === 'stone' ? 0 : 2, 1.6, (v) => piece(v, p.a, p.b, p.n, p.long)[0] - l.w); yield }
    const w = L.RIVER.w; for (const p of L.RIVER.pieces) { paint(unit(p.a.map((q, i) => q + p.b[i])), p.long * R / 2 + w[p.i] + 4, 1, 4, (v) => { const [d, t] = piece(v, p.a, p.b, p.n, p.long); return d - (w[p.i] + (w[p.i + 1] - w[p.i]) * t) }); yield }
    for (const k in M.PONDS) { const list = M.PONDS[k]; const c = unit([0, 1, 2].map((i) => list.reduce((n, q) => n + q[0][i], 0))); paint(c, max(...list.map((q) => M.apart(c, q[0]) + q[1])) + 3, 1, 4, (v) => max(circles(v, list), -L.isle(v))) }
    const plaza = M.spot('eki', 0, 10.6).v; paint(plaza, 6.4, 0, 1.6, (v) => M.apart(v, plaza) - 4.8); const eki = M.SITES.eki; paint(eki.v, 17, 0, 1.6, (v) => box(v, eki, 0.8))
    for (const s of sites) if (/shop|row|home|bath|mise/.test(s.kind || '')) paint(M.go(s.v, s.f, s.front + 0.1), s.w + 2, 0, 1.6, (v) => { const c = dot(v, s.v); return max(abs(dot(v, s.right) / c * R) - s.w, abs(dot(v, s.f) / c * R - s.front - 0.3) - 0.5) }) // before the doors
    { const g = M.GRAVEL; const [a, b, c, d] = g.box; paint(M.spot(g.on, (a + c) / 2, (b + d) / 2).v, hypot(c - a, d - b) / 2 + 1.6, 3, 1.6, (v) => flatBox(v, g)) }
    for (const y of M.YARDS) paint(M.spot(y.on, y.x, y.z).v, hypot(y.w, y.d) + 1.6, 3, 1.6, (v) => flatBox(v, { on: y.on, box: [y.x - y.w, y.z - y.d, y.x + y.w, y.z + y.d] }))
    return { data, long, rows }
  }
  return L
})()
if (typeof module !== 'undefined') module.exports = KyotoLand; else window.KyotoLand = KyotoLand
