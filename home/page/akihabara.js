// The electric town of Tokyo: tall houses full of anime and games, a stall with radio parts, a sushi counter, the robot
// outside the shop for model kits. The maid café of Kabukicho is one of the same houses. Where they stand: tokyo_sites.js,
// tokyo_plan.js. The boards are painted by signs.js, the people on their cards are Folk's.
/* global THREE, Ads, Shitamachi, Sights */
'use strict'
const Akihabara = (() => {
  const { sin, cos, PI, H, pm, row, beam, dark, tile, verm, sun, bulb, pane, shadow, pin, oval, wire, lantern, noren, slab, rim, quad, tone, casement, balustrade, cooler, downpipe } = Shitamachi
  const { NEON } = Sights; const steel = [0x7f8fa3, 0xd5dee8]; const white = [0xdfe3ea, 0xffffff]; const wood = [0x8a6248, 0xd0a676]
  const glow = (f, fn) => f.as('glow', () => fn(f)); const CREAM = '#fff6dc'; const INK = '#231c3a'

  // ----- the houses: [x, z, turned], width, floors, walls; what hangs on them: B -----
  const F = 1.6; const D = 2.3
  const HOUSES = [
    { w: 3.3, floors: 6, wall: [0xe8b92c, 0xffe07a], trim: 0xc8352a, sash: 0xf4f1ea },
    { w: 2.8, floors: 3, wall: [0x2f8a7a, 0x8fd8c0], trim: 0xffffff, sash: 0x3f6a62 },
    { w: 3.1, floors: 4, wall: [0x2f4f9a, 0x6f9ae0], trim: 0xffe14a, sash: 0xf4f1ea, games: true },
    { w: 3.2, floors: 5, wall: [0x3f3a5e, 0x7d74b0], trim: 0x35e0ff, sash: 0x2c2a44 },
    { w: 3.2, floors: 3, wall: [0xe88aa6, 0xffd3df], trim: 0xffffff, sash: 0xffffff, cafe: true }
  ]
  const tallOf = (o) => 2.6 + o.floors * F
  const DEEP = 0.14; const POST = 0.36 // how far the windows lie behind the face, how wide the corners are
  // One of them: corner piers and a beam to each floor stand before the core, so all four sides have depth. who: who rents
  function house (f, i, show, who) {
    const o = HOUSES[i]; const w = o.w; const h = tallOf(o); const z = D / 2; const s = i % 2 ? -1 : 1; const wall = tone(o.wall, h); const top = 2.6; shadow(f, w * 0.62, D * 0.66)
    f.box(w, top, D, wall(0, top), 0, top / 2 - 0.04, 0).box(w + 0.1, 0.24, D + 0.1, tile, 0, 0.06, 0).box(w - 2 * DEEP, h - top, D - 2 * DEEP, wall(top, h), 0, (top + h) / 2, 0)
    for (const a of pm) for (const b of pm) f.box(POST, h - top, POST, wall(top, h), a * (w - POST) / 2, (top + h) / 2, b * (D - POST) / 2)
    f.box(w + 0.14, 0.2, D + 0.14, o.trim, 0, 2.55, 0).box(w + 0.06, 0.06, D + 0.06, dark, 0, 2.41, 0)
    const lit = (k, j) => (k * 5 + j * 3 + i * 2) % 7 < 3; const side = (n) => !(o.floors > 3 && n === -s) // on that side a big picture hangs over the two upper floors
    for (let k = 0; k < o.floors; k++) {
      const y = 2.72 + k * F; const mid = y + 0.62; const end = k === o.floors - 1
      if (!end) f.box(w, 0.36, D, wall(y + F - 0.4, y + F - 0.04), 0, y + F - 0.22, 0).box(w + 0.08, 0.07, D + 0.08, o.trim, 0, y + F - 0.05, 0).box(w + 0.03, 0.035, D + 0.03, o.trim, 0, y + F - 0.36, 0)
      f.at(0, 0, z - DEEP, 0, () => show(f, o, k, mid, w - 2 * POST, lit, who))
      for (const n of pm) f.at(n * (w / 2 - DEEP), 0, 0, n * H, () => { if (side(n) || k < o.floors - 2) { row(2, (j, a) => casement(f, a * 0.72, mid + 0.02, 0, 0.56, 0.82, { n: 2, lit: lit(k, j + n + 3), trim: o.sash, deep: DEEP, cloth: (k + j * 2 + i) % 4, bar: 0.68 })); if (k % 2 === 0) slab(f, 0.05, 1.18, 0.04, wall(y, y + F), 0, mid, 0.02) } })
      f.at(0, 0, -z + DEEP, PI, () => { // the yard side
        casement(f, 0.62, mid + 0.06, 0, 0.8, 0.78, { n: 2, lit: lit(k, 4), trim: o.sash, deep: DEEP, cloth: (k + 1) % 4 }); slab(f, 0.6, 1.06, 0.05, [0x5d6f86, 0x93a5bb], -0.62, mid - 0.04, 0.025); quad(f, -0.62, mid + 0.22, 0.056, 0.3, 0.34, pane); slab(f, 0.05, 0.05, 0.05, sun, -0.42, mid - 0.1, 0.075)
        f.box(1.24, 0.06, 0.5, steel, -0.66, y - 0.0, 0.36); balustrade(f, -1.26, -0.06, y + 0.03, 0.58, 0.56, 0x7f8fa3, 0.3); for (const t of pm) f.box(0.035, 0.56, 0.035, 0x7f8fa3, -0.66 + t * 0.58, y + 0.3, 0.36); if (k % 2) cooler(f, 0.62, y - 0.18, DEEP)
      })
    }
    if (o.floors > 3) f.at(-s * (w / 2 - 0.02), 0, 0, -s * H, () => { f.box(D - 2 * POST + 0.1, 2.72, 0.04, dark, 0, h - 1.72, 0.0); Ads.hoarding(f, 0, h - 1.72, 0.02, 1.6, 2.4) })
    f.at(0, 0, -z, PI, () => { // behind: a door, meters, crates, the rain pipe
      slab(f, 0.9, 1.98, 0.08, [0x5d6f86, 0x93a5bb], 0.7, 1.05, 0.04); quad(f, 0.7, 1.45, 0.086, 0.42, 0.5, pane); slab(f, 0.05, 0.16, 0.05, sun, 0.38, 1.02, 0.1); f.box(1.06, 0.1, 0.46, [0x8d95a0, 0xc4cad2], 0.7, 0.1, 0.2).box(1.1, 0.06, 0.42, o.trim, 0.7, 2.16, 0.2); glow(f, () => f.box(0.14, 0.1, 0.1, bulb, 0.08, 2.02, 0.06))
      row(3, (j, a) => { f.box(0.24, 0.32, 0.12, white, -0.5 + a * 0.3, 1.5, 0.06); f.add(new THREE.CircleGeometry(0.075, 9), dark, -0.5 + a * 0.3, 1.54, 0.126) }); f.box(0.6, 0.38, 0.42, [0x2f86c4, 0x86ccf4], -0.55, 0.28, 0.3).box(0.6, 0.38, 0.42, [0xc8803a, 0xf0b870], -0.5, 0.67, 0.29); row(4, (j, a) => slab(f, 0.5, 0.03, 0.02, dark, -0.5, 0.55 + j * 0.07, 0.505)); downpipe(f, w / 2 - 0.12, h - 0.1, 0, 0x8a97a8)
    }); Ads.yard(f, i, z, -0.5, 2.08)
    for (const n of pm) f.at(n * w / 2, 0, 0, n * H, () => { f.as('small', () => { for (let j = 0; j < 4; j++) { const y = 0.42 + j * 0.24; slab(f, 1.9, 0.014, 0.012, dark, 0, y, 0.004); row(3, (m, a) => slab(f, 0.014, 0.24, 0.012, dark, a * 0.6 + (j % 2) * 0.3 - 0.15, y + 0.12, 0.004)) } }); slab(f, 0.5, 0.34, 0.05, steel, n * 0.6, 1.9, 0.025); row(4, (j, a) => slab(f, 0.42, 0.03, 0.03, dark, n * 0.6, 1.9 + a * 0.07, 0.06)) }) // tiles at the foot, a louvre
    // the roof: a parapet with its coping, two machines that turn, a tank on legs, the aerial, the board on its frame
    f.box(w - 0.2, 0.06, D - 0.2, [0x6d7480, 0x8d95a0], 0, h + 0.03, 0); for (const a of pm) { f.box(w + 0.06, 0.42, 0.14, o.trim, 0, h - 0.02, a * (z - 0.04)).box(0.14, 0.42, D - 0.22, o.trim, a * (w / 2 - 0.04), h - 0.02, 0); f.box(w + 0.16, 0.06, 0.22, white, 0, h + 0.22, a * (z - 0.04)).box(0.22, 0.06, D - 0.3, white, a * (w / 2 - 0.04), h + 0.22, 0) }
    f.box(w - 0.3, 1.36, 0.1, dark, 0, h + 1.05, z - 0.3); for (const y of [0.35, 1.75]) f.box(w - 0.2, 0.06, 0.2, 0x8a97a8, 0, h + y, z - 0.3); for (const q of pm) { f.box(0.07, 1.7, 0.07, 0x5a6a7e, q * (w / 2 - 0.4), h + 0.86, z - 0.42); f.box(0.05, 1.75, 0.05, 0x5a6a7e, q * (w / 2 - 0.4), h + 0.78, z - 0.8, 0.5) ; f.box(0.03, 0.03, 0.3, dark, q * 0.8, h + 1.82, z - 0.16); glow(f, () => f.box(0.26, 0.05, 0.08, 0xfff0c0, q * 0.8, h + 1.8, z - 0.02)) }
    pin(f, 0.34, 0.6, white, s * 0.8, h + 0.68, -0.6); f.cone(0.37, 0.18, steel, s * 0.8, h + 1.07, -0.6); for (const a of pm) for (const b of pm) f.box(0.05, 0.36, 0.05, 0x5a6a7e, s * 0.8 + a * 0.2, h + 0.22, -0.6 + b * 0.2)
    row(2, (j, a) => { const x = -s * 0.55 + a * 0.62; f.box(0.54, 0.5, 0.5, white, x, h + 0.31, -0.55); f.add(new THREE.CircleGeometry(0.19, 11), dark, x, h + 0.565, -0.55, -H); for (const t of [0, H]) f.box(0.36, 0.014, 0.024, white, x, h + 0.575, -0.55, 0, t + 0.5); row(4, (m, b) => slab(f, 0.44, 0.025, 0.02, dark, x, h + 0.32 + b * 0.08, -0.295)) })
    f.as('small', () => { f.box(0.04, 1.3, 0.04, 0x46576b, -s * 0.05, h + 0.7, -0.75); for (let j = 0; j < 4; j++) f.box(0.5 - j * 0.09, 0.022, 0.022, 0x46576b, -s * 0.05, h + 1.02 + j * 0.1, -0.75) })
    // the fin on its corner pier, bulbs down its edge
    const n = Math.min(3.2, h - 3.6); const x = s * (w - POST) / 2; f.box(0.15, n + 0.12, 0.5, dark, x, 3.1 + n / 2, z + 0.36); for (const q of [0.1, 0.9]) f.box(0.07, 0.07, 0.16, steel, x, 3.1 + n * q, z + 0.06); glow(f, () => row(9, (j) => f.box(0.07, 0.07, 0.05, NEON[(i + j) % 6], x, 3.14 + j * (n - 0.08) / 8, z + 0.63)))
    if (o.cafe) front(f, w, z); else if (o.games) hall(f, w, z); else shop(f, i, w, z)
    f.box(w + 0.06, 0.1, 0.5, [0x9aa0aa, 0xd0d4da], 0, 0.05, z + 0.26); f.as('small', () => row(8, (j, a) => f.add(new THREE.PlaneGeometry(0.2, 0.04), 0x5a6270, a * w / 8.4, 0.104, z + 0.44, -H)))
  }
  // the ground floor of a shop: two glass cases, between them the door, lamps over the fascia; i: what is in the cases
  function shop (f, i, w, z) {
    glow(f, () => f.box(w - 0.5, 1.9, 0.04, [0xffe9b8, 0xfffbe8], 0, 1.25, z + 0.01)); for (const s of pm) f.box(0.14, 2.3, 0.16, white, s * (w / 2 - 0.1), 1.25, z + 0.05)
    f.box(w - 0.06, 0.14, 0.62, dark, 0, 2.3, z + 0.28).box(w, 0.04, 0.68, white, 0, 2.39, z + 0.28); glow(f, () => { f.box(w - 0.3, 0.05, 0.03, HOUSES[i].trim, 0, 2.3, z + 0.6); row(5, (j, a) => f.box(0.14, 0.03, 0.14, 0xfff0c0, a * w * 0.18, 2.22, z + 0.32)) })
    const wide = (w - 1.24) / 2; for (const s of pm) f.at(s * (w / 2 - 0.2 - wide / 2), 0, z, 0, () => {
      f.box(wide, 0.42, 0.42, dark, 0, 0.3, 0.22).box(wide + 0.04, 0.05, 0.46, steel, 0, 0.52, 0.22); slab(f, wide - 0.14, 0.24, 0.02, HOUSES[i].trim, 0, 0.3, 0.44)
      for (let r = 0; r < 3; r++) { const y = 0.545 + r * 0.52; if (r) f.box(wide - 0.02, 0.03, 0.36, steel, 0, y - 0.015, 0.2); const n = i * 7 + r * 4 + (s > 0 ? 3 : 0)
        if (i === 1 || (i === 0 && r === 0)) row(3, (j, a) => { const c = [NEON[(n + j) % 6], 0xffffff]; f.box(wide * 0.29, 0.3, 0.16, c, a * wide * 0.31, y + 0.15, 0.16); quad(f, a * wide * 0.31, y + 0.18, 0.248, wide * 0.23, 0.16, [0x2a3a6a, NEON[(n + j + 2) % 6]]); f.box(0.05, 0.11, 0.02, white, a * wide * 0.31, y + 0.18, 0.255).box(0.11, 0.03, 0.02, white, a * wide * 0.31, y + 0.2, 0.258) }) // model kits in their boxes, a robot on each lid
        else if (i === 3 && r !== 1) row(9, (j, a) => slab(f, wide * 0.085, 0.26 + (j + n) % 3 * 0.04, 0.16, NEON[(j * 5 + n) % 6], a * wide * 0.1, y + 0.13 + (j + n) % 3 * 0.02, 0.2)) // manga, back to back
        else row(4, (j, a) => f.at(a * wide * 0.23, y + 0.005, 0.2, 0, () => figure(f, n + j))) }
      f.as('glass', () => f.box(wide + 0.02, 1.62, 0.42, 0xe8fbff, 0, 1.34, 0.22)); for (const q of pm) f.box(0.035, 1.62, 0.035, steel, q * wide / 2, 1.34, 0.42)
    })
    slab(f, 0.84, 2.0, 0.05, steel, 0, 1.14, z + 0.05); for (const s of pm) { glow(f, () => quad(f, s * 0.195, 1.2, z + 0.08, 0.33, 1.72, [0xffe2a4, 0xfffaf0])); slab(f, 0.035, 0.44, 0.06, sun, s * 0.05, 1.1, z + 0.09); slab(f, 0.33, 0.06, 0.02, HOUSES[i].trim, s * 0.195, 1.42, z + 0.09) } f.box(0.8, 0.02, 0.36, HOUSES[i].trim, 0, 0.112, z + 0.28)
  }
  function figure (f, n) { // a hand high, with big hair
    const c = [0xff6f91, 0x5fb8ff, 0xffd14a, 0x7ddc8a, 0xb18cff, 0xff8a4a][n % 6]; const hair = [0x3a2a4a, 0xffd86a, 0x7ab8f0, 0xf08ab0, 0xe8e4f0][(n * 3) % 5]
    pin(f, 0.07, 0.03, dark, 0, 0.015, 0); f.cone(0.065, 0.16, c, 0, 0.12, 0); oval(f, [0xf0c2a6, 0xffe6d4], 0, 0.25, 0.01, 0.05); oval(f, hair, 0, 0.275, -0.018, 0.062, 0.055, 0.055); for (const s of pm) { if (n % 3) f.tube([[s * 0.045, 0.28, -0.01], [s * 0.1, 0.22, -0.02], [s * 0.09, 0.12, -0.02]], 0.02, hair, 0.008); f.tube([[s * 0.04, 0.17, 0], [s * 0.09, 0.2 + 0.06 * (n % 2), 0.03]], 0.012, c) }
  }
  // The hall of crane machines: two of them on the pavement, more within
  const crane = (f, x, z, c, n) => f.at(x, 0, z, 0, () => {
    f.soft(0.86, 0.78, 0.86, 0.05, c, 0, 0.45, 0); f.soft(0.9, 0.3, 0.9, 0.05, c, 0, 1.98, 0); for (const s of pm) for (const q of pm) f.box(0.06, 1.06, 0.06, white, s * 0.39, 1.36, q * 0.39); f.box(0.78, 1.0, 0.03, [0xffd3e6, 0xffffff], 0, 1.34, -0.38)
    f.as('glass', () => f.box(0.8, 1.02, 0.8, 0xe8fbff, 0, 1.35, 0)); f.box(0.8, 0.04, 0.05, steel, 0, 1.8, 0); pin(f, 0.013, 0.3, dark, 0.05, 1.66, 0); oval(f, steel, 0.05, 1.5, 0, 0.06); row(3, (j, m, a) => wire(f, [[0.05 + 0.05 * sin(a), 1.49, 0.05 * cos(a)], [0.05 + 0.14 * sin(a), 1.42, 0.14 * cos(a)], [0.05 + 0.07 * sin(a), 1.3, 0.07 * cos(a)]], 0.012, steel, 4))
    for (let j = 0; j < 11; j++) plush(f, 0.27 * sin(j * 2.4) * (j % 3 ? 1 : 0.4), 0.93 + (j > 7 ? 0.13 : 0), 0.27 * cos(j * 2.4) * (j % 3 ? 1 : 0.4), n + j)
    f.box(0.5, 0.05, 0.16, dark, -0.06, 0.88, 0.47); pin(f, 0.014, 0.11, steel, -0.2, 0.95, 0.47); oval(f, verm, -0.2, 1.01, 0.47, 0.035); glow(f, () => oval(f, sun, 0.02, 0.91, 0.47, 0.045, 0.02)); f.box(0.3, 0.26, 0.03, dark, 0.2, 0.42, 0.435); glow(f, () => row(7, (j, a) => oval(f, NEON[(j + n) % 6], a * 0.12, 1.98, 0.46, 0.035)))
  })
  function plush (f, x, y, z, n) { const c = [[0xf49ab2, 0xffd6e2], [0x6fb4ea, 0xc4e6ff], [0xffd05a, 0xfff0b4], [0xffffff, 0xffffff], [0x9ad48a, 0xdcf4c8]][n % 5]; oval(f, c, x, y, z, 0.1, 0.09, 0.1); for (const s of pm) { if (n % 2) f.cone(0.03, 0.07, c, x + s * 0.055, y + 0.1, z); else oval(f, c, x + s * 0.06, y + 0.09, z, 0.03, n % 4 ? 0.03 : 0.07, 0.03); oval(f, 0x2a2436, x + s * 0.035, y + 0.015, z + 0.092, 0.012) } }
  function hall (f, w, z) {
    glow(f, () => f.box(w - 0.4, 2, 0.04, [0x7a5cff, 0xff9ad6], 0, 1.3, z + 0.01)); for (const s of pm) f.box(0.16, 2.4, 0.2, [0xffd14a, 0xfff0a8], s * (w / 2 - 0.1), 1.25, z + 0.05); f.box(w, 0.12, 0.7, dark, 0, 2.42, z + 0.3); glow(f, () => row(13, (j, a) => oval(f, j % 2 ? 0xffe14a : 0xffffff, a * w / 13.6, 2.42, z + 0.66, 0.045)))
    crane(f, 0.95, z + 0.42, [0xe0508a, 0xff9ac4], 0); crane(f, 0.0, z + 0.42, [0x2f86c4, 0x86ccf4], 3); f.at(-1.05, 0, z + 0.28, 0, () => { f.soft(0.7, 1.0, 0.5, 0.05, dark, 0, 0.5, -0.05); f.box(0.7, 0.9, 0.44, dark, 0, 1.4, -0.08); glow(f, () => f.box(0.56, 0.46, 0.03, [0x1b2a68, 0x3fd6e0], 0, 1.42, 0.16)); f.box(0.7, 0.07, 0.36, [0x3a3f55, 0x6d74a0], 0, 1.03, 0.2, 0.18); for (const [x, c] of [[-0.2, verm], [0.02, sun], [0.12, 0x3fa06a], [0.22, 0x3a8fd0]]) oval(f, c, x, 1.09, 0.22, 0.035); pin(f, 0.19, 0.06, verm, 0, 0.5, 0.62); pin(f, 0.035, 0.46, steel, 0, 0.25, 0.62) })
  }
  // The maid café: striped awning, lace curtains, a door with a bell, a table outside
  function front (f, w, z) {
    f.box(w - 0.3, 1.0, 0.05, white, 0, 0.62, z + 0.01); for (const [x, wide] of [[-0.78, 0.86], [0.92, 0.6]]) { glow(f, () => f.box(wide, 1.0, 0.04, [0xffe0a0, 0xfff6d8], x, 1.5, z + 0.02)); for (const s of pm) f.plate([[0, 0], [s * wide * 0.44, 0], [s * wide * 0.44, -0.86], [s * wide * 0.34, -0.5]], 0.01, 0xffffff, x + s * wide * 0.04, 1.98, z + 0.06); f.box(wide + 0.1, 0.07, 0.12, 0xffffff, x, 0.98, z + 0.05); row(5, (j, a) => f.rock(0.09, 0.08, 0.08, j % 2 ? [0xf0708f, 0xffc4d2] : [0x4f9a5a, 0xb4dc80], x + a * wide * 0.2, 1.06, z + 0.13, { fine: 1, seed: j })) }
    f.box(0.66, 1.9, 0.08, [0x8a4a5a, 0xc47a88], 0.2, 1.05, z + 0.03); glow(f, () => f.box(0.42, 0.7, 0.03, 0xffe9b8, 0.2, 1.5, z + 0.08)); oval(f, sun, 0.42, 1.02, z + 0.11, 0.035); row(9, (j, a) => { f.turn(a * (w - 0.1) / 9, 2.2, z + 0.32, 0.5, 0, 0, () => f.box((w - 0.1) / 9, 0.05, 0.74, j % 2 ? 0xffffff : 0xf0708f, 0, 0, 0)); f.rod((w - 0.1) / 18, (w - 0.1) / 18, 0.04, j % 2 ? 0xffffff : 0xf0708f, a * (w - 0.1) / 9, 2.02, z + 0.64, H) })
  }
  function terrace (f) { // a round table for two, parfait and tea
    shadow(f, 0.95); pin(f, 0.03, 0.66, white, 0, 0.36, 0); f.lathe([[0.26, 0], [0.24, 0.03], [0.05, 0.06]], white, 0, 0, 0); pin(f, 0.44, 0.04, [0xffd3df, 0xffffff], 0, 0.7, 0); f.ring(0.44, 0.02, 0xf0708f, 0, 0.7, 0, H)
    f.at(-0.14, 0.72, 0.05, 0, () => { f.lathe([[0.06, 0], [0.02, 0.03], [0.02, 0.07], [0.08, 0.2]], [0xd8f0f8, 0xffffff], 0, 0, 0); oval(f, [0xf49ab2, 0xffe0ea], 0, 0.21, 0, 0.075, 0.05); oval(f, 0xffffff, 0, 0.27, 0, 0.055, 0.045); oval(f, verm, 0, 0.33, 0, 0.025); pin(f, 0.01, 0.16, sun, 0.05, 0.31, 0, 0, -0.4) }); f.at(0.18, 0.72, -0.06, 0, () => { f.lathe([[0.07, 0], [0.08, 0.01]], white, 0, 0, 0); f.lathe([[0.03, 0.01], [0.055, 0.07], [0, 0.05]], [0xf0708f, 0xffc4d2], 0, 0, 0) })
    for (const s of pm) f.at(s * 0.78, 0, 0, 0, () => { pin(f, 0.21, 0.05, [0xf0708f, 0xffc4d2], 0, 0.43, 0); for (let j = 0; j < 4; j++) wire(f, [[0.15 * sin(j * H + 0.78), 0.42, 0.15 * cos(j * H + 0.78)], [0.2 * sin(j * H + 0.78), 0, 0.2 * cos(j * H + 0.78)]], 0.018, 0xffffff, 1); wire(f, [[s * 0.17, 0.42, -0.14], [s * 0.21, 0.86, -0.12], [s * 0.22, 0.95, 0], [s * 0.21, 0.86, 0.12], [s * 0.17, 0.42, 0.14]], 0.02, 0xffffff, 10); f.at(s * 0.21, 0.68, 0, s * H, 0.6, () => { for (const q of pm) oval(f, [0xf0708f, 0xffa0b8], q * 0.07, 0.05, 0, 0.09, 0.09, 0.03); f.cone(0.13, 0.18, [0xf0708f, 0xffa0b8], 0, -0.06, 0, PI, 0, 0, { scale: [1, 1, 0.24] }) }) })
  }
  // Radio parts: shallow drawers full of colour, coils of wire, an old wireless set
  function radio (f) {
    shadow(f, 0.95, 0.6); f.box(1.7, 0.7, 0.7, wood, 0, 0.38, 0); f.turn(0, 0.82, 0.02, 0.36, 0, 0, () => { f.box(1.7, 0.08, 0.8, wood, 0, 0, 0); for (let r = 0; r < 4; r++) for (let j = 0; j < 8; j++) { f.box(0.18, 0.05, 0.16, white, -0.72 + j * 0.206, 0.05, -0.29 + r * 0.19); for (let m = 0; m < 3; m++) oval(f, NEON[(j * 5 + r * 3 + m) % 6], -0.77 + j * 0.206 + m * 0.05, 0.09, -0.29 + r * 0.19, 0.024) } })
    for (const s of pm) f.box(0.08, 2.1, 0.08, beam, s * 0.82, 1.05, -0.3); f.turn(0, 2.16, 0.12, 0.2, 0, 0, () => { f.box(1.9, 0.05, 1.1, [0x2f86c4, 0x86ccf4], 0, 0, 0); row(5, (j, a) => f.box(0.19, 0.055, 1.11, 0xffffff, a * 0.38, 0.003, 0)) }); f.box(1.6, 0.05, 0.28, wood, 0, 1.5, -0.3)
    f.at(-0.45, 1.53, -0.28, 0, () => { f.soft(0.56, 0.36, 0.22, 0.06, [0x7a4a2c, 0xb87848], 0, 0.18, 0); f.ring(0.1, 0.02, sun, -0.12, 0.19, 0.115); pin(f, 0.09, 0.02, dark, -0.12, 0.19, 0.11, H); glow(f, () => f.box(0.2, 0.1, 0.02, 0xffe9a0, 0.13, 0.24, 0.115)); for (const x of [0.07, 0.19]) pin(f, 0.03, 0.03, sun, x, 0.1, 0.12, H); wire(f, [[0.2, 0.36, 0], [0.36, 0.7, -0.02]], 0.01, steel, 1) })
    row(4, (j, a) => { f.ring(0.09, 0.028, [verm, 0x3fa06a, sun, 0x3a8fd0][j], 0.38 + (j % 2) * 0.24, 1.62 + (j >> 1) * 0.07, -0.26, H) }); for (let j = 0; j < 5; j++) wire(f, [[-0.7 + j * 0.34, 2.05, 0.4], [-0.68 + j * 0.34, 1.86, 0.42], [-0.72 + j * 0.34, 1.74, 0.42]], 0.018, NEON[j], 5); glow(f, () => oval(f, bulb, 0, 1.94, 0.3, 0.07))
  }
  // Sushi at a counter: open to the avenue, the cook on his card behind it
  function sushi (f) {
    const roll = (x, y, z, c) => { oval(f, [0xf0ece0, 0xffffff], x, y + 0.03, z, 0.075, 0.035, 0.045); f.soft(0.16, 0.035, 0.09, 0.016, c, x, y + 0.072, z) }; shadow(f, 1.8, 1.3)
    f.box(3.1, 0.2, 2.5, [0x5a5f6a, 0x8d95a0], 0, 0.06, 0); f.box(3, 2.5, 0.1, [0xd9c8a4, 0xf6ecd2], 0, 1.4, -1.15); for (const s of pm) { f.box(0.1, 2.5, 1.5, [0xd9c8a4, 0xf6ecd2], s * 1.45, 1.4, -0.45); f.box(0.13, 2.6, 0.13, beam, s * 1.45, 1.4, 1.0); f.box(0.13, 0.13, 2.3, beam, s * 1.45, 2.62, -0.05) } f.box(3.1, 0.16, 0.13, beam, 0, 2.62, 1)
    f.turn(0, 3.0, 0.42, 0.42, 0, 0, () => { f.box(3.5, 0.08, 1.7, tile, 0, 0, 0); row(13, (j, a) => pin(f, 0.045, 1.7, [0x3a4858, 0x718799], a * 0.27, 0.06, 0, H)) }); f.turn(0, 3.0, -0.78, -0.5, 0, 0, () => f.box(3.5, 0.08, 1.3, tile, 0, 0, 0)); pin(f, 0.09, 3.5, [0x3a4858, 0x718799], 0, 3.32, -0.3, 0, H)
    f.box(2.7, 0.8, 0.36, wood, 0, 0.56, 0.42); f.box(2.9, 0.08, 0.6, [0xc49a6a, 0xf0cc98], 0, 1.0, 0.44); row(14, (j, a) => f.box(0.03, 0.72, 0.03, beam, a * 0.19, 0.56, 0.62)); f.box(2.3, 0.22, 0.26, white, 0, 1.15, 0.2); f.as('glass', () => f.box(2.3, 0.26, 0.28, 0xe8fbff, 0, 1.36, 0.2)); row(8, (j, a) => roll(a * 0.27, 1.26, 0.2, [0xff8a5a, 0xe03a3a, 0xffd75a, 0xffb4a0][j % 4]))
    for (const x of [-0.9, 0.9]) { f.box(0.42, 0.04, 0.2, dark, x, 1.07, 0.56).box(0.04, 0.05, 0.18, dark, x - 0.15, 1.04, 0.56); roll(x - 0.1, 1.09, 0.56, 0xff8a5a); roll(x + 0.09, 1.09, 0.56, 0xe03a3a) } f.lathe([[0.05, 0], [0.06, 0.13], [0, 0.1]], [0x2f6b62, 0x8cc4a8], 0.25, 1.04, 0.56); f.lathe([[0.03, 0], [0.045, 0.09], [0.02, 0.13]], dark, -0.25, 1.04, 0.5)
    for (const x of [-0.9, 0, 0.9]) { pin(f, 0.2, 0.08, verm, x, 0.66, 1.0); pin(f, 0.04, 0.5, steel, x, 0.4, 1.0); f.lathe([[0.18, 0], [0.16, 0.03], [0.04, 0.05]], steel, x, 0.15, 1.0) } noren(f, 0, 2.5, 1.02, 2.5, 0x1f4f86, 5); for (const s of pm) lantern(f, s * 1.62, 2.25, 1.12, 1)
    f.box(2.4, 0.05, 0.26, wood, 0, 1.95, -1.0); row(9, (j, a) => { if (j % 3 === 2) f.lathe([[0.06, 0], [0.08, 0.16], [0.03, 0.26], [0.03, 0.32]], [[0x2f6b62, 0x8cc4a8], [0x7a4a2c, 0xc08a58]][j % 2], a * 0.25, 1.97, -1.0); else for (let m = 0; m < 3; m++) f.lathe([[0.05, 0], [0.11, 0.03], [0, 0.015]], m % 2 ? [0x3a6fa8, 0x9cc8ea] : white, a * 0.25, 1.98 + m * 0.035, -1.0) }); glow(f, () => { for (const x of [-0.8, 0.8]) oval(f, bulb, x, 2.34, 0.2, 0.09, 0.07) })
  }
  // As big as life, from the lid of a box: white and blue, a shield on one arm, the other fist up
  function robot (f) {
    const blue = [0x2f56b8, 0x6f94ec]; const grey = [0x5a6274, 0x8d96a8]; f.shade(0.85); f.soft(1.3, 0.34, 1.24, 0.05, dark, 0, 0.17, 0); glow(f, () => row(10, (j, m, a) => oval(f, NEON[j % 2], 0.58 * sin(a), 0.35, 0.55 * cos(a), 0.03)))
    f.at(0, 0.34, 0, 0, 1, () => {
      for (const s of pm) f.at(s * 0.2, 0, s * 0.06, s * 0.12, () => { f.soft(0.24, 0.15, 0.44, 0.05, verm, 0, 0.075, 0.05); f.soft(0.21, 0.52, 0.24, 0.05, white, 0, 0.42, 0); f.soft(0.23, 0.16, 0.1, 0.03, blue, 0, 0.66, 0.1); f.soft(0.17, 0.34, 0.2, 0.04, grey, 0, 0.82, 0); f.soft(0.2, 0.28, 0.23, 0.05, white, 0, 0.9, 0) })
      f.soft(0.4, 0.18, 0.28, 0.05, white, 0, 1.08, 0); f.soft(0.12, 0.2, 0.31, 0.03, verm, 0, 1.06, 0.01); for (const s of pm) f.turn(s * 0.2, 1.02, 0.1, -0.12, 0, s * 0.12, 1, () => f.soft(0.17, 0.26, 0.06, 0.02, white, 0, 0, 0))
      f.soft(0.34, 0.2, 0.26, 0.04, verm, 0, 1.26, 0); f.soft(0.58, 0.32, 0.36, 0.07, blue, 0, 1.5, 0); for (const s of pm) { f.soft(0.17, 0.11, 0.06, 0.02, sun, s * 0.16, 1.55, 0.18); for (const y of [0, 0.035]) f.box(0.13, 0.012, 0.02, dark, s * 0.16, 1.535 + y, 0.215) } f.soft(0.4, 0.5, 0.2, 0.05, white, 0, 1.55, -0.25); for (const s of pm) f.rod(0.035, 0.035, 0.42, white, s * 0.14, 1.95, -0.28, 0.12)
      for (const s of pm) f.at(s * 0.42, 1.55, 0, 0, () => { // one fist up, one arm with the shield
        f.soft(0.24, 0.26, 0.32, 0.06, white, 0, 0.02, 0); const up = s > 0; f.turn(s * 0.05, 0, 0, up ? -2.75 : -0.35, 0, s * 0.14, 1, () => { f.soft(0.14, 0.26, 0.16, 0.04, grey, 0, -0.2, 0); f.soft(0.19, 0.34, 0.2, 0.05, white, 0, -0.46, 0); f.soft(0.15, 0.14, 0.16, 0.05, grey, 0, -0.68, 0) })
        if (!up) f.turn(-0.16, -0.42, 0.16, 0, -0.9, 0, 1, () => { f.plate([[0, -0.5], [0.2, -0.28], [0.22, 0.3], [0, 0.42], [-0.22, 0.3], [-0.2, -0.28]], 0.05, verm, 0, 0, 0); f.plate([[0, -0.36], [0.12, -0.2], [0.13, 0.2], [0, 0.29], [-0.13, 0.2], [-0.12, -0.2]], 0.05, white, 0, 0, 0.03); f.star(0.09, sun, 0, 0, 0.07) })
      })
      f.soft(0.22, 0.25, 0.25, 0.07, white, 0, 1.82, 0); f.soft(0.17, 0.05, 0.05, 0.02, dark, 0, 1.83, 0.115); glow(f, () => { for (const s of pm) f.box(0.055, 0.025, 0.02, 0xffe14a, s * 0.042, 1.835, 0.145, 0, 0, s * 0.2) }); f.soft(0.07, 0.05, 0.06, 0.02, verm, 0, 1.72, 0.12); f.soft(0.06, 0.12, 0.2, 0.02, verm, 0, 1.96, 0.02); for (const s of pm) { f.plate([[0, 0], [0.24, 0.17], [0.21, 0.19], [0, 0.06]].map(([x, y]) => [x * s, y]), 0.02, sun, s * 0.02, 1.9, 0.13); f.soft(0.05, 0.12, 0.12, 0.02, grey, s * 0.125, 1.82, 0) }
    })
  }
  function sign (f) { // the station's exit, white and green
    shadow(f, 0.5, 0.25); for (const s of pm) pin(f, 0.045, 2.3, steel, s * 0.78, 1.15, 0); f.box(1.9, 0.72, 0.12, white, 0, 2.2, 0); f.box(1.92, 0.12, 0.13, [0x3f9a3a, 0x8fd060], 0, 1.9, 0)
  }

  // ----- what is written on it all -----
  const poster = (img, t, bg, rays, more = {}) => ({ img, t, bg, rays, fg: INK, from: 0.56, ...more })
  const SHOWS = [ // the game hall, the maid café
    [poster('foxboy', '忍', '#ff9a3a', '#ffbe74'), { t: '1回 100円', bg: '#ffe14a', fg: '#c82a4a' }, poster('singer', '音ゲー大会', '#35c8d8', '#7ae4ee'), { t: 'レトロ ゲーム', bg: '#1b2a68', fg: '#6af0ff' }],
    [poster('maid', 'おかえりなさい', '#ffd3df', '#ffe8ee'), { t: '紅茶 プリン\nオムライス', bg: '#fff6ea', fg: '#c84a6a' }, { t: '猫耳の日', bg: '#f0708f', fg: '#ffffff' }]
  ]
  // of the figure houses there are several: each has a name of its own, [over the roof, down the fin]
  const OTHERS = `ラジオ会舘|アニメ;プラモの城|プラモ;まんが塔|まんが;アニメ横丁|限定グッズ;フィギュア館|フィギュア;カードの塔|カード;模型小路|模型;コミック館|コミック;ドール工房|ドール;電波会館|電子部品;ガチャの森|ガチャ;特撮倉庫|特撮;声の館|声優;ロボ堂|ロボット;夢の本棚|古本;原画の店|原画;同人広場|同人誌;ジオラマ城|ジオラマ;玩具の宝島|玩具;宇宙模型|宇宙船;シール御殿|シール;衣装の館|衣装;怪獣の店|怪獣;鉄道模型 銀河|鉄道`.split(';').map((q) => q.split('|'))
  const COATS = [['#c8352a', '#ffffff'], ['#ffffff', '#1f6a5a'], ['#ffe14a', '#2f3f9a'], ['#231c3a', '#6af0ff'], ['#2f56b8', '#ffffff'], ['#ffffff', '#e8507a'], ['#f08a2a', '#ffffff']]
  const NAMES = [['ゲームの星', 'ゲーム', '#ffe14a', '#2f3f9a'], ['メイドの家', 'メイド喫茶', '#ffffff', '#e8507a']]
  // a picture as wide as the floor, or the windows with a tenant's band under them
  function show (f, o, k, y, w, lit, who) {
    const own = o.cafe ? SHOWS[1][k] : o.games ? SHOWS[0][k] : null; const p = k % 2 ? null : own && own.img ? own : Ads.picture()
    if (p) {
      const h = 1.1; f.box(w + 0.02, h + 0.06, 0.16, dark, 0, y, 0.08); rim(f, 0, y, 0.15, w - 0.1, h - 0.06, 0.05, 0.05, 0x8a97a8); const at = { at: [0, y, 0.18], w: w - 0.12, h: h - 0.08, dots: 100 }
      f.sign(p.img ? { img: p.img, t: p.t, bg: p.bg, rays: p.rays, fg: INK, from: 0.56, ...at } : { kind: 'ad', t: p.t, sub: p.sub, icon: p.icon, bg: '#fff6dc', fg: INK, ...at }); return
    }
    casement(f, 0, y + 0.23, 0, w - 0.1, 0.62, { n: 4, lit: lit(k, 1), trim: o.sash, deep: DEEP, cloth: (k + o.floors) % 4 })
    if (own) f.box(w - 0.02, 0.44, 0.12, dark, 0, y - 0.36, 0.09).sign({ t: own.t.replace('\n', ' '), at: [0, y - 0.36, 0.162], w: w - 0.1, h: 0.36, bg: own.bg, fg: own.fg, dots: 110 }); else Ads.band(f, who(k), 0, y - 0.36, 0.06, w - 0.1, 0.36)
  }
  function tower (f, i) {
    const o = HOUSES[i]; const h = tallOf(o); const no = o.cafe || o.games ? -1 : Ads.turn('akiba'); const [name, tall, bg, fg] = o.games ? NAMES[0] : o.cafe ? NAMES[1] : [...OTHERS[no % OTHERS.length], ...COATS[no % COATS.length]]
    house(f, i, show, Ads.lodgers()); const s = i % 2 ? -1 : 1; const n = Math.min(3.2, h - 3.6); const [a, b] = fg === '#ffffff' ? [bg, fg] : [fg, bg]
    for (const q of [0, 1]) f.sign({ t: name, at: [0, h + 1.05, D / 2 - (q ? 0.362 : 0.238)], ry: q * PI, w: o.w - 0.4, h: 1.26, bg, fg, rim: fg, dots: 100 })
    for (const q of pm) f.sign({ t: tall, down: true, at: [s * (o.w - POST) / 2 + q * 0.088, 3.1 + n / 2, D / 2 + 0.36], w: 0.44, h: n + 0.04, ry: q * H, bg: a, fg: b, dots: 100 })
    if (o.cafe) f.sign({ t: '本日のおすすめ\nいちごパフェ', at: [-0.78, 0.6, D / 2 + 0.05], w: 0.9, h: 0.5, bg: '#4a2a34', fg: '#ffd3df', dim: true, dots: 100 }); else if (!o.games) { Ads.flag(f, -s * (o.w / 2 - 0.06), D / 2 + 0.82, i, 5, s); if (no % 2) Ads.easel(f, s * (o.w / 2 - 0.45), D / 2 + 0.75, 5, s * -0.2) }
  }
  const SMALL = [
    [{ t: '秋葉原駅\n電気街口', at: [0, 2.23, 0.07], w: 1.7, h: 0.6, bg: '#ffffff', fg: '#1a1a24', dim: true }, { t: 'Akihabara', at: [0, 2.23, -0.07], w: 1.7, h: 0.6, ry: PI, bg: '#ffffff', fg: '#1a1a24', dim: true }],
    [{ t: 'ラジオ部品', at: [0, 2.06, 0.68], w: 1.3, h: 0.24, rx: 0.1, bg: '#c8352a', fg: '#ffffff', dim: true }],
    [{ t: 'すし', at: [0, 3.0, 1.27], w: 1.4, h: 0.58, bg: '#fff6dc', fg: '#c8352a', rim: '#8a5a3a' }, ...['まぐろ', 'さけ', 'たまご', 'えび', 'いくら', 'あなご'].map((t, j) => ({ t, down: true, at: [-0.95 + j * 0.38, 1.62, -1.09], w: 0.2, h: 0.5, bg: CREAM, fg: INK, dim: true }))],
    [{ t: '実物大', at: [0, 0.2, 0.632], w: 0.8, h: 0.22, bg: '#ffe14a', fg: INK, dim: true }]
  ]
  const hung = (draw, list, dots) => (f, i) => { draw(f, i); for (const b of list(i)) f.sign({ dots, ...b }) }
  const LITTLE = { sign, radio, sushi, robot }
  // name: one of LITTLE
  const small = (f, name) => hung(LITTLE[name], () => SMALL[Object.keys(LITTLE).indexOf(name)], 170)(f, 0)
  return { cafe: (f) => tower(f, HOUSES.length - 1), terrace, tower, small }
})()
if (typeof window !== 'undefined') window.Akihabara = Akihabara
