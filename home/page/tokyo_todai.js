// What one knows the University of Tokyo by: the red gate that a lord of Kaga built, the main gate of stone and iron, the avenue of
// ginkgo trees behind it, the clock tower of Yasuda Hall at its end (brick going up in ribs, 1925), a wing in the same brick with
// pointed arches. Only the landmarks, so none of it can be gone into; what one does there: TodaiPlay below.
/* global Icons, Shitamachi */
'use strict'
const Todai = (() => {
  const T = {}; const Q = Math.PI / 2; const pm = [-1, 1]; const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const BRICK = [0x7d4a3c, 0xb8806a]; const DEEP = [0x5c352c, 0x8e5c4b]; const STONE = [0xa59c8e, 0xd9d2c4]; const PALE = [0xc6beb0, 0xeee8dc]; const IRON = 0x2c3038; const PANE = [0x53708a, 0x9fc0d4]; const VERMILION = [0xa52a20, 0xdb4a35]; const TILE = [0x3d434c, 0x6b7480]; const GOLD = 0xe0b04a; const LEAF = [0xd99a1c, 0xffdc54]
  const small = (f, fn) => f.as('small', fn); const lit = (f, ...b) => f.as('glow', () => f.box(...b))
  // a pointed arch w wide and h high, as a flat shape
  const point = (w, h) => { const a = []; for (let i = 0; i <= 6; i++) { const t = i / 6; a.push([w / 2 * Math.cos(t * 1.15) / 1 * (1 - 0.12 * t), h - w * 0.75 + w * 0.75 * Math.sin(t * Q)]) } a[6][0] = 0; return [[w / 2, 0], ...a, ...a.slice(0, 6).reverse().map(([x, y]) => [-x, y]), [-w / 2, 0]] }
  const arch = (f, x, y, z, w, h, c = PANE, glow = false) => { f.plate(point(w + 0.1, h + 0.06), 0.05, STONE, x, y, z); const fn = () => f.plate(point(w, h), 0.05, c, x, y, z + 0.02); if (glow) f.as('room', fn); else fn(); small(f, () => { f.box(0.02, h * 0.92, 0.02, IRON, x, y + h * 0.46, z + 0.055); for (const k of [0.3, 0.56]) f.box(w * 0.94, 0.018, 0.02, IRON, x, y + h * k, z + 0.055) }) }
  const courses = (f, w, y0, y1, z, step = 0.16) => small(f, () => { for (let y = y0; y < y1; y += step) f.box(w, 0.012, 0.012, 0x6a3f33, 0, y, z) })

  // Yasuda Hall, looking to +z: a tower between two lower shoulders, ribs that run up past the roof, a clock, a porch with a deep arch
  T.yasuda = (f) => {
    f.box(6.6, 0.16, 5.0, PALE, 0, 0.06, 0); for (let i = 0; i < 4; i++) f.box(3.2 - i * 0.3, 0.1, 0.34, PALE, 0, 0.08 + i * 0.08, 2.62 - i * 0.22)
    // the round hall behind and the wings
    f.rod(2.3, 2.3, 3.3, BRICK, 0, 1.75, -0.9).rod(2.36, 2.36, 0.16, STONE, 0, 3.45, -0.9).rod(1.6, 2.2, 0.5, [0x5d7a70, 0x8fb0a2], 0, 3.75, -0.9); for (let i = 0; i < 11; i++) f.at(0, 0, -0.9, Q * 0.9 + i * 0.44, () => { arch(f, 0, 0.9, 2.27, 0.36, 1.7); f.box(0.12, 3.3, 0.14, DEEP, 0.44, 1.75, 2.26) })
    for (const s of pm) f.at(s * 2.05, 0, 0.75, () => {
      f.box(1.9, 3.5, 1.7, BRICK, 0, 1.85, 0); f.at(0, 0, 0.86, () => courses(f, 1.88, 0.3, 3.5, 0, 0.17)); f.box(1.96, 0.36, 1.76, STONE, 0, 0.3, 0).box(1.98, 0.12, 1.78, STONE, 0, 3.6, 0)
      for (const x of [-0.95, -0.32, 0.32, 0.95]) f.box(0.13, 3.86, 0.16, DEEP, x, 2.0, 0.9).box(0.15, 0.16, 0.2, STONE, x, 3.96, 0.9); for (const x of [-0.63, 0, 0.63]) { arch(f, x, 0.66, 0.86, 0.34, 1.0, PANE, true); arch(f, x, 2.0, 0.86, 0.34, 1.24, PANE, x === 0) }
      f.at(s * 0.95, 0, 0, s * Q, () => { for (const x of [-0.4, 0.4]) { arch(f, x, 0.66, 0.01, 0.34, 1.0); arch(f, x, 2.0, 0.01, 0.34, 1.24) } for (const x of [-0.8, 0, 0.8]) f.box(0.13, 3.8, 0.12, DEEP, x, 1.95, 0.02) })
    })
    // the tower: sixteen ribs, windows as tall as two floors between them, steps back at the top
    f.box(2.3, 6.9, 2.0, BRICK, 0, 3.5, 0.75); f.at(0, 0, 1.76, () => courses(f, 2.28, 2.6, 6.9, 0, 0.17)); for (const a of [0, Q, -Q, 2 * Q]) f.at(0, 0, 0.75, a, () => { const d = a % (2 * Q) ? 1.15 : 1; const w = a % (2 * Q) ? 1.9 : 2.2; row(5, (b) => { f.box(0.16, 7.5 - Math.abs(b) * 0.16, 0.2, DEEP, b * w / 4, 3.75, d + 0.06); f.box(0.18, 0.2, 0.24, STONE, b * w / 4, 7.55 - Math.abs(b) * 0.16 / 1, d + 0.06); f.cone(0.1, 0.24, STONE, b * w / 4, 7.76 - Math.abs(b) * 0.16, d + 0.06) }); row(4, (b) => { if (a !== 0) arch(f, b * w / 4, 0.8, d, 0.3, 1.5); arch(f, b * w / 4, 2.7, d, 0.3, 1.55, PANE, a === 0); arch(f, b * w / 4, 4.45, d, 0.3, a === 0 ? 0.7 : 1.5, PANE, a === 0) }); f.box(w + 0.1, 0.1, 0.12, STONE, 0, 4.36, d + 0.02).box(w + 0.1, 0.1, 0.12, STONE, 0, 6.86, d + 0.02) })
    f.box(1.9, 0.5, 1.6, BRICK, 0, 7.1, 0.75).box(2.0, 0.1, 1.7, STONE, 0, 7.38, 0.75).box(1.3, 0.36, 1.1, DEEP, 0, 7.6, 0.75).box(1.4, 0.08, 1.2, STONE, 0, 7.8, 0.75); f.rod(0.02, 0.03, 0.9, IRON, 0, 8.28, 0.75); f.ball(0.045, GOLD, 0, 8.74, 0.75)
    // the clock
    f.at(0, 5.95, 1.93, () => { f.box(1.12, 1.12, 0.1, DEEP, 0, 0, 0); f.ring(0.47, 0.05, STONE, 0, 0, 0.07); f.as('room', () => f.rod(0.46, 0.46, 0.04, [0xe8e0cc, 0xfffaf0], 0, 0, 0.05, Q)); for (let i = 0; i < 12; i++) f.turn(0, 0, 0.08, 0, 0, i * Q / 3, () => f.box(i % 3 ? 0.018 : 0.034, i % 3 ? 0.06 : 0.1, 0.01, IRON, 0, 0.38, 0)); f.turn(0, 0, 0.09, 0, 0, 0.9, () => f.box(0.036, 0.26, 0.012, IRON, 0, 0.11, 0)); f.turn(0, 0, 0.1, 0, 0, -1.05, () => f.box(0.026, 0.38, 0.012, IRON, 0, 0.16, 0)); f.ball(0.03, GOLD, 0, 0, 0.1) })
    // the porch: three arches one inside the other, doors of oak, two lamps
    f.box(2.5, 2.4, 0.7, BRICK, 0, 1.4, 1.98).box(2.62, 0.14, 0.8, STONE, 0, 2.62, 1.98); for (const s of pm) f.box(0.24, 2.9, 0.5, DEEP, s * 1.16, 1.5, 2.2).cone(0.17, 0.3, STONE, s * 1.16, 3.08, 2.2); for (const [i, w] of [1.7, 1.46, 1.22].entries()) f.plate(point(w, 2.16 - i * 0.1), 0.06, [PALE, STONE, 0x3a2a24][i], 0, 0.28, 2.32 + i * 0.012); f.as('room', () => f.plate(point(1.06, 1.94), 0.03, [0xd9a860, 0xffe6b4], 0, 0.28, 2.375)); for (const s of pm) { f.box(0.47, 1.34, 0.05, [0x5a3826, 0x8a5c40], s * 0.245, 0.97, 2.41); small(f, () => { for (const y of [0.62, 1.2]) f.box(0.32, 0.44, 0.02, 0x3f281c, s * 0.245, y, 2.44); f.ball(0.024, GOLD, s * 0.05, 0.92, 2.45) }) }
    for (const s of pm) f.at(s * 0.98, 1.72, 2.42, () => { f.box(0.03, 0.03, 0.16, IRON, 0, 0.1, -0.04); f.box(0.13, 0.2, 0.13, IRON, 0, -0.02, 0.04); lit(f, 0.1, 0.15, 0.14, 0xffe3ae, 0, -0.02, 0.04) })
    f.sign({ t: '大講堂', at: [0, 2.46, 2.34], w: 0.6, h: 0.17, bg: null, fg: '#3a2a24', dim: true })
  }

  // a paling of vermilion wood under tiles, and the gate with two guard houses under curled gables; it looks to +z
  function roof (f, w, d, y, high) { const a0 = high * Math.cos(0.56); const t0 = -a0 * Math.tan(0.56); const t1 = (d * 0.6 - a0 * Math.sin(0.56)) / Math.cos(0.56); const [mid, far] = [(t0 + t1) / 2, t1 - t0]; for (const s of pm) f.turn(0, y, 0, s * 0.56, 0, 0, () => { f.box(w, 0.1, far, TILE, 0, a0 - 0.05, s * mid); small(f, () => row(Math.round(w / 0.15), (a) => f.rod(0.032, 0.032, far, TILE, a * 0.15, a0 + 0.02, s * mid, Q))) }); f.box(w + 0.1, 0.2, 0.2, TILE, 0, y + high + 0.02, 0); for (const s of pm) { f.box(0.14, 0.36, 0.24, TILE, s * (w / 2 + 0.03), y + high + 0.1, 0); f.ring(0.07, 0.02, GOLD, s * (w / 2 + 0.11), y + high + 0.12, 0, 0, Q) } }
  T.akamon = (f) => {
    f.box(6.3, 0.1, 2.3, PALE, 0, 0.04, 0); for (const x of [-1.0, 1.0]) { f.box(0.34, 2.5, 0.34, VERMILION, x, 1.3, 0); f.box(0.4, 0.2, 0.4, GOLD, x, 0.2, 0); for (const z of pm) f.box(0.2, 2.2, 0.2, VERMILION, x, 1.15, z * 0.62) } f.box(3.3, 0.32, 0.36, VERMILION, 0, 2.5, 0).box(2.9, 0.16, 1.5, VERMILION, 0, 2.76, 0)
    for (const s of pm) f.at(s * 0.86, 0, -0.05, s * -1.12, () => { f.box(0.8, 2.2, 0.08, VERMILION, s * -0.4, 1.2, 0); small(f, () => { for (const y of [0.4, 1.2, 2.0]) { f.box(0.78, 0.07, 0.1, IRON, s * -0.4, y, 0); row(4, (a) => { for (const k of pm) f.ball(0.034, GOLD, s * -0.4 + a * 0.18, y, k * 0.055) }) } }) })
    row(3, (a) => { f.box(0.3, 0.24, 0.04, 0xffffff, a * 0.8, 2.5, 0.2); f.at(a * 0.8, 2.5, 0.225, () => { f.ball(0.03, IRON, 0, 0, 0); for (let i = 0; i < 5; i++) f.ball(0.03, IRON, 0.07 * Math.sin(i * 1.257), 0.07 * Math.cos(i * 1.257), 0) }) }) // the plum blossom of the Maeda
    row(13, (a) => { for (const s of pm) f.box(0.07, 0.07, 0.5, VERMILION, a * 0.27, 2.9, s * 0.86, s * 0.3) }); roof(f, 3.9, 2.5, 2.86, 0.72); for (const s of pm) f.at(s * 1.9, 3.3, 0, () => { f.box(0.06, 0.56, 1.0, VERMILION, 0, 0, 0); f.at(s * 0.05, 0.05, 0, s * Q, () => { f.star(0.13, GOLD, 0, 0, 0); f.box(0.7, 0.05, 0.03, GOLD, 0, -0.22, 0) }) })
    for (const s of pm) f.at(s * 2.3, 0, 0.1, () => { // where the guards sat
      f.box(1.5, 0.4, 1.5, STONE, 0, 0.24, 0).box(1.4, 1.2, 1.4, VERMILION, 0, 0.95, 0); f.at(0, 0.98, 0.71, () => { f.box(0.9, 0.7, 0.03, 0xfff6e2, 0, 0, 0); small(f, () => { row(11, (a) => f.box(0.034, 0.72, 0.05, VERMILION, a * 0.085, 0, 0.02)); for (const y of [-0.37, 0.37]) f.box(1.0, 0.06, 0.06, VERMILION, 0, y, 0.02) }) }); for (const x of pm) for (const z of pm) f.box(0.1, 1.24, 0.1, DEEP, x * 0.68, 0.95, z * 0.68); f.at(0, 0, 0, Q, () => roof(f, 1.9, 2.0, 1.52, 0.56)); f.at(0, 1.78, 0.94, () => { f.plate([[-0.62, 0], [0.62, 0], [0, 0.48]], 0.05, VERMILION, 0, 0, 0); f.star(0.09, GOLD, 0, 0.17, 0.05) })
    })
    f.at(1.75, 0, 1.05, -0.1, () => { f.box(0.5, 0.36, 0.05, 0xffffff, 0, 1.0, 0); for (const s of pm) f.box(0.05, 1.0, 0.05, DEEP, s * 0.2, 0.5, -0.02); f.sign({ t: '赤門', at: [0, 1.07, 0.03], w: 0.42, h: 0.16, bg: null, fg: '#a52a20', dim: true }); f.sign({ t: '旧加賀屋敷御守殿門', at: [0, 0.91, 0.03], w: 0.46, h: 0.09, bg: null, fg: '#2c3038', dim: true, dots: 280 }) })
  }

  // the main gate: posts of granite, leaves of iron with a rising sun of rays, a lamp on each post; looks to +z
  T.seimon = (f) => {
    for (const [x, h] of [[-2.5, 1.9], [-1.3, 2.6], [1.3, 2.6], [2.5, 1.9]]) { f.box(0.44, h, 0.44, STONE, x, h / 2, 0).box(0.54, 0.16, 0.54, PALE, x, h + 0.05, 0).box(0.52, 0.3, 0.52, PALE, x, 0.15, 0); small(f, () => { for (let y = 0.5; y < h; y += 0.34) f.box(0.45, 0.012, 0.45, 0x8f877a, x, y, 0) }); if (h > 2) { f.rod(0.05, 0.08, 0.16, IRON, x, h + 0.2, 0); f.as('glow', () => f.ball(0.15, 0xfff0cc, x, h + 0.4, 0)) } }
    f.box(2.4, 0.1, 0.1, IRON, 0, 2.66, 0); for (let i = 0; i <= 8; i++) f.turn(0, 2.68, 0, 0, 0, (i - 4) * 0.34, () => f.box(0.026, 0.5, 0.03, IRON, 0, 0.27, 0)); f.at(0, 2.68, 0, () => { f.ring(0.52, 0.026, IRON, 0, 0, 0, 0, 0, 0, Math.PI); f.ball(0.1, GOLD, 0, 0.04, 0) })
    for (const s of pm) { f.at(s * 1.08, 0, -0.05, s * 1.25, () => { row(8, (a) => f.box(0.03, 1.9, 0.03, IRON, s * -0.5 + a * 0.13, 1.05, 0)); for (const y of [0.16, 1.1, 1.96]) f.box(1.0, 0.05, 0.04, IRON, s * -0.5, y, 0); f.ring(0.2, 0.02, GOLD, s * -0.5, 1.5, 0) }); f.at(s * 1.9, 0, 0, () => { row(6, (a) => f.box(0.03, 1.5, 0.03, IRON, a * 0.13, 0.85, 0)); for (const y of [0.2, 1.5]) f.box(0.78, 0.05, 0.04, IRON, 0, y, 0) }) }
    f.sign({ t: '東京大学', at: [-1.3, 1.5, 0.23], w: 0.3, h: 1.2, bg: '#e9e2d2', fg: '#2c3038', down: true, dim: true }); f.sign({ t: '正門', at: [2.5, 1.35, 0.23], w: 0.3, h: 0.5, bg: null, fg: '#4a453c', down: true, dim: true })
  }
  // a stretch of the wall round it: brick on stone, 2 long
  T.wall = (f, i) => { f.box(2.06, 0.3, 0.3, STONE, 0, 0.15, 0).box(2.04, 1.0, 0.2, BRICK, 0, 0.8, 0).box(2.08, 0.1, 0.32, PALE, 0, 1.34, 0); for (const s of pm) f.at(0, 0, 0, s > 0 ? 0 : 2 * Q, () => { f.at(0, 0, 0.105, () => courses(f, 2.02, 0.4, 1.28, 0, 0.12)); small(f, () => row(3, (a) => f.plate(point(0.3, 0.6), 0.02, DEEP, a * 0.62, 0.52, 0.105))) }); f.box(0.24, 1.5, 0.36, DEEP, 1.0, 0.75, 0) }
  // one tall ginkgo in yellow leaf, its fallen leaves round it
  T.ginkgo = (f, i) => { const h = 4.6 + (i * 7 % 5) * 0.22; f.tube([[0, 0, 0], [0.03, h * 0.35, 0.02], [0, h * 0.9, 0]], 0.12, [0x5b4a3c, 0x8a7460]); for (let k = 0; k < 24; k++) { const t = k / 23; const y = h * (0.34 + 0.66 * t); const r = (1.0 - t * 0.82) * 0.66; const a = k * 2.4 + i; f.rock(0.54 - t * 0.26, 0.44 - t * 0.14, 0.54 - t * 0.26, LEAF, r * Math.cos(a), y, r * Math.sin(a), { fine: 1, seed: k + i * 3 }) } small(f, () => { for (let k = 0; k < 26; k++) { const a = k * 2.4 + i; const r = 0.2 + (k % 9) * 0.13; f.box(0.075, 0.008, 0.055, k % 3 ? 0xffd23c : 0xe8a820, r * Math.cos(a), 0.03 + (k % 3) * 0.003, r * Math.sin(a), 0, a * 1.7) } }); f.ring(0.34, 0.04, STONE, 0, 0.04, 0, Q) }
  T.bench = (f, i) => { for (const s of pm) f.box(0.08, 0.36, 0.36, STONE, s * 0.55, 0.2, 0); row(3, (a) => f.box(1.4, 0.05, 0.1, [0x6d4a34, 0x9a7050], 0, 0.41, a * 0.12)); f.box(1.4, 0.14, 0.05, [0x6d4a34, 0x9a7050], 0, 0.72, -0.2); for (const s of pm) f.box(0.05, 0.4, 0.05, IRON, s * 0.5, 0.58, -0.2); if (i % 2) { f.box(0.2, 0.04, 0.15, 0x2f5a8a, 0.4, 0.455, 0, 0, 0.3); f.box(0.19, 0.035, 0.14, 0xb03a3a, 0.41, 0.49, 0, 0, 0.1) } }
  return T
})()
window.Todai = Todai
