// 维多利亚's home in Roppongi: a workroom somebody sleeps in. Everything has its place, down to the last pin: the cloth by its colour,
// the buttons by theirs, the thread by number. Only the letters from home lie in no order at all.
/* global FamilyHomes */
'use strict'
;(() => {
  const { H, PI, pm, row, FL, STEEL, DARK, WHITE, LAMP, LEAF } = FamilyHomes
  const WALNUT = [0x4a3024, 0x7a5440]; const OAK = [0x8a6440, 0xc09468]; const EMERALD = [0x0f6a4c, 0x3cb084]; const DEEP = [0x0c4a38, 0x1f7a5c]; const MUSLIN = [0xdccdb0, 0xfff4dc]; const BRASS = [0xb08430, 0xf4d480]; const WINE = [0x6a2238, 0xa84a60]; const BLUSH = [0xd8a8a0, 0xf8d8cc]; const SAGE = [0x8aac94, 0xc8dccc]; const PAPER = 0xf4e8cc
  const parts = []; const RAINBOW = [0xb83a48, 0xd8683a, 0xe8b04a, 0x8aa84a, 0x2f8a64, 0x3a90a8, 0x3a5aa0, 0x6a4a94, 0xa85a8a]

  parts.push((f, k) => { // the cloth, from red to violet
    k.left(-0.8, () => {
      const b = f.box.bind(f); const s = f.soft.bind(f); const d = 0.4; const w = 2.74; for (const x of [-1.35, -0.45, 0.45, 1.35]) b(0.04, 2.1, d, WALNUT, x, FL + 1.05, d / 2); for (const y of [0.05, 0.5, 0.92, 1.34, 1.74, 2.1]) b(w, 0.035, d, WALNUT, 0, FL + y, d / 2); b(w, 2.08, 0.015, [0x3a261c, 0x604232], 0, FL + 1.05, 0.008)
      let n = 0; const light = (h, q) => FamilyHomes.mix(h, q < 0 ? 0x101018 : 0xffffff, Math.abs(q))
      for (const [r, y] of [0.92, 1.34, 1.74].entries()) for (let c = 0; c < 3; c++) for (let j = 0; j < 7; j++) { // bolts, their ends to the room
        const x = (c - 1) * 0.9 - 0.345 + j * 0.115; const h = RAINBOW[Math.min(8, Math.floor((c * 7 + j) / 21 * 9))]; const q = [0.35, 0, -0.3][r]; const c2 = [light(h, q - 0.18), light(h, q + 0.12)]; if (++n % 17 === 5) continue; const r1 = 0.046 + (n % 3) * 0.004; const y1 = FL + y + 0.02 + r1; f.rod(r1, r1, 0.34, c2, x, y1, 0.215, H); k.fine(() => { f.rod(0.018, 0.018, 0.345, PAPER, x, y1, 0.218, H); if (n % 2) f.ring(r1 * 0.66, 0.003, light(h, q - 0.3), x, y1, 0.386) }); if (n % 3) { f.rod(r1, r1, 0.33, c2, x, y1 + r1 * 1.95, 0.21, H); k.fine(() => f.rod(0.018, 0.018, 0.335, PAPER, x, y1 + r1 * 1.95, 0.213, H)) }
      }
      for (let c = 0; c < 3; c++) for (let j = 0; j < 4; j++) s(0.76, 0.07, 0.32, 0.025, [[MUSLIN, BLUSH, WINE, MUSLIN], [SAGE, EMERALD, DEEP, SAGE], [[0x3a4a7a, 0x6a80b8], [0x8a9ac4, 0xc4d0ec], [0x2a2a3a, 0x4a4a60], [0x6a5a8a, 0xa898c8]]][c][j], (c - 1) * 0.9, FL + 0.555 + j * 0.073, 0.21)
      for (let c = 0; c < 3; c++) for (const q of pm) { s(0.4, 0.36, 0.3, 0.02, [0x9a7a54, 0xd4b48a], (c - 1) * 0.9 + q * 0.21, FL + 0.25, 0.2); f.sign({ t: [['毛', '麻'], ['絹', '綿'], ['裏地', '型紙']][c][q < 0 ? 0 : 1], at: [(c - 1) * 0.9 + q * 0.21, FL + 0.28, 0.356], w: 0.15, h: 0.1, bg: '#fff6e0', fg: '#4a3024', dim: true, dots: 230 }) }
      s(0.5, 0.16, 0.34, 0.03, EMERALD, -0.85, FL + 2.2, 0.2); s(0.32, 0.2, 0.3, 0.02, BLUSH, 0.1, FL + 2.22, 0.2); f.rod(0.16, 0.16, 0.17, SAGE, 0.75, FL + 2.21, 0.2); f.rod(0.165, 0.165, 0.035, DEEP, 0.75, FL + 2.27, 0.2)
    })
  })

  parts.push((f, k) => { // the dress: silk on the left, muslin still on the right, and the chalk line between
    const [x, z] = [0.4, 1.3]; f.rod(0.5, 0.5, 0.014, DEEP, x, FL + 0.008, z); f.rod(0.45, 0.45, 0.016, [0xc8b890, 0xece0bc], x, FL + 0.01, z); f.rod(0.02, 0.02, 0.5, BRASS, x, FL + 0.28, z); for (let j = 0; j < 3; j++) f.turn(x, FL + 0.12, z, 0, j * 2.1 + 0.5, 0, () => { f.tube([[0, 0.05, 0], [0, -0.02, 0.14], [0, -0.09, 0.24]], 0.016, WALNUT) })
    f.at(x, FL, z, -0.3, [0.88, 1, 0.88], () => {
      const half = (a, c, open) => { const g = (r, y, r2, y2, [lo, hi]) => f.add(new THREE.CylinderGeometry(r2, r, y2 - y, 26, 1, !open, a, PI), [y, y2].map((h) => FamilyHomes.mix(lo, hi, (h - 0.36) / 1.02)), 0, (y + y2) / 2, 0, 0, 0, 0); g(0.4, 0.36, 0.33, 0.56, c); g(0.33, 0.56, 0.23, 0.8, c); g(0.23, 0.8, 0.15, 0.97, c); g(0.15, 0.97, 0.125, 1.04, c); g(0.125, 1.04, 0.165, 1.2, c); g(0.165, 1.2, 0.15, 1.3, c); g(0.15, 1.3, 0.07, 1.38, c) }
      half(0, EMERALD); half(PI, MUSLIN); f.rod(0.055, 0.06, 0.08, MUSLIN, 0, 1.41, 0); f.rod(0.062, 0.062, 0.02, WALNUT, 0, 1.455, 0); f.ball(0.025, BRASS, 0, 1.48, 0); f.ring(0.128, 0.014, DEEP, 0, 1.04, 0, H)
      f.egg(0.075, 0.1, 0.075, EMERALD, 0.165, 1.28, 0); f.egg(0.09, 0.085, 0.09, EMERALD, 0.185, 1.23, 0) // one sleeve
      k.fine(() => { for (let j = 0; j < 9; j++) f.ball(0.007, [0xffffff, 0xff6a7a, 0xffd84a][j % 3], -0.02, 0.98 + j * 0.036, 0.13 + Math.sin(j * 0.42) * 0.045); for (let j = 0; j < 12; j++) { const a = PI + 0.15 + j * 0.24; f.rod(0.004, 0.004, 0.035, 0x5a90c0, Math.sin(a) * 0.392, 0.41, Math.cos(a) * 0.392, 0.3) } for (let j = 0; j < 5; j++) f.ball(0.011, BRASS, 0.03, 1.1 + j * 0.045, 0.155) })
      f.tube([[-0.11, 1.36, 0.04], [-0.15, 1.24, 0.12], [-0.12, 0.98, 0.14], [-0.17, 0.8, 0.22]], 0.009, 0xffe07a); f.at(0.12, 1.04, 0.09, 0.8, () => { for (const q of pm) f.egg(0.055, 0.03, 0.014, DEEP, q * 0.05, 0, 0.02, 0, 0, q * 0.35); f.ball(0.016, DEEP, 0, 0, 0.03) })
    }); k.solid(0.5, 0.8, 0.5, x, 0.8, z)
  })

  parts.push((f, k) => { // the machine at the window, black and gold, her grandmother's
    const b = f.box.bind(f); const s = f.soft.bind(f); const y = FL + 0.74; const [x, z] = [-0.9, 1.8]
    s(1.42, 0.045, 0.52, 0.015, WALNUT, x, y - 0.022, z); for (const q of pm) { for (const v of pm) b(0.04, 0.7, 0.04, DARK, x + q * 0.58, FL + 0.35, z + v * 0.18); f.tube([[x + q * 0.58, FL + 0.1, z - 0.18], [x + q * 0.58, FL + 0.38, z], [x + q * 0.58, FL + 0.1, z + 0.18]], 0.012, DARK); f.ring(0.09, 0.01, BRASS, x + q * 0.58, FL + 0.44, z, 0, H) } b(1.16, 0.03, 0.03, DARK, x, FL + 0.12, z); b(0.42, 0.025, 0.26, DARK, x, FL + 0.1, z, 0.12); k.fine(() => row(5, 0.07, (a) => b(0.035, 0.03, 0.22, BRASS, x + a, FL + 0.1, z, 0.12)))
    f.at(x - 0.08, y, z + 0.02, PI, () => { s(0.46, 0.05, 0.2, 0.015, WALNUT, 0, 0.025, 0); s(0.42, 0.03, 0.16, 0.012, [0x17191f, 0x3a3d48], 0, 0.062, 0); s(0.08, 0.2, 0.1, 0.03, [0x17191f, 0x3a3d48], 0.15, 0.17, 0); s(0.36, 0.075, 0.09, 0.035, [0x17191f, 0x3a3d48], 0.0, 0.28, 0); s(0.065, 0.15, 0.08, 0.025, [0x17191f, 0x3a3d48], -0.15, 0.22, 0); f.rod(0.006, 0.006, 0.09, STEEL, -0.15, 0.115, 0); b(0.04, 0.008, 0.05, STEEL, -0.15, 0.082, 0.005); f.rod(0.062, 0.062, 0.02, BRASS, 0.215, 0.24, 0, 0, 0, H); f.rod(0.018, 0.018, 0.055, EMERALD, 0.06, 0.345, 0); f.tube([[0.06, 0.36, 0], [-0.08, 0.34, 0.02], [-0.15, 0.27, 0.045], [-0.15, 0.1, 0.01]], 0.0025, 0x3cb084); k.fine(() => { f.ring(0.03, 0.004, BRASS, 0.02, 0.28, 0.047); b(0.16, 0.004, 0.003, BRASS, 0, 0.255, 0.047); b(0.3, 0.004, 0.003, BRASS, 0, 0.068, 0.082) }) })
    f.at(x - 0.0, y, z - 0.08, 0, () => { b(0.5, 0.01, 0.3, EMERALD, 0.26, 0.006, 0.02, 0, 0.1); f.tube([[0.3, 0.0, -0.17], [0.32, -0.06, -0.2], [0.34, -0.3, -0.2]], 0.05, EMERALD, 0.07) }); k.lamp(x + 0.6, y, z + 0.14, DEEP, 0.095); f.at(x - 0.58, y, z - 0.1, 0, () => { f.egg(0.05, 0.035, 0.05, WINE, 0, 0.03, 0); k.fine(() => { for (let j = 0; j < 7; j++) f.rod(0.002, 0.002, 0.05, STEEL, Math.cos(j) * 0.025, 0.08, Math.sin(j) * 0.025, 0.2 * Math.sin(j), 0, -0.2 * Math.cos(j)).ball(0.006, [0xffffff, 0xffd84a, 0xff6a7a][j % 3], Math.cos(j) * 0.031, 0.106, Math.sin(j) * 0.031) }) })
    f.turn(x + 0.4, y + 0.012, z - 0.17, 0, 0.7, 0, () => { for (const q of pm) { f.box(0.012, 0.005, 0.13, STEEL, q * 0.006, 0, 0.06, 0, q * 0.1); f.ring(0.022, 0.006, WINE, q * 0.02, 0, -0.03, H) } }); k.chair(x, 1.08, 0, EMERALD, WALNUT)
    k.pot(0.12, 1.0, 1.98, SAGE, 0.075, 0.11); k.leaves(0.12, 1.11, 1.98, 9, 0.2, LEAF, 2); b(0.5, 0.03, 0.2, WALNUT, 0.12, 0.985, 1.99)
    k.front(0, () => { for (const [x0, q] of [[-1.04, 1], [2.05, -1]]) { for (let j = 0; j < 4; j++) f.rod(0.045, 0.055, 1.42, [SAGE, MUSLIN][j % 2], x0 + q * j * 0.065, 1.62, 0.07); f.ring(0.1, 0.014, EMERALD, x0 + q * 0.1, 1.35, 0.075, H) } f.rod(0.014, 0.014, 2.8, BRASS, 0.82, 2.34, 0.07, 0, 0, H) }) // curtains she has sewn
  })

  parts.push((f, k) => { // the buttons, and the first of them
    k.left(1.05, () => {
      const b = f.box.bind(f); for (const y of [1.02, 1.32, 1.62]) { b(0.74, 0.03, 0.2, WALNUT, 0, y, 0.1); for (const q of pm) b(0.02, 0.08, 0.14, BRASS, q * 0.3, y - 0.05, 0.08) }
      const jar = (x, y, cs, n, lid = BRASS) => { k.glass(() => f.rod(0.065, 0.065, 0.17, 0xe4f8ff, x, y + 0.09, 0.1)); f.rod(0.068, 0.068, 0.02, lid, x, y + 0.185, 0.1); k.fine(() => { for (let j = 0; j < n; j++) { const a = j * 2.4; const r = 0.02 + (j % 3) * 0.013; f.rod(0.017, 0.017, 0.007, cs[j % cs.length], x + Math.cos(a) * r, y + 0.016 + j * 0.0052, 0.1 + Math.sin(a) * r, (j % 5 - 2) * 0.3, 0, (j % 3 - 1) * 0.4) } }) }
      for (let j = 0; j < 9; j++) { const h = RAINBOW[j]; jar(-0.29 + (j % 5) * 0.146, j < 5 ? 1.335 : 1.635, [h, FamilyHomes.mix(h, 0xffffff, 0.35), FamilyHomes.mix(h, 0x000000, 0.2)], 24 - (j * 5 % 9)) } jar(0.29, 1.635, [0xfff4e0], 1, EMERALD); f.sign({ t: '最初の一つ', at: [0.29, 1.69, 0.168], w: 0.09, h: 0.04, bg: '#fff6e0', fg: '#0f6a4c', dim: true, dots: 400 })
      for (let j = 0; j < 5; j++) { const x = -0.28 + j * 0.14; const c = [EMERALD, WINE, BRASS, BLUSH, SAGE][j]; f.rod(0.052, 0.052, 0.045, c, x, 1.09, 0.1, H); f.rod(0.058, 0.058, 0.006, PAPER, x, 1.09, 0.126, H); f.rod(0.02, 0.02, 0.009, WALNUT, x, 1.09, 0.127, H); b(0.03, 0.16 + (j % 3) * 0.05, 0.004, c, x + 0.045, 0.98 - (j % 3) * 0.025, 0.2) } // ribbons
    })
    f.at(-2.1, FL, 1.05, 0, () => { f.soft(0.3, 0.42, 0.56, 0.03, [0x9a7a54, 0xd4b48a], 0, 0.21, 0); for (let j = 0; j < 6; j++) f.rod(0.022, 0.022, 0.5 + (j % 3) * 0.08, [EMERALD, PAPER, WINE, SAGE, PAPER, BLUSH][j], -0.04 + (j % 2) * 0.09, 0.5, -0.18 + j * 0.07, 0.06 * (j % 3 - 1), 0, 0.05) })
  })

  parts.push((f, k) => { // the cutting table, the patterns, what she thinks of
    const b = f.box.bind(f); const s = f.soft.bind(f); const y = FL + 0.86; const [x, z] = [-0.4, -1.91]
    s(1.36, 0.04, 0.56, 0.012, OAK, x, y - 0.02, z); s(1.28, 0.8, 0.44, 0.02, WALNUT, x, FL + 0.42, z - 0.02); for (const q of [-1, 0, 1]) for (const u of [0.17, 0.42, 0.67]) { b(0.39, 0.21, 0.014, OAK, x + q * 0.42, FL + u, z + 0.205); b(0.08, 0.016, 0.02, BRASS, x + q * 0.42, FL + u + 0.03, z + 0.22) }
    b(0.92, 0.006, 0.42, [0x3f8a6a, 0x5cae88], x + 0.14, y + 0.004, z + 0.02); k.fine(() => { for (let j = 0; j < 9; j++) b(0.004, 0.003, 0.42, 0xbfe4cc, x - 0.28 + j * 0.105, y + 0.008, z + 0.02); for (let j = 0; j < 4; j++) b(0.92, 0.003, 0.004, 0xbfe4cc, x + 0.14, y + 0.008, z - 0.14 + j * 0.105) })
    f.at(x + 0.14, y + 0.012, z + 0.02, 0.1, () => { k.flat([[-0.3, -0.13], [0.12, -0.17], [0.32, -0.02], [0.26, 0.13], [-0.05, 0.08], [-0.3, 0.15]], 0.004, PAPER, 0, 0, 0, -H) }); f.rod(0.006, 0.006, 0.46, BRASS, x + 0.05, y + 0.024, z + 0.13, 0, 0.12, H); b(0.52, 0.01, 0.035, [0xd8b482, 0xf4dcb0], x + 0.2, y + 0.02, z - 0.16, 0, -0.08); f.rod(0.04, 0.034, 0.1, EMERALD, x - 0.56, y + 0.05, z - 0.15); for (let j = 0; j < 4; j++) f.rod(0.006, 0.006, 0.16, [WINE, BRASS, WHITE, DEEP][j], x - 0.56 + (j - 1.5) * 0.015, y + 0.13, z - 0.15, 0, 0, (1.5 - j) * 0.12); k.cup(x - 0.52, y, z + 0.1, MUSLIN, 0.036)
    k.back(-0.4, () => {
      b(1.3, 0.78, 0.02, [0xb08a5c, 0xd4b080], 0, 1.68, 0.01); for (const q of pm) { b(1.36, 0.035, 0.035, WALNUT, 0, 1.68 + q * 0.4, 0.018); b(0.035, 0.8, 0.035, WALNUT, q * 0.665, 1.68, 0.018) }
      const figure = (x, y, c, wide, lean = 0) => { b(0.23, 0.34, 0.006, 0xfffaf0, x, y, 0.024, 0, 0, lean); f.turn(x, y, 0.03, 0, 0, lean, () => k.fine(() => { f.rod(0.018, 0.018, 0.004, 0xe8c4a8, 0, 0.125, 0, H); b(0.012, 0.03, 0.003, 0xe8c4a8, 0, 0.1, 0); b(0.055, 0.075, 0.004, c, 0, 0.055, 0); k.flat([[-0.025, 0.02], [0.025, 0.02], [wide, -0.12], [-wide, -0.12]], 0.004, c, 0, 0, 0); for (const q of pm) { b(0.01, 0.09, 0.003, 0xe8c4a8, q * 0.042, 0.045, 0, 0, 0, q * 0.3); b(0.01, 0.035, 0.003, 0x6a5a5a, q * 0.016, -0.138, 0) } })); f.ball(0.011, BRASS, x, y + 0.155, 0.034) }
      figure(-0.48, 1.84, EMERALD, 0.09, 0.03); figure(-0.19, 1.86, WINE, 0.055, -0.04); figure(0.1, 1.83, BLUSH, 0.1, 0.02); for (let j = 0; j < 8; j++) b(0.09, 0.075, 0.008, [EMERALD, DEEP, SAGE, MUSLIN, BRASS, BLUSH, WINE, [0x3a5aa0, 0x7a98d8]][j], -0.53 + (j % 4) * 0.105, 1.5 - Math.floor(j / 4) * 0.09, 0.026, 0, 0, (j % 3 - 1) * 0.05)
      b(0.3, 0.2, 0.006, [0x6a8aa0, 0xc4d4dc], 0.46, 1.9, 0.024, 0, 0, 0.03); k.fine(() => { for (let j = 0; j < 9; j++) b(0.004, 0.035, 0.003, 0xffffff, 0.35 + j * 0.028, 1.88 + (j * 5 % 4) * 0.022, 0.029, 0, 0, -0.2) }); b(0.16, 0.09, 0.005, EMERALD, 0.46, 1.84, 0.03) // rain, as a colour
      f.sign({ kind: 'list', t: '卒業制作', rows: ['一月 仮縫い', '二月 本縫い', '三月 ショー'], at: [0.4, 1.53, 0.026], w: 0.36, h: 0.36, bg: '#fffaf0', fg: '#0f6a4c', dim: true, dots: 280 }); f.sign({ t: '少しずつ、急がない。', at: [-0.12, 1.35, 0.026], w: 0.42, h: 0.07, bg: '#f4e8cc', fg: '#5a3a2a', dim: true, dots: 300 })
    })
    k.right(-0.91, () => { b(0.34, 1.6, 0.05, BRASS, 0, FL + 0.9, 0.09, -0.06); b(0.29, 1.54, 0.01, [0x9ab8c4, 0xe4f4f8], 0, FL + 0.9, 0.118, -0.06); for (const [u, w] of [[0.05, 0.02], [0.0, 0.045]]) b(w, 1.0, 0.004, [0xbcd4dc, 0xeef8fa], u, FL + 0.95, 0.126, -0.06, 0, -0.16); f.at(0.0, FL + 1.74, 0.07, 0, () => { for (const q of pm) f.egg(0.075, 0.038, 0.015, EMERALD, q * 0.07, 0, 0, 0, 0, q * 0.3); f.ball(0.022, DEEP, 0, 0, 0.012) }) }) // the glass with a ribbon on it
  })

  parts.push((f, k) => f.at(0, 0, 1.45, () => { // the bed, made as in a boarding school; the trunk; the box of letters
    const b = f.box.bind(f); const s = f.soft.bind(f); k.bed(1.36, 2.27, -2.17, -0.27, { high: 0.34, wood: WALNUT, quilt: SAGE, fold: WHITE, pillow: WHITE, head: 0.92 }); for (const q of pm) f.ball(0.045, BRASS, 1.815 + q * 0.42, FL + 0.96, -2.14); s(0.92, 0.02, 0.2, 0.008, EMERALD, 1.815, FL + 0.542, -0.62); s(0.32, 0.26, 0.1, 0.045, EMERALD, 1.72, FL + 0.66, -1.72, -0.35); f.ball(0.02, BRASS, 1.72, FL + 0.67, -1.665)
    f.at(1.83, FL, 0.1, 0, () => { s(0.8, 0.34, 0.42, 0.03, [0x6a4230, 0x9a6a4c], 0, 0.17, 0); s(0.82, 0.09, 0.44, 0.03, [0x5a3626, 0x8a5c42], 0, 0.36, 0); for (const q of pm) { b(0.05, 0.42, 0.45, OAK, q * 0.26, 0.21, 0); for (const v of pm) f.ball(0.02, BRASS, q * 0.38, 0.33, v * 0.2) } b(0.08, 0.08, 0.012, BRASS, 0, 0.3, 0.222); k.solid(0.7, 0.2, 0.34, 0, 0.6, 0)
      for (const [x, t, c, bg] of [[-0.12, 'LONDON', '#ffffff', '#2f5a90'], [0.12, '東京', '#ffffff', '#b83a48']]) f.sign({ t, at: [x, 0.17, 0.2165], w: 0.17, h: 0.09, rz: x * 0.6, bg, fg: c, dim: true, dots: 300 })
      f.at(-0.14, 0.405, 0.02, 0.12, () => { b(0.36, 0.012, 0.26, BLUSH, 0, 0.006, 0); for (const q of pm) { b(0.36, 0.12, 0.012, BLUSH, 0, 0.06, q * 0.125); b(0.012, 0.12, 0.26, BLUSH, q * 0.175, 0.06, 0) } for (let j = 0; j < 8; j++) f.as('glow', () => b(0.24 + (j % 3) * 0.025, 0.15 + (j % 4) * 0.012, 0.006, [0xfff6e4, 0xd8e8f4, 0xf8dcd4, 0xf4ecc8][j % 4], (j % 3 - 1) * 0.025, 0.085, -0.09 + j * 0.026, -0.12 + (j % 3) * 0.05, 0, (j % 5 - 2) * 0.03)); f.turn(0.02, 0.128, 0.115, -0.2, 0, 0, () => { b(0.045, 0.055, 0.006, WINE, 0.08, 0, 0); b(0.03, 0.035, 0.008, 0xffe8c0, 0.08, 0, 0) }) })
      b(0.2, 0.004, 0.14, 0xfff6e4, 0.24, 0.408, 0.05, 0, -0.3); k.fine(() => { for (let j = 0; j < 5; j++) b(0.14 - (j === 4 ? 0.06 : 0), 0.003, 0.005, 0x5a6a9a, 0.24, 0.411, 0.0 + j * 0.022, 0, -0.3) }); f.egg(0.032, 0.03, 0.032, [0xb83a3a, 0xf07060], 0.31, 0.435, -0.09); b(0.004, 0.02, 0.004, OAK, 0.31, 0.47, -0.09) }) // an apple
    k.right(-1.2, () => { k.frame(0, 1.68, 0.5, 0.38, BRASS, [0x8ab87a, 0xcfe4f0]); b(0.42, 0.1, 0.004, [0x5a9a5a, 0x7ab86a], 0, 1.555, 0.031); b(0.13, 0.1, 0.005, [0xd8c4a8, 0xf4e8d4], -0.09, 1.63, 0.032); k.flat([[-0.085, 0], [0.085, 0], [0, 0.07]], 0.005, WINE, -0.09, 1.68, 0.034); b(0.02, 0.05, 0.004, OAK, 0.12, 1.62, 0.033); f.ball(0.05, [0x4a8a4a, 0x7ab85a], 0.12, 1.69, 0.03); k.fine(() => { for (const [u, v] of [[0.1, 1.7], [0.14, 1.68], [0.12, 1.72], [0.095, 1.67]]) f.ball(0.008, 0xe84a4a, u, v, 0.078) }) }) // the house with the apple tree
    b(0.012, 0.16, 0.3, BRASS, 2.28, 1.35, -1.75); k.glow(() => f.rod(0.05, 0.075, 0.12, LAMP, 2.18, 1.4, -1.75))
  }))

  parts.push((f, k) => { // somebody to sit and be measured; the coat that waits for rain
    const b = f.box.bind(f); const s = f.soft.bind(f); const [x, z] = [0.1, 0]; f.rod(0.29, 0.27, 0.34, WINE, x, FL + 0.23, z); f.rod(0.3, 0.29, 0.07, WINE, x, FL + 0.42, z); f.ball(0.022, BRASS, x, FL + 0.455, z); k.fine(() => { for (let j = 0; j < 20; j++) f.rod(0.008, 0.008, 0.07, BRASS, x + Math.cos(j * PI / 10) * 0.276, FL + 0.08, z + Math.sin(j * PI / 10) * 0.276) })
    f.at(-0.41, FL, 0.07, 0, () => { f.rod(0.17, 0.17, 0.025, WALNUT, 0, 0.55, 0); f.rod(0.016, 0.02, 0.54, BRASS, 0, 0.28, 0); f.rod(0.03, 0.12, 0.03, BRASS, 0, 0.02, 0); f.lathe([[0.04, 0], [0.065, 0.025], [0.06, 0.08], [0.025, 0.105]], EMERALD, -0.02, 0.563, -0.05); f.ball(0.012, BRASS, -0.02, 0.675, -0.05); f.tube([[0.04, 0.61, -0.05], [0.085, 0.65, -0.05]], 0.008, EMERALD, 0.006); k.cup(0.06, 0.563, 0.07, MUSLIN, 0.03) })
    k.right(-1.55, () => {
      b(0.9, 0.08, 0.025, WALNUT, 0, 1.76, 0.013); for (const u of [-0.32, 0, 0.32]) f.rod(0.01, 0.014, 0.07, BRASS, u, 1.75, 0.045, H)
      s(0.36, 0.6, 0.1, 0.04, DEEP, -0.32, 1.38, 0.07); k.flat([[-0.18, 0], [0.18, 0], [0.24, -0.3], [-0.24, -0.3]], 0.08, DEEP, -0.32, 1.12, 0.03); for (const q of pm) s(0.09, 0.5, 0.09, 0.035, DEEP, -0.32 + q * 0.2, 1.42, 0.07, 0, 0, q * 0.12); for (let j = 0; j < 4; j++) f.ball(0.014, BRASS, -0.32, 1.55 - j * 0.12, 0.124); f.rod(0.02, 0.02, 0.3, WINE, 0.0, 1.55, 0.06); f.cone(0.05, 0.6, WINE, 0.0, 1.36, 0.06); f.tube([[0, 1.68, 0.06], [0, 1.76, 0.07], [0.05, 1.74, 0.07]], 0.01, OAK); f.rod(0.17, 0.17, 0.014, [0xc8a468, 0xf0d8a4], 0.32, 1.62, 0.06, H + 0.1); f.dome(0.095, [0xc8a468, 0xf0d8a4], 0.32, 1.62, 0.065, H); f.ring(0.1, 0.014, EMERALD, 0.32, 1.62, 0.075)
      s(0.86, 0.03, 0.24, 0.01, WALNUT, 0.0, FL + 0.3, 0.13); for (const q of pm) b(0.03, 0.3, 0.22, WALNUT, q * 0.4, FL + 0.15, 0.13); for (const [u, c] of [[-0.24, [0x2a1c1a, 0x54403a]], [0.12, EMERALD]]) k.shoes(u, FL, 0.15, 0, c, { size: 0.92, sole: 0x2a1c18, lace: 0xe8d8b0 }); k.bowl(0.24, FL + 0.315, 0.13, BRASS, 0.07)
    }); k.pendant(-0.15, -0.3, DEEP, 0.34, 0.24); f.soft(0.7, 0.016, 0.42, 0.006, WINE, 1.04, FL + 0.008, -1.87)
  })

  FamilyHomes.rooms.victoria = {
    parts,
    house: {
      walls: [0xb8d0c0, 0xe8f4ea], outer: [0x54685e, 0x8aa294], trim: WALNUT, skirt: WALNUT, floor: [[0x7a5438, 0xa87a56], [0x6e4a30, 0x9c704c], [0x84603f, 0xb48660]], gap: 0x3a261c,
      l: -2.3, r: 2.3, windows: [[-1.95, 0.94, 0.83, 2.35, { bars: 3, cross: 0.76 }]],
      outside (f, k, { b, bay, light }) {
        const wall = [0x717d86, 0xc0cbd0]
        b(4.8, 3, 4.87, wall, 0, 1.5, -4.735)
        for (let i = 1; i <= 8; i++) {
          const y = i * 3
          b(4.94, 0.2, 9.56, STEEL, 0, y - 0.09, -2.48)
          if (i === 8) break
          if (i !== 6) {
            b(4.8, 2.89, 9.4, wall, 0, y + 1.4, -2.5)
            for (const q of pm) f.at(0, y, q > 0 ? 2.21 : -7.21, q > 0 ? 0 : PI, () => {
              for (const x of [-1.09, 1.09]) bay(x, 1.53, 0, 1.76, i + q + (x > 0 ? 1 : 0), 1.78)
            })
          }
          for (const q of pm) f.at(q * 2.4, y, -2.5, q * H, () => {
            row(4, 2.22, (x, j) => { if (i !== 6) bay(x, 1.55, 0, 1.55, i + j + q, 1.69) })
            b(8.88, 0.09, 0.34, STEEL, 0, 0.12, 0.08)
            b(8.88, 0.69, 0.05, [0x334960, 0x76979e], 0, 0.49, 0.24)
            row(5, 2.19, (x) => b(0.07, 0.91, 0.12, DARK, x, 0.55, 0.24))
          })
        }
        for (const q of pm) {
          b(0.32, 24.3, 0.43, DARK, q * 2.21, 12.15, 2.12)
          b(0.12, 24, 0.08, BRASS, q * 2.21, 12, 2.36)
          b(0.19, 21, 0.28, this.trim, q * 0.12, 13.5, 2.18)
        }
        b(3.97, 0.17, 0.92, DARK, 0, 2.64, 2.54); light(0, 2.51, 2.58)
        b(4.98, 0.28, 9.64, DARK, 0, 24.11, -2.51)
        b(3.2, 1.31, 3.33, wall, 0, 24.9, -2.45)
        row(6, 0.14, (a) => b(2.73, 0.063, 0.09, DARK, 0, 24.92 + a, -0.78))
        f.rod(0.035, 0.065, 1.64, STEEL, 0.8, 26.33, -2); k.glow(() => f.ball(0.08, 0xff5048, 0.8, 27.16, -2))
      }
    },
    leaf (f) { // dark, tall, a brass knocker shaped like a thimble
      const b = f.box.bind(f); const x = -0.55; f.soft(1.08, 2.16, 0.055, 0.015, DEEP, x, 1.13, 0); for (const q of pm) { for (const u of pm) { b(0.32, 0.66, 0.014, EMERALD, x + u * 0.21, 0.52, q * 0.03); b(0.32, 0.6, 0.014, EMERALD, x + u * 0.21, 1.32, q * 0.03) } b(0.74, 0.3, 0.012, [0xffe8b8, 0xfff6dc], x, 1.94, q * 0.03); for (const u of [-0.185, 0, 0.185]) b(0.02, 0.3, 0.016, DEEP, x + u, 1.94, q * 0.032); f.ball(0.034, BRASS, x - 0.41, 1.04, q * 0.06); b(0.05, 0.14, 0.01, BRASS, x - 0.41, 1.04, q * 0.031) } b(0.26, 0.05, 0.012, BRASS, x, 0.95, 0.032); f.lathe([[0.03, 0], [0.026, 0.05], [0.012, 0.07]], BRASS, x, 1.34, 0.05); f.ring(0.045, 0.009, BRASS, x, 1.33, 0.05)
    }
  }
})()
