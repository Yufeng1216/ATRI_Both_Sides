// Her cottage by the sea: white walls, a roof of blue scales, flowers at every window; inside a
// girl's room: shell bed, desk, vanity, piano. Numbers are the world's own (x 4..13, z -9..-2 is
// the house, the room x 5..12, z -8..-3); she sits, sleeps and plays at these spots (../life.js).
/* global Doors, THREE, Shapes */
'use strict'
window.House = (() => {
  const WHITE = [0xe9edf4, 0xfffcf6]; const SKY = [0x5aa3d8, 0x9fd4f4]; const BLUE = [0x3f78bd, 0x78a9e0]; const DEEP = [0x24466b, 0x3f6a98]; const ICE = [0xa9d6ec, 0xdff3fb]; const GOLD = [0xd3a552, 0xf6dc98]; const WOOD = [0xc9a57c, 0xefdcbc]; const PINK = [0xef9fb2, 0xfbd0d8]; const LEAF = [0x4f9a78, 0xa9dca0]
  const PETALS = [[0x4f86d0, 0x9cc4f2], [0xf6f8ff, 0xffffff], [0xf09db3, 0xfcd3dc], [0x9f97e0, 0xd3cdf8], [0x78bce8, 0xc1e5f5]]

  // a wall: outline and holes as [x, y] lists, `deep` thick
  function wall (f, outline, holes, deep, c, ...at) {
    const shape = new THREE.Shape(outline.map((p) => new THREE.Vector2(...p))); for (const h of holes) shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(...p))))
    const g = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false }); g.translate(0, 0, -deep / 2); f.add(g, c, ...at)
  }
  const arch = (x, y, w, h) => { const r = w / 2; const all = [[x - r, y], [x + r, y]]; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI; all.push([x + Math.cos(a) * r, y + h - r * 0.8 + Math.sin(a) * r * 0.8]) } return all }
  const round = (x, y, r) => Array.from({ length: 24 }, (_, i) => [x + Math.cos(i / 24 * Math.PI * 2) * r, y + Math.sin(i / 24 * Math.PI * 2) * r])
  function frame (f, x, y, z, w, h, ry = 0) { // of a window or door, with its bars
    f.at(x, y, z, ry, 1, () => {
      const path = [[-w / 2, 0, 0], [-w / 2, h * 0.5, 0], [-w / 2, h - w * 0.4, 0]]; for (let i = 1; i < 8; i++) { const a = Math.PI - i / 8 * Math.PI; path.push([Math.cos(a) * w / 2, h - w * 0.4 + Math.sin(a) * w * 0.4, 0]) } path.push([w / 2, h - w * 0.4, 0], [w / 2, h * 0.5, 0], [w / 2, 0, 0]); f.tube(path, 0.055, WHITE)
    })
  }
  function pane (f, x, y, z, w, h, ry = 0) { frame(f, x, y, z, w, h, ry); f.at(x, y, z, ry, 1, () => { f.soft(w, 0.07, 0.12, 0.03, WHITE, 0, 0, 0); f.soft(0.045, h - 0.05, 0.05, 0.02, WHITE, 0, h / 2, 0); f.soft(w, 0.045, 0.05, 0.02, WHITE, 0, h * 0.5, 0); f.as('glass', () => f.plate(arch(0, 0, w, h), 0.01, 0xd8f1ff, 0, 0, 0, 0, 0, 0, 0)) }) }
  // a bunch of flowers: heads of five petals over leaves
  function bunch (f, x, y, z, wide, n, random, s = 1) {
    for (let i = 0; i < n; i++) { const a = i * 2.4; const r = Math.sqrt((i + 0.5) / n) * wide; const c = PETALS[Math.floor(random() * PETALS.length)]; f.turn(x + Math.cos(a) * r, y + 0.06 * s + (1 - (r / wide) ** 2) * wide * 0.5, z + Math.sin(a) * r * 0.7, Math.sin(a) * 0.6, a, 0, s, () => { for (let k = 0; k < 5; k++) f.egg(0.045, 0.018, 0.032, c, Math.cos(k * 1.257) * 0.045, 0, Math.sin(k * 1.257) * 0.045, 0, -k * 1.257, 0.25); f.ball(0.022, 0xf4cf6a, 0, 0.012, 0) }) }
    for (let i = 0; i < n; i++) { const a = i * 1.9 + 1; f.egg(0.09 * s, 0.018, 0.045 * s, LEAF, x + Math.cos(a) * wide * 0.95, y + 0.01, z + Math.sin(a) * wide * 0.7, 0, -a, -0.35) }
  }

  // ----- outside -----
  // The walls, the roof and the room come in pieces, each a function of the form: all at once would hold everything up for half a second
  function shell (random) {
    return [(f) => {
    f.soft(10.2, 0.32, 8.2, 0.1, [0xb9c3d3, 0xdfe6ef], 8.5, -0.145, -5.5); for (let i = 0; i < 38; i++) { const u = i / 38 * 36.4; const [x, z] = u < 10 ? [3.5 + u, -1.42] : u < 18.2 ? [13.55, -1.4 - (u - 10)] : u < 28.2 ? [13.5 - (u - 18.2), -9.58] : [3.45, -9.6 + (u - 28.2)]; f.rock(0.42 + random() * 0.14, 0.2, 0.24 + random() * 0.08, [0xa9b5c8, 0xdde4ee], x, 0.02, z, { seed: i, rough: 0.12, edged: false }) } // a foot of stones
    const front = [[4.12, 0], [12.88, 0], [12.88, 4.15], [4.12, 4.15]]
    wall(f, front, [arch(8.5, 0.02, 1.04, 2.3), arch(6.5, 1, 0.96, 1.95), arch(10.5, 1, 0.96, 1.95)], 0.72, WHITE, 0, 0, -2.6)
    wall(f, front, [arch(6.5, 1, 0.96, 1.95), arch(10.5, 1, 0.96, 1.95)], 0.72, WHITE, 0, 0, -8.4)
    }, (f) => {
    const side = [[2.12, 0], [8.88, 0], [8.88, 3.55], [5.5, 7.05], [2.12, 3.55]]
    for (const x of [4.4, 12.6]) wall(f, side, [arch(4.62, 1, 0.8, 1.9), arch(5.5, 1, 0.8, 2.2), arch(6.38, 1, 0.8, 1.9), round(5.5, 5.35, 0.5)], 0.56, WHITE, x, 0, 0, 0, Math.PI / 2)
    for (const x of [4.4, 12.6]) { const out = x < 8 ? 4.1 : 12.9; for (const [z, h] of [[-4.62, 1.9], [-5.5, 2.2], [-6.38, 1.9]]) pane(f, x, 1, z, 0.8, h, Math.PI / 2); f.ring(0.52, 0.09, SKY, out, 5.35, -5.5, 0, Math.PI / 2); f.box(0.05, 0.98, 0.05, 0xfffaf2, x, 5.35, -5.5); f.box(0.05, 0.05, 0.98, 0xfffaf2, x, 5.35, -5.5); f.as('glass', () => f.rod(0.5, 0.5, 0.02, 0xfff1cf, x, 5.35, -5.5, 0, 0, Math.PI / 2)) }
    }, (f) => {
    for (const [x, z] of [[4.14, -2.26], [12.86, -2.26], [4.14, -8.74], [12.86, -8.74]]) for (let i = 0; i < 8; i++) f.soft(i % 2 ? 0.44 : 0.32, 0.46, i % 2 ? 0.32 : 0.44, 0.06, [0xb6d6ea, 0xe3f1f9], x, 0.36 + i * 0.49, z) // corner stones
    f.soft(8.9, 0.13, 0.14, 0.05, SKY, 8.5, 3.92, -2.18)
    for (const x of [6.5, 10.5]) { // windows with shutters and a box of flowers
      pane(f, x, 1, -2.5, 0.96, 1.95); pane(f, x, 1, -8.5, 0.96, 1.95)
      for (const k of [1, -1]) f.at(x + k * 0.79, 1.92, -2.18, k * -0.14, 1, () => { f.soft(0.5, 1.8, 0.08, 0.04, SKY, 0, 0, 0); f.soft(0.38, 1.62, 0.09, 0.03, [0x4a90c8, 0x7fc0ea], 0, 0, 0.012); for (let i = 0; i < 9; i++) f.soft(0.36, 0.05, 0.07, 0.02, ICE, 0, -0.68 + i * 0.17, 0.05, 0.5); const h = [[0, -0.05], [0.055, 0.015], [0.04, 0.055], [0, 0.035], [-0.04, 0.055], [-0.055, 0.015]]; f.plate(h, 0.02, 0xfffaf2, 0, 0.83, 0.075) })
      f.soft(1.42, 0.3, 0.36, 0.08, [0xd9e6f2, 0xffffff], x, 0.86, -1.98); for (let i = 0; i < 7; i++) f.ball(0.075, SKY, x - 0.6 + i * 0.2, 0.75, -1.8); for (const k of [-0.45, 0.45]) f.tube([[x + k, 0.72, -2.05], [x + k, 0.55, -2.15], [x + k, 0.5, -2.22]], 0.03, GOLD); for (const k of [-0.42, 0, 0.42]) bunch(f, x + k, 1.03, -1.97, 0.24, 9, random, 1.05)
      for (let i = 0; i < 5; i++) f.tube([[x - 0.55 + i * 0.27, 1, -1.82], [x - 0.58 + i * 0.27, 0.8, -1.74], [x - 0.55 + i * 0.27 + 0.05, 0.55 - i % 2 * 0.14, -1.76]], 0.016, LEAF, 0.006)
    }
    }, (f) => {
    // the doorway under a shell; steps, a lamp (its door: leaf, doors.js)
    frame(f, 8.5, 0, -2.2, 1.1, 2.36);
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36; f.turn(8.5, 2.42, -2.05, 0.35, 0, -a, 1, () => f.egg(0.15, 0.44, 0.075, i % 2 ? [0x8fcdf0, 0xfffaf2] : [0xf3b6c4, 0xfffaf2], 0, 0.42, 0.03)) } f.ball(0.13, GOLD, 8.5, 2.5, -1.92); f.ring(0.62, 0.05, GOLD, 8.5, 2.42, -2.1, 0, 0, 0, Math.PI)
    for (const [w, y, z] of [[2, -0.02, -0.95], [1.6, 0.06, -1.42]]) f.soft(w, 0.16, 0.66, 0.06, [0xb9c9dc, 0xeef3f8], 8.5, y, z); f.soft(0.94, 0.03, 0.5, 0.012, BLUE, 8.5, 0.15, -1.42); for (let i = 0; i < 5; i++) f.box(0.8, 0.008, 0.03, 0xfffaf2, 8.5, 0.168, -1.6 + i * 0.09)
    for (const k of [1, -1]) { f.lathe([[0, 0], [0.24, 0], [0.3, 0.36], [0.33, 0.4], [0.27, 0.42], [0, 0.38]], BLUE, 8.5 + k * 1.05, 0.04, -1.5); f.ring(0.29, 0.02, 0xfffaf2, 8.5 + k * 1.05, 0.34, -1.5, Math.PI / 2); bunch(f, 8.5 + k * 1.05, 0.44, -1.5, 0.3, 15, random, 1.15); f.tube([[8.5 + k * 0.78, 2.1, -2.2], [8.5 + k * 0.8, 2.22, -1.95], [8.5 + k * 0.8, 2.12, -1.84]], 0.022, GOLD); f.as('glow', () => f.ball(0.085, 0xfff0c4, 8.5 + k * 0.8, 1.96, -1.84)); f.cone(0.12, 0.1, GOLD, 8.5 + k * 0.8, 2.07, -1.84) }
    }, (f) => {
    // a rose climbing up the corner: three stems winding round each other, and every leaf and flower grows on one of them
    for (const [turn, high, c] of [[0, 3.7, [0x6f8f5e, 0x8fb884]], [2.1, 3.3, [0x668a58, 0x86b07c]], [4.2, 2.75, [0x789a64, 0x9ac28a]]]) {
      const at = (u) => [4.42 + Math.sin(turn + u * 5.2) * (0.15 + 0.17 * Math.sin(u * Math.PI)), u * high, -2.05 + Math.cos(turn + u * 5.2) * 0.045]
      f.tube(Array.from({ length: 14 }, (_, i) => at(i / 13)), 0.034, c, 0.012)
      for (let i = 0; i < 15; i++) { const [x, y, z] = at((i + 1.4) / 16.4); const k = i % 2 ? 1 : -1; f.egg(0.088, 0.046, 0.018, LEAF, x + k * 0.085, y + 0.03, z + 0.035, 0, 0, k * 0.55) }
      for (let i = 0; i < 6; i++) { const [x, y, z] = at((i + 0.95 + turn * 0.12) / 6.45); const r = 0.75 + (i * 7 + turn * 10) % 4 * 0.12; const c = (i + Math.round(turn)) % 3 ? PINK : [0xf4f6ff, 0xffffff]
        f.turn(x, y, z + 0.075, 0, 0, i, r, () => { for (let k = 0; k < 5; k++) f.egg(0.062, 0.05, 0.03, c, Math.cos(k * 1.257) * 0.08, Math.sin(k * 1.257) * 0.08, 0, 0, 0, k * 1.257); f.ball(0.062, c, 0, 0, 0.03) }) }
    }
    }]
  }

  const leaf = (f) => f.at(-0.48, 0, 0, 0, 1, () => { // the front door: panels, a wreath outside, a knob on both sides
    f.plate(arch(0, 0.05, 0.94, 2.2), 0.07, BLUE, 0, 0, 0, 0, 0, 0, 0.015); for (const k of [-0.24, 0, 0.24]) for (const s of [1, -1]) f.soft(0.2, 1.45, 0.09, 0.03, SKY, k, 0.92, s * 0.012)
    f.ring(0.17, 0.05, LEAF, 0, 1.72, 0.08); for (let i = 0; i < 9; i++) f.ball(0.036, PETALS[i % 5], Math.cos(i * 0.7) * 0.17, 1.72 + Math.sin(i * 0.7) * 0.17, 0.125); for (const s of [1, -1]) f.ball(0.045, GOLD, -0.38, 1.05, s * 0.08)
  })

  function roof (random) {
    const TILES = [[0x3d6fb0, 0x6fa2dc], [0x4780c0, 0x7fb4e8], [0x5a93cf, 0x93c4f0], [0x3a68a6, 0x6497d2]]; const slope = Math.atan2(4.5, 4.62); const long = Math.hypot(4.5, 4.62)
    const scale = new THREE.CircleGeometry(0.27, 7, Math.PI, Math.PI); const strip = new THREE.PlaneGeometry(0.54, 0.24); strip.translate(0, 0.11, 0)
    const side = (k) => (f) => f.turn(8.5, 7.3, -5.5, 0, k > 0 ? 0 : Math.PI, 0, 1, () => f.turn(0, 0, 0, slope - Math.PI / 2, 0, 0, 1, () => { // x along the ridge, -y down the slope, +z out
      f.soft(10.7, long + 0.1, 0.16, 0.06, [0x9fc3e4, 0xe6f1fa], 0, -long / 2 - 0.02, -0.12)
      for (let row = 0; row < 18; row++) for (let i = 0; i < 21; i++) { const x = -5.3 + i * 0.53 + (row % 2) * 0.265; if (x > 5.35) continue; const y = -long + 0.12 + row * 0.355; const c = TILES[Math.floor(random() * 4)]; f.add(scale, c, x, y, 0.045, -0.13, 0, 0); f.add(strip, c, x, y, 0.045, -0.13, 0, 0) }
    }))
    return [side(1), side(-1), (f) => {
    f.tube([[3.05, 7.36, -5.5], [8.5, 7.4, -5.5], [13.95, 7.36, -5.5]], 0.15, ICE); for (let i = 0; i < 19; i++) f.ball(0.13, i % 2 ? [0xc1e5f5, 0xffffff] : SKY, 3.6 + i * 0.545, 7.52, -5.5); for (const x of [3, 14]) { f.ball(0.19, GOLD, x, 7.45, -5.5); f.star(0.2, 0xf6dc98, x, 7.82, -5.5, 0, Math.PI / 2) }
    for (const x of [3.06, 13.94]) for (const k of [1, -1]) { f.tube([[x, 7.22, -5.5], [x, 5, -5.5 + k * 2.28], [x, 2.76, -5.5 + k * 4.56]], 0.11, WHITE); for (let i = 1; i < 11; i++) { const u = i / 11; f.ball(0.12, SKY, x, 7.08 - u * 4.42, -5.5 + k * u * 4.52) } } // gable boards with a scalloped edge
    // a small window in the roof
    f.at(8.5, 4.65, -2.6, 0, 1, () => { wall(f, [[-0.75, -0.7], [0.75, -0.7], [0.75, 0.62], [0, 1.25], [-0.75, 0.62]], [arch(0, -0.32, 0.8, 1.05)], 0.12, WHITE, 0, 0, 0.42); pane(f, 0, -0.32, 0.42, 0.8, 1.05); for (const k of [1, -1]) { f.box(0.1, 1.3, 1.5, WHITE, k * 0.72, -0.02, -0.3); f.turn(k * 0.44, 1.0, -0.2, 0, 0, k * -0.7, 1, () => { f.soft(1.2, 0.1, 1.7, 0.04, BLUE, 0, 0, 0); for (let i = 0; i < 5; i++) f.soft(1.14, 0.05, 0.3, 0.02, TILES[i % 4], 0, 0.06, -0.66 + i * 0.33, -0.08) }) } f.ball(0.12, GOLD, 0, 1.45, 0.6); f.soft(1.3, 0.16, 0.24, 0.05, WHITE, 0, -0.48, 0.58); bunch(f, 0, -0.38, 0.6, 0.45, 13, random) })
    // chimney with a heart-shaped hole and smoke pots
    f.soft(0.95, 2.2, 0.85, 0.08, [0xd9e2ec, 0xffffff], 11.6, 6.9, -7); for (let i = 0; i < 12; i++) f.soft(0.3, 0.15, 0.05, 0.03, [0xb6d6ea, 0xd9ecf6], 11.35 + (i * 7 % 3) * 0.24, 6.6 + (i * 5 % 7) * 0.18, -6.56); f.soft(1.15, 0.18, 1.05, 0.06, SKY, 11.6, 8.02, -7); for (const k of [-0.22, 0.22]) f.lathe([[0.12, 0], [0.16, 0.05], [0.12, 0.3], [0.15, 0.36], [0.1, 0.36]], [0xe59a7a, 0xf7c5a6], 11.6 + k, 8.1, -7)
    // flags along the eaves, and small lights between them
    f.tube([[3.4, 2.92, -0.86], [6, 2.78, -0.84], [8.5, 2.92, -0.86], [11, 2.78, -0.84], [13.6, 2.92, -0.86]], 0.014, 0xfffaf2); for (let i = 0; i < 17; i++) { const x = 3.8 + i * 0.6; const y = 2.85 - 0.07 * Math.cos((x - 6) * 1.25); if (i % 2) f.plate([[-0.15, 0], [0.15, 0], [0, -0.33]], 0.012, [SKY, WHITE, PINK, BLUE][(i >> 1) % 4], x, y, -0.85, 0, 0, 0, 0.006); else f.as('glow', () => f.ball(0.05, [0xfff0c0, 0xcdeeff, 0xffd9e2][i % 3], x, y - 0.06, -0.85)) }
    }]
  }

  // ----- the room -----
  function stool (f, x, z) { f.at(x, 0, z, 0, 1, () => { f.shade(0.32); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78; f.tube([[Math.cos(a) * 0.17, 0.36, Math.sin(a) * 0.17], [Math.cos(a) * 0.21, 0.18, Math.sin(a) * 0.21], [Math.cos(a) * 0.24, 0.02, Math.sin(a) * 0.24]], 0.03, WHITE, 0.022) } f.ring(0.19, 0.016, GOLD, 0, 0.16, 0, Math.PI / 2); f.rod(0.27, 0.27, 0.06, WHITE, 0, 0.38, 0); f.lathe([[0, 0.55], [0.18, 0.54], [0.27, 0.48], [0.27, 0.42], [0, 0.4]].reverse(), SKY, 0, 0, 0); f.ball(0.03, GOLD, 0, 0.545, 0); for (let i = 0; i < 14; i++) f.ball(0.034, 0xfffaf2, Math.cos(i * 0.449) * 0.27, 0.41, Math.sin(i * 0.449) * 0.27) }) }
  function room (random) {
    return [(f) => {
    // floor boards, panelling, wallpaper with small stars, beams
    for (let i = 0; i < 14; i++) for (let k = 0; k < 3; k++) f.soft(0.49, 0.06, 1.65, 0.015, [[0xd9bb91, 0xefdab8], [0xd2b286, 0xe9d1ab], [0xdfc49c, 0xf4e3c6]][(i * 5 + k * 2) % 3], 5.25 + i * 0.5, 0.012, -7.17 + k * 1.67)
    const panel = (x, z, long, ry) => f.at(x, 0, z, ry, 1, () => { f.soft(long, 0.94, 0.05, 0.02, [0xa9d3ec, 0xc9e7f7], 0, 0.5, 0); f.soft(long, 0.08, 0.1, 0.03, WHITE, 0, 1, 0.02); f.soft(long, 0.14, 0.09, 0.03, WHITE, 0, 0.09, 0.02); const n = Math.round(long / 0.5); for (let i = 0; i < n; i++) f.soft(0.03, 0.8, 0.07, 0.01, 0xfffaf2, (i + 0.5) / n * long - long / 2, 0.55, 0) })
    panel(8.5, -7.98, 7, 0); panel(5.02, -5.5, 5, Math.PI / 2); panel(11.98, -5.5, 5, -Math.PI / 2); panel(6.45, -3.02, 2.9, Math.PI); panel(10.55, -3.02, 2.9, Math.PI)
    for (let i = 0; i < 30; i++) { const s = i % 3; const u = 0.35 + (i * 0.618 % 1) * 6.3; const y = 1.3 + (i * 0.377 % 1) * 1.6; const c = [0xc9e4f4, 0xf9d9df, 0xf6e6bd][i % 3]; if (s === 0) f.star(0.055, c, 5 + u, y + 1.25, -7.99); else if (s === 1) f.star(0.055, c, 5.01, y + 1.3, -8 + u * 0.75, 0, Math.PI / 2); else f.star(0.055, c, 11.99, y + 1.3, -8 + u * 0.75, 0, Math.PI / 2) }
    for (const x of [6.4, 8.5, 10.6]) { f.soft(0.2, 0.22, 7, 0.05, WOOD, x, 3.72, -5.5); for (const k of [1, -1]) f.tube([[x, 3.75, -5.5 + k * 3], [x, 5.4, -5.5 + k * 1.5], [x, 6.9, -5.5]], 0.09, WOOD) }
    }, (f) => {
    // ----- the shell bed -----
    f.at(6.1, 0, -6.4, 0, 1, () => {
      f.soft(2.02, 0.3, 3, 0.1, WHITE, 0, 0.22, 0); for (let i = 0; i < 15; i++) for (const k of [1, -1]) f.ball(0.07, ICE, k * 1.0, 0.22, -1.35 + i * 0.193); f.soft(1.9, 0.28, 2.88, 0.13, [0xe6edf6, 0xffffff], 0, 0.5, 0)
      f.soft(2.06, 0.22, 1.78, 0.1, SKY, 0, 0.56, 0.6); f.soft(2.08, 0.235, 0.3, 0.1, [0xe9f1f8, 0xffffff], 0, 0.565, -0.26); for (let i = 0; i < 12; i++) { f.ball(0.055, 0xffffff, -0.99 + i * 0.18, 0.5, 1.5) } for (let i = 0; i < 12; i++) f.star(0.075, i % 3 ? 0xfffaf2 : 0xf6dc98, -0.75 + (i % 4) * 0.5, 0.672, 0.12 + Math.floor(i / 4) * 0.5 + i % 2 * 0.1, -Math.PI / 2)
      for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.32; f.turn(0, 0.5, -1.42, -0.1, 0, -a, 1, () => f.egg(0.225, 0.78, 0.13, i % 2 ? [0x8fcdf0, 0xe6f6fd] : [0xf3b6c4, 0xfffaf2], 0, 0.66, 0)) } f.ball(0.2, [0xf1e6dc, 0xffffff], 0, 0.62, -1.28)
      for (const [x, c, t] of [[-0.44, [0xe6edf6, 0xffffff], 0.06], [0.44, ICE, -0.08]]) f.turn(x, 0.76, -0.98, -0.22, t, 0, 1, () => { f.egg(0.42, 0.13, 0.27, c, 0, 0, 0); for (let i = 0; i < 18; i++) f.ball(0.034, 0xffffff, Math.cos(i * 0.349) * 0.42, 0, Math.sin(i * 0.349) * 0.27) }); f.star(0.17, 0xf6dc98, 0.72, 0.92, -0.72, -0.5, 0.3); f.ball(0.14, PINK, -0.8, 0.8, -0.62)
      // the canopy: posts, a hoop of cloth, curtains tied back
      for (const x of [-1, 1]) for (const z of [-1.45, 1.45]) { f.tube([[x, 0, z], [x, 1.3, z], [x, 2.5, z]], 0.045, WHITE, 0.035); f.ball(0.075, GOLD, x, 2.56, z); f.ring(0.055, 0.018, GOLD, x, 1.3, z, Math.PI / 2) }
      for (const x of [-1, 1]) { f.tube([[x, 2.48, -1.45], [x, 2.48, 0], [x, 2.48, 1.45]], 0.03, WHITE); for (let i = 0; i < 10; i++) f.ball(0.065, i % 2 ? ICE : WHITE, x, 2.42, -1.3 + i * 0.29); f.tube([[x, 2.45, -1.2], [x * 1.0, 1.9, -1.1], [x * 1.01, 1.25, -1.36], [x, 0.55, -1.3]], 0.1, [0xc9e6f5, 0xfafdff], 0.13); f.ring(0.1, 0.022, PINK, x, 1.25, -1.36, Math.PI / 2) } for (const z of [-1.45, 1.45]) { f.tube([[-1, 2.48, z], [0, 2.52, z], [1, 2.48, z]], 0.03, WHITE); for (let i = 0; i < 7; i++) f.ball(0.065, i % 2 ? ICE : WHITE, -0.85 + i * 0.283, 2.42, z) }
      f.as('glass', () => f.lathe([[1.42, 0], [1.1, 0.16], [0.5, 0.34], [0, 0.4]], 0xcfeaf8, 0, 2.48, 0, 0, Math.PI / 4, 0, { scale: [0.72, 1, 1.03] })); f.star(0.15, 0xf6dc98, 0, 2.32, 0, 0.2)
      f.soft(0.8, 0.42, 0.42, 0.07, WOOD, 1.0, 0.2, 1.9, 0, 0.1) // a chest at the foot
    })
    // the plush whale, on the chest at the foot of the bed
    f.at(7.12, 0.42, -4.5, -0.5, 1, () => { f.egg(0.3, 0.2, 0.22, [0x4a93cc, 0x7fc0ea], 0, 0.15, 0); f.egg(0.27, 0.13, 0.2, 0xfffaf2, 0.02, 0.09, 0); for (const k of [1, -1]) { f.ball(0.02, 0x2b3550, 0.2, 0.17, k * 0.15); f.egg(0.03, 0.015, 0.02, PINK, 0.23, 0.11, k * 0.13); f.egg(0.1, 0.02, 0.06, 0x4a93cc, 0.02, 0.08, k * 0.22, k * 0.4); f.egg(0.09, 0.025, 0.05, 0x4a93cc, -0.36, 0.28, k * 0.07, 0, k * 0.7, -0.4) } })
    }, (f) => {
    // ----- desk: diary, books, lamp, a jar of stars -----
    f.at(8.35, 0, -7.55, 0, 1, () => {
      f.soft(1.36, 0.08, 0.78, 0.03, WHITE, 0, 0.8, 0); f.soft(1.3, 0.04, 0.72, 0.015, WOOD, 0, 0.745, 0); for (const x of [-0.6, 0.6]) for (const z of [-0.31, 0.31]) f.lathe([[0.02, 0], [0.045, 0.04], [0.03, 0.3], [0.045, 0.6], [0.05, 0.74], [0, 0.74]], WHITE, x, 0, z)
      f.soft(0.42, 0.24, 0.62, 0.04, SKY, 0.4, 0.62, 0); f.soft(0.34, 0.16, 0.02, 0.01, ICE, 0.4, 0.62, 0.315); f.ball(0.028, GOLD, 0.4, 0.62, 0.335)
      ;[BLUE, PINK, ICE, DEEP, [0x5fb0a8, 0x9fdcd2], GOLD, SKY].forEach((c, i) => { const h = 0.33 - (i * 3 % 4) * 0.035; f.turn(-0.6 + i * 0.075, 0.84 + h / 2, -0.24, 0, 0, i === 6 ? -0.2 : 0, 1, () => { f.soft(0.062, h, 0.22, 0.014, c, 0, 0, 0); f.box(0.064, 0.02, 0.222, 0xfffaf2, 0, h * 0.3, 0) }) })
      f.turn(0.02, 0.86, 0.12, 0, 0.1, 0, 1, () => { for (const k of [1, -1]) f.turn(0, 0, 0, 0, 0, k * 0.07, 1, () => { f.soft(0.21, 0.018, 0.29, 0.007, BLUE, k * 0.106, -0.006, 0); f.soft(0.195, 0.022, 0.27, 0.008, 0xfffaf0, k * 0.1, 0.008, 0); for (let i = 0; i < 7; i++) f.box(0.14, 0.002, 0.006, 0x9fb0cc, k * 0.1, 0.021, -0.1 + i * 0.033) }); f.box(0.014, 0.004, 0.34, 0xf09db3, 0.01, 0.03, 0.02) })
      f.as('glass', () => f.lathe([[0, 0], [0.1, 0.01], [0.11, 0.14], [0.07, 0.2], [0.07, 0.23]], 0xbfe6f7, 0.54, 0.84, -0.2)); for (let i = 0; i < 8; i++) f.star(0.026, [0xf6dc98, 0xf09db3, 0x78bce8][i % 3], 0.54 + Math.cos(i * 2.4) * 0.05, 0.87 + i * 0.015, -0.2 + Math.sin(i * 2.4) * 0.05, i, i); f.rod(0.05, 0.055, 0.05, WOOD, 0.54, 1.09, -0.2)
      f.rod(0.09, 0.1, 0.03, GOLD, 0.24, 0.855, -0.26); f.tube([[0.24, 0.86, -0.26], [0.22, 1.05, -0.3], [0.26, 1.24, -0.24], [0.26, 1.27, -0.18]], 0.014, GOLD); f.lathe([[0.17, 0], [0.13, 0.1], [0.05, 0.17], [0, 0.18]], [0x5aa3d8, 0xdff3fb], 0.26, 1.18, -0.16); f.as('glow', () => f.ball(0.06, 0xfff0cf, 0.26, 1.18, -0.16)); f.rod(0.04, 0.035, 0.09, PINK, -0.02, 0.885, -0.24); for (let i = 0; i < 4; i++) f.rod(0.008, 0.008, 0.16, [0x5b8fd6, 0xeac477, 0x4f9a78, 0xf09db3][i], -0.02 + Math.cos(i * 1.6) * 0.018, 0.97, -0.24 + Math.sin(i * 1.6) * 0.018, 0.12 * Math.sin(i * 1.6), 0, -0.12 * Math.cos(i * 1.6))
    }); stool(f, 8.35, -6.75)
    f.at(9.38, 0, -7.7, 0, 1, () => { f.soft(0.68, 2.1, 0.46, 0.06, WHITE, 0, 1.05, 0); for (let row = 0; row < 4; row++) { f.soft(0.58, 0.4, 0.06, 0.02, [0x7fa9cc, 0xa9cbe4], 0, 0.36 + row * 0.46, 0.21); for (let i = 0; i < 7; i++) { const h = 0.24 + (i * 5 + row * 3) % 4 * 0.03; f.soft(0.062, h, 0.16, 0.012, [BLUE, PINK, ICE, DEEP, GOLD, SKY, [0x9f97e0, 0xd3cdf8]][(i + row * 2) % 7], -0.235 + i * 0.077, 0.18 + row * 0.46 + h / 2, 0.2) } f.soft(0.62, 0.04, 0.2, 0.01, WOOD, 0, 0.16 + row * 0.46, 0.2) } f.lathe([[0, 0], [0.08, 0], [0.11, 0.14], [0.08, 0.14]], BLUE, 0, 2.1, 0.02); f.tube([[0, 2.2, 0.02], [0.03, 2.42, 0.03], [0.12, 2.52, 0.06]], 0.01, 0x6fae7a); for (let i = 0; i < 5; i++) f.egg(0.045, 0.03, 0.02, [0x6f8fe0, 0xc4d2fb], 0.03 + i * 0.022, 2.42 + i * 0.028, 0.045 + i * 0.006) }) // shelf with an orchid
    }, (f) => {
    // ----- vanity -----
    f.at(10.5, 0, -7.55, 0, 1, () => {
      f.soft(1.5, 0.09, 0.76, 0.035, WHITE, 0, 0.78, 0); for (const x of [-0.5, 0.5]) { f.soft(0.46, 0.68, 0.66, 0.05, SKY, x, 0.41, 0); for (const y of [0.25, 0.56]) { f.soft(0.38, 0.25, 0.03, 0.012, ICE, x, y, 0.335); f.ball(0.032, GOLD, x, y, 0.365); f.ring(0.1, 0.008, 0xfffaf2, x, y, 0.352) } for (const k of [-0.17, 0.17]) f.ball(0.05, GOLD, x + k, 0.04, 0.26) }
      f.lathe([[0.47, -0.03], [0.55, -0.03], [0.58, 0.01], [0.53, 0.05], [0.47, 0.04]], GOLD, 0, 1.46, -0.28, Math.PI / 2); f.rod(0.48, 0.48, 0.03, [0xbfe0f2, 0xf2fbff], 0, 1.46, -0.27, Math.PI / 2); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; f.turn(Math.cos(a) * 0.6, 1.46 + Math.sin(a) * 0.6, -0.27, 0, 0, a - Math.PI / 2, 1, () => f.egg(0.075, 0.1, 0.04, i % 2 ? PINK : [0xe6f6fd, 0xffffff], 0, 0.02, 0)) } f.ball(0.06, [0xf1e6dc, 0xffffff], 0, 2.12, -0.24)
      f.as('glass', () => f.lathe([[0, 0], [0.06, 0], [0.07, 0.08], [0.02, 0.13], [0.02, 0.16]], 0xf09db3, -0.52, 0.83, 0.02)); f.ball(0.035, GOLD, -0.52, 1.02, 0.02); f.lathe([[0, 0], [0.05, 0], [0.05, 0.12], [0, 0.13]], [0x5fb0a8, 0x9fdcd2], -0.34, 0.83, 0.14); f.lathe([[0, 0], [0.1, 0], [0.11, 0.05], [0.09, 0.08], [0, 0.09]], PINK, -0.1, 0.83, 0.18); f.ball(0.03, 0xfffaf2, -0.1, 0.93, 0.18); f.turn(0.4, 0.85, 0.14, 0, 0.4, 0, 1, () => { f.egg(0.11, 0.02, 0.055, BLUE, 0, 0, 0); f.rod(0.013, 0.018, 0.16, GOLD, 0.17, 0, 0, 0, 0, Math.PI / 2) }); for (let i = 0; i < 9; i++) f.ball(0.018, 0xfffaf2, 0.52 + Math.cos(i * 0.7) * 0.075, 0.84, -0.1 + Math.sin(i * 0.7) * 0.05)
    }); stool(f, 10.5, -6.6)
    }, (f) => {
    // ----- piano -----
    f.at(11.55, 0, -4.9, -Math.PI / 2, 1, () => {
      f.soft(2, 1.36, 0.52, 0.06, BLUE, 0, 0.72, -0.12); f.soft(2.1, 0.08, 0.64, 0.03, DEEP, 0, 1.43, -0.1); f.soft(2, 0.13, 0.46, 0.04, BLUE, 0, 0.73, 0.33); f.soft(1.82, 0.05, 0.27, 0.012, 0xfffdf8, 0, 0.815, 0.38); for (let i = 1; i < 26; i++) f.box(0.005, 0.052, 0.26, 0xb9c3d3, -0.91 + i * 0.07, 0.816, 0.385); for (let i = 0; i < 25; i++) if (![2, 6, 9, 13, 16, 20, 23].includes(i)) f.soft(0.038, 0.05, 0.16, 0.01, 0x2b3142, -0.84 + i * 0.07, 0.855, 0.325)
      for (const x of [-0.93, 0.93]) { f.lathe([[0.02, 0], [0.07, 0.05], [0.04, 0.2], [0.06, 0.5], [0.075, 0.66], [0, 0.67]], DEEP, x, 0, 0.48); f.soft(0.13, 0.2, 0.44, 0.05, DEEP, x, 0.86, 0.32) } for (const x of [-0.72, 0, 0.72]) f.soft(0.52, 0.42, 0.03, 0.014, [0x5b8fd6, 0x93bcec], x, 0.38, 0.145); for (const x of [-0.12, 0, 0.12]) f.egg(0.035, 0.016, 0.09, GOLD, x, 0.09, 0.2); f.soft(2.04, 0.05, 0.05, 0.02, GOLD, 0, 1.0, 0.145)
      f.turn(0, 1.17, 0.19, -0.22, 0, 0, 1, () => { for (const k of [-0.15, 0.15]) { f.soft(0.29, 0.36, 0.012, 0.005, 0xfffaf2, k, 0, 0); for (let i = 0; i < 4; i++) { f.box(0.22, 0.004, 0.004, 0x6d7c98, k, 0.11 - i * 0.075, 0.008); for (let j = 0; j < 4; j++) f.ball(0.011, 0x33405c, k - 0.08 + j * 0.055, 0.125 - i * 0.075 + Math.sin(i * 3 + j * 2) * 0.014, 0.01) } } })
      for (const k of [-0.78, 0.78]) { f.tube([[k, 1.12, 0.14], [k, 1.1, 0.26], [k, 1.16, 0.3]], 0.014, GOLD); f.rod(0.024, 0.024, 0.13, 0xfffaf2, k, 1.24, 0.3); f.as('glow', () => f.egg(0.016, 0.036, 0.016, 0xffe3a0, k, 1.33, 0.3)) } f.lathe([[0, 0], [0.1, 0], [0.13, 0.16], [0.07, 0.24], [0.09, 0.29]], ICE, -0.6, 1.47, -0.1); bunch(f, -0.6, 1.76, -0.1, 0.17, 11, random, 0.9); f.star(0.12, 0xf6dc98, 0.6, 1.6, -0.1)
    }); stool(f, 10.55, -4.9)
    // rug, lamp, pictures, fairy lights, a hanging plant, cushions by the window
    f.at(8.6, 0.035, -5.2, 0, 1, () => { for (let i = 0; i < 20; i++) f.egg(0.18, 0.012, 0.18, ICE, Math.cos(i * 0.314) * 1.02, 0.004, Math.sin(i * 0.314) * 1.02); f.rod(1, 1, 0.02, 0xfffaf2, 0, 0.012, 0); f.rod(0.84, 0.84, 0.02, SKY, 0, 0.018, 0); f.rod(0.7, 0.7, 0.02, 0x8cc9ef, 0, 0.022, 0); f.star(0.42, 0xfffaf2, 0, -0.01, 0, -Math.PI / 2) })
    f.tube([[8.5, 5.6, -5.5], [8.5, 4.6, -5.5], [8.5, 3.55, -5.5]], 0.016, GOLD); for (let i = 0; i < 8; i++) { const a = i * 0.785; f.turn(8.5, 3.3, -5.5, 0, -a, 0, 1, () => f.turn(0, 0, 0, 0, 0, -0.7, 1, () => f.egg(0.07, 0.24, 0.13, i % 2 ? [0xbfe6f7, 0xffffff] : [0xf6c3ce, 0xffffff], 0.12, 0, 0))) } f.as('glow', () => f.ball(0.15, 0xfff0cf, 8.5, 3.2, -5.5))
    for (const [z, y, c] of [[-6.9, 2.2, PINK], [-3.6, 2.35, SKY]]) f.at(11.96, y, z, -Math.PI / 2, 1, () => { f.soft(0.5, 0.6, 0.04, 0.02, GOLD, 0, 0, 0); f.soft(0.42, 0.52, 0.045, 0.01, [0xdff3fb, 0xfffaf2], 0, 0, 0.004); f.egg(0.14, 0.1, 0.01, c, 0, -0.05, 0.03); f.egg(0.06, 0.04, 0.01, c, 0.15, 0.03, 0.03, 0, 0, 0.6); f.ball(0.04, 0xf6dc98, -0.1, 0.16, 0.025) })
    for (let i = 0; i < 24; i++) { const u = i / 23; const y = 3.55 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.32; f.as('glow', () => f.ball(0.034, [0xfff0c0, 0xcdeeff, 0xffd9e2][i % 3], 5.1 + u * 6.8, y, -7.9)) }
    for (const [x, z, ry] of [[6.5, -3.14, Math.PI], [10.5, -3.14, Math.PI], [6.5, -7.86, 0], [10.5, -7.86, 0]]) f.at(x, 0, z, ry, 1, () => { f.rod(0.022, 0.022, 1.6, GOLD, 0, 3.1, 0.06, 0, 0, Math.PI / 2); for (const k of [1, -1]) { f.tube([[k * 0.62, 3.08, 0.06], [k * 0.6, 2.4, 0.08], [k * 0.7, 1.8, 0.05], [k * 0.64, 1.1, 0.07]], 0.11, [0xb9def2, 0xf4fbff], 0.14); f.ring(0.11, 0.02, PINK, k * 0.7, 1.8, 0.05, Math.PI / 2); f.ball(0.045, GOLD, k * 0.82, 3.1, 0.06) } })
    f.at(5.55, 0, -3.55, 0, 1, () => { f.lathe([[0, 0], [0.2, 0], [0.25, 0.3], [0.2, 0.32], [0, 0.29]], WHITE, 0, 0.02, 0); for (let i = 0; i < 9; i++) { const a = i * 0.7; f.tube([[0, 0.3, 0], [Math.cos(a) * 0.14, 0.75, Math.sin(a) * 0.14], [Math.cos(a) * 0.32, 0.9 + i % 3 * 0.12, Math.sin(a) * 0.32]], 0.012, 0x5fa878); f.egg(0.16, 0.02, 0.09, LEAF, Math.cos(a) * 0.36, 0.9 + i % 3 * 0.12, Math.sin(a) * 0.36, 0, -a, -0.4) } })
    }]
  }

  return {
    build (S) {
      const random = Shapes.random(23)
      Doors.hang(S, 'hers', leaf)
      for (const part of [(f) => f.shade(6.3, 8.5, -5.5, 5.2), ...shell(random), ...roof(random), ...room(random)]) S.put(8.5, -5.5, 0, (f) => f.at(-8.5, 0, 5.5, 0, 1, () => part(f)))
      // the wind chime under the eaves
      S.mover((g) => {
        g.position.set(4.2, 2.86, -0.9); g.add(Shapes.form((f) => { f.ring(0.18, 0.02, GOLD, 0, 0, 0, Math.PI / 2); f.ball(0.05, 0x78bce8, 0, 0.05, 0) })); const all = []
        for (let i = 0; i < 5; i++) { const p = Shapes.form((f) => { f.rod(0.005, 0.005, 0.6, 0xfffaf2, 0, -0.3, 0); f.as('glass', () => f.ball(0.06, 0x78bce8, 0, -0.28, 0)); for (let k = -2; k <= 2; k++) f.turn(0, -0.56, 0, 0, 0, k * 0.3, 1, () => f.egg(0.018, 0.075, 0.014, i % 2 ? ICE : PINK, 0, -0.06, 0)) }); p.position.set(Math.cos(i * 1.26) * 0.16, 0, Math.sin(i * 1.26) * 0.16); g.add(p); all.push(p) }
        return (t) => { all.forEach((p, i) => { p.rotation.x = Math.sin(t * 2 + i) * 0.16; p.rotation.z = Math.cos(t * 1.7 + i) * 0.12 }) }
      })
      // smoke from the chimney
      S.mover((g) => { const puffs = [0, 1, 2, 3].map(() => { const p = Shapes.form((f) => { f.ball(0.2, [0xeadfef, 0xffffff], 0, 0, 0); f.ball(0.15, [0xeadfef, 0xffffff], 0.16, 0.04, 0.05) }); g.add(p); return p }); g.position.set(11.6, 8.6, -7); return (t) => { puffs.forEach((p, i) => { const k = (t * 0.16 + i / 4) % 1; p.position.set(Math.sin(t * 0.7 + i) * 0.15 + k * 0.7, k * 2.4, k * 0.3); p.scale.setScalar((0.4 + k * 1.3) * Math.min(1, (1 - k) * 4)) }) } })
    },
    // what lies over one who sleeps: each has a half of the bed
    quilt () { return Shapes.form((f) => { f.soft(0.92, 0.4, 1.85, 0.14, SKY, 0, -0.07, 0); f.soft(0.94, 0.41, 0.26, 0.14, [0xe9f1f8, 0xffffff], 0, -0.065, -0.82); for (let i = 0; i < 6; i++) f.star(0.08, i % 2 ? 0xfffaf2 : 0xf6dc98, -0.2 + (i % 2) * 0.4, 0.125, -0.35 + Math.floor(i / 2) * 0.48, -Math.PI / 2) }) }
  }
})()
