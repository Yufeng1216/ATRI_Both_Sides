// 小涩's home in Harajuku: a detached house shared with her father. Hers: the loft bed with the desk under it, the medals, the games.
// Her father's: the shelf with the cameras and the tools, the kitchen, the door behind which he sleeps after the late shift.
/* global FamilyHomes */
'use strict'
;(() => {
  const { H, PI, pm, row, FL, STEEL, DARK, WHITE, LAMP } = FamilyHomes
  const PINE = [0xb98852, 0xe8c08a]; const PALE = [0xd8b482, 0xf4dcb0]; const ORANGE = [0xe06422, 0xffa054]; const NAVY = [0x26375f, 0x4a639c]; const TEAL = [0x2a7a82, 0x6cc0c0]; const RED = [0xb83430, 0xf07060]; const GOLD = [0xc88a1c, 0xffdc6a]; const SILVER = [0x98a4b4, 0xeef4fa]; const BRONZE = [0x9a5a30, 0xe0a070]
  const parts = []

  parts.push((f, k) => { // the bed up there, its ladder, who sleeps there with her
    const [x, z] = [-1.79, -1.18]; const b = f.box.bind(f); const s = f.soft.bind(f)
    for (const a of [-2.245, -1.335]) for (const c of [-2.14, -0.22]) s(0.08, 2.2 - FL, 0.08, 0.02, PINE, a, (2.2 + FL) / 2, c)
    b(0.98, 0.07, 1.98, PINE, x, 1.71, z); for (const c of [-2.14, -0.22]) for (const y of [1.98, 2.13]) b(0.9, 0.05, 0.04, PINE, x, y, c); for (const y of [1.98, 2.13]) b(0.035, 0.05, 1.42, PINE, -1.335, y, -1.44); for (let j = 0; j < 5; j++) b(0.03, 0.4, 0.05, PINE, -1.335, 1.94, -2.0 + j * 0.31)
    s(0.88, 0.14, 1.84, 0.05, WHITE, x, 1.815, z); s(0.62, 0.12, 0.34, 0.055, WHITE, x, 1.93, -1.92); s(0.9, 0.15, 1.24, 0.06, ORANGE, x, 1.9, -0.93); for (const c of [-1.3, -0.95, -0.6]) s(0.905, 0.152, 0.07, 0.03, 0xfff0dc, x, 1.901, c); s(0.9, 0.07, 0.17, 0.03, 0xfff0dc, x, 1.95, -1.55)
    f.at(-2.1, 1.98, -1.98, 0.7, () => { f.egg(0.11, 0.1, 0.15, [0x9aa8b8, 0xe4ecf4], 0, 0.02, 0); for (const q of pm) { f.ball(0.014, 0x2a2a34, q * 0.045, 0.05, 0.13); f.egg(0.03, 0.012, 0.06, [0x9aa8b8, 0xd4dee8], q * 0.12, -0.03, 0.03) } f.ball(0.02, 0x4a4a58, 0, 0.02, 0.148) }) // a seal out of the claw machine
    f.at(-1.5, 1.97, -1.99, -0.2, () => { f.egg(0.075, 0.1, 0.07, [0x2f3a56, 0x55688c], 0, 0.04, 0); f.egg(0.055, 0.075, 0.05, 0xffffff, 0, 0.03, 0.03); f.cone(0.018, 0.04, 0xffa030, 0, 0.09, 0.075, H); for (const q of pm) f.ball(0.01, 0x20202a, q * 0.025, 0.11, 0.062) }) // and a penguin
    for (const q of pm) f.turn(-1.2, 1.03, -0.47 + q * 0.17, 0, 0, 0.1, () => s(0.045, 1.98, 0.05, 0.015, PALE, 0, 0, 0)); for (let j = 0; j < 6; j++) s(0.07, 0.035, 0.33, 0.012, PALE, -1.13 - j * 0.029, 0.4 + j * 0.29, -0.47)
    k.glow(() => b(0.05, 0.025, 1.5, LAMP, -2.05, 1.66, -1.18)) // the light under it
    b(0.012, 0.42, 0.62, [0x3a5a8a, 0x5a7ab0], -2.262, 2.42, -1.1); f.at(-2.25, 0, 0, H, () => f.sign({ t: 'もう一周！', at: [1.1, 2.42, 0.002], w: 0.6, h: 0.4, bg: '#33548a', fg: '#ffd84a', dim: true, dots: 220 })) // over her pillow
  })

  parts.push((f, k) => { // under it: where the homework is done, or folded
    const b = f.box.bind(f); const s = f.soft.bind(f); const y = 0.88; k.solid(0.4, 0.5, 1.3, -2.02, 0.5, -1.25)
    s(0.52, 0.04, 1.42, 0.015, PALE, -2.03, y - 0.02, -1.25); b(0.46, 0.7, 0.04, PALE, -2.03, 0.5, -1.93); s(0.46, 0.7, 0.36, 0.02, PALE, -2.03, 0.5, -0.76); for (const u of [0.28, 0.5, 0.72]) { b(0.014, 0.19, 0.32, WHITE, -1.796, u, -0.76); f.ball(0.016, ORANGE, -1.785, u, -0.76) }
    b(0.2, 0.004, 0.28, 0xffffff, -1.93, y + 0.003, -1.22, 0, 0.12); f.turn(-1.93, y + 0.007, -1.22, -H, 0, -H + 0.12, () => f.sign({ t: '数学\n38点', at: [0, 0, 0], w: 0.27, h: 0.19, bg: '#ffffff', fg: '#e0443a', dim: true, dots: 340 }))
    k.fine(() => { for (let j = 0; j < 11; j++) b(0.034, 0.02, 0.034, [0xffffff, 0xe8ecf4][j % 2], -1.88 + (j % 3) * 0.045 - 0.05, y + 0.012 + Math.floor(j / 6) * 0.02, -0.92 + (j * 5 % 7) * 0.035, 0, j) }) // how small one can fold it
    k.jar(-2.14, y, -0.7, [0xe8ecf4, 0xffffff], 0.06, 0.17, ORANGE); k.lamp(-2.16, y, -1.78, ORANGE, 0.09); f.lathe([[0.03, 0], [0.042, 0.1]], TEAL, -2.12, y, -1.52); for (const [j, c] of [0xe8503a, 0xffd04a, 0x3a8ad8].entries()) f.rod(0.007, 0.007, 0.17, c, -2.13 + j * 0.014, y + 0.1, -1.52 + (j - 1) * 0.02, 0.12 * (j - 1), 0, 0.1)
    b(0.2, 0.03, 0.9, PALE, -2.18, 1.32, -1.35); f.at(-2.19, 1.335, -1.5, H, () => k.books(9, 0, 0, 0, [0x3a7ad8, 0xf0f0f0, 0xe8503a, 0x4aa86a, 0xffc83a], { h: 0.21, d: 0.14 }))
    row(5, 0.09, (a, i) => { const c = [ORANGE, TEAL, RED, GOLD, [0x7a5ab8, 0xb89ae8]][i]; f.ball(0.034, c, -2.18, 1.37, -1.12 + a * 0.8 + 0.06) }) // capsules, all opened, none thrown away
    k.left(-1.25, () => f.sign({ kind: 'list', t: '時間割', rows: ['月 体育 数学', '火 国語 体育', '水 数学…'], at: [-0.32, 1.12, 0.012], w: 0.34, h: 0.26, bg: '#fffdf2', fg: '#3a5a8a', dim: true, dots: 300 }))
    k.chair(-1.4, -1.2, -H, ORANGE, STEEL) // the bag hangs on it
    f.at(-1.16, 0.62, -1.2, -H, () => { s(0.3, 0.32, 0.1, 0.04, NAVY, 0, 0, 0); s(0.24, 0.15, 0.03, 0.012, NAVY, 0, -0.05, -0.055); b(0.06, 0.05, 0.01, 0xffffff, 0.07, 0.17, 0.01, 0, 0, 0.5); f.ball(0.025, ORANGE, -0.1, -0.12, -0.08) })
  })

  parts.push((f, k) => { // what she has won, and the hook that is still empty
    k.left(0.68, () => {
      const b = f.box.bind(f); b(1.18, 0.1, 0.03, PINE, 0, 1.98, 0.015)
      for (let j = 0; j < 8; j++) { const x = -0.51 + j * 0.146; f.rod(0.008, 0.008, 0.05, STEEL, x, 1.97, 0.045, H); if (j === 7) continue; const c = [GOLD, SILVER, SILVER, BRONZE, SILVER, GOLD, [0xe8d8b8, 0xfff8e4]][j]; const t = [0x3a6ad8, 0xe8503a, 0x3aa06a, 0x7a5ac8, 0x3a6ad8, 0xe8503a, 0xffa0b8][j]; const long = 0.3 + (j % 3) * 0.045; for (const q of pm) b(0.022, long, 0.006, t, x + q * 0.013, 1.95 - long / 2, 0.05, 0, 0, q * 0.05); f.rod(0.048, 0.048, 0.014, c, x, 1.92 - long, 0.055, H); f.rod(0.03, 0.03, 0.017, c, x, 1.92 - long, 0.056, H) }
      f.sign({ t: '次。', at: [0.51, 1.8, 0.012], w: 0.11, h: 0.12, bg: '#ffe98a', fg: '#e0443a', dim: true, dots: 340 })
      k.frame(-0.3, 1.24, 0.5, 0.36, GOLD); f.sign({ t: '賞 状\n百メートル走 第二位\n校内記録会', at: [-0.3, 1.24, 0.03], w: 0.43, h: 0.29, bg: '#fffbe8', fg: '#4a3a2a', dim: true, dots: 320 })
      b(0.34, 0.26, 0.008, 0xffffff, 0.24, 1.25, 0.008, 0, 0, -0.05); f.sign({ t: '1024', at: [0.24, 1.25, 0.015], w: 0.31, h: 0.17, rz: -0.05, bg: '#ffffff', fg: '#e06422', dim: true, dots: 260 })
    })
  })

  parts.push((f, k) => { // the games: under the window
    const b = f.box.bind(f); const s = f.soft.bind(f); s(1.36, 0.36, 0.34, 0.02, PINE, -1.34, FL + 0.18, 1.9); for (const q of pm) b(0.6, 0.24, 0.02, WHITE, -1.34 + q * 0.32, FL + 0.18, 1.725)
    f.at(-1.34, FL + 0.36, 1.9, PI, () => {
      b(0.24, 0.02, 0.14, DARK, 0, 0.01, 0); b(0.05, 0.08, 0.04, DARK, 0, 0.05, 0); s(0.86, 0.52, 0.05, 0.02, DARK, 0, 0.34, 0)
      k.glow(() => { b(0.8, 0.46, 0.01, [0xff9a4a, 0x5a4ab8], 0, 0.34, 0.026); b(0.8, 0.07, 0.006, 0x3a2a5a, 0, 0.145, 0.033); for (const q of pm) { b(0.3, 0.03, 0.005, 0x3a2030, q * 0.2, 0.52, 0.034); b(q < 0 ? 0.24 : 0.1, 0.024, 0.005, q < 0 ? 0x6af08a : 0xff5a4a, q * (q < 0 ? 0.17 : 0.1), 0.52, 0.038) }
        for (const [x, c, q] of [[-0.14, 0xffe04a, 1], [0.15, 0x4ae0ff, -1]]) { b(0.055, 0.09, 0.005, c, x, 0.26, 0.036); b(0.045, 0.045, 0.005, 0xffe0c8, x, 0.335, 0.036); b(0.08, 0.022, 0.005, c, x + q * 0.05, 0.28, 0.037); for (const w of pm) b(0.02, 0.08, 0.005, c, x + w * 0.02, 0.2, 0.036, 0, 0, w * 0.25) } b(0.04, 0.04, 0.005, 0xffffff, -0.01, 0.285, 0.039, 0, 0, 0.78) })
      s(0.2, 0.05, 0.17, 0.015, DARK, -0.54, 0.025, 0); k.glow(() => b(0.02, 0.008, 0.004, 0x5affa0, -0.48, 0.03, 0.087))
      for (let j = 0; j < 3; j++) { f.rod(0.032, 0.032, 0.032, [ORANGE, TEAL, GOLD][j], 0.52 + (j % 2) * 0.07, 0.03 + (j === 2 ? 0.05 : 0), 0.02); f.dome(0.032, 0xf4faff, 0.52 + (j % 2) * 0.07, 0.046 + (j === 2 ? 0.05 : 0), 0.02) }
    })
    for (const [x, c] of [[-1.7, ORANGE], [-1.0, TEAL]]) { k.cushion(x, FL, 0.5, c); f.at(x, FL, 1.16, 0, () => { s(0.34, 0.07, 0.22, 0.02, DARK, 0, 0.035, 0); f.rod(0.008, 0.008, 0.07, STEEL, 0.1, 0.1, 0); f.ball(0.024, RED, 0.1, 0.14, 0); for (let j = 0; j < 6; j++) f.rod(0.017, 0.017, 0.012, [GOLD, TEAL, RED][j % 3], -0.12 + (j % 3) * 0.05, 0.076, -0.03 + Math.floor(j / 3) * 0.05) }) } // sticks as in the arcade
    k.front(0.83, () => { b(0.42, 0.56, 0.01, 0x2a2a4a, 0.62, 1.5, 0.006); f.sign({ t: 'ハイスコア\n1 1P 98200\n2 PAPA 12400', at: [0.62, 1.5, 0.013], w: 0.4, h: 0.54, bg: '#221f46', fg: '#7af0ff', dim: true, dots: 260 }) })
  })

  parts.push((f, k) => f.at(1.85, 0, 0, () => { // the low table: two bowls, the kettle, his newspaper
    const b = f.box.bind(f); f.soft(1.5, 0.018, 1.36, 0.008, [0xb8c8a4, 0xdce6c4], 0.62, FL + 0.008, 0.02); for (const q of pm) b(1.5, 0.006, 0.05, 0x4a7a5a, 0.62, FL + 0.018, 0.02 + q * 0.64)
    f.at(0.45, FL, -0.1, 0, () => { f.rod(0.38, 0.38, 0.045, PINE, 0, 0.33, 0); for (const u of pm) for (const v of pm) f.rod(0.022, 0.028, 0.31, PINE, u * 0.24, 0.155, v * 0.24); k.solid(0.6, 0.12, 0.6, 0, 0.56, 0)
      const y = 0.353; f.lathe([[0.05, 0], [0.09, 0.03], [0.095, 0.09], [0.05, 0.15], [0.02, 0.17]], [0x4a5a4a, 0x8aa08a], -0.04, y, -0.1); f.tube([[-0.11, y + 0.11, -0.1], [-0.04, y + 0.24, -0.1], [0.03, y + 0.11, -0.1]], 0.009, DARK); f.tube([[0.04, y + 0.07, -0.1], [0.1, y + 0.13, -0.1]], 0.012, [0x4a5a4a, 0x8aa08a], 0.008)
      k.cup(0.02, y, 0.24, TEAL, 0.034); k.cup(0.27, y, -0.12, NAVY, 0.042); k.plate(0.15, y, 0.1, WHITE, 0.1); for (let j = 0; j < 4; j++) f.soft(0.055, 0.04, 0.075, 0.012, [0xf0b83a, 0xffe07a], 0.09 + j * 0.04, y + 0.038, 0.1, 0, 0.1) // sweet, four layers
      b(0.24, 0.012, 0.3, 0xe8e6de, -0.25, y + 0.006, 0.05, 0, 0.3); f.turn(-0.25, y + 0.015, 0.05, -H, 0, 0.3, () => f.sign({ t: '朝刊\n初雪', at: [0, 0, 0], w: 0.22, h: 0.27, bg: '#efede4', fg: '#3a3a44', dim: true, dots: 260 })) })
    k.cushion(0.45, FL, 0.68, TEAL, 0.46, 0.08); k.cushion(1.25, FL, -0.1, NAVY)
  }))

  parts.push((f, k) => f.at(0.5, 0, 0, () => { // the kitchen
    const b = f.box.bind(f); const s = f.soft.bind(f); const z = -1.92; const y = 1.02
    s(0.5, 1.4, 0.52, 0.04, [0xd4dcd8, 0xf6faf6], 0.42, FL + 0.7, z); b(0.46, 0.012, 0.01, 0x8a9a98, 0.42, FL + 0.94, z + 0.262); for (const u of [0.78, 1.12]) b(0.025, 0.18, 0.03, STEEL, 0.23, FL + u, z + 0.275)
    f.sign({ t: '日曜\n篠に電話！', at: [0.47, 1.28, z + 0.268], w: 0.2, h: 0.18, bg: '#ffe98a', fg: '#4a3a2a', dim: true, dots: 340 }).sign({ t: 'パパは夜勤\nカレー冷凍庫', at: [0.44, 0.84, z + 0.268], w: 0.26, h: 0.18, bg: '#d4ecff', fg: '#26375f', dim: true, dots: 340 }); for (const [x, u, c] of [[0.47, 1.37, 0xe8503a], [0.44, 0.93, 0x3aa06a]]) f.rod(0.014, 0.014, 0.01, c, x, u, z + 0.275, H)
    s(1.6, 0.84, 0.5, 0.015, WHITE, 1.49, FL + 0.42, z); row(4, 0.395, (a) => { b(0.37, 0.68, 0.015, [0xcfe0d4, 0xe8f4ea], 1.49 + a, FL + 0.44, z + 0.255); b(0.12, 0.016, 0.02, STEEL, 1.49 + a, FL + 0.72, z + 0.268) }); s(1.62, 0.04, 0.54, 0.012, STEEL, 1.49, y - 0.02, z + 0.01)
    b(0.56, 0.05, 0.38, DARK, 1.0, y + 0.02, z); for (const q of pm) f.ring(0.075, 0.01, STEEL, 1.0 + q * 0.14, y + 0.052, z, H); for (const q of pm) f.rod(0.016, 0.016, 0.015, STEEL, 1.0 + q * 0.12, y + 0.02, z + 0.196, H)
    f.at(0.86, y + 0.065, z, 0.12, () => { b(0.19, 0.012, 0.15, DARK, 0, 0, 0); for (const q of pm) b(0.19, 0.035, 0.008, DARK, 0, 0.018, q * 0.075).box(0.008, 0.035, 0.15, DARK, q * 0.095, 0.018, 0); s(0.1, 0.04, 0.13, 0.018, [0xf0b83a, 0xffe07a], -0.03, 0.03, 0); b(0.02, 0.018, 0.2, PINE, 0, 0.03, 0.17) }) // the square pan, the roll in it
    f.lathe([[0.09, 0], [0.095, 0.11], [0.1, 0.115]], RED, 1.15, y + 0.06, z); f.rod(0.098, 0.098, 0.015, RED, 1.15, y + 0.182, z); f.ball(0.018, DARK, 1.15, y + 0.2, z)
    b(0.46, 0.02, 0.34, [0x6a7682, 0x98a4b0], 1.72, y + 0.004, z); b(0.4, 0.012, 0.28, [0x4a5662, 0x6a7682], 1.72, y + 0.012, z); f.tube([[1.72, y, z - 0.2], [1.72, y + 0.24, z - 0.2], [1.72, y + 0.25, z - 0.06]], 0.015, STEEL); s(0.07, 0.1, 0.05, 0.02, [0x9ade6a, 0xd4f4a4], 1.98, y + 0.05, z - 0.18)
    s(0.22, 0.17, 0.24, 0.05, WHITE, 2.13, y + 0.09, z + 0.02); k.glow(() => b(0.05, 0.015, 0.006, 0xffa040, 2.13, y + 0.08, z + 0.143)) // the rice cooker keeps warm
    b(0.8, 0.03, 0.2, PINE, 0.95, 1.72, -2.09); k.bowl(0.7, 1.735, -2.08, NAVY, 0.085); k.bowl(0.7, 1.765, -2.08, NAVY, 0.085); k.bowl(0.92, 1.735, -2.08, ORANGE, 0.066); k.bowl(0.92, 1.76, -2.08, ORANGE, 0.066); k.cup(1.08, 1.735, -2.08, WHITE); k.jar(1.22, 1.735, -2.08, [0xc49a5a, 0xe8cc94], 0.045, 0.13); s(0.5, 0.14, 0.32, 0.02, STEEL, 0.95, 2.36, -2.03); b(0.18, 0.3, 0.18, STEEL, 0.95, 2.56, -2.08)
    for (const [j, c] of [STEEL, PINE, DARK].entries()) { f.rod(0.007, 0.007, 0.2, c, 0.62 + j * 0.09, 1.52, -2.17); f.egg(0.028, 0.036, 0.008, c, 0.62 + j * 0.09, 1.41, -2.17) } b(0.4, 0.012, 0.02, STEEL, 0.72, 1.63, -2.17)
  }))

  parts.push((f, k) => { // his shelf: the cameras, the tools, both daughters
    f.at(0.65, 0, 0.95, H, () => {
      const b = f.box.bind(f); const s = f.soft.bind(f); const d = 0.3; const w = 2.06; const DARKWOOD = [0x5a4232, 0x8a6a50]
      for (const x of [-1.01, 0, 1.01]) b(0.04, 1.62, d, DARKWOOD, x, FL + 0.81, d / 2); for (const y of [0.05, 0.52, 0.94, 1.32, 1.62]) b(w, 0.035, d, DARKWOOD, 0, FL + y, d / 2); b(w, 1.6, 0.015, [0x7a5a44, 0xa88468], 0, FL + 0.8, 0.008)
      const at = (y, fn) => f.at(0, FL + y + 0.018, d / 2 + 0.01, fn)
      at(0.05, () => { s(0.44, 0.2, 0.22, 0.02, RED, -0.7, 0.1, 0); b(0.45, 0.012, 0.225, DARK, -0.7, 0.14, 0); f.tube([[-0.82, 0.2, 0], [-0.8, 0.27, 0], [-0.6, 0.27, 0], [-0.58, 0.2, 0]], 0.012, DARK); s(0.3, 0.13, 0.22, 0.02, TEAL, -0.24, 0.065, 0); b(0.22, 0.03, 0.12, STEEL, -0.24, 0.145, 0); for (let j = 0; j < 3; j++) b(0.8, 0.035, 0.05, PINE, 0.5, 0.02 + j * 0.037, 0.02 * (j - 1)); b(0.5, 0.05, 0.028, [0xe0b020, 0xffe05a], 0.5, 0.15, 0); k.glass(() => f.rod(0.014, 0.014, 0.06, 0x9af07a, 0.5, 0.155, 0.012, 0, 0, H)); f.rod(0.045, 0.045, 0.1, [0x3a3a44, 0x6a6a78], 0.86, 0.22, 0, H) })
      at(0.52, () => { f.at(-0.76, 0, 0, 0.2, () => { s(0.17, 0.09, 0.06, 0.02, NAVY, 0, 0.19, 0, 0, 0, 0.05); s(0.055, 0.15, 0.055, 0.015, NAVY, -0.03, 0.09, 0); s(0.09, 0.05, 0.07, 0.012, DARK, -0.03, 0.025, 0); f.rod(0.008, 0.008, 0.09, STEEL, 0.13, 0.195, 0, 0, 0, H) }); f.rod(0.055, 0.055, 0.05, [0xe0a020, 0xffd85a], -0.5, 0.055, 0.04, H); b(0.06, 0.012, 0.004, 0xffffff, -0.42, 0.03, 0.066)
        k.fine(() => row(7, 0.05, (a, i) => { f.rod(0.012, 0.01, 0.1, [RED, GOLD, TEAL][i % 3], -0.22 + a, 0.2, 0); f.rod(0.004, 0.004, 0.09, STEEL, -0.22 + a, 0.11, 0) })); b(0.38, 0.03, 0.08, PINE, -0.22, 0.15, 0); k.books(10, 0.3, 0, 0, [0x3a4a6a, 0x8a3a3a, 0xc8b88a, 0x4a6a4a], { h: 0.24 }); for (let j = 0; j < 3; j++) s(0.24, 0.05, 0.2, 0.01, [0xd8b482, 0x8aa8c8, 0xd8b482][j], 0.75, 0.027 + j * 0.054, 0) })
      const camera = (x, c, r1, turn = 0) => f.at(x, 0, 0.02, turn, () => { s(0.19, 0.1, 0.06, 0.015, c, 0, 0.052, 0); s(0.19, 0.022, 0.058, 0.008, STEEL, 0, 0.108, 0); s(0.075, 0.045, 0.055, 0.012, STEEL, 0, 0.128, 0); f.rod(r1, r1 * 0.94, 0.09, DARK, 0, 0.05, 0.07, H); f.rod(r1 * 0.82, r1 * 0.82, 0.008, [0x4a6a9a, 0x9ac4f0], 0, 0.05, 0.117, H); f.ring(r1 * 0.9, 0.006, STEEL, 0, 0.05, 0.115); f.rod(0.014, 0.014, 0.014, STEEL, -0.07, 0.126, 0).rod(0.019, 0.019, 0.016, DARK, 0.07, 0.126, 0); b(0.03, 0.014, 0.005, RED, -0.065, 0.085, 0.031) })
      at(0.94, () => { camera(-0.8, DARK, 0.042, 0.2); camera(-0.48, [0x7a4a30, 0xa87050], 0.036, -0.1); for (const [x, h, r1] of [[-0.25, 0.13, 0.036], [-0.15, 0.09, 0.034], [-0.06, 0.17, 0.038]]) { f.rod(r1, r1, h, DARK, x, h / 2, 0); f.rod(r1 * 1.03, r1 * 1.03, 0.012, STEEL, x, h * 0.6, 0); f.rod(r1 * 0.8, r1 * 0.8, 0.006, [0x4a6a9a, 0x9ac4f0], x, h + 0.002, 0) }
        k.fine(() => { for (let j = 0; j < 6; j++) { f.rod(0.017, 0.017, 0.05, [0xffc83a, 0x3a9a5a][j % 2], 0.12 + (j % 3) * 0.045, 0.026, Math.floor(j / 3) * 0.045 - 0.02); f.rod(0.018, 0.018, 0.008, 0x2a2a34, 0.12 + (j % 3) * 0.045, 0.054, Math.floor(j / 3) * 0.045 - 0.02) } })
        f.turn(0.55, 0.14, 0, -0.12, 0, 0, () => { b(0.42, 0.28, 0.02, PALE, 0, 0, 0); b(0.37, 0.23, 0.008, [0xbfe0c4, 0xd8ecff], 0, 0, 0.012); k.face(-0.075, 0.03, 0.02, 0.038, 0x4a3a44, { long: 1, c: 0x6a7ac8 }); k.face(0.07, 0.005, 0.02, 0.036, 0x8a5a3a, { c: 0xf08a3a }); b(0.03, 0.01, 0.004, 0xffa030, 0.1, 0.035, 0.034) }); f.sign({ t: '京都 夏', at: [0.86, 0.09, 0.02], w: 0.13, h: 0.08, bg: '#fff8e0', fg: '#5a4232', dim: true, dots: 300 }) }) // both of them, before their grandmother's door
      at(1.32, () => { row(6, 0.15, (a, i) => s(0.13, 0.18, 0.17, 0.012, [[0x3a4a6a, 0x5a6a8c], [0x6a4a3a, 0x94705a]][i % 2], -0.5 + a, 0.09, 0)); k.fine(() => row(6, 0.15, (a, i) => f.sign({ t: `${2019 + i}`, at: [-0.5 + a, 0.1, 0.088], w: 0.1, h: 0.055, bg: '#fff8e0', fg: '#3a3a44', dim: true, dots: 300 }))); f.rod(0.07, 0.07, 0.16, [0x2a2a34, 0x4a4a58], 0.3, 0.08, 0); s(0.26, 0.15, 0.17, 0.03, [0x3a3a44, 0x5a5a68], 0.62, 0.075, 0) })
      at(1.62, () => { f.dome(0.13, [0xe0a81c, 0xffe05a], -0.72, 0, 0); f.rod(0.15, 0.15, 0.014, [0xe0a81c, 0xffe05a], -0.72, 0.008, 0.01); b(0.03, 0.13, 0.24, [0xe0a81c, 0xffe05a], -0.72, 0.066, 0); s(0.4, 0.2, 0.22, 0.02, PALE, 0, 0.1, 0); f.sign({ t: 'ひな人形', at: [0, 0.1, 0.112], w: 0.3, h: 0.12, bg: '#fff4dc', fg: '#8a3a3a', dim: true, dots: 260 }); s(0.34, 0.16, 0.22, 0.02, [0xa8b4c4, 0xd4dce8], 0.6, 0.08, 0) })
      b(0.4, 0.05, 0.02, DARKWOOD, -0.74, 2.49, 0.012); f.rod(0.008, 0.008, 0.06, STEEL, -0.74, 2.48, 0.04, H); s(0.36, 0.62, 0.1, 0.04, NAVY, -0.74, 2.12, 0.075); s(0.13, 0.08, 0.11, 0.03, NAVY, -0.74, 2.43, 0.075); b(0.012, 0.56, 0.006, STEEL, -0.74, 2.1, 0.128); for (const q of pm) s(0.1, 0.5, 0.09, 0.035, NAVY, -0.74 + q * 0.2, 2.13, 0.07, 0, 0, q * 0.1); b(0.09, 0.05, 0.006, 0xffffff, -0.83, 2.27, 0.128) // his jacket
    })
  })

  parts.push((f, k) => { // his door; the telephone of the family, and Kyoto beside it
    const b = f.box.bind(f); k.right(-0.55, () => {
      for (const q of pm) b(0.06, 2.02, 0.06, PINE, q * 0.46, FL + 1.01, 0.03); b(0.98, 0.07, 0.07, PINE, 0, FL + 2.05, 0.035); b(0.86, 2.0, 0.025, PALE, 0, FL + 1.0, 0.014); b(0.6, 1.0, 0.012, [0xc8dce0, 0xf0f8f8], 0, FL + 1.32, 0.026); for (const y of [1.0, 1.32, 1.64]) b(0.62, 0.02, 0.02, PALE, 0, FL + y, 0.032); for (const x of [-0.1, 0.1]) b(0.018, 1.0, 0.02, PALE, x, FL + 1.32, 0.032); b(0.03, 0.18, 0.02, DARK, 0.36, FL + 0.98, 0.032)
      f.sign({ t: 'お父さんの部屋', at: [0, FL + 1.5, 0.046], w: 0.24, h: 0.15, bg: '#fff4c8', fg: '#c05a2a', dim: true, dots: 320 })
    })
    k.front(0.21, () => { b(0.35, 0.45, 0.008, WHITE, -0.02, 1.62, 0.005); b(0.35, 0.04, 0.02, RED, -0.02, 1.85, 0.01); f.sign({ kind: 'list', t: '十二月', rows: ['20 記録会', '24 ケーキ！', '28 京都へ'], at: [-0.02, 1.62, 0.014], w: 0.32, h: 0.42, bg: '#ffffff', fg: '#c0392f', dim: true, dots: 300 }) })
    k.round(-0.72, -0.1, PALE, 0.34); k.front(-0.8, () => k.air(0))
  })

  parts.push((f, k) => f.at(2.3, 0, 0, () => { // by the door: two sizes of shoes
    const b = f.box.bind(f); const s = f.soft.bind(f); b(0.07, 0.1, 0.86, PINE, 0.7, 0.09, 1.67); b(1.6, 0.1, 0.07, PINE, 1.5, 0.09, 1.25); const y = 0.055
    s(0.27, 0.82, 0.76, 0.015, PALE, 2.15, y + 0.41, 1.68); for (const q of pm) { b(0.014, 0.72, 0.34, WHITE, 2.01, y + 0.41, 1.68 + q * 0.185); f.ball(0.014, STEEL, 2.0, y + 0.45, 1.68 + q * 0.04) }
    k.shoes(1.72, y, 1.45, 0.12, ORANGE, { sole: 0xffffff, size: 0.94 }); k.shoes(1.42, y, 1.45, -0.06, [0xd83a6a, 0xff8ab0], { sole: 0xf4f4f8, size: 0.94 }); k.shoes(1.12, y, 1.46, 0, [0x3a4a9a, 0x6a8ae0], { size: 0.94, sole: 0x9ade4a }); k.shoes(0.88, y, 1.75, H + 0.05, [0x2a2220, 0x54443c], { sole: 0x1a1614, size: 1.24, lace: 0x3a302c }); k.shoes(0.88, y, 1.98, H - 0.03, [0x7a5a34, 0xb08a5a], { sole: 0x3a2a20, size: 1.24, lace: 0xe8d8b0 })
    f.at(2.15, y + 0.82, 1.5, 0, () => { f.rod(0.045, 0.055, 0.03, DARK, 0, 0.015, 0); f.lathe([[0.012, 0], [0.015, 0.06], [0.06, 0.11], [0.066, 0.19]], GOLD, 0, 0.03, 0); for (const q of pm) f.ring(0.028, 0.007, GOLD, 0, 0.16, q * 0.07, 0, H) }); k.bowl(2.15, y + 0.82, 1.82, TEAL, 0.075); b(0.05, 0.01, 0.02, GOLD, 2.15, y + 0.87, 1.82); f.at(2.15, y + 0.82, 1.68, 0, () => f.ball(0.035, 0xffffff, 0, 0.035, 0))
    f.at(2.3, 0, 1.68, -H, () => { f.sign({ t: 'いってきます\n　は大きな声で', at: [0, 1.5, 0.012], w: 0.5, h: 0.22, bg: '#fff4dc', fg: '#5a4232', dim: true, dots: 260 }) })
    f.at(0.86, y, 1.42, 0, () => { f.rod(0.07, 0.07, 0.34, [0x4a5a6a, 0x7a8c9c], 0, 0.17, 0); for (const [x, c, h] of [[-0.02, ORANGE, 0.62], [0.025, DARK, 0.8]]) { f.rod(0.02, 0.012, h * 0.7, c, x, 0.05 + h * 0.4, 0, 0, 0, -x * 3); f.tube([[x * 2, h * 0.8, 0], [x * 2, h, 0], [x * 2 + 0.05, h + 0.01, 0]], 0.011, PINE) } })
  }))

  parts.push((f, k) => { // camera repair, laid out in order on a white cloth
    const b = f.box.bind(f)
    f.at(3.75, FL, -1.82, () => {
      for (const q of pm) {
        b(0.37, 0.76, 0.65, PINE, q * 0.61, 0.38, 0)
        row(4, 0.18, (a) => { b(0.33, 0.16, 0.03, PALE, q * 0.61, 0.39 + a, 0.33); b(0.1, 0.025, 0.04, STEEL, q * 0.61, 0.4 + a, 0.36) })
      }
      b(1.68, 0.07, 0.72, PINE, 0, 0.78, 0); b(1.06, 0.01, 0.46, WHITE, 0, 0.82, 0.05)
      f.soft(0.26, 0.15, 0.1, 0.02, DARK, -0.22, 0.9, 0.05)
      b(0.27, 0.03, 0.1, STEEL, -0.22, 0.99, 0.05); f.ring(0.056, 0.009, STEEL, -0.22, 0.9, 0.103)
      row(4, 0.12, (a, i) => { f.rod(0.05, 0.05, 0.04, i % 2 ? STEEL : DARK, a + 0.16, 0.85, 0.1); f.ring(0.041, 0.006, DARK, a + 0.16, 0.87, 0.1, H) })
      k.plate(0.43, 0.83, -0.07, STEEL); row(6, 0.022, (a) => f.ball(0.008, DARK, 0.43 + a, 0.855, -0.07))
      k.lamp(-0.66, 0.82, -0.16, TEAL, 0.15)
      b(1.4, 0.78, 0.04, PINE, 0, 1.46, -0.35)
      row(8, 0.086, (a, i) => { f.rod(0.025, 0.02, 0.16, [RED, TEAL, DARK][i % 3], a - 0.26, 1.62, -0.29); f.rod(0.006, 0.007, 0.21, STEEL, a - 0.26, 1.44, -0.29) })
      k.clip(0.39, 1.77, -0.32, 0.38, 0.46, '修理受付\nシャッター交換')
      for (const r of [0.045, 0.075]) f.ring(r, 0.005, DARK, 0.39, 1.42, -0.31)
    })
    k.front(1.97, () => {
      b(1.1, 0.62, 0.35, PINE, 0, FL + 0.31, 0.18)
      for (const q of pm) b(0.49, 0.54, 0.02, PALE, q * 0.26, 0.45, 0.36)
      k.frame(0, 0.92, 0.24, 0.32, DARK, WHITE, 0.13); k.face(0, 0.96, 0.15, 0.056, 0x443135, { long: 1, c: TEAL })
      f.lathe([[0.04, 0], [0.055, 0.07], [0.022, 0.14]], WHITE, 0.22, 0.76, 0.17)
      f.rod(0.005, 0.005, 0.18, TEAL, 0.22, 0.97, 0.17)
      for (let i = 0; i < 6; i++) f.ball(0.022, 0xffbbca, 0.22 + 0.03 * Math.sin(i * 1.047), 1.06 + 0.03 * Math.cos(i * 1.047), 0.17)
      f.ball(0.018, GOLD, 0.22, 1.06, 0.19)
    })
    k.round(2.54, 0, PALE)
  })

  FamilyHomes.rooms.shibu = {
    parts,
    house: {
      walls: [0xe8dcc8, 0xfff8ea], outer: [0xb8aca0, 0xe8dfd0], trim: [0x6a4a34, 0x9a7050], skirt: PINE, floor: [[0xc09058, 0xdcb27a], [0xb8864e, 0xd4a86e], [0xc89a62, 0xe4bc86]], step: [3, 4.6, 1.25], gap: [0x8a9094, 0xaeb4b6],
      l: -2.3, r: 4.6, windows: [[-2.05, -0.3, 0.98, 2], [1.28, 2.65, 1.12, 2.01]], back: [[-2.65, -1.98, 1.24, 1.9]],
      outside (f, k, { b, bay, rail, light }) {
        const slate = [0x303849, 0x596475]
        b(1.56, 2.87, 3.4, this.outer, 5.47, 1.435, 0.5); bay(5.5, 1.5, 2.21, 1, 2, 1)
        b(1.72, 0.16, 3.68, slate, 5.5, 2.93, 0.5, 0.08)
        b(7.1, 0.16, 4.5, PINE, 1.15, 2.94, -0.05)
        b(5.72, 2.25, 4.14, [0xd2c1a6, 0xfff5db], 0.76, 4.1, -0.16)
        for (const x of [-0.98, 1, 2.74]) bay(x, 4.16, 1.93, 1.32, x === 1 ? 0 : 2)
        b(4.09, 0.15, 0.56, slate, 0, 3.08, 2.17); rail(0, 3.13, 2.43, 4.04)
        for (const q of pm) {
          f.at(0.76, 5.18, -0.16 + q * 2.06, q > 0 ? 0 : PI, () => k.flat([[-2.86, 0], [2.86, 0], [0, 1.23]], 0.12, this.outer, 0, 0, 0))
          b(3.42, 0.14, 4.67, slate, 0.76 + q * 1.54, 5.77, -0.16, 0, 0, -q * 0.41)
          row(7, 0.42, (a) => b(0.065, 0.08, 4.69, 0x424c62, 0.76 + q * (1.54 + a), 5.86 - a * 0.435, -0.16))
        }
        b(0.22, 0.16, 4.78, slate, 0.76, 6.48, -0.16)
        b(2, 0.12, 0.96, slate, 3.7, 2.56, 2.58, 0.13); light(3.75, 2.39, 2.34)
        b(5.04, 0.69, 0.16, this.outer, 0.24, 0.34, 3.16); b(5.16, 0.08, 0.23, slate, 0.24, 0.72, 3.16)
        b(0.46, 0.94, 0.29, this.trim, 2.81, 0.47, 3.12); b(0.38, 0.25, 0.16, RED, 2.81, 0.87, 3.25); b(0.29, 0.035, 0.03, DARK, 2.81, 0.91, 3.34)
        row(9, 0.47, (x, i) => f.rock(0.31, 0.25 + i % 3 * 0.11, 0.3, [0x315440, 0x81ab61], x, 0.68, 2.69, { fine: 1, seed: i }))
      }
    },
    leaf (f, k) { // slides: wood with panes of milky glass
      const b = f.box.bind(f); const [x, w] = [-0.56, 1.12]; for (const q of pm) b(0.08, 2.08, 0.04, PINE, x + q * (w / 2 - 0.04), 1.1, 0); for (const y of [0.1, 0.72, 2.1]) b(w, 0.09, 0.04, PINE, x, y, 0); b(w - 0.1, 0.56, 0.02, PALE, x, 0.4, 0); k.fine(() => { for (let j = 1; j < 5; j++) b(0.02, 1.32, 0.03, PINE, x - w / 2 + j * w / 5, 1.41, 0) }); b(w - 0.1, 1.32, 0.012, [0xc4dcdc, 0xf0f8f4], x, 1.41, 0); for (const q of pm) b(0.03, 0.2, 0.012, DARK, x - 0.42, 1.02, q * 0.024)
    }
  }
})()
