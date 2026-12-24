// What stands on the ground floors of Tokyo's ordinary streets: square, regular houses with flat roofs, after the kinds one meets
// in the real wards (tokyo_facades.js says which stands where, and after which house). Uppers[kind](f, v, { y, n, F, w, z0, z1, wall,
// trim, glass, boards }) builds n storeys, F high, from y up, and finishes the roof. boards: the adverts of the old house, to be hung again.
/* global THREE, Tone, Rooftop, Trim */
'use strict'
const Uppers = (() => {
  const { max, min, round, floor, abs } = Math; const Q = Math.PI / 2; const pm = [-1, 1]
  const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const INK = 0x232a3a; const STEEL = 0x9aa8b6; const DARK = [0x262e3e, 0x3d4759]; const PALE = [0xb8c2cc, 0xeef2f6]; const LAMP = [0xdcecff, 0xffffff]; const RED = 0xff4a3c
  const U = {}

  // ----- pieces -----
  // one room: glass by day, at night a light or none, and before the light a blind, desks, a shelf, somebody
  function pane (f, x, y, w, h, z, n) {
    const c = Tone.room(n); const dim = (k) => c.map((q) => { const e = new THREE.Color(q).multiplyScalar(k); return e.setRGB(min(1, e.r), min(1, e.g), min(1, e.b)).getHex() })
    f.as('pane', () => {
      f.box(w, h, 0.03, c, x, y, z); if (f.deep || w < 0.28 || h < 0.5) return; if (c[1] < 0xa00000) { if (floor(abs(n * 5.3)) % 3) for (const s of pm) for (const [a, k] of [[0.44, 1.4], [0.33, 1.2], [0.23, 1.32]]) f.box(w * 0.1, h * 0.96, 0.006, dim(k), x + s * a * w, y, z + 0.017); return } const e = floor(abs(n * 7.7 + x * 3.1)) % 6; const lie = (a, b, wide, high, k) => f.box(wide, high, 0.006, dim(k), x + a, y - h / 2 + b + high / 2, z + 0.017)
      if (e === 0) lie(0, h * 0.6, w, h * 0.4, 0.72); else if (e === 1) { lie(0, 0, w, h * 0.24, 0.4); lie(w * 0.2, h * 0.24, w * 0.22, h * 0.16, 0.5) } else if (e === 2) { lie(-w * 0.3, 0, w * 0.26, h * 0.66, 0.5); lie(w * 0.16, 0, w * 0.4, h * 0.2, 0.42) } else if (e === 3) { lie(w * 0.12, 0, 0.13, h * 0.36, 0.3); lie(w * 0.12, h * 0.37, 0.09, h * 0.11, 0.3) } else if (e === 4) lie(0, 0, w, h * 0.15, 0.45)
      if (e && c[1] > 0xe00000) f.box(w * 0.7, 0.03, 0.006, 0xffffff, x, y + h * 0.4, z + 0.018)
    })
  }
  // the walls one after the other, each seen from before it: 0 the front, 1 and 3 the sides, 2 the back; fn(j, how long)
  function walls (f, o, fn, which = [0, 1, 2, 3]) { const { w, z0, z1 } = o; for (const j of which) f.at(0, 0, (z0 + z1) / 2, j * Q, () => f.at(0, 0, (j % 2 ? w : z1 - z0) / 2, () => fn(j, j % 2 ? z1 - z0 : w))) }
  const core = (f, o, c = Tone.wall(o.wall), t = 0) => f.box(o.w - 2 * t, o.n * o.F, o.z1 - o.z0 - 2 * t, c, 0, o.y + o.n * o.F / 2, (o.z0 + o.z1) / 2)
  const band = (f, o, y, h, c, out = 0.04) => f.box(o.w + 2 * out, h, o.z1 - o.z0 + 2 * out, c, 0, y, (o.z0 + o.z1) / 2) // round the whole house
  function frame (f, x, y, w, h, c, deep = 0.09, t = 0.05) { for (const s of pm) f.box(t, h + 2 * t, deep, c, x + s * (w + t) / 2, y, deep / 2).box(w, t, deep, c, x, y + s * (h + t) / 2, deep / 2) }
  function win (f, x, y, w, h, n, c, { up = 1, sill = true } = {}) { pane(f, x, y, w, h, 0.014, n); frame(f, x, y, w, h, c); if (up) row(up, (a) => f.box(0.03, h, 0.04, c, x + a * w / (up + 1), y, 0.045)); if (up) Trim.sash(f, x, y, w, h, n, c); f.box(w + 0.14, 0.04, 0.13, c, x, y + h / 2 + 0.085, 0.065); if (sill) f.box(w + 0.2, 0.05, 0.16, c, x, y - h / 2 - 0.08, 0.08) }
  function cooler (f, x, y, z = 0) { f.box(0.5, 0.38, 0.2, PALE, x, y, z + 0.12); Rooftop.fan(f, x - 0.07, y, z + 0.226); f.box(0.54, 0.035, 0.26, INK, x, y - 0.21, z + 0.13) }
  const pipe = (f, x, y, h, z = 0) => { f.box(0.07, h, 0.07, STEEL, x, y + h / 2, z + 0.06); for (let k = y + 0.4; k < y + h; k += 1.5) f.box(0.14, 0.04, 0.09, INK, x, k, z + 0.05) }
  const seed = (o, v, j, k, i) => v * 17.3 + o.y + j * 5.1 + k * 3.7 + i * 1.9 + o.n
  // the plain sides and the back of a house: small windows one above the other, coolers, a pipe
  function plain (f, o, v, which = [1, 2, 3]) {
    walls(f, o, (j, long) => {
      for (let k = 0; k < o.n; k++) { const y = o.y + (k + 0.52) * o.F; const many = j === 2 ? 3 : 2; row(many, (a, i) => win(f, a * long / many, y, j === 2 ? 0.62 : 0.5, 0.8, seed(o, v, j, k, i), o.trim)); if (j === 2 && (k + v) % 2) cooler(f, long / 6, y - 0.32) }
      pipe(f, long / 2 - 0.16, o.y, o.n * o.F); Trim.joints(f, o.wall, -long / 2, long / 2, o.y, o.y + o.n * o.F, { high: o.F / 3, wide: long / 2 / 2 }); for (let k = 1; k < o.n; k++) f.box(long, 0.03, 0.02, Tone.wall(o.wall)[0], 0, o.y + k * o.F + 0.02, 0.01); Trim.side(f, long, o, v, j); if (j === 2) for (let k = 0; k < o.n; k += 2) Trim.louvre(f, -long / 3 - 0.02, o.y + k * o.F + 0.24, 0.5, 0.26)
    }, which)
  }

  // ----- the roof: a parapet with its coping, the deck, a stair house, a tank, coolers, an aerial or a mast; on high houses the red lamps for aircraft -----
  function roof (f, o, v, { green = false, sign = false } = {}) {
    const { w, z0, z1 } = o; const top = o.y + o.n * o.F; const s = v % 2 ? 1 : -1; const R = Rooftop; const y = top + 0.04; const m = (z0 + z1) / 2
    f.box(w - 0.06, 0.08, z1 - z0 - 0.06, [0x66717e, 0x8b97a4], 0, top, m); R.rim(f, w + 0.04, z0 - 0.02, z1 + 0.02, top - 0.02, 0.42, Tone.wall(o.wall)); R.rim(f, w + 0.12, z0 - 0.06, z1 + 0.06, top + 0.4, 0.06, o.trim, 0.2)
    R.shed(f, s * (w / 2 - 0.72), y, z0 + 0.72, Tone.wall(o.wall)); const x = -s * (w / 2 - 0.62)
    if (v % 3 === 1) { f.box(0.9, 0.09, 0.84, INK, x, y + 0.2, z0 + 0.66); f.box(0.8, 0.8, 0.74, PALE, x, y + 0.66, z0 + 0.66).box(0.84, 0.05, 0.78, STEEL, x, y + 1.06, z0 + 0.66); f.as('small', () => { row(2, (a) => f.box(0.02, 0.8, 0.01, STEEL, x + a * 0.27, y + 0.66, z0 + 1.036)); f.box(0.8, 0.02, 0.01, STEEL, x, y + 0.66, z0 + 1.036); for (const q of pm) f.box(0.03, 1.2, 0.03, INK, x + q * 0.1, y + 0.6, z0 + 1.1); row(5, (a) => f.box(0.2, 0.025, 0.025, INK, x, y + 0.6 + a * 0.22, z0 + 1.1)) }) } else if (v % 3 === 2) R.tank(f, x, y, z0 + 0.6); else { R.aircon(f, x, y, z0 + 0.5, 0.8); R.aerial(f, x + s * 0.55, y, z0 + 0.3) }
    if (z1 - z0 > 2.4) { if (green) { f.box(w - 0.6, 0.16, 0.42, 0x59636f, 0, y + 0.08, z1 - 0.5); row(7, (a, i) => f.rock(0.23, 0.2 + (i % 3) * 0.05, 0.2, [0x3a6a52, 0x7fa07a], a * (w - 0.9) / 7, y + 0.3, z1 - 0.5, { fine: 0, seed: i + v })) } else { R.aircon(f, x + s * 0.15, y, z1 - 0.75, 0.86); f.box(0.16, 0.14, 0.9, STEEL, x + s * 0.8, y + 0.12, z1 - 1.0) } }
    if (sign && o.boards.length) { const b = o.boards.shift(); const h = 0.86; f.as('small', () => row(3, (a) => f.box(0.05, h + 0.5, 0.05, INK, a * 1.1, top + 0.4 + (h + 0.4) / 2, z1 - 0.2))); f.box(w * 0.82, h + 0.08, 0.12, INK, 0, top + 0.86 + h / 2, z1 - 0.1); f.sign({ ...b, at: [0, top + 0.86 + h / 2, z1 - 0.03], w: w * 0.8, h }) }
    Trim.crown(f, o, top); Trim.roof(f, o, v, s)
    if (z1 - z0 > 2.4) { const e = (v + o.n + o.wall % 7) % 4; if (o.n > 5) Trim.gondola(f, s * 0.3, y, z1 - 0.62); else if (e === 1 && !green) Trim.sun(f, -s * 0.5, y, m - 0.05); else if (e !== 3) Trim.cooling(f, -s * 0.12, y, z0 + 0.5, 0.26); if (o.n > 3) Trim.duct(f, -0.75, 0.55, y, m + 0.12) }
    if (top > 11) for (const [a, b] of [[-1, 1], [1, 1], [s, -1]]) { f.box(0.06, 0.26, 0.06, INK, a * (w / 2 - 0.08), top + 0.58, b > 0 ? z1 - 0.08 : z0 + 0.08); f.as('glow', () => f.box(0.12, 0.12, 0.12, RED, a * (w / 2 - 0.08), top + 0.76, b > 0 ? z1 - 0.08 : z0 + 0.08)) }
  }
  // the ledge between the old ground floor and what stands on it; a blade of adverts at the corner of the house
  const ledge = (f, o) => { band(f, o, o.y + 0.02, 0.16, o.trim, 0.07); band(f, o, o.y + 0.12, 0.06, Tone.wall(o.wall), 0.1); Trim.foot(f, o) }
  function blade (f, o, v) { if (!o.boards.length) return; const s = v % 2 ? 1 : -1; const h = 0.72; const many = min(o.boards.length, o.n - 1, 3); const x = s * (o.w / 2 - 0.02); const y0 = o.y + 0.7; f.box(0.16, many * h + 0.12, 0.72, INK, x, y0 + many * h / 2, o.z1 + 0.42); for (let k = 0; k < many; k++) { const b = o.boards.shift(); for (const q of pm) f.sign({ ...b, sub: '', at: [x + q * 0.09, y0 + (k + 0.5) * h, o.z1 + 0.42], w: 0.66, h: h - 0.06, ry: q * Q }) } }
  function fascia (f, o) { if (!o.boards.length) return; const b = o.boards.shift(); f.box(o.w * 0.62, 0.5, 0.08, INK, 0, o.y + o.F * 0.02 + 0.34, o.z1 + 0.09); f.sign({ ...b, at: [0, o.y + o.F * 0.02 + 0.34, o.z1 + 0.14], w: o.w * 0.6, h: 0.44 }) }

  // ----- the kinds -----
  // bands of tile and bands of windows, turn about: the office of the eighties
  U.ribbon = (f, v, o) => {
    core(f, o, DARK, 0.05)
    for (let k = 0; k <= o.n; k++) { const last = k === o.n; band(f, o, o.y + k * o.F + (last ? -0.1 : 0.27), last ? 0.24 : 0.56, Tone.wall(o.wall), 0.03); if (!last) { band(f, o, o.y + k * o.F + 0.57, 0.04, o.trim, 0.06); band(f, o, o.y + k * o.F + 0.27, 0.022, Tone.wall(o.wall)[0], 0.036); band(f, o, o.y + (k + 1) * o.F - 0.035, 0.05, o.trim, 0.13) } }
    walls(f, o, (j, long) => { const many = max(2, round(long / 0.6)); for (let k = 0; k < o.n; k++) { const y = o.y + k * o.F + (o.F + 0.56) / 2; row(many, (a, i) => { pane(f, a * (long - 0.2) / many, y, (long - 0.2) / many - 0.03, o.F - 0.62, -0.02, seed(o, v, j, k, i >> 1)); if (i) f.box(0.04, o.F - 0.6, 0.07, o.trim, (a - 0.5) * (long - 0.2) / many, y, 0); const x = a * (long - 0.2) / many; const u = (long - 0.2) / many; if ((i + k) % 3 === 1) { frame(f, x, y, u - 0.12, o.F - 0.74, o.trim, 0.05, 0.03); f.as('small', () => f.box(0.02, 0.1, 0.03, INK, x + u * 0.34, y - 0.08, 0.05)) }; if (!j && k > 1 && i === 1) Trim.fire(f, x, y + 0.16, 0.012) }); Trim.joints(f, o.wall, -long / 2, long / 2, o.y + k * o.F, o.y + k * o.F + 0.54, { high: 0.135, wide: 0.27, z: 0.036, bond: true }) } for (const s of pm) f.box(0.14, o.n * o.F, 0.1, Tone.wall(o.wall), s * (long / 2 - 0.05), o.y + o.n * o.F / 2, 0) })
    walls(f, o, (j, long) => Trim.side(f, long, o, v, j), [2]); blade(f, o, v)
  }
  // a wall of tiles with single windows, all in line
  U.punched = (f, v, o) => {
    core(f, o); const many = 3 + v % 2
    for (let k = 0; k < o.n; k++) band(f, o, o.y + k * o.F + 0.08, 0.035, o.trim, 0.02)
    walls(f, o, (j, long) => { for (let k = 0; k < o.n; k++) row(many, (a, i) => { const y = o.y + (k + 0.54) * o.F; win(f, a * (long - 0.1) / many, y, long / many * 0.62, o.F * 0.6, seed(o, v, j, k, i), o.trim, { up: many === 3 ? 1 : 0 }); if (k > 1 && i === 1) Trim.fire(f, a * (long - 0.1) / many + long / many * 0.16, y + 0.2) }); Trim.joints(f, o.wall, -long / 2, long / 2, o.y + 0.1, o.y + o.n * o.F - 0.05, { high: 0.125, wide: 0.25, bond: true }) }, [0])
    walls(f, o, (j) => row(many - 1, (a) => f.box(0.05, o.n * o.F - 0.1, 0.06, Tone.wall(o.wall), a * (o.w - 0.1) / many, o.y + o.n * o.F / 2, 0.03)), [0]); plain(f, o, v); fascia(f, o)
  }
  // flats: a balcony on every storey, screens between the neighbours, glass doors, washing
  U.balcony = (f, v, o) => {
    core(f, { ...o, z1: o.z1 - 0.5 }); const z = o.z1 - 0.5; const flats = 2; const CLOTH = [0xf4f7fa, 0x9fb6cc, 0xd8c8b4, 0x7f95ac]
    for (const s of pm) f.box(0.12, o.n * o.F, 0.62, Tone.wall(o.wall), s * (o.w / 2 - 0.06), o.y + o.n * o.F / 2, z + 0.3)
    for (let k = 0; k < o.n; k++) {
      const y = o.y + k * o.F; f.box(o.w, 0.13, 0.64, Tone.wall(o.wall), 0, y + 0.07, z + 0.31)
      row(flats, (a, i) => {
        const x = a * o.w / flats; const n = seed(o, v, 0, k, i); for (const s of pm) { pane(f, x + s * 0.34, y + 0.72, 0.64, 1.08, z + 0.02 + (s > 0 ? 0.02 : 0), n); f.box(0.04, 1.1, 0.04, o.trim, x + s * 0.68, y + 0.72, z + 0.05) } f.box(0.045, 1.08, 0.05, o.trim, x, y + 0.72, z + 0.06).box(1.42, 0.06, 0.06, o.trim, x, y + 1.29, z + 0.04)
        const e = floor(n) % 4; if (e === 1) row(4, (b, q) => f.box(0.24, 0.42 + (q % 2) * 0.1, 0.02, CLOTH[(q + k + v) % 4], x + b * 0.29, y + 1.0 - (q % 2) * 0.05, z + 0.4)); if (e === 1) f.box(1.24, 0.025, 0.025, STEEL, x, y + 1.25, z + 0.4); if (e === 2) cooler(f, x + 0.4, y + 0.36, z + 0.08); if (e === 3) for (const q of pm) f.rock(0.12, 0.18, 0.12, [0x3f6f56, 0x8aab7e], x + q * 0.4, y + 0.36, z + 0.36, { fine: 0, seed: n })
      ; f.as('glow', () => f.box(0.2, 0.03, 0.12, [0xffe6b8, 0xfff6e2], x, y + o.F - 0.015, z + 0.26)); f.as('small', () => { for (const s of pm) f.box(0.03, 0.22, 0.05, STEEL, x + s * 0.62, y + o.F - 0.1, z + 0.4).box(0.03, 0.03, 0.26, STEEL, x + s * 0.62, y + o.F - 0.2, z + 0.44); f.box(0.02, 0.12, 0.02, INK, x + 0.05, y + 0.7, z + 0.06) }); if (e !== 2) { f.box(0.44, 0.3, 0.2, PALE, x - 0.42, y + 0.3, z + 0.18); Rooftop.fan(f, x - 0.47, y + 0.3, z + 0.286) } })
      f.box(0.05, o.F - 0.34, 0.52, PALE, 0, y + 0.18 + (o.F - 0.34) / 2, z + 0.27); f.box(0.055, 0.02, 0.54, STEEL, 0, y + 0.5, z + 0.27); f.box(o.w + 0.03, 0.05, 0.1, o.trim, 0, y + 0.03, o.z1 + 0.02).box(o.w + 0.01, 0.02, 0.05, INK, 0, y + 0.145, o.z1 + 0.012)
      if ((v + o.n) % 2) { f.box(o.w - 0.24, 0.62, 0.05, Tone.wall(o.wall), 0, y + 0.42, z + 0.59).box(o.w - 0.2, 0.05, 0.1, o.trim, 0, y + 0.76, z + 0.59); f.at(0, 0, z + 0.615, () => { Trim.joints(f, o.wall, -o.w / 2 + 0.12, o.w / 2 - 0.12, y + 0.14, y + 0.72, { high: 0.145, wide: 0.29, bond: true }); f.as('small', () => row(3, (a) => f.box(0.36, 0.05, 0.02, INK, a * 1.02, y + 0.21, 0.004))) }); f.box(o.w - 0.3, 0.03, 0.03, STEEL, 0, y + 0.86, z + 0.59); f.as('small', () => row(5, (a) => f.box(0.025, 0.1, 0.025, STEEL, a * (o.w - 0.34) / 4, y + 0.81, z + 0.59))) } else { f.as('glass', () => f.box(o.w - 0.24, 0.56, 0.02, 0xbfdcec, 0, y + 0.44, z + 0.59)); f.box(o.w - 0.2, 0.05, 0.06, o.trim, 0, y + 0.76, z + 0.59); row(5, (a) => f.box(0.035, 0.6, 0.035, o.trim, a * (o.w - 0.3) / 4, y + 0.44, z + 0.61)) }
    }
    plain(f, o, v, [1, 3]); walls(f, o, (j, long) => { for (let k = 0; k < o.n; k++) { const y = o.y + k * o.F; f.box(long, 0.1, 0.4, PALE, 0, y + 0.06, 0.2).box(long, 0.5, 0.04, Tone.wall(o.wall), 0, y + 0.36, 0.38).box(long, 0.04, 0.07, o.trim, 0, y + 0.63, 0.38); row(2, (a, i) => { f.box(0.6, 1.14, 0.04, [0x4f5f72, 0x7f91a6], a * 1.4, y + 0.68, 0.02); pane(f, a * 1.4 + 0.52, y + 0.8, 0.34, 0.5, 0.02, seed(o, v, 2, k, i)) }) } }, [2])
  }
  // nothing but glass from floor to floor; at night one looks into every storey
  U.glass = (f, v, o) => {
    core(f, o, DARK, 0.05); const h = o.n * o.F
    walls(f, o, (j, long) => {
      const many = max(3, round(long / 0.72)); const u = long / many
      for (let k = 0; k < o.n; k++) { const y = o.y + k * o.F; const room = seed(o, v, j, k, 0); row(many, (a, i) => { const n = (floor(room * 7) + i) % 3 ? room : seed(o, v, j, k, i); pane(f, a * u, y + o.F / 2 + 0.03, u - 0.02, o.F - 0.14, -0.02, n); if (!f.deep && Tone.room(n)[1] > 0x808080 && (i + k) % 2) f.as('pane', () => f.box(u * 0.6, 0.035, 0.02, 0xffffff, a * u, y + o.F - 0.2, 0.002)) }); f.box(long, 0.24, 0.05, [0x46586d, 0x6f8398], 0, y + 0.1, 0.0).box(long, 0.035, 0.1, o.trim, 0, y + 0.23, 0.03).box(long, 0.05, 0.08, o.trim, 0, y - 0.02, 0.02)
        row(many, (a, i) => { if ((i * 2 + k * 3 + j + v) % 7 !== 2) return; f.turn(a * u, y + 0.47, 0.05, -0.2, 0, 0, () => { f.as('pane', () => f.box(u - 0.16, 0.3, 0.02, Tone.room(seed(o, v, j, k, i)), 0, 0, 0)); frame(f, 0, 0, u - 0.16, 0.3, o.trim, 0.05, 0.03) }) }); if (!j && k > 1) Trim.fire(f, (0.5 - many % 2 / 2 + 1) * u, y + 1.0, 0.012) }
      for (let i = 0; i <= many; i++) { f.box(0.045, h, 0.12, o.trim, (i - many / 2) * u, o.y + h / 2, 0.04); if (i && i < many) f.box(0.018, h, 0.05, INK, (i - many / 2) * u, o.y + h / 2, 0.1) }
      for (const s of pm) f.box(0.1, h, 0.1, Tone.wall(o.wall), s * (long / 2 - 0.02), o.y + h / 2, 0.03); for (let i = 0; i < 2; i++) f.box(long, 0.05, 0.14, o.trim, 0, o.y + h - 0.16 - i * 0.14, 0.04)
    }); band(f, o, o.y + h - 0.03, 0.12, o.trim, 0.05)
    if (v % 2) walls(f, o, (j, long) => f.box(0.42, h, 0.1, Tone.wall(o.wall), long / 2 - 0.2, o.y + h / 2, 0.02), [0, 2])
  }
  // blades of metal before the glass: the light comes out between them
  U.fins = (f, v, o) => {
    core(f, o, DARK, 0.08); const h = o.n * o.F
    walls(f, o, (j, long) => {
      const wide = long / 3; for (let k = 0; k < o.n; k++) row(3, (a, i) => pane(f, a * wide, o.y + (k + 0.5) * o.F, wide - 0.02, o.F - 0.12, -0.05, seed(o, v, j, k, j ? 0 : i >> 1))); for (let k = 1; k < o.n; k++) f.box(long, 0.08, 0.08, o.trim, 0, o.y + k * o.F, -0.02).box(long, 0.22, 0.03, [0x35475c, 0x55697f], 0, o.y + k * o.F + 0.12, -0.03).box(long, 0.03, 0.05, STEEL, 0, o.y + (k + 0.5) * o.F, 0.0); for (const s of pm) f.box(0.12, h, 0.23, Tone.wall(o.wall), s * (long / 2 - 0.03), o.y + h / 2, 0.05)
      const many = round(long / 0.2); row(many, (a, i) => { const s = (i * 7 + v * 3) % 5; const from = s === 2 ? o.F : 0; f.box(0.045, h - from, 0.17, Tone.wall(o.wall), a * (long - 0.06) / (many - 1), o.y + (h + from) / 2, 0.03); f.as('small', () => { f.box(0.075, 0.09, 0.2, STEEL, a * (long - 0.06) / (many - 1), o.y + from + 0.34, 0.03); for (let k = 1; k < o.n; k++) if (k * o.F > from + 0.2) f.box(0.05, 0.02, 0.175, INK, a * (long - 0.06) / (many - 1), o.y + k * o.F + 0.02, 0.031) }) })
    }); band(f, o, o.y + h - 0.06, 0.16, Tone.wall(o.wall), 0.1); band(f, o, o.y + 0.24, 0.07, o.trim, 0.12)
  }
  // a skin of metal with a thousand holes, larger where the light is wanted
  U.lattice = (f, v, o) => {
    core(f, o); const h = o.n * o.F; const e = 0.36
    walls(f, o, (j, long) => {
      const a0 = round((long - 0.2) / e); const b0 = round((h - 0.2) / e); const u = (long - 0.2) / a0; const t = (h - 0.2) / b0
      for (let b = 0; b < b0; b++) row(a0, (a, i) => { const s = 0.075 + 0.1 * (0.5 + 0.5 * Math.sin(i * 0.62 + b * 0.31 + v * 2 + j * 1.4)); if (s < 0.09) return; f.as('pane', () => f.box(s * 1.3, s * 1.3, 0.02, Tone.room(seed(o, v, j, b >> 2, i >> 2)), a * u, o.y + 0.1 + (b + 0.5) * t, 0.006, 0, 0, Q / 2)) })
      for (let i = 1; i < 4; i++) f.box(0.02, h, 0.02, o.trim, (i / 4 - 0.5) * long, o.y + h / 2, 0.01); for (let k = 1; k < o.n; k++) f.box(long, 0.02, 0.02, o.trim, 0, o.y + k * o.F, 0.012)
      const c = round(long / 1.1); for (let i = 0; i <= c; i++) f.box(0.045, h, 0.07, o.trim, (i / c - 0.5) * (long - 0.04), o.y + h / 2, 0.03); for (let k = 1; k < o.n; k++) { f.box(long, 0.045, 0.06, o.trim, 0, o.y + k * o.F, 0.025).box(long, 0.02, 0.03, INK, 0, o.y + k * o.F - 0.035, 0.012); f.as('small', () => { for (let i = 0; i <= c; i++) for (const s of pm) f.box(0.09, 0.05, 0.05, STEEL, (i / c - 0.5) * (long - 0.1), o.y + k * o.F + s * 0.07, 0.05) }) }
    }); band(f, o, o.y + h - 0.04, 0.1, o.trim, 0.04)
  }
  // glass blocks in a net of steel: a lantern
  U.block = (f, v, o) => {
    core(f, o); const h = o.n * o.F; const warm = v % 2 ? [0xe6cfa6, 0xfff4de] : [0xa8c8e4, 0xf4faff]
    walls(f, o, (j, long) => {
      const a0 = round(long / 0.42); const b0 = round(h / 0.42); const u = long / a0; const t = h / b0
      for (let b = 0; b < b0; b++) row(a0, (a, i) => { const s = abs(Math.sin(i * 3.1 + b * 1.7 + v + j)); f.as('pane', () => f.box(u - 0.07, t - 0.07, 0.03, s > 0.82 ? 0xffffff : warm.map((q) => new THREE.Color(q).multiplyScalar(0.72 + 0.28 * s).getHex()), a * u, o.y + (b + 0.5) * t, 0.012)) })
      for (const s of pm) f.box(0.07, h, 0.08, o.trim, s * (long / 2 - 0.02), o.y + h / 2, 0.01)
    }); for (let k = 0; k <= o.n; k++) { band(f, o, o.y + k * o.F, 0.09, o.trim, 0.045); if (k) band(f, o, o.y + k * o.F - 0.06, 0.03, INK, 0.034) }
    walls(f, o, (j, long) => { // the steel that carries the blocks, its joints; a few blocks that stand out, a few that can be opened
      const a0 = round(long / 0.42); const u = long / a0; const b0 = round(h / 0.42); const t = h / b0; for (let i = 2; i < a0; i += 2) f.box(0.045, h, 0.07, o.trim, (i - a0 / 2) * u, o.y + h / 2, 0.02)
      for (let b = 1; b < b0 - 1; b++) for (let i = 0; i < a0; i++) { const e = (i * 7 + b * 11 + v * 3 + j) % 13; const x = (i - (a0 - 1) / 2) * u; const y = o.y + (b + 0.5) * t; if (e === 4) f.as('pane', () => f.box(u - 0.1, t - 0.1, 0.09, warm, x, y, 0.045)); else if (e === 9) frame(f, x, y, u - 0.12, t - 0.12, o.trim, 0.05, 0.022) }
      f.as('small', () => { for (let k = 1; k < o.n; k++) for (let i = 2; i < a0; i += 2) f.box(0.1, 0.13, 0.03, STEEL, (i - a0 / 2) * u, o.y + k * o.F, 0.055) })
    }); band(f, o, o.y + h, 0.12, o.trim, 0.06)
  }
  // bare concrete, the marks of its boards, and square openings of every size
  U.cubes = (f, v, o) => {
    core(f, o); const h = o.n * o.F
    walls(f, o, (j, long) => {
      for (let k = 0; k < o.n; k++) { let x = -long / 2 + 0.2; let i = 0; const y = o.y + k * o.F; while (x < long / 2 - 0.45) { const s = [0.46, 0.92, 0.62, 1.1, 0.38][(i * 2 + k * 3 + v + j * 2) % 5]; const w = min(s, long / 2 - 0.2 - x); const t = min(1.02, max(0.42, s)); const up = (i + k + v) % 2 ? 0.2 : o.F - t - 0.24; const n = seed(o, v, j, k, i); pane(f, x + w / 2, y + up + t / 2, w, t, 0.012, n); frame(f, x + w / 2, y + up + t / 2, w, t, o.trim, 0.15, 0.035); f.box(w + 0.16, 0.055, 0.2, PALE, x + w / 2, y + up - 0.05, 0.1); if (w > 0.8) f.box(0.03, t, 0.05, o.trim, x + w * 0.62, y + up + t / 2, 0.04); f.as('small', () => f.box(0.02, 0.1, 0.03, INK, x + w * 0.62 + (w > 0.8 ? 0.05 : -w * 0.2), y + up + t / 2, 0.05)); x += w + 0.36; i++ } }
      Trim.joints(f, o.wall, -long / 2, long / 2, o.y + 0.08, o.y + h - 0.05, { high: o.F / 2, wide: long / 4, k: 0.74 }); f.as('small', () => { for (let k = 0; k < o.n * 2; k++) row(8, (a, i) => f.add(new THREE.CircleGeometry(0.026, 6), 0x5d646e, ((i >> 1) - 1.5) * long / 4 + (i % 2 ? 0.13 : -0.13) * long / 3, o.y + (k + 0.5) * o.F / 2 + (k % 2 ? 0.2 : -0.12), 0.01)) }); if (j) { f.box(0.18, h - 0.3, 0.05, INK, long / 2 - 0.3, o.y + h / 2, 0.0); pipe(f, long / 2 - 0.3, o.y + 0.1, h - 0.3) }
    }); band(f, o, o.y + h - 0.02, 0.06, o.trim, 0.03)
  }
  // the narrow house of many tenants: one floor each, their boards one above the other, the fire stairs beside them
  U.stairs = (f, v, o) => {
    const s = v % 2 ? 1 : -1; const part = o.w * 0.66; const x = -s * (o.w - part) / 2; const q = { ...o, w: part }; const h = o.n * o.F; const sx = s * (o.w - 0.98) / 2; const wide = o.w - part - 0.06
    f.at(x, 0, 0, () => {
      core(f, q); walls(f, q, (j, long) => { for (let k = 0; k < o.n; k++) { const y = o.y + k * o.F; row(3, (a, i) => pane(f, a * (long - 0.2) / 3, y + 0.9, (long - 0.2) / 3 - 0.04, 0.86, 0.014, seed(o, v, j, k, i >> 1))); frame(f, 0, y + 0.9, long - 0.2, 0.86, o.trim, 0.09); for (const a of [-0.5, 0.5]) f.box(0.04, 0.86, 0.06, o.trim, a * (long - 0.2) / 3, y + 0.9, 0.04) } }, [0])
      walls(f, q, (j, long) => { for (let k = 0; k < o.n; k++) row(2, (a, i) => win(f, a * long / 2, o.y + (k + 0.55) * o.F, 0.6, 0.8, seed(o, v, j, k, i), o.trim)) }, [2, s > 0 ? 3 : 1]); walls(f, q, (j, long) => { Trim.joints(f, o.wall, -long / 2, long / 2, o.y + 0.1, o.y + h - 0.05, { high: 0.15, wide: 0.3, bond: true }); if (j) { Trim.side(f, long, o, v, j); for (let k = 0; k < o.n; k++) cooler(f, 0, o.y + k * o.F + 0.36) } else for (let k = 2; k < o.n; k++) Trim.fire(f, 0, o.y + k * o.F + 1.05, 0.04) }, [0, 2, s > 0 ? 3 : 1])
      for (let k = 0; k < o.n && o.boards.length; k++) { const y = o.y + k * o.F + 0.22; f.box(part - 0.1, 0.4, 0.07, INK, 0, y, o.z1 + 0.06); f.sign({ ...o.boards.shift(), at: [0, y, o.z1 + 0.1], w: part - 0.16, h: 0.35 }) }
    })
    f.box(wide, h, 1.5, Tone.wall(o.wall), sx, o.y + h / 2, o.z0 + 0.75); const z = o.z1 - 0.62
    for (let k = 0; k < o.n; k++) { const y = o.y + k * o.F; f.box(wide, 0.07, 1.14, STEEL, sx, y + 0.06, z); const d = k % 2 ? 1 : -1; row(6, (a, i) => f.box(wide * 0.44, 0.04, 0.17, 0x7d8a99, sx + d * wide * 0.24, y + 0.16 + i * o.F / 6, z + a * 0.17 * d)); f.box(0.52, 1.0, 0.03, [0x59687a, 0x8a9bae], sx, y + 0.6, o.z0 + 1.52); f.as('small', () => { f.box(wide, 0.045, 0.045, o.trim, sx, y + 0.74, o.z1 - 0.07); row(6, (a) => f.box(0.022, 0.64, 0.022, o.trim, sx + a * wide / 5.2, y + 0.42, o.z1 - 0.07)); f.box(0.045, 0.045, 1.1, o.trim, sx + s * (wide / 2 - 0.03), y + 0.74, z) }); f.as('glow', () => f.box(0.3, 0.05, 0.05, LAMP, sx, y + 1.34, o.z0 + 1.54)) }
    for (let k = 0; k < o.n; k++) { const y = o.y + k * o.F; const d = k % 2 ? 1 : -1; const l = Math.hypot(1.0, o.F * 0.84); for (const q of pm) f.box(0.035, 0.11, l, INK, sx + d * wide * 0.24 + q * wide * 0.21, y + 0.62, z, -d * Math.atan2(o.F * 0.84, 1.0)); f.as('small', () => f.box(0.03, 0.03, l, o.trim, sx + d * wide * 0.24 - d * wide * 0.21, y + 1.12, z, -d * Math.atan2(o.F * 0.84, 1.0))); f.box(wide + 0.02, 0.12, 0.05, INK, sx, y + 0.06, o.z1 - 0.04); f.as('glow', () => f.box(0.22, 0.06, 0.07, LAMP, sx, y + 1.24, o.z0 + 1.54)); f.as('pane', () => f.box(0.1, 0.5, 0.02, Tone.room(k * 3 + v), sx + 0.12, y + 0.72, o.z0 + 1.545)); f.sign({ t: `${k + 2}F`, at: [sx - 0.1, y + 0.86, o.z0 + 1.55], w: 0.2, h: 0.2, bg: null, fg: '#f4f7fa', dim: true, dots: 200 }) }
    for (const a of pm) f.box(0.07, h + 0.5, 0.07, STEEL, sx + a * (wide / 2 - 0.04), o.y + h / 2 + 0.2, o.z1 - 0.07)
  }
  // a dark house with one great screen in its front
  U.screen = (f, v, o) => {
    U.glass(f, v * 2, { ...o, trim: 0x39465a }); const h = min(o.n * o.F - 1.2, 4.4); const y = o.y + o.n * o.F - 0.35 - h / 2; const w = o.w - 0.5; const z = o.z1 + 0.1
    f.box(w + 0.16, h + 0.16, 0.14, INK, 0, y, z); const COLD = [0x0d2350, 0x1f55a8, 0x35a4e0, 0x9fe4ff, 0x5a4fc0, 0xe6f7ff]
    f.as('glow', () => { const a0 = 13; const b0 = round(h / (w / a0)); const u = w / a0; const t = h / b0; for (let b = 0; b < b0; b++) row(a0, (a, i) => { const e = floor(abs(Math.sin(o.wall % 97 + v * 2.3)) * 30) % 3; const up = b / b0; const s = e === 0 ? Math.sin(i * 0.5 + b * 0.42 + v * 1.3) + Math.sin(i * 0.21 - b * 0.55 + v) : e === 1 ? (up * 1.5 < 0.35 + abs(Math.sin(i * 2.7 + v)) * 0.9 ? 1.4 - up * 1.6 : -1.5) : 1.5 - abs(i - b * 0.6 - (v % 4) * 2 + 3) * 0.5; f.box(u, t, 0.02, COLD[max(0, min(4, floor(s * 1.5 + 1.9)))], a * u, y + (b - (b0 - 1) / 2) * t, z + 0.08) }) })
    if (o.boards.length) f.sign({ ...o.boards.shift(), at: [0, y - h * 0.2, z + 0.115], w: w * 0.86, h: w * 0.34 })
  }
  // a town house of dark timber: lattices before the paper windows, a pent roof over every storey, grey tiles
  U.wood = (f, v, o) => {
    core(f, o); const tile = [0x4b5666, 0x7b8898]
    const slope = (y, d, rise, z, wide) => { const l = Math.hypot(d, rise); f.box(wide, 0.07, l, tile, 0, y + rise / 2, z + d / 2, Math.atan2(rise, d)); f.as('small', () => row(round(wide / 0.26), (a) => f.box(0.09, 0.06, l, tile, a * 0.26, y + rise / 2 + 0.06, z + d / 2, Math.atan2(rise, d)))) }
    for (let k = 0; k < o.n; k++) {
      const y = o.y + k * o.F; walls(f, o, (j, long) => { row(j ? 2 : 3, (a, i) => { const wide = j ? 0.6 : (long - 0.5) / 3; const x = a * (j ? long / 2 : (long - 0.3) / 3); pane(f, x, y + 0.74, wide, 0.9, 0.014, 2 + 3 * (floor(seed(o, v, j, k, i)) % 2)); frame(f, x, y + 0.74, wide, 0.9, o.trim, 0.1, 0.06); f.as('small', () => row(j ? 5 : 9, (b) => f.box(0.026, 0.9, 0.05, o.trim, x + b * wide / (j ? 5 : 9), y + 0.74, 0.06))) }); f.box(long, 0.1, 0.09, o.trim, 0, y + 0.16, 0.03) })
      for (const s of pm) f.box(0.13, o.F, 0.13, o.trim, s * (o.w / 2 - 0.03), y + o.F / 2, o.z1 - 0.02); if (k + 1 < o.n) slope(y + o.F - 0.12, 0.5, 0.2, o.z1 - 0.02, o.w + 0.3)
    }
    const top = o.y + o.n * o.F; const m = (o.z0 + o.z1) / 2; const d = (o.z1 - o.z0) / 2 + 0.36; const rise = 1.0; slope(top - 0.08, d, rise, m, o.w + 0.4); f.at(0, 0, 2 * m, Math.PI, () => slope(top - 0.08, d, rise, m, o.w + 0.4))
    f.box(o.w + 0.46, 0.2, 0.24, tile, 0, top + rise - 0.02, m); for (const s of pm) { f.box(0.14, 0.36, 0.34, tile, s * (o.w / 2 + 0.2), top + rise + 0.02, m); const g = new THREE.BufferGeometry(); const x = s * (o.w / 2 - 0.01); const p = [[x, top - 0.02, m - d + 0.38], [x, top - 0.02, m + d - 0.38], [x, top + rise - 0.1, m]]; g.setAttribute('position', new THREE.Float32BufferAttribute((s > 0 ? [p[1], p[0], p[2]] : p).flat(), 3)); f.add(g, Tone.wall(o.wall), 0, 0, 0, 0, 0, 0, { edged: true }) }
    fascia(f, o)
  }

  U.cap = (top, o) => (f, v, boards) => roof(f, { y: top(v), n: 0, F: 0, w: 3.3, z0: -1.6, z1: 1.1, trim: 0xdfe6ec, wall: 0xc8d0d8, ...o, boards }, v, o) // only a new roof, on an old house that is kept
  // spec: { kind, n: storeys, wall, trim, F, w, z0, z1, green, sign }: what tokyo_facades.js writes down for a house
  U.on = (spec, cut) => (f, v, boards) => {
    const o = { y: cut, F: 1.5, w: 3.3, z0: -1.6, z1: 1.2, trim: 0xe4eaf0, wall: 0xc8d0d8, ...spec, boards }; o.n = max(1, spec.n + [0, 1, -1, 0, 2][v % 5] * (spec.n > 3 ? 1 : 0))
    U[spec.kind](f, v, o); ledge(f, o); if (spec.kind !== 'wood') roof(f, o, v, spec)
  }
  return U
})()
window.Uppers = Uppers
