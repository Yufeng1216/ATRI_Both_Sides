// Two places to eat and stroll that everybody knows. In Tokyo, by Ginza, right beside the expressway: the red brick arches of the old railway
// (Yurakucho, 1910), a small bar in every one of them, red lanterns, smoke from the grill, beer crates for tables. In Kyoto, by the river: a
// covered market street such as the one Tamako's family sells rice cakes in, a roof of coloured panes, ten small shops facing each other.
// Every name on them is made up. Node knows from here where one sits and what one does there (../seats.js, ../uses.js).
'use strict'
const Arches = (() => {
  const { PI, sin, cos, max } = Math; const H = PI / 2; const pm = [1, -1]; const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i - (n - 1) / 2)); const A = {}
  const node = typeof module !== 'undefined'; const M = () => (node ? require('./tokyo_map') : window.TokyoMap)
  A.tokyo = () => { const [x, z] = M().put(M().no.ginza, [-26.5, -20]); return [x, z, 2.36] }; A.kyoto = () => [-31.2, -48.1, 2.36]
  // whether a spot on Kyoto's flat map lies under the market's roof: no tree grows there
  A.under = (x, z, more = 0.9) => { const [cx, cz, a] = A.kyoto(); const u = (x - cx) * cos(a) - (z - cz) * sin(a); const v = (x - cx) * sin(a) + (z - cz) * cos(a); return Math.abs(u) < 6.7 + more && Math.abs(v) < 2.75 + more }
  const BRICK = [0x7a3226, 0xb8604a]; const DEEP = [0x5a241c, 0x8a4234]; const WOOD = [0x5a3a28, 0x8a6044]; const PALE = [0xb88a5a, 0xe4c08c]; const INK = 0x2a2226; const RED = [0xb8202c, 0xf0604a]; const WHITE = [0xe8e2d6, 0xffffff]; const STEEL = [0x5a626c, 0x98a2ae]
  const glow = (f, fn) => f.as('glow', fn); const small = (f, fn) => f.as('small', fn); const pick = (l, i) => l[i % l.length]
  const chochin = (f, x, y, z, t, r = 0.17, c = [0xd8261e, 0xff7a50]) => { glow(f, () => f.egg(r, r * 1.35, r, c, x, y, z)); for (const s of pm) f.rod(r * 0.55, r * 0.55, 0.05, INK, x, y + s * r * 1.3, z); small(f, () => { for (const k of [-0.5, 0, 0.5]) f.ring(r * Math.sqrt(1 - k * k) * 1.01, 0.006, INK, x, y + k * r * 1.35, z, H) }); if (t) f.sign({ t, down: true, at: [x, y, z + r + 0.006], w: r * 1.05, h: r * 1.9, bg: null, fg: c[0] > 0xe00000 ? '#a02a24' : '#ffffff', dots: 150 }) }
  const noren = (f, x, y, z, w, t, bg) => { f.rod(0.016, 0.016, w + 0.12, PALE, x, y, z, 0, 0, H); for (let i = 0; i < 4; i++) f.box(w / 4 - 0.015, 0.34, 0.015, bg, x + (i - 1.5) * w / 4, y - 0.18 - 0.012 * (i % 2), z); f.sign({ t, at: [x, y - 0.18, z + 0.013], w: w * 0.86, h: 0.26, bg: null, fg: '#ffffff', dim: true, dots: 150 }) }
  const stool = (f, x, z) => { f.rod(0.13, 0.13, 0.05, RED, x, 0.42, z); for (let k = 0; k < 4; k++) f.rod(0.012, 0.012, 0.42, STEEL, x + 0.09 * cos(k * H + 0.78), 0.21, z + 0.09 * sin(k * H + 0.78)) }
  const crate = (f, x, y, z, c) => { f.box(0.42, 0.28, 0.32, c, x, y + 0.14, z); small(f, () => { for (const s of pm) for (let i = 0; i < 3; i++) f.box(0.1, 0.09, 0.008, INK, x + (i - 1) * 0.13, y + 0.17, z + s * 0.161) }) }

  // ----- the arches: 9 wide, the wall at z = -0.1, bars behind it, the lane before it -----
  const BARS = [['鳥まる', 'やきとり', [0x2a3f7a, 0x4a68b0]], ['あかり', 'もつ煮', [0x8a2a24, 0xc04a3a]], ['つゆや', 'おでん', [0x2f5a44, 0x4f8a68]], ['ひと息', '立呑み', [0x6a3a6a, 0x9a5a96]]]
  const W = 9; const BAY = 2.16
  A.arches = (f) => {
    const r = 0.86; const spring = 1.35; const pts = [[-W / 2, 3.7], [-W / 2, 0]]; row(4, (i, a) => { const x = a * BAY; pts.push([x - r, 0], [x - r, spring]); for (let k = 1; k < 14; k++) { const w = PI - k * PI / 14; pts.push([x + r * cos(w), spring + r * sin(w)]) } pts.push([x + r, spring], [x + r, 0]) }); pts.push([W / 2, 0], [W / 2, 3.7]); f.plate(pts.reverse(), 0.3, BRICK, 0, 0, -0.1)
    f.box(W, 0.14, 0.5, [0xa89a88, 0xd8ccb8], 0, 3.2, -0.12); f.box(W + 0.1, 0.16, 2.3, DEEP, 0, 3.72, -1.05); f.box(W + 0.1, 0.5, 0.16, BRICK, 0, 4.03, 0.02); f.box(W + 0.16, 0.07, 0.24, [0xa89a88, 0xd8ccb8], 0, 4.31, 0.02); f.box(W, 3.7, 0.2, DEEP, 0, 1.85, -2.0); for (const s of pm) f.box(0.2, 3.7, 2, BRICK, s * (W / 2 - 0.1), 1.85, -1.05)
    small(f, () => { for (let y = 0.2; y < 3.6; y += 0.22) for (const s of pm) for (const x of [s * (W / 2 - 0.12)]) f.box(0.24, 0.008, 0.01, DEEP, x, y, 0.056); row(4, (i, a) => { for (let k = 0; k <= 12; k++) { const w = k * PI / 12; f.at(a * BAY + (r + 0.1) * cos(w), spring + (r + 0.1) * sin(w), 0.06, 0, () => f.box(0.05, 0.05, 0.02, [0xd8ccb8, 0xf0e6d4], 0, 0, 0, 0, 0, w)) } }) })
    // up there the rails, and wires over them
    for (const z of [-0.75, -1.35]) f.box(W, 0.06, 0.05, STEEL, 0, 3.9, z); row(18, (i, a) => f.box(0.14, 0.05, 1.0, WOOD, a * 0.5, 3.84, -1.05)); for (const x of [-3.6, 3.6]) { f.rod(0.05, 0.06, 1.7, STEEL, x, 4.6, -1.8); f.box(0.05, 0.05, 1.0, STEEL, x, 5.3, -1.35) } f.tube([[-W / 2, 5.2, -1.05], [0, 5.12, -1.05], [W / 2, 5.2, -1.05]], 0.012, INK)
    row(4, (i, a) => f.at(a * BAY, 0, 0, () => { // one bar
      const [name, food, c] = BARS[i]; f.box(1.72, 0.06, 1.8, WOOD, 0, 0.03, -1.1); glow(f, () => { for (const s of pm) f.box(0.08, 2.3, 1.7, [0x7a4a24, 0xb87a44], s * 0.9, 1.15, -1.1); f.box(1.75, 2.3, 0.06, [0x9a6230, 0xd09850], 0, 1.15, -1.86) }); f.box(1.75, 0.06, 1.7, WOOD, 0, 2.26, -1.1)
      f.box(1.5, 0.78, 0.3, WOOD, 0, 0.42, -0.98); f.box(1.6, 0.06, 0.42, PALE, 0, 0.84, -0.94); f.box(1.5, 0.05, 0.16, WOOD, 0, 1.5, -1.74); row(9, (k, b) => { const q = pick([[0x3a6a3a, 0x7ab07a], [0x7a4a2a, 0xc08a5a], [0xe8e2d6, 0xffffff], [0x2a4a7a, 0x6a9ad0]], k + i); f.rod(0.035, 0.045, 0.22, q, b * 0.16, 1.64, -1.74); f.rod(0.014, 0.02, 0.08, q, b * 0.16, 1.79, -1.74) })
      for (let k = 0; k < 6; k++) f.sign({ t: pick(['ねぎま', '枝豆', '煮込み', '生ビール', '冷奴', '玉子焼', '熱燗', 'つくね'], k + i * 2), down: true, at: [-0.62 + k * 0.25, 2.0, -1.82], w: 0.13, h: 0.4, bg: '#fff4d8', fg: '#7a1f1a', dots: 130 }); glow(f, () => { f.ball(0.09, [0xffc060, 0xffe8b0], -0.45, 1.95, -0.9); f.ball(0.09, [0xffc060, 0xffe8b0], 0.45, 1.95, -0.9) })
      for (const x of [-0.5, 0, 0.5]) { f.rod(0.05, 0.045, 0.13, [0xe8a83a, 0xffdc7a], x + 0.1, 0.94, -0.9); f.egg(0.05, 0.03, 0.05, WHITE, x + 0.1, 1.01, -0.9); f.rod(0.09, 0.07, 0.02, WHITE, x - 0.12, 0.88, -0.88); for (let k = 0; k < 2; k++) f.box(0.02, 0.02, 0.17, [0x8a4a2a, 0xc07a4a], x - 0.14 + k * 0.045, 0.905, -0.88) } for (const x of [-0.5, 0, 0.5]) stool(f, x, -0.52)
      noren(f, 0, 1.98, 0.02, 1.3, name, c); for (const s of pm) chochin(f, s * 0.98, 1.62, 0.24, s > 0 ? food : '酒', 0.16, s > 0 ? undefined : [0xf0e0c0, 0xfff8e8]); f.sign({ t: food, at: [0, 2.72, 0.09], w: 1.2, h: 0.3, bg: pick(['#1f2f5a', '#7a1f1a', '#1f4a34', '#4a2a4a'], i), fg: '#ffe8b8', dim: true, dots: 160 })
    }))
    // the lane: crates for tables, a grill, bicycles are elsewhere
    for (const [x, z, c] of [[-3.1, 1.15, [0xd8a01c, 0xffd860]], [1.2, 1.2, [0xb8262a, 0xf06a5a]]]) { crate(f, x, 0, z, c); crate(f, x, 0.29, z, c); f.box(0.62, 0.035, 0.5, PALE, x, 0.6, z); for (const s of pm) { f.rod(0.045, 0.04, 0.12, [0xe8a83a, 0xffdc7a], x + s * 0.15, 0.68, z); f.egg(0.045, 0.026, 0.045, WHITE, x + s * 0.15, 0.75, z) } for (const s of pm) stool(f, x + s * 0.55, z) }
    f.at(-1.08, 0, 0.42, () => { f.box(0.5, 0.62, 0.3, STEEL, 0, 0.31, 0); f.box(0.52, 0.05, 0.32, INK, 0, 0.64, 0); glow(f, () => f.box(0.42, 0.02, 0.2, [0xff5a1e, 0xffa040], 0, 0.67, 0)); row(5, (k, b) => { f.box(0.014, 0.014, 0.34, PALE, b * 0.085, 0.71, 0); for (let m = 0; m < 3; m++) f.ball(0.026, [0x8a4a2a, 0xc88a54], b * 0.085, 0.715, -0.08 + m * 0.07) }) })
    row(9, (k, b) => chochin(f, b * 0.98, 3.02, 0.62, '', 0.12, k % 2 ? [0xf0e0c0, 0xfff8e8] : undefined)); f.tube(row(9, (k, b) => [b * 0.98, 3.2, 0.62]), 0.01, INK); for (const s of pm) f.tube([[s * 4.3, 3.35, 0.05], [s * 4.3, 3.22, 0.62]], 0.016, INK); f.sign({ t: 'れんが横丁', at: [0, 3.46, 0.09], w: 2.6, h: 0.42, bg: '#b8202c', fg: '#fff4d8', dim: true, dots: 170 })
  }
  A.SIT = [[-3.65, 1.15, 1], [-2.55, 1.15, -1], [0.65, 1.2, 1], [1.75, 1.2, -1]] // the crates: [x, z, which way the table is]
  A.STOOL = row(4, (i, a) => [-0.5, 0.5].map((x) => [a * BAY + x, -0.52])).flat()

  // ----- the market street: 13 long (x), a lane of 2.3, shops on both sides (z) -----
  const SHOPS = [
    ['うさぎや', '餅', '#c8485a', 'mochi'], ['さかな源', '鮮魚', '#2a6a9a', 'fish'], ['肉のまつ', 'コロッケ', '#b8302a', 'meat'], ['きぬ', '豆腐', '#4a8a7a', 'tofu'], ['はなこと', '花', '#d8729a', 'flower'],
    ['月と針', 'レコード喫茶', '#4a3a6a', 'cafe'], ['葉月園', 'お茶', '#3f7a3a', 'tea'], ['ひだまり', '古本', '#8a5a34', 'book'], ['こま屋', 'おもちゃ', '#d88a2a', 'toy'], ['つき湯', '銭湯', '#2a4a8a', 'bath']
  ]
  const L = 13; const WIDE = 2.44
  const GOODS = {
    mochi: (f) => { for (let k = 0; k < 12; k++) { const x = -0.75 + (k % 6) * 0.3; const z = 0.12 - Math.floor(k / 6) * 0.22; f.box(0.22, 0.02, 0.18, PALE, x, 0.71, z); for (const s of pm) f.egg(0.055, 0.045, 0.055, pick([WHITE, [0xf4a8bc, 0xffdce6], [0x9ac07a, 0xd0e8a8]], k), x + s * 0.05, 0.75, z) } f.lathe([[0.16, 0], [0.24, 0.3], [0.2, 0.34], [0.14, 0.2]], PALE, 0.82, 0, 0.3); f.rod(0.03, 0.03, 0.7, WOOD, 0.82, 0.55, 0.3, 0.4) },
    fish: (f) => { f.box(1.9, 0.05, 0.5, [0xb8dcec, 0xeef8ff], 0, 0.71, 0.02); for (let k = 0; k < 9; k++) { const c = pick([[0x6a8aa8, 0xc0d8e8], [0xd8604a, 0xf8a890], [0x8a9a8a, 0xd0dcd0]], k); f.egg(0.13, 0.03, 0.045, c, -0.75 + k * 0.19, 0.755, 0.1 - (k % 2) * 0.2, 0, 0.5); } f.ball(0.09, RED, 0.85, 0.8, -0.1) },
    meat: (f) => { for (let k = 0; k < 10; k++) f.egg(0.075, 0.035, 0.06, [0xb8702a, 0xeab060], -0.75 + (k % 5) * 0.2, 0.75, 0.12 - Math.floor(k / 5) * 0.2); f.box(0.6, 0.3, 0.4, [0xc8e4ee, 0xf4fcff], 0.6, 0.86, 0); for (let k = 0; k < 3; k++) f.egg(0.08, 0.04, 0.09, [0xc84a4a, 0xf09a90], 0.42 + k * 0.18, 0.78, 0.05) },
    tofu: (f) => { for (const x of [-0.5, 0.35]) { f.box(0.7, 0.24, 0.44, STEEL, x, 0.78, 0); f.box(0.64, 0.02, 0.38, [0x8ac4d8, 0xd0f0fa], x, 0.89, 0); for (let k = 0; k < 6; k++) f.box(0.14, 0.09, 0.11, WHITE, x - 0.2 + (k % 3) * 0.2, 0.9, -0.09 + Math.floor(k / 3) * 0.18) } },
    flower: (f) => { for (let k = 0; k < 8; k++) { const x = -0.8 + (k % 4) * 0.53; const z = 0.28 - Math.floor(k / 4) * 0.36; const y = Math.floor(k / 4) * 0.36; f.rod(0.11, 0.09, 0.26, STEEL, x, y + 0.13, z); for (let m = 0; m < 9; m++) { const a = m * 2.4; f.ball(0.05, pick([[0xf26a92, 0xffc0d4], [0xffd84a, 0xfff0a0], [0xf4f4f4, 0xffffff], [0x9a7ae0, 0xd4c4ff], RED], k), x + 0.11 * cos(a) * (m / 9 + 0.2), y + 0.42 + 0.04 * (m % 3), z + 0.11 * sin(a) * (m / 9 + 0.2)) } } },
    cafe: (f) => { f.box(0.5, 0.3, 0.4, WOOD, -0.6, 0.84, 0); f.rod(0.15, 0.15, 0.02, INK, -0.6, 1.0, 0); f.rod(0.05, 0.05, 0.025, RED, -0.6, 1.005, 0); f.lathe([[0.03, 0], [0.06, 0.12], [0.2, 0.34]], [0xc88d22, 0xffe28c], -0.42, 1.02, -0.1, -0.7); for (let k = 0; k < 7; k++) f.box(0.03, 0.3, 0.3, pick([RED, [0x2a6ab0, 0x8ac4f0], [0xe0a030, 0xffe08a], INK], k), 0.1 + k * 0.045, 0.86, 0); for (const x of [0.6, 0.82]) { f.rod(0.05, 0.04, 0.08, WHITE, x, 0.74, 0.1) } },
    tea: (f) => { for (let k = 0; k < 6; k++) { f.rod(0.11, 0.11, 0.28, pick([[0x3f7a3a, 0x7ab86a], [0x8a5a34, 0xc8925a], RED], k), -0.78 + k * 0.3, 0.84, -0.05); f.rod(0.115, 0.115, 0.04, INK, -0.78 + k * 0.3, 1.0, -0.05) } },
    book: (f) => { for (let s = 0; s < 2; s++) for (let k = 0; k < 24; k++) f.box(0.06, 0.2 + (k * 7 % 4) * 0.02, 0.16, pick([RED, [0x2a4a7a, 0x6a9ad0], [0x3f7a3a, 0x8ac07a], [0xd8b070, 0xf4dca8], [0x5a3a5a, 0x9a7a9a]], k * 3 + s), -0.82 + k * 0.071, 0.8 + s * 0.27, 0.1 - s * 0.16) },
    toy: (f) => { for (let k = 0; k < 6; k++) { const x = -0.75 + k * 0.3; if (k % 3 === 0) { f.cone(0.08, 0.13, RED, x, 0.78, 0, PI); f.rod(0.012, 0.012, 0.09, PALE, x, 0.87, 0) } else if (k % 3 === 1) { f.ball(0.09, WHITE, x, 0.79, 0); f.ball(0.065, WHITE, x, 0.91, 0.02); for (const s of pm) f.egg(0.018, 0.07, 0.02, WHITE, x + s * 0.03, 1.0, 0.02) } else f.box(0.15, 0.1, 0.1, pick([[0x2a6ab0, 0x8ac4f0], [0xe0a030, 0xffe08a]], k), x, 0.76, 0) } },
    bath: () => {}
  }
  function shop (f, [name, what, bg, kind], n) { // its front at z = 0, 1.35 deep behind it
    const w = WIDE; const wall = pick([[0xe8d8bc, 0xfff6e4], [0xd8e4e4, 0xf6ffff], [0xf0dcd4, 0xfff4ee]], n); f.box(w, 2.75, 0.08, wall, 0, 1.38, -1.35); for (const s of pm) f.box(0.02, 2.0, 1.2, wall, s * (w / 2 - 0.09), 1.0, -0.72); for (const s of pm) f.box(0.08, 2.75, 1.35, WOOD, s * (w / 2 - 0.04), 1.38, -0.68); f.box(w, 0.08, 1.35, WOOD, 0, 2.1, -0.68); f.box(w, 0.72, 0.1, pick([[0x7a5a44, 0xb08a68], [0x6a6a70, 0x9a9aa2], [0x8a7a5a, 0xc0ac84]], n), 0, 2.45, 0.0); f.sign({ t: name, at: [-0.28, 2.46, 0.055], w: 1.5, h: 0.46, bg, fg: '#ffffff', dim: true, dots: 170 }); f.sign({ t: what, at: [0.86, 2.46, 0.055], w: what.length > 3 ? 0.62 : 0.5, h: 0.3, bg: '#fff6e0', fg: bg, dim: true, dots: 170 })
    glow(f, () => f.box(w - 0.5, 0.05, 0.14, [0xffe0a0, 0xfff6dc], 0, 2.02, -0.5)); for (let i = 0; i < 9; i++) f.box(w / 9, 0.03, 0.46, i % 2 ? WHITE : [parseInt(bg.slice(1), 16), parseInt(bg.slice(1), 16) + 0x181818], (i - 4) * w / 9, 2.02, 0.2, 0.32)
    if (kind === 'bath') { f.box(w - 0.2, 0.1, 0.5, [0x8a8a90, 0xc0c0c8], 0, 0.05, -0.3); for (const s of pm) { f.box(0.9, 1.7, 0.05, WOOD, s * 0.52, 0.95, -0.6); f.box(0.74, 1.2, 0.02, [0xf0e4c8, 0xfffaf0], s * 0.52, 1.15, -0.57); noren(f, s * 0.52, 1.86, -0.4, 0.86, s > 0 ? '女' : '男', s > 0 ? [0xb8303a, 0xe8606a] : [0x2a4a8a, 0x5a7ac0]) } return }
    f.box(w - 0.3, 0.66, 0.6, WOOD, 0, 0.33, -0.2); f.box(w - 0.2, 0.04, 0.68, PALE, 0, 0.68, -0.18); f.at(0, 0, -0.2, () => GOODS[kind](f)); for (let k = 0; k < 3; k++) f.sign({ t: pick(['本日のおすすめ', '焼きたて', '手づくり', '旬', '一個八十円', '大安売り'], n * 3 + k), down: k !== 1, at: [-0.7 + k * 0.7, 1.55, -1.3], w: k === 1 ? 0.5 : 0.16, h: k === 1 ? 0.16 : 0.5, bg: pick(['#fff4d8', '#ffe08a', '#ffd8e2'], k), fg: '#a02a24', dots: 130 }); f.box(w - 0.4, 0.05, 0.2, WOOD, 0, 1.2, -1.2); row(7, (k, b) => f.box(0.16, 0.18, 0.13, pick([RED, PALE, [0x4a8a7a, 0x8ac8b8], [0xe0a030, 0xffe08a]], k + n), b * 0.28, 1.32, -1.2))
  }
  A.market = (f) => {
    f.box(L, 0.16, 5.3, [0xc8b8a4, 0xe8dcc8], 0, 0.06, 0); small(f, () => row(26, (i, a) => f.box(0.24, 0.006, 2.4, i % 2 ? [0xd89a8a, 0xecc0b0] : [0xe0d0b8, 0xf4e8d4], a * 0.5, 0.144, 0)))
    row(5, (i, a) => { f.at(a * (WIDE + 0.06), 0, -1.25, 0, () => shop(f, SHOPS[i], i)); f.at(a * (WIDE + 0.06), 0, 1.25, PI, () => shop(f, SHOPS[9 - i], i + 5)) })
    // the roof: ribs and panes in the colours of rice cakes, light falls through it
    const R = 1.62; const Y = 2.95; for (let i = 0; i <= 10; i++) { const x = -L / 2 + i * L / 10; f.tube(row(13, (k) => { const w = k * PI / 12; return [x, Y + 0.85 * sin(w), R * cos(w)] }), 0.045, STEEL); for (const s of pm) f.box(0.08, 0.3, 0.08, STEEL, x, Y - 0.12, s * R) } for (const s of pm) f.box(L, 0.1, 0.1, STEEL, 0, Y, s * R); f.box(L, 0.06, 0.08, STEEL, 0, Y + 0.86, 0)
    const PANE = [0xffd8e2, 0xfff0c0, 0xd4f0d4, 0xcfe6ff, 0xffe0c4]; f.as('glass', () => { for (let i = 0; i < 10; i++) for (let k = 0; k < 6; k++) { const w0 = k * PI / 6; const w1 = (k + 1) * PI / 6; const y0 = 0.85 * sin(w0); const y1 = 0.85 * sin(w1); const z0 = R * cos(w0); const z1 = R * cos(w1); f.box(L / 10 - 0.1, 0.02, Math.hypot(y1 - y0, z1 - z0), PANE[(i + k) % 5], -L / 2 + (i + 0.5) * L / 10, Y + (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(y1 - y0, z0 - z1)) } })
    row(6, (i, a) => { const x = a * 2.1; f.rod(0.008, 0.008, 0.4, INK, x, Y + 0.6, 0); glow(f, () => { f.egg(0.17, 0.15, 0.17, [0xfff0d8, 0xffffff], x, Y + 0.3, 0); for (const s of pm) f.egg(0.035, 0.12, 0.03, [0xfff0d8, 0xffffff], x + s * 0.06, Y + 0.48, 0) }) }); row(5, (i, a) => { for (const q of [0, 1]) f.sign({ t: pick(['餅', '魚', '湯', '花', '茶'], i), at: [a * 2.1, Y + 0.12, q ? -0.012 : 0.012], ry: q * PI, w: 0.42, h: 0.42, bg: pick(['#c8485a', '#2a6a9a', '#2a4a8a', '#d8729a', '#3f7a3a'], i), fg: '#ffffff', dots: 150 }) })
    for (const s of pm) f.at(s * (L / 2 + 0.08), 0, 0, s * H, () => { // the gate at either end
      for (const q of pm) f.rod(0.08, 0.1, 3.1, [0xb8303a, 0xe8707a], q * 1.45, 1.55, 0); f.plate([[-1.75, 0], [1.75, 0], [1.75, 0.55], ...row(9, (k) => [1.4 - k * 0.35, 0.62 + 0.42 * sin((k + 0.5) * PI / 9)]), [-1.75, 0.55]], 0.12, [0xf4e4cc, 0xfffaf0], 0, 2.98, 0); f.sign({ t: 'つきみ通り商店街', at: [0, 3.3, 0.095], w: 2.9, h: 0.44, fg: '#c8303a', dim: true, dots: 180 })
      f.at(0, 3.78, 0.1, () => { f.egg(0.2, 0.17, 0.06, WHITE, 0, 0, 0); for (const q of pm) { f.egg(0.045, 0.16, 0.03, WHITE, q * 0.08, 0.23, 0); f.ball(0.02, INK, q * 0.07, 0.02, 0.055); f.egg(0.03, 0.018, 0.01, [0xf4a8bc, 0xffdce6], q * 0.12, -0.04, 0.05) } }); for (const q of pm) glow(f, () => f.ball(0.13, [0xfff0c8, 0xfffcee], q * 1.45, 3.22, 0.05))
    })
    f.at(5.0, 1.45, -1.02, () => { f.rod(0.012, 0.012, 0.3, PALE, 0, 0, 0, 0, 0, H); f.egg(0.13, 0.12, 0.12, WHITE, 0, 0.13, 0); f.ball(0.085, WHITE, 0.03, 0.27, 0.03); f.cone(0.025, 0.05, [0xe8a030, 0xffd070], 0.05, 0.27, 0.12, H); for (const q of pm) f.ball(0.012, INK, 0.03 + q * 0.035, 0.29, 0.1); f.egg(0.02, 0.05, 0.02, [0xf26a92, 0xffb8cc], 0.02, 0.37, 0.02) }) // a fat white bird that belongs to nobody
  }

  // ----- what one does there -----
  const T = (place, x, z) => [place, x, z]
  A.USES = {
    tokyo: [
      ['吃烤鸡串', '在れんが横丁的烤架前吃刚烤好的鸡肉串', -1.08, 0.95, 'tea', 'yakitori', 9, ['炭火滋啦一声，酱汁滴下去冒起白烟。', '老板多给了一串葱段的，说是送的。', '头顶电车开过，杯子轻轻地抖。']],
      ['喝一碗炖煮', '在れんが横丁的拱洞里喝热乎乎的炖煮', 1.08, 0.5, 'tea', 'noodles', 9, ['萝卜炖得一夹就断。', '汤里撒了好多葱花，喝完鼻尖都冒汗。']]
    ],
    kyoto: [
      ['买年糕', '在つきみ通り的うさぎや挑年糕', -5, -0.72, 'tea', 'sushi', 9, ['豆大福，咬开里面还是温的。', '老板娘说粉的那个是樱花味，绿的是艾草。', '一不小心吃了三个。']],
      ['吃可乐饼', '在つきみ通り的肉铺门口吃刚炸好的可乐饼', 0, -0.72, 'tea', 'burger', 8, ['咔嚓。烫，但是停不下来。', '“小心烫！”老板已经喊了一百遍。']],
      ['挑一张唱片', '在つきみ通り的唱片咖啡店听老唱片', 5, 0.72, 'wave', '', 9, ['针落下去，先是一阵沙沙声，然后是一把吉他。', '店主什么也没说，把音量调大了一点点。']],
      ['翻旧书', '在つきみ通り的旧书店翻书', 0, 0.72, 'read', 'book', 9, ['书里夹着一张三十年前的电车票。', '扉页上写着“送给健太”。不知道健太后来看了没有。']],
      ['跟白鸟打招呼', '在つきみ通り跟一只胖胖的白鸟打招呼', 5, -0.62, 'wave', '', 5, ['它斜眼看了你一下，挺了挺胸。', '它好像说了句什么。……不会吧。']]
    ]
  }
  return A
})()
if (typeof module !== 'undefined') module.exports = Arches; else window.Arches = Arches
