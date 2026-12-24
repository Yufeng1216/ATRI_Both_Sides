// What one knows Tokyo by, and what stands in every street of it today: drawn here, set out in tokyo.js.
// Each: (f, i) => draws one at the origin, its front to +z; i makes copies differ.
/* global Shitamachi, Ads, THREE */
'use strict'
const Sights = (() => {
  const { sin, cos, PI, H, pm, row, oak, beam, dark, tile, edge, plaster, copper, verm, sun, bulb, pane, shadow, cut, roof, sash, pin, oval, wire, lantern, noren, pot, bike, slab, quad, tone, casement, balustrade, cooler, downpipe } = Shitamachi
  const red = [0xc23524, 0xf0563a]; const white = [0xdfe3ea, 0xffffff]; const stone = [0x8c8f98, 0xc6c7ca]; const steel = [0x7f8fa3, 0xd5dee8]
  const green = [0x2f6b62, 0x5fa58c]; const gold = [0xc98a2e, 0xffdc77]; const brick = [0xa04a38, 0xcf6d50]; const blossom = [0xffc2d4, 0xfff0f4]
  const NEON = [0x35e0ff, 0xff4fa8, 0xffe14a, 0x7dff8a, 0xff7a35, 0xb18cff]
  const glow = (f, fn) => f.as('glow', () => fn(f)); const css = (c) => '#' + c.toString(16).padStart(6, '0'); const INK = '#231c3a'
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
      for (const [t, y] of [['雷', 0.36], ['門', -0.36]]) for (const a of [0, PI]) f.sign({ t, at: [0.915 * sin(a), y, 0.915 * cos(a)], w: 0.74, h: 0.74, ry: a, bg: null, fg: '#221a2c', dots: 150 })
      for (let j = 0; j < 9; j++) wire(f, [[-0.16 + j * 0.04, -1.08, 0], [-0.18 + j * 0.045, -1.4, 0]], 0.02, gold, 2)
    }); pin(f, 0.03, 0.4, dark, 0, 3.98, 0.1)
  }

  // two narrow shops of the lane to the temple, wares spilling out
  function stall (f, i) {
    const c = [verm, copper, sun, tile, 0xe88aa6][i % 5]; const kind = i % 6; shadow(f, 1.1, 1)
    f.box(1.96, 3.2, 1.5, plaster, 0, 1.55, -0.1).box(1.74, 2.0, 0.1, [0xffc56a, 0xfff0c0], 0, 1.5, 0.62); for (const s of pm) f.box(0.12, 3.3, 0.14, red, s * 0.94, 1.6, 0.66)
    f.box(2.1, 0.2, 1.8, tile, 0, 3.26, -0.05).box(2.1, 0.5, 0.14, c, 0, 2.98, 0.76); f.sign({ t: ['扇子', 'せんべい', 'こけし', '風鈴', 'だんご', 'お面'][kind], at: [0, 2.98, 0.835], w: 1.86, h: 0.4, bg: '#fff3d8', fg: '#a8281c', dim: true, dots: 110 }); roof(f, 2.1, 2, 3.3, 0.62, i % 2 ? tile : 0x5b8a80)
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
    for (const s of pm) f.box(2.4, 0.1, 0.76, s < 0 ? tile : verm, 0, 2.66, 0.18 + s * 0.34, s * 0.4); f.box(2.1, 0.26, 0.04, verm, 0, 2.46, 0.88).sign({ t: 'たいやき', at: [0, 2.46, 0.905], w: 1.3, h: 0.25, bg: '#e84a32', fg: '#fff3d8', dim: true, dots: 120 }); noren(f, 0, 2.3, 0.72, 1.4, verm, 4)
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

  // the sky tree: a slender white net on three feet
  function skytree (f) {
    const R = (y) => y < 9 ? 1.3 - y * 0.075 : 0.62 - (y - 9) * 0.03; shadow(f, 1.8); const ys = row(17, (j) => j * 0.72)
    f.as('small', () => { for (let k = 0; k + 1 < ys.length; k++) for (let j = 0; j < 9; j++) { const a = j * PI * 2 / 9; const b = a + PI / 9 * (k % 2 ? 1 : -1); const p = R(ys[k]); const q = R(ys[k + 1]); wire(f, [[p * sin(a), ys[k], p * cos(a)], [q * sin(b), ys[k + 1], q * cos(b)]], 0.045, [0xa9c0d6, 0xf2f8ff], 1); if (j % 3 === 0) wire(f, [[p * sin(a), ys[k], p * cos(a)], [q * sin(a), ys[k + 1], q * cos(a)]], 0.07, white, 1) } })
    row(8, (j) => f.ring(R(j * 1.44), 0.04, white, 0, j * 1.44, 0, H)); pin(f, 0.34, 12, [0x8ea6c0, 0xc8d8e8], 0, 6, 0)
    f.lathe([[0.6, 10.2], [1.15, 10.7], [1.2, 11.1], [0.8, 11.4], [0.5, 11.42]], steel, 0, 0, 0); glow(f, () => f.ring(1.16, 0.06, 0x7fd8ff, 0, 10.9, 0, H)); f.lathe([[0.4, 12.5], [0.78, 12.9], [0.8, 13.2], [0.4, 13.45]], steel, 0, 0, 0); glow(f, () => f.ring(0.78, 0.05, 0xb18cff, 0, 13.05, 0, H))
    pin(f, 0.2, 2.2, white, 0, 12.2, 0); pin(f, 0.13, 2.4, steel, 0, 14.5, 0); pin(f, 0.06, 1.5, white, 0, 16.3, 0); glow(f, () => oval(f, 0xff3021, 0, 17.1, 0, 0.09)); f.rod(2.1, 2.2, 0.9, steel, 0, 0.4, 0); row(14, (j, m, a) => glow(f, () => f.box(0.6, 0.44, 0.05, pane, 2.14 * sin(a), 0.42, 2.14 * cos(a), 0, a)))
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
  // ===== the houses of today: a shop below, floors of offices or flats above =====
  // Walls are real ones: a core, and the wall in pieces round the openings in front of it, WALL thick; windows lie behind it.
  const WALL = 0.14; const F = 1.55; const BASE = 2.75
  const COATS = [[0xcfd5de, 0xffffff], [0xb98b6a, 0xe2b892], [0x5d6b7e, 0x93a4b8], [0xc9b79c, 0xf4e6cb], brick, [0x3f4a5e, 0x6d7e98], [0xd4a7a0, 0xf6d5cc], [0x7f9a8c, 0xc2d8c4], [0x9a8f9c, 0xd8cdd6]]
  const FRAMES = [0x46576b, 0xf4f1ea, 0x2f3a48, 0x6b4a3a, 0xf4f1ea, 0xe6e2d8, 0xfffaf0, 0x3a4a40, 0x4a4050]
  const SLAB = [0xa9a8b0, 0xd9d7db]; const DOOR = [0x4a5a70, 0x8496ae]; const WARM = [0xffc873, 0xfff6d4]
  // w wide, from y0 to y1, its face at z; rows: [from, to, [[left, right], ...]] of the openings, from below; tint: tone()
  function wall (f, w, z, y0, y1, rows, tint) {
    let y = y0; const piece = (l, r, a, b) => { if (r - l > 0.004 && b - a > 0.004) slab(f, r - l, b - a, WALL, tint(a, b), (l + r) / 2, (a + b) / 2, z - WALL / 2) }
    for (const [a, b, holes] of rows) { piece(-w / 2, w / 2, y, a); let x = -w / 2; for (const [l, r] of holes) { piece(x, l, a, b); x = r } piece(x, w / 2, a, b); y = b } piece(-w / 2, w / 2, y, y1)
  }
  // tiles or bricks: only their joints
  function joints (f, l, r, a, b, z, c, high = 0.14, long = 0.42) { f.as('small', () => { if (lean) { high *= 2; long *= 1.6 } const n = Math.round((b - a) / high); const m = Math.max(1, Math.round((r - l) / long)); for (let k = 0; k <= n; k++) { if (k && k < n) quad(f, (l + r) / 2, a + k * (b - a) / n, z + 0.012, r - l, 0.014, c); if (k < n) for (let j = 1; j <= m; j++) { const x = l + (j - (k % 2 ? 0.5 : 0)) * (r - l) / m; if (x < r - 0.02) quad(f, x, a + (k + 0.5) * (b - a) / n, z + 0.013, 0.012, (b - a) / n, c) } } }) }
  const cloth = (n) => [1, 0, 2, 3, 1, 2, 0][n % 7]; const isLit = (n) => n % 4 === 1
  const leaves = [[0x2f7d4f, 0x9cc76a], [0x3f8a55, 0xb4dc80]]; const PETALS = [0xe8606a, 0xffd34a, 0xf6a9bd, 0xffffff]
  let lean = false // a house with very much to it: fewer flowers and joints
  function box (f, x, y, z, w, n, c = 0x8a5a3a) { f.box(w, 0.15, 0.18, c, x, y, z).box(w + 0.04, 0.035, 0.22, c, x, y + 0.08, z); row(Math.max(2, Math.round(w / (lean ? 0.3 : 0.24))), (j, a) => { f.rock(0.13, 0.1, 0.09, leaves[(j + n) % 2], x + a * 0.24, y + 0.15, z, { fine: 0, seed: j + n }); if (!lean) f.box(0.055, 0.055, 0.055, PETALS[(n + j) % 4], x + a * 0.24 + 0.03, y + 0.23, z + 0.05, 0.5, j, 0.4) }) } // flowers under a window

  // ----- six kinds of front: each draws the wall between BASE and top, its face at z -----
  const FRONTS = [
    function ribbon (f, o) { // offices: a band of windows to every floor, the tenant's name on the wall below it
      const { w, z, n, i, top, tint, trim, who, line } = o; const e = w / 2 - 0.24; const m = 5; const p = 2 * e / m
      wall(f, w, z, BASE, top, row(n, (k) => [BASE + k * F + 0.68, BASE + k * F + 1.46, [[-e, e]]]), tint)
      for (let k = 0; k < n; k++) {
        const y = BASE + k * F; row(m, (j, a) => casement(f, a * p, y + 1.07, z - WALL, p - 0.05, 0.74, { n: 1, lit: isLit(i + j * 3 + k * 5), cloth: cloth(i + j + k * 2), bar: 0.72, trim, sill: false })); f.box(2 * e + 0.1, 0.06, 0.24, trim, 0, y + 0.66, z - 0.03); f.box(w + 0.04, 0.05, 0.1, trim, 0, y + 1.49, z + 0.03)
        const a = k ? y + 0.02 : y + 0.24; const b = y + 0.6; if ((i * 3 + k * 2) % 5 === 4) joints(f, -e, e, a - 0.06, b, z, line); else Ads.band(f, who(k), 0, (a + b) / 2, z, 2 * e - 0.1, b - a - 0.08)
      }
      for (const s of pm) f.box(0.17, top - BASE, 0.06, tint(BASE, top), s * (w / 2 - 0.115), (BASE + top) / 2, z + 0.03)
    },
    function flats (f, o) { // flats: a balcony each, where the washing hangs
      const { w, z, n, i, top, tint, trim } = o; const deep = 0.66; const rail = [trim, 0x46576b, 0x718799][i % 3]; const own = (i >> 1) % 3
      wall(f, w, z, BASE, top, row(n, (k) => [BASE + k * F + 0.16, BASE + k * F + 1.38, pm.map((s) => [s * 0.8 - 0.6, s * 0.8 + 0.6])]), tint)
      for (let k = 0; k < n; k++) {
        const y = BASE + k * F; const zb = z + deep; f.box(w - 0.04, 0.13, deep, tint(y, y + 0.4), 0, y + 0.065, z + deep / 2).box(w + 0.02, 0.05, 0.06, trim, 0, y + 0.115, zb)
        for (const s of pm) { const q = i + k * 3 + (s > 0 ? 1 : 0); casement(f, s * 0.8, y + 0.78, z - WALL, 1.16, 1.18, { lit: isLit(q), cloth: cloth(q), trim, sill: false }); f.box(0.05, 0.62, deep - 0.03, tint(y, y + 1), s * (w / 2 - 0.045), y + 0.44, z + deep / 2 - 0.02); f.as('glow', () => f.box(0.13, 0.05, 0.13, 0xfff0c0, s * 0.8, y + F - 0.03, z + 0.3)) }
        f.box(0.04, 1.3, deep - 0.06, [0xdfe3ea, 0xffffff], 0, y + 0.78, z + deep / 2 - 0.02) // between the two flats
        if (own === 0) balustrade(f, -w / 2 + 0.03, w / 2 - 0.03, y + 0.13, zb - 0.03, 0.62, rail, 0.16)
        else if (own === 1) { f.box(w - 0.06, 0.44, 0.07, tint(y, y + 0.8), 0, y + 0.35, zb - 0.035); balustrade(f, -w / 2 + 0.03, w / 2 - 0.03, y + 0.56, zb - 0.035, 0.2, rail, 0.6); joints(f, -w / 2 + 0.06, w / 2 - 0.06, y + 0.15, y + 0.55, zb, o.line, 0.1, 0.3) } else { for (const s of pm) { f.as('glass', () => f.box(w / 2 - 0.2, 0.46, 0.02, 0xbfe6ee, s * w / 4, y + 0.4, zb - 0.03)); f.box(w / 2 - 0.16, 0.035, 0.04, rail, s * w / 4, y + 0.16, zb - 0.03) } f.box(w - 0.06, 0.055, 0.075, rail, 0, y + 0.74, zb - 0.03); for (const x of [-w / 2 + 0.05, 0, w / 2 - 0.05]) f.box(0.05, 0.6, 0.05, rail, x, y + 0.43, zb - 0.03) }
        for (const s of pm) { // what each has out there
          const q = (i + k * 2 + (s > 0 ? 3 : 0)) % 5; const x = s * 0.82; if (q < 2) { f.box(1.2, 0.025, 0.025, 0xd5dee8, x, y + 1.24, z + 0.42); for (const t of pm) f.box(0.025, 0.28, 0.025, 0xd5dee8, x + t * 0.52, y + 1.36, z + 0.42); wash(f, x, y + 1.23, z + 0.42, q + k + i) } else if (q === 2) { box(f, x, y + 0.82, zb + 0.05, 0.9, k + i, [0x8a5a3a, 0xc08a58]) } else if (q === 3) { f.rod(0.1, 0.07, 0.16, 0xc8603a, x + s * 0.4, y + 0.21, z + 0.42); f.rock(0.2, 0.34, 0.18, leaves[k % 2], x + s * 0.4, y + 0.6, z + 0.42, { fine: 0, seed: k + i }) }
          if (q !== 3) f.at(x + s * 0.42, y + 0.39, z, () => cooler(f, 0, 0, 0))
        }
      }
      f.box(w - 0.04, 0.1, deep, tint(top - 0.3, top), 0, top - 0.05, z + deep / 2).box(w + 0.02, 0.06, deep + 0.06, trim, 0, top + 0.03, z + deep / 2)
    },
    function stone (f, o) { // an elderly gentleman: pilasters, string courses, keystones
      const { w, z, n, i, top, tint, trim, line } = o; const p = (w - 0.34) / 3; const e = 0.33
      wall(f, w, z, BASE, top, row(n, (k) => [BASE + k * F + 0.5, BASE + k * F + 1.32, [-1, 0, 1].map((a) => [a * p - e, a * p + e])]), tint)
      for (let k = 0; k < n; k++) {
        const y = BASE + k * F; f.box(w + 0.1, 0.09, 0.13, trim, 0, y + 0.2, z + 0.05).box(w + 0.05, 0.04, 0.09, trim, 0, y + 0.135, z + 0.03)
        for (const a of [-1, 0, 1]) {
          const x = a * p; const q = i + k * 3 + a + 1; casement(f, x, y + 0.91, z - WALL, 0.6, 0.76, { lit: isLit(q), cloth: cloth(q), bar: 0.66, trim, sill: false }); f.box(0.86, 0.07, 0.17, trim, x, y + 0.465, z + 0.07); for (const s of pm) f.box(0.07, 0.09, 0.09, trim, x + s * 0.3, y + 0.39, z + 0.045)
          if (k === n - 1) { f.ring(0.36, 0.045, trim, x, y + 1.32, z + 0.03, 0, 0, 0, PI); f.box(0.1, 0.16, 0.1, trim, x, y + 1.68 - 0.02, z + 0.05) } else { f.box(0.84, 0.12, 0.07, trim, x, y + 1.38, z + 0.035); cut(f, [[-0.05, 0], [0.05, 0], [0.085, 0.2], [-0.085, 0.2]], 0.11, trim, x, y + 1.3, z + 0.045) }
          if ((k + a + i) % 3 === 0) box(f, x, y + 0.55, z + 0.1, 0.62, k + a + 5, 0x3a4a40); else if ((k + a + i) % 3 === 1) balustrade(f, x - 0.34, x + 0.34, y + 0.5, z + 0.12, 0.3, dark, 0.11)
        }
        joints(f, -w / 2 + 0.2, w / 2 - 0.2, y + (k ? -0.16 : 0.0), y + 0.1, z, line, 0.13, 0.36)
      }
      for (const a of [-1.5, -0.5, 0.5, 1.5]) { const x = a * p; const l = top - BASE - 0.5; f.box(0.17, l, 0.08, tint(BASE, top), x, BASE + 0.25 + l / 2, z + 0.04).box(0.24, 0.13, 0.13, trim, x, top - 0.28, z + 0.065).box(0.22, 0.12, 0.12, trim, x, BASE + 0.31, z + 0.06) }
      row(13, (j, a) => f.box(0.12, 0.09, 0.12, trim, a * (w - 0.2) / 12, top - 0.1, z + 0.08)); f.box(w + 0.2, 0.09, 0.24, trim, 0, top - 0.01, z + 0.1)
      for (let k = 0; k < Math.min(2, n); k++) { const [t, sub, icon, bg, fg] = o.who(k); void sub; Ads.blade(f, { kind: 'box', t, sub: `${k + 2}F`, icon, bg, fg }, o.side * (w / 2 - 0.1), BASE + k * F + 0.92, z + 0.08, 0.5, 0.86, 0x3a2a24) }
    },
    function stairs (f, o) { // the stairs behind glass from top to bottom at one side, two rooms at the other
      const { w, z, n, i, top, tint, trim, who, side, line } = o; const s = -side; const c = s * (w / 2 - 0.6); const r = 0.38; const m = side * 0.42; const half = w / 2 - 0.68; const y0 = BASE + 0.4; const y1 = top - 0.26
      const cols = [[c - r, c + r]]; const rooms = [m - half + 0.14, m + half - 0.14]; const mid = (rooms[0] + rooms[1]) / 2; const rowsOf = []
      for (let k = 0; k < n; k++) { const y = BASE + k * F; rowsOf.push([y + 0.66, y + 1.44, (s < 0 ? [...cols, [rooms[0], rooms[1]]] : [[rooms[0], rooms[1]], ...cols])]) }
      const all = []; let y = y0; for (const q of rowsOf) { all.push([y, q[0], cols], q); y = q[1] } if (y1 > y) all.push([y, y1, cols]); wall(f, w, z, BASE, top, all.filter(([a, b]) => b - a > 0.01), tint)
      f.as('glow', () => quad(f, c, (y0 + y1) / 2, z - WALL + 0.012, 2 * r, y1 - y0, [0xffd990, 0xfff7dc])); for (let k = 0; k < n; k++) { const a = BASE + k * F; const t = k % 2 ? 1 : -1; if (a + F < y1 + 0.3) { const l = Math.hypot(2 * r, F); f.box(l * 0.86, 0.09, 0.03, 0x8a94a4, c, a + F * 0.55 + 0.2, z - WALL + 0.035, 0, 0, t * Math.atan2(F * 0.8, 2 * r)); f.box(l * 0.86, 0.035, 0.03, dark, c, a + F * 0.55 + 0.56, z - WALL + 0.035, 0, 0, t * Math.atan2(F * 0.8, 2 * r)) } }
      for (let v = y0; v < y1 + 0.01; v += (y1 - y0) / (n * 3)) f.box(2 * r + 0.06, 0.04, 0.08, trim, c, v, z - 0.05); for (const a of [-1, 0, 1]) f.box(0.05, y1 - y0 + 0.06, 0.1, trim, c + a * r, (y0 + y1) / 2, z - 0.04)
      for (let k = 0; k < n; k++) {
        const v = BASE + k * F; const p = (rooms[1] - rooms[0]) / 2; for (const a of pm) { const q = i + k * 3 + a; casement(f, mid + a * p / 2, v + 1.05, z - WALL, p - 0.06, 0.74, { lit: isLit(q + 1), cloth: cloth(q + 1), trim, sill: false }) } f.box(2 * p + 0.12, 0.06, 0.26, trim, mid, v + 0.63, z - 0.01).box(2 * p + 0.2, 0.07, 0.26, tint(v, v + 0.4), mid, v + 1.5, z + 0.13)
        const a = k ? v + 0.02 : v + 0.24; const b = v + 0.57; if ((i + k * 2) % 5 === 3) joints(f, mid - p, mid + p, a - 0.04, b, z, line); else Ads.band(f, who(k), mid, (a + b) / 2, z, 2 * p - 0.02, b - a - 0.06)
      }
    },
    function grid (f, o) { // a deep frame of concrete; in some of its squares hangs a board made for it
      const { w, z, n, i, top, tint, trim, who } = o; const p = (w - 0.12) / 3; const deep = 0.26
      wall(f, w, z, BASE, top, row(n, (k) => [BASE + k * F + 0.36, BASE + k * F + 1.4, [-1, 0, 1].filter((a) => (k * 2 + i + a + 1) % 3).map((a) => [a * p - p / 2 + 0.12, a * p + p / 2 - 0.12])]), tint)
      for (const a of [-1.5, -0.5, 0.5, 1.5]) f.box(0.12, top - BASE - 0.24, deep, tint(BASE, top), a * p, (BASE + top) / 2 + 0.12, z + deep / 2); for (let k = 0; k <= n; k++) { const y = k ? BASE + k * F : BASE + 0.24; f.box(w + 0.01, 0.13, deep + 0.03, tint(y, y + 0.1), 0, Math.min(y, top - 0.06), z + deep / 2 + 0.015) }
      for (let k = 0; k < n; k++) for (const a of [-1, 0, 1]) {
        const y = BASE + k * F; const x = a * p; const g = p - 0.24; if ((k * 2 + i + a + 1) % 3 === 0) { const [t, , icon, bg, fg] = who(k); const y2 = y + (k ? 0.77 : 0.88); const high = k ? 1.12 : 0.96; f.box(g + 0.1, high + 0.08, 0.1, dark, x, y2, z + 0.05).sign({ kind: 'box', t, sub: `${k + 2}F`, icon, bg, fg, at: [x, y2, z + 0.115], w: g + 0.02, h: high, dots: 105 }); continue }
        const q = i + k * 3 + a; casement(f, x, y + 0.88, z - WALL, g - 0.04, 1.0, { n: 2, lit: isLit(q + 1), cloth: cloth(q + 1), bar: 0.7, trim, sill: false }); if ((k + a + i) % 2) box(f, x, y + 0.41, z + 0.12, g - 0.04, q, SLAB); else balustrade(f, x - g / 2, x + g / 2, y + (k ? 0.08 : 0.32), z + deep - 0.05, k ? 0.62 : 0.42, trim, 0.13)
      }
    },
    function bays (f, o) { // flats with bay windows, little copper roofs over them, tiles between
      const { w, z, n, i, top, tint, trim, line } = o; const out = 0.32; const roofs = [copper, 0x46576b, 0x8a4a38][i % 3]
      wall(f, w, z, BASE, top, row(n, (k) => [BASE + k * F + 0.5, BASE + k * F + 1.3, pm.map((s) => [s * 0.82 - 0.5, s * 0.82 + 0.5])]), tint)
      for (let k = 0; k < n; k++) {
        const y = BASE + k * F; joints(f, -w / 2 + 0.03, w / 2 - 0.03, y + (k ? -0.16 : 0.1), y + 0.3, z, line, 0.115, 0.34)
        for (const s of pm) f.at(s * 0.82, y, z, () => {
          const q = i + k * 3 + (s > 0 ? 1 : 0); f.box(1.12, 0.16, out, tint(y, y + 0.6), 0, 0.42, out / 2).box(1.18, 0.05, out + 0.05, trim, 0, 0.5, out / 2 + 0.02); f.plate([[-0.46, 0], [0.46, 0], [0.56, 0.14], [-0.56, 0.14]], out * 0.7, tint(y, y + 0.6), 0, 0.2, out * 0.35, 0, 0, 0, 0)
          casement(f, 0, 0.9, out - 0.1, 0.98, 0.74, { n: 3, lit: isLit(q), cloth: cloth(q), trim, sill: false }); for (const t of pm) { f.at(t * 0.5, 0.9, out / 2 - 0.03, t * H, () => { quad(f, 0, 0, 0.012, out - 0.06, 0.74, isLit(q) ? bulb : pane); f.box(out - 0.06, 0.04, 0.03, trim, 0, 0, 0.02) }); f.box(0.07, 0.8, 0.07, trim, t * 0.51, 0.9, out - 0.02) }
          f.box(1.18, 0.06, out + 0.08, trim, 0, 1.31, out / 2 + 0.02); f.turn(0, 1.4, out / 2 + 0.03, 0.42, 0, 0, () => { f.box(1.22, 0.05, out + 0.14, roofs, 0, 0, 0); row(5, (j, a) => f.box(0.035, 0.04, out + 0.14, roofs, a * 0.28, 0.035, 0)) })
          if (q % 3 === 0) box(f, 0, 0.6, out + 0.1, 0.8, q)
        })
        f.box(0.2, 0.2, 0.05, trim, 0, y + 1.05, z + 0.025); for (const a of [-0.05, 0, 0.05]) f.box(0.15, 0.02, 0.03, dark, 0, y + 1.05 + a, z + 0.055) // an air brick between the flats
      }
    }
  ]
  // a bicycle against the kerb, with few corners: there are many
  function cycle (f, x, z, c, turn = 0.06) {
    const bar = (x1, y1, x2, y2, t, c) => f.box(Math.hypot(x2 - x1, y2 - y1), t, t, c, (x1 + x2) / 2, (y1 + y2) / 2, 0, 0, 0, Math.atan2(y2 - y1, x2 - x1))
    f.at(x, 0, z, turn, () => {
      for (const s of pm) { f.add(new THREE.TorusGeometry(0.31, 0.028, 4, 16), dark, s * 0.5, 0.34, 0); f.as('small', () => row(4, (j) => f.box(0.6, 0.012, 0.012, 0xc4ccd6, s * 0.5, 0.34, 0, 0, 0, j * PI / 4))); f.box(0.36, 0.03, 0.09, c, s * 0.5, 0.69, 0); pin(f, 0.04, 0.1, 0xd5dee8, s * 0.5, 0.34, 0, H) }
      bar(-0.5, 0.34, -0.08, 0.32, 0.035, c); bar(-0.08, 0.32, 0.36, 0.76, 0.05, c); bar(-0.08, 0.32, -0.2, 0.86, 0.045, c); bar(-0.5, 0.34, -0.17, 0.72, 0.03, c); bar(0.5, 0.34, 0.33, 1.02, 0.04, 0xd5dee8); f.box(0.26, 0.07, 0.17, 0x5a3426, -0.22, 0.9, 0); f.box(0.05, 0.04, 0.52, 0xd5dee8, 0.3, 1.04, 0); for (const s of pm) f.box(0.12, 0.05, 0.05, 0x5a3426, 0.25, 1.04, s * 0.26); f.box(0.22, 0.03, 0.05, dark, -0.08, 0.32, 0.07); pin(f, 0.09, 0.02, 0xd5dee8, -0.08, 0.32, 0.05, H)
      f.box(0.34, 0.22, 0.34, [0xb08a5a, 0xe6c890], 0.56, 0.92, 0).box(0.28, 0.02, 0.28, 0x7a5a3a, 0.56, 1.035, 0); f.box(0.34, 0.03, 0.16, dark, -0.56, 0.74, 0); f.box(0.03, 0.32, 0.03, 0xd5dee8, -0.36, 0.16, 0.1, 0.2); glow(f, () => f.box(0.05, 0.06, 0.06, 0xfff0c0, 0.44, 0.76, 0))
    })
  }
  function wash (f, x, y, z, n) { row(4, (j, a) => { const c = [0xffffff, 0x6fa8dc, 0xffd7a8, 0xe8606a, 0x9fd3b8, 0xf3e0ff][(n * 2 + j) % 6]; const q = x + a * 0.27; if ((j + n) % 3) { f.box(0.21, 0.4 + 0.08 * (j % 2), 0.02, c, q, y - 0.23 - 0.04 * (j % 2), z); f.box(0.21, 0.04, 0.03, 0xffffff, q, y - 0.36, z) } else { f.box(0.17, 0.36, 0.03, c, q, y - 0.21, z); for (const s of pm) f.box(0.13, 0.11, 0.03, c, q + s * 0.12, y - 0.1, z, 0, 0, s * -0.5) } for (const s of pm) f.box(0.02, 0.06, 0.035, 0xffb84a, q + s * 0.07, y, z) }) } // shirts and towels, pegged

  // while fn draws, boxes go without the side to the wall: a sixth less of everything
  const facing = (f, fn) => { f.box = (...a) => slab(f, ...a); fn(); delete f.box }
  function block (f, i, both = false, no = i) { // both: a front to the street behind too; no: who has moved in (tokyo_ads.js)
    const w = 3.3 + (i % 3) * 0.13; const n = 3 + (i * 5) % 4; const top = BASE + n * F; const h = 2.7 + n * F; const d = 2.9; const coat = (i * 3 + Math.floor(i / 9)) % 9; const c = COATS[coat]; const trim = FRAMES[coat]; const tint = tone(c, top)
    const style = (i * 5 + Math.floor(i / 6)) % 6; const line = tone(c, 1)(-0.6, -0.6)[0]; const ink = new THREE.Color(line).multiplyScalar(0.72).getHex(); const home = style === 1 || style === 5; const side = no % 2 ? 1 : -1; const bare = no % 3 === 0 && n > 3 ? -side : 0 // bare: the side wall with the big picture
    lean = both || n > 5; shadow(f, w * 0.62, d * 0.64); f.box(w - 2 * WALL, top - 2.6, d - 2 * WALL, tint(2.6, top), 0, (top + 2.6) / 2, 0)
    const half = (no, other) => { // one front: the shop, the way up, what is above
      const who = Ads.lodgers(); const s = no % 2 ? 1 : -1; const name = home ? Ads.estate() : null; const o = { w, z: d / 2, n, i: i + other * 2, top, tint, trim, who, side: s, line: ink }
      FRONTS[style](f, o); if (style === 0 || style === 4) { if (style === 0) Ads.house(f, no, { w: w + 0.02, d, n, F, base: BASE + 0.12, who }) } else if (style === 3) Ads.house(f, no, { w, d, n: Math.min(3, n), F, base: BASE + 0.12, who }); else if (home && name) f.at(s * (w / 2 - 0.1), 0, 0, () => Ads.blade(f, { t: name, down: true, bg: '#fffaf0', fg: '#3a2f3a' }, 0, BASE + 1.5, d / 2 + (style === 1 ? 0.6 : 0), 0.3, 1.9, 0x3a3440))
      ground(f, i + other * 5, w, d, { side: s, no, c, trim, home, name, who, n, out: style === 1 ? 0.52 : 0 })
    }
    f.box(w, 2.72, d - 0.3 - (both ? 0.3 : 0), tint(0, 2.72), 0, 1.36, both ? 0 : -0.15); facing(f, () => { half(no, 0); if (both) f.at(0, 0, 0, PI, () => half(no + 9, 1)); else rear(f, { w, d, n, i, no, top, tint, trim }) })
    // the walls to the neighbours
    facing(f, () => { for (const s of pm) f.at(s * w / 2, 0, 0, s * H, () => {
      const l = d - 2 * WALL;  const open = (k) => s === bare && k >= n - 2 ? [] : k > n - 4 ? [-0.62, 0.62] : []; wall(f, l, 0, BASE, top, row(n, (k) => [BASE + k * F + 0.56, BASE + k * F + 1.32, open(k).map((x) => [x - 0.3, x + 0.3])]), tint)
      for (let k = 0; k < n; k++) { for (const x of open(k)) casement(f, x, BASE + k * F + 0.94, -WALL, 0.55, 0.7, { lit: isLit(i + k * 3 + (x > 0 ? 2 : 0)), cloth: cloth(i + k + (x > 0 ? 1 : 0)), trim, sill: false }); f.box(d, 0.05, 0.06, trim, 0, BASE + k * F + 0.12, 0.02) }
      if (s === bare) Ads.hoarding(f, 0, BASE + (n - 1) * F + 0.12, 0, 1.75, 2.35); f.box(d + 0.02, 0.24, 0.05, SLAB, 0, 0.12, 0.02); Ads.plate(f, no, 1.25, 0.02); joints(f, -d / 2 + 0.1, d / 2 - 0.4, 0.3, 0.85, 0, ink, 0.14, 0.42)
    }) })
    lid(f, { w, d, n, i, no, top, h, tint, trim })
  }
  // behind the house: a way out over iron stairs, kitchens, pipes, bins
  function rear (f, { w, d, n, i, no, top, tint, trim }) {
    f.at(0, 0, 0, PI, () => {
      const z = d / 2; const iron = [0x46576b, 0x6a7a5c, 0x7a4a3c][i % 3]; wall(f, w, z, BASE, top, row(n, (k) => [BASE + k * F + 0.08, BASE + k * F + 1.4, [[-0.98, -0.42], [0.42, 1.06]]]), tint)
      for (let k = 0; k < n; k++) {
        const y = BASE + k * F; f.box(0.54, 1.3, 0.05, DOOR, -0.7, y + 0.74, z - 0.1).box(0.3, 0.4, 0.02, pane, -0.7, y + 1.06, z - 0.066).box(0.05, 0.05, 0.06, gold, -0.51, y + 0.7, z - 0.05); f.box(0.64, 0.56, 0.1, tint(y, y + 0.6), 0.74, y + 0.36, z - 0.08); casement(f, 0.74, y + 1.0, z - WALL, 0.58, 0.68, { lit: isLit(i + k * 2 + 1), cloth: k % 2 ? 3 : 0, trim, sill: false }); f.box(0.76, 0.05, 0.16, trim, 0.74, y + 0.62, z + 0.03); cooler(f, 0.8, y + 0.34, z)
        f.box(1.8, 0.05, 0.5, iron, -0.72, y + 0.04, z + 0.27); balustrade(f, -1.62, 0.18, y + 0.06, z + 0.5, 0.6, iron, 0.3); const l = Math.hypot(1.1, F); const a = Math.atan2(F, 1.1) * (k % 2 ? -1 : 1); const m = y - F / 2 + 0.04; for (const q of pm) f.box(l, 0.08, 0.03, iron, -0.72, m, z + 0.27 + q * 0.15, 0, 0, a); row(5, (j, u) => f.add(new THREE.PlaneGeometry(0.24, 0.3), iron, -0.72 + u * 0.21, m + u * 0.21 * F / 1.1 * Math.sign(a), z + 0.27, -H)); f.box(l, 0.03, 0.03, iron, -0.72, m + 0.5, z + 0.43, 0, 0, a)
      }
      for (const x of [-1.6, 0.16]) f.box(0.05, BASE + (n - 1) * F, 0.05, iron, x, (BASE + (n - 1) * F) / 2, z + 0.5)
      // at the foot: the kitchen door under its lamp, meters, a bin, crates of empties
      f.box(0.84, 2.06, 0.05, trim, 0.95, 1.03, z + 0.02).box(0.72, 1.92, 0.04, DOOR, 0.95, 1.0, z + 0.045).box(0.4, 0.44, 0.02, pane, 0.95, 1.5, z + 0.075).box(0.05, 0.05, 0.08, gold, 0.68, 1.0, z + 0.09).box(1.0, 0.05, 0.36, iron, 0.95, 2.2, z + 0.18).box(0.9, 0.1, 0.34, SLAB, 0.95, 0.05, z + 0.17)
      f.box(0.06, 0.18, 0.05, dark, 0.36, 1.98, z + 0.03).box(0.05, 0.05, 0.18, dark, 0.36, 2.04, z + 0.1); glow(f, () => f.box(0.13, 0.12, 0.13, bulb, 0.36, 1.94, z + 0.18))
      row(3, (j, a) => { f.box(0.2, 0.3, 0.1, [0xb8c0ca, 0xe6eaee], -0.15 + a * 0.26, 1.35, z + 0.05); pin(f, 0.06, 0.02, dark, -0.15 + a * 0.26, 1.4, z + 0.11, H) }); f.box(0.9, 0.035, 0.035, 0xb0b8c4, -0.15, 1.1, z + 0.04)
      if (i % 3 === 1) { for (const s of pm) { pin(f, 0.15, 0.94, [0x9aa6b4, 0xdde4ea], -1.16 + s * 0.17, 0.56, z + 0.22); f.dome(0.15, 0xdde4ea, -1.16 + s * 0.17, 1.03, z + 0.22); f.box(0.09, 0.09, 0.09, 0xd8443a, -1.16 + s * 0.17, 1.22, z + 0.22) } f.box(0.74, 0.03, 0.03, dark, -1.16, 0.8, z + 0.38) } // gas in bottles
      else { const c = i % 3 ? [0x5a7a4a, 0x9cc07a] : [0x2f7a8a, 0x6fc0c8]; f.box(0.6, 0.56, 0.36, c, -1.2, 0.36, z + 0.24).box(0.66, 0.07, 0.4, dark, -1.2, 0.67, z + 0.24); for (const s of pm) pin(f, 0.06, 0.05, dark, -1.2 + s * 0.22, 0.06, z + 0.36, H) }
      f.box(0.46, 0.05, 0.42, iron, -1.4, 1.18, z + 0.27); for (const s of pm) f.box(0.035, 1.2, 0.035, iron, -1.4 + s * 0.13, 0.6, z + 0.46); row(4, (j) => f.box(0.26, 0.03, 0.03, iron, -1.4, 0.24 + j * 0.27, z + 0.46)) // the last bit is a ladder
      f.box(0.4, 0.26, 0.3, 0xe0b030, -0.4, 0.16, z + 0.2).box(0.4, 0.26, 0.3, 0xc8503a, -0.4, 0.44, z + 0.2); row(3, (j, a) => pin(f, 0.045, 0.2, 0x3f7a4a, -0.4 + a * 0.11, 0.64, z + 0.2))
      downpipe(f, w / 2 - 0.1, top, z); f.box(w + 0.02, 0.22, 0.04, SLAB, 0, 0.11, z + 0.012)
    })
    Ads.yard(f, no, d / 2, -0.12, 1.75)
  }
  // on the roof: a parapet with its coping, then what every roof carries, never the same
  function lid (f, { w, d, n, i, no, top, h, tint, trim }) {
    const y = top; const t = 0.12; const high = 0.36; const kind = i % 3; const e = w / 2 - 0.3; for (const s of pm) { f.box(w, high, t, tint(y, y + high), 0, y + high / 2, s * (d / 2 - t / 2)).box(t, high, d - 2 * t, tint(y, y + high), s * (w / 2 - t / 2), y + high / 2, 0); f.box(w + 0.1, 0.06, t + 0.1, trim, 0, y + high + 0.03, s * (d / 2 - t / 2)).box(t + 0.1, 0.06, d - 2 * t - 0.1, trim, s * (w / 2 - t / 2), y + high + 0.03, 0) }
    f.box(w - 2 * t, 0.08, d - 2 * t, [0x6f8a7c, 0x8aa596], 0, y + 0.03, 0)
    // the stairs come out here
    const s = i % 2 ? 1 : -1; f.at(s * (e - 0.36), y + 0.07, -d / 2 + 0.78, () => { f.box(1.0, 1.16, 1.0, tint(top - 1, top), 0, 0.58, 0).box(1.14, 0.08, 1.14, trim, 0, 1.2, 0); f.box(0.56, 0.9, 0.05, DOOR, 0, 0.47, 0.51).box(0.24, 0.24, 0.02, pane, 0, 0.7, 0.545).box(0.05, 0.05, 0.05, gold, s * 0.18, 0.46, 0.55).box(0.7, 0.05, 0.24, trim, 0, 0.98, 0.6); f.box(0.04, 1.1, 0.04, 0xd5dee8, -s * 0.54, 0.6, 0.2).box(0.04, 1.1, 0.04, 0xd5dee8, -s * 0.54, 0.6, 0.44); row(5, (j) => f.box(0.03, 0.03, 0.24, 0xd5dee8, -s * 0.54, 0.2 + j * 0.2, 0.32)) })
    const tank = (x, z) => { for (const a of pm) for (const b of pm) f.box(0.06, 0.4, 0.06, 0x46576b, x + a * 0.26, y + 0.27, z + b * 0.26); f.box(0.7, 0.06, 0.7, 0x46576b, x, y + 0.48, z); f.rod(0.4, 0.4, 0.74, [0xb9c7d6, 0xf2f7fb], x, y + 0.88, z); for (const q of [0.62, 1.12]) f.rod(0.415, 0.415, 0.04, 0x9fb0c2, x, y + q, z); f.lathe([[0.42, 0], [0.3, 0.12], [0.1, 0.17], [0, 0.17]], 0xd5dee8, x, y + 1.25, z); f.box(0.05, 0.9, 0.05, 0x8a94a4, x + 0.42, y + 0.5, z) }
    const fans = (x, z) => { f.box(1.3, 0.06, 0.1, dark, x, y + 0.1, z - 0.2).box(1.3, 0.06, 0.1, dark, x, y + 0.1, z + 0.2); for (const a of pm) { f.box(0.6, 0.56, 0.56, [0xcfd5dd, 0xffffff], x + a * 0.34, y + 0.41, z); pin(f, 0.21, 0.03, dark, x + a * 0.34, y + 0.7, z); for (const q of [0, H]) f.box(0.4, 0.015, 0.025, 0xd5dee8, x + a * 0.34, y + 0.722, z, 0, q + 0.5); row(4, (j, u) => f.box(0.48, 0.02, 0.012, 0x9aa6b4, x + a * 0.34, y + 0.4 + u * 0.1, z + 0.287)) } f.box(0.06, 0.06, 0.8, 0xb0603a, x + 0.75, y + 0.12, z - 0.3) }
    const mast = (x, z) => f.as('small', () => { pin(f, 0.03, 2, 0x718799, x, y + 1.05, z); f.box(0.2, 0.08, 0.2, SLAB, x, y + 0.1, z); row(6, (j) => f.box(0.8 - j * 0.09, 0.025, 0.025, 0x718799, x, y + 1.7, z - 0.4 + j * 0.16)); f.box(0.025, 0.025, 0.95, 0x718799, x, y + 1.7, z); for (const a of pm) wire(f, [[x, y + 1.5, z], [x + a * 0.5, y + 0.08, z + 0.2]], 0.012, 0x718799, 1) })
    const garden = (x, z) => { f.box(1.5, 0.24, 0.5, [0x8a5a3a, 0xc08a58], x, y + 0.19, z); f.box(1.42, 0.03, 0.42, 0x5a3f30, x, y + 0.315, z); row(5, (j, a) => { f.rock(0.17, 0.2 + 0.06 * (j % 2), 0.17, leaves[j % 2], x + a * 0.28, y + 0.47, z, { fine: 0, seed: j + i }); f.box(0.07, 0.07, 0.07, PETALS[(j + i) % 4], x + a * 0.28, y + 0.66 + 0.06 * (j % 2), z + 0.1, 0.4, j) }) }
    if (kind === 1 && Ads.roof(f, no, w, y + 0.3, d / 2 - 0.3)) { for (const a of pm) f.box(0.05, 0.05, 1.7, 0x46576b, a * (w / 2 - 0.4), y + 0.86, d / 2 - 0.98, -0.95); fans(-s * 0.6, -0.55) } else if (kind === 0) { tank(-s * (e - 0.3), -d / 2 + 0.72); fans(s * 0.2, 0.55); mast(-s * (e - 0.1), 0.5) } else { garden(-s * 0.55, 0.85); mast(-s * (e - 0.1), -0.6); fans(-s * 0.3, -0.3) }
  }
  // ----- the ground floor, its front at z = d / 2 (the wall stands 0.3 back): the way up to the floors at one side, the shop beside it -----
  // Open shops spill out over the pavement, the others show their goods behind glass. Kinds: as SHOPS in tokyo_ads.js.
  const OPEN = [1, 2, 5, 10]; const AWNING = [2, 3, 6, 8, 9]
  function ground (f, i, w, d, { side: s, no, c, trim, home, name, who, n, out = 0 }) {
    const z = d / 2; const k = i % 12; const zi = z - 0.3; const wide = 1.0; const colour = [0x3a8fd0, verm, 0x4aa66a, 0xd9722a, 0x8a5fc0, 0xe0508a, 0x2f9aa0, 0xb98a3e, 0xc98a4a, 0xd0708a, 0x7a3a28, 0x3a78b8][k]; const c0 = tone(c, 12)(0, 2.7)
    const hall = s * (w / 2 - 0.16 - wide / 2); const x0 = -w / 2 + 0.16; const [l, r] = s > 0 ? [x0, hall - wide / 2 - 0.1] : [hall + wide / 2 + 0.1, w / 2 - 0.16]; const mid = (l + r) / 2; const width = r - l; const open = OPEN.includes(k)
    // piers, header, threshold
    for (const x of [-w / 2 + 0.08, w / 2 - 0.08, hall - s * (wide / 2 + 0.05)]) { const t = Math.abs(x) > w / 2 - 0.1 ? 0.16 : 0.1; f.box(t, 2.42, 0.3, c0, x, 1.21, z - 0.15).box(t + 0.03, 0.34, 0.33, SLAB, x, 0.17, z - 0.14) } f.box(w, 0.33, 0.3, c0, 0, 2.565, z - 0.15)
    f.box(w + 0.02, 0.09, 0.46, SLAB, 0, 0.045, z - 0.06); f.as('small', () => row(12, (j, a) => f.add(new THREE.PlaneGeometry(0.14, 0.03), 0x5a6270, a * w / 12.6, 0.103, z + 0.12, -H))) // the gutter
    // the way up: a door, who is there, a lamp
    f.box(wide, 2.33, 0.03, [0x5a5562, 0x8a8492], hall, 1.25, zi + 0.02); const dx = hall + s * 0.2; f.box(0.6, 2.04, 0.06, trim, dx, 1.1, zi + 0.05); glow(f, () => f.box(0.44, 1.28, 0.02, WARM, dx, 1.34, zi + 0.092)); f.box(0.44, 0.44, 0.03, DOOR, dx, 0.42, zi + 0.09).box(0.035, 0.5, 0.05, gold, dx - s * 0.17, 1.05, zi + 0.125).box(0.44, 0.03, 0.03, trim, dx, 1.6, zi + 0.1); f.box(0.56, 0.02, 0.24, 0x7a4a3c, dx, 0.1, z - 0.1)
    const px = hall - s * 0.3; if (home) { f.box(0.34, 0.62, 0.09, [0xb8c0ca, 0xe6eaee], px, 1.12, zi + 0.07); for (let j = 0; j < 8; j++) f.box(0.14, 0.125, 0.02, j % 3 ? 0xd5dce4 : 0xf4f6f8, px + (j % 2 - 0.5) * 0.16, 0.89 + (j >> 1) * 0.15, zi + 0.122).box(0.09, 0.02, 0.012, dark, px + (j % 2 - 0.5) * 0.16, 0.92 + (j >> 1) * 0.15, zi + 0.138); f.box(0.13, 0.2, 0.04, dark, px, 1.66, zi + 0.055); glow(f, () => f.box(0.07, 0.05, 0.02, 0x9ae8ff, px, 1.7, zi + 0.08)); const t = Ads.family(); if (t) f.sign({ t, at: [px, 1.51, zi + 0.045], w: 0.24, h: 0.1, bg: '#fffaf0', fg: INK, dim: true, dots: 220 }) } else Ads.directory(f, who, n, px, 1.34, zi + 0.035)
    glow(f, () => f.box(0.5, 0.04, 0.12, 0xfff0c0, hall, 2.38, z - 0.14)); if (home && name) f.box(0.94, 0.24, 0.05, 0x3a3440, hall, 2.24, z - 0.02).sign({ t: name, at: [hall, 2.24, z + 0.012], w: 0.88, h: 0.19, bg: null, fg: '#ffe9ae', dots: 190 })
    pin(f, 0.13, 0.22, [0x6a7480, 0xa2acb8], hall - s * 0.28, 0.2, z - 0.08); f.rock(0.17, 0.26, 0.15, leaves[i % 2], hall - s * 0.28, 0.5, z - 0.08, { fine: 0, seed: i })
    // the fascia with the name of the shop, lamps over it
    const zf = z + out; const q = Ads.shop(k); f.box(w + 0.04, 0.5, 0.2 + out, colour, 0, 2.62, zf + 0.1 - out / 2).box(w + 0.12, 0.06, 0.3 + out, trim, 0, 2.9, zf + 0.14 - out / 2).box(w + 0.06, 0.05, 0.25 + out, trim, 0, 2.36, zf + 0.115 - out / 2)
    if (q) { const a = q.sub ? w * 0.31 : 0.12; f.box(w - a - 0.22, 0.4, 0.03, trim, -w / 2 + 0.1 + (w - a - 0.22) / 2, 2.625, zf + 0.21).sign({ t: q.t, at: [-w / 2 + 0.1 + (w - a - 0.22) / 2, 2.625, zf + 0.238], w: w - a - 0.28, h: 0.35, bg: '#ffffff', fg: css(colour), dots: 120 }); if (q.sub) f.sign({ t: q.sub, at: [w / 2 - a / 2 - 0.05, 2.625, zf + 0.213], w: a - 0.06, h: 0.32, bg: css(colour), fg: '#ffffff', dots: 120 }) }
    if (!out) row(3, (j, a) => { const x = a * w * 0.32; f.box(0.03, 0.03, 0.22, dark, x, 2.97, zf + 0.3); glow(f, () => f.box(0.18, 0.05, 0.08, 0xfff0c0, x, 2.95, zf + 0.42)) })
    // the room behind
    glow(f, () => f.box(width, 2.3, 0.03, WARM, mid, 1.25, zi + 0.02)); glow(f, () => f.box(width - 0.2, 0.04, 0.12, 0xffffff, mid, 2.38, z - 0.18))
    if (AWNING.includes(k)) { const m = 9; const p = (width + 0.24) / m; row(m, (j, a) => { const t = j % 2 ? 0xffffff : colour; f.box(p, 0.045, 0.78, t, mid + a * p, 2.2, z + out * 0.08 + 0.42, 0.3); f.box(p, 0.14, 0.03, t, mid + a * p, 2.02, z + out * 0.08 + 0.79); f.box(p * 0.6, 0.05, 0.03, t, mid + a * p, 1.93, z + out * 0.08 + 0.79) }); for (const t of pm) f.box(0.03, 0.03, 0.8, dark, mid + t * (width / 2 + 0.06), 2.08, z + out * 0.08 + 0.4, 0.1); row(4, (j, a) => f.box(0.025, 0.03, 0.76, dark, mid + a * width / 3.2, 2.165, z + out * 0.08 + 0.42, 0.3)) }
    const door = mid - s * (width / 2 - 0.34); const wl = s > 0 ? l + 0.7 : l; const wr = s > 0 ? r : r - 0.7; const wm = (wl + wr) / 2; const ww = wr - wl
    if (!open) { // glass front: a door, then a window over a low wall
      f.box(0.66, 2.08, 0.05, trim, door, 1.13, z - 0.17); glow(f, () => f.box(0.5, 1.62, 0.02, WARM, door, 1.26, z - 0.135)); f.box(0.5, 0.2, 0.03, colour, door, 0.28, z - 0.13).box(0.5, 0.03, 0.03, trim, door, 1.02, z - 0.12).box(0.035, 0.42, 0.05, gold, door + s * 0.2, 1.12, z - 0.1); f.box(0.6, 0.02, 0.3, colour, door, 0.1, z + 0.02); f.box(0.62, 0.05, 0.1, trim, door, 2.22, z - 0.12)
      f.box(ww, 0.38, 0.12, colour, wm, 0.28, z - 0.08).box(ww, 0.05, 0.2, trim, wm, 0.49, z - 0.06); joints(f, wl, wr, 0.1, 0.46, z - 0.02, tone(trim, 1)(1, 1)[0], 0.12, 0.2); f.box(ww, 0.05, 0.08, trim, wm, 2.38, z - 0.06).box(ww, 0.04, 0.06, trim, wm, 1.98, z - 0.06); for (const x of [wl + 0.025, wm, wr - 0.025]) f.box(0.05, 1.88, 0.07, trim, x, 1.45, z - 0.06); f.as('glass', () => quad(f, wm, 1.45, z - 0.07, ww, 1.86, 0xd8f4ff))
    }
    // goods in the window: g: how many side by side
    const zs = zi + 0.13; const g = Math.max(3, Math.floor(ww / 0.17)); const shelf = (y, fn, wood = 0xf4f1ea) => { f.box(ww - 0.06, 0.03, 0.2, wood, wm, y, zs); row(g, (j, a) => fn(wm + a * (ww - 0.12) / g, y + 0.015, j)) }
    if (k === 0 || k === 4) for (const [e, y] of [0.56, 0.92, 1.28, 1.64].entries()) shelf(y, (x, v, j) => (j + e) % 3 ? f.box(0.12, 0.2 + 0.05 * (j % 2), 0.12, [verm, 0x4aa66a, sun, 0x3a8fd0, 0xffffff][(j * 3 + e * 2) % 5], x, v + 0.1 + 0.025 * (j % 2), zs) : pin(f, 0.055, 0.24, [0x6fd0e0, 0xf6a34a, 0xb7e07a][(j + e) % 3], x, v + 0.12, zs))
    if (k === 4) glow(f, () => f.box(0.4, 0.13, 0.03, 0x3fc07a, wm, 2.16, z - 0.03).box(0.13, 0.4, 0.034, 0x3fc07a, wm, 2.16, z - 0.03)) // the green cross
    if (k === 1) { // a counter to the street, four stools, bowls that steam
      f.box(width - 0.06, 0.84, 0.26, [0x8a5a3a, 0xc08a58], mid, 0.5, z - 0.05).box(width, 0.06, 0.42, 0xe0b07a, mid, 0.95, z); f.as('small', () => row(9, (j, a) => quad(f, mid + a * width / 9.5, 0.5, z + 0.092, 0.025, 0.74, 0x6b4030))); row(3, (j, a) => { const x = mid + a * width / 3.2; pin(f, 0.15, 0.05, verm, x, 0.62, z + 0.42); pin(f, 0.03, 0.5, 0xb0b8c4, x, 0.34, z + 0.42); pin(f, 0.12, 0.03, 0xb0b8c4, x, 0.1, z + 0.42); f.lathe([[0.06, 0], [0.14, 0.1], [0.15, 0.12]], verm, x, 0.98, z); pin(f, 0.125, 0.02, sun, x, 1.085, z); f.box(0.07, 0.015, 0.05, 0xffffff, x + 0.03, 1.105, z); f.box(0.012, 0.012, 0.3, beam, x - 0.05, 1.13, z + 0.04, 0.2) })
      noren(f, mid, 2.32, z + 0.02, width - 0.1, verm, 5); for (const a of pm) lantern(f, mid + a * (width / 2 - 0.02), 1.98, z + 0.3, 0.8); f.box(width - 0.3, 0.03, 0.14, 0xe0b07a, mid, 1.5, zi + 0.12); row(7, (j, a) => pin(f, 0.045, 0.2, [0x3f7a4a, 0x7a3a28, 0xe8dcc0][j % 3], mid + a * 0.22, 1.62, zi + 0.12))
    }
    if (k === 2) { row(3, (j, a) => { const p = width / 3; const x = mid + a * p; f.box(p - 0.04, 0.42, 0.5, [0x9a6a44, 0xd39956], x, 0.31, z + 0.1); f.box(p - 0.04, 0.05, 0.56, 0xd39956, x, 0.58, z + 0.1, 0.24); for (let m = 0; m < 9; m++) oval(f, [[0xe8503a, 0xff9a5a], [0x5fae4a, 0xb8e07a], [0xf2a92e, 0xffe07a]][j], x + (m % 3 - 1) * (p - 0.12) / 3, 0.72 - Math.floor(m / 3) * 0.045, z - 0.06 + Math.floor(m / 3) * 0.17, 0.085); f.box(0.2, 0.13, 0.015, 0xffffff, x, 0.44, z + 0.36) }); f.box(width - 0.1, 0.03, 0.18, oak, mid, 1.3, zi + 0.13); row(6, (j, a) => { oval(f, [0xff9a3a, 0xc8443a, 0xb8d85a][j % 3], mid + a * width / 6.6, 1.4, zi + 0.14, 0.08) }); for (const a of pm) f.at(mid + a * width / 4, 1.86, zi + 0.14, () => row(5, (j, u) => f.tube([[u * 0.03, 0, 0], [u * 0.055, -0.1, 0.03], [u * 0.05, -0.2, 0]], 0.022, 0xffd84a, 0.012))) }
    if (k === 3) { f.box(ww - 0.1, 0.5, 0.16, [0x6b4030, 0x9a6448], wm, 0.76, zs); f.box(ww - 0.06, 0.04, 0.2, 0xe0b07a, wm, 1.03, zs); f.box(0.3, 0.3, 0.14, 0xc8503a, wm - ww * 0.24, 1.2, zs).box(0.3, 0.05, 0.16, 0xd5dee8, wm - ww * 0.24, 1.37, zs); row(3, (j, a) => { f.lathe([[0.06, 0], [0.09, 0.02]], 0xffffff, wm + ww * 0.2 + a * 0.2, 1.05, zs); f.box(0.1, 0.07, 0.08, [0xfff0c4, 0x7a4a3c, 0xf6a9bd][j], wm + ww * 0.2 + a * 0.2, 1.11, zs) }); for (const a of pm) { wire(f, [[wm + a * ww * 0.24, 2.36, zs], [wm + a * ww * 0.24, 1.98, zs]], 0.01, dark, 1); glow(f, () => f.dome(0.12, 0xffb84a, wm + a * ww * 0.24, 1.86, zs)) }
      f.at(hall - s * (wide / 2 + 1.0), 0, z + 0.5, () => { pin(f, 0.25, 0.04, oak, 0, 0.7, 0); pin(f, 0.025, 0.62, dark, 0, 0.38, 0); pin(f, 0.16, 0.03, dark, 0, 0.03, 0); pin(f, 0.05, 0.08, 0xffffff, 0.07, 0.76, 0.03); for (const a of pm) { f.box(0.24, 0.035, 0.24, colour, a * 0.4, 0.42, 0).box(0.03, 0.34, 0.24, colour, a * 0.51, 0.62, 0); for (const u of pm) for (const v of pm) f.box(0.025, 0.42, 0.025, dark, a * 0.4 + u * 0.1, 0.21, v * 0.1) } }) }
    if (k === 5) row(2, (j, a) => { const x = mid + a * width * 0.5; const y = [0xe0508a, 0x3aa8e0, 0xffc83a][(j + i) % 3]; f.box(0.8, 0.66, 0.6, y, x, 0.42, z + 0.02).box(0.82, 0.24, 0.62, y, x, 1.86, z + 0.02); for (const u of pm) for (const v of pm) f.box(0.045, 1, 0.045, 0xf4f1ea, x + u * 0.37, 1.25, z + 0.02 + v * 0.27); f.box(0.74, 0.96, 0.03, 0xffe0ec, x, 1.25, z - 0.24); f.as('glass', () => f.box(0.7, 0.98, 0.5, 0xdff6ff, x, 1.25, z + 0.04)); f.box(0.7, 0.03, 0.04, 0xb0b8c4, x, 1.66, z + 0.02).box(0.02, 0.2, 0.02, dark, x + 0.05, 1.56, z + 0.02); for (const u of [-1, 0, 1]) f.box(0.02, 0.12, 0.02, 0xb0b8c4, x + 0.05 + u * 0.04, 1.42, z + 0.02, 0, 0, u * 0.5); for (let m = 0; m < 10; m++) { const c = [0xff9ab8, 0xffffff, 0xffe27a, 0x9ad7ff][m % 4]; const u = x + (m % 5 - 2) * 0.13; const v = 0.86 + (m > 4 ? 0.1 : 0); const p = z - 0.08 + (m > 4 ? 0.1 : 0.2); oval(f, c, u, v, p, 0.085); for (const e of pm) f.box(0.035, 0.04, 0.03, c, u + e * 0.045, v + 0.08, p) } f.box(0.62, 0.05, 0.16, dark, x, 0.8, z + 0.38); f.box(0.02, 0.1, 0.02, 0xd5dee8, x - 0.14, 0.87, z + 0.4); oval(f, verm, x - 0.14, 0.94, z + 0.4, 0.035); f.box(0.3, 0.22, 0.02, dark, x + 0.14, 0.36, z + 0.33); glow(f, () => { f.box(0.7, 0.14, 0.02, 0xffffff, x, 1.86, z + 0.34); row(5, (m, u) => f.box(0.05, 0.05, 0.03, NEON[(m + j) % 6], x + u * 0.14, 1.86, z + 0.355)) }) })
    if (k === 6) { shelf(1.5, (x, y, j) => { pin(f, 0.05, 0.11, 0xc8603a, x, y + 0.055, zs); f.rock(0.08, 0.1, 0.07, leaves[j % 2], x, y + 0.18, zs, { fine: 0, seed: j }) }, oak); for (let e = 0; e < 2; e++) { f.box(width - 0.76, 0.18 + 0.2 * (1 - e), 0.24, [0x9a6a44, 0xd39956], wm, 0.18 + 0.1 * (1 - e), z + 0.16 + e * 0.24); row(5, (j, a) => { const x = wm + a * (width - 0.8) / 5; const y = 0.27 + 0.2 * (1 - e); const v = z + 0.16 + e * 0.24; pin(f, 0.085, 0.2, [0xb0b8c4, 0xe6eaee], x, y + 0.1, v, 0, 0, 0.065); f.cone(0.1, 0.2, leaves[j % 2], x, y + 0.27, v, PI); for (let m = 0; m < 5; m++) f.box(0.065, 0.065, 0.065, [0xf27a9a, 0xffd34a, 0xffffff, 0xe5533d, 0xb48ae8][(j * 2 + e) % 5], x + 0.075 * sin(m * 1.3) * (m ? 1 : 0), y + 0.39 + 0.03 * (m % 2), v + 0.075 * cos(m * 1.3) * (m ? 1 : 0), m, m * 2) }) } }
    if (k === 7) { for (const [e, y] of [0.56, 0.94, 1.32, 1.7].entries()) { f.box(ww - 0.06, 0.03, 0.2, oak, wm, y, zs); const m = Math.floor(ww / 0.075); row(m, (j, a) => { const b = 0.2 + 0.035 * ((j * 5 + e) % 4); f.box(0.06, b, 0.13, [verm, 0x3a8fd0, 0xf4e6cb, 0x4aa66a, sun, 0x6a4ab8][(j * 5 + e * 2) % 6], wm + a * (ww - 0.1) / m, y + 0.015 + b / 2, zs) }) } f.box(ww - 0.1, 0.5, 0.34, [0x8a5a3a, 0xc08a58], wm, 0.34, z + 0.26); row(4, (j, a) => { for (let m = 0; m < 3; m++) f.box(0.2, 0.05, 0.26, [verm, 0xf4e6cb, 0x3a8fd0, sun][(j + m) % 4], wm + a * (ww - 0.14) / 4, 0.62 + m * 0.052, z + 0.26, 0, m * 0.12 - 0.1) }) }
    if (k === 8) for (const [e, y] of [0.56, 0.98, 1.4].entries()) shelf(y, (x, v, j) => { if ((j + e) % 3 === 0) f.box(0.13, 0.12, 0.17, [0xb8743a, 0xf0c078], x, v + 0.06, zs); else if ((j + e) % 3 === 1) oval(f, [0xb8743a, 0xf0c078], x, v + 0.06, zs, 0.08, 0.055, 0.09); else { f.box(0.05, 0.05, 0.2, [0xa8642e, 0xe8b468], x - 0.035, v + 0.03, zs); f.box(0.05, 0.05, 0.2, [0xa8642e, 0xe8b468], x + 0.03, v + 0.03, zs) } }, 0xe0b07a)
    if (k === 9) { for (const a of pm) { const x = wm + a * ww * 0.25; const b = [0xe8606a, 0x3a78b8, 0xf0b84a, 0x4a9a7a][(i + (a > 0 ? 1 : 0)) % 4]; pin(f, 0.12, 0.03, 0xd5dee8, x, 0.54, zs); f.box(0.025, 0.4, 0.025, 0xb0b8c4, x, 0.74, zs); f.cone(0.17, 0.62, b, x, 1.12, zs, 0, 0, 0, { scale: [1, 1, 0.6] }); f.box(0.2, 0.26, 0.11, b, x, 1.4, zs); for (const u of pm) f.box(0.05, 0.36, 0.06, 0xf0d8c0, x + u * 0.13, 1.34, zs, 0, 0, u * 0.14); oval(f, 0xf0d8c0, x, 1.66, zs, 0.08, 0.1); f.box(0.24, 0.025, 0.2, 0xc98a2e, x, 1.74, zs).box(0.13, 0.08, 0.11, 0xc98a2e, x, 1.79, zs) } f.at(wm, 0, z + 0.36, () => { for (const a of pm) f.box(0.03, 1.14, 0.03, 0xb0b8c4, a * 0.42, 0.58, 0).box(0.03, 0.03, 0.34, 0xb0b8c4, a * 0.42, 0.03, 0); f.box(0.9, 0.03, 0.03, 0xb0b8c4, 0, 1.14, 0); row(7, (j, a) => { const c = [0x3a78b8, 0xffffff, 0xe8606a, 0xf0b84a, 0x4a9a7a][(j + i) % 5]; f.box(0.05, 0.5 + 0.07 * (j % 3), 0.26, c, a * 0.115, 0.83 - 0.035 * (j % 3), 0) }) }) }
    if (k === 10) { row(2, (j, a) => { const p = width / 2; const x = mid + a * p; f.box(p - 0.04, 1.9, 0.04, [0x6b4030, 0x9a6448], x, 1.05, z - 0.14 + j * 0.05); glow(f, () => f.box(p - 0.16, 1.2, 0.02, WARM, x, 1.34, z - 0.11 + j * 0.05)); row(5, (m, u) => f.box(0.025, 1.24, 0.03, 0x5a3426, x + u * (p - 0.16) / 5, 1.34, z - 0.09 + j * 0.05)) }); noren(f, mid, 2.3, z + 0.03, width - 0.4, 0x1f3f66, 4); row(5, (j, a) => lantern(f, mid + a * width / 5.2, 2.12, z + 0.38, 0.52)); f.box(width + 0.1, 0.04, 0.05, dark, mid, 2.32, z + 0.38); for (let j = 0; j < 3; j++) { const x = mid - s * (width / 2 - 0.22) + (j === 2 ? 0.02 : (j - 0.5) * 0.42) * s; const y = j === 2 ? 0.7 : 0.29; pin(f, 0.2, 0.38, [0xe8dcc0, 0xfffaec], x, y, z + 0.26); for (const u of pm) pin(f, 0.205, 0.03, oak, x, y + u * 0.11, z + 0.26); f.box(0.16, 0.16, 0.02, verm, x, y, z + 0.46) } }
    if (k === 11) { f.at(s > 0 ? wr - 0.16 : wl + 0.16, 1.24, z + 0.16, () => { f.box(0.12, 0.05, 0.2, 0xd5dee8, 0, 0.36, -0.08).box(0.12, 0.05, 0.2, 0xd5dee8, 0, -0.36, -0.08); pin(f, 0.1, 0.06, 0xd5dee8, 0, 0.36, 0.02); pin(f, 0.1, 0.06, 0xd5dee8, 0, -0.36, 0.02); glow(f, () => { pin(f, 0.08, 0.68, 0xffffff, 0, 0, 0.02); row(6, (j, a) => f.box(0.165, 0.05, 0.165, j % 2 ? 0x2f6fc4 : 0xe23a34, 0, a * 0.11, 0.02, 0, 0.4, 0.42)) }) }); f.box(ww * 0.7, 0.8, 0.02, [0xa8c8d8, 0xe8f6fc], wm, 1.45, zi + 0.05); f.box(ww * 0.74, 0.03, 0.12, trim, wm, 1.02, zi + 0.1); row(4, (j, a) => pin(f, 0.03, 0.14, [0x3a8fd0, verm, sun, 0x4aa66a][j], wm + a * 0.14, 1.1, zi + 0.1)); f.box(0.34, 0.1, 0.16, verm, wm, 0.68, zs).box(0.34, 0.4, 0.06, verm, wm, 0.9, zs - 0.07).box(0.06, 0.2, 0.06, 0xd5dee8, wm, 0.56, zs) }
    if (i % 7 === 0 && !open && k !== 11) f.at(s > 0 ? wr - 0.16 : wl + 0.16, 0, z + 0.3, 0, 0.84, () => vending(f, 0, 0, i)); if (i % 5 === 2 && i % 7 && k !== 3) cycle(f, mid - s * 0.2, z + 0.72, [0x3a8fd0, 0xe5533d, 0x4aa66a][i % 3])
    Ads.street(f, no, w, z, { kind: k, by: i % 7 || open || k === 11 ? hall - s * (wide / 2 + 0.05) : null })
  }
  function vending (f, x, z, i = 0) { // drinks, hot and cold, day and night
    const c = [0xffffff, verm, 0x2f7fc4, 0x3fa06a][i % 4]; f.at(x, 0, z, 0, () => { f.box(0.78, 1.72, 0.5, c, 0, 0.88, 0).box(0.82, 0.07, 0.54, 0xd5dee8, 0, 1.77, 0).box(0.7, 0.06, 0.44, dark, 0, 0.03, 0); glow(f, () => f.box(0.66, 0.84, 0.04, 0xf4fbff, 0, 1.18, 0.25)); for (let r = 0; r < 3; r++) row(5, (j, a) => f.add(new THREE.CylinderGeometry(0.042, 0.042, 0.19, 6), [verm, 0x3a8fd0, 0x4aa66a, sun, 0x7a4a2c][(j + r * 2 + i) % 5], a * 0.125, 0.89 + r * 0.27, 0.3)); for (let r = 0; r < 3; r++) f.box(0.62, 0.03, 0.05, [verm, 0x3a8fd0][r % 2], 0, 0.76 + r * 0.27, 0.29); f.box(0.5, 0.2, 0.05, dark, -0.04, 0.32, 0.25).box(0.08, 0.2, 0.05, steel, 0.27, 0.56, 0.26); f.sign({ t: i % 2 ? 'あったか〜い' : 'つめた〜い', at: [0, 0.53, 0.253], w: 0.4, h: 0.1, bg: i % 2 ? '#d8231c' : '#2f7fc4', fg: '#ffffff', dots: 200 }).sign({ t: '130円', at: [0, 1.66, 0.253], w: 0.6, h: 0.1, bg: '#ffe14a', fg: '#d8231c', dots: 200 }) })
  }
  // the wall of capsule toys: three high, six wide
  function capsules (f) {
    shadow(f, 1.9, 0.6); f.box(3.7, 2.9, 0.5, [0x3f4a5e, 0x6d7e98], 0, 1.4, -0.32); for (let r = 0; r < 3; r++) row(6, (j, a) => { const x = a * 0.6; const y = 0.4 + r * 0.82; const c = [0xe0508a, 0x3a8fd0, 0xffc83a, 0x4aa66a, 0xf08a3a, 0x8a5fc0][(j + r * 2) % 6]; f.soft(0.54, 0.76, 0.5, 0.06, c, x, y, 0.08); f.as('glass', () => f.box(0.42, 0.34, 0.06, 0xdff6ff, x, y + 0.14, 0.34)); row(5, (m) => { oval(f, NEON[(m + j + r) % 6], x + (m % 3 - 1) * 0.12, y + 0.06 + (m > 2 ? 0.13 : 0), 0.33, 0.06) }); pin(f, 0.085, 0.06, 0xffffff, x + 0.1, y - 0.16, 0.36, H); f.box(0.15, 0.03, 0.05, steel, x + 0.1, y - 0.16, 0.4); f.box(0.16, 0.13, 0.05, dark, x - 0.13, y - 0.22, 0.34) })
    f.box(3.9, 0.6, 0.7, 0xe0508a, 0, 3.05, -0.1); f.sign({ t: 'ガチャガチャ', at: [0, 3.05, 0.26], w: 3.6, h: 0.52, bg: '#ffe14a', fg: '#c02a6a', rim: '#ffffff', dots: 100 }); f.box(0.5, 0.4, 0.4, 0x4aa66a, 1.6, 0.2, 0.75)
  }

  // The bronze Akita who waited at the station: sitting up, one ear tired, the tail curled over his back; someone
  // has tied him a scarf and keeps the flowers fresh. He looks to +z.
  function dog (f) {
    const bronze = [0x8a5a30, 0xd9a45c]; const light = [0xcf9a5a, 0xffe0a8]; const dark = 0x3a2418; const stone = [0x8d929c, 0xd9dbe0]; const both = [-1, 1]; const PI = Math.PI
    f.shade(0.95); f.soft(1.5, 0.16, 1.5, 0.04, stone, 0, 0.08, 0); f.soft(1.12, 0.78, 1.12, 0.06, stone, 0, 0.54, 0); f.soft(1.26, 0.1, 1.26, 0.04, [0xb4b8c0, 0xeceef2], 0, 0.96, 0)
    f.soft(0.78, 0.34, 0.03, 0.012, 0x5a3b22, 0, 0.6, 0.57); f.soft(0.72, 0.28, 0.02, 0.008, 0xd9a45c, 0, 0.6, 0.585); f.sign({ t: '忠犬ハチ公', at: [0, 0.6, 0.597], w: 0.68, h: 0.24, bg: '#d9a45c', fg: '#3a2418', dim: true, dots: 200 })
    for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; const k = 0.68 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))); const x = Math.sin(a) * k; const z = Math.cos(a) * k; f.egg(0.09, 0.06, 0.09, [0x3f8a4a, 0x8fd07a], x, 0.2, z); f.ball(0.05, [0xf6a9bd, 0xffffff, 0xffd35e, 0xe8646f][i % 4], x, 0.27, z) }
    f.at(0, 1.01, -0.04, 0, 1.12, () => {
      // haunches, a chest held high, the ruff
      f.egg(0.27, 0.26, 0.29, bronze, 0, 0.25, -0.14); f.egg(0.235, 0.36, 0.23, bronze, 0, 0.44, 0.0, 0.3); f.egg(0.215, 0.26, 0.19, light, 0, 0.6, 0.12, 0.15); f.egg(0.15, 0.24, 0.1, light, 0, 0.44, 0.19, 0.12)
      for (const k of both) {
        f.egg(0.13, 0.2, 0.23, bronze, k * 0.2, 0.2, -0.08, -0.25); f.egg(0.085, 0.055, 0.16, light, k * 0.235, 0.05, 0.12); for (const t of [-0.03, 0.03]) f.egg(0.03, 0.03, 0.035, light, k * 0.235 + t, 0.045, 0.265)
        f.tube([[k * 0.125, 0.56, 0.13], [k * 0.13, 0.32, 0.2], [k * 0.125, 0.07, 0.21]], 0.082, bronze, 0.06); f.egg(0.075, 0.05, 0.105, light, k * 0.125, 0.045, 0.25); for (const t of [-0.03, 0, 0.03]) f.tube([[k * 0.125 + t, 0.06, 0.345], [k * 0.125 + t, 0.035, 0.355]], 0.006, dark)
      }
      for (let i = 0; i < 9; i++) { const a = -0.4 + i * 0.62; f.egg(0.095 - i * 0.003, 0.09, 0.095, i > 4 ? light : bronze, 0.1 - Math.cos(a) * 0.09, 0.3 + Math.sin(a) * 0.15, -0.4 - Math.cos(a * 0.8) * 0.04 + i * 0.012) } // the curled tail
      // the head, a little lowered: broad cheeks, a short muzzle, small eyes set deep
      f.turn(0, 0.95, 0.14, 0.06, 0, 0, 1, () => {
        f.egg(0.225, 0.2, 0.2, bronze, 0, 0.02, 0); for (const k of both) f.egg(0.12, 0.115, 0.13, light, k * 0.12, -0.045, 0.07); f.egg(0.105, 0.085, 0.15, light, 0, -0.05, 0.19); f.egg(0.075, 0.04, 0.12, bronze, 0, 0.015, 0.18, 0.15); f.egg(0.042, 0.032, 0.03, dark, 0, -0.012, 0.325)
        f.tube([[0, -0.04, 0.335], [0, -0.075, 0.33]], 0.007, dark); f.tube([[-0.085, -0.075, 0.24], [-0.045, -0.1, 0.3], [0, -0.078, 0.33], [0.045, -0.1, 0.3], [0.085, -0.075, 0.24]], 0.009, dark)
        for (const k of both) { f.egg(0.036, 0.034, 0.02, dark, k * 0.095, 0.055, 0.176, 0, k * 0.4, k * -0.25); f.ball(0.01, 0xffffff, k * 0.09 + 0.01, 0.068, 0.196); f.egg(0.045, 0.022, 0.02, light, k * 0.085, 0.115, 0.165, -0.4, 0, k * 0.35) }
        f.turn(0.145, 0.15, -0.02, 0.1, -0.2, -0.28, 1, () => { f.cone(0.085, 0.2, bronze, 0, 0.09, 0); f.cone(0.052, 0.14, dark, 0, 0.075, 0.042) }) // one ear up
        f.turn(-0.15, 0.15, -0.02, 0, 0.3, 0.42, 1, () => { f.lathe([[0.088, -0.02], [0.07, 0.05], [0.05, 0.1], [0, 0.115]], bronze, 0, 0, 0); f.plate([[-0.07, 0.01], [0.07, 0.01], [0.012, -0.13], [-0.012, -0.13]], 0.02, light, 0, 0.095, 0.045, -0.42, 0, 0, 0.012) }) // and one folded over
      })
      // the scarf, with its knot and a bell
      f.ring(0.2, 0.05, [0xc22f35, 0xef5a55], 0, 0.75, 0.08, PI / 2 + 0.28); f.plate([[-0.03, 0], [0.05, 0], [0.09, -0.24], [-0.05, -0.25]], 0.03, [0xc22f35, 0xef5a55], 0.1, 0.72, 0.29, -0.12, 0, 0.12, 0.01); for (let i = 0; i < 4; i++) f.box(0.014, 0.05, 0.02, 0xffe3d0, 0.09 + i * 0.03, 0.445, 0.33); f.ball(0.042, 0xffd35e, -0.02, 0.68, 0.3)
    })
    // a bunch of flowers left at his feet, two small lamps that light him at night
    f.turn(0.42, 1.06, 0.42, 0, 0.6, 1.2, 1, () => { f.cone(0.09, 0.3, 0xfff6e8, 0, -0.05, 0, PI); for (let i = 0; i < 6; i++) f.ball(0.05, [0xf6a9bd, 0xffffff, 0xe8646f][i % 3], Math.sin(i * 1.05) * 0.06, 0.13, Math.cos(i * 1.05) * 0.06) })
    for (const k of both) { f.rod(0.05, 0.065, 0.09, 0x33363f, k * 0.5, 1.05, 0.52); f.as('glow', () => f.egg(0.045, 0.03, 0.045, 0xffe9ae, k * 0.5, 1.1, 0.51)) }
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
    for (const s of pm) f.box(0.09, 2.1, 0.09, beam, s * 0.78, 1, 0); f.box(1.72, 1.1, 0.09, beam, 0, 1.45, 0).box(1.56, 0.94, 0.05, plaster, 0, 1.45, 0.05); f.box(1.9, 0.1, 0.34, tile, 0, 2.12, 0, 0.12); f.sign({ t: '東京案内図', at: [0, 1.81, 0.08], w: 1.4, h: 0.2, bg: '#1f4f86', fg: '#ffffff', dim: true, dots: 140 }); for (const [t, x, y] of [['浅草', -0.42, 1.64], ['渋谷', -0.5, 1.2], ['秋葉原', 0.5, 1.24], ['上野', 0.4, 1.62]]) f.sign({ t, at: [x, y, 0.082], w: 0.3, h: 0.11, bg: '#ffe8bc', fg: '#231c3a', dim: true, dots: 200 }); wire(f, row(9, (j, a) => [a * 0.17, 1.42 + 0.12 * sin(j * 1.1), 0.09]), 0.025, 0x3a8fd0, 14); f.ring(0.24, 0.02, 0x8fc93a, 0, 1.42, 0.09); pot(f, -0.5, 0.2, 0.7, 0xe88aa6); pot(f, 0.5, 0.2, 0.7, sun)
  }
  // a cherry tree in full bloom
  function cherry (f, i) {
    const bloom = Season.leaves('cherry')
    const h = 2.3 + (i % 3) * 0.3; shadow(f, 1.5); f.tube([[0, -0.1, 0], [0.1 * (i % 2 ? 1 : -1), h * 0.5, 0.05], [0, h, 0]], 0.24, [0x4a3234, 0x7a5450], 0.15); row(5, (j, m, a) => f.tube([[0, h * 0.72, 0], [0.6 * sin(a), h + 0.1, 0.6 * cos(a)], [1.3 * sin(a), h + 0.5 + 0.12 * (j % 2), 1.3 * cos(a)]], 0.1, [0x4a3234, 0x7a5450], 0.03))
    if (!bloom) return Shitamachi.bare(f, i, h, 0xffc4dc); const blossom = bloom; row(11, (j, m, a) => { const r = j < 7 ? 1.25 : 0.55; const b = j < 7 ? j * PI * 2 / 7 : j * PI / 2; f.rock(0.72, 0.52, 0.72, blossom, r * sin(b), h + (j < 7 ? 0.5 + 0.2 * (j % 2) : 1.15), r * cos(b), { fine: 2, rough: 0.3, seed: i * 7 + j }) }); f.rock(0.8, 0.5, 0.8, blossom, 0, h + 1.5, 0, { fine: 2, rough: 0.3, seed: i })
    for (let j = 0; j < 22; j++) { const a = j * 2.4; const r = 0.5 + 1.5 * ((j * 7 % 11) / 11); f.box(0.09, 0.015, 0.06, blossom[1], r * sin(a), 0.03, r * cos(a), 0, j) }
  }
  function picnic (f, i) { // a blue sheet under the blossoms (who sits on it: tokyo_people.js)
    f.box(1.9, 0.03, 1.5, [0x3a8fd0, verm][i % 2], 0, 0.03, 0); row(3, (j, a) => { f.box(0.34, 0.12, 0.26, dark, a * 0.55, 0.1, 0.1); row(4, (m, b) => oval(f, [0xffffff, 0xe8503a, 0x9cc76a, sun][m], a * 0.55 + b * 0.075, 0.17, 0.1, 0.04)) }); pin(f, 0.06, 0.26, copper, 0.3, 0.16, -0.35)
  }
  // the red gate of lights over the quarter that never sleeps
  function neon (f) {
    for (const s of pm) { f.box(0.42, 5, 0.42, red, s * 2.05, 2.4, 0); glow(f, () => { for (const q of pm) row(12, (j) => oval(f, j % 2 ? 0xffe14a : 0xffffff, s * 2.05 + q * 0.14, 0.7 + j * 0.34, 0.23, 0.05)) }) } f.box(4.9, 1.05, 0.44, red, 0, 5.05, 0).box(4.5, 0.18, 0.5, red, 0, 4.3, 0)
    glow(f, () => { for (const q of pm) for (const y of [4.62, 5.48]) row(19, (j, a) => oval(f, j % 2 ? 0xffe14a : 0xffffff, a * 0.25, y, q * 0.24, 0.045)) }); for (const q of pm) f.sign({ t: '歌舞伎町一番街', at: [0, 5.05, q * 0.235], w: 4.6, h: 0.74, ry: q > 0 ? 0 : PI, bg: '#ffffff', fg: '#d8231c' })
  }
  return { hip, gate, stall, taiyaki, hall, pagoda, censer, skytree, screen, block, vending, capsules, dog, light, taxi, rickshaw, board, cherry, picnic, neon, NEON }
})()
window.Sights = Sights
