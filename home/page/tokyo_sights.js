// What one knows Tokyo by, and what stands in every street of it today: drawn here, set out in tokyo.js.
// Each: (f, i) => draws one at the origin, its front to +z; i makes copies differ.
/* global Shitamachi */
'use strict'
const Sights = (() => {
  const { sin, cos, PI, H, pm, row, oak, beam, dark, tile, edge, plaster, copper, verm, sun, bulb, pane, shadow, cut, roof, sash, pin, oval, wire, lantern, noren, pot, bike } = Shitamachi
  const red = [0xc23524, 0xf0563a]; const orange = [0xe2512c, 0xff7a3e]; const white = [0xdfe3ea, 0xffffff]; const stone = [0x8c8f98, 0xc6c7ca]; const steel = [0x7f8fa3, 0xd5dee8]
  const green = [0x2f6b62, 0x5fa58c]; const gold = [0xc98a2e, 0xffdc77]; const brick = [0xa04a38, 0xcf6d50]; const blossom = [0xffc2d4, 0xfff0f4]
  const NEON = [0x35e0ff, 0xff4fa8, 0xffe14a, 0x7dff8a, 0xff7a35, 0xb18cff]
  const glow = (f, fn) => f.as('glow', () => fn(f))
  // a hipped roof with corners turned up: rows of tiles run down all four sides
  function hip (f, w, d, y, h, c = tile, ridge = 0.45) {
    const N = 7; const up = (u, v) => 0.34 * Math.pow(Math.abs(u), 5) * Math.pow(1 - v, 3)
    for (const [a, wide, deep] of [[0, w, d], [PI, w, d], [H, d, w], [-H, d, w]]) {
      const top = a === 0 || a === PI ? w * ridge / 2 : 0.05
      f.at(0, y, 0, a, () => {
        for (let k = 0; k < N; k++) {
          const v = k / N; const v2 = (k + 1) / N; const line = (t) => h * (0.62 * t + 0.38 * t * t); const half = (t) => wide / 2 + (top - wide / 2) * t; const out = (t) => deep / 2 * (1 - t)
          const y1 = line(v); const y2 = line(v2); const z1 = out(v); const z2 = out(v2); const m = (half(v) + half(v2)) / 2; const tilt = Math.atan2(y2 - y1, z1 - z2)
          f.box(m * 2 + 0.06, 0.14, Math.hypot(y2 - y1, z1 - z2) + 0.05, k % 2 ? c : edge, 0, (y1 + y2) / 2, (z1 + z2) / 2, tilt)
          if (!k) { f.box(wide, 0.12, 0.2, beam, 0, -0.1, z1 - 0.16); for (const s of pm) f.box(0.7, 0.13, 0.36, c, s * (wide / 2 - 0.22), up(1, 0) * 0.42, z1 - 0.12, tilt * 0.4, 0, s * 0.42) }
        }
        const n = Math.floor(wide / 0.42); row(n, (i, u) => { const x = u * 0.42; const reach = Math.min(1, (wide / 2 - Math.abs(x)) / (wide / 2 - top || 1)); if (reach > 0.12) wire(f, [0, 0.5, 1].map((t) => { const q = t * reach; return [x, h * (0.62 * q + 0.38 * q * q) + 0.1, deep / 2 * (1 - q)] }), 0.05, edge, 4) })
      })
    }
    f.box(w * ridge + 0.3, 0.3, 0.3, edge, 0, y + h + 0.08, 0); for (const s of pm) f.box(0.16, 0.5, 0.36, gold, s * (w * ridge / 2 + 0.16), y + h + 0.24, 0)
  }
  // red pillars, brackets and beams of a temple
  function pillars (f, xs, z, h, r = 0.17) { for (const x of xs) { pin(f, r, h, red, x, h / 2, z); pin(f, r * 1.5, 0.2, stone, x, 0.06, z); f.box(0.62, 0.13, 0.34, red, x, h + 0.02, z).box(0.92, 0.12, 0.3, green, x, h + 0.16, z); pin(f, r * 1.04, 0.12, gold, x, h * 0.9, z) } }

  // the thunder gate of Asakusa: two guardians, the great red lantern, straw sandals behind
  function gate (f) {
    f.box(6, 0.2, 2.6, stone, -0, 0.02, 0); pillars(f, [-2.7, -1.3, 1.3, 2.7], 0.95, 3.7); pillars(f, [-2.7, -1.3, 1.3, 2.7], -0.95, 3.7)
    for (const s of pm) {
      f.box(1.36, 3.5, 1.7, red, s * 2, 1.8, -0.1).box(1.1, 2.5, 0.1, dark, s * 2, 1.75, 0.78); row(6, (j, a) => f.box(0.05, 2.5, 0.06, gold, s * 2 + a * 0.2, 1.75, 0.98)); f.box(1.4, 0.36, 0.3, green, s * 2, 0.36, 0.9)
      // the guardian: green or blue, robes flying
      const skin = s < 0 ? [0x4f9b84, 0x8fd2b0] : [0xc26a52, 0xf2a883]
      f.egg(0.3, 0.42, 0.2, skin, s * 2, 1.7, 0.72); f.egg(0.2, 0.23, 0.18, skin, s * 2, 2.32, 0.74); f.cone(0.36, 0.8, gold, s * 2, 1.12, 0.72); f.ring(0.42, 0.045, plaster, s * 2, 2.4, 0.68)
      for (const k of pm) { oval(f, 0xffffff, s * 2 + k * 0.08, 2.36, 0.91, 0.045); oval(f, dark, s * 2 + k * 0.08, 2.36, 0.945, 0.022); f.rod(0.07, 0.09, 0.62, skin, s * 2 + k * 0.38, 1.98, 0.72, 0, 0, k * -0.9) }
      lantern(f, s * 2, 3.2, 1.35, 1.1)
    }
    f.box(6.1, 0.36, 2.3, red, 0, 3.98, 0).box(5.6, 0.5, 0.12, green, 0, 3.62, 1.02); row(13, (j, a) => f.box(0.28, 0.2, 0.18, j % 2 ? gold : green, a * 0.46, 4.02, 1.2)); row(15, (j, a) => f.box(0.1, 0.11, 0.5, red, a * 0.42, 4.24, 1.36))
    hip(f, 7.4, 4.3, 4.3, 1.7, green, 0.6)
    // the lantern itself, ribbed, black bands with gold fittings, the gate's two characters
    f.at(0, 2.86, 0.1, 0, 1, () => {
      glow(f, () => f.lathe([[0.42, -0.92], [0.72, -0.76], [0.86, -0.4], [0.9, 0], [0.86, 0.4], [0.72, 0.76], [0.42, 0.92]], [0xd62a1c, 0xff5a3a], 0, 0, 0)); row(9, (j, a) => { const y = a * 0.17; f.ring(0.9 - 0.32 * Math.pow(Math.abs(a) / 4, 3), 0.016, 0xa81c14, 0, y, 0, H) })
      for (const s of pm) { pin(f, 0.5, 0.22, dark, 0, s * 0.98, 0); f.ring(0.49, 0.035, gold, 0, s * 0.92, 0, H); row(8, (j, m, a) => oval(f, gold, 0.5 * sin(a), s * 0.99, 0.5 * cos(a), 0.05)) }
      const ink = (x, y, w, h, z = 0.9) => f.box(w, h, 0.07, dark, x, y, z)
      // rain over field (thunder) above, gate below: strokes as plates
      ink(0, 0.62, 0.36, 0.06, 0.82); ink(0, 0.5, 0.56, 0.055, 0.86); for (const s of pm) { ink(s * 0.27, 0.44, 0.055, 0.14, 0.86); ink(s * 0.13, 0.42, 0.09, 0.04, 0.88); ink(s * 0.13, 0.34, 0.09, 0.04, 0.89) } ink(0, 0.46, 0.055, 0.28, 0.88)
      ink(0, 0.23, 0.44, 0.05); ink(0, 0.12, 0.44, 0.045); ink(0, 0.01, 0.44, 0.05); for (const s of pm) ink(s * 0.2, 0.12, 0.05, 0.25); ink(0, 0.12, 0.05, 0.25)
      for (const s of pm) { ink(s * 0.28, -0.4, 0.055, 0.62); ink(s * 0.18, -0.13, 0.2, 0.045); ink(s * 0.18, -0.24, 0.2, 0.04); ink(s * 0.18, -0.35, 0.2, 0.045); ink(s * 0.09, -0.24, 0.045, 0.26) } ink(0.23, -0.7, 0.13, 0.05, 0.86)
      for (let j = 0; j < 9; j++) wire(f, [[-0.16 + j * 0.04, -1.08, 0], [-0.18 + j * 0.045, -1.4, 0]], 0.02, gold, 2)
    }); pin(f, 0.03, 0.4, dark, 0, 3.98, 0.1)
  }

  // two narrow shops of the lane to the temple, wares spilling out
  function stall (f, i) {
    const c = [verm, copper, sun, tile, 0xe88aa6][i % 5]; const kind = i % 6; shadow(f, 1.1, 1)
    f.box(1.96, 3.2, 1.5, plaster, 0, 1.55, -0.1).box(1.74, 2.0, 0.1, [0xffc56a, 0xfff0c0], 0, 1.5, 0.62); for (const s of pm) f.box(0.12, 3.3, 0.14, red, s * 0.94, 1.6, 0.66)
    f.box(2.1, 0.2, 1.8, tile, 0, 3.26, -0.05).box(2.1, 0.5, 0.14, c, 0, 2.98, 0.76); glow(f, () => row(4, (j, a) => f.box(0.34, 0.3, 0.05, plaster, a * 0.44, 2.98, 0.85))); roof(f, 2.1, 2, 3.3, 0.62, i % 2 ? tile : 0x5b8a80)
    row(5, (j, a) => f.box(0.41, 0.08, 0.8, j % 2 ? plaster : c, a * 0.41, 2.62, 1.0, 0.36)); f.box(1.8, 0.72, 0.6, oak, 0, 0.34, 0.92).box(1.88, 0.08, 0.7, beam, 0, 0.74, 0.92)
    if (kind === 0) row(6, (j, a) => { const x = a * 0.29; for (const s of pm) f.at(x, 1.7 + s * 0.24, 0.72, 0, () => { f.add(new THREE.CircleGeometry(0.19, 10, 0.35, 2.45), [verm, copper, sun][(j + (s > 0 ? 1 : 0)) % 3], 0, 0, 0); pin(f, 0.012, 0.2, beam, 0, -0.02, 0.01) }) }) // fans
    if (kind === 1) row(10, (j) => { const x = j % 5 * 0.34 - 0.68; pin(f, 0.13, 0.05, [0xb3702e, 0xe9b45c], x, 0.84 + (j > 4 ? 0.05 : 0), 0.8 + (j > 4 ? 0.26 : 0)); pin(f, 0.13, 0.05, [0x7c4a24, 0xd59a48], x, 0.89, 0.8 + (j > 4 ? 0.26 : 0)) }) // rice crackers
    if (kind === 2) row(8, (j, a) => { const x = a * 0.21; const y = 0.78 + (j % 2) * 0.02; pin(f, 0.075, 0.22, [verm, copper, 0xe88aa6, sun][j % 4], x, y + 0.11, 0.9); oval(f, 0xffe4c8, x, y + 0.31, 0.9, 0.09); f.dome(0.095, dark, x, y + 0.32, 0.9); for (const s of pm) oval(f, dark, x + s * 0.03, y + 0.31, 0.985, 0.011) }) // kokeshi dolls
    if (kind === 3) row(6, (j, a) => { const x = a * 0.29; wire(f, [[x, 2.5, 1.0], [x, 2.24, 1.0]], 0.01, dark, 1); f.as('glass', () => f.dome(0.1, [0x5fc8e8, 0xffffff], x, 2.14, 1.0)); f.box(0.07, 0.24, 0.01, [verm, sun, copper][j % 3], x, 1.92, 1.0, 0, 0.4) }) // wind chimes
    if (kind === 4) row(9, (j, a) => oval(f, [0xf7a8bd, 0xfff3dc, 0x9fcf7a][j % 3], (j % 3 - 1) * 0.13 + (Math.floor(j / 3) - 1) * 0.56, 0.86, 0.92, 0.07)) // dumplings on sticks
    if (kind === 5) row(6, (j) => { const x = j % 3 * 0.5 - 0.5; const y = 1.3 + Math.floor(j / 3) * 0.55; f.egg(0.16, 0.2, 0.08, [plaster, verm, 0xf3d7c0][j % 3], x, y, 0.72); for (const s of pm) f.box(0.07, 0.02, 0.03, dark, x + s * 0.06, y + 0.04, 0.8, 0, 0, s * 0.2); f.box(0.06, 0.02, 0.03, 0xc23524, x, y - 0.08, 0.8) }) // plain masks
    lantern(f, i % 2 ? 0.8 : -0.8, 2.2, 1.0, 0.66, i % 3 ? verm : sun); if (i % 3 === 0) pot(f, 0.84, 1.36, 0.55, 0xe88aa6)
  }
  // fish-shaped cakes, hot from the iron plates
  function taiyaki (f) {
    f.box(2.1, 0.92, 0.9, oak, 0, 0.42, 0.2).box(2.2, 0.1, 1.05, beam, 0, 0.92, 0.2); for (const s of pm) f.box(0.1, 2.7, 0.1, oak, s * 1.02, 1.3, -0.3).box(0.1, 2.4, 0.1, oak, s * 1.02, 1.15, 0.66); f.box(2.1, 2.2, 0.08, plaster, 0, 1.4, -0.36)
    const fish = (x, y, z, a = 0) => f.at(x, y, z, a, () => { f.egg(0.16, 0.05, 0.09, [0xb86f2c, 0xf0b45a], 0, 0, 0); f.cone(0.085, 0.13, 0xd08a3c, -0.19, 0, 0, 0, 0, -H); oval(f, dark, 0.09, 0.045, 0.02, 0.013); for (let j = 0; j < 3; j++) f.ring(0.045, 0.008, 0x9a5a24, -0.02 - j * 0.05, 0.045, 0, H, 0, 0, PI) })
    f.box(1.0, 0.1, 0.7, dark, -0.42, 1.01, 0.2); row(6, (j) => fish(-0.72 + j % 3 * 0.31, 1.08, 0.04 + Math.floor(j / 3) * 0.3)); f.box(0.7, 0.05, 0.6, plaster, 0.6, 1.0, 0.2); row(5, (j) => fish(0.42 + j % 3 * 0.2, 1.06 + Math.floor(j / 3) * 0.07, 0.2, 0.5 * j))
    for (const s of pm) f.box(2.4, 0.1, 0.76, s < 0 ? tile : verm, 0, 2.66, 0.18 + s * 0.34, s * 0.4); row(6, (j, a) => f.box(0.35, 0.22, 0.04, j % 2 ? plaster : verm, a * 0.36, 2.42, 0.9)); noren(f, 0, 2.3, 0.72, 1.4, verm, 4)
    f.at(0, 3.2, 0.3, 0, 3, () => { f.egg(0.16, 0.09, 0.05, [0xb86f2c, 0xf6c26a], 0, 0, 0); f.cone(0.085, 0.13, 0xd08a3c, -0.19, 0, 0, 0, 0, -H, { scale: [1, 1, 0.5] }); oval(f, dark, 0.09, 0.02, 0.045, 0.014) }); for (const s of pm) lantern(f, s * 0.92, 2.05, 0.84, 0.8, s < 0 ? verm : sun)
  }

  // the great hall: stairs, red pillars, a mighty tiled roof
  function hall (f) {
    shadow(f, 4, 3.2); f.box(7, 0.9, 5, stone, 0, 0.35, -0.2); row(5, (j) => f.box(3, 0.17, 0.3, stone, 0, 0.09 + j * 0.17, 3.52 - j * 0.28)); f.box(5.9, 3.4, 3.4, red, 0, 2.5, -0.7)
    f.at(0, 0.8, 0, 0, () => { pillars(f, [-3, -1.8, -0.75, 0.75, 1.8, 3], 1.75, 3.3); for (const s of pm) { sash(f, s * 2.35, 1.6, 1.0, 0.95, 2.5, [0xffb446, 0xfff5c2]) } glow(f, () => f.box(2.6, 2.7, 0.1, [0xff9a3a, 0xffe7a0], 0, 1.5, 1.02)); f.box(1.7, 0.6, 0.5, oak, 0, 0.36, 1.2); row(5, (j, a) => f.box(0.05, 0.07, 0.5, beam, a * 0.3, 0.68, 1.2)); f.egg(0.2, 0.32, 0.16, gold, 0, 1.7, 1.1); f.ring(0.36, 0.03, gold, 0, 1.86, 1.08) })
    for (const s of pm) { wire(f, row(8, (j) => [s * 3.35, 1.25, -2.4 + j * 0.68]), 0.06, verm); row(8, (j) => pin(f, 0.045, 0.5, verm, s * 3.35, 1.05, -2.4 + j * 0.68)); lantern(f, s * 1.3, 3.55, 2.2, 1.5) }
    f.at(0, 3.6, 2.05, 0, () => { glow(f, () => f.lathe([[0.3, -0.62], [0.56, -0.44], [0.62, 0], [0.56, 0.44], [0.3, 0.62]], [0xd62a1c, 0xff5a3a], 0, 0, 0)); for (const s of pm) pin(f, 0.36, 0.14, dark, 0, s * 0.66, 0) })
    f.box(6.6, 0.4, 4.6, red, 0, 4.38, -0.3); row(15, (j, a) => f.box(0.13, 0.14, 0.6, plaster, a * 0.46, 4.46, 2.1)); hip(f, 8.6, 6.4, 4.6, 3, 0x5a6d86, 0.5); f.at(0, 5.9, 0.9, 0, () => { cut(f, [[-1.7, 0], [0, 1.25], [1.7, 0]], 0.2, plaster, 0, 0, 0.7); f.box(0.24, 0.6, 0.1, gold, 0, 0.72, 0.84); for (const s of pm) f.box(2.25, 0.18, 1.8, 0x5a6d86, s * 0.9, 0.66, 0.1, 0, 0, -s * 0.63) })
  }
  // five storeys, a spire with nine rings
  function pagoda (f) {
    shadow(f, 1.9); f.box(3.3, 0.5, 3.3, stone, 0, 0.15, 0); let y = 0.4
    for (let k = 0; k < 5; k++) {
      const w = 2.3 - k * 0.22; f.box(w, 1.16, w, red, 0, y + 0.58, 0); for (const a of [0, H, PI, -H]) f.at(0, y, 0, a, () => { f.box(0.6, 0.86, 0.06, k ? gold : green, 0, 0.5, w / 2 + 0.02); for (const s of pm) { f.box(0.44, 0.5, 0.05, plaster, s * w * 0.33, 0.62, w / 2 + 0.02); row(3, (j, u) => f.box(0.03, 0.5, 0.03, 0x2f6b62, s * w * 0.33 + u * 0.13, 0.62, w / 2 + 0.06)) } if (k) { f.box(w + 0.5, 0.05, 0.05, verm, 0, 0.36, w / 2 + 0.26); row(6, (j, u) => f.box(0.04, 0.32, 0.04, verm, u * (w + 0.4) / 5.2, 0.2, w / 2 + 0.26)) } row(7, (j, u) => f.box(0.09, 0.1, 0.4, red, u * w / 6, 1.18, w / 2 + 0.28)) })
      hip(f, w + 1.5, w + 1.5, y + 1.22, 0.62, 0x5a6d86, 0.12); for (const s of pm) for (const q of pm) pin(f, 0.05, 0.13, gold, s * (w / 2 + 0.68), y + 1.12, q * (w / 2 + 0.68)); y += 1.72
    }
    pin(f, 0.06, 2.6, gold, 0, y + 1.1, 0); row(7, (j) => f.ring(0.26 - j * 0.02, 0.035, gold, 0, y + 0.5 + j * 0.2, 0, H)); oval(f, gold, 0, y + 2.3, 0, 0.13)
  }
  // incense cauldron: people wave the smoke over their heads
  function censer (f) {
    f.box(1.5, 0.3, 1.5, stone, 0, 0.05, 0); f.lathe([[0.3, 0.2], [0.42, 0.5], [0.62, 0.72], [0.66, 0.98], [0.6, 1.02], [0.5, 0.9]], [0x4a5a56, 0x7d9a8a], 0, 0, 0); for (let j = 0; j < 9; j++) pin(f, 0.012, 0.42, verm, 0.32 * sin(j * 2.4) * ((j % 3 + 1) / 3), 1.15, 0.32 * cos(j * 2.4) * ((j % 3 + 1) / 3))
    for (const s of pm) for (const q of pm) pin(f, 0.06, 1.7, red, s * 0.62, 0.95, q * 0.62); hip(f, 2, 2, 1.8, 0.6, 0x5a6d86, 0.15)
  }

  // the tower: four curved legs of open lattice, two decks, orange and white
  function tower (f) {
    const wide = (y) => 0.17 + 2.35 * Math.pow(1 - Math.min(1, y / 13.2), 2.3); const tint = (y) => (y > 9.4 && y < 10.6) || (y > 11.6 && y < 12.4) || y > 13.6 ? white : (y > 6.6 && y < 7.6) ? white : orange
    const ys = [0, 1.1, 2.1, 3, 3.8, 4.5, 5.15, 5.8, 6.45, 7.1, 7.7, 8.3, 8.9, 9.5, 10.1, 10.7, 11.3, 11.9, 12.5]
    for (let k = 0; k + 1 < ys.length; k++) {
      const [a, b] = [ys[k], ys[k + 1]]; const [p, q] = [wide(a), wide(b)]; const c = tint((a + b) / 2)
      for (const r of [0, H, PI, -H]) f.at(0, 0, 0, r, () => {
        wire(f, [[p, a, p], [q, b, q]], k < 5 ? 0.13 : 0.08, c, 2); if (k) f.box(p * 2, 0.07, 0.07, c, 0, a, p)
        if (k > 2 || k === 1) f.as('small', () => { for (const s of pm) wire(f, [[s * p, a, p], [-s * q, b, q]], 0.045, c, 2) }); else if (k === 2) for (const s of pm) { wire(f, [[s * p, a, p], [0, b, q]], 0.04, c, 2) }
        if (k < 2) f.as('small', () => { for (const s of pm) for (const [m, n] of [[1, 0.62], [0.62, 1]]) wire(f, [[s * p * m, a, p], [s * q * n, b, q]], 0.035, c, 2); wire(f, [[p * 0.62, a, p], [q * 0.62, b, q]], 0.07, c, 2); wire(f, [[-p * 0.62, a, p], [-q * 0.62, b, q]], 0.07, c, 2) })
      })
    }
    for (const r of [0, H, PI, -H]) f.at(0, 0, 0, r, () => { wire(f, row(9, (j, u) => { const x = u * 0.4; return [x, 1.95 - x * x * 0.62, wide(1.5) - 0.02] }), 0.07, orange, 12); f.box(0.75, 0.35, 0.75, stone, 2.5, 0.08, 2.5); const w = 1.02; f.box(w * 2 + 0.2, 0.3, 0.12, white, 0, 6.5, w + 0.1); glow(f, () => row(8, (j, u) => f.box(0.2, 0.26, 0.06, bulb, u * 0.26, 6.86, w + 0.16))); f.box(w * 2 + 0.36, 0.13, 0.2, red, 0, 7.1, w + 0.12); glow(f, () => row(3, (j, u) => f.box(0.12, 0.16, 0.05, bulb, u * 0.18, 11.38, 0.36))) })
    f.box(2.2, 0.62, 2.2, white, 0, 6.72, 0).soft(0.72, 0.4, 0.72, 0.1, white, 0, 11.38, 0); pin(f, 0.1, 1.5, orange, 0, 13.2, 0); pin(f, 0.07, 1.3, white, 0, 14.4, 0); pin(f, 0.04, 0.9, orange, 0, 15.4, 0); glow(f, () => { oval(f, 0xff3021, 0, 15.9, 0, 0.09); for (const r of [0, H, PI, -H]) oval(f, bulb, 1.1 * sin(r), 6.35, 1.1 * cos(r), 0.09) })
    // the house between its feet
    f.box(2.5, 1.5, 2.5, white, 0, 0.7, 0); for (const r of [0, H, PI, -H]) f.at(0, 0, 0, r, () => { glow(f, () => f.box(2.1, 0.8, 0.05, pane, 0, 0.72, 1.27)); row(5, (j, u) => f.box(0.05, 0.85, 0.05, tile, u * 0.5, 0.72, 1.31)); f.box(2.7, 0.14, 0.4, red, 0, 1.36, 1.36) })
  }
  // the sky tree: a slender white net on three feet
  function skytree (f) {
    const R = (y) => y < 9 ? 1.3 - y * 0.075 : 0.62 - (y - 9) * 0.03; shadow(f, 1.8); const ys = row(17, (j) => j * 0.72)
    f.as('small', () => { for (let k = 0; k + 1 < ys.length; k++) for (let j = 0; j < 9; j++) { const a = j * PI * 2 / 9; const b = a + PI / 9 * (k % 2 ? 1 : -1); const p = R(ys[k]); const q = R(ys[k + 1]); wire(f, [[p * sin(a), ys[k], p * cos(a)], [q * sin(b), ys[k + 1], q * cos(b)]], 0.045, [0xa9c0d6, 0xf2f8ff], 1); if (j % 3 === 0) wire(f, [[p * sin(a), ys[k], p * cos(a)], [q * sin(a), ys[k + 1], q * cos(a)]], 0.07, white, 1) } })
    row(8, (j) => f.ring(R(j * 1.44), 0.04, white, 0, j * 1.44, 0, H)); pin(f, 0.34, 12, [0x8ea6c0, 0xc8d8e8], 0, 6, 0)
    f.lathe([[0.6, 10.2], [1.15, 10.7], [1.2, 11.1], [0.8, 11.4], [0.5, 11.42]], steel, 0, 0, 0); glow(f, () => f.ring(1.16, 0.06, 0x7fd8ff, 0, 10.9, 0, H)); f.lathe([[0.4, 12.5], [0.78, 12.9], [0.8, 13.2], [0.4, 13.45]], steel, 0, 0, 0); glow(f, () => f.ring(0.78, 0.05, 0xb18cff, 0, 13.05, 0, H))
    pin(f, 0.2, 2.2, white, 0, 12.2, 0); pin(f, 0.13, 2.4, steel, 0, 14.5, 0); pin(f, 0.06, 1.5, white, 0, 16.3, 0); glow(f, () => oval(f, 0xff3021, 0, 17.1, 0, 0.09)); f.rod(2.1, 2.2, 0.9, steel, 0, 0.4, 0); row(14, (j, m, a) => glow(f, () => f.box(0.6, 0.44, 0.05, pane, 2.14 * sin(a), 0.42, 2.14 * cos(a), 0, a)))
  }
  // the red brick station: middle hall (0) and domed wings (1, 2)
  function station (f, i) {
    const w = 5.2; shadow(f, 3, 2); f.box(w, 4.7, 2.7, brick, 0, 2.3, 0); for (const y of [0.42, 1.95, 3.35, 4.62]) f.box(w + 0.1, y > 4 ? 0.26 : 0.13, 2.82, plaster, 0, y, 0)
    row(7, (j, a) => { const x = a * 0.72; for (const y of [1.2, 2.66, 3.98]) { if (!i && Math.abs(a) < 1.5 && y < 3) continue; f.box(0.42, y > 3.5 ? 0.62 : 0.86, 0.1, plaster, x, y, 1.36).box(0.3, y > 3.5 ? 0.5 : 0.72, 0.1, (j + Math.round(y)) % 3 ? pane : bulb, x, y, 1.4).box(0.3, 0.035, 0.12, plaster, x, y + 0.06, 1.41); if (y < 1.5) f.ring(0.19, 0.05, plaster, x, y + 0.42, 1.4, 0, 0, 0, PI) } f.box(0.1, 4.2, 0.1, plaster, x + 0.36, 2.4, 1.37) })
    f.box(w + 0.2, 0.7, 2.7, [0x46505f, 0x6d7c8e], 0, 5, 0); row(5, (j, a) => { if (i && Math.abs(a) < 1.2) return; f.box(0.5, 0.62, 0.4, plaster, a, 5.1, 1.3).box(0.3, 0.36, 0.08, bulb, a, 5.05, 1.5); cut(f, [[-0.34, 0], [0, 0.3], [0.34, 0]], 0.44, tile, a, 5.4, 1.3) })
    if (i) { // a domed hall with a clock
      f.box(2.5, 5.7, 3.1, brick, 0, 2.85, 0.1); for (const s of pm) f.box(0.2, 5.7, 0.2, plaster, s * 1.2, 2.85, 1.66).rod(0.24, 0.26, 1.5, plaster, s * 1.2, 5.9, 1.4).cone(0.32, 0.6, tile, s * 1.2, 6.95, 1.4)
      f.box(1.2, 1.9, 0.12, dark, 0, 0.95, 1.64); glow(f, () => f.box(1, 1.7, 0.08, bulb, 0, 0.9, 1.7)); f.box(1.7, 0.12, 0.8, tile, 0, 2.1, 1.9); for (const y of [2.75, 3.9]) row(3, (j, a) => f.box(0.42, 0.7, 0.1, plaster, a * 0.62, y, 1.66).box(0.3, 0.56, 0.1, pane, a * 0.62, y, 1.7))
      f.rod(0.44, 0.44, 0.12, plaster, 0, 5.05, 1.7, H); f.rod(0.37, 0.37, 0.14, 0xffffff, 0, 5.05, 1.72, H); f.box(0.04, 0.27, 0.03, dark, 0, 5.16, 1.81).box(0.2, 0.04, 0.03, dark, 0.08, 5.05, 1.81); f.lathe([[1.55, 5.6], [1.5, 6.1], [1.25, 6.75], [0.75, 7.25], [0.35, 7.4], [0.34, 7.75], [0.05, 8.2]], [0x3d4654, 0x74869a], 0, 0, 0, 0, PI / 8); row(8, (j, m, a) => wire(f, [[1.54 * sin(a), 5.7, 1.54 * cos(a)], [1.26 * sin(a), 6.8, 1.26 * cos(a)], [0.4 * sin(a), 7.42, 0.4 * cos(a)]], 0.05, plaster, 5))
    } else { // the emperor's entrance
      f.box(2.6, 5.4, 3, brick, 0, 2.7, 0.15); f.box(2, 2.3, 0.4, plaster, 0, 1.15, 1.6); glow(f, () => { f.box(1.3, 1.6, 0.1, bulb, 0, 0.8, 1.82) }); f.ring(0.66, 0.1, plaster, 0, 1.6, 1.82, 0, 0, 0, PI); f.box(2.9, 0.16, 1.2, tile, 0, 2.42, 1.9); for (const s of pm) f.rod(0.1, 0.12, 2.3, plaster, s * 1.25, 1.15, 2.3)
      cut(f, [[-1.45, 0], [0, 1.2], [1.45, 0]], 0.3, plaster, 0, 5.4, 1.5); cut(f, [[-1.1, 0], [0, 0.88], [1.1, 0]], 0.3, brick, 0, 5.5, 1.56); f.ring(0.26, 0.05, plaster, 0, 5.86, 1.76); row(3, (j, a) => f.box(0.4, 1.3, 0.1, plaster, a * 0.7, 3.7, 1.66).box(0.28, 1.16, 0.1, pane, a * 0.7, 3.7, 1.7)); pin(f, 0.04, 1.6, white, 0, 7.4, 0.6); hip(f, 2.8, 3.2, 5.5, 1.3, 0x55637a, 0.3)
    }
  }

  // picture on a screen: big shapes, light of their own
  function screen (f, x, y, z, w, h, i) {
    f.box(w + 0.2, h + 0.2, 0.18, dark, x, y, z); const c = [NEON[i % 6], NEON[(i + 2) % 6], NEON[(i + 3) % 6]]
    glow(f, () => {
      f.box(w, h, 0.06, [[0x1b2a68, 0x3f7be0], [0x7a1c62, 0xff72b0], [0x0f5a60, 0x3fd6c0], [0xe0702a, 0xffd65a]][i % 4], x, y, z + 0.1)
      if (i % 4 === 0) { f.rod(h * 0.28, h * 0.28, 0.05, sun, x + w * 0.18, y + h * 0.08, z + 0.14, H); for (let j = 0; j < 3; j++) wire(f, row(7, (k, a) => [x + a * w / 6.4, y - h * (0.16 + j * 0.11) + 0.07 * sin(k * 1.7 + j), z + 0.15]), 0.035, 0xffffff, 10) }
      if (i % 4 === 1) row(5, (j, a) => { const s = 0.18 + 0.1 * (j % 3); f.star(s * h * 0.55, [0xffffff, 0xffe14a][j % 2], x + a * w * 0.19, y + h * 0.18 * sin(j * 2.2), z + 0.15) })
      if (i % 4 === 2) { f.egg(w * 0.24, h * 0.2, 0.04, 0xffffff, x - w * 0.05, y, z + 0.14); f.cone(h * 0.17, h * 0.3, 0xffffff, x - w * 0.36, y, z + 0.14, 0, 0, -H, { scale: [1, 1, 0.2] }); oval(f, dark, x + w * 0.09, y + h * 0.05, z + 0.19, 0.05); row(5, (j) => oval(f, 0xc8fff4, x + w * (0.26 + 0.03 * (j % 2)), y - h * 0.3 + j * h * 0.15, z + 0.14, 0.05)) }
      if (i % 4 === 3) row(7, (j, a) => f.box(w * 0.09, h * (0.3 + 0.5 * Math.abs(sin(j * 1.9))), 0.05, j % 2 ? 0xffffff : 0xe03a6a, x + a * w * 0.13, y - h * 0.05, z + 0.14))
    }); void c
  }
  // a tall slim house of today: shop below, floors of windows, signs, things on the roof
  function block (f, i, both = false) { // both: seen from behind too
    const w = 3.3 + (i % 3) * 0.25; const floors = 3 + (i * 5) % 4; const F = 1.55; const h = 2.7 + floors * F; const d = 2.9; const wall = [white, [0xb98b6a, 0xe2b892], [0x5d6b7e, 0x93a4b8], [0xc9b79c, 0xf4e6cb], brick, [0x3f4a5e, 0x6d7e98], [0xd4a7a0, 0xf6d5cc]][(i * 3) % 7]
    shadow(f, w * 0.62, d * 0.64); f.box(w, h, d, wall, 0, h / 2 - 0.08, 0).box(w + 0.08, 0.3, d + 0.08, tile, 0, 0.08, 0)
    // floors: three kinds of front
    for (let k = 0; k < floors; k++) {
      const y = 2.75 + k * F + F * 0.5; const kind = i % 3
      if (kind === 0) { f.box(w - 0.3, 0.92, 0.08, tile, 0, y, d / 2); row(5, (j, a) => f.box((w - 0.5) / 5 - 0.05, 0.82, 0.06, (i + j * 3 + k * 5) % 4 ? pane : bulb, a * (w - 0.4) / 5, y, d / 2 + 0.04)); f.box(w + 0.06, 0.13, 0.3, wall, 0, y - 0.62, d / 2 + 0.06) } else if (kind === 1) {
        f.box(w - 0.1, 0.12, 0.8, stone, 0, y - 0.66, d / 2 + 0.36).box(w - 0.1, 0.55, 0.07, k % 2 ? steel : wall, 0, y - 0.34, d / 2 + 0.72); for (const s of pm) f.box(0.92, 1.2, 0.07, (k + i) % 3 ? pane : bulb, s * 0.68, y, d / 2 + 0.02).box(0.05, 1.2, 0.1, beam, s * 0.68, y, d / 2 + 0.03)
        if ((k + i) % 2) { pin(f, 0.02, w - 0.7, steel, 0, y + 0.42, d / 2 + 0.6, 0, H); row(4, (j, a) => f.box(0.34, 0.52, 0.03, [verm, plaster, copper, 0x5b8fd0][(j + k + i) % 4], a * 0.5, y + 0.14, d / 2 + 0.6)) } else { f.box(0.62, 0.46, 0.3, white, 0.9, y - 0.34, d / 2 + 0.28); f.ring(0.16, 0.02, dark, 0.9, y - 0.34, d / 2 + 0.44); f.rock(0.3, 0.24, 0.2, [0x3f8a55, 0x9cc76a], -0.9, y - 0.06, d / 2 + 0.62, { fine: 1, seed: k }) }
      } else { for (const s of [-1, 0, 1]) f.box(0.62, 1.05, 0.08, plaster, s * (w * 0.29), y, d / 2 + 0.01).box(0.5, 0.92, 0.06, (s + k + i) % 3 ? pane : bulb, s * (w * 0.29), y, d / 2 + 0.06).box(0.5, 0.04, 0.07, plaster, s * (w * 0.29), y + 0.1, d / 2 + 0.07); f.box(w, 0.09, 0.14, plaster, 0, y - 0.72, d / 2 + 0.03) }
      for (const s of pm) f.at(s * w / 2, 0, 0, s * H, () => { row(2, (j, a) => f.box(0.62, 0.82, 0.06, (j + k + i) % 3 ? pane : bulb, a * 1.3, y, 0.02).box(0.74, 0.07, 0.14, wall, a * 1.3, y - 0.46, 0.04)) }); f.at(0, 0, -d / 2, PI, () => { row(3, (j, a) => f.box(0.66, 0.8, 0.06, (j + k) % 3 ? pane : bulb, a, y, 0.02)); f.box(0.5, 0.4, 0.26, white, 1.3, y - 0.5, 0.12) })
    }
    for (const s of pm) pin(f, 0.045, h - 0.4, edge, s * (w / 2 - 0.12), h / 2, -d / 2 - 0.04)
    ground(f, i, w, d) // the shop
    if (both) f.at(0, 0, 0, PI, () => { ground(f, i + 3, w, d); const n = 2 + i % 3; f.box(0.7, n * 0.62 + 0.16, 0.16, dark, w / 2 - 0.45, 3.15 + n * 0.31, d / 2 + 0.12); glow(f, () => row(n, (j) => { f.box(0.56, 0.5, 0.03, j % 2 ? NEON[(i + 1) % 6] : 0xffffff, w / 2 - 0.45, 3.18 + j * 0.62 + 0.31, d / 2 + 0.21); oval(f, j % 2 ? 0xffffff : NEON[(i + 1) % 6], w / 2 - 0.45, 3.18 + j * 0.62 + 0.31, d / 2 + 0.23, 0.15, 0.15, 0.02) })) })
    else { // the yard side: stairs, pipes, air boxes
      f.box(0.9, 1.9, 0.08, steel, -0.8, 1, -d / 2 - 0.02); pin(f, 0.05, h - 1, edge, 0.2, h / 2, -d / 2 - 0.08); for (let k = 0; k < Math.min(3, floors); k++) { f.box(1.5, 0.06, 0.5, tile, -0.75, 2.6 + k * F, -d / 2 - 0.28); f.box(1.5, 0.05, 0.04, tile, -0.75, 3.1 + k * F, -d / 2 - 0.52); wire(f, [[-1.4, 1.1 + k * F, -d / 2 - 0.4], [-0.1, 2.6 + k * F, -d / 2 - 0.4]], 0.05, tile, 1) }
    }
    // upright signs, one square of light under another
    if (i % 4 !== 1) { const s = i % 2 ? 1 : -1; const n = 3 + i % 3; f.box(0.16, n * 0.66 + 0.16, 0.74, dark, s * (w / 2 - 0.06), 3.1 + n * 0.33, d / 2 + 0.42); glow(f, () => row(n, (j) => { const c = NEON[(i + (j % 2) * 2) % 6]; for (const q of pm) { f.box(0.03, 0.54, 0.6, j % 2 ? 0xffffff : c, s * (w / 2 - 0.06) + q * 0.09, 3.12 + j * 0.66 + 0.33, d / 2 + 0.42); mark(f, s * (w / 2 - 0.06) + q * 0.115, 3.45 + j * 0.66, d / 2 + 0.42, i + j, j % 2 ? c : 0xffffff) } })) }
    // on the roof
    f.box(w + 0.12, 0.34, d + 0.12, wall, 0, h + 0.02, 0).box(w - 0.24, 0.3, d - 0.24, [0x6d7480, 0x8d95a0], 0, h + 0.08, 0)
    if (i % 3 === 0) { pin(f, 0.5, 0.95, [0xb9c7d6, 0xf2f7fb], -0.6, h + 0.95, -0.4); f.cone(0.52, 0.22, steel, -0.6, h + 1.52, -0.4); for (const s of pm) for (const q of pm) pin(f, 0.035, 0.5, tile, -0.6 + s * 0.34, h + 0.3, -0.4 + q * 0.34) } else if (i % 3 === 1) { screen(f, 0, h + 1.12, d / 2 - 0.1, w - 0.5, 1.5, i); for (const s of pm) wire(f, [[s, h + 0.2, -0.6], [s, h + 1.5, d / 2 - 0.2]], 0.05, tile, 1) } else { pin(f, 0.03, 2, edge, 0.8, h + 1, -0.5); row(4, (j, a) => f.box(0.9 - j * 0.12, 0.03, 0.03, edge, 0.8, h + 1.5 + j * 0.13, -0.5)); f.box(0.9, 0.7, 0.8, white, -0.7, h + 0.5, 0.1); f.rod(0.26, 0.26, 0.1, dark, -0.7, h + 0.88, 0.1) }
  }
  // a mark on a sign that is no writing: ring, bar, drop, cup, star
  function mark (f, x, y, z, i, c) { f.at(x, y, z, x > 0 ? H : H, () => { const k = i % 5; if (k === 0) f.ring(0.15, 0.04, c, 0, 0, 0); else if (k === 1) for (const s of [-1, 0, 1]) f.box(0.36, 0.06, 0.03, c, 0, s * 0.13, 0); else if (k === 2) f.egg(0.12, 0.17, 0.02, c, 0, 0, 0); else if (k === 3) f.star(0.2, c, 0, 0, 0); else f.box(0.24, 0.2, 0.03, c, 0, -0.03, 0).ring(0.07, 0.025, c, 0.15, -0.02, 0) }) }
  // what is on the ground floor
  function ground (f, i, w, d) {
    const z = d / 2; const k = i % 8; const c = [0x3a8fd0, verm, 0x4aa66a, 0xf08a3a, 0x8a5fc0, 0xe0508a, 0x2f9aa0, 0xd9a52e][k]; f.box(w - 0.16, 2.3, 0.1, dark, 0, 1.2, z); glow(f, () => f.box(w - 0.4, 2.06, 0.08, [0xffc873, 0xfff6d4], 0, 1.18, z + 0.03)); row(5, (j, a) => f.box(0.06, 2.1, 0.08, steel, a * (w - 0.4) / 4, 1.18, z + 0.1))
    f.box(w + 0.1, 0.52, 0.5, c, 0, 2.6, z + 0.2); glow(f, () => { f.box(w - 0.2, 0.32, 0.04, 0xffffff, 0, 2.6, z + 0.47); row(4, (j, a) => f.box(0.42, 0.13, 0.03, [c, NEON[(i + j) % 6]][j % 2], a * 0.62, 2.6, z + 0.5)) })
    if (k === 0 || k === 4) for (const y of [0.55, 1.05, 1.55]) { f.box(w - 0.5, 0.05, 0.3, white, 0, y - 0.18, z - 0.02 + 0.14); row(11, (j, a) => (j + Math.round(y * 9)) % 3 ? f.box(0.15, 0.26, 0.14, [verm, 0x4aa66a, sun, 0x3a8fd0, 0xffffff][(j * 3 + Math.round(y * 5)) % 5], a * (w - 0.6) / 11, y, z + 0.16) : pin(f, 0.065, 0.29, [0x6fd0e0, 0xf6a34a, 0xb7e07a][j % 3], a * (w - 0.6) / 11, y, z + 0.16)) } // the shop that never closes
    if (k === 1) { noren(f, 0, 2.2, z + 0.32, 1.9, verm, 5); f.box(2.2, 0.9, 0.3, oak, 0, 0.45, z + 0.28); row(4, (j, a) => { pin(f, 0.17, 0.07, beam, a * 0.56, 0.6, z + 0.82); pin(f, 0.035, 0.6, steel, a * 0.56, 0.3, z + 0.82) }); row(3, (j, a) => { f.lathe([[0.07, 0], [0.16, 0.12], [0.17, 0.14]], verm, a * 0.6, 0.92, z + 0.28); pin(f, 0.14, 0.02, sun, a * 0.6, 1.05, z + 0.28); oval(f, 0xfff4e0, a * 0.6 + 0.05, 1.07, z + 0.3, 0.05) }); for (const s of pm) lantern(f, s * 1.35, 1.75, z + 0.42, 1.05) } // noodles
    if (k === 2) { row(3, (j, a) => { f.box(0.86, 0.5, 0.52, [oak, 0xd39956], a * 0.96, 0.32, z + 0.4, 0.22); row(8, (m) => oval(f, [[0xe8503a, 0xff9a5a], [0x5fae4a, 0xb8e07a], [0xf2a92e, 0xffe07a]][j], a * 0.96 + (m % 4 - 1.5) * 0.19, 0.64, z + 0.3 + (m > 3 ? 0.22 : 0), 0.1)) }); row(6, (j, a) => f.box(w / 6, 0.07, 0.95, j % 2 ? 0xffffff : c, a * w / 6, 2.24, z + 0.55, 0.3)) } // fruit
    if (k === 3) { row(2, (j, a) => { pin(f, 0.32, 0.05, oak, a * 1.7, 0.72, z + 0.66); pin(f, 0.03, 0.7, dark, a * 1.7, 0.36, z + 0.66); for (const s of pm) f.box(0.26, 0.05, 0.26, c, a * 1.7 + s * 0.42, 0.44, z + 0.66).box(0.05, 0.4, 0.26, c, a * 1.7 + s * 0.53, 0.62, z + 0.66); pin(f, 0.055, 0.09, 0xffffff, a * 1.7 + 0.08, 0.8, z + 0.66) }); row(6, (j, a) => f.box(w / 6, 0.07, 0.95, j % 2 ? 0xffffff : c, a * w / 6, 2.24, z + 0.55, 0.3)) } // coffee
    if (k === 5) row(3, (j, a) => { const x = a * 0.95; f.box(0.84, 1.7, 0.6, [0xe0508a, 0x5bc0e8, 0xffc83a][j], x, 0.85, z + 0.36); f.as('glass', () => f.box(0.7, 0.8, 0.5, 0xcdf1ff, x, 1.16, z + 0.44)); row(6, (m) => oval(f, [0xff9ab8, 0xffffff, 0xffe27a, 0x9ad7ff][m % 4], x + (m % 3 - 1) * 0.2, 0.88 + (m > 2 ? 0.14 : 0), z + 0.46, 0.11)); f.box(0.6, 0.12, 0.2, dark, x, 0.66, z + 0.72); oval(f, verm, x + 0.16, 0.76, z + 0.74, 0.05); pin(f, 0.02, 0.14, steel, x - 0.14, 0.78, z + 0.74); glow(f, () => f.box(0.8, 0.14, 0.04, 0xffffff, x, 1.68, z + 0.68)) }) // claw machines
    if (k === 6) { row(9, (j, a) => { const x = a * 0.3; const hh = 0.35 + 0.12 * (j % 3); f.rock(0.18, 0.16, 0.18, [[0xf49ab2, 0xffe0ea], [0xffd34a, 0xfff2a8], [0xe5533d, 0xff9a80]][j % 3], x, hh + 0.26, z + 0.4 + (j % 2) * 0.24, { fine: 1, seed: j }); f.cone(0.12, 0.34, [0x3f8a55, 0x9cc76a], x, hh, z + 0.4 + (j % 2) * 0.24, PI); pin(f, 0.12, 0.3, steel, x, 0.12, z + 0.4 + (j % 2) * 0.24) }) } // flowers
    if (k === 7) { f.box(w - 0.7, 0.05, 0.3, oak, 0, 1.1, z + 0.16); row(9, (j, a) => { for (const y of [0.42, 1.28]) f.box(0.2, 0.36, 0.06, [verm, 0x3a8fd0, plaster, 0x4aa66a, sun][(j * 2 + (y > 1 ? 1 : 0)) % 5], a * 0.27, y, z + 0.2, -0.18) }); f.box(0.7, 0.9, 0.4, oak, -1, 0.45, z + 0.62); row(4, (j) => f.box(0.6 - j * 0.03, 0.07, 0.36, [verm, plaster, 0x3a8fd0, sun][j], -1, 0.95 + j * 0.07, z + 0.62, 0, j * 0.1)) } // books
    if (i % 3 === 0) vending(f, w / 2 - 0.42, z + 0.42, i); if (i % 5 === 2) bike(f, -0.9, z + 1.0, 0x3a8fd0)
  }
  function vending (f, x, z, i = 0) { // drinks, hot and cold, day and night
    const c = [0xffffff, verm, 0x2f7fc4, 0x3fa06a][i % 4]; f.at(x, 0, z, 0, () => { f.soft(0.78, 1.72, 0.5, 0.05, c, 0, 0.88, 0); glow(f, () => f.box(0.66, 0.84, 0.04, 0xf4fbff, 0, 1.18, 0.25)); for (let r = 0; r < 3; r++) row(5, (j, a) => pin(f, 0.042, 0.19, [verm, 0x3a8fd0, 0x4aa66a, sun, 0x7a4a2c][(j + r * 2 + i) % 5], a * 0.125, 0.89 + r * 0.27, 0.3)); for (let r = 0; r < 3; r++) f.box(0.62, 0.03, 0.05, [verm, 0x3a8fd0][r % 2], 0, 0.76 + r * 0.27, 0.29); f.box(0.5, 0.2, 0.05, dark, -0.04, 0.32, 0.25).box(0.08, 0.2, 0.05, steel, 0.27, 0.56, 0.26) })
  }
  // the wall of capsule toys: three high, six wide
  function capsules (f) {
    shadow(f, 1.9, 0.6); f.box(3.7, 2.9, 0.5, [0x3f4a5e, 0x6d7e98], 0, 1.4, -0.32); for (let r = 0; r < 3; r++) row(6, (j, a) => { const x = a * 0.6; const y = 0.4 + r * 0.82; const c = [0xe0508a, 0x3a8fd0, 0xffc83a, 0x4aa66a, 0xf08a3a, 0x8a5fc0][(j + r * 2) % 6]; f.soft(0.54, 0.76, 0.5, 0.06, c, x, y, 0.08); f.as('glass', () => f.box(0.42, 0.34, 0.06, 0xdff6ff, x, y + 0.14, 0.34)); row(5, (m) => { oval(f, NEON[(m + j + r) % 6], x + (m % 3 - 1) * 0.12, y + 0.06 + (m > 2 ? 0.13 : 0), 0.33, 0.06) }); pin(f, 0.085, 0.06, 0xffffff, x + 0.1, y - 0.16, 0.36, H); f.box(0.15, 0.03, 0.05, steel, x + 0.1, y - 0.16, 0.4); f.box(0.16, 0.13, 0.05, dark, x - 0.13, y - 0.22, 0.34) })
    f.box(3.9, 0.6, 0.7, 0xe0508a, 0, 3.05, -0.1); glow(f, () => row(7, (j, a) => { oval(f, NEON[j % 6], a * 0.5, 3.05, 0.28, 0.17); f.box(0.36, 0.035, 0.05, 0xffffff, a * 0.5, 3.05, 0.44) })); f.box(0.5, 0.4, 0.4, 0x4aa66a, 1.6, 0.2, 0.75)
  }

  // people waiting and strolling: a coat, legs, hair, a bag or an umbrella
  const COATS = [0x34558f, 0xd9534a, 0xf2efe4, 0x3f8f78, 0xe8b04a, 0x6a4f8a, 0x2f3340, 0xe88aa6]
  function person (f, i, x = 0, z = 0, a = 0) {
    f.at(x, 0, z, a, 0.92 + 0.05 * (i % 4), () => {
      const c = COATS[i % 8]; const hair = [0x2a2430, 0x4a3328, 0x7a5238, 0x1f1c24][i % 4]; const skirt = i % 3 === 1; for (const s of pm) { pin(f, 0.075, 0.76, skirt ? 0xf0c9a8 : [0x2b3142, 0x5a6478][i % 2], s * 0.09, 0.42, s * 0.05 * (i % 2 ? 1 : -1)); f.box(0.12, 0.08, 0.24, dark, s * 0.09, 0.05, 0.04) }
      if (skirt) f.lathe([[0.27, 0.6], [0.17, 0.98]], COATS[(i + 2) % 8], 0, 0, 0); f.soft(0.42, 0.62, 0.27, 0.11, c, 0, 1.12, 0); for (const s of pm) { pin(f, 0.06, 0.56, c, s * 0.25, 1.12, 0.03, -0.15, s * 0.13); oval(f, 0xf0c9a8, s * 0.285, 0.84, 0.07, 0.055) }
      f.egg(0.155, 0.18, 0.16, 0xf6d3b4, 0, 1.6, 0); f.egg(0.175, 0.17, 0.175, hair, 0, 1.665, -0.03); if (skirt) f.egg(0.16, 0.24, 0.08, hair, 0, 1.52, -0.12); for (const s of pm) oval(f, dark, s * 0.055, 1.59, 0.15, 0.018, 0.026)
      if (i % 4 === 0) { f.box(0.26, 0.3, 0.12, [0x7a4a2c, 0xb07a4a], 0.33, 0.72, 0.04) } if (i % 5 === 2) { pin(f, 0.014, 0.9, beam, 0.3, 1.5, 0.12); f.cone(0.56, 0.24, NEON[i % 6], 0.3, 2.02, 0.12) } if (i % 4 === 2) f.soft(0.3, 0.38, 0.16, 0.06, 0xe8b04a, 0, 1.16, -0.2); if (i % 7 === 3) f.box(0.08, 0.15, 0.02, dark, 0.2, 1.24, 0.26)
    })
  }
  const crowd = (f, i) => { shadow(f, 0.9, 0.5); person(f, i * 3, -0.6, 0.05, 0.1); person(f, i * 3 + 1, 0, -0.12, -0.12); person(f, i * 3 + 2, 0.6, 0.08, 0) }
  function dog (f) { // the bronze dog who waited
    f.box(1.0, 0.95, 0.8, stone, 0, 0.45, 0).box(1.14, 0.12, 0.94, stone, 0, 0.94, 0); const b = [0x5a4632, 0x9a7c54]; f.egg(0.25, 0.38, 0.28, b, 0, 1.36, -0.08); f.egg(0.2, 0.3, 0.17, b, 0, 1.46, 0.08); f.egg(0.18, 0.18, 0.18, b, 0, 1.88, 0.08); f.egg(0.09, 0.08, 0.13, b, 0, 1.83, 0.24); oval(f, dark, 0, 1.87, 0.36, 0.03); for (const s of pm) { f.cone(0.06, 0.15, b, s * 0.12, 2.06, 0.04, 0, 0, s * (s > 0 ? -0.1 : 0.9)); pin(f, 0.055, 0.46, b, s * 0.1, 1.22, 0.24); oval(f, dark, s * 0.07, 1.92, 0.24, 0.02) } f.ring(0.17, 0.02, 0x3a2c20, 0, 1.68, 0.06, H); f.tube([[0, 1.15, -0.3], [0.1, 1.3, -0.42], [0.05, 1.45, -0.34]], 0.06, b)
  }
  function light (f, i) { // traffic light over the crossing, and the one for walkers
    shadow(f, 0.3); pin(f, 0.07, 4.6, steel, 0, 2.25, 0); wire(f, [[0, 4.3, 0], [0.7, 4.5, 0], [1.5, 4.5, 0]], 0.05, steel, 4); f.soft(1.05, 0.36, 0.2, 0.1, tile, 1.15, 4.42, 0.05); row(3, (j, a) => glow(f, () => pin(f, 0.115, 0.06, [0x3fe0a0, 0xffc83a, 0xff4a3a][j], 1.15 + a * 0.32, 4.42, 0.17, H))); f.soft(0.3, 0.6, 0.2, 0.05, tile, 0, 2.35, 0.14); glow(f, () => { f.box(0.2, 0.2, 0.04, i % 2 ? 0xff4a3a : 0x5a2a2a, 0, 2.49, 0.25).box(0.2, 0.2, 0.04, i % 2 ? 0x24483c : 0x3fe0a0, 0, 2.22, 0.25) }); f.box(0.18, 0.28, 0.12, sun, 0, 1.1, 0.1)
  }
  function taxi (f, i) { // cars at the kerb
    const c = [0x2f3340, sun, 0x3fa06a, 0xffffff, verm][i % 5]; shadow(f, 1.4, 0.8); f.soft(2.7, 0.62, 1.24, 0.18, c, 0, 0.62, 0); f.soft(1.5, 0.6, 1.1, 0.2, c, -0.06, 1.12, 0); f.box(1.3, 0.38, 1.13, pane, -0.06, 1.13, 0).box(1.0, 0.36, 0.95, pane, -0.06, 1.13, 0); f.box(0.08, 0.42, 1.14, c, -0.02, 1.13, 0); f.box(1.54, 0.36, 0.92, pane, -0.06, 1.12, 0)
    for (const s of pm) { for (const q of pm) { pin(f, 0.27, 0.18, dark, s * 0.84, 0.3, q * 0.56, H); pin(f, 0.14, 0.2, steel, s * 0.84, 0.3, q * 0.56, H); glow(f, () => oval(f, s > 0 ? 0xfff6c8 : 0xff4a3a, s * 1.34, 0.68, q * 0.42, 0.05, 0.09, 0.12)) } f.box(0.08, 0.16, 1.2, steel, s * 1.36, 0.42, 0) } if (i % 5 < 3) { f.soft(0.2, 0.16, 0.46, 0.05, 0xffffff, 0, 1.49, 0); glow(f, () => f.box(0.21, 0.09, 0.4, sun, 0, 1.49, 0)) } else f.box(0.9, 0.05, 0.9, steel, -0.05, 1.45, 0)
  }
  function rickshaw (f, i) {
    shadow(f, 0.9); for (const s of pm) { f.ring(0.52, 0.045, dark, s * 0.5, 0.55, -0.1, 0, H); f.ring(0.1, 0.04, gold, s * 0.5, 0.55, -0.1, 0, H); f.as('small', () => row(8, (j, m, a) => wire(f, [[s * 0.5, 0.55, -0.1], [s * 0.5, 0.55 + 0.5 * cos(a), -0.1 + 0.5 * sin(a)]], 0.014, gold, 1))); wire(f, [[s * 0.36, 0.62, 0.2], [s * 0.34, 0.6, 0.9], [s * 0.3, 0.78, 1.7]], 0.035, beam, 5) } pin(f, 0.03, 0.62, dark, 0, 0.78, 1.7, 0, H)
    f.soft(0.86, 0.2, 0.62, 0.08, verm, 0, 0.82, -0.1).soft(0.86, 0.6, 0.16, 0.07, verm, 0, 1.12, -0.42).box(0.8, 0.06, 0.4, beam, 0, 0.42, 0.42); for (const s of pm) f.soft(0.1, 0.34, 0.6, 0.04, dark, s * 0.44, 0.98, -0.1); if (i % 2 === 0) { f.lathe([[0.62, 0], [0.56, 0.3], [0.3, 0.5], [0, 0.56]], dark, 0, 1.55, -0.3); for (const s of pm) wire(f, [[s * 0.42, 1, -0.4], [s * 0.5, 1.6, -0.3]], 0.025, gold, 1) }
  }
  function board (f) { // the map of the city for whoever arrives
    for (const s of pm) f.box(0.09, 2.1, 0.09, beam, s * 0.78, 1, 0); f.box(1.72, 1.1, 0.09, beam, 0, 1.45, 0).box(1.56, 0.94, 0.05, plaster, 0, 1.45, 0.05); f.box(1.9, 0.1, 0.34, tile, 0, 2.12, 0, 0.12); wire(f, row(9, (j, a) => [a * 0.17, 1.45 + 0.2 * sin(j * 1.1), 0.09]), 0.025, 0x3a8fd0, 14); f.ring(0.3, 0.02, 0x8fc93a, 0, 1.45, 0.09); for (let j = 0; j < 7; j++) oval(f, NEON[j % 6], 0.6 * sin(j * 2.3), 1.45 + 0.32 * cos(j * 1.7), 0.09, 0.045); f.cone(0.05, 0.22, verm, -0.3, 1.6, 0.1).cone(0.04, 0.26, white, 0.42, 1.62, 0.1); pot(f, -0.5, 0.2, 0.7, 0xe88aa6); pot(f, 0.5, 0.2, 0.7, sun)
  }
  // a cherry tree in full bloom
  function cherry (f, i) {
    const h = 2.3 + (i % 3) * 0.3; shadow(f, 1.5); f.tube([[0, -0.1, 0], [0.1 * (i % 2 ? 1 : -1), h * 0.5, 0.05], [0, h, 0]], 0.24, [0x4a3234, 0x7a5450], 0.15); row(5, (j, m, a) => f.tube([[0, h * 0.72, 0], [0.6 * sin(a), h + 0.1, 0.6 * cos(a)], [1.3 * sin(a), h + 0.5 + 0.12 * (j % 2), 1.3 * cos(a)]], 0.1, [0x4a3234, 0x7a5450], 0.03))
    row(11, (j, m, a) => { const r = j < 7 ? 1.25 : 0.55; const b = j < 7 ? j * PI * 2 / 7 : j * PI / 2; f.rock(0.72, 0.52, 0.72, blossom, r * sin(b), h + (j < 7 ? 0.5 + 0.2 * (j % 2) : 1.15), r * cos(b), { fine: 2, rough: 0.3, seed: i * 7 + j }) }); f.rock(0.8, 0.5, 0.8, blossom, 0, h + 1.5, 0, { fine: 2, rough: 0.3, seed: i })
    for (let j = 0; j < 22; j++) { const a = j * 2.4; const r = 0.5 + 1.5 * ((j * 7 % 11) / 11); f.box(0.09, 0.015, 0.06, 0xffc4d4, r * sin(a), 0.03, r * cos(a), 0, j) }
  }
  function picnic (f, i) { // a blue sheet under the blossoms
    f.box(1.9, 0.03, 1.5, [0x3a8fd0, verm][i % 2], 0, 0.03, 0); row(3, (j, a) => { f.box(0.34, 0.12, 0.26, dark, a * 0.55, 0.1, 0.1); row(4, (m, b) => oval(f, [0xffffff, 0xe8503a, 0x9cc76a, sun][m], a * 0.55 + b * 0.075, 0.17, 0.1, 0.04)) }); pin(f, 0.06, 0.26, copper, 0.3, 0.16, -0.35); for (const s of pm) f.at(s * 0.7, 0, -0.35, 0.3 * s, () => { f.soft(0.4, 0.5, 0.26, 0.1, COATS[(i * 2 + (s > 0 ? 1 : 0)) % 8], 0, 0.36, 0); f.egg(0.155, 0.18, 0.16, 0xf6d3b4, 0, 0.8, 0); f.egg(0.175, 0.16, 0.175, 0x3a2a2a, 0, 0.87, -0.03); f.soft(0.42, 0.16, 0.5, 0.07, 0x4a5a78, 0, 0.12, 0.2); for (const q of pm) oval(f, dark, q * 0.055, 0.79, 0.15, 0.02) })
  }
  // the red gate of lights over the quarter that never sleeps
  function neon (f) {
    for (const s of pm) { f.box(0.42, 5, 0.42, red, s * 2.05, 2.4, 0); glow(f, () => { for (const q of pm) row(12, (j) => oval(f, j % 2 ? 0xffe14a : 0xffffff, s * 2.05 + q * 0.14, 0.7 + j * 0.34, 0.23, 0.05)) }) } f.box(4.9, 1.05, 0.44, red, 0, 5.05, 0).box(4.5, 0.18, 0.5, red, 0, 4.3, 0)
    glow(f, () => { for (const q of pm) { for (const y of [4.62, 5.48]) row(19, (j, a) => oval(f, j % 2 ? 0xffe14a : 0xffffff, a * 0.25, y, q * 0.24, 0.045)); row(5, (j, a) => { f.box(0.6, 0.56, 0.05, 0xffffff, a * 0.82, 5.05, q * 0.24); f.at(a * 0.82, 5.05, q * 0.28, 0, () => { const c = 0xe02a2a; if (j % 2) { f.ring(0.17, 0.045, c, 0, 0, 0); f.box(0.4, 0.05, 0.03, c, 0, 0, 0) } else { for (const y of [-0.15, 0, 0.15]) f.box(0.4, 0.05, 0.03, c, 0, y, 0); f.box(0.05, 0.42, 0.03, c, 0, 0, 0) } }) }) } })
  }
  return { hip, gate, stall, taiyaki, hall, pagoda, censer, tower, skytree, station, screen, block, vending, capsules, person, crowd, dog, light, taxi, rickshaw, board, cherry, picnic, neon, NEON }
})()
window.Sights = Sights
