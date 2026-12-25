// Your own little car: a black electric family car with a round back, as one sees them all over Tokyo. No maker's name on it. It looks
// to -z, the ground is y = 0, the seat at the wheel is on the right as in Japan. The whole skin is one sum, body(z, v): lamps, seams and
// trims are cut out of it and lie on it. What it is made of: car_paint.js; what holds its roof up, and its wing: car_frame.js; what is
// inside: car_cabin.js.
// The parts that move or light up are handed out with it.
/* global CarCabin, CarFrame, CarPaint, THREE, POSES, Shapes */
'use strict'
const CarModel = (() => {
  const C = { SIZE: Drive.SIZE, SEAT: [0.27, 0.06, 0.2], YOU: 0.85, LIFT: 0.07, EYE: [0.27, 1.06, 0.14] }; const { sin, cos, PI, min, max, abs, sqrt, hypot, sign, floor } = Math; const H = PI / 2
  const PAINT = 0x20232a; const BLACK = 0x171920; const TRIM = 0x2c2f38; const RUBBER = 0x282a32; const STEEL = 0x9aa3ad; const DARK = 0x2b2f37; const CHROME = 0xc4ccd6
  const WHEEL = 0.232; const FRONT = -0.925; const BACK = 0.925; const ARCH = 0.274
  const mix = (a, b, k) => a + (b - a) * k; const soft = (a, b, x) => { const k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
  const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
  // a smooth line through the rows of a table, by its first column
  const along = (table, z) => {
    let i = 0; while (i < table.length - 2 && z > table[i + 1][0]) i++; const at = (n) => table[min(table.length - 1, max(0, n))]; const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; const h = b[0] - a[0]; const k = min(1, max(0, (z - a[0]) / h))
    return a.slice(1).map((y0, j) => { const y1 = b[j + 1]; const m0 = p === a ? (y1 - y0) / h : (y1 - p[j + 1]) / (b[0] - p[0]); const m1 = q === b ? (y1 - y0) / h : (q[j + 1] - y0) / (q[0] - a[0]); const k2 = k * k; const k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * y0 + (k3 - 2 * k2 + k) * h * m0 + (3 * k2 - 2 * k3) * y1 + (k3 - k2) * h * m1 })
  }
  // z: half as wide as; how high the sill, the shoulder, the lid (bonnet, tail) in its middle
  const SIDE = [[-1.5, 0.63, 0.215, 0.475, 0.5], [-1.46, 0.63, 0.2, 0.535, 0.565], [-1.38, 0.632, 0.185, 0.592, 0.628], [-1.2, 0.634, 0.175, 0.65, 0.693], [-0.92, 0.634, 0.17, 0.705, 0.748], [-0.62, 0.62, 0.165, 0.737, 0.78], [0.2, 0.618, 0.165, 0.77, 0.8], [0.92, 0.642, 0.17, 0.805, 0.845], [1.24, 0.638, 0.185, 0.824, 0.868], [1.4, 0.634, 0.205, 0.838, 0.89], [1.455, 0.632, 0.215, 0.815, 0.866], [1.5, 0.63, 0.23, 0.74, 0.765]]
  const FLANK = [[0, 0.905], [0.07, 0.95], [0.2, 0.963], [0.38, 0.966], [0.56, 0.984], [0.7, 1], [0.8, 0.998], [0.9, 0.975], [1, 0.925]] // how far out it is at each height
  const LID = [[0, 1, 0], [0.14, 0.93, 0.4], [0.32, 0.8, 0.68], [0.6, 0.5, 0.9], [1, 0, 1]]
  const round = (z) => { const t = z < 0 ? max(0, (-z - 0.93) / 0.571) : max(0, (z - 1.02) / 0.481); return (1 - t ** 2.9) ** (1 / 2.9) } // its corners, seen from above
  const sill = (z) => { const low = along(SIDE, z)[1]; for (const w of [FRONT, BACK]) { const d = abs(z - w); if (d < ARCH) return max(low, WHEEL + sqrt(ARCH * ARCH - d * d)) } return low } // lifted over the wheels
  // v: 0 its lower edge, 1 the shoulder, 2 the middle of the lid
  function body (z, v) {
    const [wide, low, belt, high] = along(SIDE, z); const k = round(z); let x; let y
    if (v <= 1) { y = mix(sill(z), belt, v); x = wide * k * along(FLANK, max(0, (y - low) / (belt - low)))[0] } else { const [a, b] = along(LID, v - 1); x = wide * k * 0.925 * a; y = mix(belt, high, b) }
    const nose = soft(-1.0, -1.5, z); const tail = soft(1.1, 1.5, z); const lean = nose * 0.1 * ((y - 0.4) / 0.25) ** 2 - tail * (0.07 * max(0, (y - 0.5) / 0.3) ** 1.5 + 0.09 * max(0, (0.36 - y) / 0.16) ** 2)
    return [x, y, z + lean]
  }
  const ROOF = [[-0.8, 0.768, 0.52], [-0.6, 0.905, 0.485], [-0.36, 1.075, 0.45], [-0.12, 1.2, 0.425], [0.14, 1.256, 0.418], [0.42, 1.25, 0.412], [0.78, 1.196, 0.408], [1.08, 1.076, 0.425], [1.37, 0.898, 0.47]] // z: how high, how wide it is up there
  const PANE = (z) => { const [wide, , belt] = along(SIDE, z); const top = wide * 0.925 * round(z + 0.1 * soft(1.02, 1.4, z)); const [high, w0] = along(ROOF, z); const w = min(w0, top * 0.98); /* round the corners of the tail as the body below it */ const h = max(0.004, high - belt); return [[0, top - 0.004, belt], [1, mix(top, w, 0.4), belt + h * 0.42], [2, mix(top, w, 0.83), belt + h * 0.8], [3, w * 0.88, belt + h * 0.945], [4, w * 0.5, high - 0.006], [5, 0, high]] }
  // u: 0 the sill of the windows, 3 the edge of the roof, 5 its middle
  const glass = (z, u) => { const [x, y] = along(PANE(z), u); return [x, y, z] }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; const unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
  const out = (on, z, v) => { const e = 0.004; const top = on === body ? 2 : 5; const n = unit(cross(less(on(z, min(top, v + e)), on(z, max(0, v - e))), less(on(min(1.4995, z + e), v), on(max(-1.4995, z - e), v)))); const p = on(z, v); return n[0] * p[0] + n[1] * (p[1] - 0.45) + n[2] * p[2] * 0.3 < 0 ? n.map((q) => -q) : n } // which way it looks there
  // a piece of the skin: at(i 0…1, j 0…1) → [z, v], lifted off it a little
  function sheet (on, at, n, m, lift = 0, sides = [1, -1]) {
    const p = []; const q = []; const index = []
    for (const s of sides) { const from = p.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [z, v] = at(i / n, j / m); const o = out(on, z, v); const c = on(z, v); p.push((c[0] + o[0] * lift) * s, c[1] + o[1] * lift, c[2] + o[2] * lift); q.push(o[0] * s, o[1], o[2]) } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = from + i * (m + 1) + j; const b = a + m + 1; index.push(a, b, a + 1, a + 1, b, b + 1) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(index); return g
  }
  // a band of one width along [[z, v], ...] on the skin: seams, trims, posts
  function band (on, points, wide, lift = 0.003, more = 5, sides = [1, -1]) {
    const line = []; for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < more; k++) line.push([0, 1].map((j) => mix(points[i][j], points[i + 1][j], k / more))); line.push(points[points.length - 1])
    const p = []; const q = []; const index = []; const c = line.map(([z, v]) => on(z, v)); const o = line.map(([z, v]) => out(on, z, v)); const w = (i) => (Array.isArray(wide) ? mix(wide[0], wide[1], i / (line.length - 1)) : wide) / 2
    for (const s of sides) { const from = p.length / 3; line.forEach((_, i) => { const t = unit(less(c[min(line.length - 1, i + 1)], c[max(0, i - 1)])); const r = unit(cross(o[i], t)); for (const k of [-1, 0, 1]) { p.push((c[i][0] + r[0] * w(i) * k + o[i][0] * lift) * s, c[i][1] + r[1] * w(i) * k + o[i][1] * lift, c[i][2] + r[2] * w(i) * k + o[i][2] * lift); q.push(o[i][0] * s, o[i][1], o[i][2]) } }); for (let i = 0; i < line.length - 1; i++) for (const j of [0, 1]) { const a = from + i * 3 + j; index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(index); return g
  }
  const byHeight = (list) => list.map(([z, y]) => { const s = sill(z); return [z, min(1, max(0, (y - s) / (along(SIDE, z)[2] - s)))] })

  // at the wheel: legs stretched out, both hands on it. (YOU: a hand's breadth smaller in there, or your hair would be through the roof)
  C.turned = 0
  // your eyes in there: the glass is clear from inside, and one looks through it; from outside it is dark and smooth
  C.inside = (parts, on, night = 0) => { for (const [m, a, b] of [[parts.glass, 0.05, 0.4], [parts.roof, 0.3, 1]]) { m.material.opacity = on ? a : b; m.material.depthWrite = !on } CarPaint.clear.value = on ? 1 : 0; CarPaint.lamp.value = on ? night : 0.25 * night }
  // beside you: up on the cushion, the legs stretched into the room before it, both feet on the floor
  POSES.car = (h) => { h.root.position.y = 0.4 - h.hip; h.root.rotation.x = 0.1; h.lleg.rotation.set(1.62, 0, 0.02); h.rleg.rotation.set(1.62, 0, -0.02); h.lknee.rotation.x = h.rknee.rotation.x = -0.62; h.larm.rotation.set(0.62, 0, 0.1); h.rarm.rotation.set(0.62, 0, -0.1) }
  POSES.drive = (h) => {
    const a = max(-0.5, min(0.5, C.turned * 0.4)); h.root.position.y = 0.3 - h.hip; h.root.rotation.x = 0.16; h.lleg.rotation.set(1.5, 0, 0.03); h.rleg.rotation.set(1.5, 0, -0.03); h.lknee.rotation.x = h.rknee.rotation.x = -0.3
    h.larm.rotation.set(1.05 - a, 0, -0.06); h.rarm.rotation.set(1.05 + a, 0, 0.06); h.head.rotation.x -= 0.08; h.head.rotation.y += a * 0.6
  }

  // ----- the skin and what lies on it -----
  function skin (f, coat) {
    const nose = steps(0, 0.98, 18).map((k) => -(0.93 + 0.571 * (1 - k ** 2.9) ** (1 / 2.9))); const tail = steps(0, 0.98, 18).map((k) => 1.02 + 0.481 * (1 - k ** 2.9) ** (1 / 2.9)).reverse() // evenly round the corners
    const lay = (list, v0, v1, m) => f.add(sheet(body, (i, j) => [list[min(list.length - 1, Math.round(i * (list.length - 1)))], mix(v0, v1, j)], list.length - 1, m), PAINT); const uniq = (list) => list.sort((p, q) => p - q).filter((z, i, l) => !i || z - l[i - 1] > 1e-5)
    const edges = (w) => { const all = []; for (let k = 0; k <= 22; k++) { const z = w - ARCH * cos(k * PI / 22); all.push(k === 0 ? z + 1e-4 : k === 22 ? z - 1e-4 : z) } return [w - ARCH - 1e-4, ...all, w + ARCH + 1e-4] }
    const zs = uniq([...nose.filter((z) => z < FRONT - ARCH - 0.01), ...edges(FRONT), ...steps(FRONT + ARCH + 0.02, BACK - ARCH - 0.02, 26), ...edges(BACK), ...tail.filter((z) => z > BACK + ARCH + 0.01)])
    coat(1, () => {
      lay(zs, 0, 1, 20); lay(uniq([...nose.filter((z) => z < -1.29), ...steps(-1.28, -0.68, 12)]), 1, 2, 12); lay(uniq([...steps(1.2, 1.36, 4), ...tail.filter((z) => z > 1.37)]), 1, 2, 12)
    })
    CarFrame.build(f, coat, { body, glass, out }) // what holds the roof up, and the small wing
    // seams: bonnet, doors, tail, the flap over the plug
    const seam = (points, on = body, wide = 0.0065) => f.add(band(on, points, wide, 0.0015, 7), 0x020203)
    coat(0, () => {
      seam(byHeight([[-0.5, 0.19], [-0.53, 0.35], [-0.55, 0.5], [-0.545, 0.74]])); seam(byHeight([[0.2, 0.18], [0.2, 0.77]])); seam([...byHeight([[0.55, 0.18], [0.575, 0.3], [0.63, 0.44], [0.73, 0.57], [0.85, 0.68], [0.885, 0.8]])]); seam([[-0.72, 1.06], [-1.0, 1.05], [-1.3, 1.06], [-1.385, 1.16], [-1.41, 1.5], [-1.415, 2]]); seam([[1.2, 1], [1.3, 1.01], [1.385, 1.0], [1.437, 0.86], [1.452, 0.6], [1.462, 0.46], [1.482, 0.42], [1.4992, 0.41]]); seam(byHeight([[-0.5, 0.215], [0.55, 0.215]]), body, 0.005)
      for (const [a, b] of [[[1.1, 0.62], [1.1, 0.75]], [[1.1, 0.75], [1.2, 0.75]], [[1.2, 0.75], [1.2, 0.62]], [[1.2, 0.62], [1.1, 0.62]]]) f.add(band(body, [a, b], 0.0045, 0.0015, 4, [-1]), 0x020203)
    })
    // lower down: plastic, round the wheels, under the doors, at both ends
    coat(0.22, () => {
      for (const w of [FRONT, BACK]) f.add(band(body, steps(-0.985, 0.985, 24).map((k) => [w + ARCH * sin(k * H), 0.03]), 0.036, 0.007, 1), TRIM)
      f.add(sheet(body, (i, j) => [mix(FRONT + ARCH + 0.012, BACK - ARCH - 0.012, i), mix(0, 0.105, j)], 26, 4, 0.006), TRIM); f.add(sheet(body, (i, j) => [mix(-1.4992, -1.215, sin(i * H) ** 1.6), mix(0, 0.13, j)], 16, 4, 0.006), TRIM); f.add(sheet(body, (i, j) => [mix(1.4992, 1.215, sin(i * H) ** 1.6), mix(0, 0.26, j)], 16, 5, 0.006), TRIM)
      f.box(1.02, 0.03, 2.2, 0x0b0c0f, 0, 0.17, 0)
    })
    // the mouth under the nose, a slot at each corner that leads air round the wheels
    coat(0.35, () => {
      const [, y, z] = body(-1.4992, 0.3); f.soft(0.5, 0.05, 0.03, 0.02, BLACK, 0, y - 0.025, z + 0.004); for (const k of [-0.012, 0.008]) f.box(0.46, 0.004, 0.006, 0x24272e, 0, y - 0.025 + k, z - 0.013)
      f.add(sheet(body, (i, j) => [mix(-1.45, -1.33, i), mix(mix(0.24, 0.2, i), mix(0.38, 0.5, i), j)], 8, 6, 0.004), BLACK); f.add(sheet(body, (i, j) => [mix(-1.488, -1.45, i), mix(0.235, 0.375, j)], 4, 4, 0.004), BLACK)
    })
    coat(0.8, () => { // door handles that lie flush, the little cameras, the mirrors
      for (const z of [0.045, 0.71]) { f.add(sheet(body, (i, j) => [mix(z, z + 0.15, i), mix(0.795, 0.835, j)], 6, 3, 0.0035), 0x20242c); f.add(sheet(body, (i, j) => [mix(z + 0.004, z + 0.05, i), mix(0.8, 0.83, j)], 3, 2, 0.005), 0x050608) }
      for (const s of [1, -1]) {
        f.tube([[s * 0.575, 0.78, -0.535], [s * 0.62, 0.795, -0.545], [s * 0.665, 0.818, -0.548]], 0.018, BLACK, 0.014)
        f.at(s * 0.715, 0.848, -0.545, s * 0.1, () => { const g = new THREE.SphereGeometry(1, 20, 14); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, sign(x) * abs(x) ** 0.72 * 0.083, sign(y) * abs(y) ** 0.7 * 0.05, z > 0 ? z * 0.012 : z * 0.05) } g.computeVertexNormals(); f.add(g, PAINT, 0, 0, 0) })
        f.at(s * 0.715, 0.848, -0.545, s * 0.1, () => { f.add(CarMirrors.frame(), BLACK, 0, 0, 0.004); coat(1.75, () => f.soft(...CarMirrors.SIZE, 0.006, 0.003, 0x7e8b9c, 0, 0, 0.0105)) }) // the glass lies deep in its frame
      }
      f.soft(0.06, 0.026, 0.02, 0.008, BLACK, 0, 0.62, body(1.4992, 0.72)[2] + 0.004)
      for (const [x, r] of [[0.13, -0.05], [-0.25, -0.02]]) f.tube([[x, 0.79, -0.775], [x - 0.17, 0.815, -0.765], [x - 0.34, 0.803, -0.77]], 0.006, 0x0a0b0d) // wipers, folded away
    })
    // housings of the lamps: black glass
    coat(0.5, () => { f.add(sheet(body, HEAD, 18, 8, 0.0035), 0x0a0c11); f.add(sheet(body, TAIL, 22, 7, 0.0035), 0x35070d) })
    coat(1.7, () => { for (const [i, j, r] of [[0.3, 0.45, 0.021], [0.5, 0.5, 0.018]]) { const [z, v] = HEAD(i, j); const p = body(z, v); const o = out(body, z, v); for (const s of [1, -1]) f.ball(r, 0xaebccb, (p[0] - o[0] * r * 0.55) * s, p[1] - o[1] * r * 0.55, p[2] - o[2] * r * 0.55) } })
    // plates, in a frame each
    coat(0.4, () => { const [, y, z] = PLATES[0]; f.soft(0.285, 0.145, 0.014, 0.006, 0x101217, 0, y, z + 0.006); const [, y2, z2] = PLATES[1]; f.soft(0.36, 0.17, 0.02, 0.009, 0x0c0d11, 0, y2 + 0.004, z2 - 0.013) })
    // inside the arches: dark, so that nobody looks through
    coat(0, () => { for (const w of [FRONT, BACK]) for (const s of [1, -1]) { f.add(new THREE.CylinderGeometry(ARCH + 0.004, ARCH + 0.004, 0.3, 26, 1, true, 0, PI).rotateZ(H), 0x060709, s * 0.47, WHEEL, w); f.add(new THREE.CircleGeometry(ARCH + 0.004, 26, 0, PI).rotateY(H), 0x060709, s * 0.325, WHEEL, w) } })
  }
  const HEAD = (i, j) => { const z = mix(-1.476, -1.13, i ** 0.85); const mid = mix(0.93, 1.0, i ** 0.7); const half = mix(0.07, 0.085, sin(min(1, i * 1.25) * PI)) * (1 - i ** 5) + 0.004; return [z, min(1.35, mid + mix(-half, half * 0.8, j))] } // from the nose back over the shoulder
  const TAIL = (i, j) => { const z = i < 0.55 ? mix(1.4965, 1.44, i / 0.55) : mix(1.44, 1.235, (i - 0.55) / 0.45); const half = mix(0.055, 0.085, min(1, i * 2)) * (1 - max(0, (i - 0.55) / 0.45) ** 3) + 0.003; return [z, mix(0.845, 0.87, i) + mix(-half, half, j)] }
  const PLATES = [[0, 0.325, body(-1.4992, 0.4)[2] - 0.012], [0, 0.5, body(1.4992, 0.5)[2] + 0.008]]

  // ----- a wheel: a tyre with a round shoulder, a deep rim, five pairs of spokes, the brake behind them -----
  function wheel (f, coat, s) {
    const ring = (list, c, n = 44) => f.add(new THREE.LatheGeometry(list.map(([r, x]) => new THREE.Vector2(r, x)), n).rotateZ(-H * s), c, 0, 0, 0)
    coat(0.06, () => { ring([[0.172, 0.062], [0.182, 0.074], [0.205, 0.079], [0.222, 0.072], [0.23, 0.058], [0.232, 0.04], [0.232, -0.04], [0.23, -0.058], [0.2, -0.076], [0.17, -0.066]], RUBBER); for (const x of [-0.028, 0, 0.028]) ring([[0.2328, x - 0.003], [0.2328, x + 0.003]], 0x060607); ring([[0.196, 0.0795], [0.199, 0.0802], [0.202, 0.0795]], 0x26282e) })
    coat(1.12, () => { ring([[0.176, 0.066], [0.181, 0.07], [0.178, 0.074], [0.17, 0.07], [0.163, 0.05], [0.158, -0.05]], STEEL); ring([[0.16, 0.052], [0.158, -0.055]], DARK) })
    coat(0.5, () => { ring([[0.03, -0.012], [0.128, -0.012], [0.13, -0.018], [0.128, -0.026]], 0x5d646d); ring([[0.03, -0.006], [0.062, -0.006], [0.066, -0.014]], 0x3a3f47); f.at(0, 0, 0, () => f.add(new THREE.TorusGeometry(0.105, 0.03, 8, 12, 1.05).rotateY(H), 0xb8923c, -0.018 * s, 0, 0, 0.9, 0, 0, { scale: [1.15, 1, 1] })) }) // disc and calliper
    const blade = (a, bend) => { // from the hub out to the rim, hollow towards the middle, thinner outside
      const p = []; const index = []; const n = 9; for (let i = 0; i <= n; i++) { const k = i / n; const r = mix(0.026, 0.168, k); const w = mix(0.017, 0.0105, k); const b = a + bend * k ** 1.5; const x = 0.034 + 0.034 * k ** 1.7; for (const [side, deep] of [[-1, -0.02], [-0.72, 0], [0.72, 0], [1, -0.02]]) p.push(s * (x + deep), r * cos(b) - side * w * sin(b), r * sin(b) + side * w * cos(b)) }
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const q = i * 4 + j; index.push(q, q + 4, q + 1, q + 1, q + 4, q + 5) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat
    }
    coat(1.2, () => { for (let k = 0; k < 5; k++) for (const q of [-1, 1]) f.add(blade(k * PI * 0.4 + q * 0.13, q * 0.1), q > 0 ? 0xaab3bd : 0x8d96a1); ring([[0, 0.046], [0.02, 0.046], [0.03, 0.04], [0.034, 0.026]], 0x3a3f47, 24); for (let k = 0; k < 5; k++) { const a = k * PI * 0.4 + 0.63; f.add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.01, 7).rotateZ(H), 0x15171b, s * 0.041, 0.024 * cos(a), 0.024 * sin(a)) } })
  }

  // what ties it to the street: the dark patch it stands on, as solid as everybody's in this town, a narrow paler rim round it, darkest where the tyres touch
  function shadow (g) {
    const patch = (w, h, r, much, y, x = 0, z = 0) => { const m = new THREE.Mesh(CarRear.card(w, h, r).rotateX(-H), new THREE.MeshBasicMaterial({ color: 0x15121f, transparent: true, opacity: much, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); m.userData.kind = 'shade'; m.renderOrder = y * 100; g.add(m) }
    patch(1.46, 3.12, 0.42, 0.3, 0.012); patch(1.26, 2.9, 0.36, 0.72, 0.016); for (const [x, z] of [[1, FRONT], [-1, FRONT], [1, BACK], [-1, BACK]]) patch(0.2, 0.26, 0.07, 0.85, 0.02, x * 0.548, z)
  }

  C.build = () => {
    const g = new THREE.Group(); const parts = { group: g, wheels: [], fronts: [] }
    const lacquer = CarPaint.make('', { opacity: 1 }); g.add(CarPaint.mesh(lacquer, skin)); shadow(g)
    // ----- glass: from the bonnet over your heads to the tail in one sweep; it lets through what is inside, and no ink -----
    const pane = (more) => CarPaint.make('PANE', { transparent: true, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...more })
    const sheets = (list) => (f, coat) => coat(1, () => { for (const [z0, z1, u0, u1, n, m] of list) f.add(sheet(glass, (i, j) => [mix(z0, z1, i), mix(u0, u1, j)], n, m), 0x0b1016) })
    parts.glass = CarPaint.mesh(pane({ opacity: 0.4 }), sheets([[-0.8, 1.12, 0, 3, 38, 10], [-0.8, -0.12, 3, 5, 14, 8], [0.8, 1.37, 3, 5, 12, 8]])); parts.roof = CarPaint.mesh(pane({ opacity: 1 }), sheets([[-0.12, 0.8, 3, 5, 16, 8]])); for (const m of [parts.glass, parts.roof]) { m.userData.kind = 'glass'; m.renderOrder = 6; g.add(m) }
    CarCabin.build(g, parts)
    for (const [x, z] of [[1, FRONT], [-1, FRONT], [1, BACK], [-1, BACK]]) { const w = CarPaint.mesh(lacquer, (f, coat) => wheel(f, coat, x)); const turn = new THREE.Group(); turn.position.set(x * 0.548, WHEEL, z); turn.add(w); g.add(turn); parts.wheels.push(w); if (z < 0) parts.fronts.push(turn) }
    // ----- lamps: lines of light under the glass -----
    const lamp = (color, fn) => { const m = Shapes.form((f) => f.as('glow', () => fn(f))).children[0]; m.material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, opacity: 0.8 }); g.add(m); return m }
    const white = 0xffffff; const strip = (f, on, i0, i1, j0, j1, n = 14, lift = 0.006, sides) => f.add(sheet(body, (i, j) => on(mix(i0, i1, i), mix(j0, j1, j)), n, 2, lift, sides), white)
    parts.shell = lamp(0x39414f, (f) => strip(f, HEAD, 0.25, 0.62, 0.2, 0.26)); parts.head = lamp(0xf4f8ff, (f) => { strip(f, HEAD, 0.04, 0.9, 0.78, 0.94, 18) })
    parts.tail = lamp(0x7d0f18, (f) => { strip(f, TAIL, 0.02, 0.93, 0.7, 0.9, 20); strip(f, TAIL, 0.02, 0.8, 0.1, 0.24, 20); strip(f, TAIL, 0.86, 0.92, 0.1, 0.9, 4) })
    const wink = (s) => lamp(0xffa02e, (f) => { strip(f, HEAD, 0.66, 0.9, 0.3, 0.48, 8, 0.006, [s]); strip(f, TAIL, 0.3, 0.72, 0.4, 0.56, 16, 0.009, [s]); f.at(s * 0.715, 0.848, -0.545, s * 0.1, () => f.box(0.07, 0.007, 0.006, white, s * 0.02, -0.004, -0.05)) }); parts.right = wink(1); parts.left = wink(-1)
    // ----- written things: the plate, and what is on the screen -----
    const written = (w, h, W, H1, draw, x, y, z, rx, ry, live) => { const c = document.createElement('canvas'); c.width = W; c.height = H1; const t = new THREE.CanvasTexture(c); t.anisotropy = 4; draw(c.getContext('2d'), W, H1); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), live ? new THREE.MeshBasicMaterial({ map: t, opacity: 0.92 }) : new THREE.MeshLambertMaterial({ map: t, emissive: 0x5a5a5a, emissiveMap: t, opacity: 0.8 })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); g.add(m); m.redraw = (fn) => { fn(c.getContext('2d'), W, H1); t.needsUpdate = true }; return m }
    const plate = (x, W, H1) => { x.fillStyle = '#f6f6f1'; x.fillRect(0, 0, W, H1); x.fillStyle = x.strokeStyle = '#14532f'; x.textAlign = 'center'; x.lineWidth = 5; x.strokeRect(8, 8, W - 16, H1 - 16); x.font = '600 68px "Yu Gothic", sans-serif'; x.fillText('練馬 330', W / 2, 88); x.font = '700 60px "Yu Gothic", sans-serif'; x.fillText('ひ', 60, 200); x.font = '700 132px "Arial Narrow", Arial, sans-serif'; x.fillText('10-17', W / 2 + 44, 224); for (const q of [100, 412]) { x.beginPath(); x.arc(q, 30, 9, 0, 7); x.fillStyle = '#9aa3ad'; x.fill() } }
    written(0.262, 0.128, 512, 256, plate, 0, PLATES[0][1], PLATES[0][2] - 0.002, 0, PI); written(0.262, 0.128, 512, 256, plate, 0, PLATES[1][1], PLATES[1][2] - 0.001, 0, 0)
    parts.screen = written(0.322, 0.182, 512, 288, (x, W, H1) => { x.fillStyle = '#0e1116'; x.fillRect(0, 0, W, H1) }, ...CarCabin.SCREEN, true); CarRear.build(g, 0.322, 0.182, CarCabin.SCREEN); CarMirrors.build(g); C.group = g
    // where the light comes from (car_lamps.js): both lamps, in its own measure
    const eye = body(-1.45, 0.95); C.LAMPS = [1, -1].map((s) => [s * eye[0], eye[1], eye[2] - 0.05])
    g.rotation.order = 'YXZ'; g.scale.setScalar(C.SIZE); Shapes.carry(g); return parts
  }
  return C
})()
window.CarModel = CarModel
