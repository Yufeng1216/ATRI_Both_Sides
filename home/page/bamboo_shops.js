// Three more doors of the valley of peace: the steamed buns and the sugar pictures at the crossing, and the
// kung fu hall up the east street with its yard. Joinery from bamboo.js, boards by signs.js; who keeps
// shop and who trains there: kungfu.js, ../npcs.json. Each own front looks to +z. Set out by bamboo_town.js.
/* global Shapes, TimberKit, Signs, THREE */
'use strict'
const BambooShops = (() => {
  const { sin, cos, PI } = Math; const { tile, beam, lacquer, lime, brass, stone, leaf, pine, red, each, shade, pole, roof, lantern, lattice, dou, door } = TimberKit
  const H = PI / 2; const both = [-1, 1]; const CANE = [0xb98a4a, 0xecca86]; const WARE = [0xe9eef0, 0xffffff]; const DOUGH = [0xf0e6d0, 0xffffff]; const SUGAR = [0xc9701a, 0xffc04a]; const mat = [0xb79a62, 0xe6cf9a]
  const HALL = Spots.bamboo.hall // the kung fu hall: 8 wide, 7.5 deep
  // what the plan has to keep free: [x, z, turned, half its width, back, front]
  const BOX = [...HALL, 4.05, 3.7, 3.75]
  const at = (x, z, [a, b, r] = HALL) => [a + x * cos(r) + z * sin(r), b - x * sin(r) + z * cos(r)]

  const steamer = (f, x, y, z, n, r = 0.3, open = false) => { for (let i = 0; i < n; i++) { f.rod(r, r, 0.15, CANE, x, y + 0.08 + i * 0.16, z); for (const h of [0.012, 0.145]) f.ring(r, 0.015, 0x9a6f35, x, y + h + i * 0.16, z, H) } if (open) each(5, (j, a) => bun(f, x + r * 0.55 * sin(a), y + n * 0.16 + 0.02, z + r * 0.55 * cos(a), 0.095)); else { f.lathe([[r, 0], [r * 0.6, 0.07], [0, 0.1]], CANE, x, y + n * 0.16, z); f.ball(0.03, 0x9a6f35, x, y + n * 0.16 + 0.11, z) } }
  const bun = (f, x, y, z, r) => { f.lathe([[r * 0.86, 0], [r, r * 0.4], [r * 0.72, r * 0.9], [r * 0.16, r * 1.12], [0, r * 1.05]], DOUGH, x, y, z); f.ball(r * 0.15, 0xe8604c, x, y + r * 1.1, z) }

  // Buns: a wide shop window on the street, steamers piled to the eaves, stools at a table before it
  function bao (f) {
    const W = 1.75; const B = -1.35; const Z = 0.55; const TOP = 2.95; shade(f, 2, 1.7); f.box(3.8, 0.3, 2.3, stone, 0, 0.08, -0.4)
    for (const x of [-W, W]) for (const z of [B, Z]) pole(f, x, z, TOP, 0.09, lacquer); f.box(2 * W, 2.6, 0.1, lime, 0, 1.5, B); for (const s of both) { f.box(0.09, 2.6, 1.85, lime, s * W, 1.5, -0.4); f.box(0.12, 0.8, 1.86, lacquer, s * W, 0.62, -0.4); f.at(s * W, 1.75, -0.4, s * H, () => lattice(f, 0, 0, 0.02, 0.8, 0.8)) }
    for (const z of [B, Z]) f.box(2 * W + 0.3, 0.14, 0.13, beam, 0, 2.8, z); for (const x of [-W, W]) dou(f, x, TOP + 0.02, Z + 0.04, 0.55); f.at(0, 0, -0.4, 0, () => roof(f, TOP, W + 0.6, 1.62, 1.15, tile, 0.66))
    // the counter: red boards below, a plank with the open steamers above
    f.box(2.7, 0.72, 0.3, red, -0.25, 0.58, 0.42); each(6, (j) => f.box(0.05, 0.6, 0.03, brass, -1.5 + j * 0.5, 0.58, 0.585)); f.box(2.9, 0.08, 0.52, lacquer, -0.25, 0.98, 0.42)
    steamer(f, -1.2, 1.02, 0.4, 2, 0.27, true); steamer(f, -0.55, 1.02, 0.4, 1, 0.27, true); steamer(f, 0.72, 1.02, 0.4, 3, 0.24); f.box(0.55, 0.03, 0.36, CANE, 0.1, 1.035, 0.42); each(6, (j) => bun(f, -0.06 + (j % 3) * 0.16, 1.05, 0.34 + (j > 2 ? 0.17 : 0), 0.075))
    // within: a stove with a tower of steamers, sacks of flour, a rolling board, a rail of ladles
    f.box(1.1, 0.68, 0.62, [0x8a5140, 0xbd7a5c], -1.05, 0.55, -0.98); f.as('glow', () => f.box(0.3, 0.24, 0.02, [0xffc04a, 0xff6a2a], -1.05, 0.46, -0.66)); steamer(f, -1.05, 0.9, -0.98, 6, 0.33); steamer(f, -0.35, 0.24, -1.0, 4, 0.28)
    f.box(1.1, 0.07, 0.55, CANE, 1.05, 0.92, -0.98); for (const x of [0.56, 1.54]) f.box(0.07, 0.68, 0.45, beam, x, 0.56, -0.98); f.egg(0.18, 0.08, 0.14, DOUGH, 0.85, 1.0, -0.98); f.rod(0.03, 0.03, 0.46, CANE, 1.25, 0.99, -0.9, 0, 0.4, H); each(3, (j) => f.lathe([[0.13, 0], [0.19, 0.14], [0.15, 0.32], [0.07, 0.38], [0.11, 0.44]], [0xd8c8a4, 0xfaf2da], 1.5 - j * 0.03, 0.24, -0.35 + j * 0.34)); f.box(2.4, 0.05, 0.22, lacquer, 0.2, 1.95, -1.2); each(8, (j) => f.lathe([[0.05, 0], [0.12, 0.06], [0, 0.03]], j % 3 ? WARE : [0x3f7fae, 0x9fd0e8], -0.8 + j * 0.28, 1.98, -1.2)); f.box(0.9, 0.2, 0.7, lacquer, 0.2, 0.3, -0.3)
    for (const s of both) lantern(f, s * (W + 0.25), 2.35, Z + 0.35, 0.9); each(3, (j) => f.plate([[-0.5, 0], [0.5, 0], [0.48, -0.36], [0, -0.42], [-0.48, -0.36]], 0.02, [0xb3322a, 0xe8604c], (j - 1) * 1.08, 2.72, Z + 0.08, 0.06))
    f.at(0, 0, 1.52, 0, () => { f.box(1.5, 0.07, 0.5, lacquer, 0, 0.68, 0); for (const s of both) f.box(0.08, 0.64, 0.4, beam, s * 0.6, 0.33, 0); f.lathe([[0.16, 0], [0.18, 0.02], [0, 0.015]], WARE, -0.4, 0.72, 0); each(3, (j, a) => bun(f, -0.4 + 0.075 * sin(a), 0.74, 0.075 * cos(a), 0.075)); f.lathe([[0.05, 0], [0.09, 0.07], [0.05, 0.14], [0, 0.15]], [0x3f7fae, 0x9fd0e8], 0.02, 0.72, 0.02); f.lathe([[0.03, 0], [0.05, 0.05], [0, 0.03]], WARE, 0.3, 0.72, 0.06) }); for (const x of [-0.45, 0.45]) f.at(x, 0, 1.94, 0, () => { f.rod(0.19, 0.17, 0.07, lacquer, 0, 0.42, 0); each(4, (j, a) => f.rod(0.024, 0.028, 0.42, beam, 0.12 * sin(a + 0.78), 0.2, 0.12 * cos(a + 0.78), 0.14 * cos(a + 0.78), 0, -0.14 * sin(a + 0.78))) })
    f.turn(0, 3.42, Z + 0.72, -0.16, 0, 0, () => { f.box(1.72, 0.6, 0.08, beam, 0, 0, 0) }); f.at(W + 0.05, 1.9, Z + 0.12, 0, () => f.box(0.4, 0.95, 0.05, beam, 0, 0, 0))
  }
  // Steam from an open lid
  const steam = (spots) => (g) => { const all = spots.flatMap(([x, y, z], k) => [0, 1, 2].map((j) => { const p = Shapes.form((f) => f.as('glass', () => { f.ball(0.13, 0xffffff, 0, 0, 0); f.ball(0.09, 0xffffff, 0.09, 0.05, 0.03) })); p.k = j / 3 + k * 0.17; p.from = [x, y, z]; g.add(p); return p })); return (t) => { for (const p of all) { const k = (t * 0.24 + p.k) % 1; p.position.set(p.from[0] + 0.08 * sin(t + p.k * 9), p.from[1] + k * 0.85, p.from[2]); p.scale.setScalar(0.4 + 0.9 * k) } } }

  // Pictures of sugar: a barrow under a great paper parasol, the wheel with the animals on it to spin
  function sugar (f) {
    shade(f, 1.3, 0.9); for (const s of both) f.at(s * 0.86, 0.36, -0.2, H, () => { f.ring(0.34, 0.035, beam, 0, 0, 0); each(8, (j, a) => f.rod(0.013, 0.013, 0.34, lacquer, 0.17 * sin(a), 0.17 * cos(a), 0, 0, 0, -a)); f.ball(0.05, brass, 0, 0, 0) }); f.box(1.6, 0.5, 0.8, lacquer, 0, 0.62, -0.1); for (const x of [-0.5, 0, 0.5]) { f.box(0.44, 0.34, 0.03, red, x, 0.62, 0.31); f.ball(0.025, brass, x, 0.62, 0.34) } f.box(1.8, 0.06, 0.95, beam, 0, 0.9, -0.1); f.box(0.85, 0.05, 0.6, [0xd9dcd4, 0xffffff], 0.36, 0.95, -0.08); for (const x of [-0.7, 0.7]) f.box(0.07, 0.4, 0.07, beam, x, 0.2, 0.34)
    // the one she is pouring, the brass pan, the wheel
    f.turn(0.36, 0.985, -0.06, -H, 0, 0, () => { f.tube([[-0.24, -0.1, 0], [-0.1, 0.12, 0], [0.08, 0.06, 0], [0.2, 0.17, 0], [0.26, 0.02, 0], [0.1, -0.08, 0], [0.02, -0.17, 0], [-0.1, -0.06, 0], [-0.24, -0.1, 0]], 0.014, SUGAR); f.rod(0.008, 0.008, 0.4, CANE, 0.05, -0.14, 0) }); f.lathe([[0.05, 0], [0.13, 0.03], [0.15, 0.09], [0.14, 0.09], [0, 0.05]], brass, -0.16, 0.93, -0.36); f.rod(0.11, 0.11, 0.02, 0xc9701a, -0.16, 0.99, -0.36); f.rod(0.013, 0.013, 0.26, beam, -0.34, 1.02, -0.36, 0, 0, H)
    f.at(-0.5, 0.94, 0.02, 0, () => { f.rod(0.28, 0.28, 0.03, CANE, 0, 0.02, 0); f.ring(0.28, 0.014, red, 0, 0.035, 0, H); each(12, (j, a) => { f.box(0.008, 0.006, 0.22, 0x7a2f22, 0.15 * sin(a), 0.038, 0.15 * cos(a), 0, a); f.ball(0.02, j % 3 ? 0xe8604c : 0x2f7a5a, 0.22 * sin(a + 0.26), 0.045, 0.22 * cos(a + 0.26)) }); f.box(0.03, 0.02, 0.42, red, 0, 0.07, 0, 0, 0.8); f.ball(0.03, brass, 0, 0.08, 0) })
    // the finished ones in a bundle of straw: dragon, butterfly, fish, rabbit, star
    f.rod(0.022, 0.026, 1.5, beam, 0.78, 1.55, -0.42); f.lathe([[0.03, 0], [0.13, 0.08], [0.15, 0.3], [0.12, 0.52], [0.03, 0.6]], mat, 0.78, 1.6, -0.42); each(9, (j, a) => f.at(0.78 + 0.13 * sin(a), 1.72 + (j % 3) * 0.17, -0.42 + 0.13 * cos(a), a, 1, () => f.turn(0, 0.1, 0.12, -0.5, 0, 0, () => { f.rod(0.007, 0.007, 0.26, CANE, 0, -0.08, 0); const k = j % 4; if (k === 0) f.star(0.09, SUGAR, 0, 0.1, 0); else if (k === 1) { for (const s of both) { f.ring(0.05, 0.013, SUGAR, s * 0.055, 0.14, 0); f.ring(0.036, 0.011, SUGAR, s * 0.045, 0.06, 0) } } else if (k === 2) { f.ring(0.07, 0.014, SUGAR, 0, 0.1, 0); f.tube([[0.07, 0.1, 0], [0.13, 0.16, 0], [0.13, 0.04, 0], [0.07, 0.1, 0]], 0.012, SUGAR) } else { f.ring(0.055, 0.014, SUGAR, 0, 0.08, 0); for (const s of both) f.tube([[s * 0.02, 0.13, 0], [s * 0.05, 0.22, 0], [s * 0.005, 0.14, 0]], 0.011, SUGAR) } })))
    // the parasol: oiled paper with a ring of flowers
    f.rod(0.03, 0.035, 2.5, CANE, -0.05, 1.9, -0.42); f.at(-0.05, 2.75, -0.42, 0, () => { f.cone(1.35, 0.5, [0xc8403a, 0xf08a5a], 0, 0.2, 0); each(24, (j, a) => f.tube([[0, 0.45, 0], [0.68 * sin(a), 0.2, 0.68 * cos(a)], [1.36 * sin(a), -0.055, 1.36 * cos(a)]], 0.012, 0x7a2f22)); each(10, (j, a) => { for (let k = 0; k < 5; k++) f.egg(0.055, 0.014, 0.055, j % 2 ? 0xfff0d8 : 0xffc4b0, 0.95 * sin(a) + 0.06 * sin(k * 1.257), 0.125 + 0.0 * k, 0.95 * cos(a) + 0.06 * cos(k * 1.257), 0.35 * cos(a), 0, -0.35 * sin(a)) }); f.ball(0.06, brass, 0, 0.5, 0) }); f.box(0.5, 0.42, 0.04, CANE, -0.42, 1.55, -0.44); for (const s of both) f.at(s * 0.62, 0, 0.92, 0, () => { f.rod(0.17, 0.15, 0.06, CANE, 0, 0.33, 0); each(3, (j, a) => f.rod(0.02, 0.022, 0.32, beam, 0.1 * sin(a), 0.16, 0.1 * cos(a))) })
  }

  // ----- the kung fu hall -----
  function dummy (f) { // the wooden man: three arms and a leg
    f.box(0.7, 0.12, 0.7, stone, 0, 0.05, 0); f.rod(0.13, 0.14, 1.55, CANE, 0, 0.85, 0); for (const y of [0.5, 1.5]) f.ring(0.135, 0.02, red, 0, y, 0, H); for (const [y, a] of [[1.35, 0.45], [1.35, -0.45], [1.0, 0]]) f.at(0, y, 0, a, () => f.rod(0.03, 0.045, 0.55, lacquer, 0, 0, 0.32, H)); f.tube([[0, 0.55, 0.1], [0, 0.6, 0.4], [0, 0.2, 0.46]], 0.045, lacquer); f.lathe([[0.14, 0], [0.15, 0.05], [0.07, 0.14], [0, 0.16]], brass, 0, 1.62, 0)
  }
  function hall (f) {
    const W = 3.85; const FRONT = 3.5; const BACK = -3.55; f.shade(4.6, 0, 0, 4.2)
    f.box(2 * W, 0.12, FRONT - BACK, stone, 0, 0.03, (FRONT + BACK) / 2); for (const s of both) for (let j = 0; j < 9; j++) f.box(0.02, 0.02, FRONT - BACK, 0x8a909a, -3.4 + j * 0.85, 0.09, (FRONT + BACK) / 2) // paving
    // black and white in the middle of the yard
    { const Y = 0.1; f.rod(1.25, 1.25, 0.04, [0xf4ecd8, 0xfffaf0], 0, Y, 1.0); f.ring(1.27, 0.05, red, 0, Y + 0.02, 1.0, H); const pts = []; const n = 14; for (let j = 0; j <= n; j++) { const a = j / n * PI; pts.push([1.18 * sin(a), 1.18 * cos(a)]) } for (let j = 1; j <= n; j++) { const a = PI - j / n * PI; pts.push([-0.59 * sin(a), -0.59 - 0.59 * -cos(PI - a) * -1]) } const half = []; for (let j = 0; j <= 24; j++) { const a = j / 24 * PI; half.push([1.18 * sin(a), 1.18 * cos(a)]) } for (let j = 0; j <= 14; j++) { const a = j / 14 * PI; half.push([0.59 * sin(a), -0.59 - 0.59 * cos(a)].map((v, k) => k ? v : -v * -1)) } for (let j = 0; j <= 14; j++) { const a = j / 14 * PI; half.push([-0.59 * sin(a), 0.59 - 0.59 * cos(a)]) } f.plate(half, 0.012, 0x2b2c38, 0, Y + 0.032, 1.0, -H, 0, 0, 0); f.rod(0.17, 0.17, 0.02, 0x2b2c38, 0, Y + 0.036, 1.59); f.rod(0.17, 0.17, 0.02, 0xfffaf0, 0, Y + 0.046, 0.41) }
    // the hall itself on its platform, open to the yard: red posts, a scroll, the great drum
    f.at(0, 0, -2.25, 0, () => {
      f.box(6.9, 0.42, 2.7, stone, 0, 0.2, 0); for (let j = 0; j < 2; j++) f.box(2.2, 0.16, 0.3, stone, 0, 0.09 + j * 0.14, 1.62 - j * 0.24); f.box(6.4, 3, 0.12, lime, 0, 1.9, -1.2); for (const s of both) { f.box(0.12, 3, 2.2, lime, s * 3.15, 1.9, -0.15); f.at(s * 3.22, 2.1, -0.2, s * H, () => lattice(f, 0, 0, 0, 1.1, 1.2)) }
      for (const x of [-3.15, -1.55, 1.55, 3.15]) { pole(f, x, 1.05, 3.65, 0.13, red); f.rod(0.2, 0.23, 0.16, stone, x, 0.5, 1.05); dou(f, x, 3.72, 1.1, 0.75) } f.box(6.7, 0.26, 0.2, beam, 0, 3.45, 1.05); each(9, (j) => f.box(0.42, 0.15, 0.05, j % 2 ? 0x5fa58c : 0xe3b64a, (j - 4) * 0.72, 3.45, 1.17))
      roof(f, 3.7, 4.25, 2.2, 1.65, tile, 0.66); f.lathe([[0.14, 0], [0.22, 0.16], [0.1, 0.36], [0.13, 0.44], [0, 0.66]], brass, 0, 5.36, 0)
      f.at(0, 0.42, -0.9, 0, () => { f.box(1.6, 0.8, 0.5, lacquer, 0, 0.4, 0); f.lathe([[0.1, 0], [0.16, 0.08], [0.13, 0.2], [0.15, 0.24], [0, 0.18]], brass, 0, 0.8, 0); each(3, (j) => f.rod(0.007, 0.007, 0.26, 0x8a4a3a, (j - 1) * 0.04, 1.1, 0)); for (const s of both) { f.lathe([[0.05, 0], [0.09, 0.12], [0.04, 0.22], [0.06, 0.28]], [0x3f7fae, 0x9fd0e8], s * 0.55, 0.8, 0); for (let j = 0; j < 4; j++) f.ball(0.06, [0xf08a9a, 0xffd0d4], s * 0.55 + 0.09 * sin(j * 1.6), 1.2 + 0.05 * (j % 2), 0.07 * cos(j * 1.6)) } })
      f.box(1.5, 2.0, 0.04, [0xf0e4c4, 0xfffaea], 0, 2.35, -1.12); for (const y of [1.33, 3.37]) f.rod(0.04, 0.04, 1.66, lacquer, 0, y, -1.1, 0, 0, H)
      f.at(2.35, 0.42, 0.1, -0.5, () => { for (const s of both) { f.box(0.1, 1.5, 0.12, red, s * 0.62, 0.72, 0); f.box(0.12, 0.1, 0.8, red, s * 0.62, 0.05, 0) } f.rod(0.6, 0.6, 0.62, red, 0, 0.95, 0, H); for (const s of both) { f.rod(0.56, 0.56, 0.03, [0xe6d6b0, 0xfff6dc], 0, 0.95, s * 0.32, H); f.ring(0.58, 0.03, brass, 0, 0.95, s * 0.3) } each(12, (j, a) => f.ball(0.022, brass, 0.55 * sin(a), 0.95 + 0.55 * cos(a), 0.34)) }) // the drum
      f.at(-2.35, 0.42, 0.05, 0.5, () => { for (const s of both) { f.rod(0.05, 0.05, 1.75, lacquer, s * 0.55, 0.88, 0); f.box(0.12, 0.08, 0.5, lacquer, s * 0.55, 0.04, 0) } f.rod(0.05, 0.05, 1.4, lacquer, 0, 1.74, 0, 0, 0, H); f.rod(0.44, 0.44, 0.05, brass, 0, 1.1, 0, H); f.ring(0.43, 0.035, brass, 0, 1.1, 0); f.lathe([[0.13, 0], [0.08, 0.05], [0, 0.07]], brass, 0, 1.1, 0.02, H); for (const s of both) f.rod(0.008, 0.008, 0.3, red, s * 0.2, 1.6, 0) }) // the gong
      for (const x of [-2.35, 0, 2.35]) lantern(f, x, 3.0, 1.35, 1.05)
    })
    // white walls with a tiled top, the gate in the middle with two stone lions
    for (const s of both) {
      f.box(0.24, 1.45, 4.6, lime, s * W, 0.75, 1.3).box(0.28, 0.4, 4.62, stone, s * W, 0.2, 1.3); f.at(s * W, 1.56, 1.3, 0, () => { f.box(0.44, 0.1, 4.7, tile, 0, 0, 0).box(0.26, 0.1, 4.72, tile, 0, 0.09, 0) }); f.box(2.35, 1.45, 0.24, lime, s * 2.62, 0.75, FRONT).box(2.36, 0.4, 0.28, stone, s * 2.62, 0.2, FRONT).box(2.44, 0.1, 0.44, tile, s * 2.62, 1.56, FRONT).box(2.46, 0.1, 0.26, tile, s * 2.62, 1.65, FRONT); f.at(s * 2.62, 0.88, FRONT + 0.13, 0, () => { f.ring(0.36, 0.05, stone, 0, 0, 0); each(4, (j) => f.box(0.03, 0.66, 0.05, tile, (j - 1.5) * 0.15, 0, 0)) })
      pole(f, s * 1.32, FRONT, 3.0, 0.13, red); f.rod(0.2, 0.24, 0.2, stone, s * 1.32, 0.14, FRONT); dou(f, s * 1.32, 3.02, FRONT + 0.02, 0.6); lantern(f, s * 1.0, 2.28, FRONT + 0.28, 0.85); f.box(0.02, 0.2, 0.02, beam, s * 1.0, 2.68, FRONT + 0.28)
      f.at(s * 1.85, 0, FRONT + 0.02, 0, [0.62, 0.62, 0.62], () => {})
    }
    f.box(3.1, 0.2, 0.18, beam, 0, 2.86, FRONT); f.at(0, 0, FRONT, 0, () => roof(f, 3.06, 2.0, 0.85, 0.75, tile, 0.72)); f.turn(0, 3.32, FRONT + 0.72, -0.2, 0, 0, () => f.box(1.86, 0.62, 0.08, beam, 0, 0, 0))
    // for practice: wooden men, posts to balance on, a rack of staves and swords, jars, a peach tree
    f.at(-2.95, 0.08, 0.35, 0.7, () => dummy(f)); f.at(-2.95, 0.08, 1.75, 1.2, () => dummy(f)); for (const [x, z, h] of [[2.95, 2.55, 0.55], [2.4, 2.75, 0.8], [2.95, 1.95, 0.95]]) { f.rod(0.14, 0.15, h, CANE, x, h / 2, z); f.ring(0.145, 0.018, red, x, h - 0.08, z, H) }
    f.at(3.45, 0.08, 0.4, -H, () => { for (const s of both) { f.box(0.09, 1.1, 0.09, red, s * 0.75, 0.55, 0); f.box(0.09, 0.08, 0.5, red, s * 0.75, 0.04, 0) } for (const y of [0.35, 0.95]) f.box(1.6, 0.07, 0.08, red, 0, y, 0); each(6, (j) => { const x = -0.6 + j * 0.24; f.rod(0.018, 0.018, 1.7, j % 2 ? CANE : lacquer, x, 0.9, 0.05, -0.08); if (j % 3 === 0) { f.cone(0.05, 0.22, [0xc4ccd6, 0xffffff], x, 1.84, -0.02, -0.08); f.ball(0.05, red, x, 1.72, -0.01) } else if (j % 3 === 1) f.plate([[0, 0], [0.13, 0.06], [0.16, 0.3], [0.02, 0.42], [-0.02, 0.1]], 0.012, [0xc4ccd6, 0xffffff], x, 1.62, -0.01) }) })
    f.at(-3.05, 0.08, 2.8, 0, () => { f.tube([[0, 0, 0], [0.1, 0.6, 0.05], [-0.1, 1.2, 0], [0.12, 1.75, 0.05]], 0.13, [0x5a3f38, 0x8a665a], 0.07); for (const [x, y, z, r] of [[0.1, 2.05, 0, 0.62], [-0.4, 1.75, 0.15, 0.42], [0.5, 1.8, -0.1, 0.42], [0.05, 1.85, -0.4, 0.4]]) f.rock(r, r * 0.72, r, [0xf08aa6, 0xffdbe4], x, y, z, { fine: 2, seed: x * 9 }); for (let j = 0; j < 9; j++) f.egg(0.04, 0.008, 0.03, 0xffc2d0, 0.7 * sin(j * 2.4), 0.02, 0.6 * cos(j * 1.7), 0, j); f.rock(0.5, 0.12, 0.45, leaf, 0, 0.03, 0, { fine: 1 }) }) // the old peach tree
    for (const [x, z] of [[3.35, -0.5], [-3.4, -0.45]]) { f.lathe([[0.16, 0], [0.28, 0.2], [0.26, 0.42], [0.16, 0.54], [0.19, 0.6], [0.12, 0.58]], [0x5a3426, 0x9a6040], x, 0.08, z); f.rock(0.22, 0.2, 0.22, pine, x, 0.76, z, { fine: 1, seed: x }) }
  }
  // the stone lions by the gate
  function lion (f, i) { const s = i ? -1 : 1; shade(f, 0.45); f.box(0.62, 0.34, 0.66, stone, 0, 0.15, 0); f.egg(0.2, 0.25, 0.22, stone, 0, 0.52, -0.06); f.egg(0.23, 0.22, 0.2, stone, 0, 0.84, 0.07); each(9, (j, a) => f.ball(0.075, stone, 0.2 * sin(a), 0.86 + 0.19 * cos(a), -0.02)); f.box(0.2, 0.05, 0.06, 0x6a7078, 0, 0.76, 0.25); f.ball(0.045, stone, 0, 0.87, 0.27); for (const q of both) { f.ball(0.025, 0x3a3f4a, q * 0.08, 0.92, 0.245); f.rod(0.06, 0.07, 0.3, stone, q * 0.12, 0.44, 0.14); f.egg(0.075, 0.05, 0.1, stone, q * 0.12, 0.34, 0.2) } f.ball(0.09, brass, s * 0.12, 0.41, 0.25) }

  const BOARDS = {
    bao: [{ t: '包子铺', at: [0, 3.42, 1.317], w: 1.56, h: 0.46, rx: -0.16, bg: '#a3261f', fg: '#ffe08a', dim: true }, { t: '鲜肉包\n豆沙包\n青菜包\n一笼五个', at: [1.8, 1.9, 0.7], w: 0.34, h: 0.88, bg: '#f4e6c0', fg: '#4a2a22', dim: true }],
    sugar: [{ t: '糖画', at: [-0.42, 1.55, -0.415], w: 0.46, h: 0.38, bg: '#f4e6c0', fg: '#b04a18', dim: true }],
    hall: [{ t: '翡翠武馆', at: [0, 3.329, 4.263], w: 1.7, h: 0.48, rx: -0.2, bg: '#1f4a3c', fg: '#ffe08a', dim: true }, { t: '武', at: [0, 2.35, -3.345], w: 1.36, h: 1.8, bg: '#fbf3dc', fg: '#231c26', dim: true }]
  }
  return { HALL, BOX, at, draw: { bao, sugar, hall, lion }, BOARDS, steam, STEAM: [[-1.2, 1.42, 0.4], [-0.55, 1.26, 0.4], [-1.05, 2, -0.98]] }
})()
if (typeof window !== 'undefined') window.BambooShops = BambooShops
