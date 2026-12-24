// 薇薇's home in Beika: the first room she has for herself, and a shared kitchen. The recipes hang on a line like washing,
// strawberries ripen at the window, and everything that can have the shape of a cat has it.
/* global FamilyHomes, Shapes */
'use strict'
;(() => {
  const { H, PI, pm, row, FL, STEEL, DARK, WHITE, LAMP } = FamilyHomes
  const PINE = [0xc89a68, 0xf0d0a0]; const CREAM = [0xe8d8bc, 0xfff6e4]; const BERRY = [0xc8364a, 0xff7a86]; const ROSE = [0xe89aa4, 0xffd4d6]; const GREEN = [0x4a8a5a, 0x94cc8c]; const MINT = [0x9accb4, 0xdcf4e4]; const HONEY = [0xc8841c, 0xffd06a]; const COCOA = [0x5a3626, 0x8a5c44]; const CRUST = [0xb8702c, 0xf4bc6c]; const MARBLE = [0xdcdce0, 0xffffff]; const LEAF = [0x2f7d4f, 0x9cc76a]
  const parts = []
  const berry = (f, x, y, z, r = 0.024, c = BERRY) => { f.egg(r, r * 1.25, r, c, x, y, z); f.cone(r * 0.9, r * 0.5, LEAF, x, y + r * 1.15, z) }
  const cat = (f, x, y, z, k, c, ry = 0, { belly = 0xffffff, sleep = false } = {}) => f.at(x, y, z, ry, k, () => { // one that sits, or lies curled up
    if (sleep) { f.egg(0.17, 0.085, 0.13, c, 0, 0.08, 0); f.egg(0.075, 0.06, 0.065, c, 0.13, 0.08, 0.06); for (const q of pm) f.cone(0.022, 0.04, c, 0.13 + q * 0.035, 0.145, 0.055); f.tube([[-0.15, 0.05, 0.04], [-0.06, 0.035, 0.14], [0.06, 0.035, 0.15]], 0.022, c); for (const q of pm) f.box(0.02, 0.005, 0.004, COCOA[0], 0.13 + q * 0.025, 0.085, 0.124); return }
    f.egg(0.075, 0.1, 0.07, c, 0, 0.09, 0); f.egg(0.045, 0.065, 0.03, belly, 0, 0.085, 0.048); f.ball(0.065, c, 0, 0.215, 0.012); for (const q of pm) { f.cone(0.024, 0.045, c, q * 0.038, 0.28, 0.01); f.ball(0.008, 0x2a2024, q * 0.025, 0.222, 0.072); f.egg(0.02, 0.016, 0.03, c, q * 0.035, 0.014, 0.055) } f.ball(0.007, 0xe8808a, 0, 0.205, 0.077); f.tube([[0.03, 0.03, -0.06], [0.11, 0.04, -0.03], [0.12, 0.1, 0]], 0.014, c)
  })

  parts.push((f, k) => { // the bed, the quilt of forty-two pieces, who sleeps on it
    const s = f.soft.bind(f); const [x0, x1, z0, z1] = [-2.26, -1.32, -2.17, -0.24]; k.bed(x0, x1, z0, z1, { high: 0.32, wood: PINE, quilt: CREAM, fold: ROSE, pillow: [0xf0dcdc, 0xffffff], head: 0.86 })
    const cs = [BERRY, CREAM, GREEN, ROSE, HONEY, MINT, [0x6a90c0, 0xa8ccec]]; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) s(0.165, 0.02, 0.155, 0.008, cs[(i * 3 + j * 2) % 7], -1.79 + (i - 2) * 0.172, FL + 0.522, -0.36 - j * 0.162)
    f.at(-1.79, 0, -2.1, 0, () => { f.rod(0.05, 0.05, 0.02, BERRY, 0, FL + 0.7, 0.03, H); berry(f, 0, FL + 0.7, 0.045, 0.03) })
    cat(f, -2.08, FL + 0.55, -1.78, 0.75, [0xe0a060, 0xffd098], 0.8, { belly: 0xfff4e0 }) // a plush one
    s(0.34, 0.42, 0.34, 0.02, PINE, -1.13, FL + 0.21, -2.0); f.ball(0.016, BERRY, -1.13, FL + 0.28, -1.82); k.lamp(-1.18, FL + 0.42, -2.04, ROSE, 0.09); f.rod(0.03, 0.03, 0.05, BERRY, -1.03, FL + 0.46, -1.93, H); f.rod(0.024, 0.024, 0.006, WHITE, -1.03, FL + 0.46, -1.902, H); for (const q of pm) f.ball(0.013, HONEY, -1.03 + q * 0.022, FL + 0.495, -1.93) // four in the morning: a baker's alarm
    k.left(-1.2, () => { // mother, father, and five of them: she is the smallest, with the whisk
      const b = f.box.bind(f); k.frame(0, 1.66, 0.86, 0.56, PINE, [0xbfe0a8, 0xd4ecff]); b(0.8, 0.13, 0.004, [0x8ac07a, 0xa8d894], 0, 1.45, 0.031); b(0.3, 0.18, 0.004, CREAM, -0.2, 1.8, 0.0305); f.sign({ t: 'パン', at: [-0.2, 1.86, 0.034], w: 0.12, h: 0.05, bg: '#d8606a', fg: '#ffffff', dim: true, dots: 340 })
      const hair = 0xb87848; [[-0.34, 1.78, 0x7a4a34, 0, 0x4a6a9a], [-0.225, 1.765, 0xa86a40, 1, 0xf0c8a0], [-0.115, 1.745, hair, 0, 0x5a9a6a], [-0.015, 1.72, hair, 1, 0xe8a04a], [0.085, 1.7, 0x9a6240, 0, 0x6a8ac8], [0.18, 1.665, hair, 0, 0xb890d8]].forEach(([x, y, h, long, c], i) => k.face(x, y, 0.034 + i * 0.0006, 0.04, h, { long, c }))
      k.face(0.285, 1.6, 0.04, 0.036, hair, { long: 1, c: 0x5a9a5a }); b(0.006, 0.07, 0.004, 0xb88858, 0.345, 1.64, 0.05, 0, 0, -0.2); f.egg(0.016, 0.024, 0.004, STEEL, 0.352, 1.69, 0.05)
      f.sign({ t: 'はじめて家を出た日', at: [0, 1.325, 0.012], w: 0.52, h: 0.075, bg: '#fff6e4', fg: '#7a4a3a', dim: true, dots: 300 })
    })
  })

  parts.push((f, k) => f.at(4.8, 0, 0, () => { // the oven: three decks, bought second-hand, came up through the window
    const b = f.box.bind(f); const s = f.soft.bind(f); const [x, z] = [1.78, -1.8]
    f.at(x, FL, z, 0, () => {
      s(1.0, 0.36, 0.76, 0.02, DARK, 0, 0.2, 0); for (let j = 0; j < 3; j++) b(0.86, 0.02, 0.012, STEEL, 0, 0.12 + j * 0.09, 0.385); for (const u of [[0, 0.62], [1, 1.1]]) {
        s(1.02, 0.46, 0.78, 0.025, [0xb4bcc4, 0xf0f4f6], 0, u[1], 0); s(0.72, 0.3, 0.03, 0.02, [0x8a949e, 0xccd4da], -0.1, u[1] - 0.02, 0.395); f.tube([[-0.42, u[1] + 0.15, 0.41], [-0.42, u[1] + 0.15, 0.46], [0.22, u[1] + 0.15, 0.46], [0.22, u[1] + 0.15, 0.41]], 0.013, STEEL)
        k.glow(() => { b(0.56, 0.17, 0.008, [0xff8a34, 0xffc468], -0.1, u[1] - 0.05, 0.412) }); if (u[0]) for (let j = 0; j < 4; j++) f.egg(0.055, 0.042, 0.004, CRUST, -0.31 + j * 0.14, u[1] - 0.09, 0.418); else for (let j = 0; j < 2; j++) { f.egg(0.12, 0.07, 0.004, CRUST, -0.24 + j * 0.28, u[1] - 0.09, 0.418); for (const q of [-1, 0, 1]) b(0.012, 0.045, 0.003, CREAM, -0.24 + j * 0.28 + q * 0.045, u[1] - 0.06, 0.423, 0, 0, -0.4) }
        for (const [j, c] of [BERRY, DARK].entries()) { f.rod(0.028, 0.028, 0.025, c, 0.39, u[1] + 0.09 - j * 0.1, 0.4, H); b(0.006, 0.03, 0.004, 0xffffff, 0.39, u[1] + 0.1 - j * 0.1, 0.415) } k.glow(() => b(0.09, 0.035, 0.006, 0xff6a4a, 0.39, u[1] - 0.13, 0.393))
      }
      s(1.06, 0.05, 0.82, 0.02, STEEL, 0, 1.36, 0); f.rod(0.1, 0.1, 1.2, STEEL, 0.28, 1.98, -0.18); s(0.34, 0.09, 0.24, 0.02, HONEY, -0.3, 1.43, 0.05); k.fine(() => row(5, 0.05, (a) => b(0.007, 0.09, 0.245, COCOA, -0.3 + a, 1.432, 0.05))); cat(f, 0.02, 1.385, 0.16, 0.9, [0xe8e0d4, 0xffffff], -0.35, { belly: 0xffeef0 })
      f.sign({ t: 'あつい！', at: [-0.1, 1.27, 0.394], w: 0.2, h: 0.07, bg: '#d8404e', fg: '#ffffff', dim: true, dots: 320 })
    })
    for (const [j, c] of [BERRY, MINT].entries()) f.at(1.2, 1.02, -1.5 + j * 0.13, -H, () => { s(0.1, 0.16, 0.03, 0.014, c, 0, 0.2, 0.0); s(0.035, 0.07, 0.03, 0.012, c, 0.06, 0.2, 0, 0, 0, -0.4) })
  }))

  parts.push((f, k) => f.at(4.8, 0, 0, () => { // sink and fridge; over them the shelf where the cats meet
    const b = f.box.bind(f); const s = f.soft.bind(f); const z = -1.94; const y = 1.0
    s(0.96, 0.82, 0.48, 0.015, MINT, 0.72, FL + 0.41, z); for (const q of pm) { b(0.44, 0.66, 0.014, CREAM, 0.72 + q * 0.235, FL + 0.42, z + 0.245); f.ball(0.016, BERRY, 0.72 + q * 0.05, FL + 0.6, z + 0.262) } s(1.0, 0.04, 0.52, 0.012, PINE, 0.72, y - 0.02, z + 0.01); b(0.4, 0.014, 0.3, [0x8a98a4, 0xb8c4cc], 0.9, y + 0.004, z); b(0.35, 0.01, 0.25, [0x5a6872, 0x7a8892], 0.9, y + 0.01, z); f.tube([[0.9, y, z - 0.18], [0.9, y + 0.25, z - 0.18], [0.9, y + 0.26, z - 0.04]], 0.014, HONEY); k.jar(1.14, y, z - 0.1, ROSE, 0.035, 0.12)
    f.at(0.45, y, z, 0, () => { b(0.28, 0.02, 0.2, PINE, 0, 0.012, 0); for (let j = 0; j < 4; j++) f.rod(0.07, 0.07, 0.008, [WHITE, MINT, ROSE, WHITE][j], -0.09 + j * 0.055, 0.09, 0, 0, 0, H - 0.14) })
    b(1.02, 0.03, 0.2, PINE, -0.1, 1.36, -2.09); for (const x of [-0.54, 0.3]) b(0.02, 0.12, 0.16, PINE, x, 1.29, -2.11); const c = [[[0x3a3440, 0x5a5464], 0], [[0xd8d0c4, 0xffffff], 0.2], [[0xb8743a, 0xf0b070], -0.25], [[0x8a92a0, 0xc4ccd8], 0.1]]
    c.forEach(([q, ry], i) => cat(f, -0.51 + i * 0.21, 1.375, -2.07, [0.62, 0.74, 0.55, 0.66][i], q, ry)); f.at(0.28, 1.375, -2.06, -0.2, 0.8, () => { cat(f, 0, 0, 0, 1, [0xe8e0d4, 0xffffff]); f.egg(0.018, 0.06, 0.018, WHITE, -0.085, 0.24, 0.02); f.rod(0.005, 0.005, 0.09, STEEL, -0.085, 0.33, 0.03); f.egg(0.022, 0.035, 0.022, STEEL, -0.085, 0.4, 0.03); f.rod(0.035, 0.035, 0.01, HONEY, 0.02, 0.1, 0.085, H); f.ring(0.055, 0.009, BERRY, 0, 0.165, 0.012, H) }) // it beckons with a whisk
    b(1.0, 0.03, 0.18, PINE, 0.78, 1.72, -2.1); k.jar(0.42, 1.735, -2.09, [0xd8a860, 0xf4d49a], 0.055, 0.17, PINE); k.jar(0.57, 1.735, -2.09, WHITE, 0.055, 0.2, PINE); k.jar(0.72, 1.735, -2.09, COCOA, 0.055, 0.15, PINE); k.jar(0.86, 1.735, -2.09, BERRY, 0.045, 0.12, ROSE); k.jar(0.98, 1.735, -2.09, BERRY, 0.045, 0.12, ROSE); k.bowl(1.14, 1.735, -2.09, ROSE, 0.085); k.bowl(1.14, 1.765, -2.09, MINT, 0.078)
    s(0.5, 0.78, 0.5, 0.04, ROSE, -0.32, FL + 0.39, -1.92); b(0.47, 0.012, 0.01, [0xc87a86, 0xe8a4ac], -0.32, FL + 0.54, -1.668); for (const u of [0.42, 0.64]) b(0.025, 0.12, 0.03, STEEL, -0.52, FL + u, -1.655); f.sign({ t: 'ひとりでも\nちゃんと食べる', at: [-0.26, FL + 0.36, -1.664], w: 0.28, h: 0.15, bg: '#fff6c8', fg: '#a84a5a', dim: true, dots: 320 }); f.at(-0.32, FL + 0.78, -1.92, 0.15, () => { s(0.32, 0.18, 0.24, 0.04, WHITE, 0, 0.09, 0); for (const q of pm) b(0.09, 0.012, 0.05, DARK, q * 0.07, 0.182, 0); f.rod(0.016, 0.016, 0.02, BERRY, 0.13, 0.06, 0.12, H) }) // two slices, for in between
  }))

  parts.push((f, k) => f.at(4.8, 0, 0, () => { // the table where the work is done, under the line of recipes
    const b = f.box.bind(f); const s = f.soft.bind(f); const y = 1.0; const x = 2.02; const z = -0.42
    s(0.5, 0.05, 1.86, 0.015, MARBLE, x, y - 0.025, z); s(0.46, 0.05, 1.8, 0.01, PINE, x, y - 0.08, z); for (const q of pm) for (const v of [-0.2, 0.2]) s(0.06, 0.8, 0.06, 0.015, PINE, x + v, FL + 0.4, z + q * 0.84); s(0.42, 0.03, 1.7, 0.01, PINE, x, FL + 0.24, z); k.solid(0.4, 0.5, 1.7, x, 0.55, z)
    for (const [j, c] of [[0, 0xf4e4c0], [1, 0xe8d0a0]]) f.at(x, FL + 0.255, -1.0 + j * 0.36, 0.2 * j, () => { f.soft(0.26, 0.36, 0.26, 0.07, c, 0, 0.18, 0); f.soft(0.16, 0.07, 0.16, 0.03, c, 0, 0.38, 0) }); f.at(x - 0.135, FL + 0.44, -1.0, -H, () => f.sign({ t: '薄力粉', at: [0, 0, 0], w: 0.16, h: 0.09, bg: '#fff6e0', fg: '#a86a3a', dim: true, dots: 300 })); for (let j = 0; j < 3; j++) f.lathe([[0.1, 0], [0.13, 0.07], [0.135, 0.075]], STEEL, x, FL + 0.255 + j * 0.022, -0.2); s(0.3, 0.13, 0.26, 0.02, MINT, x, FL + 0.32, 0.2)
    f.at(x + 0.04, y, -1.08, -H, () => { s(0.17, 0.05, 0.32, 0.02, BERRY, 0, 0.025, 0.02); s(0.1, 0.26, 0.09, 0.03, BERRY, 0, 0.16, -0.08); s(0.12, 0.12, 0.33, 0.05, BERRY, 0, 0.32, 0.02); f.lathe([[0.05, 0], [0.095, 0.05], [0.11, 0.14], [0.115, 0.145]], STEEL, 0, 0.055, 0.08); f.rod(0.01, 0.01, 0.1, STEEL, 0, 0.23, 0.08); f.rod(0.02, 0.02, 0.012, HONEY, 0.062, 0.33, 0.05, 0, 0, H) }) // the mixer
    f.turn(x - 0.04, y + 0.035, -0.62, 0, 0.5, 0, () => { f.rod(0.032, 0.032, 0.28, PINE, 0, 0, 0, 0, 0, H); for (const q of pm) f.rod(0.013, 0.018, 0.07, PINE, q * 0.175, 0, 0, 0, 0, H) }); f.egg(0.13, 0.055, 0.12, [0xead8b0, 0xfff4d8], x - 0.03, y + 0.045, -0.35); k.fine(() => { for (let j = 0; j < 14; j++) f.rod(0.012 + (j % 3) * 0.006, 0.012, 0.003, 0xffffff, x - 0.18 + (j * 7 % 10) * 0.035, y + 0.002, -0.64 + (j * 3 % 11) * 0.04) })
    f.at(x, y, 0.02, 0, () => { f.rod(0.11, 0.07, 0.012, ROSE, 0, 0.09, 0); f.rod(0.02, 0.045, 0.09, ROSE, 0, 0.045, 0); f.rod(0.09, 0.09, 0.05, [0xf4dca4, 0xffeec4], 0, 0.12, 0); f.rod(0.092, 0.092, 0.02, 0xffffff, 0, 0.152, 0); for (let j = 0; j < 6; j++) { const a = j * PI / 3; berry(f, Math.cos(a) * 0.062, 0.18, Math.sin(a) * 0.062, 0.017) } berry(f, 0, 0.185, 0, 0.022) }); k.glass(() => f.dome(0.13, 0xe8f8ff, x, y + 0.1, 0.02))
    f.at(x - 0.02, y, 0.32, 0, () => { b(0.28, 0.012, 0.2, STEEL, 0, 0.008, 0); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const u = (i - 1) * 0.085; const v = (j - 0.5) * 0.09; f.ball(0.028, CRUST, u, 0.035, v); for (const q of pm) f.cone(0.01, 0.018, CRUST, u + q * 0.016, 0.062, v) } }) // biscuits: cats
    f.at(2.3, 0, -0.35, -H, () => { // washing line: version one to seven
      const line = (x) => 1.86 - 0.07 * (1 - (x / 0.95) ** 2); f.tube([-0.95, -0.5, 0, 0.5, 0.95].map((x) => [x, line(x), 0.05]), 0.006, COCOA); for (const q of pm) f.ball(0.018, HONEY, q * 0.95, 1.86, 0.04)
      const T = [['ショートケーキ\n①', 0], ['砂糖 90g→80g\n→85g！！', 0], ['いちごジャム\n弱火で25分', 1], ['⑤ ふわっと\nしない…', 0], ['⑦ これだ！', 1], ['食べ終わって\nも笑える味に', 0]]
      T.forEach(([t, pink], i) => { const x = -0.79 + i * 0.315; k.clip(x, line(x), 0.05 + (i % 2) * 0.004, 0.27, [0.34, 0.28, 0.3][i % 3], t, { bg: pink ? '#ffe4e6' : '#fffaf0', fg: i === 3 ? '#6a7a9a' : '#6a4234', c: [BERRY, GREEN, HONEY][i % 3], lean: (i % 3 - 1) * 0.04 }) })
      f.at(0.46, line(0.46) - 0.27, 0.062, 0, () => k.fine(() => { f.ring(0.024, 0.003, 0x6a7a9a, 0, 0, 0); for (const q of pm) { f.box(0.008, 0.02, 0.002, 0x6a7a9a, q * 0.013, 0.028, 0, 0, 0, q * -0.4); f.box(0.003, 0.014, 0.002, 0x4a8ad8, q * 0.009, -0.008, 0.002) } })) // the cat that cries
    })
  }))

  parts.push((f, k) => f.at(-2.39, 0, 0.03, () => { // the round table for two, though mostly one
    const b = f.box.bind(f); const [x, z] = [0.75, 0.95]; f.rod(0.88, 0.88, 0.016, ROSE, x + 0.15, FL + 0.008, z - 0.12); f.rod(0.78, 0.78, 0.018, 0xe8d4b0, x + 0.15, FL + 0.01, z - 0.12); f.at(x + 0.9, FL + 0.019, z - 0.75, 0.6, () => { f.rod(0.3, 0.3, 0.014, [0x8a8088, 0xb0a8b0], 0, 0, 0); for (const q of pm) f.cone(0.1, 0.012, 0xb0a8b0, q * 0.2, 0.0, -0.2) })
    f.rod(0.4, 0.4, 0.035, PINE, x, FL + 0.7, z); f.rod(0.035, 0.035, 0.68, PINE, x, FL + 0.35, z); f.rod(0.1, 0.22, 0.03, PINE, x, FL + 0.03, z); k.chair(1.48, z, -H, GREEN, PINE); k.chair(x, 0.22, 0, ROSE, PINE); const y = FL + 0.718
    f.rod(0.17, 0.17, 0.006, 0xffffff, x, y + 0.003, z); f.at(x + 0.05, y, z + 0.13, 0, () => { f.lathe([[0.05, 0], [0.075, 0.03], [0.07, 0.09], [0.03, 0.12]], MINT, 0, 0, 0); f.ball(0.014, MINT, 0, 0.13, 0); f.tube([[0.07, 0.05, 0], [0.12, 0.09, 0]], 0.01, MINT, 0.007); f.ring(0.03, 0.008, MINT, -0.085, 0.06, 0) }); k.cup(x - 0.2, y, z + 0.12, ROSE, 0.034); k.cup(x + 0.14, y, z - 0.18, MINT, 0.034)
    k.plate(x - 0.02, y, z - 0.24, WHITE, 0.09); f.at(x - 0.02, y + 0.02, z - 0.24, 0.4, () => { b(0.055, 0.05, 0.1, [0xf4dca4, 0xffeec4], 0, 0.025, 0); b(0.057, 0.01, 0.102, BERRY, 0, 0.026, 0); b(0.058, 0.012, 0.103, 0xffffff, 0, 0.056, 0); berry(f, 0, 0.08, -0.02, 0.018) })
    b(0.15, 0.012, 0.2, BERRY, x - 0.25, y + 0.006, z - 0.03, 0, 0.1); b(0.14, 0.014, 0.19, 0xfffaf0, x - 0.248, y + 0.008, z - 0.03, 0, 0.1); f.rod(0.005, 0.005, 0.14, HONEY, x - 0.13, y + 0.012, z + 0.02, H, 0.3); k.pendant(x, z, BERRY, 0.42, 0.2)
  }))

  parts.push((f, k) => f.at(-1.55, 0, 0, () => { // the window: strawberries, five pots; two hang
    const b = f.box.bind(f); const s = f.soft.bind(f); s(2.2, 0.035, 0.24, 0.012, PINE, 0.82, 0.98, 1.97); for (const x of [-0.15, 1.8]) b(0.03, 0.2, 0.18, PINE, x, 0.87, 1.99)
    const plant = (x, y, z, i) => { k.leaves(x, y, z, 9, 0.17, LEAF, i); for (let j = 0; j < 4; j++) { const a = i * 1.7 + j * 1.6; const u = x + Math.cos(a) * 0.115; const v = z + Math.sin(a) * 0.1; f.tube([[x, y, z], [(x + u) / 2, y + 0.07, (z + v) / 2], [u, y - 0.01, v]], 0.004, GREEN); if ((i + j) % 4) berry(f, u, y - 0.035, v, 0.021, (i + j) % 3 ? BERRY : [0xc8d08a, 0xf4f0c0]); else { for (let n = 0; n < 5; n++) f.ball(0.009, 0xffffff, u + Math.cos(n * 1.26) * 0.013, y, v + Math.sin(n * 1.26) * 0.013); f.ball(0.007, HONEY, u, y + 0.004, v) } } }
    for (let i = 0; i < 5; i++) { const x = 0.02 + i * 0.36; k.pot(x, 0.998, 1.96, [[0xa8482c, 0xe88a5c], MINT, ROSE][i % 3], 0.085, 0.13); plant(x, 1.13, 1.96, i) } row(5, 0.36, (a, i) => { if (i % 2 === 0) f.at(0.74 + a, 1.05, 1.872, PI, () => f.sign({ t: ['いちろう', '', 'さんた', '', 'ごろう'][i], at: [0, 0, 0], w: 0.12, h: 0.05, bg: '#fff6e0', fg: '#4a7a4a', dim: true, dots: 340 })) })
    f.at(-0.38, 0, 1.92, 0, () => { f.rod(0.07, 0.08, 0.14, GREEN, 0, 1.07, 0); f.tube([[0.06, 1.04, 0], [0.17, 1.14, 0]], 0.012, GREEN); f.ring(0.045, 0.008, GREEN, -0.09, 1.08, 0) }); b(0.24, 0.03, 0.2, PINE, -0.38, 0.985, 1.98)
    s(0.6, 0.12, 0.34, 0.05, GREEN, 0.97, FL + 0.06, 1.86); cat(f, 0.97, FL + 0.11, 1.86, 1.1, [0x8a7e78, 0xc4b8b0], 2.8, { sleep: true }) // the ninth cat; nobody knows how it comes in
    k.bowl(1.46, FL, 1.86, BERRY, 0.075)
    k.front(-0.15, () => { f.tube([[-1.9, 2.42, 0.04], [-0.95, 2.3, 0.05], [0, 2.42, 0.04]], 0.005, COCOA); for (let i = 0; i < 9; i++) { const x = -1.8 + i * 0.21; const y = 2.42 - 0.12 * (1 - ((x + 0.95) / 0.95) ** 2); f.turn(x, y - 0.05, 0.05, 0, 0, PI, () => f.cone(0.06, 0.1, [BERRY, CREAM, GREEN][i % 3], 0, 0, 0)) } })
  }))

  parts.push((f, k) => { // by the door: aprons, July the seventh
    const b = f.box.bind(f); const s = f.soft.bind(f)
    k.left(0.55, () => {
      b(1.3, 0.08, 0.025, PINE, 0, 1.78, 0.013); const apron = (x, c, pocket) => { f.rod(0.01, 0.01, 0.06, HONEY, x, 1.77, 0.045, H); f.tube([[x - 0.07, 1.62, 0.05], [x, 1.76, 0.055], [x + 0.07, 1.62, 0.05]], 0.008, c); s(0.19, 0.22, 0.03, 0.012, c, x, 1.53, 0.045); s(0.34, 0.48, 0.045, 0.02, c, x, 1.2, 0.045); s(0.18, 0.13, 0.014, 0.006, pocket, x, 1.24, 0.072) }
      apron(-0.42, GREEN, CREAM); apron(0.0, CREAM, BERRY); f.rod(0.01, 0.01, 0.06, HONEY, 0.4, 1.77, 0.045, H); f.dome(0.1, WHITE, 0.4, 1.64, 0.08); f.rod(0.085, 0.085, 0.07, WHITE, 0.4, 1.62, 0.08); s(0.3, 0.3, 0.08, 0.03, [0xd8b482, 0xf4dcb0], 0.4, 1.12, 0.05); for (const q of pm) f.tube([[0.4 + q * 0.08, 1.26, 0.05], [0.4 + q * 0.07, 1.52, 0.05], [0.4, 1.56, 0.05]], 0.008, PINE); f.sign({ t: 'ねこ', at: [0.4, 1.12, 0.092], w: 0.14, h: 0.08, bg: '#e8c898', fg: '#6a4234', dim: true, dots: 280 })
    })
    k.shoes(-2.11, FL, 1.54, H, COCOA)
    k.right(1.2, () => {
      b(0.43, 0.47, 0.008, WHITE, -0.15, 1.6, 0.005); b(0.43, 0.04, 0.02, BERRY, -0.15, 1.84, 0.01)
      f.sign({ kind: 'list', t: '七月', rows: ['5 いちご追肥', '7 わたしの日', '8 試作⑧'], at: [-0.15, 1.6, 0.012], w: 0.4, h: 0.44, bg: '#fffaf0', fg: '#c8364a', dim: true, dots: 300 })
      f.tube([[0.34, 0.2, 0.12], [0.36, 1.2, 0.1], [0.44, 1.9, 0.16]], 0.013, GREEN, 0.006); k.fine(() => { for (let j = 0; j < 14; j++) f.turn(0.35 + j * 0.006, 1.0 + j * 0.065, 0.11 + j * 0.003, 0, 0, (j % 2 ? 1 : -1) * 1.1, () => f.egg(0.018, 0.09, 0.005, LEAF, 0, 0.08, 0)) }); k.pot(0.34, FL, 0.13, MINT, 0.1, 0.16)
      f.sign({ t: 'い\nち\nご\nが\n甘\nく\nな\nり\nま\nす\nよ\nう\nに', at: [0.47, 1.42, 0.17], w: 0.075, h: 0.42, bg: '#ffd0d4', fg: '#8a3a4a', dim: true, dots: 420 }).sign({ t: 'み\nん\nな\nげ\nん\nき\nで', at: [0.26, 1.52, 0.16], w: 0.075, h: 0.27, bg: '#d4ecc4', fg: '#3a6a4a', dim: true, dots: 420 })
      s(0.5, 0.5, 0.26, 0.02, PINE, -0.15, FL + 0.25, 0.15); for (const u of [0.13, 0.37]) { b(0.46, 0.2, 0.014, CREAM, -0.15, FL + u, 0.285); f.ball(0.014, BERRY, -0.15, FL + u, 0.298) } k.books(8, -0.22, FL + 0.5, 0.13, [BERRY, 0xfff0d0, 0x4a8a5a, 0xe8a04a, 0x8a5a7a], { h: 0.22, d: 0.16 }); f.at(0.02, FL + 0.5, 0.15, 0.1, () => { f.box(0.13, 0.16, 0.012, HONEY, 0, 0.08, 0, -0.1); k.face(0, 0.095, 0.012, 0.028, 0xe8e0e8, { c: 0x8a6a9a }) }) // grandmother
    })
    k.round(-0.5, -0.5, PINE, 0.3)
  })

  parts.push((f, k) => {
    const b = f.box.bind(f)
    k.front(1.16, () => {
      b(1.03, 1.34, 0.32, PINE, 0, 0.82, 0.17)
      row(3, 0.33, (x, i) => row(4, 0.32, (a, j) => {
        b(0.31, 0.3, 0.03, (i + j) % 2 ? CREAM : MINT, x, 0.82 + a, 0.34)
        b(0.1, 0.025, 0.04, COCOA, x, 0.79 + a, 0.36)
        f.sign({ t: String(101 + i + 100 * j), at: [x, 0.9 + a, 0.36], w: 0.16, h: 0.07, bg: '#fff9ea', fg: '#533329', dim: true })
      }))
      k.shoes(0.2, FL, 0.53, PI, GREEN); k.shoes(-0.18, FL, 0.52, PI, ROSE)
    })
    k.front(3.54, () => {
      b(0.97, 0.8, 0.04, PINE, 0, 1.57, 0.03)
      row(3, 0.3, (a, i) => k.clip(a, 1.8, 0.06, 0.26, 0.34, ['１０１\n　', '１０２\n小野', '１０３\n森'][i]))
    })
    k.clip(2.34, 1.93, 0.44, 0.86, 0.72, '今週の当番\n廊下　１０２号室\n浴室　１０３号室\nごみ出し　１０１号室')
    k.clip(6.71, 1.45, -1.385, 0.47, 0.24, '私物・高価につき\n使用前にひと声！', { bg: '#ffeda4', lean: -0.04 })
    b(1.94, 0.08, 0.45, PINE, 5.71, FL + 0.69, 1.82)
    for (const x of [4.84, 6.58]) b(0.09, 0.69, 0.39, PINE, x, FL + 0.34, 1.82)
    for (const x of [5.35, 6.14]) { k.chair(x, 1.16, 0, MINT, PINE); k.cup(x, FL + 0.73, 1.78, x > 6 ? ROSE : GREEN) }
    k.round(5.58, -0.4, GREEN); k.round(2.35, 1.19, PINE, 0.22)
  })

  FamilyHomes.rooms.vivi = {
    parts,
    stir (g) { // the cat on the wall is a clock: its tail goes, its eyes follow
      const c = [[0x2a2630], [0x4a4452]].flat(); const f = new Shapes.Form(); f.at(0, 0, 0, 0, () => { f.egg(0.11, 0.15, 0.03, c, 0, 0, 0.02); f.egg(0.095, 0.08, 0.035, c, 0, 0.19, 0.022); for (const q of pm) { f.cone(0.034, 0.07, c, q * 0.06, 0.275, 0.02); f.egg(0.026, 0.028, 0.008, 0xfff8e0, q * 0.036, 0.2, 0.052) } f.rod(0.085, 0.085, 0.01, 0xfff8e8, 0, 0, 0.05, H); for (let j = 0; j < 12; j++) f.box(0.006, 0.014, 0.003, BERRY[0], Math.sin(j * PI / 6) * 0.07, Math.cos(j * PI / 6) * 0.07, 0.057, 0, 0, -j * PI / 6); f.ball(0.009, 0xe8808a, 0, 0.175, 0.056) }); const body = f.group(); body.position.set(-0.55, 1.98, -2.19)
      const part = (fn, x, y, z) => { const p = new Shapes.Form(); fn(p); const o = p.group(); o.position.set(x, y, z); body.add(o); return o }
      const tail = part((p) => p.tube([[0, 0, 0], [0.01, -0.12, 0], [0.05, -0.2, 0], [0.08, -0.17, 0]], 0.012, c), 0, -0.13, 0.03); const eyes = part((p) => { for (const q of pm) p.egg(0.009, 0.018, 0.004, 0x20202a, q * 0.036, 0, 0) }, 0, 0.2, 0.062)
      const hour = part((p) => p.box(0.01, 0.045, 0.004, 0x3a2a30, 0, 0.02, 0), 0, 0, 0.06); const minute = part((p) => p.box(0.007, 0.065, 0.004, 0x3a2a30, 0, 0.03, 0), 0, 0, 0.064); g.add(body)
      return (t) => { const s = Math.sin(t * PI); tail.rotation.z = s * 0.35; eyes.position.x = s * 0.011; const d = new Date(); const m = d.getMinutes() / 60; minute.rotation.z = -m * 2 * PI; hour.rotation.z = -(d.getHours() % 12 + m) * PI / 6 }
    },
    house: {
      walls: [0xf0dcc4, 0xfffaf0], side: [0xf0d4c8, 0xfff0e8], outer: [0xd8b8a4, 0xfce8d8], trim: [0x4a7a58, 0x7ab088], skirt: PINE, floor: [[0xd0a878, 0xecc89c], [0xc89e6c, 0xe4be90], [0xd8b284, 0xf4d4aa]],
      l: -2.3, r: 7.1, windows: [[-1.98, 0.33, 1.02, 2.1, { bars: 3, cross: 0.72 }], [4.61, 6.79, 1.02, 2.16, { bars: 3 }]],
      outside (f, k, { b, bay, rail, plate, shut, light, panel }) {
        panel(0.6, 4.1, 0.35, null, [], true)
        f.at(4.15, 0, 0, H, () => panel(-2.1, 2.2, 0, [-1.95, -0.71, 0, 2.23], [], true))
        shut(1.28, 0.406, '102　小野'); shut(3.42, 0.406, '103　森')
        f.at(4.09, 0, 1.33, -H, () => plate('共同キッチン', 0, 2.4, 0, 0.89, 0.19))
        b(9.6, 5.4, 4.5, this.outer, 2.4, 5.68, -0.05)
        for (const n of [1, 2]) {
          const y = 3 + (n - 1) * 2.7
          row(5, 1.87, (a, i) => {
            bay(2.4 + a, y + 1.42, 2.22, 1.33, n + i); rail(2.4 + a, y + 0.25, 2.43, 1.51)
            f.at(2.4 + a, y + 1.42, -2.31, PI, () => bay(0, 0, 0, 1.14, n + i + 1))
          })
          b(9.68, 0.14, 4.74, this.trim, 2.4, y, -0.03)
        }
        b(9.8, 0.26, 4.79, GREEN, 2.4, 8.47, -0.05)
        b(2.11, 0.96, 1.56, this.outer, 4.8, 8.98, -0.9); b(2.24, 0.1, 1.68, GREEN, 4.8, 9.5, -0.9)
        for (const x of [0.5, 4.16]) b(0.13, 8.38, 0.17, CREAM, x, 4.19, 2.27)
        b(3.56, 0.15, 0.57, GREEN, 2.35, 2.73, 2.41); light(2.35, 2.59, 2.36)
        plate('製パン研修生寮', 2.35, 2.35, 2.22, 1.61, 0.27)
        b(2.26, 0.18, 0.24, PINE, -0.81, 0.83, 2.34)
        row(8, 0.26, (a, i) => { k.leaves(a - 0.81, 0.9, 2.34, 5, 0.16, LEAF, i); f.ball(0.045, i % 2 ? BERRY : WHITE, a - 0.81, 1.02, 2.38) })
      }
    },
    leaf (f) { // green, with a round window and a cat's flap
      const b = f.box.bind(f); const x = -0.55; f.soft(1.08, 2.06, 0.05, 0.015, GREEN, x, 1.08, 0); for (const q of pm) { for (let j = -2; j < 3; j++) b(0.008, 1.96, 0.004, [0x3a7248, 0x7ab47a], x + j * 0.18, 1.08, q * 0.026); f.rod(0.2, 0.2, 0.012, [0xffe8b8, 0xfff6dc], x, 1.58, q * 0.028, H); f.ring(0.21, 0.025, CREAM, x, 1.58, q * 0.03); b(0.4, 0.018, 0.02, CREAM, x, 1.58, q * 0.036); b(0.018, 0.4, 0.02, CREAM, x, 1.58, q * 0.036); f.ball(0.032, HONEY, x - 0.41, 1.06, q * 0.055); f.soft(0.25, 0.28, 0.02, 0.008, CREAM, x, 0.26, q * 0.03); for (const w of pm) f.cone(0.03, 0.06, CREAM, x + w * 0.08, 0.42, q * 0.03) }
      f.ring(0.13, 0.03, [0x2f7d4f, 0x6aa85a], x, 1.2, 0.05); for (let j = 0; j < 6; j++) berry(f, x + Math.cos(j * 1.05) * 0.13, 1.2 + Math.sin(j * 1.05) * 0.13, 0.08, 0.018)
    }
  }
})()
