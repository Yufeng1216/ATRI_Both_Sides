// Kyoto's station: a level hall under a white lattice, the platform of the star line behind it, the gates, the board, a
// stall with lunch boxes. x along the rails, z towards the town; the ground is made level for it (kyoto_land.js).
/* global THREE, KyotoKit */
'use strict'
const KyotoStation = (() => {
  const K = KyotoKit; const { C, H, both, each, sheet, bar, post, chochin, andon, bench } = K; const { sin, cos, PI, round, abs, min } = Math
  const steel = [0xc9d2d8, 0xffffff]; const pale = [0xd9d6cc, 0xf6f4ec]; const floor = [0xa8a59c, 0xc9c5ba]; const TOP = 0.6; const W = 9.4
  const arch = (z) => { const t = (z + 9) / 14.4; return 4.6 + 2.6 * sin(PI * min(1, 0.12 + t * 0.9)) } // the roof, from behind the rails to the front
  function shed (f) {
    // the floor of the hall, the platform with its yellow line, the edge above the rails
    f.box(2 * W, 0.5, 6.9, floor, 0, -0.22, 1.6); for (let i = -9; i <= 9; i++) f.box(0.02, 0.012, 6.8, 0x8f8c84, i, 0.034, 1.6); for (let i = 0; i < 7; i++) f.box(2 * W, 0.012, 0.02, 0x8f8c84, 0, 0.034, -1.4 + i)
    f.box(2 * W, 0.62, 3.3, [0x8f8c84, 0xc4c1b6], 0, TOP - 0.31, -4.05); f.box(2 * W, 0.62, 0.5, floor, 0, TOP / 2 - 0.31, -2.1); f.box(2 * W, 0.02, 0.1, 0xf2f0e8, 0, TOP + 0.008, -5.62); f.box(2 * W, 0.022, 0.3, 0xf2c230, 0, TOP + 0.009, -5.05); each(40, (i) => f.box(0.05, 0.012, 0.3, 0xd8a420, -W + 0.24 + i * 0.47, TOP + 0.02, -5.05))
    f.box(2 * W, 0.7, 0.12, [0x5a5a5c, 0x8a8a88], 0, 0.22, -5.76); f.box(2 * W + 3, 0.22, 2.6, [0x55524e, 0x7f7a72], 0, -0.05, -7.2); each(44, (i) => f.box(0.22, 0.1, 2.1, [0x9a978e, 0xbdbab0], -10.6 + i * 0.49, 0.09, -7.2)); for (const k of both) f.box(2 * W + 3, 0.12, 0.08, [0x6f7680, 0xc4ccd4], 0, 0.18, -7.2 + k * 0.62)
    f.box(2 * W, 1.5, 0.2, pale, 0, 0.6, -8.85) // the wall behind the rails, low: one sees the maples over it
    // columns like leaning trees, the lattice shell on them
    const N = 9; for (let i = 0; i < N; i++) { const x = -W + 0.35 + i * (2 * W - 0.7) / (N - 1); let last = null; for (let j = 0; j <= 12; j++) { const z = -9 + j * 1.2; const p = [x, arch(z), z]; if (last) bar(f, steel, last, p, 0.09, 0.16); last = p } }
    for (let j = 0; j <= 12; j++) { const z = -9 + j * 1.2; f.box(2 * W - 0.5, 0.09, 0.09, steel, 0, arch(z), z) }
    f.as('small', () => { for (let i = 0; i < N - 1; i++) for (let j = 0; j < 12; j++) { const x = -W + 0.35 + i * (2 * W - 0.7) / (N - 1); const w = (2 * W - 0.7) / (N - 1); const z = -9 + j * 1.2; bar(f, steel, [x, arch(z), z], [x + w, arch(z + 1.2), z + 1.2], 0.05); bar(f, steel, [x + w, arch(z), z], [x, arch(z + 1.2), z + 1.2], 0.05) } })
    sheet(f, [0x8fb0bc, 0xdcecf0], 8, 12, (s, t) => { const z = -9.3 + 15 * t; return [(W + 0.3) * (2 * s - 1), arch(z) + 0.16, z] }); if (f.season === 3) sheet(f, C.snow, 8, 8, (s, t) => { const z = -8.8 + 7 * t; return [W * (2 * s - 1), arch(z) + 0.24, z] })
    f.as('room', () => { each(33, (i) => sheet(f, C.pale, 1, 10, (s, t) => { const z = -8.6 + 13 * t; return [-W + 0.7 + i * 0.55, arch(z) - 0.16 - s * 0.16, z] })) }) // cedar blades below the glass
    for (const x of [-7.8, -2.6, 2.6, 7.8]) { for (const [z, y] of [[-2.7, 0], [4.35, 0]]) { f.rod(0.13, 0.16, 3.1, steel, x, 1.5, z); each(4, (i, a) => bar(f, steel, [x, 3, z], [x + 1.15 * cos(a + 0.78), arch(z + 1.15 * sin(a + 0.78)), z + 1.15 * sin(a + 0.78)], 0.09)); f.rod(0.24, 0.28, 0.2, pale, x, 0.1 + y, z) } }
    for (const x of [-8.6, 0, 8.6]) { f.rod(0.1, 0.12, 4.6, steel, x, 2.3, -8.75) }
    // the glass front, open in the middle and at both ends; a canopy
    for (const k of both) { f.as('glass', () => f.box(5.9, 3.6, 0.05, 0xbfe0ea, k * 6.1, 1.95, 4.62)); each(7, (i) => f.box(0.07, 3.6, 0.1, steel, k * (3.2 + i * 0.97), 1.9, 4.62)); for (const y of [0.15, 2.4, 3.75]) f.box(5.95, 0.08, 0.1, steel, k * 6.1, y, 4.62) } f.box(2 * W, 0.16, 1.5, steel, 0, 3.86, 5.1); f.box(2 * W + 0.1, 0.3, 0.1, C.wood, 0, 3.86, 5.86)
    f.box(3.1, 0.8, 0.14, C.dark, 0, 4.42, 5.75); f.sign({ t: '京都駅', at: [0, 4.42, 5.83], w: 2.8, h: 0.68, bg: '#2f2320', fg: '#fff3d6', dots: 130 }); for (const k of both) for (const i of [0, 1]) chochin(f, k * (2.35 + i * 0.75), 3.35, 5.45, 1.3, { text: ['京', '都'][i], tall: 1.1 })
    for (const k of both) { f.as('glass', () => f.box(0.05, 2.2, 3.2, 0xbfe0ea, k * W, 1.2, 2.9)); for (const z of [1.3, 2.9, 4.5]) f.box(0.1, 2.3, 0.07, steel, k * W, 1.15, z); f.box(0.1, 0.08, 3.2, steel, k * W, 2.32, 2.9) }
  }
  function inside (f) {
    f.as('room', () => {
      // the gates
      for (const x of [-2.55, -0.85, 0.85, 2.55]) { f.soft(0.32, 0.95, 1.35, 0.08, [0xb8bec4, 0xf2f5f6], x, 0.5, -0.4); f.box(0.24, 0.03, 0.4, 0x2f4a6a, x, 0.985, -0.1); f.box(0.2, 0.02, 0.18, 0x7fd0ff, x, 0.995, 0.15) } for (const k of both) { f.box(5.2, 0.9, 0.06, [0xb8bec4, 0xe8ecee], k * 5.6, 0.5, -0.4); f.box(5.3, 0.06, 0.1, C.wood, k * 5.6, 0.98, -0.4) }
      f.box(5.4, 0.9, 0.16, 0x1d2430, 0, 3, -0.5); f.box(5.5, 0.07, 0.22, C.wood, 0, 3.48, -0.5); for (const k of both) f.box(0.05, 1.6, 0.05, steel, k * 2.4, 4.2, -0.5)
      f.sign({ t: '星の新幹線　ほしわたり\n東京 ゆき　のりば →', at: [0, 3, -0.41], w: 5.2, h: 0.78, bg: '#1d2430', fg: '#ffd27a', dots: 120 }); f.sign({ t: 'ようこそ　四季の京都へ\n春 ← 出口 → 夏', at: [0, 3, -0.59], w: 5.2, h: 0.78, ry: PI, bg: '#1d2430', fg: '#d8f0ff', dots: 120 })
      // a stall of lunch boxes, lockers, seats, flowers of the four seasons in the middle
      f.at(-7.2, 0, 2.2, 0, 1, () => { f.box(2.6, 0.85, 0.8, C.wood, 0, 0.45, 0.4); f.box(2.7, 0.06, 0.95, C.pale, 0, 0.9, 0.4); each(8, (i) => { const x = -1.05 + (i % 4) * 0.7; const z = 0.2 + (i >> 2) * 0.38; f.box(0.5, 0.11, 0.3, [[0xb03038, 0xe06a60], [0x3a5a8a, 0x7fa0cc], [0x4a7a4a, 0x90c080], [0xd8a040, 0xf8d890]][i % 4], x, 0.99, z); f.box(0.3, 0.012, 0.16, 0xfff6e0, x, 1.05, z) }); for (const k of both) f.box(0.09, 2.4, 0.09, C.wood, k * 1.3, 1.2, 0); f.box(2.7, 0.09, 0.09, C.wood, 0, 2.35, 0); K.noren(f, 0, 2.3, 0.08, 2.4, 0.42, 0x8a2f36, ['駅', '弁', '当'], {}); f.box(2.5, 1.9, 0.1, C.sand, 0, 1, -0.75); each(3, (i) => f.box(2.3, 0.04, 0.3, C.pale, 0, 0.7 + i * 0.5, -0.56)); each(12, (i) => f.rod(0.05, 0.05, 0.2, [[0x6a9a4a, 0xb8dc80], [0x8a5a3a, 0xc89a68]][i % 2], -1 + (i % 6) * 0.4, 0.83 + (i > 5 ? 0.5 : 0), -0.56)) })
      f.at(8.9, 0, 2.4, -H, 1, () => each(12, (i) => { f.box(0.5, 0.6, 0.5, [[0xc85a4a, 0xe88a70], [0xd8d4c8, 0xf4f0e4]][(i + (i >> 2)) % 2], -1 + (i % 4) * 0.52, 0.32 + Math.floor(i / 4) * 0.62, 0); f.box(0.06, 0.12, 0.02, 0x3a3a40, -0.82 + (i % 4) * 0.52, 0.32 + Math.floor(i / 4) * 0.62, 0.26) }))
      for (const x of [4.6, 6.4]) seat(f, x, 0, 3.4, PI)
      f.rod(0.55, 0.45, 0.5, C.wood, 5.5, 0.28, 1.4); f.lathe([[0.18, 0], [0.34, 0.16], [0.3, 0.4], [0.2, 0.46]], [0x2f4a5a, 0x7fa4b0], 5.5, 0.52, 1.4); for (const [a, c] of [[-0.5, 'cherry'], [0.4, 'green'], [0.1, 'maple']]) { f.tube([[5.5, 0.95, 1.4], [5.5 + a * 0.6, 1.45, 1.4 + a * 0.2], [5.5 + a, 2, 1.4 - a * 0.3]], 0.025, C.dark); K.crown(f, [[5.5 + a, 2.02, 1.4 - a * 0.3, 0.22], [5.5 + a * 0.7, 1.62, 1.4, 0.15]], K.LEAVES[c], { leaves: 16, size: 0.05, fine: 0 }) }
      // the platform: seats, the station's name, a clock
      for (const x of [-6.2, 6.2]) f.at(0, TOP, 0, 0, 1, () => seat(f, x, 0, -2.95, PI))
      for (const x of [-4.4, 4.4]) { for (const k of both) post(f, x + k * 0.85, TOP, -3.35, 1.25, 0.07, steel); f.box(1.9, 0.75, 0.09, 0xf8f8f4, x, TOP + 1.3, -3.35); for (const k of both) f.sign({ t: 'きょうと\n京都　KYOTO\n' + (k > 0 ? '◀  とうきょう' : 'とうきょう  ▶'), at: [x, TOP + 1.3, -3.35 + k * 0.05], w: 1.84, h: 0.7, ry: k > 0 ? 0 : PI, bg: '#fbfbf7', fg: '#22304a', rim: '#2f6fb0', dots: 170 }) }
      f.rod(0.42, 0.42, 0.14, 0xf6f6f0, 0, 3.55, -3.1, H); f.box(0.05, 1.4, 0.05, steel, 0, 4.6, -3.1); for (const k of both) { each(12, (i, a) => f.box(0.03, 0.07, 0.01, 0x2a2a30, 0.33 * sin(a), 3.55 + 0.33 * cos(a), -3.1 + k * 0.075, 0, 0, -a)); f.box(0.035, 0.24, 0.012, 0x2a2a30, 0.06, 3.63, -3.1 + k * 0.078, 0, 0, -0.5); f.box(0.025, 0.32, 0.012, 0x2a2a30, -0.05, 3.69, -3.1 + k * 0.08, 0, 0, 0.35) }
      f.box(0.6, 1.5, 0.5, [0x2f5a8a, 0x7fb0dc], 8.4, TOP + 0.75, -2.8); f.as('glow', () => f.box(0.5, 0.8, 0.02, 0xe8f6ff, 8.4, TOP + 1, -3.06)); each(8, (i) => f.rod(0.045, 0.045, 0.16, [0xd84a3a, 0x3a8a5a, 0xf0b030, 0x4a6ac0][i % 4], 8.22 + (i % 4) * 0.12, TOP + 0.82 + (i >> 2) * 0.3, -3.08))
    })
    f.as('glow', () => { for (const z of [-6, -3.4, 1.4]) for (const x of [-6.5, -2.2, 2.2, 6.5]) f.box(1.5, 0.05, 0.12, 0xfff6e0, x, arch(z) - 0.5, z) })
  }
  const seat = (f, x, y, z, ry) => f.at(x, y, z, ry, 1, () => { for (const k of both) f.box(0.07, 0.42, 0.42, steel, k * 0.7, 0.21, 0); each(4, (i) => f.box(1.7, 0.05, 0.1, C.pale, 0, 0.44, -0.17 + i * 0.115)); each(3, (i) => f.box(1.7, 0.09, 0.04, C.pale, 0, 0.58 + i * 0.13, -0.26 - i * 0.03)) })
  return { shed, inside, seat, steel, TOP }
})()
window.KyotoStation = KyotoStation
