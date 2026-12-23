// The valley's near side: a street of timber houses climbs from the square to the mountain gate, stone steps lead on to
// a Taoist temple on the summit (as on Qingcheng and Wudang), lanes and a brook run round it, bamboo stands all about.
// x, z from the middle, north = -z. Joinery comes from bamboo.js, the far side is bamboo_far.js.
/* global THREE, Shapes, TimberKit, Bamboo, Town, Planet */
'use strict'
const BambooTown = (() => {
  const { sin, cos, PI } = Math; const H = PI / 2; const both = [-1, 1]
  const { dou, tile, beam, lacquer, lime, brass, stone, leaf, pine, red, each, shade, pole, bulb, sheet, roof, lantern, lattice, door } = TimberKit
  const TOP = 6.4; const PEAK = -19; const FOOT = -6.4; const HEAD = -15.4 // the summit's height and middle; where the steps begin and end
  const belt = Town.circle(26.7)
  const square = Town.circle(3.9, 28).map(([x, z]) => [x - 0.8, z + 9.2])
  const STREETS = [[[[0, 4.4], [0, FOOT]], 1.3, 2.2], [square, 1.2, 2.2], [[[0, 4.4], [-5, 3.7], [-10.4, 2.4], [-14.6, 7.4], [-13.4, 13.6], [-6.8, 17.2], [-1.4, 17.6], [6.4, 16.2], [11, 11.4], [9.6, 5], [5, 3.9], [0, 4.4]], 1.15, 2.2],
    [[[-10.4, 2.4], [-14.4, -3.6], [-15.4, -11], [-13.6, -18]], 1.15, 2.2], [[[9.6, 5], [10.4, -1.4], [9.4, -7.6], [13, -14], [13.4, -21]], 1.15, 2.2], [[[-1, 13], [-1.4, 17.6], [0, 22], [0, 26.7]], 1.15, 2.2], [[[11, 11.4], [17, 14], [20.5, 17.2]], 1.15, 2.2], [[[-14.6, 7.4], [-21, 8.6], [-25.2, 9]], 1.15, 2.2], [belt, 1.3, 2.3]]
  const DEN = [-9.1, -6.4]
  const FREE = [[-0.8, 9.2, 3.7], [4, 6, 1], [0, -6.4, 1.2], [0, -9.4, 2.4], [0, -13, 3.4], [0, PEAK, 6.4], [-4.4, -10, 1.6], [4.6, -10.6, 1.6], [...DEN, 2.7], [4.1, -4.3, 1.9], [-8.6, 8.2, 1], [14.8, 1.6, 1.4]]
  const { rows, yards, open } = Town.plan({ streets: STREETS, free: FREE, half: 1.75, gap: 3.66, walk: 0.4, reach: 24.4 })
  const two = rows.map(open)

  // ----- the houses: a timber frame filled with white, a gallery thrown out over the street, grey tiles -----
  const WOODS = [[0x6e4a35, 0xb98a5e], [0x59392d, 0x9c6b48], [0x7a5940, 0xc79c6c], [0x4d3a34, 0x8a6a55]]
  const strings = (f, x, y, z, i) => each(9, (j) => { const c = i % 2 ? [0xc8281c, 0xf2553a] : [0xe0972a, 0xffd96a]; f.egg(i % 2 ? 0.035 : 0.06, i % 2 ? 0.09 : 0.1, 0.045, c, x + 0.05 * sin(j * 2.4), y - j * 0.085, z + 0.05 * cos(j * 2.4), 0, 0, 0.5 * sin(j * 3)) }) // chillies, corn
  function front (f, i, w, z, wood) { // a shop open to the street, or planks and a door
    const k = i % 9; f.box(w - 0.3, 2.25, 0.08, 0x3a2a28, 0, 1.2, z - 0.55); f.as('glow', () => f.box(w - 0.7, 1.5, 0.04, [0xe08a3a, 0xffd890], 0, 1.4, z - 0.5)); each(7, (j) => f.box(0.05, 1.6, 0.05, beam, (j - 3) * (w - 0.7) / 6, 1.4, z - 0.46)); for (const y of [0.95, 1.75]) f.box(w - 0.5, 0.06, 0.24, wood, 0, y, z - 0.36)
    each(8, (j) => { const x = (j - 3.5) * (w - 0.9) / 8; const c = [[0x7a3b2a, 0xb9674a], [0x2f5f58, 0x6fa68c], [0xcabfa8, 0xf8f0dd], [0x4a3a34, 0x7d6656]][(j + i) % 4]; f.lathe([[0.05, 0], [0.12, 0.08], [0.11, 0.2], [0.05, 0.25], [0.06, 0.29]], c, x, 1.78, z - 0.36); if (j % 2) f.lathe([[0.06, 0], [0.1, 0.05], [0.11, 0.1]], c, x, 0.98, z - 0.34) })
    if (k < 5) Bamboo.draw.wares(f, k)
    if (k === 5) each(4, (j) => { const x = (j - 1.5) * 0.7; f.lathe([[0.2, 0], [0.33, 0.2], [0.34, 0.5], [0.2, 0.7], [0.15, 0.74]], [[0x5a3426, 0x9a6040], [0x3f3230, 0x7a6058]][j % 2], x, 0, z + 0.2); f.egg(0.2, 0.09, 0.2, 0xc8281c, x, 0.78, z + 0.2); f.box(0.24, 0.24, 0.02, 0xc8281c, x, 0.42, z + 0.54, 0, 0, PI / 4) }) // wine under red cloth
    if (k === 6) { for (let j = 0; j < 7; j++) { const x = (j % 4 - 1.5) * 0.66 + (j > 3 ? 0.3 : 0); f.lathe([[0.2, 0], [0.3, 0.26], [0.27, 0.27]], [0xb98a4a, 0xecca86], x, j > 3 ? 0.44 : 0.02, z + (j > 3 ? 0 : 0.3)); f.ring(0.29, 0.025, 0x8a5f30, x, (j > 3 ? 0.44 : 0.02) + 0.26, z + (j > 3 ? 0 : 0.3), H) } f.box(2.4, 0.4, 0.5, wood, 0.1, 0.2, z - 0.05) } // the basket weaver
    if (k === 7) { f.box(2.5, 0.62, 0.62, wood, 0, 0.3, z + 0.1); each(6, (j) => { const c = [[0xc8281c, 0xf2553a], [0x8a5a2c, 0xc99a52], [0xe0972a, 0xffd96a], [0x5a7a3a, 0xa8c46a], [0x6a3a2a, 0xa8644a], [0xd9c8a0, 0xfff3d8]][j]; f.cone(0.18, 0.28, c, (j - 2.5) * 0.4, 0.76, z + 0.12); f.lathe([[0.16, 0], [0.2, 0.1]], [0xb98a4a, 0xecca86], (j - 2.5) * 0.4, 0.6, z + 0.12) }) } // spices
    if (k === 8) { door(f, -0.55, 0.02, z - 0.34); f.box(0.9, 0.42, 0.42, wood, 1, 0.2, z + 0.12); f.egg(0.24, 0.15, 0.19, [0xd8934a, 0xffd49a], 1, 0.52, z + 0.12); f.egg(0.12, 0.11, 0.11, [0xd8934a, 0xffd49a], 0.82, 0.62, z + 0.16); for (const s of both) f.cone(0.04, 0.08, 0xd8934a, 0.82 + s * 0.06, 0.73, z + 0.16) } // somebody's cat
  }
  function house (f, i, both2 = false) {
    const w = 3.5; const d = 2.9; const base = [0.12, 0.5, 0.3, 0.72][i % 4]; const tall = i % 3 === 1 ? 3 : 2; const F = 2.05; const wood = WOODS[i % 4]; const h = base + 2.45 + (tall - 1) * F; const z = d / 2
    shade(f, 2.1, 1.85); f.box(w + 0.35, base + 0.2, d + 0.5, stone, 0, base / 2 - 0.1, 0); each(Math.round(base / 0.18), (j) => f.box(1.5, 0.18, 0.3, stone, 0, base - 0.09 - (j + 1) * 0.17, z + 0.38 + j * 0.24)); each(6, (j) => f.box(0.02, base + 0.18, 0.02, 0x565d66, (j - 2.5) * 0.62, base / 2 - 0.08, z + 0.25))
    f.at(0, base, 0, 0, () => {
      f.box(w, 2.45, d - 0.6, lime, 0, 1.22, -0.3).box(w, h - base - 2.45, d, lime, 0, 2.45 + (h - base - 2.45) / 2, 0); front(f, i, w, z, wood); f.box(w + 0.16, 0.16, 1.2, tile, 0, 2.5, z + 0.18, 0.24); f.box(w + 0.2, 0.09, 0.1, beam, 0, 2.34, z + 0.74)
      // the frame seen from outside: posts, ties, and the gable's comb of studs
      for (const s of both) for (const q of both) pole(f, s * w / 2, q * z, h - base, 0.09, wood)
      for (const s of both) f.at(s * w / 2, 0, 0, s * H, () => { each(5, (j) => f.box(0.1, h - base, 0.07, wood, (j - 2) * d / 4.2, (h - base) / 2, 0.02)); for (let y = 1.2; y < h - base; y += 1.02) f.box(d, 0.1, 0.08, wood, 0, y, 0.03); lattice(f, 0, 2.45 + F * 0.55, 0.03, 0.82, 0.8); f.box(d + 0.3, 0.1, 0.5, tile, 0, 2.62, 0.18, 0.3); if (i % 2) strings(f, 0.95, 2.3, 0.12, i); else each(4, (j) => f.box(0.05, 0.5, 0.05, [0xb98a4a, 0xecca86], 0.7 + j * 0.09, 0.3, 0.12, 0.1)) })
      for (let k = 0; k < tall - 1; k++) {
        const y = 2.62 + k * F; const out = 0.72 - k * 0.12; f.box(w + 0.1, 0.13, out + 0.2, wood, 0, y, z + out / 2); each(9, (j) => f.box(0.07, 0.1, out + 0.24, beam, (j - 4) * w / 8.4, y - 0.1, z + out / 2)); f.box(w + 0.06, 0.09, 0.09, wood, 0, y + 0.84, z + out).box(w + 0.06, 0.06, 0.06, wood, 0, y + 0.24, z + out)
        if ((i + k) % 3 === 0) each(8, (j) => { const x = (j - 3.5) * w / 8.2; f.box(0.3, 0.05, 0.04, wood, x, y + 0.42, z + out).box(0.05, 0.6, 0.04, wood, x + 0.13, y + 0.54, z + out).box(0.05, 0.3, 0.04, wood, x - 0.07, y + 0.62, z + out).box(0.25, 0.05, 0.04, wood, x, y + 0.66, z + out) }); else if ((i + k) % 3 === 1) each(13, (j) => f.box(0.05, 0.6, 0.05, wood, (j - 6) * w / 13, y + 0.54, z + out)); else each(6, (j) => { for (const s of both) f.box(0.05, 0.8, 0.04, wood, (j - 2.5) * w / 6.1, y + 0.54, z + out, 0, 0, s * 0.8) })
        for (const s of both) { pole(f, s * (w / 2 - 0.04), z + out, 0.01, 0.07, wood); f.box(0.12, F, 0.12, wood, s * (w / 2 - 0.05), y + F / 2, z + out); f.lathe([[0.02, -0.34], [0.1, -0.24], [0.06, -0.14], [0.11, -0.02]], brass, s * (w / 2 - 0.05), y, z + out); lattice(f, s * 0.98, y + 1.05, z + 0.02, 0.92, 1.3) } door(f, 0, y + 0.06, z - 0.03)
        const t = (i * 2 + k) % 5; if (t === 0) for (const x of [-1.2, -0.9, 0.9, 1.2]) strings(f, x, y + 1.86, z + out - 0.02, i + (x > 0 ? 1 : 0)); if (t === 1) each(4, (j) => f.box(0.5, 0.62, 0.03, [[0x3f6f8a, 0x7fb0c4], lime, [0x4a6a4a, 0x8ab08a], [0x8a4a3a, 0xc98a72]][j], (j - 1.5) * 0.66, y + 1.42, z + out - 0.1)); if (t === 2) { for (const s of both) { f.lathe([[0.1, 0], [0.16, 0.18]], [0x7a3b2a, 0xb9674a], s * 1.2, y + 0.88, z + out); f.rock(0.22, 0.2, 0.18, s > 0 ? leaf : [0xe88aa6, 0xffe0ea], s * 1.2, y + 1.18, z + out, { fine: 1, seed: i }) } } if (t === 3) { f.box(1.5, 0.95, 0.03, [0xb98a4a, 0xe6c88c], 0.75, y + 1.5, z + out + 0.02); each(8, (j) => f.box(1.5, 0.02, 0.045, 0x8a5f30, 0.75, y + 1.08 + j * 0.12, z + out + 0.02)) } if (t === 4) { f.as('small', () => { each(8, (j, m, a) => f.box(0.012, 0.4, 0.012, beam, -1 + 0.15 * sin(j * PI / 4), y + 1.34, z + out - 0.1 + 0.15 * cos(j * PI / 4))); f.dome(0.16, beam, -1, y + 1.54, z + out - 0.1) }); bulb(f, 0xffd96a, -1, y + 1.26, z + out - 0.1, 0.07) }
        for (const s of both) lantern(f, s * 0.6, y + 1.7, z + out + 0.04, 0.6)
      }
      // eaves on brackets, a sign, the cloth that says what is sold
      for (const s of both) dou(f, s * (w / 2 - 0.15), h - base + 0.02, z + 0.1, 0.62); roof(f, h - base, w / 2 + 0.55, z + 0.95, 1.15 + 0.12 * (i % 3), tile, 0.78)
      f.box(1.5, 0.42, 0.09, i % 2 ? pine : beam, 0, 2.02, z + 0.12); each(3, (j) => { const x = (j - 1) * 0.42; const c = 0xe9c98a; if ((i + j) % 3 === 0) f.ring(0.12, 0.03, c, x, 2.02, z + 0.18); else if ((i + j) % 3 === 1) { for (const y of [-0.09, 0, 0.09]) f.box(0.24, 0.035, 0.03, c, x, 2.02 + y, z + 0.18); f.box(0.035, 0.26, 0.03, c, x, 2.02, z + 0.18) } else f.egg(0.08, 0.12, 0.02, c, x, 2.02, z + 0.18) })
      if (i % 2) { const s = i % 4 === 1 ? 1 : -1; f.box(0.05, 0.05, 0.8, beam, s * (w / 2 + 0.1), 2.2, z + 0.7); f.plate([[-0.24, 0], [0.24, 0], [0.24, -0.95], [0, -0.78], [-0.24, -0.95]], 0.02, [[0x2f5f58, 0x6fa68c], [0x9a6a35, 0xe3bb7c], [0x3f5f7a, 0x7fa0b8]][i % 3], s * (w / 2 + 0.1), 2.16, z + 0.82, 0, H); f.ring(0.12, 0.03, 0xf8f0dd, s * (w / 2 + 0.125), 1.8, z + 0.82, 0, H) }
      if (both2) f.at(0, 0, 0, PI, () => { f.box(w, 0.12, 0.5, tile, 0, 2.5, z + 0.05, 0.24); door(f, 0.8, 0, z - 0.58); for (let k = 0; k < tall - 1; k++) for (const s of both) lattice(f, s * 0.85, 2.62 + k * F + 1, z + 0.02, 1, 1.1); each(9, (j) => f.box(0.07, h - base, 0.05, wood, (j - 4) * w / 8.2, (h - base) / 2, j > 1 && j < 7 ? z - 0.02 : z + 0.02)); each(5, (j) => f.box(0.34, 0.1, 0.1, [0xb98a4a, 0xe0c08a], -1.1 + (j % 2) * 0.1, 0.1 + j * 0.1, z - 0.4)) })
    })
  }
  // a tea house without walls: bamboo chairs, lidded cups, the long-spouted pot, a stove that steams
  function teahouse (f) {
    shade(f, 2.4, 2.1); f.box(4.6, 0.36, 3.9, stone, 0, 0.1, 0); for (const x of [-2, -0.68, 0.68, 2]) for (const s of both) pole(f, x, s * 1.6, 3.3, 0.1); f.box(4.4, 2.7, 0.12, lime, 0, 1.6, -1.6); each(4, (j) => lattice(f, (j - 1.5) * 1.02, 1.75, -1.5, 0.74, 1.4)); f.box(4.5, 0.24, 0.16, beam, 0, 3.1, 1.6); each(14, (j) => f.box(0.05, 0.4, 0.05, lacquer, (j - 6.5) * 0.32, 2.84, 1.6)); roof(f, 3.3, 2.9, 2.55, 1.6, tile, 0.6)
    for (const [x, z] of [[-1.2, 0.5], [1.25, 0.6], [0, -0.7]]) f.at(x, 0.28, z, 0, () => { f.box(0.62, 0.07, 0.62, lacquer, 0, 0.62, 0); for (const s of both) for (const q of both) pole(f, s * 0.24, q * 0.24, 0.6, 0.03); for (const s of both) { f.lathe([[0.05, 0], [0.09, 0.07]], 0xf8f0dd, s * 0.16, 0.66, 0.05); f.dome(0.075, [0x3f7a8a, 0xcfe8ea], s * 0.16, 0.73, 0.05); f.at(s * 0.62, 0, 0, s * -H, () => { f.box(0.46, 0.07, 0.42, [0xb98a4a, 0xecca86], 0, 0.36, 0); f.box(0.46, 0.5, 0.05, [0xb98a4a, 0xecca86], 0, 0.62, -0.2, -0.2); for (const t of both) { f.tube([[t * 0.21, -0.02, 0.18], [t * 0.21, 0.55, 0.16], [t * 0.21, 0.6, -0.16]], 0.025, 0x9a7038); pole(f, t * 0.2, -0.18, 0.4, 0.025, 0x9a7038) } }) } })
    f.box(0.9, 0.8, 0.7, [0x7a4a3a, 0xb07a5a], 1.7, 0.6, -1.1); f.lathe([[0.2, 0], [0.24, 0.16], [0.12, 0.3], [0.05, 0.34]], [0x7a5a2a, 0xd9a552], 1.7, 1, -1.1); f.tube([[1.5, 1.14, -1.1], [1.2, 1.3, -1.05], [0.75, 1.62, -1]], 0.025, 0xc99a4a, 0.012)
    for (const s of both) { lantern(f, s * 1.9, 2.4, 1.85, 1); f.as('small', () => { each(8, (j) => f.box(0.012, 0.36, 0.012, beam, s * 1.0 + 0.14 * sin(j * PI / 4), 2.4, 1.3 + 0.14 * cos(j * PI / 4))); f.dome(0.15, beam, s, 2.58, 1.3) }); bulb(f, s > 0 ? 0xffd96a : 0x7fc4a0, s, 2.34, 1.3, 0.06, 0.07) }
  }

  // ----- the mountain -----
  const rock = [0x59636b, 0xb4b6a4]; const rock2 = [0x4c5860, 0x9ba496]
  function mountain (f) { // sheer sides of split stone, green on every ledge; flat on top
    f.rod(5.5, 6.1, TOP + 0.3, rock, 0, TOP / 2 - 0.18, 0); f.rod(5.45, 5.45, 0.1, [0xb8b3a4, 0xe2dccb], 0, TOP + 0.02, 0)
    each(26, (j, a) => { const gate = Math.abs(((a + PI) % (2 * PI)) - PI) < 0.3; if (gate) return; const r = 5.5 + 0.28 * sin(j * 5); const h = TOP - 0.4 + 0.7 * sin(j * 2.3) - (j % 3) * 0.5; f.add(new THREE.CylinderGeometry(0.62 + 0.14 * sin(j), 0.95, h + 0.6, 5), j % 2 ? rock : rock2, r * sin(a), h / 2 - 0.3, r * cos(a), 0, j, 0, { edged: true }); f.rock(0.72, 0.3, 0.7, leaf, r * sin(a), h + 0.05, r * cos(a), { fine: 1, seed: j }) })
    each(17, (j, a) => { if (Math.abs(((a + PI) % (2 * PI)) - PI) < 0.42) return; const r = 6.35 + 0.2 * sin(j * 3); const h = 1.6 + 1.5 * Math.abs(sin(j * 1.7)); f.add(new THREE.CylinderGeometry(0.45, 0.8, h + 0.6, 5), rock2, r * sin(a), h / 2 - 0.3, r * cos(a), 0, j * 2, 0, { edged: true }); f.rock(0.6, 0.32, 0.6, j % 2 ? leaf : pine, r * sin(a), h + 0.05, r * cos(a), { fine: 1, seed: j + 9 }) })
    // a rail round the summit, and pines leaning out over the edge
    each(30, (j, a) => { if (Math.abs(((a + PI) % (2 * PI)) - PI) < 0.24) return; f.at(4.95 * sin(a), TOP, 4.95 * cos(a), a, () => { f.box(0.14, 0.72, 0.14, stone, 0, 0.34, 0); f.box(1.0, 0.1, 0.08, stone, 0, 0.58, 0).box(1.0, 0.28, 0.05, stone, 0, 0.3, 0) }) })
    for (const [a, s] of [[2.2, 1], [-2.0, 1.15], [1.15, 0.85], [-1.2, 0.8]]) tree(f, 4.5 * sin(a), TOP, 4.5 * cos(a), s, a)
  }
  function tree (f, x, y, z, s, a) { // a mountain pine, its boughs in flat clouds
    f.at(x, y, z, a, s, () => { f.tube([[0, -0.2, 0], [0.12, 0.9, 0.2], [-0.1, 1.8, 0.55], [0.1, 2.7, 0.7]], 0.16, [0x4a3530, 0x7d5c4a], 0.05); for (const [u, h, v, r] of [[0, 1.25, 1, 0.85], [-0.8, 1.7, 0.5, 0.75], [0.8, 2.05, 0.7, 0.8], [0, 2.5, 0.2, 0.7], [0.1, 2.95, 0.8, 0.75]]) { f.rock(r, 0.2, r * 0.75, pine, u, h, v, { fine: 2, seed: u + h, rough: 0.35 }); f.rock(r * 0.7, 0.13, r * 0.5, [0x5f9a72, 0xa9cf8a], u, h + 0.14, v, { fine: 1, seed: h }); f.tube([[0, h - 0.4, 0.4], [u * 0.6, h - 0.1, v * 0.8]], 0.045, 0x5d443a, 0.02) } })
  }
  function temple (f) { // the hall on the summit: dark timber, ink-green, a double roof
    f.at(0, TOP, -1.4, 0, 0.86, () => {
      f.box(6.6, 0.7, 4.6, stone, 0, 0.25, -0.2); each(4, (j) => f.box(2.4, 0.17, 0.28, stone, 0, 0.09 + j * 0.16, 2.95 - j * 0.26)); f.box(5.2, 3, 3, lime, 0, 2.05, -0.5).box(4.2, 1.7, 2.3, lime, 0, 5.1, -0.5)
      for (const x of [-2.7, -1.6, -0.75, 0.75, 1.6, 2.7]) { pole(f, x, 1.45, 3.55, 0.15, lacquer); f.rod(0.24, 0.27, 0.22, stone, x, 0.68, 1.45); dou(f, x, 3.95, 1.5, 0.9) } for (const s of both) { for (const z of [-1.9, -0.6, 0.6]) pole(f, s * 2.7, z, 3.55, 0.13, lacquer); lattice(f, s * 1.18, 1.95, 1.02, 0.78, 2.1); lattice(f, s * 2.15, 1.95, 1.02, 0.78, 2.1) }
      f.as('glow', () => f.box(1.4, 2.5, 0.05, [0xe08a3a, 0xffe0a0], 0, 1.85, 1.02)); f.egg(0.26, 0.4, 0.2, [0x8a6a3a, 0xf0c878], 0, 1.75, 1.16); f.box(0.9, 0.5, 0.4, lacquer, 0, 1, 1.24); f.box(5.8, 0.34, 0.26, pine, 0, 3.72, 1.45); each(9, (j) => f.box(0.3, 0.18, 0.05, j % 2 ? 0x9fc8a8 : 0xe3c98a, (j - 4) * 0.6, 3.72, 1.6))
      f.at(0, 0, -0.4, 0, () => { roof(f, 3.95, 4.1, 2.95, 1.25, tile, 0.62); f.box(4.5, 0.28, 2.5, beam, 0, 5.85, 0); for (const x of [-1.9, -0.65, 0.65, 1.9]) { pole(f, x, 1.2, 5.9, 0.1, lacquer); dou(f, x, 5.98, 1.2, 0.7) } each(5, (j) => lattice(f, (j - 2) * 0.78, 5.15, 1.1, 0.5, 0.8)); roof(f, 6.0, 3.3, 2.45, 1.9, tile, 0.56) })
      f.at(0, 0, -0.5, PI, () => { door(f, 0, 0.6, 1.5); for (const s of both) lattice(f, s * 1.7, 2.1, 1.52, 1.1, 1.5); for (const x of [-2.55, -0.95, 0.95, 2.55]) f.box(0.16, 3, 0.1, lacquer, x, 2.05, 1.54); each(4, (j) => lattice(f, (j - 1.5) * 1, 5.15, 1.17, 0.6, 0.8)) })
      f.box(1.7, 0.62, 0.12, pine, 0, 4.72, 1.5, -0.16); f.ring(0.17, 0.04, 0xe9c98a, 0, 4.72, 1.58); for (const s of both) { f.box(0.3, 0.05, 0.04, 0xe9c98a, s * 0.48, 4.8, 1.57); f.box(0.3, 0.05, 0.04, 0xe9c98a, s * 0.48, 4.66, 1.59); lantern(f, s * 1.15, 3.1, 1.9, 1.1) } f.lathe([[0.16, 0], [0.24, 0.2], [0.13, 0.45], [0.05, 0.8]], brass, 0, 7.95, -0.4)
    })
  }
  // the steps, piece by piece up the ball's curve: i 0 lowest
  const PIECES = 11; const RUN = (FOOT - HEAD) / PIECES
  const lift = (s) => TOP * 1.105 * Math.max(0, Math.min(1, s / (FOOT - HEAD)))
  function steps (f, i) {
    const N = 4; for (let j = 0; j < N; j++) { const h = lift(((i + (j + 0.6) / N)) * RUN); f.box(2.5, h + 0.4, RUN / N + 0.05, (i + j) % 2 ? stone : [0x6c727a, 0xcbc9ba], 0, h / 2 - 0.2, RUN / 2 - (j + 0.5) * RUN / N) }
    const h = lift((i + 0.5) * RUN); const t = Math.atan2(TOP * 1.105, FOOT - HEAD); for (const s of both) { f.box(0.34, h + 0.62, RUN + 0.08, rock, s * 1.42, h / 2 - 0.1, 0, 0).box(0.2, 0.14, RUN / cos(t) + 0.1, stone, s * 1.42, h + 0.86, 0, t); f.box(0.22, 1.25, 0.22, stone, s * 1.42, h + 0.42, 0); f.box(0.3, 0.12, 0.3, [0x9aa09a, 0xe2dfd0], s * 1.42, h + 1.08, 0); if (i % 3 === 1) { f.box(0.3, 0.42, 0.3, stone, s * 1.42, h + 1.34, 0); f.as('glow', () => f.box(0.2, 0.24, 0.32, 0xffd48a, s * 1.42, h + 1.36, 0).box(0.32, 0.24, 0.2, 0xffd48a, s * 1.42, h + 1.36, 0)); f.cone(0.3, 0.22, stone, s * 1.42, h + 1.66, 0) } else f.egg(0.13, 0.16, 0.13, stone, s * 1.42, h + 1.24, 0) }
    for (const s of both) { f.rock(0.7, 0.4 + h * 0.4, 0.6, rock2, s * 2.05, h * 0.3, 0, { fine: 1, seed: i + s }); f.rock(0.62, 0.34, 0.6, i % 2 ? leaf : pine, s * 2.05, h * 0.68 + 0.32, 0.1, { fine: 1, seed: i * 2 + s }) }
  }
  // halls on ledges halfway up, one on each side: drums here, a bell there
  function ledge (f, i) { const h = i ? 3.3 : 2.1; each(9, (j, a) => { f.add(new THREE.CylinderGeometry(0.75, 1.05, h + 0.4, 5), j % 2 ? rock : rock2, 1.45 * sin(a), h / 2 - 0.28, 1.45 * cos(a), 0, j, 0, { edged: true }); if (j % 2) f.rock(0.6, 0.26, 0.5, leaf, 2 * sin(a), h * 0.75, 2 * cos(a), { fine: 1, seed: j }) }); f.rod(2.02, 2.1, h, rock, 0, h / 2 - 0.05, 0); f.at(0, h, 0, 0, 0.72, () => Bamboo.draw.tower(f, i)) }
  // a round, heavy, contented panda: an animal from the bamboo woods, sitting against its rock and eating
  function panda (g) {
    const black = [0x20222c, 0x474953]; const white = [0xdedbcd, 0xfffdf4]; const own = (x, y, z, draw) => { const m = Shapes.form(draw); m.position.set(x, y, z); g.add(m); return m }
    g.add(Shapes.form((f) => {
      shade(f, 1.5, 1.35); f.rock(1.25, 1.35, 0.8, rock, 0, 0.6, -1.25, { fine: 2, seed: 3 }); f.rock(0.8, 0.22, 0.5, leaf, 0.2, 1.72, -1.2, { fine: 1, seed: 5 })
      f.egg(0.98, 0.9, 0.9, white, 0, 0.82, 0); f.egg(0.86, 0.72, 0.6, white, 0, 0.72, 0.34); f.egg(0.92, 0.36, 0.72, black, 0, 1.36, -0.02) // belly, and the dark band over the shoulders
      for (const s of both) { f.egg(0.36, 0.34, 0.62, black, s * 0.68, 0.3, 0.62, 0, s * 0.42); f.egg(0.31, 0.34, 0.14, black, s * 0.92, 0.36, 1.18, -0.2, s * 0.42); f.egg(0.15, 0.14, 0.04, [0x7a6a68, 0xb79a94], s * 0.94, 0.32, 1.31, -0.2, s * 0.42); for (const t of [-1, 0, 1]) f.egg(0.055, 0.055, 0.03, [0x7a6a68, 0xb79a94], s * 0.94 + t * 0.11, 0.53 - Math.abs(t) * 0.03, 1.28) }
    }))
    const head = own(0, 1.98, 0.12, (f) => {
      f.egg(0.74, 0.62, 0.62, white, 0, 0, 0); for (const s of both) { f.egg(0.3, 0.26, 0.26, white, s * 0.42, -0.2, 0.24); f.egg(0.2, 0.21, 0.11, black, s * 0.52, 0.52, -0.06); f.egg(0.145, 0.19, 0.07, black, s * 0.27, 0.04, 0.53, 0.02, s * 0.36, s * 0.5); f.ball(0.062, 0x14151c, s * 0.25, 0.06, 0.6); f.ball(0.022, 0xffffff, s * 0.24 + 0.02, 0.085, 0.655) }
      f.egg(0.27, 0.19, 0.2, white, 0, -0.2, 0.5); f.egg(0.1, 0.065, 0.06, 0x1a1b22, 0, -0.1, 0.69); f.tube([[-0.1, -0.25, 0.67], [0, -0.21, 0.7], [0.1, -0.25, 0.67]], 0.014, 0x2a2a32)
    })
    const jaw = own(0.02, 1.62, 0.76, (f) => { f.tube([[-0.5, -0.28, 0.16], [0.1, 0.02, 0.1], [0.72, 0.4, 0.02]], 0.045, [0x5f9a3f, 0xb9d86a]); for (const t of [0.45, 0.62, 0.78]) f.plate([[0, 0], [0.2, 0.08], [0.46, 0.04], [0.2, -0.04]], 0.01, leaf, t, 0.3 + (t - 0.45) * 0.5, 0.03, 0.2, t * 3, 0.5) })
    const arms = both.map((s) => own(s * 0.72, 1.36, 0.16, (f) => { f.tube([[0, 0, 0], [s * 0.18, -0.26, 0.3], [s * -0.18, -0.06, 0.62]], 0.24, black, 0.2); f.egg(0.21, 0.19, 0.17, black, s * -0.22, -0.02, 0.66) }))
    return (t) => { const eats = sin(t * 0.21) > -0.55; const chew = eats ? sin(t * 5.2) : 0; head.rotation.set(0.05 + 0.03 * chew, eats ? 0.06 * sin(t * 0.7) : 0.5 * sin(t * 0.21 + 2), 0.05 * sin(t * 0.8)); jaw.rotation.z = 0.05 * chew; jaw.position.y = 1.62 + 0.02 * chew; arms[0].rotation.x = eats ? 0.04 * chew : 0.35 + 0.2 * sin(t * 6); arms[1].rotation.x = 0.03 * chew }
  }
  function den (f) { // peeled stems, a tub of water, a low fence of canes
    f.lathe([[0.42, 0], [0.52, 0.42], [0.48, 0.44]], lacquer, 1.7, 0, 0.9); f.ring(0.52, 0.03, brass, 1.7, 0.32, 0.9, H); f.rod(0.46, 0.46, 0.03, [0x4a9aa8, 0x9fe0dc], 1.7, 0.38, 0.9); each(9, (j) => f.rod(0.04, 0.045, 0.9 + 0.3 * sin(j), [0x7fae4a, 0xd6e69a], -1.7 + 0.5 * sin(j * 2.1), 0.07 + (j % 3) * 0.05, 0.6 + 0.4 * cos(j * 1.7), H, 0, j)); each(26, (j, a) => { const b = -2.3 + j * 0.18; if (Math.abs(b - 0.75) < 0.75) return; f.rod(0.04, 0.045, 0.82, [0x7fae4a, 0xc7dc84], 2.45 * sin(b + PI), 0.36, 2.45 * cos(b + PI)) }); each(4, (j) => f.rock(0.3, 0.2, 0.26, stone, 2.1 * sin(j * 1.9), 0.06, -1.9 + 0.2 * j, { fine: 1, seed: j }))
  }
  // small life of the lanes
  function props (f, i) {
    shade(f, 0.8, 0.55); const k = i % 6
    if (k === 0) { f.lathe([[0.62, 0], [0.6, 0.62], [0.7, 0.68], [0.7, 0.8], [0.5, 0.8], [0.5, 0.4]], stone, 0, 0, 0); for (const s of both) pole(f, s * 0.6, 0, 1.9, 0.06); f.box(1.5, 0.1, 0.12, beam, 0, 1.86, 0); f.rod(0.1, 0.1, 0.9, lacquer, 0, 1.6, 0, 0, 0, H); f.rod(0.16, 0.13, 0.24, lacquer, 0.12, 1.02, 0); f.rod(0.012, 0.012, 0.5, brass, 0.12, 1.36, 0) } // a well
    if (k === 1) each(3, (j) => { f.rod(0.6, 0.6, 0.05, [0xb98a4a, 0xecca86], (j - 1) * 0.72, 0.62 + 0.12 * j, 0.1 * (j % 2), 0.28); each(16, (n) => f.egg(0.06, 0.035, 0.05, [[0xc8281c, 0xf2553a], [0xe0972a, 0xffd96a], [0xf0e2b0, 0xfffbe6]][j], (j - 1) * 0.72 + 0.4 * sin(n * 2.4) * ((n % 5 + 1) / 5), 0.67 + 0.12 * j - 0.4 * cos(n * 2.4) * ((n % 5 + 1) / 5) * 0.28, 0.1 * (j % 2) + 0.4 * cos(n * 2.4) * ((n % 5 + 1) / 5), 0.28)); for (const s of both) pole(f, (j - 1) * 0.72 + s * 0.3, 0, 0.62 + 0.12 * j, 0.03) }) // harvest drying on trays
    if (k === 2) f.at(0, 0, 0, 0, 0.72, () => { f.rock(0.5, 0.5, 0.42, stone, 0, 0.2, 0, { fine: 2, seed: 2 }); f.egg(0.3, 0.38, 0.3, stone, 0, 0.8, 0); f.egg(0.27, 0.26, 0.26, stone, 0, 1.3, 0.12); each(9, (j, a) => f.ball(0.09, [0x7a8088, 0xe0ded0], 0.24 * sin(a), 1.32 + 0.24 * cos(a), -0.02)); for (const s of both) { f.ball(0.035, 0x30343c, s * 0.1, 1.36, 0.36); f.egg(0.1, 0.24, 0.12, stone, s * 0.16, 0.62, 0.24) } f.egg(0.12, 0.08, 0.08, stone, 0, 1.22, 0.36) }) // a stone lion
    if (k === 3) { each(3, (j) => { const x = (j - 1) * 0.5; f.egg(0.17, 0.15, 0.22, [[0xb5562e, 0xf0a060], [0xe6e0d0, 0xffffff], [0x4a3a34, 0x8a6a55]][j], x, 0.26, 0.1 * j); f.ball(0.09, [0xb5562e, 0xf0a060], x, 0.44, 0.1 * j + 0.17); f.cone(0.03, 0.07, 0xf2b03a, x, 0.43, 0.1 * j + 0.29, H); f.egg(0.02, 0.05, 0.06, 0xd8281c, x, 0.54, 0.1 * j + 0.16); for (const s of both) f.rod(0.012, 0.012, 0.16, 0xe0a040, x + s * 0.05, 0.08, 0.1 * j) }); each(5, (j) => f.ball(0.06, [0xf2c84a, 0xfff0a0], -0.4 + j * 0.2, 0.1, -0.4 + 0.1 * (j % 2))) } // hens and chicks
    if (k === 4) { f.box(1.5, 0.1, 0.36, stone, 0, 0.42, 0); for (const s of both) f.box(0.2, 0.42, 0.32, stone, s * 0.5, 0.2, 0); f.lathe([[0.12, 0], [0.2, 0.22]], [0x7a3b2a, 0xb9674a], 0.9, 0, 0.1); f.rock(0.26, 0.3, 0.26, leaf, 0.9, 0.42, 0.1, { fine: 1, seed: i }); f.cone(0.34, 0.2, [0xb98a4a, 0xecca86], -0.4, 0.56, 0) } // a bench, somebody's hat
    if (k === 5) { for (const s of both) { f.ring(0.36, 0.05, beam, s * 0.42, 0.36, -0.2, 0, H); f.as('small', () => each(6, (j, a) => f.box(0.03, 0.34, 0.03, lacquer, s * 0.42, 0.36 + 0.17 * cos(a), -0.2 + 0.17 * sin(a), a))) ; f.box(0.07, 0.07, 1.9, lacquer, s * 0.34, 0.5, 0.2, 0.1) } f.box(0.8, 0.08, 1.1, lacquer, 0, 0.52, 0); each(5, (j) => f.rock(0.22, 0.18, 0.22, j % 2 ? [0x5a8a3a, 0xb8dc7a] : [0xe0972a, 0xffd96a], (j % 3 - 1) * 0.24, 0.7, -0.3 + Math.floor(j / 2) * 0.3, { fine: 1, seed: j })) } // a barrow of greens and squashes
  }
  const mill = (g) => { // the brook turns it
    g.rotation.y = 0.12; g.add(Shapes.form((f) => { shade(f, 1.4); for (const s of both) { f.box(0.24, 2.1, 0.3, beam, s * 0.72, 0.9, 0.5, 0.36).box(0.24, 2.1, 0.3, beam, s * 0.72, 0.9, -0.5, -0.36) } f.rod(0.1, 0.1, 1.9, beam, 0, 1.75, 0, 0, 0, H) }))
    const wheel = Shapes.form((f) => { for (const s of both) { f.ring(1.55, 0.07, lacquer, s * 0.42, 0, 0, 0, H); f.ring(1.0, 0.045, beam, s * 0.42, 0, 0, 0, H) } each(14, (j, a) => { f.at(0, 1.55 * cos(a), 1.55 * sin(a), 0, () => f.box(0.92, 0.07, 0.42, brass, 0, 0, 0, a)); for (const s of both) f.box(0.06, 1.5, 0.07, lacquer, s * 0.42, 0.75 * cos(a), 0.75 * sin(a), a) }) }); wheel.position.y = 1.75; g.add(wheel); return (t) => { wheel.rotation.x = -t * 0.5 }
  }
  const mist = (g, random, i) => { const bank = Shapes.form((f) => f.as('glass', () => each(7, (j) => bulb(f, 0xf4fbf4, (j - 3) * 0.7, 0.18 * sin(i + j * 2), 0.3 * cos(j), 0.95, 0.26 + 0.1 * cos(j * 4), 0.6)))); g.add(bank); return (t) => bank.position.set(0.9 * sin(0.3 * t + i), 2.2 + (i % 3) * 1.3 + 0.2 * cos(0.4 * t + i), 0.3 * cos(0.25 * t)) }

  // ----- where it all stands -----
  const near = (x, z, r) => STREETS.every(([l, w]) => Town.away(x, z, l)[0] > w + r - 0.2) && FREE.every(([a, b, c]) => Math.hypot(x - a, z - b) > Math.min(c, 6.6) + r * 0.4) && rows.concat(yards).every(([a, b]) => Math.hypot(x - a, z - b) > 1.95 + r)
  const groves = []; for (let i = -25; i <= 25; i += 0.45) for (let k = -25; k <= 25; k += 0.45) { const x = i + 0.5 * sin(k * 9 + i * 3); const z = k + 0.5 * cos(i * 7 + k); if (Math.hypot(x, z) < 25.2 && near(x, z, 0.62) && groves.every(([a, b]) => Math.hypot(a - x, b - z) > (Math.hypot(x, z) > 15 || Math.hypot(x - DEN[0], z - DEN[1]) < 5.6 ? 2.35 : 5.4))) groves.push([x, z, i * 5 + k]) }
  const nooks = []; for (const [line, w] of STREETS.slice(0, -1)) for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i]; const [c, d] = line[i + 1]; const l = Math.hypot(c - a, d - b); for (let k = 0.5; k < l; k += 0.4) for (const s of both) { const x = a + (c - a) * k / l + (d - b) / l * s * (w + 0.62); const z = b + (d - b) * k / l - (c - a) / l * s * (w + 0.62); if (rows.every(([p, q]) => Math.hypot(x - p, z - q) > 2.35) && FREE.every(([p, q, r]) => Math.hypot(x - p, z - q) > Math.min(r, 6) + 0.3) && STREETS.every(([l2, w2]) => Town.away(x, z, l2)[0] > w2 + 0.45) && nooks.every(([p, q]) => Math.hypot(x - p, z - q) > 2.1)) nooks.push([x, z, Math.atan2(-(d - b) * s, (c - a) * s)]) } }
  const THINGS = []; const put = (r, solid, draw, front, y) => THINGS.push({ r, solid, y, draw: (f, random, i) => draw(f, i), front, n: 0 })
  put(6.4, 9, mountain, [[0, PEAK]]); put(4.6, 9, temple, [[0, PEAK]]); put(1.5, 3, steps, each(PIECES, (i) => [0, FOOT - (i + 0.5) * RUN]))
  put(1.1, 2, (f) => f.at(0, TOP, 0, 0, 0.7, () => Bamboo.draw.censer(f)), [[0, PEAK + 3.1]]); put(2.4, 7, ledge, [[-4.4, -10, 0.35], [4.6, -10.6, -0.35]])
  put(3.2, 0, (f) => f.at(0, 0, 0, 0, 0.86, () => Bamboo.draw.gate(f)), [[0, -5.5]]); put(2.6, 6, (f, i) => house(f, i, two[i]), rows); put(2.4, 5, (f, i) => house(f, i * 3 + 2, true), yards)
  put(2.5, 4, teahouse, [[4.1, -4.3, -H]]); put(1.8, 2, den, [[...DEN, 0.85]]); put(2.6, 5, Bamboo.draw.ginkgo, [[-3.6, 11.6, 0, 0.62]]); put(1, 1, props, nooks); put(1.2, 0, (f, i) => BambooFar.bamboo(f, i), groves)
  put(3, 0, Bamboo.draw.silk, [[0, 2.6, 0, 0.62], [0, -0.6, 0, 0.62], [0, -3.4, 0, 0.62]])
  function build (S) {
    const live = (x, z, make, i = 0) => S.mover((g) => { g.position.set(x, 0, z); return make(g, null, i) })
    live(...DEN, (g) => { g.rotation.y = 0.85; return panda(g) }); live(13.9, 1.6, mill)
    for (const [i, a] of [0.6, 1.5, 2.4, 3.6, 4.5, 5.5].entries()) live(7 * sin(a), PEAK + 7 * cos(a), mist, i)
  }
  // The mountain's own ground (see ../bake.js): v, a way out from the ball's middle → how high one stands above the ball.
  // Out to the rock's face, or one would fall into the hollow behind the rail.
  let mid = null
  function rise (v) {
    if (!mid) { const a = PEAK / 17; mid = { up: [0, cos(a), sin(a)], north: [0, sin(a), -cos(a)] } }
    const s = -Math.atan2(v[2], v[1]) * 17; const side = Math.asin(v[0]) * 18; if (Math.abs(side) < 1.24 && s > -FOOT && s < -HEAD + 0.1 && v[1] > 0) return lift(s + FOOT)
    const y = v[1] * mid.up[1] + v[2] * mid.up[2]; if (y < 0.8) return 0
    const z = v[1] * mid.north[1] + v[2] * mid.north[2]; const t = (18 + TOP + 0.07) / y; return Math.hypot(v[0] * t, z * t) < 5.4 ? t - 18 : 0
  }
  return { STREETS, FREE, THINGS, build, rise, rows, yards, groves, house }
})()
window.BambooTown = BambooTown
