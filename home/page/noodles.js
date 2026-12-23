// The noodle house in the valley of peace, across the street from the tea house: a counter with
// three stools, behind it the kitchen where the goose cooks (Friends.goose in neighbours.js).
// Joinery from bamboo.js. AT: where it stands (dx, dz, turned: +z of its own looks to the street).
/* global Shapes, TimberKit */
'use strict'
window.Noodles = (() => {
  const { tile, beam, lacquer, lime, brass, stone, red, each, shade, pole, roof, lantern, lattice, dou } = TimberKit
  const H = Math.PI / 2; const both = [-1, 1]; const AT = [-4.1, -4.3, H]
  const DOUGH = [0xf0dca0, 0xfff3c8]; const CANE = [0xb98a4a, 0xecca86]; const WARE = [0xe9eef0, 0xffffff]

  function bowl (f, x, y, z, s = 1) { // broth, noodles, an egg, greens, chopsticks across
    f.at(x, y, z, 0, s, () => {
      f.lathe([[0, 0], [0.08, 0], [0.08, 0.03], [0.17, 0.1], [0.215, 0.2], [0.2, 0.2], [0.16, 0.12], [0, 0.1]], WARE, 0, 0, 0); f.lathe([[0.2, 0.15], [0.213, 0.19]], 0x2f6f9f, 0, 0, 0); f.rod(0.19, 0.19, 0.02, 0xc9813a, 0, 0.165, 0)
      each(6, (j, a) => f.tube([[0.13 * Math.sin(a), 0.175, 0.13 * Math.cos(a)], [0.03, 0.205, 0.02 * j - 0.05], [0.13 * Math.sin(a + 2.4), 0.175, 0.13 * Math.cos(a + 2.4)]], 0.014, DOUGH)); f.egg(0.055, 0.03, 0.045, 0xffffff, 0.07, 0.2, 0.06); f.egg(0.026, 0.02, 0.024, 0xf2a23a, 0.07, 0.218, 0.06)
      for (let j = 0; j < 3; j++) f.egg(0.07, 0.012, 0.03, [0x4f9a4a, 0x9fd87a], -0.08 + j * 0.03, 0.2, 0.05 - j * 0.05, 0, j); for (const k of both) f.rod(0.009, 0.013, 0.5, 0x7a2f22, 0.02, 0.225, -0.09 + k * 0.022, 0, 0, H + 0.05)
    })
  }
  const MIAN = [[0, 0.46, 0.96, 0.1], [0, 0.22, 0.84, 0.09], [0, -0.46, 0.84, 0.09], [-0.38, -0.12, 0.09, 0.72], [0.38, -0.12, 0.09, 0.72], [-0.13, -0.12, 0.075, 0.66], [0.13, -0.12, 0.075, 0.66], [0, 0, 0.24, 0.07], [0, -0.23, 0.24, 0.07]]
  const steamer = (f, x, y, z, n, r = 0.24) => { for (let i = 0; i < n; i++) { f.rod(r, r, 0.13, CANE, x, y + 0.07 + i * 0.14, z); for (const h of [0.012, 0.125]) f.ring(r, 0.014, 0x9a6f35, x, y + h + i * 0.14, z, H) } f.lathe([[r, 0], [r * 0.6, 0.06], [0, 0.085]], CANE, x, y + n * 0.14, z); f.ball(0.025, 0x9a6f35, x, y + n * 0.14 + 0.1, z) }

  function draw (f) {
    const W = 2.15; const D = 1.7; const TOP = 3.25
    shade(f, 2.4, 2.1); f.box(4.7, 0.36, 3.9, stone, 0, 0.1, 0); f.box(1.7, 0.16, 0.32, stone, 0, 0.08, 2.08)
    // posts, a white back wall, half walls at the sides, beams, the roof
    for (const x of [-W, W]) for (const z of [-D, 0.1, D]) pole(f, x, z, TOP, 0.1); f.box(2 * W, 2.8, 0.12, lime, 0, 1.6, -D); for (const s of both) { f.box(0.1, 2.8, 1.75, lime, s * W, 1.6, -0.82); f.box(0.14, 0.9, 1.75, lacquer, s * W, 0.7, -0.82); f.box(0.14, 0.12, 3.5, beam, s * W, 2.95, 0) }
    for (const z of [-D, 0.1, D]) f.box(2 * W + 0.3, 0.15, 0.14, beam, 0, 3.05, z); for (const s of both) lattice(f, s * 1.35, 2.15, -D + 0.04, 0.95, 0.9); for (const x of [-W, 0, W]) dou(f, x, TOP + 0.03, D + 0.05, 0.62); roof(f, TOP, W + 0.75, D + 0.85, 1.35, tile, 0.7)
    // the counter: planks on a red front, bowls, chopsticks, sauces
    f.box(3.5, 0.76, 0.4, red, 0, 0.62, 0.55); f.box(3.7, 0.08, 0.62, lacquer, 0, 1.04, 0.56); each(7, (j) => f.box(0.05, 0.66, 0.03, brass, (j - 3) * 0.55, 0.62, 0.765)); f.box(3.5, 0.05, 0.03, brass, 0, 0.93, 0.765).box(3.5, 0.05, 0.03, brass, 0, 0.32, 0.765)
    bowl(f, -1, 1.08, 0.62); bowl(f, 1, 1.08, 0.62); each(4, (j) => f.lathe([[0.07, 0], [0.19, 0.09], [0.18, 0.09], [0, 0.02]], j % 2 ? WARE : [0x3f7fae, 0x9fd0e8], 1.62, 1.08 + j * 0.05, 0.5))
    f.lathe([[0.06, 0], [0.075, 0.2], [0.06, 0.2]], CANE, -0.42, 1.08, 0.45); each(7, (j, a) => f.rod(0.009, 0.007, 0.34, 0x7a2f22, -0.42 + 0.035 * Math.sin(a), 1.32, 0.45 + 0.035 * Math.cos(a), 0.14 * Math.cos(a), 0, -0.14 * Math.sin(a))); for (const [x, c] of [[0.38, [0x7a3b2a, 0xb9674a]], [0.55, [0xb3261c, 0xf0553a]]]) { f.lathe([[0.05, 0], [0.075, 0.07], [0.05, 0.14], [0.03, 0.17], [0, 0.18]], c, x, 1.08, 0.45); f.ball(0.018, brass, x, 1.27, 0.45) }
    for (const x of [-1, 0, 1]) f.at(x, 0.28, 1.25, 0, 1, () => { f.rod(0.21, 0.19, 0.07, lacquer, 0, 0.35, 0); f.egg(0.18, 0.035, 0.18, red, 0, 0.39, 0); each(4, (j, a) => f.rod(0.022, 0.026, 0.36, beam, 0.13 * Math.sin(a + 0.78), 0.17, 0.13 * Math.cos(a + 0.78), 0.16 * Math.cos(a + 0.78), 0, -0.16 * Math.sin(a + 0.78))); f.ring(0.14, 0.013, brass, 0, 0.14, 0, H) })
    // the kitchen: a brick stove with a big pot and a wok, steamers, the board with dough, a rack of noodles, shelves
    f.box(0.28, 0.24, 0.7, lacquer, 0.2, 0.36, -0.4).box(0.7, 0.2, 0.5, lacquer, 0.2, 0.36, -0.4) // what the goose stands on
    f.box(1.7, 0.72, 0.66, [0x8a5140, 0xbd7a5c], -1.15, 0.64, -1.28); for (let j = 0; j < 3; j++) f.box(1.72, 0.014, 0.67, 0x5f382e, -1.15, 0.46 + j * 0.18, -1.28); for (const x of [-1.55, -0.75]) { f.as('glow', () => f.box(0.26, 0.24, 0.02, [0xffc04a, 0xff6a2a], x, 0.52, -0.945)); f.box(0.34, 0.04, 0.04, 0x33262a, x, 0.66, -0.94) }
    f.lathe([[0.2, 0], [0.32, 0.1], [0.33, 0.34], [0.36, 0.36], [0.31, 0.36], [0.3, 0.28], [0, 0.28]], [0x3d4350, 0x808a98], -1.55, 1, -1.28); f.rod(0.29, 0.29, 0.02, 0xe6b86a, -1.55, 1.3, -1.28); each(8, (j, a) => f.tube([[-1.55 + 0.2 * Math.sin(a), 1.31, -1.28 + 0.2 * Math.cos(a)], [-1.53, 1.35, -1.27], [-1.55 + 0.2 * Math.sin(a + 2), 1.31, -1.28 + 0.2 * Math.cos(a + 2)]], 0.016, DOUGH)); for (const s of both) f.ring(0.07, 0.018, 0x808a98, -1.55 + s * 0.36, 1.26, -1.28, 0, 0, 0)
    steamer(f, -0.75, 1, -1.28, 4)
    f.box(1.35, 0.07, 0.62, CANE, 1.35, 0.98, -1.3); for (const x of [0.75, 1.95]) for (const z of [-1.55, -1.05]) f.box(0.07, 0.7, 0.07, beam, x, 0.62, z); f.egg(0.2, 0.1, 0.16, DOUGH, 1.05, 1.07, -1.3); f.rod(0.035, 0.035, 0.5, CANE, 1.4, 1.06, -1.2, 0, 0.5, H); each(3, (j) => f.lathe([[0, 0], [0.09, 0.01], [0.06, 0.07], [0, 0.09]], DOUGH, 1.55 + j * 0.17, 1.01, -1.42)); f.box(0.26, 0.17, 0.02, [0x9aa6b2, 0xe6eef4], 1.8, 1.11, -1.12, 0, 0.4); f.rod(0.02, 0.02, 0.16, beam, 1.97, 1.17, -1.2, 0, 0.4, H)
    for (const x of [0.85, 1.85]) f.rod(0.018, 0.018, 0.85, beam, x, 1.95, -0.6, 0.0); f.rod(0.02, 0.02, 1.2, CANE, 1.35, 2.36, -0.6, 0, 0, H); f.as('small', () => each(17, (j) => f.tube([[0.88 + j * 0.059, 2.38, -0.57], [0.88 + j * 0.059, 2, -0.55], [0.88 + j * 0.059 + 0.01 * Math.sin(j), 1.66, -0.56]], 0.013, DOUGH))) // hung up to dry
    f.box(1.3, 0.05, 0.26, lacquer, -1.35, 1.75, -1.5); each(5, (j) => { const x = -1.85 + j * 0.25; if (j % 2) f.lathe([[0.07, 0], [0.11, 0.1], [0.09, 0.2], [0.05, 0.23], [0, 0.26]], [[0x5a3426, 0x9a6040], [0x2f5f58, 0x6fa68c]][j % 4 >> 1], x, 1.78, -1.5); else for (let k = 0; k < 3; k++) f.lathe([[0.05, 0], [0.12, 0.06], [0.11, 0.06], [0, 0.02]], WARE, x, 1.78 + k * 0.035, -1.5) })
    // over the front: a cloth in three pieces, lanterns, garlic and peppers, the sign, and a bowl as big as a guest
    for (const x of [-1.3, 0, 1.3]) { f.plate([[-0.58, 0], [0.58, 0], [0.56, -0.5], [0.2, -0.46], [-0.2, -0.52], [-0.56, -0.47]], 0.02, [0x1f4f6f, 0x3f86ae], x, 2.96, D + 0.02, 0.05); f.sign({ t: x < 0 ? '汤' : x ? '饼' : '面', at: [x, 2.71, D + 0.047], w: 0.42, h: 0.42, rx: -0.05, bg: null, fg: '#fff3d8', dim: true, dots: 130 }) }
    for (const s of both) { lantern(f, s * (W + 0.35), 2.65, D + 0.45, 1); each(6, (j) => f.egg(0.045, 0.05, 0.045, s > 0 ? [0xc8281c, 0xf2553a] : [0xe6dcc8, 0xffffff], s * (W - 0.14) + 0.03 * Math.sin(j * 2.4), 2.75 - j * 0.085, D - 0.06)) }
    f.turn(0, 3.86, D + 0.62, -0.14, 0, 0, 1, () => { f.box(1.9, 0.72, 0.09, beam, 0, 0, 0); f.box(1.76, 0.58, 0.06, red, 0, 0, 0.03); f.sign({ t: '平家面馆', at: [0, 0, 0.066], w: 1.7, h: 0.52, bg: '#a3261f', fg: '#ffe08a', dim: true, dots: 140 }) })
    // a menu on wooden slips, a jar of pickles and a cat asleep by the door
    each(4, (j) => f.box(0.15, 0.56, 0.025, CANE, W - 0.35 - j * 0.18, 2.5, 0.2).sign({ t: ['牛肉面', '阳春面', '葱油面', '小馄饨'][j], down: true, at: [W - 0.35 - j * 0.18, 2.5, 0.216], w: 0.14, h: 0.54, bg: '#ecca86', fg: '#4a2a22', dim: true, dots: 220 })); f.lathe([[0.17, 0], [0.29, 0.2], [0.28, 0.42], [0.16, 0.55], [0.15, 0.6]], [0x5a3426, 0x9a6040], -W + 0.1, 0.28, 1.45); f.egg(0.17, 0.08, 0.17, red, -W + 0.1, 0.9, 1.45)
    f.at(W - 0.1, 0.28, 1.5, 0.5, 1, () => { f.egg(0.24, 0.13, 0.18, [0xe6e0d0, 0xffffff], 0, 0.12, 0); f.egg(0.1, 0.09, 0.09, [0xe6e0d0, 0xffffff], -0.17, 0.17, 0.1); for (const k of both) f.cone(0.03, 0.06, 0xb5562e, -0.17 + k * 0.05, 0.27, 0.1); f.egg(0.1, 0.05, 0.08, 0xd98a4a, 0.07, 0.21, 0); f.tube([[0.2, 0.08, 0.05], [0.12, 0.06, 0.2], [-0.06, 0.06, 0.22]], 0.035, 0xd98a4a) })
  }
  // steam over the pot, out under the roof
  function steam (g) {
    const puffs = Array.from({ length: 5 }, (_, i) => { const p = Shapes.form((f) => f.as('glass', () => { f.ball(0.17, 0xffffff, 0, 0, 0); f.ball(0.12, 0xffffff, 0.12, 0.05, 0.04) })); p.k = i / 5; g.add(p); return p }); g.position.set(AT[0], 0, AT[1]); g.rotation.y = AT[2]
    return (t) => { for (const p of puffs) { const k = (t * 0.22 + p.k) % 1; p.position.set(-1.55 + 0.12 * Math.sin(t + p.k * 9), 1.4 + k * 1.3, -1.25 + k * 0.25); p.scale.setScalar(0.45 + k * 0.9) } }
  }
  return { AT, draw, steam }
})()
