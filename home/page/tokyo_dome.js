// The great dome beside the electric town (tokyo_sites.js: dome): a white cushion of cloth held down by cables, on a ring wall with
// numbered gates; before it a square with flags, tickets and popcorn. By night violet light goes up at it from all round
// (shapes.js: 'flood' for the cloth, tokyo_glow.js for the ground, beams() for the light in the air). Its front is +z.
/* global THREE, Shapes */
'use strict'
const Dome = (() => {
  const { sin, cos, PI, abs, pow, atan2, floor } = Math
  const A = 6.9; const WALL = 2.6; const RIM = 3.15; const TOP = 2.95; const GRID = 1.15 // half its width, how high the wall, the ring and the cloth above it are; from cable to cable
  const VIOLET = 0xb78bff; const CONCRETE = 0xd6d0ca; const DARK = 0x3c3a52; const STEEL = 0x8d8ba4; const NAVY = 0x23204e; const GOLD = 0xffc94a
  const D = { SIZE: [7.35, 7.35, 11.2], A }
  const side = (a, r) => { const c = cos(a); const s = sin(a); const k = r * pow(pow(abs(c), 4) + pow(abs(s), 4), -0.25); return [c * k, s * k] } // a square with very round corners
  // spots all round, equally far apart: [x, z, which way is out]
  const round = (n, r, from = 0) => { const line = Array.from({ length: 720 }, (_, i) => side(i * PI / 360, r)); const upto = [0]; line.forEach((p, i) => { const q = line[(i + 1) % 720]; upto.push(upto[i] + Math.hypot(q[0] - p[0], q[1] - p[1])) })
    return Array.from({ length: n }, (_, k) => { const s = (k + from) / n * upto[720]; const i = upto.findIndex((u) => u > s) - 1; const p = line[i]; const q = line[(i + 1) % 720]; const t = (s - upto[i]) / (upto[i + 1] - upto[i]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, atan2(-(q[1] - p[1]), q[0] - p[0]) + PI] }) }
  // a band through loops of [half its width, height], one above the other
  const band = (f, loops, color, n = 112) => {
    const at = []; const index = []; for (const [r, y] of loops) for (let i = 0; i <= n; i++) { const [x, z] = side(i / n * 2 * PI, r); at.push(x, y, z) }
    for (let j = 0; j + 1 < loops.length; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; const b = a + n + 1; index.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); f.add(g, color)
  }
  const cloth = (x, z) => { // how high the roof is there, with its cushions between the cables
    const u = Math.min(1, pow(pow(x, 4) + pow(z, 4), 0.25) / (A + 0.12)); const puff = pow(abs(sin(PI * (x + z) / Math.SQRT2 / GRID)) * abs(sin(PI * (x - z) / Math.SQRT2 / GRID)), 0.6)
    return RIM + 0.05 + TOP * pow(1 - pow(u, 2.3), 0.92) + 0.15 * puff * Math.min(1, (1 - u) * 7)
  }

  D.draw = (f) => {
    f.shade(A * 1.12)
    band(f, [[A + 0.28, 0], [A + 0.28, 0.12], [A - 0.2, 0.13]], 0xb9b4b6)
    band(f, [[A - 0.34, 0.1], [A - 0.2, WALL]], [0xc4bdb8, CONCRETE]); band(f, [[A - 0.18, 1.02], [A - 0.08, 1.04], [A - 0.08, 1.2], [A - 0.16, 1.22]], 0xf0ece8)
    for (const [x, z, out] of round(60, A - 0.17)) f.at(x, 0, z, out, () => f.box(0.1, WALL - 0.1, 0.2, [0xb2aaa8, 0xe8e3de], 0, WALL / 2 + 0.05, 0).box(0.16, 0.12, 0.3, 0xf4f0ec, 0, WALL - 0.12, 0.05))
    for (const [k, [x, z, out]] of round(60, A - 0.2, 0.5).entries()) {
      const front = z > A - 1 && abs(x) < 2.7; f.at(x, 0, z, out, () => {
        f.box(0.62, 0.78, 0.04, 0x55536e, 0, 1.72, 0.02); f.as('pane', () => f.box(0.54, 0.7, 0.03, k % 4 === 1 ? [0x9fb6d8, 0xe9f2ff] : [0xd9a45c, 0xffe6b4], 0, 1.72, 0.045))
        if (!front) { f.box(0.6, 0.76, 0.05, k % 5 === 2 ? 0x6a5a9c : DARK, 0, 0.56, 0.02); for (const y of [0.32, 0.52, 0.72]) f.box(0.6, 0.02, 0.03, 0x6d6b86, 0, y, 0.05) }
      })
      if (k % 2) f.at(x, 0, z, out, () => f.as('glow', () => f.box(0.3, 0.05, 0.05, 0xd9bcff, 0, WALL - 0.04, 0.34)))
    }
    // the ring that holds the cloth, and the cloth: polar, close enough to show every cushion
    f.as('flood', () => {
      band(f, [[A - 0.1, WALL - 0.02], [A + 0.4, WALL + 0.14], [A + 0.46, WALL + 0.3], [A + 0.4, RIM + 0.02], [A + 0.08, RIM + 0.14]], [0xdccbf8, 0xf1e9ff])
      const n = 128; const m = 40; const at = []; const index = []
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, z] = side(i / n * 2 * PI, (A + 0.1) * j / m); at.push(x, cloth(x, z), z) }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; const b = a + n + 1; if (j) index.push(a, a + 1, b); index.push(a + 1, b + 1, b) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); f.add(g, [0xdccafa, 0xf0e8ff])
    })
    f.as('small', () => { // the cables, two ways across
      for (const way of [1, -1]) for (let k = -8; k <= 8; k++) {
        const off = k * GRID; const line = []; for (let t = -10; t <= 10; t += 0.25) { const x = (off + t) / Math.SQRT2; const z = way * (off - t) / Math.SQRT2; if (pow(pow(x, 4) + pow(z, 4), 0.25) < A + 0.02) line.push([x, cloth(x, z) + 0.012, z]) }
        if (line.length > 3) f.tube(line.filter((_, i) => i % 3 === 0 || i === line.length - 1), 0.02, 0xa998cc)
      }
    })
    f.rod(0.03, 0.05, 0.7, STEEL, 0, RIM + TOP + 0.3, 0); f.as('glow', () => f.ball(0.07, 0xff5a6a, 0, RIM + TOP + 0.7, 0))
    gate(f); f.at(-A - 0.05, 0, 0, -PI / 2, () => door(f, '11')); f.at(A + 0.05, 0, 0, PI / 2, () => door(f, '41')); f.at(0, 0, -A - 0.05, PI, () => door(f, '25'))
    square(f)
    for (const [x, z, out] of lamps()) f.at(x, 0, z, out, () => { // the lights that shine up at it
      f.box(0.34, 0.06, 0.3, DARK, 0, 0.03, 0); for (const s of [-1, 1]) f.box(0.03, 0.2, 0.05, STEEL, s * 0.17, 0.15, 0); f.turn(0, 0.22, 0, -0.75, 0, 0, () => { f.box(0.28, 0.2, 0.16, 0x4a4866, 0, 0, 0); f.as('glow', () => f.box(0.23, 0.15, 0.02, 0xcda6ff, 0, 0, -0.085)) })
    })
  }
  const lamps = () => round(26, A + 1.05).filter(([x, z]) => !(z > A && abs(x) < 3))

  function door (f, number) { // one of the lesser gates
    f.box(2.3, 0.1, 0.9, 0xf4f0f8, 0, 1.62, 0.35).box(2.3, 0.05, 0.86, VIOLET, 0, 1.55, 0.35); for (const s of [-1, 1]) f.rod(0.04, 0.04, 1.55, STEEL, s * 1.04, 0.78, 0.7)
    for (const s of [-0.5, 0.5]) { f.box(0.92, 1.36, 0.06, DARK, s * 0.98, 0.76, 0.05); f.as('pane', () => f.box(0.82, 1.24, 0.03, [0xd9a45c, 0xffe9c2], s * 0.98, 0.76, 0.09)); f.box(0.03, 0.4, 0.05, 0xdedce8, s * 0.2, 0.76, 0.13) }
    f.box(0.66, 0.56, 0.06, NAVY, 0, 1.98, 0.6); f.sign({ t: number, at: [0, 1.98, 0.64], w: 0.6, h: 0.5, bg: '#23204e', fg: '#ffd45e' })
  }
  function gate (f) { // the main one
    f.at(0, 0, A - 0.1, () => {
      f.box(5.9, 0.08, 1.7, 0xcfcad2, 0, 0.04, 0.85).box(5.5, 0.08, 1.4, 0xe3dfe6, 0, 0.11, 0.7)
      f.box(5.6, 2.1, 0.3, 0x55536e, 0, 1.15, 0.05); f.soft(6, 0.2, 1.9, 0.08, 0xf6f2fc, 0, 2.28, 0.86); f.as('glow', () => f.box(5.7, 0.04, 0.06, 0xd9bcff, 0, 2.18, 1.74)); f.box(5.8, 0.03, 1.7, 0xb8a8dc, 0, 2.165, 0.84)
      for (const s of [-1, 1]) for (const x of [2.72, 0.95]) { f.rod(0.085, 0.1, 2.05, [0xb9b4c6, 0xf2eff8], s * x, 1.15, 1.5); f.rod(0.14, 0.16, 0.1, STEEL, s * x, 0.19, 1.5) }
      for (let k = 0; k < 6; k++) { const x = (k - 2.5) * 0.9; f.box(0.8, 1.76, 0.06, DARK, x, 1.03, 0.22); f.as('pane', () => { for (const s of [-1, 1]) f.box(0.34, 1.62, 0.03, [0xe0ad62, 0xfff0cf], x + s * 0.185, 1.03, 0.26) }); for (const s of [-1, 1]) f.box(0.025, 0.46, 0.05, 0xeceaf4, x + s * 0.05, 1, 0.3)
        f.box(0.42, 0.2, 0.03, NAVY, x, 2.02, 0.26); f.sign({ t: String(20 + k), at: [x, 2.02, 0.285], w: 0.36, h: 0.17, bg: '#23204e', fg: '#ffd45e' }) }
      f.box(5.1, 0.82, 0.12, NAVY, 0, 2.84, 1.62).box(5.22, 0.05, 0.16, GOLD, 0, 3.27, 1.62).box(5.22, 0.05, 0.16, GOLD, 0, 2.42, 1.62)
      f.sign({ t: 'TOKYO DOME', at: [0.55, 2.84, 1.69], w: 3.7, h: 0.64, bg: '#23204e', fg: '#ffffff' }); f.at(-1.95, 2.84, 1.68, () => { ball(f, 0.3) })
    })
  }
  function ball (f, r) { // a baseball, with its seams
    f.ball(r, 0xfffaf2, 0, 0, 0); f.tube(Array.from({ length: 41 }, (_, i) => { const t = i * PI / 20; const k = r * 1.005; return [k * (0.7 * cos(t) + 0.3 * cos(3 * t)), k * (0.7 * sin(t) - 0.3 * sin(3 * t)), k * 0.9165 * sin(2 * t)] }), r * 0.04, 0xe0484a)
  }
  function square (f) {
    const stripes = [0x8c5fe0, 0xffffff]
    for (let k = 0; k < 7; k++) { const x = (k - 3) * 1.9; if (abs(x) < 1) continue; f.rod(0.03, 0.045, 3.1, [STEEL, 0xe6e4f0], x, 1.55, 9.1); f.ball(0.06, GOLD, x, 3.14, 9.1); f.plate([[0, 0], [0.82, -0.2], [0, -0.52]], 0.02, [0x8c5fe0, 0xffc94a, 0x4a86d8, 0xf08ab0][k % 4], x + 0.04, 3.02, 9.1); f.rod(0.11, 0.14, 0.12, DARK, x, 0.06, 9.1) }
    f.at(-4.6, 0, 9.9, 0.25, () => { // tickets
      f.shade(1); f.box(1.7, 1.75, 1.1, [0xe9e2f6, 0xffffff], 0, 0.88, 0).box(1.74, 0.28, 1.14, 0x8c5fe0, 0, 0.14, 0); f.soft(2, 0.16, 1.5, 0.06, NAVY, 0, 1.84, 0.08); f.as('pane', () => { for (const s of [-1, 1]) f.box(0.62, 0.62, 0.03, [0xe0ad62, 0xfff0cf], s * 0.4, 1.12, 0.565) }); f.box(1.6, 0.06, 0.24, 0xcfcad2, 0, 0.76, 0.66)
      f.box(1.56, 0.34, 0.06, NAVY, 0, 2.1, 0.6); f.sign({ t: '当日券', at: [0, 2.1, 0.64], w: 1.46, h: 0.29, bg: '#23204e', fg: '#ffd45e' }); for (const s of [-1, 1]) f.box(0.05, 0.02, 0.24, 0xe7b04a, s * 0.4, 0.8, 0.68)
    })
    f.at(4.5, 0, 9.9, -0.25, () => { // popcorn
      f.shade(0.9); f.box(1.3, 0.72, 0.8, [0xd23f5a, 0xf0647a], 0, 0.62, 0).box(1.36, 0.06, 0.86, 0xfff4e0, 0, 1, 0); for (const x of [-0.42, 0.42]) for (const s of [-1, 1]) { f.ring(0.2, 0.03, DARK, x, 0.21, s * 0.36); f.rod(0.03, 0.03, 0.06, GOLD, x, 0.21, s * 0.36, PI / 2) }
      f.as('glass', () => f.box(1.02, 0.66, 0.6, 0xdff0ff, 0, 1.36, 0)); for (let k = 0; k < 34; k++) f.ball(0.075, k % 3 ? 0xffefc0 : 0xffdc86, sin(k * 2.4) * 0.4, 1.08 + (k % 5) * 0.045, cos(k * 1.7) * 0.2); f.as('glow', () => f.box(0.8, 0.04, 0.3, 0xffd98a, 0, 1.66, 0))
      for (const x of [-0.58, 0.58]) for (const s of [-0.36, 0.36]) f.rod(0.022, 0.022, 0.86, GOLD, x, 1.44, s); for (let k = 0; k < 8; k++) f.turn((k - 3.5) * 0.2, 1.95, 0.1, 0.2, 0, 0, () => f.box(0.2, 0.05, 1.3, stripes[k % 2], 0, 0, 0)); f.sign({ t: 'POPCORN', at: [0, 0.64, 0.412], w: 1.1, h: 0.3, bg: '#fff4e0', fg: '#c22f4c' })
    })
    f.at(-1.9, 0, 10.4, () => { f.rod(0.5, 0.58, 0.34, [0xa8a3b0, 0xd6d2de], 0, 0.17, 0).rod(0.42, 0.42, 0.1, 0x8c5fe0, 0, 0.39, 0); f.at(0, 0.92, 0, 0.5, () => ball(f, 0.52)) }) // the great ball where people meet
    f.at(6.2, 0, 9.5, -0.35, () => { // what is on today
      for (const s of [-1, 1]) f.box(0.07, 1.9, 0.07, STEEL, s * 0.72, 0.95, 0); f.box(1.62, 1.02, 0.1, DARK, 0, 1.5, 0); f.as('glow', () => f.box(1.5, 0.03, 0.03, 0xd9bcff, 0, 2.03, 0.06))
      f.sign({ t: '本日の試合', at: [0, 1.82, 0.06], w: 1.46, h: 0.3, bg: '#15122e', fg: '#ffd45e' }); f.sign({ t: '星組 3 − 2 月組', at: [0, 1.48, 0.06], w: 1.46, h: 0.3, bg: '#15122e', fg: '#ffffff' }); f.sign({ t: '九回裏　満塁', at: [0, 1.17, 0.06], w: 1.46, h: 0.24, bg: '#15122e', fg: '#c9a4ff' })
    })
    for (const [s, z] of [[-1, 8.7], [-1, 10.9], [1, 11.2]]) f.at(s * 6.5, 0, z, () => { f.box(0.9, 0.32, 0.9, 0xbdb7c4, 0, 0.16, 0).box(0.78, 0.04, 0.78, 0x5d4a3c, 0, 0.33, 0); f.rod(0.06, 0.09, 1, [0x6b4f3a, 0x8a6a4c], 0, 0.8, 0); f.rock(0.62, 0.6, 0.62, [0x5b8f78, 0x9cc7a4], 0, 1.65, 0, { seed: floor(z + s), rough: 0.2 }) })
  }

  // ----- the light in the air: only at night -----
  let mat = null
  D.beams = (g) => {
    if (!mat) { mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }) }
    const a = new THREE.Vector3(); const b = new THREE.Vector3(); const up = new THREE.Vector3(0, 1, 0)
    const cone = (from, to, r0, r1, [r, green, blue]) => { // bright at the lamp, nothing at its end
      a.set(...from); b.set(...to); const l = a.distanceTo(b); const q = new THREE.CylinderGeometry(r1, r0, l, 10, 6, true).toNonIndexed(); const p = q.attributes.position; const c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = pow(1 - (p.getY(i) / l + 0.5), 1.5); c[i * 3] = r * k; c[i * 3 + 1] = green * k; c[i * 3 + 2] = blue * k }
      q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.applyMatrix4(new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(up, b.sub(a).normalize()), new THREE.Vector3(1, 1, 1))); return q
    }
    const wash = lamps().map(([x, z, out]) => cone([x - sin(out) * 0.1, 0.3, z - cos(out) * 0.1], [x - sin(out) * 2.6, 5.4, z - cos(out) * 2.6], 0.1, 0.95, [0.2, 0.08, 0.42])); const all = [mesh(wash)]
    const tall = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => { const h = new THREE.Group(); h.position.set(x * 6.4, 0.3, z * 6.4); h.add(mesh([cone([0, 0, 0], [0, 15, 0], 0.08, 0.6, [0.13, 0.06, 0.27])])); all.push(h); return h })
    g.add(...all); g.userData.passes = true
    return (t) => { const night = Shapes.night.value; g.visible = night > 0.04; if (!g.visible) return; mat.color.setScalar(night); tall.forEach((h, i) => { h.rotation.set(0.24 * sin(t * 0.13 + i * PI / 2), 0, 0.24 * cos(t * 0.11 + i * PI / 2)) }) }
  }
  const mesh = (parts) => { const n = parts.reduce((s, q) => s + q.attributes.position.count, 0); const g = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'color']) { const to = new Float32Array(n * 3); let i = 0; for (const q of parts) { to.set(q.attributes[name].array, i); i += q.attributes[name].array.length } g.setAttribute(name, new THREE.BufferAttribute(to, 3)) } const m = new THREE.Mesh(g, mat); m.renderOrder = 7; return m }
  D.pools = () => round(18, A + 1.3).map(([x, z]) => [x, z]) // where violet lies on the ground
  return D
})()
if (typeof module !== 'undefined') module.exports = Dome; else window.Dome = Dome
