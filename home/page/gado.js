// ガード下: bars built into the space under the expressway where it passes the park of Ueno, by the pond, a minute from Ameyoko. After the
// lanes under the tracks at Yurakucho and Ueno: wooden shop fronts from pier to pier, back to back, tin and brick up to the underside of
// the road, ducts, lit signs that stick out, noren, crates for tables on the pavement, and a passage right through beside a pier.
// Every name on them is made up. Node knows from here where one sits and what one does (../seats.js, ../uses.js).
'use strict'
const Gado = (() => {
  const { PI, sin, cos, max, round } = Math; const H = PI / 2; const pm = [1, -1]; const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i - (n - 1) / 2)); const G = {}
  const node = typeof module !== 'undefined'; const M = () => (node ? require('./tokyo_map') : window.TokyoMap)
  // The bays, along the road (tokyo_shuto.js: its piers stand between them): [x, z, turned] on the ward's sheet, how long, how high the road
  // is there. In a bay x runs along the road, z to the pond; -z is the street.
  G.BAYS = [[-10.503, -12.747, 0.687, 3.8, 5.63], [-8.284, -14.35, 0.576, 1.7, 5.59], [-6.374, -15.523, 0.54, 2.7, 5.61], [-4.057, -16.891, 0.536, 2.7, 5.68], [-1.728, -18.236, 0.512, 2.7, 5.72]]
  G.WARD = 'ueno'; const DEEP = 1.85 // from the middle to the fronts
  G.at = (i) => M().put(M().no[G.WARD], G.BAYS[i].slice(0, 3))
  G.boxes = (ward) => ward === G.WARD ? G.BAYS.map(([x, z, a, l]) => [x, z, a, l / 2, DEEP + 1.1, DEEP + 1.1]) : [] // nothing else is put there (tokyo_plan.js)

  const BRICK = [0x7a3226, 0xb8604a]; const DARK = [0x33241c, 0x5a4232]; const WOOD = [0x5a3a28, 0x8a6044]; const PALE = [0xb88a5a, 0xe4c08c]; const INK = 0x2a2226; const RED = [0xb8202c, 0xf0604a]; const WHITE = [0xe8e2d6, 0xffffff]; const STEEL = [0x5a626c, 0x98a2ae]; const TIN = [0x6f7f86, 0xa9bac0]; const BEER = [0xe8a83a, 0xffdc7a]
  const glow = (f, fn) => f.as('glow', fn); const small = (f, fn) => f.as('small', fn); const room = (f, fn) => f.as('room', fn); const pick = (l, i) => l[i % l.length]
  const chochin = (f, x, y, z, t, r = 0.17, c = [0xd8261e, 0xff7a50]) => { glow(f, () => f.egg(r, r * 1.35, r, c, x, y, z)); for (const s of pm) f.rod(r * 0.55, r * 0.55, 0.05, INK, x, y + s * r * 1.3, z); small(f, () => { for (const k of [-0.5, 0, 0.5]) f.ring(r * Math.sqrt(1 - k * k) * 1.01, 0.006, INK, x, y + k * r * 1.35, z, H) }); if (t) f.sign({ t, down: true, at: [x, y, z + r + 0.006], w: r * 1.15, h: r * 2, bg: null, fg: c[0] === 0xd8261e ? '#fff4d8' : '#7a1f1a', dots: 150 }) }
  const noren = (f, x, y, z, w, h, t, bg, fg = '#ffffff') => { f.rod(0.016, 0.016, w + 0.12, PALE, x, y, z, 0, 0, H); const n = max(3, round(w / 0.34)); for (let i = 0; i < n; i++) f.box(w / n - 0.015, h, 0.015, bg, x + (i - (n - 1) / 2) * w / n, y - h / 2 - 0.012 * (i % 2), z + 0.012 * (i % 2)); f.sign({ t, at: [x, y - h * 0.52, z + 0.026], w: w * 0.88, h: h * 0.74, bg: null, fg, dim: true, dots: 170 }) }
  const stool = (f, x, z, c = RED, y = 0.42) => { f.rod(0.14, 0.14, 0.05, c, x, y, z); for (let k = 0; k < 4; k++) f.rod(0.013, 0.013, y, STEEL, x + 0.09 * cos(k * H + 0.78), y / 2, z + 0.09 * sin(k * H + 0.78)) }
  const crate = (f, x, y, z, c) => { f.box(0.44, 0.29, 0.34, c, x, y + 0.145, z); small(f, () => { for (const s of pm) for (let i = 0; i < 3; i++) f.box(0.1, 0.09, 0.008, INK, x + (i - 1) * 0.13, y + 0.17, z + s * 0.171) }) }
  const mug = (f, x, y, z) => { f.rod(0.05, 0.045, 0.13, BEER, x, y + 0.065, z); f.egg(0.052, 0.03, 0.052, WHITE, x, y + 0.14, z); f.ring(0.035, 0.009, WHITE, x + 0.06, y + 0.07, z) }
  const dish = (f, x, y, z, k) => { f.rod(0.1, 0.07, 0.022, k % 2 ? WHITE : [0x2f5a7a, 0x8fb8cc], x, y + 0.011, z); if (k % 3 === 0) for (let m = 0; m < 3; m++) { f.box(0.012, 0.012, 0.19, PALE, x - 0.045 + m * 0.045, y + 0.04, z + 0.02); for (let q = 0; q < 3; q++) f.ball(0.02, [0x8a4a2a, 0xc88a54], x - 0.045 + m * 0.045, y + 0.045, z - 0.05 + q * 0.045) } else if (k % 3 === 1) for (let m = 0; m < 5; m++) f.egg(0.035, 0.016, 0.016, [0x4f8a3a, 0x9cc860], x + 0.045 * cos(m * 1.3), y + 0.035, z + 0.045 * sin(m * 1.3), 0, m) ; else for (let m = 0; m < 3; m++) f.egg(0.045, 0.025, 0.028, [0xc8803a, 0xf0c070], x - 0.05 + m * 0.05, y + 0.04, z) }
  const STRIPS = ['ねぎま 一五〇円', '枝豆', '煮込み', '生ビール', '冷奴', '玉子焼', '熱燗', 'つくね', 'ポテサラ', '厚揚げ', 'なんこつ', '梅サワー']

  // name, what they serve, the colour of their cloth, how the front is made, what covers the wall above
  const BARS = [
    ['鳥まる', 'やきとり', [0x7a1f1a, 0xb83a2e], 'open', 'brick', 'grill'], ['水鳥', 'ビアホール', [0x1f4a34, 0x3f7a5a], 'terrace', 'brick'],
    ['あかり', 'もつ煮', [0x1f2f5a, 0x3f5a98], 'open', 'tin'], ['つゆや', 'おでん', [0x8a5a24, 0xc08a44], 'lattice', 'wood'],
    ['ひと息', '立呑み', [0x5a2a5a, 0x8a4f8a], 'stand', 'tin'], ['ぱりぱり', '餃子', [0xa8321c, 0xe06038], 'open', 'tile'],
    ['うおとも', '刺身', [0x1f4a6a, 0x3f7aa8], 'lattice', 'brick'], ['とんぼ', '串かつ', [0x2f5a2a, 0x5a8a4a], 'stand', 'wood', 'grill']
  ]
  const hex = (c) => '#' + c.toString(16).padStart(6, '0')

  // one bar: its front at z = 0, looking along +z, 1.8 deep behind it; top: the underside of the road
  function bar (f, n, w, top) {
    const [name, food, c, kind, above, extra] = BARS[n]; const h = w / 2; const bg = hex(c[0])
    // inside: warm wood, a shelf of bottles, strips of paper with what there is, two lamps
    f.box(w, 0.08, 1.8, DARK, 0, 0.04, -0.9); room(f, () => { f.box(w - 0.1, 2.5, 0.05, [0x8a5a30, 0xc89858], 0, 1.3, -1.76); for (const s of pm) f.box(0.05, 2.5, 1.74, [0x7a4a28, 0xb88448], s * (h - 0.06), 1.3, -0.9); f.box(w - 0.1, 0.05, 1.74, [0x5a3a24, 0x7a5434], 0, 2.52, -0.9) }); for (let i = 0; i < 4; i++) f.box(w - 0.12, 0.1, 0.07, DARK, 0, 2.46, -0.3 - i * 0.42)
    room(f, () => { for (const y of [1.32, 1.66]) f.box(w - 0.5, 0.04, 0.2, WOOD, 0, y, -1.62); const m = round((w - 0.6) / 0.13); for (let k = 0; k < 2 * m; k++) { const q = pick([[0x3a6a3a, 0x7ab07a], [0x7a4a2a, 0xc08a5a], [0xe8e2d6, 0xffffff], [0x2a4a7a, 0x6a9ad0], [0xb8202c, 0xf0604a]], k * 3 + n); const x = ((k % m) - (m - 1) / 2) * 0.13; const y = k < m ? 1.34 : 1.68; f.rod(0.036, 0.045, 0.19, q, x, y + 0.095, -1.62); f.rod(0.014, 0.02, 0.07, q, x, y + 0.22, -1.62) } })
    const strips = round((w - 0.4) / 0.23); for (let k = 0; k < strips; k++) f.sign({ t: pick(STRIPS, k + n * 5), down: true, at: [(k - (strips - 1) / 2) * 0.23, 2.17, -1.7 + 0.01 * (k % 2)], w: 0.15, h: 0.46, bg: pick(['#fff4d8', '#ffe9a8', '#ffffff'], k + n), fg: k % 4 === 2 ? '#a02a24' : '#2a2226', dots: 150 })
    glow(f, () => { for (const s of pm) f.ball(0.085, [0xffc060, 0xffe8b0], s * w * 0.24, 2.02, -0.85) }); for (const s of pm) { f.cone(0.17, 0.12, pick([RED, [0x2f6a4a, 0x5a9a78], INK], n), s * w * 0.24, 2.13, -0.85); f.rod(0.008, 0.008, 0.3, INK, s * w * 0.24, 2.32, -0.85) }
    // the counter, with what stands on it
    const counter = (z, y = 0.94) => { f.box(w - 0.5, y - 0.1, 0.34, WOOD, 0, y / 2, z - 0.1); small(f, () => row(round((w - 0.5) / 0.16), (i, a) => f.box(0.02, y - 0.16, 0.012, DARK, a * 0.16, y / 2, z + 0.075))); f.box(w - 0.36, 0.06, 0.5, PALE, 0, y, z); const m = round((w - 0.6) / 0.52); row(m, (i, a) => { const x = a * 0.52; (i + n) % 2 ? mug(f, x + 0.12, y + 0.03, z + 0.06) : f.lathe([[0.03, 0], [0.045, 0.05], [0.02, 0.11], [0.028, 0.13]], WHITE, x + 0.12, y + 0.03, z + 0.05); dish(f, x - 0.08, y + 0.03, z + 0.02, i + n) }); return y }
    // the frame of the front
    for (const s of pm) f.box(0.14, 2.6, 0.16, DARK, s * (h - 0.07), 1.3, -0.04); f.box(w, 0.16, 0.18, DARK, 0, 2.36, -0.02)
    if (kind === 'open' || kind === 'terrace') { counter(-0.72); row(round((w - 0.7) / 0.62), (i, a) => stool(f, a * 0.62, -0.24, kind === 'terrace' ? [0x2f6a4a, 0x5a9a78] : RED)); noren(f, 0, 2.24, 0.1, w - 0.5, 0.46, name, c) }
    if (kind === 'lattice') { // sliding doors of wood and paper, one pushed aside
      const l = (w - 0.28) / 3; for (const [i, z] of [[-1, 0], [0, -0.07]]) f.at(i * l - 0.02, 1.16, z - 0.03, () => { glow(f, () => f.box(l - 0.04, 1.26, 0.012, [0xf0b860, 0xffe6b0], 0, 0.36, 0)); f.box(l - 0.02, 0.66, 0.03, WOOD, 0, -0.68, 0); for (const s of pm) f.box(0.05, 2.1, 0.045, DARK, s * (l / 2 - 0.02), 0, 0); for (const y of [-1.02, -0.34, 1.0]) f.box(l, 0.05, 0.045, DARK, 0, y, 0); for (const x of row(4, (k, a) => a * l / 5)) f.box(0.018, 1.3, 0.03, DARK, x, 0.33, 0.008); for (const y of [0.02, 0.36, 0.7]) f.box(l - 0.06, 0.018, 0.03, DARK, 0, y, 0.008) })
      counter(-1.15); noren(f, l * 0.98, 2.24, 0.1, l + 0.06, 0.62, name.slice(0, 2), c); f.sign({ kind: 'list', t: food, rows: pick([['大根 一二〇円', '玉子 一二〇円', 'ちくわ 九〇円'], ['まぐろ 六八〇円', 'あじ 四八〇円', 'たこ 五二〇円']], n >> 1), at: [-l * 0.5, 1.32, 0.03], w: 0.5, h: 0.62, bg: '#fff6dc', fg: '#3a2a20', dim: true, dots: 150 })
    }
    if (kind === 'stand') { const y = counter(-0.1, 1.06); row(3, (i, a) => f.rod(0.02, 0.02, 0.34, STEEL, a * w * 0.28, y + 0.62, -0.1)); noren(f, 0, 2.24, 0.1, w - 0.5, 0.36, name, c); f.box(w - 0.3, 0.05, 0.05, STEEL, 0, 0.2, 0.16) }
    if (extra === 'grill') f.at(-h + 0.52, 0, 0.36, () => { f.box(0.66, 0.78, 0.4, STEEL, 0, 0.39, 0); f.box(0.7, 0.05, 0.44, INK, 0, 0.8, 0); glow(f, () => f.box(0.56, 0.02, 0.26, [0xff5a1e, 0xffa040], 0, 0.83, 0)); row(7, (k, b) => { f.box(0.014, 0.014, 0.42, PALE, b * 0.082, 0.87, 0.02); for (let m = 0; m < 3; m++) f.ball(0.028, k % 3 === 1 ? [0x4f8a3a, 0x9cc860] : [0x8a4a2a, 0xc88a54], b * 0.082, 0.875, -0.1 + m * 0.075) }); f.sign({ t: '一本 百五十円', at: [0, 0.5, 0.206], w: 0.56, h: 0.17, bg: '#fff4d8', fg: '#a02a24', dim: true, dots: 150 }) })
    // a small roof of tin or cloth, lanterns under it, the name over it
    const cloth = n % 3 !== 1; const parts = 9; for (let i = 0; i < parts; i++) f.box(w / parts - (cloth ? 0 : 0.012), 0.035, 0.78, cloth ? (i % 2 ? WHITE : c) : TIN, (i - (parts - 1) / 2) * w / parts, 2.66, 0.36, 0.3); if (cloth) for (let i = 0; i < parts; i++) f.box(w / parts, 0.13, 0.02, i % 2 ? WHITE : c, (i - (parts - 1) / 2) * w / parts, 2.48, 0.735); for (const s of pm) f.box(0.03, 0.03, 0.74, INK, s * (h - 0.1), 2.55, 0.34, 0.3)
    chochin(f, h - 0.2, 1.98, 0.5, food.length < 5 ? food : name, 0.18); if (extra !== 'grill') chochin(f, -h + 0.2, 1.98, 0.5, pick(['酒', '生', '宴'], n), 0.18, [0xf0d8a8, 0xfff4d8])
    // the wall above, up to the road
    const y0 = 2.62; const high = top - y0; const wall = { brick: BRICK, tin: TIN, wood: WOOD, tile: [0x2f6a5a, 0x68a890] }[above]; f.box(w, high, 0.16, wall, 0, y0 + high / 2, -0.06)
    small(f, () => { if (above === 'brick') for (let y = y0 + 0.16; y < top; y += 0.16) { f.box(w, 0.012, 0.008, DARK, 0, y, 0.022); const o = round(y / 0.16) % 2 ? 0.17 : 0; for (let x = -h + o + 0.05; x < h; x += 0.34) f.box(0.01, 0.15, 0.008, DARK, x, y + 0.08, 0.022) } else if (above === 'tile') { for (let y = y0 + 0.2; y < top; y += 0.2) f.box(w, 0.012, 0.008, WHITE, 0, y, 0.022); for (let x = -h + 0.1; x < h; x += 0.2) f.box(0.012, high, 0.008, WHITE, x, y0 + high / 2, 0.022) } else for (let x = -h + 0.07; x < h; x += above === 'tin' ? 0.11 : 0.19) f.box(above === 'tin' ? 0.04 : 0.016, high, above === 'tin' ? 0.03 : 0.012, above === 'tin' ? [0x8f9fa6, 0xc4d2d6] : DARK, x, y0 + high / 2, 0.026) })
    f.box(w - 0.5, 0.7, 0.1, DARK, -0.12, 3.3, 0.1); f.sign({ t: name, at: [-0.12, 3.3, 0.158], w: w - 0.62, h: 0.58, bg: pick(['#fff2d0', bg, '#fff2d0', '#f4c84a'], n), fg: pick([bg, '#fff2d0', '#2a2226', '#7a1f1a'], n), dots: 170 }); small(f, () => { for (const s of pm) f.tube([[-0.12 + s * w * 0.28, 3.72, 0.06], [-0.12 + s * w * 0.28, 3.86, 0.26], [-0.12 + s * w * 0.28, 3.76, 0.36]], 0.012, INK) }); for (const s of pm) f.cone(0.07, 0.1, INK, -0.12 + s * w * 0.28, 3.74, 0.38, 0.5)
    // a lit box that sticks out, to be read from along the lane
    const lit = pick([['#e8402c', '#fff6dc'], ['#fff6dc', '#1f4a34'], ['#ffd24a', '#7a1f1a'], ['#2a6ab0', '#ffffff']], n * 3 + 1); f.box(0.16, 1.16, 0.46, INK, h - 0.16, 4.06, 0.34); for (const s of pm) f.sign({ t: food, down: true, at: [h - 0.16 + s * 0.083, 4.06, 0.34], ry: s * H, w: 0.4, h: 1.08, bg: lit[0], fg: lit[1], dots: 160 })
    // what hums and drips up there: a cooler with its fan, a duct from the grill, a cable
    f.at(-h + 0.5, 4.2, 0.24, () => { f.box(0.74, 0.5, 0.32, [0xc8c8c0, 0xf0f0ea], 0, 0, 0); f.ring(0.19, 0.012, STEEL, -0.12, 0, 0.165); small(f, () => { for (let k = 0; k < 4; k++) f.box(0.34, 0.01, 0.01, STEEL, -0.12, 0, 0.165, 0, 0, k * PI / 4) }); f.box(0.8, 0.04, 0.36, STEEL, 0, -0.28, 0) }); f.tube([[-h + 0.92, 4.0, 0.12], [-h + 1.0, 3.72, 0.08], [-h + 1.0, 2.9, 0.08]], 0.02, WHITE)
    if (extra === 'grill') f.tube([[-h + 0.52, 2.9, 0.2], [-h + 0.2, 3.3, 0.24], [-h + 0.12, 3.9, 0.26], [-h + 0.12, top - 0.3, 0.26], [-h + 0.12, top - 0.22, 0.55]], 0.1, STEEL)
  }

  // a crate table on the pavement, two stools
  const table = (f, x, z, k) => { const c = [[0xd8a01c, 0xffd860], [0xb8262a, 0xf06a5a], [0x2a5a9a, 0x6a9ad8]][k % 3]; f.shade(0.5, x, z); crate(f, x, 0, z, c); crate(f, x, 0.29, z, c); f.box(0.66, 0.035, 0.56, PALE, x, 0.6, z); mug(f, x - 0.17, 0.62, z + 0.05); mug(f, x + 0.19, 0.62, z - 0.1); dish(f, x, 0.62, z + 0.06, k); for (const s of pm) stool(f, x + s * 0.58, z, pick([RED, [0x2f6a4a, 0x5a9a78], [0xd8a01c, 0xffd860]], k)) }
  const barrel = (f, x, z, k) => { f.shade(0.45, x, z); f.lathe([[0.25, 0], [0.31, 0.24], [0.32, 0.45], [0.31, 0.66], [0.25, 0.9]], WOOD, x, 0, z); for (const y of [0.14, 0.45, 0.76]) f.rod(0.325 - Math.abs(y - 0.45) * 0.13, 0.325 - Math.abs(y - 0.45) * 0.13, 0.05, STEEL, x, y, z); f.rod(0.36, 0.36, 0.04, PALE, x, 0.93, z); mug(f, x - 0.12, 0.95, z + 0.08); mug(f, x + 0.14, 0.95, z); dish(f, x, 0.95, z - 0.16, k) }

  // bay 1: the way through, beside the pier
  function passage (f, w, top) {
    const h = w / 2; f.box(w, 0.06, 2 * DEEP, [0x8a8680, 0xb4b0a8], 0, 0.03, 0); small(f, () => row(9, (i, a) => f.box(w, 0.006, 0.012, STEEL, 0, 0.063, a * 0.42))); f.box(w, top - 2.75, 2 * DEEP - 0.1, [0x5a5650, 0x8a867e], 0, (top + 2.75) / 2, 0); small(f, () => row(12, (i, a) => f.box(0.03, 0.02, 2 * DEEP - 0.12, [0xc8c4ba, 0xe8e4da], a * w / 12, 2.735, 0)))
    glow(f, () => { for (const z of [-1.1, 0, 1.1]) f.box(0.08, 0.05, 0.8, [0xf4f8ff, 0xffffff], -0.35, 2.7, z) })
    const posters = [['夏の盆踊り', '不忍池ほとり'], ['落語の夕べ', '毎週土曜 七時'], ['ふるさと列車', '海の見える駅へ'], ['大銭湯祭', '湯上がりに一杯'], ['昭和歌謡ショー', '場末座'], ['迷い猫', '名前はタマ']]; for (const s of pm) { f.box(0.05, 2.75, 2 * DEEP - 0.1, s > 0 ? BRICK : TIN, s * (h + 0.01), 1.38, 0); row(3, (i, a) => { const [t, sub] = posters[i + (s > 0 ? 3 : 0)]; f.sign({ kind: 'ad', t, sub, icon: pick(['🏮', '🎤', '🚃', '♨️', '🎶', '🐈'], i + (s > 0 ? 3 : 0)), at: [s * (h - 0.025), 1.55, a * 1.0], ry: -s * H, w: 0.62, h: 0.86, bg: pick(['#f4e4c0', '#f0c0b0', '#c8dcec', '#f8d878', '#e8d0e4', '#fffaf0'], i + (s > 0 ? 3 : 0)), fg: pick(['#a02a24', '#1f2f5a', '#1f4a34'], i), dim: true, dots: 130 }) }) }
    for (const s of pm) f.at(0, 0, s * (DEEP - 0.02), s > 0 ? 0 : PI, () => { // over either end its name, bulbs round it
      f.box(w, top - 2.6, 0.12, BRICK, 0, (top + 2.6) / 2, -0.04); f.box(w + 0.1, 0.86, 0.12, INK, 0, 3.24, 0.12); f.sign({ t: 'しのばず横丁', at: [0, 3.3, 0.184], w: w - 0.06, h: 0.42, bg: '#c8262a', fg: '#fff4d0', dots: 180 }); f.sign({ t: 'ガード下 のれん街', at: [0, 2.97, 0.184], w: w - 0.2, h: 0.17, bg: '#fff4d0', fg: '#c8262a', dots: 170 }); glow(f, () => { row(10, (i, a) => { for (const y of [2.84, 3.64]) f.ball(0.035, i % 2 ? 0xffe08a : 0xfff8e0, a * 0.185, y, 0.2) }) }); chochin(f, 0, 4.25, 0.36, '横丁', 0.34)
    })
    crate(f, h - 0.28, 0.06, -1.3, [0xd8a01c, 0xffd860]); crate(f, h - 0.28, 0.35, -1.3, [0xb8262a, 0xf06a5a]); crate(f, h - 0.28, 0.64, -1.3, [0xd8a01c, 0xffd860])
    f.at(h - 0.28, 0.93, -1.3, () => { const cat = [0xd8904a, 0xf4c48a]; f.egg(0.13, 0.09, 0.2, cat, 0, 0.09, 0); f.ball(0.08, cat, 0.02, 0.17, 0.17); for (const s of pm) f.cone(0.025, 0.05, cat, 0.02 + s * 0.045, 0.255, 0.17); f.tube([[0, 0.06, -0.18], [0.12, 0.05, -0.2], [0.16, 0.05, -0.04]], 0.022, cat) }) // it sleeps there
  }

  G.draw = (f, i) => {
    const [, , , w, high] = G.BAYS[i]; const top = high - 0.27; f.shade(w / 2 + 0.2, 0, 0, DEEP + 0.4);
    const slabs = (z0, z1) => { const n = round((z1 - z0) / 0.55); const m = round(w / 0.62); for (let j = 0; j < n; j++) for (let k = 0; k < m; k++) f.box(w / m - 0.014, 0.05, (z1 - z0) / n - 0.014, pick([[0x9a958c, 0xc8c2b6], [0x908b82, 0xbeb8ac], [0xa39e94, 0xd0cabe]], j * 5 + k * 2 + i), (k - (m - 1) / 2) * w / m, 0.0, z0 + (j + 0.5) * (z1 - z0) / n) }; slabs(DEEP, DEEP + (i ? 2 : 1.15)); if (i) slabs(-DEEP - 2.2, -DEEP); if (i === 1) return passage(f, w, top)
    const k = i ? i - 1 : 0; const face = (s, n) => f.at(0, 0, s * DEEP, s > 0 ? 0 : PI, () => bar(f, n, w, top)); face(-1, k * 2); face(1, k * 2 + 1); f.box(w, top, 0.1, DARK, 0, top / 2, 0)
    // brick where the row ends, with something painted on it
    const end = i === 0 ? -1 : i === 4 ? 1 : 0; if (end) { f.box(0.12, top, 2 * DEEP - 0.1, BRICK, end * (w / 2 + 0.03), top / 2, 0); small(f, () => { for (let y = 0.2; y < top; y += 0.2) f.box(0.01, 0.014, 2 * DEEP - 0.12, DARK, end * (w / 2 + 0.094), y, 0) }); f.sign({ kind: 'ad', t: end < 0 ? 'しのばず横丁' : 'のれん街', sub: end < 0 ? '池のほとりの八軒' : 'ガード下 八軒', icon: '🏮', at: [end * (w / 2 + 0.105), 3.2, 0], ry: end * H, w: 2.6, h: 1.5, bg: '#c8262a', fg: '#fff4d0', dots: 110 }); f.at(end * (w / 2 + 0.42), 0, 0.7, end * H, () => { f.box(0.9, 1.8, 0.56, [0xd8e4ea, 0xffffff], 0, 0.9, 0); glow(f, () => f.box(0.76, 0.86, 0.02, [0xc8e8ff, 0xffffff], 0, 1.24, 0.285)); for (let q = 0; q < 12; q++) f.rod(0.04, 0.04, 0.17, pick([RED, [0x2a6ab0, 0x8ac4f0], [0x3f8a4a, 0x9ad070], BEER], q), -0.26 + (q % 4) * 0.175, 0.95 + Math.floor(q / 4) * 0.27, 0.31); f.box(0.5, 0.16, 0.03, INK, 0, 0.42, 0.285) }) }
    if (i === 0) { // to the pond a rail with a board on it, stools before it
      f.box(w - 0.3, 0.06, 0.3, PALE, 0, 1.0, DEEP + 0.92); row(5, (j, a) => f.box(0.06, 1.0, 0.06, DARK, a * (w - 0.4) / 4, 0.5, DEEP + 1.0)); for (const y of [0.3, 0.62]) f.box(w - 0.3, 0.04, 0.04, DARK, 0, y, DEEP + 1.0); for (const [x] of G.POND) stool(f, x, DEEP + 0.45, [0x2f6a4a, 0x5a9a78], 0.6); mug(f, -1.1, 1.03, DEEP + 0.9); mug(f, 0.45, 1.03, DEEP + 0.9); dish(f, -0.4, 1.03, DEEP + 0.9, 3)
    } else { if (k === 2) barrel(f, -0.1, -DEEP - 1.25, 1); else table(f, 0, -DEEP - 1.45, k); if (k === 3) barrel(f, 0.2, DEEP + 1.2, 2) }
    f.tube(row(7, (j, a) => [a * w / 6, 2.5 - 0.1 * cos(a * PI / 6), -DEEP - 0.95]), 0.008, INK); row(4, (j, a) => chochin(f, a * w / 4, 2.32, -DEEP - 0.95, '', 0.1, j % 2 ? [0xf0d8a8, 0xfff4d8] : undefined)) // small lanterns along the street
  }

  // ----- where one sits: [bay, x, z, which way one looks (0: to the street), what one does] -----
  G.POND = [[-1.2], [-0.4], [0.4], [1.2]]
  G.SEATS = [
    ...G.POND.map(([x]) => [0, x, DEEP + 0.45, PI, '坐到池边吧台', '坐在上野高架下的池边吧台喝汽水、看不忍池', 'soda', 0.6]),
    ...[-1.24, -0.62, 0, 0.62, 1.24].map((x) => [0, x, -(DEEP - 0.24), PI, '坐到吧台前', '坐在上野高架下的烤串店吧台前吃烤串', 'yakitori', 0.42]), // (looking in)
    ...[-0.62, 0, 0.62].map((x) => [2, x, -(DEEP - 0.24), PI, '坐到吧台前', '坐在上野高架下的小酒馆里喝炖煮', 'noodles', 0.42]), ...[-0.62, 0, 0.62].map((x) => [3, x, DEEP - 0.24, 0, '坐到吧台前', '坐在上野高架下的煎饺店里吃煎饺', 'baozi', 0.42]),
    ...[2, 4].flatMap((b) => pm.map((s) => [b, s * 0.58, -DEEP - 1.45, s * H, '坐到啤酒箱桌边', '坐在上野高架下的啤酒箱桌边喝汽水、听头顶的车开过', 'soda', 0.42]))
  ]
  G.USES = [
    [0, 1.38, -DEEP - 0.95, '吃烤鸡串', '在上野高架下的烤架前吃刚烤好的鸡肉串', 'tea', 'yakitori', 9, ['炭火滋啦一声，酱汁滴下去冒起白烟。', '老板多给了一串葱段的，说是送的。', '头顶有车开过，杯子轻轻地抖。']],
    [3, -0.1, -DEEP - 0.6, '靠着柜台站一会儿', '在上野高架下的立饮店靠着柜台喝汽水', 'tea', 'soda', 9, ['站着喝，反而聊得更久。', '旁边的大叔把花生推过来一半。', '柜台被胳膊肘磨得发亮。']],
    [2, 0.9, DEEP + 0.6, '挑关东煮', '在上野高架下的关东煮店挑萝卜和鸡蛋', 'tea', 'noodles', 9, ['萝卜炖得一夹就断。', '汤里加了一点柚子皮，喝完鼻尖都冒汗。', '最后一个竹轮，刚好是我的。']],
    [1, 0.1, -1.0, '摸摸睡着的猫', '在上野高架下的过道里摸一只睡在啤酒箱上的猫', 'pick', '', 6, ['它没睁眼，把肚皮翻过来一点。', '海报上写着“走失的猫，名叫玉”。……是它吗？', '呼噜声比头顶的车还响。']]
  ]
  return G
})()
if (typeof module !== 'undefined') module.exports = Gado; else window.Gado = Gado
