// The town houses of Kyoto: narrow in front and deep, lattices, low upper floors with slits like an insect cage, a little
// roof over the street, split bamboo before the wall. row(): those nobody goes into; shell(): the walls round a real room.
/* global KyotoKit, KyotoGion */
'use strict'
const KyotoHouses = (() => {
  const K = KyotoKit; const { C, H, both, each, sheet, bar, post, pole, gable, slats, shoji, noren, chochin, andon, inuyarai, sudare, bench, crown } = K; const { sin, cos, round, abs, PI, max } = Math
  const COATS = { haru: [C.wood, C.sand, C.dark], gion: [C.red, C.ochre, C.red], kamo: [C.wood, C.ochre, C.dark], ogura: [C.dark, C.white, C.dark], yuki: [C.dark, C.white, C.dark], kado: [C.dark, C.sand, C.dark], kin: [C.wood, C.ochre, C.dark] }
  // the slits of the low upper floor
  const slits = (f, x, y, z, w, h, c) => { f.soft(w + 0.16, h + 0.16, 0.1, 0.07, c, x, y, z); f.box(w, h, 0.04, 0x2b2422, x, y, z + 0.045); each(round(w / 0.13), (i) => f.soft(0.07, h + 0.02, 0.07, 0.03, c, x - w / 2 + 0.13 * (i + 0.5), y, z + 0.06)) }
  // the small roof over the street, on brackets
  const pent = (f, w, y, z, out = 0.85) => { sheet(f, C.tile, 1, 2, (s, t) => [w * (2 * s - 1), y + 0.34 * (1 - t), z + out * t]); sheet(f, C.dark, 1, 1, (s, t) => [w * (2 * s - 1), y + 0.34 * (1 - t) - 0.09, z + out * t]); f.box(2 * w, 0.13, 0.05, C.roll, 0, y - 0.03, z + out); const n = round(2 * w / 0.27); each(n + 1, (i) => { const a = -w + 2 * w * i / n; sheet(f, C.roll, 2, 1, (s, t) => [a + (s - 0.5) * 0.09, y + 0.345 * (1 - t) + (s === 0.5 ? 0.05 : 0), z + (out + 0.01) * t]) }); f.box(2 * w, 0.12, 0.14, C.roll, 0, y + 0.38, z + 0.05); each(5, (i) => bar(f, C.dark, [-w * 0.92 + 1.84 * w * i / 4, y - 0.28, z], [-w * 0.92 + 1.84 * w * i / 4, y - 0.03, z + out * 0.8], 0.06)); if (f.season === 3) sheet(f, C.snow, 6, 2, (s, t) => [(w - 0.05) * (2 * s - 1), y + 0.42 + 0.02 * sin(s * 14) - 0.34 * t, z + (out - 0.05) * t]) }
  // Shoki, the small tile figure who keeps evil off
  const shoki = (f, x, y, z) => f.at(x, y, z, 0, 0.8, () => { f.cone(0.13, 0.26, C.tile, 0, 0.12, 0); f.ball(0.065, C.tile, 0, 0.29, 0.01); f.box(0.16, 0.04, 0.08, C.dark, 0, 0.345, 0); f.box(0.02, 0.3, 0.02, C.roll, 0.13, 0.18, 0.06, 0, 0, -0.4) })
  // upper floor and roof over a ground floor 2w wide from z = a to b; low: how high the ground floor is
  function above (f, w, a, b, low, { up = 1.35, c = C.wood, plaster = C.ochre, kind = 'slits', n = 0, hollow = false } = {}) {
    const m = (a + b) / 2; const d = (b - a) / 2; const y = low + 0.05; f.box(2 * w, up, 2 * d - 0.3, plaster, 0, y + up / 2, m - 0.15); const z = b - 0.3
    for (const s of both) for (const q of [a + 0.06, m, z]) f.box(0.13, up, 0.13, c, s * (w - 0.03), y + up / 2, q); f.box(2 * w, 0.14, 0.14, c, 0, y + up - 0.05, z + 0.02); f.box(2 * w, 0.12, 0.14, c, 0, y + 0.1, z + 0.02)
    if (kind === 'slits') for (const s of both) slits(f, s * w * 0.47, y + up * 0.58, z + 0.03, w * 0.66, up * 0.4, plaster)
    else { // a full upper floor with paper screens behind reed blinds and a railing: a tea house
      for (const s of both) shoji(f, s * w * 0.48, y + 1.02, z + 0.03, w * 0.86, up - 0.62, 4, 4, { c }); f.box(2 * w, 0.08, 0.5, c, 0, y + 0.18, z + 0.28); for (const q of [0.42, 0.72]) f.box(2 * w, 0.05, 0.05, c, 0, y + q, z + 0.5); each(round(w / 0.17), (i) => f.box(0.035, 0.5, 0.035, c, -w + 0.1 + i * 0.35, y + 0.46, z + 0.5)); if (n % 3 !== 1) for (const s of both) sudare(f, s * w * 0.48, y + up - 0.16, z + 0.56, w * 0.8, 0.85 + 0.2 * (n % 2), n % 2 ? C.straw : [0x8a7a44, 0xc0b070])
    }
    const back = a; for (const s of both) { f.box(w * 0.5, 0.5, 0.05, C.dark, s * w * 0.45, y + up * 0.55, back - 0.02); slats(f, s * w * 0.45, y + up * 0.55, back - 0.05, w * 0.5, 0.5, 7, c) }
    gable(f, 0, y + up, m - 0.1, w + 0.12, d + 0.45, 1.05 + d * 0.16, {}); f.box(2 * w, 0.1, 2 * d + 0.3, C.dark, 0, y + up - 0.02, m - 0.1); for (const s of both) sheet(f, plaster, 6, 1, (u, t) => { const q = 2 * u - 1; return [s * (w - 0.02), y + up + t * (1.05 + d * 0.16) * (1 - abs(q)), m - 0.1 + q * (d - 0.05)] })
  }
  const WORDS = ['茶', '菓', '漬', '箔', '陶', '酒', '織', '筆', '紅', '湯葉', '麩', '京']; const DYES = [0x2f4470, 0x6d2b34, 0x3d5a4a, 0x59463a, 0xe9dfc8, 0x7a4b72]
  // a potted something by the door
  const pot = (f, x, z, i) => { const c = [[0x4d4a4a, 0x7a7672], [0x3a5068, 0x6f8ba4], [0x7a4a34, 0xb0764f]][i % 3]; f.lathe([[0.11, 0], [0.17, 0.1], [0.17, 0.24], [0.19, 0.27]], c, x, 0, z); crown(f, [[x, 0.46, z, 0.19], [x + 0.05, 0.62, z, 0.13]], [K.LEAVES.cherry, K.LEAVES.green, K.LEAVES.maple, K.LEAVES.green][f.season || 0], { leaves: 10, size: 0.05, seed: i, fine: 0 }) }
  const goods = (f, k, w, z) => { // what is set out before a shop
    if (k === 0) { each(4, (i) => { const x = (i - 1.5) * 0.52; f.rod(0.2, 0.18, 0.42, C.pale, x, 0.2, z); for (const y of [0.1, 0.33]) f.rod(0.206, 0.2, 0.03, C.bamboo, x, y, z); f.egg(0.17, 0.07, 0.17, [[0x6b2f74, 0xb06cc0], [0x3f7a3a, 0x9cc860], [0xd8c86a, 0xfff2b0], [0x9c2f3a, 0xe0687a]][i], x, 0.42, z) }) } // pickles
    if (k === 1) { f.box(w, 0.5, 0.5, C.wood, 0, 0.25, z); each(8, (i) => { const x = -w / 2 + 0.16 + i * (w - 0.3) / 7; if (i % 2) f.lathe([[0.04, 0], [0.1, 0.07], [0.085, 0.13]], [[0x2f5a7a, 0x8fb8cc], [0x9a8a6a, 0xe0d4b4]][(i >> 1) % 2], x, 0.5, z); else f.lathe([[0.03, 0], [0.075, 0.1], [0.03, 0.2], [0.035, 0.25]], [[0x7a3a2a, 0xc07a50], [0x3a4a3a, 0x7f9a78]][(i >> 1) % 2], x, 0.5, z) }) } // pots
    if (k === 2) { bench(f, 0, 0, z, w * 0.9, 0.55); each(3, (i) => f.box(0.36, 0.09, 0.26, [[0xc04a5a, 0xf0a0a8], [0x4a6a9a, 0x9ab8dc], [0xd8b04a, 0xfae0a0]][i], (i - 1) * 0.5, 0.48, z)) } // boxes of sweets
  }
  function row (f, s) {
    const n = s.n; const [c, plaster] = COATS[s.on] || COATS.haru; const w = s.w - 0.08; const a = -s.back + 0.25; const b = s.front - 0.5; const gion = s.on === 'gion'; const k = (n * 7 + 3) % 6; const low = 2.45; const m = (a + b) / 2
    f.shade(s.w + 0.4, 0, 0, s.back + 0.4); f.box(2 * w + 0.06, 1.7, b - a + 0.06, C.stone, 0, -0.71, m); f.box(2 * w, low, b - a - 0.02, plaster, 0, low / 2 + 0.1, m)
    for (const q of both) for (const z of [a, m, b]) f.box(0.14, low, 0.14, c, q * (w - 0.05), low / 2 + 0.1, z); f.box(2 * w, 0.42, 0.06, C.dark, 0, 0.36, a - 0.01); for (const q of both) f.box(0.05, 0.7, b - a, C.dark, q * w, 0.45, m) // charred boards below
    f.box(2 * w, low - 0.1, 0.05, C.ink, 0, low / 2 + 0.06, b + 0.005); f.as('room', () => f.box(2 * w - 0.2, 1.5, 0.02, [0xe6bd7c, C.paper], 0, 1.35, b + 0.035)); each(6, (i) => f.box(2 * w - 0.2, 0.02, 0.012, c, 0, 0.72 + i * 0.26, b + 0.05)); each(round(w / 0.17), (i) => f.box(0.018, 1.5, 0.012, c, -w + 0.2 + i * 0.35, 1.35, b + 0.05)) // paper screens
    const door = n % 2 ? 1 : -1; const dx = door * (w - 0.72); const lx = -door * 0.62; const lw = 2 * w - 1.6; f.box(2 * w, 0.16, 0.12, c, 0, 2.32, b + 0.05); f.box(0.12, low, 0.14, c, dx - door * 0.62, low / 2 + 0.1, b + 0.04)
    const open = k === 1 || k === 4
    if (open) { noren(f, dx - door * 0.02, 2.2, b + 0.16, 1.15, 0.85, DYES[n % 6], WORDS[n % 12].length > 1 ? ['', WORDS[n % 12], ''] : ['', WORDS[n % 12], ''], { fg: n % 6 === 4 ? '#3a2a20' : '#f7f0de' }); slats(f, lx, 1.62, b + 0.07, lw, 1.2, round(lw / 0.11), c); f.box(lw, 0.75, 0.08, c, lx, 0.5, b + 0.05); goods(f, n % 3, lw, b + 0.36) } else {
      slats(f, dx, 1.22, b + 0.07, 1.1, 2.05, 12, c); f.box(1.1, 0.06, 0.09, c, dx, 1.05, b + 0.08) // the sliding door
      slats(f, lx, 1.42, b + 0.09, lw, 1.62, round(lw / (n % 3 ? 0.09 : 0.14)), c, 0.07); f.box(lw + 0.1, 0.5, 0.16, C.dark, lx, 0.36, b + 0.03)
      if (k !== 3) inuyarai(f, lx, b + 0.06, lw - 0.06, { c: gion ? C.bamboo : [0x7a6a48, 0xb8a878] }); else { f.box(lw * 0.8, 0.05, 0.42, c, lx, 0.46, b + 0.3); for (const q of both) bar(f, c, [lx + q * lw * 0.3, 0.1, b + 0.1], [lx + q * lw * 0.3, 0.44, b + 0.42], 0.05); each(4, (i) => pot(f.at ? f : f, lx + (i - 1.5) * 0.42, b + 0.72, i + n)) }
    }
    if (gion) KyotoGion.bits(f, n, { w, b, dx, lx, lw, door }); pot(f, dx - door * 0.66, b + 0.34, n); pent(f, w + 0.02, low - 0.02, b); if (n % 3 === 0) shoki(f, 0.3, low + 0.24, b + 0.35)
    if (gion || k === 2) { chochin(f, dx + door * 0.5, 1.86, b + 0.42, 0.78, { c: gion ? [0xff5a34, 0xffb890] : [0xffb45e, 0xfff0c4], text: gion ? '祇園' : WORDS[(n + 5) % 12].slice(0, 1), fg: gion ? '#fff4e0' : '#3a1a14' }); if (gion) chochin(f, lx - door * lw * 0.45, 1.86, b + 0.5, 0.7, { c: [0xffb45e, 0xfff4d0] }) } else andon(f, dx - door * 0.7, 1.55, b + 0.16, 0.6, { text: WORDS[(n + 2) % 12].slice(0, 1), legs: 0 })
    above(f, w, a, b, low + 0.05, { up: gion || n % 5 === 4 ? 1.95 : 1.25 + 0.12 * (n % 3), c, plaster, kind: gion || n % 5 === 4 ? 'tea' : 'slits', n })
    f.box(0.85, 1.85, 0.06, C.dark, -door * w * 0.4, 1.02, a - 0.04); slats(f, door * w * 0.45, 1.5, a - 0.04, 0.95, 0.7, 8, c); if (n % 2) { f.rod(0.03, 0.03, 1.5, C.bamboo, door * w * 0.35, 2.1, a - 0.22, 0, 0, H) }
  }
  // a floor in slabs: small ones lie on the ball as the ground does, one large one would dip under it in the middle
  const paved = (f, w, d, c, x, y, z, size = 0.62) => { const nx = Math.ceil(w / size); const nz = Math.ceil(d / size); const c0 = Array.isArray(c) ? c : [c, c]; const other = c0.map((q) => (((q >> 16) * 0.95) << 16) + (((q >> 8 & 255) * 0.95) << 8) + (((q & 255) * 0.95) | 0)); each(nx, (i) => each(nz, (j) => f.box(w / nx - 0.012, 0.05, d / nz - 0.012, (i * 7 + j * 3) % 4 ? c0 : other, x - w / 2 + w * (i + 0.5) / nx, y, z - d / 2 + d * (j + 0.5) / nz))) }
  // The walls round a room one can go into, from z = a to b; the door is a gap in front, `at` across, `wide`. More of what is
  // inside is drawn in kyoto_inside.js. windows: lattices beside the door. open: how much of the front is open (a shop front)
  function shell (f, { w, a, b, low = 2.75, c = C.wood, plaster = C.ochre, inner = C.sand, at = 0, wide = 1.5, up = 1.3, kind = 'slits', floor = C.stone, sides = [], back = null, roof = true, n = 0, sill = 0.85 }) {
    const m = (a + b) / 2; const d = b - a; const T = 0.14; f.shade(w + 0.5, 0, m, d / 2 + 0.5)
    f.box(2 * w + 0.1, 1.6, d + 0.1, C.stone, 0, -0.72, m); paved(f, 2 * w - 0.05, d - 0.05, floor, 0, 0.1, m)
    const side = (k) => { const holes = sides.filter((q) => q[0] === k).map(([, z, l, y0 = 0.9, y1 = 2]) => [z, l, y0, y1]).sort((p, q) => p[0] - q[0]); let from = a; const put = (z0, z1, y0, y1) => { if (z1 - z0 < 0.02 || y1 - y0 < 0.02) return; f.box(T, y1 - y0, z1 - z0, plaster, k * (w - T / 2), (y0 + y1) / 2, (z0 + z1) / 2); f.as('room', () => f.box(0.02, y1 - y0, z1 - z0, inner, k * (w - T - 0.012), (y0 + y1) / 2, (z0 + z1) / 2)) }; for (const [z, l, y0, y1] of holes) { put(from, z - l / 2, 0.1, low); put(z - l / 2, z + l / 2, 0.1, y0); put(z - l / 2, z + l / 2, y1, low); from = z + l / 2; f.at(k * (w - T / 2), (y0 + y1) / 2, z, k * H, () => { f.box(l + 0.1, 0.08, 0.2, c, 0, (y1 - y0) / 2, 0); f.box(l + 0.1, 0.08, 0.2, c, 0, -(y1 - y0) / 2, 0); if (y0 > 0.3) { shoji(f, 0, 0, -0.02, l, y1 - y0, max(2, round(l / 0.45)), 3, { c, back: true }); slats(f, 0, 0, 0.09, l, y1 - y0, round(l / 0.13), c, 0.04) } }) } put(from, b, 0.1, low) }
    side(1); side(-1)
    if (back) { const [x, l] = back; for (const [x0, x1] of [[-w, x - l / 2], [x + l / 2, w]]) if (x1 - x0 > 0.03) { f.box(x1 - x0, low - 0.1, T, plaster, (x0 + x1) / 2, low / 2 + 0.05, a + T / 2); f.as('room', () => f.box(x1 - x0, low - 0.1, 0.02, inner, (x0 + x1) / 2, low / 2 + 0.05, a + T + 0.012)) } f.box(l, low - 2.05, T, plaster, x, (low + 2.05) / 2, a + T / 2) } else { f.box(2 * w, low - 0.1, T, plaster, 0, low / 2 + 0.05, a + T / 2); f.as('room', () => f.box(2 * w - 0.2, low - 0.1, 0.02, inner, 0, low / 2 + 0.05, a + T + 0.012)) }
    // the front
    for (const [x0, x1] of [[-w, at - wide / 2], [at + wide / 2, w]]) { const l = x1 - x0; const x = (x0 + x1) / 2; if (l < 0.05) continue; f.box(l, sill - 0.1, T, C.dark, x, sill / 2 + 0.05, b - T / 2); if (l > 0.5) { shoji(f, x, (sill + 2.1) / 2, b - 0.1, l - 0.1, 2.1 - sill, max(2, round(l / 0.4)), 4, { c, back: true }); slats(f, x, (sill + 2.1) / 2, b + 0.02, l - 0.06, 2.1 - sill, round(l / 0.12), c) } else f.box(l, 2.1 - sill, T, plaster, x, (sill + 2.1) / 2, b - T / 2) }
    f.box(2 * w, low - 2.1, T, plaster, 0, (low + 2.1) / 2, b - T / 2); f.as('room', () => f.box(2 * w - 0.2, low - 2.1, 0.02, inner, 0, (low + 2.1) / 2, b - T - 0.012)); for (const q of both) f.box(0.12, 2.1, 0.17, c, at + q * (wide / 2 + 0.02), 1.12, b - 0.05); f.box(2 * w, 0.14, 0.2, c, 0, 2.16, b - 0.04)
    for (const q of both) for (const z of [a + 0.06, b - 0.06]) f.box(0.17, low, 0.17, c, q * (w - 0.06), low / 2 + 0.05, z)
    f.as('room', () => { f.box(2 * w - 0.25, 0.04, d - 0.25, C.pale, 0, low - 0.02, m); each(round(d / 0.55), (i) => f.box(2 * w - 0.26, 0.1, 0.09, C.wood, 0, low - 0.08, a + 0.4 + i * 0.55)) }) // ceiling and its beams
    if (roof) { pent(f, w + 0.02, low - 0.28, b, 0.8); above(f, w, a, b, low, { up, c, plaster, kind, n }) }
  }
  return { paved, row, shell, pent, slits, above, pot, goods, shoki, COATS }
})()
window.KyotoHouses = KyotoHouses
