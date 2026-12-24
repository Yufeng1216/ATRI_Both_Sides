// Where one waits for the whale bus: a small shelter by the sign on every planet but her own, each in the
// manner of its planet. AT: [x, z, turned] from the planet's middle; its own front looks to +z. SIT: its two seats.
/* global Shapes, TimberKit, THREE */
'use strict'
const Shelters = (() => {
  const { sin, cos, PI } = Math; const H = PI / 2; const both = [-1, 1]
  const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i * 2 * PI / n))
  const AT = { prince: [-6.9, 7.6, 1.9], sponge: [-6.9, 10, H], wars: [-5.4, 13.9, PI - 0.35], tokyo: (typeof module !== 'undefined' ? require('./tokyo_sites') : window.Sites).spot('odaiba', ...[-9.1, -0.5, H]), bamboo: [-6.9, 10, H], kyoto: [5.9, 9.9, H] }
  const HIGH = 0.5 // the seat
  const GOLD = [0xd9a33a, 0xffe08a]
  // a wall with round holes
  function holed (f, w, h, d, c, holes, ...at) { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map((p) => new THREE.Vector2(...p))); for (const [x, y, r] of holes) { const p = new THREE.Path(); p.absarc(x, y, r, 0, 2 * PI, true); s.holes.push(p) } const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -d / 2); f.add(g, c, ...at) }

  const DRAW = {
    // the crate the sheep lives in: three holes to look through, a bench, his scarf left on the corner
    prince (f) {
      const wood = [0xa9713c, 0xe6b678]; const light = [0xc08a50, 0xf4cf98]; const nail = 0x5a4632; f.shade(1.6, 0, 0, 1.1)
      f.box(2.8, 0.12, 1.6, light, 0, 0.06, 0); each(5, (j) => f.box(2.8, 0.02, 0.03, nail, 0, 0.125, -0.64 + j * 0.32))
      holed(f, 2.7, 2.05, 0.09, wood, [[-0.72, 1.35, 0.2], [0, 1.35, 0.2], [0.72, 1.35, 0.2]], 0, 0.12, -0.72); for (const x of [-0.72, 0, 0.72]) for (const s of both) f.ring(0.2, 0.025, light, x, 1.47, -0.72 + s * 0.05)
      for (const s of both) { for (let j = 0; j < 4; j++) f.box(0.08, 0.47, 1.36, j % 2 ? wood : light, s * 1.33, 0.38 + j * 0.51, -0.03); for (const z of [-0.66, 0.62]) { f.box(0.14, 2.12, 0.14, light, s * 1.33, 1.15, z); for (let j = 0; j < 4; j++) f.ball(0.02, nail, s * 1.41, 0.4 + j * 0.51, z) } f.at(s * 1.375, 1.14, -0.03, 0, () => f.box(0.04, 0.14, 1.9, light, 0, 0, 0, s * 0.98)) }
      f.turn(0, 2.25, 0.04, 0.09, 0, 0, () => { each(5, (j) => f.box(2.98, 0.08, 0.35, j % 2 ? wood : light, 0, 0, -0.76 + j * 0.37)); for (const x of [-1.1, 1.1]) f.box(0.14, 0.06, 1.86, light, x, 0.06, -0.02) })
      f.box(2.5, 0.09, 0.5, light, 0, HIGH - 0.05, -0.38); for (const x of [-1, 0, 1]) f.box(0.09, HIGH - 0.14, 0.4, wood, x, 0.25, -0.38)
      f.at(-1.02, 0.12, 0.3, 0.5, () => { const wool = [0xe9e2d6, 0xffffff]; each(9, (j, a) => f.ball(0.12, wool, 0.16 * sin(a), 0.27 + 0.03 * cos(a * 3), 0.2 * cos(a))); f.egg(0.2, 0.18, 0.26, wool, 0, 0.27, 0); f.egg(0.08, 0.1, 0.1, 0x5a4a48, 0, 0.36, 0.29); for (const s of both) { f.egg(0.06, 0.025, 0.035, 0x5a4a48, s * 0.1, 0.42, 0.25, 0, 0, -s * 0.4); f.ball(0.016, 0xffffff, s * 0.035, 0.385, 0.38) } f.egg(0.08, 0.05, 0.07, wool, 0, 0.46, 0.24); for (const [x, z] of [[-0.09, 0.14], [0.09, 0.14], [-0.09, -0.14], [0.09, -0.14]]) f.rod(0.03, 0.03, 0.16, 0x5a4a48, x, 0.08, z) }) // the one inside
      f.tube([[1.38, 2.36, 0.72], [1.43, 2.2, 0.84], [1.4, 1.7, 0.8], [1.46, 1.2, 0.86]], 0.07, GOLD, 0.09); f.tube([[1.3, 2.36, 0.5], [1.4, 2.4, 0.74], [1.18, 2.1, 0.87], [1.12, 1.6, 0.83]], 0.07, GOLD, 0.085) // the scarf
      f.rod(0.035, 0.045, 1.05, light, -1.25, 2.8, -0.66); f.as('glow', () => f.star(0.24, [0xffc94a, 0xfff2a8], -1.25, 3.42, -0.66)); f.as('glow', () => f.ball(0.1, 0xfff0b0, 0, 2.0, 0.2)); f.rod(0.01, 0.01, 0.16, nail, 0, 2.15, 0.2); f.lathe([[0.03, 0.1], [0.15, 0]], GOLD, 0, 2.02, 0.2)
      for (const [x, z, s] of [[1.62, 0.5, 1], [-1.66, -0.3, 0.8]]) f.at(x, 0, z, 0, s, () => { for (let j = 0; j < 6; j++) f.tube([[0, 0, 0], [0.05 * sin(j), 0.2, 0.05 * cos(j)], [0.13 * sin(j), 0.36, 0.13 * cos(j)]], 0.016, [0x5f8a4a, 0xc9d87a], 0.004); f.star(0.07, GOLD, 0.02, 0.4, 0, 0.6) })
    },
    // an open scallop: the upper shell is the roof, a cushion on the lower one, a pearl for a lamp
    sponge (f) {
      const pink = [0xe87f94, 0xffd3cf]; const inner = [0xffb9b4, 0xfff0e2]; const coral = [0xe2604c, 0xffa27c]; const sand = [0xd9c08a, 0xfff0c4]; f.shade(1.7, 0, 0, 1.2)
      const shell = (w, h, c, bulge, thick) => { const N = 48; const M = 10; const g = new THREE.PlaneGeometry(1, 1, N, M); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (i % (N + 1)) / N; const v = Math.floor(i / (N + 1)) / M; const a = (u - 0.5) * 2.75; const rib = 0.5 + 0.5 * cos(u * 9 * 2 * PI - PI); const r = v * (1 + 0.055 * rib * v); p.setXYZ(i, w * r * sin(a), h * (0.13 + r * cos(a) * 0.87), bulge * sin(Math.min(1, v * 1.05) * PI * 0.5) * (1 - 0.25 * v) - thick * rib * v) } g.computeVertexNormals(); f.add(g, c) }
      f.turn(0, -0.2, -0.78, 0.2, 0, 0, () => { shell(1.72, 2.78, pink, -0.5, 0.09); f.at(0, 0.04, 0.17, 0, [0.965, 0.965, 1], () => shell(1.72, 2.78, inner, -0.46, 0.09)) }); f.at(0, 0.2, -0.86, 0, [1, 1, 0.5], () => f.ball(0.3, pink, 0, 0, 0))
      f.lathe([[1.5, 0], [1.62, 0.07], [1.5, 0.17], [0, 0.2]], sand, 0, 0, -0.05, 0, 0, 0, { scale: [1, 1, 0.68] }); f.at(0, 0.36, -0.36, 0, [1.22, 1, 0.44], () => { f.lathe([[0.86, -0.18], [1, -0.05], [0.98, 0.07], [0.8, 0.14], [0, 0.15]], [0x4fa8c8, 0xa8e4ee], 0, 0, 0); each(16, (j, a) => f.egg(0.13, 0.07, 0.15, inner, 0.98 * sin(a), -0.09, 0.98 * cos(a))) })
      for (const s of both) { for (const [x, z, h, k] of [[1.42, 0.46, 1.15, 1], [1.62, 0.02, 0.8, 0.8]]) f.at(s * x, 0, z, s, k, () => { f.tube([[0, 0, 0], [0.04, h * 0.5, 0.02], [-0.03, h, 0]], 0.1, coral, 0.07); f.tube([[0.03, h * 0.45, 0], [0.24, h * 0.62, 0.04], [0.27, h * 0.92, 0.04]], 0.07, coral, 0.055); f.tube([[0.02, h * 0.62, 0], [-0.2, h * 0.75, -0.03], [-0.22, h * 1.05, -0.03]], 0.065, coral, 0.05); for (const [a, b] of [[-0.03, h], [0.27, h * 0.92], [-0.22, h * 1.05]]) f.ball(0.075, [0xff9c80, 0xffe0c8], a, b, 0) }) }
      f.tube([[0, 2.42, -0.95], [0, 2.38, -0.4], [0, 2.2, -0.18]], 0.035, coral, 0.025); f.as('glow', () => f.ball(0.19, [0xffe9d8, 0xffffff], 0, 2.0, -0.18)); f.lathe([[0.03, 0.2], [0.13, 0.16], [0.16, 0.08]], GOLD, 0, 2, -0.18)
      f.at(1.0, 0.18, 0.5, 0, () => { f.star(0.19, [0xf0803a, 0xffc070], 0, 0.04, 0, -H, 0, 0.4) }); f.at(-1.0, 0.2, 0.52, 0.7, () => { f.cone(0.1, 0.3, [0xf0e0c0, 0xffffff], 0, 0.09, 0, H); f.ball(0.09, inner, 0, 0.09, -0.12) })
      f.as('glass', () => { for (const [x, y, z, r] of [[1.5, 1.9, 0.3, 0.12], [1.68, 2.3, 0.2, 0.08], [-1.55, 1.7, 0.4, 0.09], [-1.4, 2.2, 0.3, 0.14]]) f.ball(r, 0xe8fbff, x, y, z) })
    },
    // half a clay dome with a striped awning, a mast that listens to the sky and a machine that drips water
    wars (f) {
      const clay = [0xb98a5e, 0xf0d2a4]; const dark = [0x8a6242, 0xc99a6c]; const steel = [0x6d7480, 0xc4ccd2]; const rust = [0xa8502c, 0xe08a50]; f.shade(1.8, 0, 0, 1.4)
      const gap = 0.92; for (const [r, c] of [[1.62, clay], [1.48, [0x9a7048, 0xdab47e]]]) { const g = new THREE.SphereGeometry(r, 36, 14, H + gap, 2 * PI - 2 * gap, 0, H); f.add(g, c, 0, 0.02, 0, 0, 0, 0, { scale: [1, 1.32, 0.86] }) }
      { const arch = (s) => each(13, (j) => { const a = j / 12 * H; const q = H + s * gap; return [-1.55 * cos(q) * sin(a), 0.02 + 1.55 * 1.32 * cos(a), 1.55 * 0.86 * sin(q) * sin(a)] }); for (const s of both) f.tube(arch(s), 0.115, clay) }
      f.lathe([[1.75, 0], [1.72, 0.1], [0, 0.12]], dark, 0, 0, 0, 0, 0, 0, { scale: [1, 1, 0.86] }); f.lathe([[0.3, 0], [0.34, 0.1], [0.2, 0.2], [0.16, 0.34], [0, 0.36]], dark, 0, 2.05, -0.05)
      f.box(1.9, 0.12, 0.5, [0x9a6a40, 0xd9a468], 0, HIGH - 0.06, -0.5); f.box(1.7, 0.36, 0.34, clay, 0, 0.26, -0.56); f.soft(0.8, 0.06, 0.46, 0.02, [0x4a7a86, 0x9cc4c0], -0.42, HIGH + 0.02, -0.5); for (let j = 0; j < 3; j++) f.box(0.08, 0.065, 0.47, rust, -0.68 + j * 0.25, HIGH + 0.021, -0.5)
      // the cloth over the way in, on two leaning poles
      for (const s of both) { f.rod(0.04, 0.05, 2.0, dark, s * 1.12, 0.98, 1.36, -0.06, 0, s * 0.03); f.tube([[s * 1.1, 1.95, 1.33], [s * 1.5, 0.9, 1.7], [s * 1.7, 0.02, 1.9]], 0.012, 0x5a4632) } { const g = new THREE.PlaneGeometry(1, 1, 24, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (i % 25) / 24; const v = Math.floor(i / 25) / 6; p.setXYZ(i, (u - 0.5) * 2.36, 2.16 - v * 0.2 - 0.16 * sin(v * PI) - 0.03 * sin(u * 9) * v, 0.36 + v * 1.06) } g.computeVertexNormals(); f.add(g, [0xc98a54, 0xf6d9a4]); for (const k of [-0.72, 0, 0.72]) { const q = g.clone(); const w = q.attributes.position; for (let i = 0; i < w.count; i++) w.setXYZ(i, k + w.getX(i) * 0.11, w.getY(i) + 0.014, w.getZ(i)); f.add(q, rust) } }
      // mast, dish, lamps, a pipe, a water machine
      f.rod(0.035, 0.05, 1.5, steel, -0.75, 2.4, -0.75); for (const [y, w] of [[2.75, 0.5], [2.95, 0.36], [3.1, 0.2]]) f.rod(0.015, 0.015, w, steel, -0.75, y, -0.75, 0, 0, H); f.as('glow', () => f.ball(0.05, 0xff6a4a, -0.75, 3.18, -0.75)); f.rod(0.03, 0.04, 0.5, steel, 0.62, 1.95, -0.55); f.turn(0.62, 2.12, -0.55, 0.75, 0.35, 0, () => { f.lathe([[0, 0], [0.2, 0.05], [0.34, 0.18], [0.31, 0.18], [0.18, 0.08], [0, 0.03]], steel, 0, 0.1, 0); f.rod(0.014, 0.014, 0.26, steel, 0, 0.22, 0); f.ball(0.035, rust, 0, 0.35, 0) })
      for (const s of both) { f.rod(0.09, 0.11, 0.1, steel, s * 1.3, 1.5, 0.75, H); f.as('glow', () => f.egg(0.075, 0.075, 0.05, [0xffc06a, 0xfff2c0], s * 1.3, 1.5, 0.82)) } f.tube([[1.5, 0.05, -0.4], [1.62, 0.7, -0.35], [1.35, 1.3, -0.3]], 0.06, steel); f.ring(0.075, 0.02, rust, 1.6, 0.7, -0.35, H)
      f.at(1.85, 0, 0.75, 0, () => { f.rod(0.17, 0.2, 0.7, steel, 0, 0.35, 0); for (let j = 0; j < 4; j++) f.rod(0.22 - j * 0.02, 0.22 - j * 0.02, 0.04, clay, 0, 0.82 + j * 0.13, 0); f.rod(0.07, 0.07, 1.4, steel, 0, 0.75, 0); f.ball(0.09, steel, 0, 1.46, 0); f.as('glow', () => f.box(0.1, 0.05, 0.02, 0x7fe0c0, 0, 0.5, 0.19)) }); f.soft(0.5, 0.4, 0.42, 0.04, rust, -1.5, 0.2, 0.92, 0, 0.4); f.box(0.3, 0.02, 0.03, steel, -1.5, 0.42, 0.98, 0, 0.4)
    },
    // an old bus stop of wood under a tin roof: enamel signs, a timetable, cushions, a machine for hot tea
    tokyo (f) {
      const wood = [0x6a4636, 0xa87a58]; const board = [0x8a6248, 0xc49a70]; const tin = [0x3f6f78, 0x8cbcc0]; f.shade(1.7, 0, 0, 1)
      f.box(3, 0.14, 1.6, [0x8c8f98, 0xc6c7ca], 0, 0.06, 0); for (const s of both) { for (const z of [-0.64, 0.6]) f.box(0.12, 2.3 + (z > 0 ? 0.16 : 0), 0.12, wood, s * 1.32, 1.28, z); f.box(0.06, 1.05, 1.15, board, s * 1.32, 0.68, -0.05); for (let j = 0; j < 4; j++) f.box(0.07, 1.05, 0.012, wood, s * 1.32, 0.68, -0.45 + j * 0.27); f.box(0.09, 0.09, 1.3, wood, s * 1.32, 1.24, -0.02); f.turn(s * 1.32, 2.15, 0.32, 0.75, 0, 0, () => f.box(0.07, 0.6, 0.07, wood, 0, 0, 0)) }
      f.box(2.6, 2.05, 0.06, board, 0, 1.16, -0.64); for (let j = 0; j < 13; j++) f.box(0.014, 2.05, 0.07, wood, -1.2 + j * 0.2, 1.16, -0.636); f.box(2.7, 0.1, 0.1, wood, 0, 2.2, -0.6).box(2.9, 0.14, 0.12, wood, 0, 2.42, 0.6)
      f.turn(0, 2.55, 0.02, 0.1, 0, 0, () => { f.box(3.2, 0.05, 1.86, tin, 0, 0, 0); for (let j = 0; j < 17; j++) f.rod(0.035, 0.035, 1.88, tin, -1.56 + j * 0.195, 0.03, 0, H); f.box(3.24, 0.12, 0.05, wood, 0, -0.03, 0.93) }); for (const [x, z] of [[-1.1, -0.3], [0.9, 0.3]]) f.rock(0.13, 0.08, 0.11, [0x7a7f88, 0xb6bcc4], x, 2.62 - z * 0.1, z, { fine: 1, seed: 4 })
      f.box(2.3, 0.07, 0.46, board, 0, HIGH - 0.06, -0.36); for (const x of [-1.02, 0, 1.02]) f.box(0.08, HIGH - 0.2, 0.4, wood, x, 0.27, -0.36); for (const x of [-0.55, 0.55]) { f.soft(0.52, 0.07, 0.42, 0.03, [0x2f4f86, 0x5f86c0], x, HIGH + 0.01, -0.36); for (let j = 0; j < 4; j++) f.box(0.05, 0.004, 0.05, 0xf2ead8, x - 0.15 + j * 0.1, HIGH + 0.048, -0.42 + (j % 2) * 0.12) }
      f.rod(0.008, 0.008, 0.3, 0x302f39, 0, 2.3, 0.1); f.lathe([[0.03, 0.13], [0.06, 0.1], [0.2, 0.01], [0.2, 0]], [0x2f6b62, 0xe8f0ea], 0, 2.05, 0.1); f.as('glow', () => f.ball(0.065, 0xfff0b8, 0, 2.05, 0.1))
      f.at(1.85, 0, -0.2, 0, () => { f.soft(0.72, 1.7, 0.6, 0.05, [0xc23524, 0xf0563a], 0, 0.86, 0); f.as('glow', () => f.box(0.58, 0.74, 0.03, 0xf4fbff, 0, 1.2, 0.3)); for (let r = 0; r < 3; r++) { for (let j = 0; j < 4; j++) f.rod(0.045, 0.045, 0.17, [0x3a8fd0, 0xffbb48, 0x4aa66a, 0x7a4a2c, 0xe84a32][(j + r * 2) % 5], -0.2 + j * 0.135, 0.97 + r * 0.24, 0.34); f.box(0.56, 0.025, 0.06, [0xe84a32, 0x3a8fd0][r % 2], 0, 0.865 + r * 0.24, 0.33) } f.box(0.46, 0.18, 0.04, 0x302f39, -0.04, 0.32, 0.3).box(0.07, 0.18, 0.04, [0x7f8fa3, 0xd5dee8], 0.26, 0.6, 0.31) })
      f.rod(0.03, 0.03, 1.3, wood, -1.62, 0.65, 0.42); f.box(0.5, 0.62, 0.05, wood, -1.62, 1.5, 0.42); for (const [x, c] of [[-1.66, 0xf49ab2], [-1.9, 0x8fc4f0]]) { f.lathe([[0.1, 0], [0.14, 0.2], [0.13, 0.22], [0, 0.2]], [0xa85a3a, 0xd98a60], x, 0, 0.05); for (let j = 0; j < 7; j++) f.ball(0.06, j % 2 ? c : [0x3f8a55, 0x9cc76a], x + 0.09 * sin(j * 2.4), 0.3 + 0.03 * (j % 3), 0.05 + 0.09 * cos(j * 2.4)) }
      f.at(-1.0, 0.14, 0.3, -0.5, () => { const fur = [0x2f2c36, 0x4f4a58]; f.egg(0.13, 0.17, 0.14, fur, 0, 0.16, -0.04); f.egg(0.08, 0.11, 0.05, 0xffffff, 0, 0.15, 0.07); f.egg(0.11, 0.09, 0.09, fur, 0, 0.36, 0.02); for (const s of both) { f.cone(0.035, 0.08, fur, s * 0.06, 0.45, 0.01); f.ball(0.02, 0xffd85a, s * 0.04, 0.37, 0.1) } f.tube([[0.08, 0.04, -0.1], [0.22, 0.04, 0], [0.16, 0.05, 0.15]], 0.03, fur) })
    },
    // a pavilion: four posts, a leaning rail to sit against, tea on the low table, a lantern
    bamboo (f) {
      const { tile, beam, lacquer, brass, stone, red, shade, pole, roof, lantern, dou } = TimberKit; const jade = [0x4f8a72, 0xa8d8bc]; shade(f, 1.7, 1.2)
      f.box(2.9, 0.22, 1.75, stone, 0, 0.08, 0.02); f.box(1.1, 0.12, 0.3, stone, 0, 0.05, 1.02); for (const x of [-1.22, 1.22]) for (const z of [-0.62, 0.66]) { pole(f, x, z, 2.4, 0.075, lacquer); f.rod(0.13, 0.15, 0.14, stone, x, 0.25, z) }
      for (const z of [-0.62, 0.66]) f.box(2.75, 0.13, 0.11, beam, 0, 2.2, z); for (const s of both) f.box(0.11, 0.13, 1.5, beam, s * 1.22, 2.2, 0.02); for (const s of both) for (const z of [0.72]) f.plate([[0, 0], [s * -0.44, 0], [s * -0.4, -0.07], [s * -0.14, -0.12], [s * -0.06, -0.36], [0, -0.36]], 0.04, brass, s * 1.15, 2.14, z)
      f.at(0, 0, 0.02, 0, () => { roof(f, 2.36, 1.82, 1.32, 0.95, tile, 0.4) }); f.lathe([[0.1, 0], [0.16, 0.12], [0.07, 0.26], [0.09, 0.32], [0, 0.46]], brass, 0, 3.36, 0.02); dou(f, 0, 2.42, 0.68, 0.45)
      f.box(2.42, 0.08, 0.44, lacquer, 0, HIGH - 0.04, -0.42); for (const x of [-1.05, -0.35, 0.35, 1.05]) f.box(0.08, 0.28, 0.36, beam, x, 0.32, -0.42); for (let j = 0; j < 15; j++) f.tube([[-1.05 + j * 0.15, HIGH, -0.6], [-1.05 + j * 0.15, HIGH + 0.2, -0.7], [-1.05 + j * 0.15, HIGH + 0.42, -0.72]], 0.02, jade); f.rod(0.035, 0.035, 2.4, lacquer, 0, HIGH + 0.44, -0.72, 0, 0, H)
      for (const s of both) { f.box(0.07, 0.07, 1.1, lacquer, s * 1.22, 0.78, 0.02); for (let j = 0; j < 5; j++) f.box(0.04, 0.42, 0.04, jade, s * 1.22, 0.55, -0.4 + j * 0.21) }
      f.at(0.98, 0.19, 0.28, 0, () => { f.rod(0.2, 0.2, 0.05, lacquer, 0, 0.36, 0); f.rod(0.06, 0.12, 0.34, beam, 0, 0.17, 0); f.lathe([[0.05, 0], [0.1, 0.05], [0.09, 0.12], [0.03, 0.15], [0, 0.17]], jade, -0.04, 0.385, -0.02); f.tube([[0.05, 0.45, -0.02], [0.11, 0.48, -0.02], [0.13, 0.52, -0.02]], 0.014, jade); f.lathe([[0.03, 0], [0.05, 0.05], [0, 0.03]], [0xe9eef0, 0xffffff], 0.08, 0.385, 0.11) }) // tea for whoever waits
      lantern(f, -1.0, 1.72, 0.66, 0.72); f.box(0.02, 0.2, 0.02, beam, -1.0, 2.08, 0.66); lantern(f, 1.0, 1.72, 0.66, 0.72); f.box(0.02, 0.2, 0.02, beam, 1.0, 2.08, 0.66); f.box(1.02, 0.34, 0.06, beam, 0, 2.62, 1.2, -0.3); f.box(0.9, 0.24, 0.05, red, 0, 2.62, 1.225, -0.3)
    }
  }
  // Kyoto's: a waiting arbour of a tea garden, thatch over crooked posts, a round window of bamboo
  DRAW.kyoto = (f) => window.KyotoKit.arbour(f, HIGH)
  const BOARDS = {
    kyoto: [{ t: '鯨待合', at: [0, 2.02, 0.86], w: 0.9, h: 0.26, bg: '#3a2a22', fg: '#f3dfae', dim: true }],
    tokyo: [{ t: 'バスのりば', at: [0, 2.42, 0.67], w: 1.5, h: 0.2, bg: '#1f4f86', fg: '#ffffff', dim: true }, { t: '時刻表\n朝 6 18 40\n昼 5 25 45\n夜 10 30', at: [-1.62, 1.5, 0.452], w: 0.42, h: 0.54, bg: '#fbf6e6', dim: true }, { t: '大肥鱼', at: [-0.78, 1.55, -0.59], w: 0.62, h: 0.36, bg: '#c8352a', fg: '#fff2c0', rim: '#fff2c0', dim: true }, { t: 'お茶', at: [0.02, 1.62, -0.59], w: 0.3, h: 0.52, down: true, bg: '#2f7a4a', fg: '#ffffff', rim: '#ffffff', dim: true }, { t: 'ラムネ', at: [0.74, 1.55, -0.59], w: 0.66, h: 0.34, bg: '#2f86c4', fg: '#ffffff', rim: '#ffe14a', dim: true }],
    bamboo: [{ t: '候鲸亭', at: [0, 2.62, 1.262], w: 0.84, h: 0.21, rx: -0.3, bg: '#a3261f', fg: '#ffe08a', dim: true }]
  }
  const turned = (key, x, z) => { const [a, b, r] = AT[key]; return [a + x * cos(r) + z * sin(r), b - x * sin(r) + z * cos(r)] }
  const DEEP = { prince: -0.2, sponge: -0.22, wars: -0.36, tokyo: -0.2, bamboo: -0.26, kyoto: -0.4 }
  const SIT = (key) => [-0.55, 0.55].map((x) => { const [a, b] = turned(key, x, DEEP[key]); return { at: [a, 64 + HIGH - 0.25, b], yaw: AT[key][2] + PI, look: AT[key][2] + PI + 2.5 } }) // (seen from the front: the wall is right behind one)
  // the scene's jobs: the shelter, and its boards
  const build = (key, scene) => { if (!AT[key]) return; const [x, z, r] = AT[key]; scene.put(x, z, r, (f) => { DRAW[key](f); for (const b of BOARDS[key] || []) f.sign({ dots: 160, ...b }) }) }
  return { AT, SIT, DRAW, BOARDS, build }
})()
if (typeof module !== 'undefined') module.exports = Shelters
if (typeof window !== 'undefined') window.Shelters = Shelters
