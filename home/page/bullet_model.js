// What ほしわたり is built of: a white lacquered shell as one sum, hull(x, v), with everything that is cut out of it or lies on it; the
// bogies under it, a warm car inside. x along the car (towards Kyoto), y up from the ball, z across. shinkansen_car.js puts it together and moves it.
/* global CarPaint, Shapes, Shinkansen, THREE */
'use strict'
const BulletModel = (() => {
  const S = Shinkansen; const { PI, sin, cos, min, max, abs, hypot } = Math; const H = PI / 2; const both = [1, -1]; const F = S.FLOOR; const HALF = 2.8; const LONG = 2.5; const M = { HALF, LONG }
  const WHITE = 0xf1f4f8; const PEARL = 0xdfe5ed; const NAVY = 0x1b2c66; const DEEP = 0x101a40; const GOLD = 0xd9a63c; const BLACK = 0x0b0d13; const GREY = 0x5c6675; const DARK = 0x262c38; const STEEL = 0xaab4c0
  const CREAM = 0xf3ecdf; const WOOD = 0xb98a58; const PALE = 0xd8b88a; const BLUE = 0x34508e; const BLUE2 = 0x5474b4; const LINEN = 0xfaf6ec; const CARPET = 0x2c3a68
  const mix = (a, b, k) => a + (b - a) * k; const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }; const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); const each = (n, fn) => { for (let i = 0; i < n; i++) fn(i) }
  const line = (table, x) => { // a smooth line through the rows of a table, by its first column
    let i = 0; while (i < table.length - 2 && x > table[i + 1][0]) i++; const at = (n) => table[min(table.length - 1, max(0, n))]; const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; const h = b[0] - a[0]; const k = min(1, max(0, (x - a[0]) / h)); const k2 = k * k; const k3 = k2 * k
    return a.slice(1).map((y0, j) => { const y1 = b[j + 1]; const m0 = p === a ? (y1 - y0) / h : (y1 - p[j + 1]) / (b[0] - p[0]); const m1 = q === b ? (y1 - y0) / h : (q[j + 1] - y0) / (q[0] - a[0]); return (2 * k3 - 3 * k2 + 1) * y0 + (k3 - 2 * k2 + k) * h * m0 + (3 * k2 - 2 * k3) * y1 + (k3 - k2) * h * m1 })
  }
  // half of the cut through a car: [v, height, half width], from under the floor up to the middle of the roof
  const CUT = [[0, 0.34, 0.98], [1, 0.42, 1.14], [2, 0.62, 1.23], [3, 0.86, 1.265], [4, 1.2, 1.28], [5, 1.34, 1.28], [6, 1.6, 1.275], [7, 1.72, 1.27], [8, 2.1, 1.245], [9, 2.52, 1.185], [10, 2.76, 1.1], [11, 2.98, 0.9], [12, 3.12, 0.62], [13, 3.19, 0.3], [14, 3.21, 0]]
  // the nose: [how far out, how high its roof, how wide, how low its belly, how much the top narrows]
  const NOSE = [[0, 3.21, 1, 0.34, 0], [0.12, 3.18, 1, 0.335, 0.02], [0.28, 2.95, 0.99, 0.325, 0.08], [0.44, 2.47, 0.965, 0.315, 0.16], [0.6, 1.94, 0.915, 0.305, 0.2], [0.75, 1.5, 0.83, 0.3, 0.2], [0.88, 1.16, 0.68, 0.31, 0.16], [0.96, 0.95, 0.47, 0.36, 0.1], [1, 0.66, 0.02, 0.58, 0]]
  const SILL = 7; const HEAD = 9; const WIN = 0.4; const DOORS = [S.DOOR - 0.31, S.DOOR + 0.31]; const BOGIE = 1.55
  function hull (x, v) {
    const [y, z] = line(CUT, v); const t = (abs(x) - HALF) / LONG; if (t <= 0) return [x, y, z]
    const [roof, wide, low, slim] = line(NOSE, min(1, t)); const h = (y - 0.34) / 2.87; const hood = 0.09 * smooth(0.1, 0.24, t) * (1 - smooth(0.4, 0.62, t)) * smooth(10.6, 12.4, v) // the driver's canopy stands out a little
    return [x, low + h * (roof - low) + hood, z * wide * (1 - slim * smooth(0.35, 1, h))]
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const less = (a, b) => a.map((q, i) => q - b[i]); const unit = (a) => { const l = hypot(...a) || 1; return a.map((q) => q / l) }
  const END = HALF + LONG
  const normal = (x, v) => { const e = 0.004; const far = max(-END + 0.001, min(END - 0.001, x)); const n = unit(cross(less(hull(far, min(14, v + e)), hull(far, max(0, v - e))), less(hull(min(END, far + e), v), hull(max(-END, far - e), v)))); const p = hull(far, min(13.9, v)); return n[1] * (p[1] - 1.6) + n[2] * p[2] < 0 ? n.map((q) => -q) : n }
  const geometry = (p, q, index) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(index); return g }
  const spot = (p, q, x, v, s, lift) => { const o = normal(x, v); const c = hull(x, v); p.push(c[0] + o[0] * lift, c[1] + o[1] * lift, (c[2] + o[2] * lift) * s); q.push(o[0], o[1], o[2] * s) }
  // a piece of the skin over a grid of x and v, but for its holes; from(x): v may be shifted there; lift: off it, less than 0: under it
  function grid (xs, vs, keep = null, lift = 0, sides = both, shift = null) {
    const p = []; const q = []; const index = []
    for (const s of sides) { const from = p.length / 3; for (const x of xs) for (const v of vs) spot(p, q, x, shift ? shift(x, v) : v, s, lift); for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < vs.length; j++) if (!keep || keep((xs[i] + xs[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2, s)) { const a = from + i * vs.length + j; const b = a + vs.length; index.push(a, b, a + 1, b, b + 1, a + 1) } }
    return geometry(p, q, index)
  }
  // a band of one width along [[x, v], ...]: seams, frames, trims
  function band (points, wide, lift = 0.004, more = 4, sides = both, shut = false) {
    const list = []; for (let i = 0; i + 1 < points.length; i++) for (let k = 0; k < more; k++) list.push([0, 1].map((j) => mix(points[i][j], points[i + 1][j], k / more))); list.push(points[points.length - 1])
    const p = []; const q = []; const index = []; const c = list.map(([x, v]) => hull(x, v)); const o = list.map(([x, v]) => normal(x, v)); const n = list.length
    for (const s of sides) { const from = p.length / 3; list.forEach((_, i) => { const t = unit(less(c[i + 1 < n ? i + 1 : shut ? 1 : i], c[i ? i - 1 : shut ? n - 2 : 0])); const r = unit(cross(o[i], t)); for (const k of [-0.5, 0.5]) { const w = Array.isArray(wide) ? mix(wide[0], wide[1], i / (n - 1)) : wide; p.push(c[i][0] + r[0] * w * k + o[i][0] * lift, c[i][1] + r[1] * w * k + o[i][1] * lift, (c[i][2] + r[2] * w * k + o[i][2] * lift) * s); q.push(o[i][0], o[i][1], o[i][2] * s) } }); for (let i = 0; i + 1 < n; i++) { const a = from + i * 2; index.push(a, a + 2, a + 1, a + 2, a + 3, a + 1) } }
    return geometry(p, q, index)
  }
  const oval = (x0, x1, v0, v1, rx, rv) => { const l = []; for (const [cx, cv, a0] of [[x1 - rx, v1 - rv, 0], [x0 + rx, v1 - rv, H], [x0 + rx, v0 + rv, PI], [x1 - rx, v0 + rv, 3 * H]]) for (let i = 0; i <= 4; i++) { const a = a0 + i * H / 4; l.push([cx + rx * cos(a), cv + rv * sin(a)]) } l.push(l[0]); return l }
  const inWindow = (x, v) => v > SILL && v < HEAD && S.ROWS.some((r) => abs(x - r) < WIN); const inDoor = (x, v) => x > DOORS[0] && x < DOORS[1] && v > 3 && v < 10; const inBogie = (x, v) => v < 2 && abs(abs(x) - BOGIE) < 0.62
  const XS = [...new Set([-HALF, HALF, 0, ...DOORS, ...S.ROWS.flatMap((r) => [r - WIN, r + WIN]), ...both.flatMap((k) => [k * BOGIE - 0.62, k * BOGIE + 0.62])])].sort((a, b) => a - b)
  const VS = steps(0, 14, 28)

  // ----- outside -----
  function outside (f, coat, i) {
    const open = (x, v) => !inWindow(x, v) && !inDoor(x, v) && !inBogie(x, v)
    coat(0.62, () => {
      f.add(grid(XS, VS, (x, v) => open(x, v) && (v < 5 || v > 9)), WHITE); f.add(grid(XS, VS, (x, v) => open(x, v) && v > 5 && v < 9), NAVY)
      f.add(band([[-HALF, 4.86], [HALF, 4.86]], 0.026, 0.004, 1), GOLD); f.add(band([[-HALF, 9.14], [HALF, 9.14]], 0.012, 0.004, 1), GOLD)
      for (const u of both) for (const v of [2.25]) f.add(band([[u * BOGIE - 0.62, v], [u * BOGIE + 0.62, v]], 0.03, 0.006, 1), PEARL)
    })
    // seams, frames of windows and doors
    coat(0.35, () => {
      for (const r of S.ROWS) { f.add(band(oval(r - WIN + 0.015, r + WIN - 0.015, SILL + 0.04, HEAD - 0.04, 0.09, 0.22), 0.07, 0.007, 1, both, true), BLACK); f.add(band(oval(r - WIN - 0.02, r + WIN + 0.02, SILL - 0.06, HEAD + 0.05, 0.1, 0.24), 0.012, 0.009, 1, both, true), STEEL) }
      f.add(band(oval(DOORS[0] - 0.008, DOORS[1] + 0.008, 2.96, 10.04, 0.05, 0.12), 0.034, 0.006, 3, both, true), GREY); for (const x of [-2.1, 2]) f.add(band([[x, 0.2], [x, 4.6]], 0.008, 0.003, 6), 0xaeb7c4); f.add(band([[-HALF, 2.4], [DOORS[0] - 0.05, 2.4]], 0.007, 0.003, 1), 0xaeb7c4)
      for (const u of both) f.add(band([[u * (HALF - 0.05), 0], [u * (HALF - 0.05), 14]], 0.09, 0.012, 28), PEARL)
      for (const x of [-0.6, 0.6]) f.add(grid([x - 0.2, x + 0.2], steps(0.9, 1.9, 4), null, 0.004), DARK) // grilles of the machines under the floor
      for (const x of [-0.6, 0.6]) each(5, (k) => f.add(band([[x - 0.19, 1 + k * 0.2], [x + 0.19, 1 + k * 0.2]], 0.012, 0.012, 1), STEEL))
    })
    // the roof: ribs, two flat machines, on the middle car what takes the current
    coat(0.3, () => {
      for (const v of [11.4, 12.6]) f.add(band([[-HALF + 0.12, v], [HALF - 0.12, v]], 0.022, 0.012, 1), PEARL)
      for (const x of i === 1 ? [-1.5] : [-1.35, 1.2]) { f.soft(1.15, 0.17, 1.02, 0.07, 0xc9d1db, x, 3.22, 0); f.soft(1.0, 0.03, 0.86, 0.01, 0x9aa5b2, x, 3.31, 0); each(7, (k) => f.box(0.05, 0.012, 0.74, DARK, x - 0.39 + k * 0.13, 3.33, 0)); for (const k of both) f.rod(0.17, 0.17, 0.012, DARK, x + k * 0.0, 3.335, k * 0.19) }
    })
    if (i === 1) {
      coat(0.6, () => { for (const k of both) f.plate([[-0.85, 0], [0.85, 0], [0.6, 0.3], [-0.6, 0.3]], 0.05, WHITE, 0.95, 3.12, k * 0.66, -k * 0.18, 0, 0, 0.012) }) // the walls that keep it quiet
      coat(0.8, () => { for (const [x, z] of [[0.6, 0.3], [0.6, -0.3], [1.3, 0.3], [1.3, -0.3]]) each(3, (k) => f.rod(0.045 - k * 0.006, 0.055 - k * 0.006, 0.035, 0x8a5a48, x, 3.23 + k * 0.045, z)); f.box(0.9, 0.035, 0.66, STEEL, 0.95, 3.36, 0); f.tube([[1.3, 3.38, 0], [0.62, 3.47, 0]], 0.028, STEEL); f.tube([[0.62, 3.47, 0], [1.25, 3.56, 0]], 0.02, STEEL); for (const x of [1.2, 1.31]) f.rod(0.014, 0.014, 0.9, DARK, x, 3.575, 0, H); for (const k of both) f.tube([[1.2, 3.575, k * 0.45], [1.255, 3.53, k * 0.53], [1.31, 3.575, k * 0.45]], 0.012, DARK) })
    }
    under(f, coat)
    if (i !== 0) bellows(f, coat, 1); else nose(f, coat, 1); if (i !== 2) bellows(f, coat, -1); else nose(f, coat, -1)
  }
  function under (f, coat) {
    coat(0, () => { f.box(2 * HALF, 0.12, 1.9, DARK, 0, 0.72, 0); f.box(1.5, 0.36, 1.7, 0x1c212b, 0, 0.5, 0); for (const u of both) f.box(0.5, 0.3, 1.6, 0x1c212b, u * 2.5, 0.52, 0) })
    for (const u of both) { const X = u * BOGIE; coat(0.4, () => {
      for (const s of both) { for (const k of both) { f.lathe([[0.02, -0.03], [0.09, -0.035], [0.1, -0.012], [0.19, -0.012], [0.21, -0.04], [0.27, -0.04], [0.275, 0.03], [0.29, 0.045], [0.24, 0.05], [0.2, 0.03], [0.08, 0.04], [0, 0.04]], STEEL, X + s * 0.36, 0.42, k * 0.63, -k * H); f.soft(0.17, 0.17, 0.12, 0.04, GREY, X + s * 0.36, 0.42, k * 0.86); f.rod(0.05, 0.05, 0.02, GOLD, X + s * 0.36, 0.42, k * 0.925, H) } f.rod(0.045, 0.045, 1.5, GREY, X + s * 0.36, 0.42, 0, H) }
      for (const k of both) { f.plate([[-0.56, 0.02], [-0.4, 0.11], [-0.16, 0], [0.16, 0], [0.4, 0.11], [0.56, 0.02], [0.4, -0.02], [0.18, -0.12], [-0.18, -0.12], [-0.4, -0.02]], 0.09, GREY, X, 0.53, k * 0.85, 0, 0, 0, 0.015); f.lathe([[0.1, 0], [0.13, 0.03], [0.11, 0.06], [0.13, 0.09], [0.1, 0.12]], BLACK, X, 0.53, k * 0.86); f.tube([[X - 0.44, 0.63, k * 0.96], [X + 0.02, 0.66, k * 0.96]], 0.02, STEEL) }
      f.box(0.3, 0.12, 1.5, GREY, X, 0.5, 0)
    }) }
  }
  const bellows = (f, coat, u) => { coat(0, () => each(4, (i) => { const x = u * (HALF + 0.012 + i * 0.024); const g = i % 2 ? 0.03 : 0; for (const [w, h, y, z] of [[1.5 - g, 0.14, 2.86 - g / 2, 0], [1.5 - g, 0.12, 0.8 + g / 2, 0]]) f.box(0.024, h, w, i % 2 ? 0x1a1e27 : 0x2f3643, x, y, z); for (const k of both) f.box(0.024, 2.1, 0.16, i % 2 ? 0x1a1e27 : 0x2f3643, x, 1.83, k * (0.68 - g / 2)) })); coat(0.4, () => f.add(new THREE.PlaneGeometry(0.001, 0.001), WHITE)) } // the bellows

  // The nose, u 1: at the end towards Kyoto
  function nose (f, coat, u) {
    const xs = steps(0, 1, 34).map((s) => u * (HALF + LONG * (1 - (1 - s) ** 1.75))); const T = (x) => (abs(x) - HALF) / LONG; const up = (x) => 9 - 4.1 * smooth(0.06, 0.8, T(x)) ** 1.1; const at = (t) => u * (HALF + LONG * t)
    const L = 4.86; const off = (t) => 0.004 + 0.01 * smooth(0.7, 0.95, t)
    coat(0.4, () => { const p = []; const q = []; const index = []; xs.forEach((x, i) => { const c = hull(x, 0); for (const k of [1, 0, -1]) { p.push(c[0], c[1] - 0.05 * (k === 0), c[2] * k); q.push(0, -1, 0) } if (i) for (const j of [0, 1]) { const a = i * 3 + j; index.push(a, a - 3, a + 1, a - 3, a - 2, a + 1) } }); f.add(geometry(p, q, index), PEARL) }) // its belly
    coat(0.62, () => {
      f.add(grid(xs, steps(0, 1, 10), null, 0, both, (x, k) => k * L), WHITE); f.add(grid(xs, steps(0, 1, 8), null, 0, both, (x, k) => mix(L, up(x), k)), NAVY); f.add(grid(xs, steps(0, 1, 18), null, 0, both, (x, k) => mix(up(x), 14, k)), WHITE)
      f.add(band(steps(0, 0.93, 30).map((t) => [at(t), L]), [0.026, 0.012], 0.009, 1), GOLD); f.egg(0.05, 0.1, 0.07, WHITE, at(0.985), 0.62, 0); f.add(band(steps(0, 0.8, 24).map((t) => [at(t), up(at(t)) + 0.1]), [0.012, 0.03], 0.004, 1), GOLD)
    })
    // the driver's windows: one dark sheet with thin posts, wipers; the little window at the side
    coat(1, () => { f.add(grid(steps(0.16, 0.45, 12).map(at), steps(0, 1, 10), null, 0.007, both, (x, k) => mix(11.1 + 0.5 * smooth(0.3, 0.45, T(x)) + 0.35 * (1 - smooth(0.16, 0.24, T(x))), 14, k)), BLACK); f.add(grid(steps(0.045, 0.15, 4).map(at), steps(9.5, 10.6, 4), null, 0.006), BLACK) })
    coat(0.5, () => {
      f.add(band(steps(0.16, 0.45, 12).map((t) => [at(t), 11.1 + 0.5 * smooth(0.3, 0.45, t) + 0.35 * (1 - smooth(0.16, 0.24, t))]), 0.026, 0.011, 1), STEEL); for (const t of [0.16, 0.45]) f.add(band(steps(t === 0.16 ? 11.45 : 11.6, 14, 8).map((v) => [at(t), v]), 0.024, 0.011, 1), STEEL); f.add(band(steps(0.17, 0.44, 8).map((t) => [at(t), 12.75]), 0.018, 0.011, 1), DARK)
      f.add(band(oval(at(0.045), at(0.15), 9.5, 10.6, u * 0.04, 0.2), 0.022, 0.01, 1, both, true), STEEL); for (const k of [13.7]) f.add(band([[at(0.455), k], [at(0.36), 12.2]], 0.016, 0.022, 6), BLACK)
      // the lid over the coupling, its split, a door for the driver with a step and a rail, seams
      f.add(band(steps(1.2, 14, 26).map((v) => [at(0.865), v]), 0.01, 0.014, 2), 0x9aa4b2); f.add(band(oval(at(0.03), at(0.2), 2.3, 10.9, u * 0.05, 0.4), 0.009, 0.0045, 3, both, true), 0x9aa4b2); f.add(band(steps(0, 0.86, 12).map((t) => [at(t), 1.9]), 0.008, 0.004, 2), 0xaeb7c4)
      for (const k of both) { f.tube([[at(0.235), 1.25, k * 1.3], [at(0.235), 1.95, k * 1.285]], 0.012, STEEL); f.box(0.16, 0.03, 0.05, DARK, at(0.12), 0.56, k * 1.2) }
    })
    // what holds the lamps: a slim dark blade sweeping back from the tip
    coat(1, () => f.add(grid(steps(0.56, 0.88, 14).map(at), steps(-1, 1, 4), null, 0.007, both, (x, k) => { const t = T(x); const s = (t - 0.56) / 0.32; return 7.2 - 0.6 * s + k * 0.95 * (sin(PI * s ** 0.8) ** 0.7 + 0.03) }), BLACK))
    coat(0, () => { f.box(1.5, 0.3, 1.7, 0x1c212b, at(0.32), 0.52, 0); f.add(new THREE.SphereGeometry(1, 18, 10, 0, PI), DARK, at(0.7), 0.33, 0, 0, u > 0 ? H : -H, 0, { scale: [0.72, 0.09, 0.6] }) }) // the plough under it
  }
  const LED = [0.62, 0.68, 0.74, 0.8]; const lampAt = (u, t, k) => { const x = u * (HALF + LONG * t); const s = (t - 0.56) / 0.32; const v = 7.2 - 0.6 * s; const p = hull(x, v); const o = normal(x, v); return [p.map((q, i) => (q + o[i] * 0.014) * (i === 2 ? k : 1)), v, x] }
  M.eyes = (f, u, tint, white) => f.as('glow', () => { for (const k of both) { if (white) for (const t of LED.slice(1)) { const [p] = lampAt(u, t, k); f.egg(0.07, 0.034, 0.03, tint, ...p) } f.add(band([[u * (HALF + LONG * 0.585), 7.2], [u * (HALF + LONG * 0.86), 6.15]], white ? 0.018 : 0.05, 0.016, 8, [k]), tint) } })

  // ----- the leaf of a door, its middle where it stands shut (0, 0, 1.235) -----
  M.leaf = (f, coat) => {
    const put = (g) => { g.translate(-S.DOOR, 0, -1.235); return g }; const xs = [DOORS[0], S.DOOR - 0.15, S.DOOR + 0.15, DOORS[1]]; const vs = steps(3, 10, 14); const hole = (x, v) => abs(x - S.DOOR) < 0.15 && v > 7 && v < 9
    coat(0.62, () => { f.add(put(grid(xs, vs, (x, v) => v < 5 || v > 9, -0.03, [1])), WHITE); f.add(put(grid(xs, vs, (x, v) => v > 5 && v < 9 && !hole(x, v), -0.03, [1])), NAVY); f.add(put(band([[DOORS[0], 4.86], [DOORS[1], 4.86]], 0.026, -0.026, 1, [1])), GOLD); f.add(put(band([[DOORS[0], 9.14], [DOORS[1], 9.14]], 0.012, -0.026, 1, [1])), GOLD) })
    coat(0.4, () => { f.add(put(band(oval(S.DOOR - 0.145, S.DOOR + 0.145, 7.04, 8.96, 0.06, 0.2), 0.045, -0.022, 1, [1], true)), BLACK); f.add(put(band(oval(S.DOOR + 0.2, S.DOOR + 0.26, 5.6, 6.5, 0.025, 0.2), 0.012, -0.022, 1, [1], true)), STEEL) }); coat(0, () => f.add(put(grid(xs, vs, (x, v) => !hole(x, v), -0.075, [1])), CREAM))
  }

  // ----- inside -----
  function inside (f, coat, i) {
    const under = -0.075; const vs = VS.filter((v) => v >= 3)
    coat(0, () => {
      f.add(grid(XS, vs, (x, v) => !inWindow(x, v) && !inDoor(x, v) && v < 6, under), 0xe6dccb); f.add(grid(XS, vs, (x, v) => !inWindow(x, v) && !inDoor(x, v) && v > 6, under), CREAM); for (const v of [11.7, 12.9]) f.add(band([[-HALF + 0.08, v], [HALF - 0.08, v]], 0.03, under - 0.012, 1), WOOD)
      f.box(2 * HALF, 0.05, 2.42, 0x8d7b69, 0, F - 0.027, 0); f.box(2 * HALF - 0.1, 0.012, 0.44, CARPET, 0, F + 0.004, -0.23); for (const k of both) f.box(2 * HALF - 0.1, 0.014, 0.02, GOLD, 0, F + 0.005, -0.23 + k * 0.19); each(9, (s) => f.star(0.045, GOLD, -2.2 + s * 0.55, F + 0.011, -0.23 + (s % 2 ? 0.08 : -0.08), -H, 0, s)); each(18, (s) => f.box(0.012, 0.004, 1.9, 0x7a6857, -2.6 + s * 0.306, F, 0))
      for (const k of both) for (const r of S.ROWS) { // a deep frame, a blind half way down, hooks
        for (const u of both) f.box(0.03, 0.78, 0.07, 0xe6dccb, r + u * 0.4, 2.12, k * 1.135, -k * 0.105); f.box(0.83, 0.03, 0.07, 0xe6dccb, r, 2.5, k * 1.075); f.box(0.76, 0.16 + 0.05 * ((r > 0) + (k > 0)), 0.012, 0xf6efe0, r, 2.42 - 0.025 * ((r > 0) + (k > 0)), k * 1.085, -k * 0.105); f.box(0.76, 0.014, 0.022, PALE, r, 2.335 - 0.05 * ((r > 0) + (k > 0)), k * 1.095); f.ball(0.014, GOLD, r + 0.47, 2.2, k * 1.13); f.box(0.02, 0.05, 0.02, GOLD, r + 0.47, 2.18, k * 1.125) }
    })
    coat(0.35, () => { for (const k of both) { for (const r of S.ROWS) { f.soft(0.86, 0.035, 0.16, 0.012, WOOD, r, 1.71, k * 1.17) } f.box(2 * HALF - 1.1, 0.1, 0.02, WOOD, -0.46, 1.02, k * 1.195) } })
    // racks: rails, a shelf of glass, bags; a line of light under them and along the ceiling
    for (const k of both) {
      coat(0.7, () => { for (const z of [0.74, 0.86, 0.98]) f.rod(0.011, 0.011, 4.5, STEEL, -0.2, 2.62, k * z, 0, 0, H); for (const x of [-2.3, -1.08, 0, 1.08, 1.95]) { f.tube([[x, 2.52, k * 1.08], [x, 2.58, k * 0.9], [x, 2.66, k * 0.73]], 0.014, GOLD) } })
      coat(0.12, () => [[-1.9, 0.44, 0.22, 0x8a4a3a], [-1.3, 0.34, 0.17, 0x2f5a6a], [0.35, 0.5, 0.2, 0xb49a6a], [1.2, 0.36, 0.24, 0x3f4a5c], [1.62, 0.28, 0.16, 0x7a3a4a]].forEach(([x, w, h, c], n) => { if ((n + i + (k > 0 ? 1 : 0)) % 2) return; f.soft(w, h, 0.22, 0.05, c, x, 2.635 + h / 2, k * 0.84); f.tube([[x - 0.07, 2.63 + h, k * 0.84], [x, 2.67 + h, k * 0.84], [x + 0.07, 2.63 + h, k * 0.84]], 0.012, 0x3a2a24); for (const u of both) f.box(0.025, h * 0.98, 0.226, 0x3a2a24, x + u * w * 0.28, 2.635 + h / 2, k * 0.84) }))
    }
    // the walls at both ends with a glass door between them, a mirror, a rack of papers
    for (const u of both) { const x = u * (HALF - 0.04); coat(0, () => { for (const k of both) { const p = []; const q = []; const index = []; steps(3, 14, 22).forEach((v, i) => { const [y, z] = line(CUT, v); const out = max(0.02, z - 0.06); for (const w of [min(0.41, out), out]) { p.push(x, max(F, y - 0.03), k * w); q.push(-u, 0, 0) } if (i) { const a = i * 2; index.push(a, a - 2, a + 1, a - 2, a - 1, a + 1) } }); f.add(geometry(p, q, index), CREAM) } f.box(0.02, 0.5, 0.86, CREAM, x, 2.88, 0); for (const k of both) f.soft(0.02, 0.4, 0.32, 0.03, k * u > 0 ? 0xcfe0ee : 0xe9d9b8, x - u * 0.035, 2, k * 0.76) }); coat(0.5, () => { for (const k of both) { f.box(0.07, 2.1, 0.035, WOOD, x, F + 1.05, k * 0.41); f.box(0.07, 0.1, 0.7, WOOD, x, F + 0.12, k * 0.78) } f.box(0.07, 0.035, 0.86, WOOD, x, 2.64, 0) }); coat(0.2, () => each(3, (n) => f.box(0.02, 0.2, 0.14, [0x37509a, 0xc06a4a, 0x4a8a72][n], x - u * 0.05, 1.5 + (n % 2) * 0.02, 0.58 + n * 0.17 * (u > 0 ? 1 : 1)))) }
  }
  M.light = (f) => f.as('glow', () => { for (const k of both) { f.add(grid([-HALF + 0.12, HALF - 0.12], [12, 12.55], null, -0.088, [k]), 0xfff1d6); f.box(4.4, 0.012, 0.03, 0xffe2b0, -0.2, 2.55, k * 1.1) } })
  // two seats or one, looking to +x, turning round their own middle
  M.chair = (f, coat, zs) => {
    coat(0.4, () => { f.lathe([[0.17, 0], [0.16, 0.03], [0.07, 0.07], [0.06, 0.26], [0.13, 0.3]], GREY, 0, 0, 0); f.box(0.3, 0.05, zs.length > 1 ? 0.86 : 0.4, GREY, 0, 0.3, 0) })
    for (const z of zs) {
      coat(0.03, () => { f.soft(0.46, 0.13, 0.42, 0.055, BLUE, 0.02, 0.385, z); f.soft(0.4, 0.03, 0.34, 0.014, BLUE2, 0.03, 0.45, z); for (const k of both) f.tube([[-0.18, 0.45, z + k * 0.2], [0.05, 0.458, z + k * 0.2], [0.235, 0.42, z + k * 0.19]], 0.009, GOLD) })
      f.at(-0.21, 0.42, z, () => f.turn(0, 0, 0, 0, 0, 0.15, 1, () => {
        coat(0.03, () => { f.soft(0.11, 0.8, 0.42, 0.05, BLUE, 0, 0.37, 0); for (const k of both) f.soft(0.07, 0.5, 0.07, 0.03, BLUE, 0.05, 0.34, k * 0.17); each(3, (n) => f.soft(0.05, 0.12, 0.27, 0.022, BLUE2, 0.045, 0.16 + n * 0.135, 0)); for (const k of both) f.soft(0.09, 0.16, 0.05, 0.022, BLUE, 0.06, 0.55, k * 0.185); f.soft(0.05, 0.14, 0.28, 0.024, BLUE2, 0.055, 0.63, 0); f.soft(0.13, 0.15, 0.32, 0.03, LINEN, 0.006, 0.72, 0); f.box(0.137, 0.008, 0.325, GOLD, 0.006, 0.655, 0) })
        coat(0.4, () => { f.soft(0.018, 0.25, 0.32, 0.008, WOOD, -0.066, 0.42, 0); f.box(0.02, 0.012, 0.33, STEEL, -0.068, 0.55, 0); f.box(0.012, 0.035, 0.035, GOLD, -0.078, 0.535, 0) }); coat(0, () => { f.box(0.012, 0.16, 0.3, 0x24386c, -0.07, 0.17, 0); f.box(0.014, 0.1, 0.1, 0xf4efe2, -0.074, 0.22, 0.05) })
      }))
    }
    const e = zs.length > 1 ? 0.48 : 0.245; for (const z of zs.length > 1 ? [-e, 0, e] : [-e, e]) { coat(0.35, () => f.soft(0.38, 0.045, 0.05, 0.018, WOOD, 0.03, 0.63, z)); coat(0.05, () => f.soft(0.34, 0.24, 0.03, 0.02, 0x2a3f74, 0.01, 0.5, z)) }
  }

  // ----- as meshes -----
  let mats = null; let feel = null
  M.town = null
  const stuff = () => { if (mats) return mats; feel = { way: { value: 0 }, yaw: { value: 0 }, lamp: { value: 1 }, open: { value: 0 } }; M.town = feel.open; const pane = { transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }; mats = { skin: CarPaint.make('BRIGHT', {}, feel), cabin: CarPaint.make('CABIN', {}, feel), pane: CarPaint.make('PANE', pane, feel) }; return mats }
  M.body = (i) => { const m = stuff(); const g = new THREE.Group(); g.add(CarPaint.mesh(m.skin, (f, coat) => outside(f, coat, i)), CarPaint.mesh(m.cabin, (f, coat) => inside(f, coat, i))); const glass = CarPaint.mesh(m.pane, (f, coat) => coat(1, () => { for (const r of S.ROWS) f.add(grid([r - WIN, r + WIN], [SILL, 8, HEAD], null, -0.012), 0x9fb8cc) })); glass.renderOrder = 6; g.add(glass, Shapes.form((f) => { f.shade(1.1, 0, 0, 2.8); M.light(f) })); return g }
  M.part = (draw, kind = 'cabin') => CarPaint.mesh(stuff()[kind], draw)
  M.decal = (g) => { // what is written on the outside: [x, v, wide, high, where in the picture] → one mesh over both sides
    const p = []; const uv = []; for (const k of both) for (const [x, y, w, h, u0, v0, u1, v1] of g) { const z = 0.012 + hull(0, y < 2 ? 5.5 : y < 2.6 ? 8.6 : 10)[2]; const lean = y > 2.5 ? 0.05 : 0; const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2 * k, y + b * h / 2, k * (z - lean * b), a < 0 ? u0 : u1, b < 0 ? v0 : v1]); for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...c[i].slice(0, 3)); uv.push(c[i][3], c[i][4]) } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return q
  }
  return M
})()
window.BulletModel = BulletModel
