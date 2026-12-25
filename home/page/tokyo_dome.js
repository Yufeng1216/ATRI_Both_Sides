// The great dome beside the electric town (tokyo_sites.js: dome), after the real one: under a wide leaning skirt of glass panes the
// gates, above it a pale ring with its name in turquoise letters, and the white roof of cloth that the air holds up, tied down by
// twice fourteen cables that cross only in the middle. Before it a square with flags, tickets and popcorn. By night warm lamps
// shine behind the glass, a blue line runs round the ring, and violet light goes up at it from all round (shapes.js: 'flood' for
// the cloth, tokyo_glow.js for the ground, beams() for the light in the air). Its front is +z.
/* global THREE, Shapes */
'use strict'
const Dome = (() => {
  const { sin, cos, PI, abs, pow, atan2, floor } = Math
  const A = 6.9; const EAVE = 1.96; const RING = 3.62; const RIM = 4.2; const TOP = 2.35; const IN = 0.86 // half its width; how high the skirt's lower edge is, the ring, the cloth and what it rises above that; how far the skirt leans in
  const W = A - 0.42; const C = A - IN + 0.16; const GAP = 0.6; const HALF = 7 * GAP // the wall behind the pillars, the edge of the cloth, from cable to cable, and how far from the middle the last one lies
  const DARK = 0x3c3a52; const STEEL = 0x8d8ba4; const NAVY = 0x23204e; const GOLD = 0xffc94a; const TEAL = 0x19c9b4; const PALE = [0xbfc3cc, 0xe9ebef]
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
  const swell = (p) => { const q = abs(p) / GAP; return q < 7 ? pow(abs(sin(PI * p / GAP)), 0.6) : 1 }
  const cloth = (x, z) => { // how high the roof is there, with its cushions: small ones where the cables cross, long ones where they run side by side
    const u = Math.min(1, pow(pow(x, 4) + pow(z, 4), 0.25) / C); return RIM + TOP * pow(1 - pow(u, 2.2), 0.86) + 0.13 * swell((x + z) / Math.SQRT2) * swell((x - z) / Math.SQRT2) * Math.min(1, (1 - u) * 6)
  }
  const lean = (t) => [A + 0.32 - (IN + 0.3) * pow(t, 1.18), EAVE + (RING - EAVE) * t] // the skirt of glass, from its lower edge (0) to the ring (1)
  const COLS = 108; const ROWS = 7

  D.draw = (f) => {
    f.shade(A * 1.12)
    band(f, [[A + 0.28, 0], [A + 0.28, 0.12], [W - 0.1, 0.13]], 0xb9b4b6)
    // the ground floor: a wall of pale panels with dark glass, set back; a turquoise band above
    band(f, [[W - 0.12, 0.1], [W, EAVE]], [0xb4b3bd, 0xdfe0e6]); band(f, [[W + 0.03, 1.5], [W + 0.06, 1.52], [W + 0.06, 1.72], [W + 0.03, 1.74]], TEAL); band(f, [[W + 0.05, 1.76], [W + 0.065, 1.765], [W + 0.065, 1.8], [W + 0.05, 1.805]], 0x2f6fd0)
    for (const [k, [x, z, out]] of round(56, W, 0.5).entries()) {
      if (z > W - 1 && abs(x) < 3) continue; f.at(x, 0, z, out, () => { f.box(0.62, 1.2, 0.05, 0x4c4d66, 0, 0.78, 0); f.as('pane', () => f.box(0.54, 1.1, 0.03, k % 4 === 1 ? [0x8fa6c8, 0xdfeaff] : k % 7 === 3 ? 0x2b2f44 : [0xd9a45c, 0xffe6b4], 0, 0.78, 0.03)); f.box(0.02, 1.1, 0.03, 0x8f92aa, 0, 0.78, 0.05); f.box(0.56, 0.02, 0.03, 0x8f92aa, 0, 1.02, 0.05) })
    }
    for (const [x, z, out] of round(24, A + 0.02, 0.5)) f.at(x, 0, z, out, () => { // the pillars, with arms that take the skirt
      f.rod(0.11, 0.12, 1.5, PALE, 0, 0.87, 0); f.rod(0.16, 0.18, 0.1, 0xa3a5b2, 0, 0.17, 0); for (const s of [-1, 1]) for (const d of [-0.05, 0.2]) f.tube([[0, 1.6, 0], [s * 0.42, EAVE + 0.04, d]], 0.028, 0xeef0f4)
    })
    // the skirt: panes in rows, bars over them, a white edge below
    band(f, [[W, EAVE - 0.03], [A + 0.36, EAVE - 0.03], [A + 0.4, EAVE + 0.02], [A + 0.33, EAVE + 0.07]], 0xf4f5f8)
    for (let r = 0; r < ROWS; r++) band(f, [lean(r / ROWS), lean((r + 0.5) / ROWS), lean((r + 1) / ROWS)], [[0x8ea6bd, 0xb7cadb], [0x9db3c8, 0xc6d6e4]][r % 2])
    f.as('small', () => {
      const foot = round(COLS, A + 0.33); const head = round(COLS, lean(1)[0] + 0.01)
      foot.forEach(([x, z], i) => { const [a, b] = head[i]; const [m] = lean(0.5); const k = (m + 0.012 - lean(1)[0]) / (lean(0)[0] - lean(1)[0]); f.tube([[x, EAVE + 0.03, z], [a + (x - a) * k, lean(0.5)[1], b + (z - b) * k], [a, RING, b]], 0.014, 0xe3e9f0) })
      for (let r = 1; r < ROWS; r++) { const [a, y] = lean(r / ROWS); band(f, [[a + 0.004, y - 0.02], [a + 0.022, y], [a + 0.004, y + 0.02]], 0xe3e9f0) }
    })
    // the ring that holds the cloth, and the cloth: polar, close enough to show every cushion
    const [edge] = lean(1); band(f, [[edge - 0.02, RING - 0.03], [edge + 0.12, RING], [edge + 0.16, RIM - 0.12], [edge + 0.2, RIM - 0.08], [edge + 0.2, RIM - 0.01], [C - 0.02, RIM + 0.03]], [0xc4c7d0, 0xeceef2])
    letters(f, edge + 0.17)
    f.as('flood', () => {
      const n = 200; const m = 52; const at = []; const index = []
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, z] = side(i / n * 2 * PI, C * j / m); at.push(x, cloth(x, z), z) }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; const b = a + n + 1; if (j) index.push(a, a + 1, b); index.push(a + 1, b + 1, b) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); f.add(g, [0xe6e2f6, 0xfbfaff])
    })
    f.as('small', () => { // the cables, fourteen each way, and the clamps where they cross
      for (const way of [1, -1]) for (let k = -6.5; k <= 6.5; k++) {
        const off = k * GAP; const line = []; for (let t = -9; t <= 9; t += 0.2) { const x = (off + t) / Math.SQRT2; const z = way * (off - t) / Math.SQRT2; if (pow(pow(x, 4) + pow(z, 4), 0.25) < C - 0.02) line.push([x, cloth(x, z) + 0.01, z]) }
        if (line.length > 3) f.tube(line.filter((_, i) => i % 3 === 0 || i === line.length - 1), 0.013, 0x9c97b4)
      }
      for (let a = -5.5; a <= 5.5; a += 3) for (let b = -5.5; b <= 5.5; b += 3) { const x = (a + b) * GAP / Math.SQRT2; const z = (a - b) * GAP / Math.SQRT2; f.box(0.07, 0.03, 0.07, 0x6f6c86, x, cloth(x, z) + 0.02, z) }
    })
    f.rod(0.02, 0.03, 0.4, STEEL, 0, RIM + TOP + 0.2, 0); f.as('glow', () => f.ball(0.05, 0xff5a6a, 0, RIM + TOP + 0.42, 0))
    gate(f); f.at(-W, 0, 0, -PI / 2, () => door(f, '11')); f.at(W, 0, 0, PI / 2, () => door(f, '41')); f.at(0, 0, -W, PI, () => door(f, '25'))
    square(f)
    for (const [x, z, out] of lamps()) f.at(x, 0, z, out, () => { // the lights that shine up at it
      f.box(0.34, 0.06, 0.3, DARK, 0, 0.03, 0); for (const s of [-1, 1]) f.box(0.03, 0.2, 0.05, STEEL, s * 0.17, 0.15, 0); f.turn(0, 0.22, 0, -0.75, 0, 0, () => { f.box(0.28, 0.2, 0.16, 0x4a4866, 0, 0, 0); f.as('glow', () => f.box(0.23, 0.15, 0.02, 0xcda6ff, 0, 0, -0.085)) })
    })
  }
  const lamps = () => round(26, A + 1.05).filter(([x, z]) => !(z > A && abs(x) < 3))

  // its name, letter by letter along the ring: strokes on a grid 4 wide and 6 high
  const FONT = { T: [[0, 6, 4, 6], [2, 6, 2, 0]], O: [[1, 6, 3, 6], [3, 6, 4, 5], [4, 5, 4, 1], [4, 1, 3, 0], [3, 0, 1, 0], [1, 0, 0, 1], [0, 1, 0, 5], [0, 5, 1, 6]], K: [[0, 0, 0, 6], [4, 6, 0, 2.6], [1.4, 3.8, 4, 0]], Y: [[0, 6, 2, 3], [4, 6, 2, 3], [2, 3, 2, 0]], D: [[0, 0, 0, 6], [0, 6, 2.6, 6], [2.6, 6, 4, 4.6], [4, 4.6, 4, 1.4], [4, 1.4, 2.6, 0], [2.6, 0, 0, 0]], M: [[0, 0, 0, 6], [0, 6, 2, 2.4], [2, 2.4, 4, 6], [4, 6, 4, 0]], E: [[0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3.4, 3], [0, 0, 4, 0]] }
  function letters (f, r) {
    const u = 0.083; const name = 'TOKYO DOME'; name.split('').forEach((c, i) => {
      if (c === ' ') return; const x = (i - (name.length - 1) / 2) * 0.47; const z = pow(pow(r, 4) - pow(x, 4), 0.25); const out = Math.atan((x / z) ** 3)
      f.at(x, 3.66, z, out, () => { for (const [layer, w, d] of [['body', 0.085, 0.02], ['glow', 0.058, 0.05]]) f.as(layer, () => { for (const [a, b, p, q] of FONT[c]) { const l = Math.hypot(p - a, q - b) * u; f.turn(((a + p) / 2 - 2) * u, (b + q) / 2 * u, d, 0, 0, atan2(q - b, p - a), () => f.box(l + w * 0.8, w, 0.03, layer === 'glow' ? 0x2fe6cf : 0x0d7f78, 0, 0, 0)) } }) })
    })
  }

  function door (f, number) { // one of the lesser gates
    f.box(2.3, 0.07, 0.6, 0xf4f0f8, 0, 1.52, 0.3).box(2.3, 0.04, 0.58, TEAL, 0, 1.47, 0.3)
    for (const s of [-0.5, 0.5]) { f.box(0.92, 1.36, 0.06, DARK, s * 0.98, 0.76, 0.05); f.as('pane', () => f.box(0.82, 1.24, 0.03, [0xd9a45c, 0xffe9c2], s * 0.98, 0.76, 0.09)); f.box(0.03, 0.4, 0.05, 0xdedce8, s * 0.2, 0.76, 0.13) }
    f.box(0.56, 0.34, 0.06, NAVY, 0, 1.73, 0.4); f.sign({ t: number, at: [0, 1.73, 0.44], w: 0.5, h: 0.3, bg: '#23204e', fg: '#ffd45e' })
  }
  function gate (f) { // the main one, 22
    f.at(0, 0, W, () => {
      f.box(6.2, 0.06, 1.2, 0xe3dfe6, 0, 0.14, 0.45); f.box(6, 1.36, 0.08, 0x4c4d66, 0, 0.8, 0.02)
      for (let k = 0; k < 6; k++) { const x = (k - 2.5) * 0.95; f.rod(0.36, 0.36, 1.3, 0x5b5d78, x, 0.8, 0.08); f.as('pane', () => { for (const s of [-1, 1]) f.turn(x + s * 0.17, 0.78, 0.36, 0, s * 0.5, 0, () => f.box(0.32, 1.16, 0.03, [0xe0ad62, 0xfff0cf], 0, 0, 0)) }); f.box(0.03, 1.2, 0.05, 0xeceaf4, x, 0.78, 0.44); f.rod(0.4, 0.4, 0.08, 0xeef0f4, x, 1.46, 0.08) } // doors that turn: the air must stay inside
      f.box(1.5, 0.62, 0.1, 0x20222e, 0, 1.62, 0.5); f.as('glow', () => f.box(1.42, 0.02, 0.02, 0xbfe9ff, 0, 1.94, 0.55)); f.sign({ t: 'きょうの試合', at: [0, 1.76, 0.56], w: 1.4, h: 0.24, bg: '#12305c', fg: '#ffffff' }); f.sign({ t: '星組 × 月組', at: [0, 1.49, 0.56], w: 1.4, h: 0.28, bg: '#1d6fb8', fg: '#fff4c2' })
      for (const s of [-1, 1]) { f.box(0.62, 0.4, 0.05, 0xc8344a, s * 1.35, 1.68, 0.46); f.sign({ t: '22', at: [s * 1.35, 1.68, 0.49], w: 0.56, h: 0.34, bg: '#c8344a', fg: '#ffffff' }); f.box(1, 0.3, 0.05, 0xf4f5f8, s * 2.35, 1.66, 0.3); f.sign({ t: s < 0 ? '１塁側' : '３塁側', at: [s * 2.35, 1.66, 0.33], w: 0.94, h: 0.24, bg: '#f4f5f8', fg: '#23204e' }) }
      for (const s of [-1, 1]) f.at(s * 1.9, 0, 0.66, () => { f.rod(0.17, 0.17, 1.02, [0x1c2350, 0x35458f], 0, 0.86, 0); f.rod(0.175, 0.175, 0.05, GOLD, 0, 1.38, 0); f.rod(0.175, 0.175, 0.05, GOLD, 0, 0.36, 0); f.at(0, 1.08, 0.18, () => ball(f, 0.1)); f.sign({ t: s < 0 ? '星' : '月', at: [0, 0.72, 0.19], w: 0.24, h: 0.26, bg: '#27336f', fg: '#ffd45e' }); f.rod(0.12, 0.12, 0.6, PALE, 0, 1.66, 0) }) // banners round the two pillars in front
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
    const wash = lamps().map(([x, z, out]) => cone([x - sin(out) * 0.1, 0.3, z - cos(out) * 0.1], [x - sin(out) * 1.9, 5.8, z - cos(out) * 1.9], 0.1, 0.95, [0.13, 0.05, 0.3])); const all = [mesh(wash)]
    const tall = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => { const h = new THREE.Group(); h.position.set(x * 6.4, 0.3, z * 6.4); h.add(mesh([cone([0, 0, 0], [0, 15, 0], 0.08, 0.6, [0.13, 0.06, 0.27])])); all.push(h); return h })
    // the lamps behind the glass, row by row, and the blue line round the ring
    const dye = (q, [r, green, blue]) => { const l = q.toNonIndexed(); const c = new Float32Array(l.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) { c[i] = r; c[i + 1] = green; c[i + 2] = blue } l.setAttribute('color', new THREE.BufferAttribute(c, 3)); return l }
    const bits = []; const foot = round(COLS / 2, lean(0)[0], 0.25); const head = round(COLS / 2, lean(1)[0], 0.25); const foot2 = round(COLS / 2, lean(0)[0], 0.75); const head2 = round(COLS / 2, lean(1)[0], 0.75)
    foot.forEach((spot, i) => { for (let r = 0; r < ROWS; r++) { let [x, z, out] = spot; const [a, y] = lean((r + 0.5) / ROWS); if (r % 2) [x, z, out] = foot2[i]; const h = r % 2 ? head2[i] : head[i]; const k = (a - lean(1)[0]) / (lean(0)[0] - lean(1)[0]); const px = h[0] + (x - h[0]) * k + sin(out) * 0.06; const pz = h[1] + (z - h[1]) * k + cos(out) * 0.06; const cool = (i * 7 + r * 3) % 23 === 0
      for (const [size, col] of [[0.045, cool ? [0.7, 0.85, 1] : [1, 0.74, 0.36]], [0.17, cool ? [0.2, 0.28, 0.38] : [0.5, 0.27, 0.07]]]) { // each a point with a glow that fades
        const q = dye(new THREE.CircleGeometry(size, 10).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.55)).applyMatrix4(new THREE.Matrix4().makeRotationY(out)).translate(px, y + 0.02, pz), col); if (size > 0.1) { const c = q.attributes.color; for (let n = 0; n < c.count; n++) if (n % 3 < 2) c.setXYZ(n, 0, 0, 0) } bits.push(q)
      } } })
    for (const [rad, col] of [[0.022, [0.12, 0.36, 1]], [0.075, [0.03, 0.1, 0.34]]]) { const e = lean(1)[0] + 0.21; bits.push(dye(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(round(72, e).map(([x, z]) => new THREE.Vector3(x, RIM - 0.045, z)), true), 144, rad, 5, true), col)) }
    all.push(mesh(bits)); g.add(...all); g.userData.passes = true
    return (t) => { const night = Shapes.night.value; g.visible = night > 0.04; if (!g.visible) return; mat.color.setScalar(night); tall.forEach((h, i) => { h.rotation.set(0.24 * sin(t * 0.13 + i * PI / 2), 0, 0.24 * cos(t * 0.11 + i * PI / 2)) }) }
  }
  const mesh = (parts) => { const n = parts.reduce((s, q) => s + q.attributes.position.count, 0); const g = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'color']) { const to = new Float32Array(n * 3); let i = 0; for (const q of parts) { to.set(q.attributes[name].array, i); i += q.attributes[name].array.length } g.setAttribute(name, new THREE.BufferAttribute(to, 3)) } const m = new THREE.Mesh(g, mat); m.renderOrder = 7; return m }
  D.pools = () => round(18, A + 1.3).map(([x, z]) => [x, z]) // where violet lies on the ground
  return D
})()
if (typeof module !== 'undefined') module.exports = Dome; else window.Dome = Dome
