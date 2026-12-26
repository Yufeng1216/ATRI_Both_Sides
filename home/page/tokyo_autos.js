// The cars of Tokyo's traffic, after what really drives there: the tall indigo cab, the box-shaped kei car, a wedge of a hybrid, a long
// black saloon, the red post van, a light truck, the city bus. Each is one skin drawn over a few profiles (how high, how wide, from nose
// to tail), with the wheel arches cut out of it. Two of each: `fine` for the street before you, and one with a tenth of the corners
// for further off, over the same profiles, so that nobody sees the change (tokyo_traffic.js picks by how far it is).
// What a corner belongs to is told by `part`: see the shader there; 10 is the paint, another colour for every car.
/* global THREE, Shapes */
'use strict'
const Autos = (() => {
  const { PI, sin, cos, sqrt, abs, max, min } = Math; const WHEEL = 0.211; const ARCH = 0.262
  const INK = 0x111728; const TYRE = 0x0b0e16; const RIM = 0xb4c0cb; const TRIM = 0x232a38; const GLASS = 0x46647e; const CHROME = 0x9fb0bf; const WHITE = 0xe8eef4
  // [z, y] from tail to nose, in half lengths for z. low: the edge of the body; high: roof and screens; wide: half the width; glass: where the roof is a screen; posts: [z, thick]
  const wide = (w, a = 0.8, b = 0.84) => [[-1, w * b], [-0.965, w * 0.93], [-0.86, w], [0.8, w], [0.94, w * 0.92], [1, w * a]]
  const KINDS = {
    taxi: { l: 1.29, w: 0.5, axles: [-0.62, 0.66], paint: 0x35447f, low: [[-1, 0.56], [-0.975, 0.72], [0.38, 0.72], [0.6, 0.69], [0.86, 0.63], [0.96, 0.56], [1, 0.44]], high: [[-0.955, 0.72], [-0.9, 1.1], [-0.84, 1.24], [-0.4, 1.285], [0.05, 1.26], [0.17, 1.2], [0.56, 0.7]], screens: [[-0.955, -0.86], [0.12, 0.56]], posts: [[-0.84, 0.05], [-0.36, 0.035], [0.13, 0.03]], doors: [-0.36, 0.14] },
    kei: { l: 1.05, w: 0.45, axles: [-0.7, 0.71], paint: 0xcfe0e2, low: [[-1, 0.6], [-0.985, 0.76], [0.5, 0.75], [0.72, 0.72], [0.93, 0.66], [0.98, 0.58], [1, 0.45]], high: [[-0.975, 0.76], [-0.95, 1.25], [-0.9, 1.36], [-0.3, 1.385], [0.32, 1.36], [0.4, 1.31], [0.68, 0.73]], screens: [[-0.975, -0.92], [0.37, 0.68]], posts: [[-0.9, 0.045], [-0.34, 0.035], [0.26, 0.035]], doors: [-0.34, 0.27] },
    family: { l: 1.19, w: 0.5, axles: [-0.61, 0.65], paint: 0xd6dce0, low: [[-1, 0.5], [-0.975, 0.7], [-0.9, 0.745], [-0.2, 0.69], [0.36, 0.66], [0.62, 0.62], [0.88, 0.54], [0.97, 0.47], [1, 0.38]], high: [[-0.93, 0.74], [-0.7, 0.92], [-0.36, 1.04], [-0.02, 1.075], [0.1, 1.05], [0.6, 0.63]], screens: [[-0.93, -0.5], [0.05, 0.6]], posts: [[-0.55, 0.06], [-0.16, 0.03]], doors: [-0.17, 0.26] },
    limo: { l: 1.54, w: 0.52, axles: [-0.6, 0.65], paint: 0x343a49, low: [[-1, 0.52], [-0.985, 0.67], [-0.94, 0.7], [-0.58, 0.72], [0.34, 0.69], [0.52, 0.67], [0.86, 0.61], [0.965, 0.55], [1, 0.43]], high: [[-0.68, 0.71], [-0.4, 0.98], [-0.26, 1.05], [-0.02, 1.075], [0.12, 1.045], [0.49, 0.68]], screens: [[-0.68, -0.33], [0.07, 0.49]], posts: [[-0.42, 0.06], [-0.07, 0.03]], doors: [-0.09, 0.24] },
    post: { l: 1.09, w: 0.45, axles: [-0.62, 0.68], paint: 0xd92f33, low: [[-1, 0.6], [-0.985, 0.78], [0.6, 0.76], [0.8, 0.72], [0.95, 0.64], [1, 0.45]], high: [[-0.975, 0.78], [-0.95, 1.3], [-0.9, 1.4], [0.36, 1.4], [0.46, 1.34], [0.8, 0.73]], screens: [[-0.975, -0.92], [0.43, 0.8]], posts: [[-0.9, 0.05], [0.33, 0.04]], doors: [0.33], van: 0.3 },
    truck: { l: 1.45, w: 0.5, axles: [-0.62, 0.62], paint: 0x3f7f98, back: 0.2, low: [[0.2, 0.74], [0.9, 0.74], [0.975, 0.68], [1, 0.45]], high: [[0.2, 0.74], [0.215, 1.34], [0.26, 1.4], [0.66, 1.39], [0.75, 1.33], [0.96, 0.73]], screens: [[0.72, 0.96]], posts: [[0.25, 0.07], [0.7, 0.03]], doors: [0.31] },
    bus: { l: 1.98, w: 0.54, axles: [-0.52, 0.64], paint: 0x3f68a8, low: [[-1, 0.7], [-0.99, 0.82], [0.96, 0.8], [0.99, 0.72], [1, 0.45]], high: [[-0.985, 0.82], [-0.975, 1.56], [-0.94, 1.66], [0.9, 1.68], [0.94, 1.62], [0.985, 0.8]], screens: [[-0.985, -0.955], [0.92, 0.985]], posts: [[-0.86, 0.12], [-0.56, 0.02], [-0.27, 0.02], [0.02, 0.02], [0.31, 0.02], [0.6, 0.02], [0.86, 0.03]], doors: [0.62, 0.84] }
  }
  const at = (list, z) => { if (z <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (z <= list[i][0]) { const [a, y0] = list[i - 1]; const [b, y1] = list[i]; return y0 + (y1 - y0) * (z - a) / (b - a) } return list[list.length - 1][1] }

  function model (kind, fine = true) {
    const K = KINDS[kind]; const { l, w } = K; const f = new Shapes.Form(); const tags = []; let flag = 0
    const mark = (n) => { while (tags.length < f.parts.body.length) tags.push(flag); flag = n }
    const b = f.box.bind(f); const soft = (x, y, z, r, ...a) => (fine ? f.soft(x, y, z, r, ...a) : f.box(x, y, z, ...a)); const back = K.back === undefined ? -1 : K.back; const plan = K.back === undefined ? wide(w, /bus|truck/.test(kind) ? 0.93 : 0.8, /bus|kei|post/.test(kind) ? 0.93 : 0.84) : [[back, w], [0.9, w], [1, w * 0.93]]
    // a skin: rings of points from one side over the top to the other, coloured patch by patch: hue(z, row) -> [colour, part]
    const skin = (zs, ring, hue) => {
      const half = zs.map(ring); const rows = half[0].length; const n = rows * 2; const pos = []; const index = []; const of = []
      half.forEach((r, i) => { for (const [x, y] of r) pos.push(-x, y, zs[i] * l); for (const [x, y] of [...r].reverse()) pos.push(x, y, zs[i] * l) })
      for (let i = 1; i < zs.length; i++) for (let j = 0; j < n - 1; j++) { const p = (i - 1) * n + j; index.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); of.push([(zs[i] + zs[i - 1]) / 2, min(j, n - 2 - j)]) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); const N = g.attributes.normal; const sets = new Map()
      of.forEach(([z, j], k) => { const c = hue(z, j); if (!c) return; const key = c.join(); if (!sets.has(key)) sets.set(key, { c, p: [], n: [] }); const s = sets.get(key); for (let q = k * 6; q < k * 6 + 6; q++) { const v = index[q]; s.p.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); s.n.push(N.getX(v), N.getY(v), N.getZ(v)) } })
      for (const { c, p, n } of sets.values()) { mark(c[1]); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); f.add(h, c[0]) } mark(0)
      for (const [i, s] of [[0, -1], [zs.length - 1, 1]]) { const r = half[i]; const p = []; const all = [...r.map(([x, y]) => [-x, y]), ...[...r].reverse()]; for (let j = 2; j < all.length; j++) for (const q of s > 0 ? [0, j, j - 1] : [0, j - 1, j]) p.push(all[q][0], all[q][1], zs[i] * l); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.computeVertexNormals(); const c = hue(zs[i], 1); mark(c[1]); f.add(h, c[0]); mark(0) }
    }
    const cuts = (from, to, many, more) => [...new Set([from, to, ...Array.from({ length: many }, (_, i) => from + (to - from) * (i + 1) / (many + 1)), ...more].filter((z) => z >= from && z <= to).map((z) => +z.toFixed(4)))].sort((p, q) => p - q)
    const coat = [K.paint, 10]; const sill = kind === 'bus' ? 0.2 : 0.21
    const under = (z) => K.axles.reduce((y, a) => { const d = abs(z - a) * l; return d < ARCH ? max(y, WHEEL + sqrt(ARCH * ARCH - d * d)) : y }, sill)
    const arches = K.axles.flatMap((a) => (fine ? [-1, -0.97, -0.85, -0.65, -0.35, 0, 0.35, 0.65, 0.85, 0.97, 1] : [-1, -0.7, 0, 0.7, 1]).map((k) => a + k * ARCH / l))
    skin(cuts(back, 1, fine ? 8 : 0, [...K.low.map((q) => q[0]), ...plan.map((q) => q[0]), ...arches]), (z) => {
      const y1 = at(K.low, z); const y0 = min(under(z), y1 - 0.08); const x = at(plan, z); const y = (k) => max(y0 + 0.01 * k, sill + (y1 - sill) * k); return [[x * (y0 > sill + 0.01 ? 0.998 : 0.95), y0], [x, y(0.1)], [x * 1.004, y(0.62)], [x * 0.975, y(0.87)], [x * 0.9, y1], [x * 0.45, y1 + 0.012]]
    }, (z, j) => (j === 0 && z > -0.93 && z < 0.93 ? [TRIM, 0] : coat))
    const [h0, h1] = [K.high[0][0], K.high[K.high.length - 1][0]]
    skin(cuts(h0, h1, fine ? 6 : 1, [...K.high.map((q) => q[0]), ...K.screens.flat(), ...K.posts.flatMap(([z, t]) => [z - t / 2, z + t / 2])]), (z) => {
      const y0 = at(K.low, z) - 0.02; const y1 = max(at(K.high, z), y0 + 0.004); const h = y1 - y0; const x = at(plan, z) * 0.93; const tip = kind === 'bus' ? 0.03 : 0.13; const k = min(1, h / 0.35); return [[x, y0], [x - tip * 0.42 * k, y0 + h * 0.55], [x - tip * 0.8 * k, y0 + h * 0.86], [x - (tip + 0.05) * k, y1 - 0.012 * k], [x * 0.4, y1 + 0.014 * k]]
    }, (z, j) => { const screen = K.screens.some(([p, q]) => z > p && z < q); if (j >= 3) return screen ? [GLASS, 0] : kind === 'post' || kind === 'bus' ? [WHITE, 0] : coat; if (j === 2) return coat; if (K.van !== undefined && z < K.van) return coat; return K.posts.some(([p, t]) => abs(z - p) < t / 2) ? (kind === 'bus' || kind === 'truck' ? coat : [INK, 0]) : [GLASS, 0] })
    if (fine) for (const [p, q] of K.screens) { const z = (p + q) / 2; const y = at(K.high, z); const rise = Math.atan2(at(K.high, q) - at(K.high, p), (q - p) * l); if (abs(rise) < 1.2 && q > 0) f.turn(0, y + 0.024, z * l, -rise, 0, 0, () => { b(0.42, 0.008, 0.014, INK, -0.12, 0, 0.12, 0, 0.12); b(0.3, 0.008, 0.014, INK, 0.2, 0, 0.12, 0, 0.12); b(0.12, 0.012, 0.05, INK, 0, 0, -(q - p) * l * 0.36) }) } // wipers, the eye behind the mirror

    // under it, and the wheels in their arches
    b(w * 1.62, 0.3, l * (1 - back) * 0.94, TYRE, 0, 0.36, l * (1 + back) / 2)
    for (const e of [0, 1]) {
      const z = K.axles[e] * l; mark(e ? 1 : -1)
      for (const s of [-1, 1]) {
        const x = s * (w - 0.075); const disc = (r, d, c, dx, n) => f.add(new THREE.CylinderGeometry(r, r, d, n), c, x + s * dx, WHEEL, z, 0, 0, PI / 2)
        disc(WHEEL, 0.14, TYRE, 0, fine ? 24 : 9); disc(0.142, 0.02, fine ? 0x3a4250 : RIM, 0.064, fine ? 20 : 8)
        if (fine) { f.ring(0.142, 0.011, RIM, x + s * 0.073, WHEEL, z, 0, PI / 2); disc(0.03, 0.03, RIM, 0.068, 8); const many = kind === 'bus' || kind === 'truck' ? 8 : kind === 'limo' ? 10 : 5; for (let j = 0; j < many; j++) { const a = j * 2 * PI / many; b(0.018, 0.125, many > 5 ? 0.026 : 0.044, RIM, x + s * 0.073, WHEEL + 0.078 * cos(a), z + 0.078 * sin(a), a) } }
      }
      mark(0); if (fine) for (const s of [-1, 1]) f.ring(ARCH, 0.012, TRIM, s * (w - 0.004), WHEEL, z, 0, PI / 2, 0, PI)
    }

    // lamps, plates, the face
    const deck = kind === 'truck'; const nose = l; const tail = deck ? l : l; const lamp = kind === 'bus' || deck ? 0.5 : kind === 'family' ? 0.475 : 0.545; const X = at(plan, 0.97)
    for (const s of [-1, 1]) {
      mark(2); soft(kind === 'kei' || kind === 'post' ? 0.12 : 0.17, kind === 'kei' ? 0.115 : 0.07, 0.07, 0.025, 0xfff4d2, s * (X - 0.1), lamp, nose - (kind === 'bus' || deck ? 0.018 : 0.032), 0, s * (kind === 'bus' || deck ? 0.06 : 0.34))
      mark(3); if (!deck) kind === 'taxi' || kind === 'kei' || kind === 'post' || kind === 'bus' ? soft(0.07, 0.24, 0.05, 0.02, 0xf02a3a, s * (X - 0.02), 0.66, -tail + 0.02, 0, -s * 0.3) : soft(0.27, 0.06, 0.06, 0.02, 0xf02a3a, s * (X - 0.13), 0.6, -tail + 0.012, 0, -s * 0.2); else b(0.14, 0.05, 0.04, 0xf02a3a, s * 0.36, 0.4, -l - 0.005)
      mark(4 * s); b(0.06, 0.03, 0.05, 0xff9a2e, s * (X - 0.03), lamp - 0.075, nose - 0.05, 0, s * 0.5); b(0.05, 0.035, 0.05, 0xff9a2e, s * (deck ? 0.26 : X - 0.03), deck ? 0.4 : 0.5, -tail + 0.02); mark(0)
      if (!fine) continue
      const y = at(K.low, 0.4); const mz = (kind === 'truck' ? 0.86 : kind === 'bus' ? 0.97 : (h1 + K.screens[K.screens.length - 1][0]) / 2) * l; mark(10); soft(0.11, 0.085, 0.07, 0.025, K.paint, s * (w + 0.075), y + 0.075, mz); mark(0); b(0.085, 0.06, 0.008, CHROME, s * (w + 0.075), y + 0.077, mz - 0.037); b(0.07, 0.02, 0.03, INK, s * (w + 0.01), y + 0.04, mz)
      for (const [i, d] of K.doors.entries()) { const z = d * l; const top = at(K.low, d) * 0.9; b(0.006, top - 0.27, 0.011, INK, s * (w + 0.0005), (top + 0.27) / 2, z); if (kind !== 'bus') b(0.018, 0.02, 0.1, kind === 'limo' ? CHROME : K.paint, s * (w + 0.006), top - 0.055, z + (K.van !== undefined || i ? -0.13 : -0.1)) }
      if (kind === 'limo' || kind === 'taxi') b(0.01, 0.012, (h1 - h0) * l * 0.66, CHROME, s * w * 0.945, at(K.low, 0) + 0.008, (h0 + h1) / 2 * l)
      if (kind === 'taxi') b(0.008, 0.05, l * 0.95, 0xd9b04a, s * (w + 0.002), 0.5, -0.05)
      if (kind === 'post') b(0.008, 0.05, l * 0.9, WHITE, s * (w + 0.002), 0.62, -0.2)
      if (kind === 'bus') { b(0.012, 0.14, l * 1.6, 0x63d5cc, s * (w + 0.002), 0.6, 0) }
      if (kind === 'bus') for (let j = 0; j < 6; j++) { mark(9); b(0.014, 0.05, 0.44, 0xffc573, s * (w - 0.055), 1.5, (j - 2.55) * 0.585); mark(0) }
    }
    // the mouth: what one knows them by
    if (kind === 'taxi') { b(0.62, 0.1, 0.03, INK, 0, 0.44, nose - 0.006); for (let j = 0; fine && j < 3; j++) b(0.6, 0.01, 0.02, CHROME, 0, 0.41 + j * 0.03, nose + 0.006) } else if (kind === 'limo') { b(0.5, 0.15, 0.03, INK, 0, 0.42, nose - 0.004); if (fine) { for (let j = 0; j < 9; j++) b(0.01, 0.14, 0.02, CHROME, (j - 4) * 0.055, 0.42, nose + 0.008); b(0.52, 0.014, 0.03, CHROME, 0, 0.5, nose) } } else if (kind === 'family') { b(0.64, 0.09, 0.03, INK, 0, 0.29, nose - 0.012); b(0.3, 0.02, 0.02, INK, 0, 0.4, nose - 0.002) } else if (kind === 'bus') { b(0.6, 0.05, 0.02, INK, 0, 0.36, nose); mark(2); b(0.6, 0.12, 0.02, 0xffcb60, 0, 1.52, nose - 0.075, -0.16); mark(0) } else b(0.44, 0.07, 0.03, INK, 0, kind === 'truck' ? 0.36 : 0.4, nose - 0.004)
    for (const s of [1, -1]) { if (deck && s < 0) b(0.9, 0.07, 0.04, INK, 0, 0.3, -l + 0.02); else soft(X * 1.9, 0.075, 0.07, 0.03, TRIM, 0, 0.245, s * (l - 0.026)); mark(kind === 'taxi' ? 7 : 8); const y = s > 0 || deck ? 0.3 : 0.42; const q = (x, h) => [s * x, h, s * (l + (s < 0 && !deck ? 0.012 : 0.022))]; const p = [q(-0.11, y), q(0.11, y), q(0.11, y + 0.09), q(0.11, y + 0.09), q(-0.11, y + 0.09), q(-0.11, y)]; const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); h.computeVertexNormals(); f.add(h, WHITE); mark(0) }
    if (fine && !deck) { b(0.36, 0.016, 0.02, CHROME, 0, 0.545, -l - 0.002); const z = kind === 'limo' || kind === 'family' ? h0 + 0.02 : K.screens[0][1]; mark(3); if (kind !== 'bus') b(0.2, 0.02, 0.03, 0xff2939, 0, at(K.high, z) + (z > h0 + 0.03 ? -0.02 : 0.03), z * l - 0.012); mark(0) }
    if (kind === 'taxi') { mark(2); soft(0.27, 0.1, 0.12, 0.04, 0xffe89a, 0, 1.345, 0.05); mark(6); const y = at(K.low, 0.5); const p = [[0.34, y + 0.05], [0.1, y + 0.05], [0.1, y + 0.13], [0.1, y + 0.13], [0.34, y + 0.13], [0.34, y + 0.05]].map(([x, h]) => [x, h, 0.575 * l - (h - y) * 0.75 + 0.012]); const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p.reverse().flat(), 3)); h.computeVertexNormals(); f.add(h, 0xff3341); mark(0) }
    if (kind === 'bus') { soft(0.76, 0.13, 1.1, 0.05, 0xc4ccd4, 0, 1.73, -0.5) }
    if (deck) { b(0.62, 0.1, 1.9, TRIM, 0, 0.42, -0.48); soft(1.08, 1.16, 1.68, 0.03, WHITE, 0, 1.08, -0.6); if (fine) { for (const s of [-1, 1]) { b(0.01, 0.1, 1.6, 0x3f7f98, s * 0.545, 0.92, -0.6); b(0.03, 1.1, 0.03, CHROME, s * 0.3, 1.08, -1.45); b(0.05, 0.16, 0.7, TRIM, s * 0.46, 0.4, -0.2); b(0.14, 0.16, 0.02, TYRE, s * 0.42, 0.22, -1.16) } b(0.012, 1.08, 0.012, INK, 0, 1.08, -1.442) } }
    mark(0); const floor = (j) => [sin(j * PI / 8) * w * 1.17, 0.016, cos(j * PI / 8) * l * 1.015]; for (let j = 0; j < 16; j++) { const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.016, 0, ...floor(j), ...floor(j + 1)], 3)); h.computeVertexNormals(); f.add(h, 0x363348) } mark(0)

    const g = f.meshes()[0].geometry; const ids = []; const uv = []; const signs = [[1, 0], [0, 0], [0, 1], [0, 1], [1, 1], [1, 0]]
    f.parts.body.forEach((p, i) => { const t = tags[i]; for (let j = 0; j < p.attributes.position.count; j++) { ids.push(t); const q = t === 6 ? signs[(5 - j + 6) % 6] : signs[j]; uv.push(...(t >= 6 && t <= 8 ? [t === 6 ? q[0] : 1 - q[0], q[1]] : [0, 0])) } })
    g.setAttribute('part', new THREE.Float32BufferAttribute(ids, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.userData.axles = K.axles.map((z) => z * l); return g
  }
  // what colours they come in, the commonest first
  const COATS = { family: [0xe9edf0, 0xaeb6bd, 0x3a3f4a, 0x4a6aa0, 0xa8404a, 0xe9edf0, 0x59616b], kei: [0xf0efe8, 0xc9dfe0, 0xe6cfa8, 0x9fb79a, 0xe9b7b4, 0x4a5a72], limo: [0x343a49, 0x343a49, 0xdfe3e6, 0x3c4a70], truck: [0x3f7f98, 0xe9edf0, 0x37507c] }
  const coat = (kind, n) => { const all = COATS[kind]; return new THREE.Color(all ? all[(n * 5 + 1) % all.length] : KINDS[kind] ? KINDS[kind].paint : 0xffffff) }
  return { model, coat, has: (kind) => !!KINDS[kind] }
})()
window.Autos = Autos
