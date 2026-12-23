// Small things drawn with care, for whichever planet wants them: a bicycle, statues, a letterbox, a well...
// Crafts.<thing>(f, i) draws one at the origin, its front to +z (the bicycle rides to +x); i makes copies differ.

'use strict'
const Crafts = (() => {
  const { sin, cos, PI } = Math; const H = PI / 2; const both = [-1, 1]; const DARK = 0x2a2833; const WHITE = [0xe6eaf0, 0xffffff]
  const STEEL = [0x8492a6, 0xe2eaf2]; const STONE = [0x85898f, 0xcfd2d2]; const PALE = [0xa5a9ab, 0xe6e7e2]; const WOOD = [0x8a5a34, 0xd0995c]; const DEEP = [0x5a3826, 0x92613f]; const GOLD = [0xb9822a, 0xffe08a]; const RED = [0xb5281f, 0xf05a40]
  const turns = (n, fn) => { for (let j = 0; j < n; j++) fn(j, j * 2 * PI / n) }
  const swirl = (f, r, thick, c, x, y, z, ry = 0, way = 1, n = 9) => f.at(x, y, z, ry, 1, () => f.tube(Array.from({ length: n }, (_, j) => { const k = 1 - j / n; const a = j * 0.85 * way; return [r * k * sin(a), r * k * cos(a), 0] }), thick, c, thick * 0.6))

  // a town bicycle: spokes, chain, mudguards, a basket of wire, a bell
  function bike (f, c = [0x1f8f86, 0x5fd0bd], i = 0) {
    const R = 0.33; const back = [-0.52, 0.36, 0]; const fore = [0.56, 0.36, 0]; const crank = [-0.08, 0.31, 0]; const seat = [-0.2, 0.83, 0]; const neck = [0.36, 0.86, 0]
    for (const [x, y] of [back, fore]) {
      f.ring(R, 0.028, DARK, x, y, 0); f.ring(R - 0.036, 0.012, STEEL, x, y, 0); f.rod(0.028, 0.028, 0.1, STEEL, x, y, 0, H)
      f.as('small', () => turns(8, (j, a) => f.rod(0.005, 0.005, R - 0.04, 0xdfe7ee, x + sin(a) * (R - 0.04) / 2, y + cos(a) * (R - 0.04) / 2, j % 2 ? 0.012 : -0.012, 0, 0, -a)))
      f.tube(Array.from({ length: 7 }, (_, j) => { const a = -1.15 + j * 0.42 - (x < 0 ? 0.35 : 0.1); return [x + sin(a) * (R + 0.05), y + cos(a) * (R + 0.05), 0] }), 0.026, c)
    }
    f.tube([crank, [0.14, 0.45, 0], [0.4, 0.72, 0]], 0.03, c).tube([seat, [-0.14, 0.57, 0], crank], 0.026, c).tube([[-0.17, 0.68, 0], [0.08, 0.6, 0], [0.38, 0.79, 0]], 0.022, c); for (const s of both) { f.tube([crank, [-0.3, 0.33, s * 0.04], [back[0], back[1], s * 0.045]], 0.013, c).tube([[-0.185, 0.76, 0], [-0.36, 0.56, s * 0.04], [back[0], back[1], s * 0.045]], 0.012, c).tube([[0.4, 0.7, 0], [0.46, 0.55, s * 0.05], [0.55, 0.42, s * 0.045], [fore[0], fore[1], s * 0.045]], 0.016, c) }
    f.rod(0.022, 0.022, 0.26, c, 0.38, 0.8, 0, 0, 0, 0.16); f.rod(0.014, 0.014, 0.17, STEEL, -0.22, 0.89, 0, 0, 0, 0.1); f.egg(0.13, 0.04, 0.085, [0x4a2c20, 0x8a5638], -0.27, 0.985, 0).egg(0.09, 0.03, 0.035, [0x4a2c20, 0x8a5638], -0.15, 0.985, 0); for (const s of both) f.ring(0.028, 0.007, STEEL, -0.32, 0.94, s * 0.04, 0, 0, 0)
    // handlebars sweep back to their grips
    f.rod(0.014, 0.014, 0.18, STEEL, 0.345, 0.98, 0, 0, 0, 0.16); f.tube([[0.12, 1.06, -0.27], [0.27, 1.09, -0.24], [0.35, 1.07, -0.08], [0.35, 1.07, 0.08], [0.27, 1.09, 0.24], [0.12, 1.06, 0.27]], 0.014, STEEL); for (const s of both) { f.rod(0.021, 0.021, 0.11, 0x6b4028, 0.14, 1.063, s * 0.267, 0, s * -0.2, H - 0.1); f.tube([[0.27, 1.07, s * 0.24], [0.25, 1.05, s * 0.29], [0.17, 1.04, s * 0.3]], 0.006, STEEL) } f.dome(0.03, GOLD, 0.29, 1.1, 0.2)
    f.rod(0.075, 0.075, 0.012, STEEL, crank[0], crank[1], 0.05, H); for (const y of [0.075, -0.075]) f.tube([[crank[0], crank[1] + y, 0.05], [-0.3, 0.345 + y * 0.72, 0.05], [back[0], back[1] + y * 0.45, 0.05]], 0.007, DARK); for (const s of both) { f.tube([[crank[0], crank[1], s * 0.05], [crank[0] + s * 0.1, crank[1] - s * 0.1, s * 0.08]], 0.011, STEEL); f.box(0.09, 0.02, 0.07, DARK, crank[0] + s * 0.1, crank[1] - s * 0.1, s * 0.12) }
    // basket, lamp, rack, stand
    f.as('small', () => { for (const [y, w, d] of [[0.82, 0.24, 0.3], [0.91, 0.27, 0.33], [1.0, 0.3, 0.36], [1.05, 0.31, 0.37]]) for (const s of both) { f.rod(0.007, 0.007, w, STEEL, 0.62, y, s * d / 2, 0, 0, H).rod(0.007, 0.007, d, STEEL, 0.62 + s * w / 2, y, 0, H) } for (let j = 0; j < 5; j++) { const k = (j - 2) / 2; for (const s of both) { f.tube([[0.62 + k * 0.12, 0.82, s * 0.15], [0.62 + k * 0.155, 1.05, s * 0.185]], 0.006, STEEL).tube([[0.62 + s * 0.12, 0.82, k * 0.15], [0.62 + s * 0.155, 1.05, k * 0.185]], 0.006, STEEL) } f.rod(0.006, 0.006, 0.3, STEEL, 0.62 + k * 0.12, 0.82, 0, H) } })
    if (i % 2 === 0) { f.lathe([[0.02, 0], [0.09, 0.24], [0.1, 0.26]], 0xfff1dc, 0.62, 0.84, 0.03, 0, 0, -0.15); for (let j = 0; j < 5; j++) f.ball(0.04, [0xf59ab0, 0xffd34a, 0xffffff][j % 3], 0.66 + 0.05 * cos(j * 1.3), 1.12, 0.03 + 0.05 * sin(j * 1.3)) } else f.soft(0.2, 0.17, 0.25, 0.04, [0xc98a4a, 0xf0c88a], 0.62, 0.92, 0)
    f.ball(0.04, STEEL, 0.52, 0.73, 0); f.as('glow', () => f.ball(0.03, 0xfff3c0, 0.548, 0.73, 0)); f.box(0.3, 0.014, 0.13, STEEL, -0.53, 0.76, 0); for (const s of both) f.tube([[-0.62, 0.76, s * 0.055], [-0.58, 0.56, s * 0.055], [back[0], back[1], s * 0.05]], 0.008, STEEL); f.ball(0.024, 0xf0402c, -0.7, 0.74, 0); f.tube([[-0.42, 0.32, 0.05], [-0.44, 0.16, 0.12], [-0.45, 0.02, 0.17]], 0.012, STEEL)
  }

  // the messenger of the rice shrine, in stone, a red bib round the neck, a gilt key in the mouth
  function fox (f, i) {
    f.shade(0.72); f.soft(0.98, 0.18, 0.98, 0.03, STONE, 0, 0.09, 0).soft(0.8, 0.4, 0.8, 0.03, PALE, 0, 0.37, 0).soft(0.92, 0.1, 0.92, 0.03, STONE, 0, 0.6, 0); for (let j = 0; j < 3; j++) f.box(0.16, 0.2, 0.02, STONE, (j - 1) * 0.23, 0.37, 0.4); for (const s of both) f.rock(0.16, 0.03, 0.1, [0x5d8a4a, 0x9cc476], s * 0.3, 0.655, 0.34, { fine: 1, seed: i + s })
    f.at(0, 0.64, 0, 0, 1, () => {
      f.egg(0.21, 0.27, 0.24, PALE, 0, 0.25, -0.1, 0.2).egg(0.165, 0.3, 0.16, PALE, 0, 0.48, 0.05, -0.12); for (const s of both) { f.egg(0.12, 0.17, 0.2, PALE, s * 0.15, 0.17, -0.04); f.egg(0.06, 0.045, 0.12, PALE, s * 0.17, 0.04, 0.14); f.tube([[s * 0.09, 0.5, 0.12], [s * 0.09, 0.26, 0.21], [s * 0.09, 0.05, 0.2]], 0.056, PALE, 0.045); f.egg(0.056, 0.04, 0.08, PALE, s * 0.09, 0.035, 0.235); for (const k of both) f.box(0.006, 0.035, 0.03, STONE, s * 0.09 + k * 0.02, 0.04, 0.305) }
      f.tube([[0, 0.12, -0.28], [0.03, 0.26, -0.46], [0.02, 0.6, -0.5], [0, 0.9, -0.38], [0, 1.04, -0.42]], 0.13, PALE, 0.02); f.egg(0.13, 0.22, 0.13, PALE, 0.02, 0.62, -0.47); for (const s of both) swirl(f, 0.085, 0.012, STONE, 0.02 + s * 0.125, 0.62, -0.47, s * H, s)
      f.lathe([[0.13, 0.1], [0.19, 0.0], [0.235, -0.15], [0.225, -0.16], [0.12, 0.08]], RED, 0, 0.67, 0.05, 0.24); f.ring(0.135, 0.022, 0xffe9d0, 0, 0.76, 0.03, H - 0.2); f.ball(0.035, GOLD, 0, 0.7, 0.215)
      f.egg(0.165, 0.15, 0.155, PALE, 0, 0.93, 0.07); f.tube([[0, 0.93, 0.16], [0, 0.895, 0.28], [0, 0.88, 0.36]], 0.082, PALE, 0.04); f.ball(0.026, STONE, 0, 0.895, 0.385); for (const s of both) { f.egg(0.075, 0.05, 0.07, PALE, s * 0.1, 0.895, 0.13); f.turn(s * 0.1, 1.04, 0.03, -0.08, 0, s * -0.2, 1, () => { f.cone(0.07, 0.26, PALE, 0, 0.09, 0).cone(0.04, 0.18, 0xe2604c, 0, 0.07, 0.036) }); f.tube([[s * 0.045, 0.94, 0.215], [s * 0.085, 0.965, 0.195], [s * 0.125, 0.985, 0.155]], 0.01, DARK, 0.005); f.tube([[s * 0.05, 1.0, 0.195], [s * 0.09, 1.02, 0.175]], 0.012, 0xe2604c, 0.005); f.tube([[s * 0.03, 0.865, 0.34], [s * 0.05, 0.875, 0.27]], 0.006, STONE) }
      if (i % 2) { f.rod(0.014, 0.014, 0.3, GOLD, 0, 0.845, 0.33, 0, 0, H).ring(0.045, 0.013, GOLD, 0.19, 0.845, 0.33); for (const x of [-0.14, -0.1]) f.box(0.02, 0.06, 0.016, GOLD, x, 0.81, 0.33) } else f.rod(0.03, 0.03, 0.24, [0xd9c9a0, 0xfff4d8], 0, 0.848, 0.33, 0, 0, H).rod(0.033, 0.033, 0.03, RED, 0, 0.848, 0.33, 0, 0, H)
    })
  }

  // the round letterbox of the old streets
  function post (f) {
    f.shade(0.5); f.lathe([[0.36, 0], [0.36, 0.1], [0.32, 0.13], [0.24, 0.15], [0.24, 0.3], [0.29, 0.34], [0.3, 0.36]], [0x6f7580, 0xb4b9c0], 0, 0, 0); f.lathe([[0.27, 0.34], [0.27, 1.22], [0.3, 1.25], [0.3, 1.31], [0.27, 1.34]], RED, 0, 0, 0); f.lathe([[0.39, 1.36], [0.385, 1.41], [0.3, 1.5], [0.15, 1.565], [0.06, 1.58], [0.055, 1.63], [0, 1.65]], RED, 0, 0, 0); f.lathe([[0.27, 1.33], [0.38, 1.35], [0.39, 1.37]], RED, 0, 0, 0); for (const y of [0.42, 0.98]) f.ring(0.275, 0.014, RED, 0, y, 0, H)
    f.box(0.25, 0.05, 0.05, DARK, 0, 1.17, 0.262); f.soft(0.31, 0.028, 0.1, 0.012, RED, 0, 1.22, 0.29, 0.25); f.box(0.2, 0.024, 0.02, 0xffffff, 0, 1.06, 0.278).box(0.2, 0.024, 0.02, 0xffffff, 0, 1.012, 0.278).box(0.026, 0.1, 0.02, 0xffffff, 0, 0.96, 0.278)
    f.soft(0.3, 0.4, 0.05, 0.02, RED, 0, 0.67, 0.25); f.box(0.2, 0.17, 0.014, WHITE, 0, 0.73, 0.281); for (let j = 0; j < 4; j++) f.box(0.14, 0.011, 0.008, 0x6a7080, 0, 0.785 - j * 0.035, 0.29); f.ball(0.02, GOLD, 0.11, 0.56, 0.278); for (const y of [0.54, 0.8]) f.rod(0.016, 0.016, 0.07, RED, -0.155, y, 0.268)
  }

  // a two-wheeled cart with barrels of rice wine, or with boxes under a cloth
  function cart (f, i) {
    f.shade(1.1, 0, 0, 0.7); for (const s of both) { f.at(0, 0.42, s * 0.5, 0, 1, () => { f.ring(0.39, 0.035, DEEP, 0, 0, 0).ring(0.415, 0.014, DARK, 0, 0, 0).rod(0.075, 0.075, 0.13, WOOD, 0, 0, 0, H).rod(0.035, 0.035, 0.16, DARK, 0, 0, 0, H); turns(10, (j, a) => f.rod(0.016, 0.02, 0.33, WOOD, 0.2 * sin(a), 0.2 * cos(a), 0, 0, 0, -a)) }); f.tube([[-1.0, 0.55, s * 0.3], [0, 0.55, s * 0.3], [0.9, 0.56, s * 0.29], [1.5, 0.66, s * 0.26]], 0.034, WOOD); f.rod(0.024, 0.024, 0.55, DEEP, 0.95, 0.28, s * 0.29) }
    f.rod(0.03, 0.03, 0.62, WOOD, 1.47, 0.655, 0, H).rod(0.035, 0.035, 1.0, DARK, 0, 0.42, 0, H); for (let j = 0; j < 9; j++) f.box(0.17, 0.035, 0.72, j % 2 ? WOOD : [0x9a6a3e, 0xdcaa6c], -0.82 + j * 0.2, 0.605, 0)
    if (i % 2) for (const [x, y, z] of [[-0.55, 0.63, -0.03], [0.1, 0.63, 0.02], [-0.22, 1.19, 0]]) f.at(x, y, z, 0, 1, () => { // straw-wrapped barrels
      f.lathe([[0, 0], [0.26, 0], [0.295, 0.12], [0.295, 0.42], [0.26, 0.54], [0, 0.55]], [0xe6d3a0, 0xfff6dc], 0, 0, 0); for (const h of [0.06, 0.48]) f.ring(0.28, 0.018, [0xb98a4a, 0xe8c684], 0, h, 0, H); turns(8, (j, a) => f.tube([[0.275 * sin(a), 0.05, 0.275 * cos(a)], [0.31 * sin(a + 0.2), 0.27, 0.31 * cos(a + 0.2)], [0.275 * sin(a + 0.4), 0.49, 0.275 * cos(a + 0.4)]], 0.01, 0xc79a55)); f.rod(0.13, 0.13, 0.02, 0xffffff, 0, 0.27, 0.297, H).ring(0.115, 0.014, RED, 0, 0.27, 0.31); f.star(0.07, 0xc7342a, 0, 0.27, 0.31)
    }); else { for (const [x, y, z, w, h, c] of [[-0.45, 0.62, 0, 0.62, 0.4, WOOD], [0.3, 0.62, 0.04, 0.55, 0.3, [0xa5713f, 0xe0b074]], [-0.42, 1.02, -0.02, 0.5, 0.3, [0xa5713f, 0xe0b074]]]) { f.box(w, h, 0.56, c, x, y + h / 2, z); for (const s of both) for (const k of both) f.box(0.05, h + 0.01, 0.05, DEEP, x + s * (w / 2 - 0.02), y + h / 2, z + k * 0.27); for (const k of both) f.box(w * 0.86, 0.02, 0.012, DEEP, x, y + h / 2, z + k * 0.282); f.box(0.18, 0.13, 0.014, 0xffffff, x, y + h * 0.6, z + 0.285).rod(0.04, 0.04, 0.02, RED, x, y + h * 0.6, z + 0.288, H) } for (const x of [-0.62, -0.25]) f.tube([[x, 0.6, 0.31], [x, 1.0, 0.31], [x, 1.34, 0.27], [x, 1.35, -0.27], [x, 0.6, -0.31]], 0.012, 0xe8d3a0) }
  }

  // a clay pot, leaves that arch, flowers with petals (pot colour c)
  function plant (f, x, z, s = 1, c = RED, kind = 0) {
    f.at(x, 0, z, 0, s, () => {
      f.lathe([[0, 0], [0.13, 0], [0.19, 0.24], [0.215, 0.25], [0.215, 0.31], [0.185, 0.31], [0.175, 0.27], [0, 0.27]], c, 0, 0, 0); f.lathe([[0.22, 0], [0.24, 0.02], [0.24, 0.035], [0.1, 0.03]], c, 0, 0, 0)
      const L = [0x2f7d4f, 0x8ccc72]; f.rock(0.19, 0.17, 0.18, L, 0, 0.45, 0, { fine: 1, seed: j2(x, z) }); turns(5, (j, a) => f.rock(0.12, 0.11, 0.12, L, 0.13 * sin(a), 0.4 + 0.03 * (j % 2), 0.13 * cos(a), { fine: 1, seed: j })); turns(7, (j, a) => f.turn(0.12 * sin(a + 0.3), 0.36, 0.12 * cos(a + 0.3), 0, a + 0.3, 0, 1, () => f.egg(0.04, 0.012, 0.09, L, 0, 0.02, 0.07, 0.35)))
      turns(8, (j, a) => { const up = j < 3 ? 1.15 : 0.45; const k = [0xff7fa8, 0xffd34a, 0xffffff, 0xf0564a][((j % 2) * 2 + kind) % 4]; f.turn(0, 0.44, 0, 0, a * (j < 3 ? 2.6 : 1.6), 0, 1, () => f.turn(0, 0.185 * sin(up), 0.235 * cos(up), H - up, 0, 0, 1, () => { for (let p = 0; p < 5; p++) f.egg(0.03, 0.014, 0.03, k, 0.037 * sin(p * 1.257), 0, 0.037 * cos(p * 1.257)); f.ball(0.02, k === 0xffd34a ? 0xb8602a : 0xffe27a, 0, 0.012, 0) })) })
    })
  }
  const j2 = (x, z) => Math.abs(Math.round(x * 7 + z * 13)) % 9

  // a village well: blocks of stone, a tiled roof, a windlass with its crank, a bucket brim-full
  function well (f, i) {
    f.shade(0.95); for (let r = 0; r < 4; r++) turns(10, (j, a) => { const b = a + (r % 2) * PI / 10; f.soft(0.36, 0.165, 0.2, 0.035, (j * 3 + r) % 4 ? STONE : PALE, 0.55 * sin(b), 0.085 + r * 0.17, 0.55 * cos(b), 0, b) }); turns(10, (j, a) => f.soft(0.42, 0.09, 0.27, 0.03, PALE, 0.56 * sin(a), 0.72, 0.56 * cos(a), 0, a)); f.rod(0.47, 0.47, 0.02, [0x2f7f9a, 0x8fdcec], 0, 0.42, 0)
    for (const s of both) { f.rod(0.055, 0.065, 1.85, DEEP, s * 0.68, 0.92, 0); f.tube([[s * 0.68, 1.45, 0], [s * 0.55, 1.62, 0], [s * 0.4, 1.76, 0]], 0.035, DEEP) } f.rod(0.095, 0.095, 1.1, WOOD, 0, 1.3, 0, 0, 0, H).rod(0.03, 0.03, 1.6, DARK, 0.05, 1.3, 0, 0, 0, H); for (let j = 0; j < 7; j++) f.ring(0.102, 0.016, [0xc79a55, 0xecd096], 0.02 + j * 0.032, 1.3, 0, 0, H); f.tube([[0.84, 1.3, 0], [0.86, 1.14, 0.1], [0.86, 1.1, 0.12], [0.99, 1.1, 0.12]], 0.022, DARK)
    f.rod(0.012, 0.012, 0.34, [0xc79a55, 0xecd096], 0.1, 1.06, 0.1); f.lathe([[0.1, 0], [0.145, 0.22], [0.13, 0.22], [0.12, 0.17], [0, 0.17]], WOOD, 0.1, 0.77, 0.12); for (const y of [0.82, 0.94]) f.ring(0.12 + (y - 0.77) * 0.13, 0.009, DARK, 0.1, y, 0.12, H); f.ring(0.12, 0.009, DARK, 0.1, 0.98, 0.12, 0, 0, 0, PI); f.rod(0.115, 0.115, 0.012, 0x7fd0e6, 0.1, 0.95, 0.12)
    f.box(1.75, 0.07, 0.09, DEEP, 0, 1.86, 0); for (const s of both) { f.box(1.9, 0.05, 0.72, [0x3d4c56, 0x74868e], 0, 1.97, s * 0.29, s * 0.55); for (let j = 0; j < 9; j++) f.turn((j - 4) * 0.215, 1.995, s * 0.29, s * 0.55, 0, 0, 1, () => f.rod(0.04, 0.04, 0.74, [0x4d5e68, 0x8d9fa6], 0, 0.02, 0, H)) } f.rod(0.075, 0.075, 1.98, [0x3d4c56, 0x74868e], 0, 2.18, 0, 0, 0, H); for (const s of both) f.ball(0.09, [0x3d4c56, 0x74868e], s * 0.99, 2.19, 0)
    for (const [x, z] of [[-0.6, 0.62], [0.72, 0.5]]) { f.rock(0.13, 0.08, 0.12, STONE, x, 0.04, z, { fine: 1, seed: i }); for (let j = 0; j < 4; j++) f.egg(0.012, 0.1, 0.02, [0x4f8a46, 0x9fd070], x + 0.1 + j * 0.035, 0.08, z + 0.03, 0.2, 0, (j - 1.5) * -0.3) }
  }

  // a bronze burner on three beasts' feet, its bowl banded with clouds, sticks alight in the ash
  function burner (f) {
    const B = [0x2f6f64, 0x74b89c]; f.shade(0.8); f.soft(1.25, 0.14, 1.25, 0.03, STONE, 0, 0.05, 0); turns(3, (j, a) => { const [x, z] = [sin(a), cos(a)]; f.tube([[0.42 * x, 0.6, 0.42 * z], [0.56 * x, 0.42, 0.56 * z], [0.44 * x, 0.25, 0.44 * z], [0.52 * x, 0.13, 0.52 * z]], 0.13, B, 0.075); f.egg(0.11, 0.05, 0.13, B, 0.55 * x, 0.155, 0.55 * z, 0, a); f.at(0.58 * x, 0.56, 0.58 * z, a, 1, () => { f.egg(0.12, 0.1, 0.07, GOLD, 0, 0, 0).egg(0.05, 0.035, 0.05, GOLD, 0, -0.03, 0.06); for (const s of both) { f.ball(0.018, DARK, s * 0.045, 0.025, 0.063); f.cone(0.03, 0.08, GOLD, s * 0.08, 0.095, 0.01, 0, 0, s * -0.5) } }) })
    f.lathe([[0, 0.42], [0.36, 0.44], [0.6, 0.58], [0.68, 0.76], [0.64, 0.95], [0.56, 1.02], [0.58, 1.08], [0.7, 1.12], [0.71, 1.17], [0.6, 1.17], [0.56, 1.1], [0, 1.09]], B, 0, 0, 0); f.rod(0.56, 0.56, 0.02, [0xb9b4a8, 0xe8e4d8], 0, 1.1, 0); f.ring(0.685, 0.02, GOLD, 0, 0.76, 0, H).ring(0.645, 0.016, GOLD, 0, 0.94, 0, H); turns(12, (j, a) => swirl(f, 0.06, 0.011, GOLD, 0.68 * sin(a), 0.85, 0.68 * cos(a), a, j % 2 ? 1 : -1, 6))
    for (const s of both) { f.tube([[s * 0.62, 1.0, 0], [s * 0.86, 1.02, 0], [s * 0.88, 1.3, 0], [s * 0.76, 1.42, 0]], 0.05, B, 0.04); f.ball(0.06, GOLD, s * 0.75, 1.44, 0) }
    for (let j = 0; j < 9; j++) { const a = j * 2.4; const r = 0.06 + 0.035 * j; const [x, z] = [r * sin(a), r * cos(a)]; f.rod(0.012, 0.012, 0.42 + 0.06 * (j % 3), RED, x, 1.32, z, 0.05 * cos(a), 0, -0.05 * sin(a)); f.as('glow', () => f.ball(0.018, 0xffb060, x * 1.06, 1.54 + 0.03 * (j % 3), z * 1.06)) }
  }

  // a guardian lion: curls in its mane, a bell at the neck, one paw on a ball
  function lion (f, i) {
    f.shade(0.6); f.soft(0.8, 0.14, 0.92, 0.03, STONE, 0, 0.07, 0).soft(0.66, 0.3, 0.78, 0.03, PALE, 0, 0.28, 0).soft(0.76, 0.08, 0.88, 0.03, STONE, 0, 0.47, 0); for (const x of [-0.17, 0.17]) swirl(f, 0.09, 0.013, STONE, x, 0.28, 0.4, 0, Math.sign(x), 7); f.box(0.5, 0.02, 0.5, RED, 0, 0.515, 0.02)
    const s1 = i % 2 ? 1 : -1; f.at(0, 0.52, 0, 0, 1, () => {
      f.egg(0.21, 0.24, 0.24, PALE, 0, 0.23, -0.14, 0.25).egg(0.2, 0.27, 0.19, PALE, 0, 0.42, 0.03, -0.15); for (const s of both) { f.egg(0.11, 0.16, 0.18, PALE, s * 0.17, 0.16, -0.1); f.egg(0.075, 0.05, 0.13, PALE, s * 0.19, 0.045, 0.06); const up = s === s1; f.tube([[s * 0.13, 0.46, 0.1], [s * 0.16, 0.28, 0.21], [s * 0.14, up ? 0.22 : 0.07, 0.25]], 0.072, PALE, 0.06); const y = up ? 0.21 : 0.045; f.egg(0.082, 0.055, 0.1, PALE, s * 0.14, y, 0.29); for (const k of [-1, 0, 1]) f.ball(0.028, PALE, s * 0.14 + k * 0.045, y, 0.37) }
      f.ball(0.1, [0xc9a13c, 0xffe08a], s1 * 0.14, 0.1, 0.3); f.ring(0.1, 0.01, RED, s1 * 0.14, 0.1, 0.3, 0, 0.6).ring(0.1, 0.01, RED, s1 * 0.14, 0.1, 0.3, H)
      f.egg(0.21, 0.19, 0.19, PALE, 0, 0.78, 0.09); f.soft(0.24, 0.12, 0.14, 0.05, PALE, 0, 0.72, 0.25).box(0.18, 0.05, 0.08, 0x8a3a34, 0, 0.655, 0.27).soft(0.2, 0.06, 0.13, 0.025, PALE, 0, 0.615, 0.235); f.egg(0.06, 0.036, 0.035, STONE, 0, 0.785, 0.325); for (const s of both) { f.box(0.024, 0.036, 0.02, 0xffffff, s * 0.07, 0.655, 0.318); f.ball(0.044, 0xffffff, s * 0.09, 0.835, 0.245).ball(0.022, DARK, s * 0.088, 0.833, 0.283); swirl(f, 0.048, 0.017, PALE, s * 0.1, 0.9, 0.25, 0, s, 6); f.egg(0.055, 0.075, 0.03, PALE, s * 0.215, 0.9, 0.08, 0, s * 0.4, s * -0.5); f.tube([[s * 0.04, 0.72, 0.32], [s * 0.1, 0.71, 0.315], [s * 0.14, 0.73, 0.28]], 0.012, STONE) }
      for (let r = 0; r < 4; r++) for (let j = 0; j < 7 - (r === 3 ? 3 : 0); j++) { const n = r === 3 ? 4 : 7; const a = PI + (j - (n - 1) / 2) * (0.62 - r * 0.05); const y = 0.62 + r * 0.125; const w = 0.225 - (r === 3 ? 0.09 : r === 0 ? 0.01 : 0); f.ball(0.055, r % 2 ? PALE : STONE, w * sin(a), y, 0.03 + w * cos(a)) }
      f.ring(0.185, 0.026, RED, 0, 0.6, 0.06, H - 0.25); f.ball(0.05, GOLD, 0, 0.535, 0.245); f.box(0.05, 0.008, 0.02, DARK, 0, 0.525, 0.288); f.tube([[0, 0.2, -0.36], [0, 0.42, -0.42], [0, 0.6, -0.36]], 0.07, PALE, 0.02); for (const s of both) swirl(f, 0.07, 0.024, PALE, s * 0.07, 0.42, -0.4, PI, s, 6)
    })
  }

  // ----- under the sea -----
  function tin (f, c = RED) { // opened with a key and thrown away; a fish on its label
    f.shade(0.24); f.lathe([[0, 0], [0.16, 0], [0.172, 0.015], [0.165, 0.035], [0.165, 0.36], [0.172, 0.38], [0.158, 0.38], [0.152, 0.08], [0, 0.07]], STEEL, 0, 0, 0); f.lathe([[0.168, 0.08], [0.17, 0.09], [0.17, 0.31], [0.168, 0.32]], c, 0, 0, 0); for (const y of [0.095, 0.305]) f.ring(0.17, 0.006, 0xfff0b8, 0, y, 0, H)
    f.rod(0.075, 0.075, 0.012, 0xfff6dc, 0, 0.2, 0.168, H); f.egg(0.042, 0.024, 0.01, 0x3f8fc4, -0.008, 0.2, 0.176).cone(0.022, 0.034, 0x3f8fc4, 0.043, 0.2, 0.176, 0, 0, H).ball(0.006, DARK, -0.03, 0.205, 0.186); f.turn(0, 0.38, -0.155, -1.15, 0, 0, 1, () => { f.rod(0.155, 0.155, 0.012, STEEL, 0, 0, 0.15).ring(0.11, 0.006, STEEL, 0, 0.008, 0.15, H); turns(16, (j, a) => f.cone(0.014, 0.035, STEEL, 0.158 * sin(a), 0, 0.15 + 0.158 * cos(a), H, 0, -a)) })
  }
  function anemones (f, i, paint) { // three soft tubes, each with a crown of arms round a glowing mouth
    f.shade(0.38); f.rock(0.26, 0.09, 0.24, [0x55617c, 0x93a4bd], 0, 0.02, 0, { fine: 1, seed: i }); for (let j = 0; j < 3; j++) { const a = j * 2.094 + i; const h = 0.24 + 0.11 * ((i + j) % 3); const [x, z] = [0.17 * cos(a), 0.17 * sin(a)]; const c = paint[(i + j) % paint.length]; f.lathe([[0.06, 0], [0.045, h * 0.4], [0.055, h * 0.8], [0.085, h]], [0x3f9a86, 0xa9e6c0], x, 0, z); f.lathe([[0.075, h - 0.02], [0.1, h + 0.015], [0.05, h + 0.035]], c, x, 0, z); turns(8, (n, b) => f.tube([[x + 0.08 * sin(b), h, z + 0.08 * cos(b)], [x + 0.15 * sin(b), h + 0.06, z + 0.15 * cos(b)], [x + 0.135 * sin(b), h + 0.14, z + 0.135 * cos(b)]], 0.018, c, 0.009)); f.as('glow', () => f.ball(0.036, 0xfff3c0, x, h + 0.045, z)) }
  }
  function jars (f) { // three old jars off a wreck, one lying down, shells grown on them
    f.shade(0.85, 0, 0, 0.4); const jar = (c, band) => { f.lathe([[0, 0], [0.11, 0], [0.15, 0.03], [0.25, 0.26], [0.235, 0.42], [0.12, 0.54], [0.1, 0.62], [0.145, 0.67], [0.14, 0.69], [0.09, 0.67], [0, 0.6]], c, 0, 0, 0); for (const y of [0.3, 0.38]) f.ring(0.248 - (y - 0.3) * 0.12, 0.011, band, 0, y, 0, H); for (let j = 0; j < 10; j++) f.egg(0.02, 0.026, 0.008, band, 0.25 * sin(j * 0.628), 0.34, 0.25 * cos(j * 0.628), 0, j * 0.628); for (const s of both) f.tube([[s * 0.12, 0.6, 0], [s * 0.26, 0.6, 0], [s * 0.27, 0.48, 0], [s * 0.22, 0.4, 0]], 0.022, c) }
    f.at(-0.52, 0, -0.03, 0.4, 1, () => jar([0xa8583a, 0xe89a66], 0xfff0c8)); f.at(0.04, 0, 0.02, 1.2, 1.12, () => jar([0x2f7f94, 0x86d0d4], 0xffe08a)); f.turn(0.42, 0.22, 0.12, 0.2, 0.9, -1.35, 0.92, () => jar([0xb89a5c, 0xf0dca4], 0xa8583a)); for (const [x, y, z] of [[-0.38, 0.2, 0.2], [0.2, 0.36, 0.22], [0.12, 0.05, 0.36]]) f.star(0.07, [0xe2564c, 0xffa27a], x, y, z, -0.5, x, y * 9)
  }
  function starfish (f, r, c, x, y, z, a, b, d) { // rounded arms with rows of knobs, two sleepy eyes
    f.turn(x, y, z, a, b, d, 1, () => { f.egg(r * 0.45, r * 0.45, r * 0.25, c, 0, 0, 0); for (let j = 0; j < 5; j++) f.turn(0, 0, 0, 0, 0, j * 1.257, 1, () => { f.egg(r * 0.24, r * 0.62, r * 0.17, c, 0, r * 0.45, 0); for (let k = 0; k < 3; k++) f.ball(r * (0.07 - k * 0.013), 0xfff0d0, 0, r * (0.3 + k * 0.24), r * (0.17 - k * 0.03)) }); for (const s of both) f.ball(r * 0.07, DARK, s * r * 0.15, r * 0.06, r * 0.24) })
  }
  return { bike, fox, post, cart, plant, well, burner, lion, tin, anemones, jars, starfish }
})()
window.Crafts = Crafts
