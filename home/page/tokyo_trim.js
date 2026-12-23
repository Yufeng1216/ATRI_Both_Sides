// What makes the ordinary houses of Tokyo fine to look at from near: the joints of the tiles, curtains and handles, the red
// triangle by which firemen find their window, hoods, meters, pipes and wires at the sides, and all that stands on a roof.
// Used by tokyo_uppers.js; a wall is seen from before it (z = 0, outwards is +z), y as in the house.
/* global THREE, Tone, Rooftop */
'use strict'
const Trim = (() => {
  const { max, min, round, floor, abs } = Math; const Q = Math.PI / 2; const pm = [-1, 1]
  const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const INK = 0x232a3a; const STEEL = 0x9aa8b6; const PALE = [0xb8c2cc, 0xeef2f6]; const RED = 0xd8483c
  const c = new THREE.Color(); const dim = (hex, k) => c.set(hex).multiplyScalar(k).getHex()
  const T = {}
  const flat = (f, w, h, col, x, y, z = 0.008) => f.add(new THREE.PlaneGeometry(w, h), col, x, y, z) // a line drawn on a wall: two triangles

  // ----- walls -----
  // joints: rows every `high`, uprights every `wide`, `x0..x1` by `y0..y1`; bond: every second row half a tile on
  T.joints = (f, wall, x0, x1, y0, y1, { high = 0.25, wide = 0.5, z = 0.008, bond = false, k = 0.76 } = {}) => {
    c.set(wall); const col = c.r + c.g + c.b < 0.75 ? c.offsetHSL(0, 0, 0.09).getHex() : dim(wall, k); const rows = max(1, round((y1 - y0) / high)); const cols = max(1, round((x1 - x0) / wide)); const u = (x1 - x0) / cols; const t = (y1 - y0) / rows
    f.as('small', () => {
      for (let r = 1; r < rows; r++) flat(f, x1 - x0, 0.016, col, (x0 + x1) / 2, y0 + r * t, z)
      if (!bond) for (let i = 1; i < cols; i++) flat(f, 0.013, y1 - y0, col, x0 + i * u, (y0 + y1) / 2, z); else for (let r = 0; r < rows; r++) for (let i = r % 2 ? 0 : 1; i < cols; i++) flat(f, 0.013, t, col, x0 + (i + (r % 2 ? 0.5 : 0)) * u, y0 + (r + 0.5) * t, z)
    })
  }
  // a plain block of masonry ({ x, y, z, w, h, d, wall }): joints on its four sides, at the foot a plinth; low: a house at the
  // street, with its pipe, meter and vent in the corner behind
  T.skin = (f, b, low) => {
    for (let j = 0; j < 4; j++) f.at(b.x, 0, b.z, j * Q, () => {
      const long = j % 2 ? b.d : b.w; const y0 = b.y - b.h / 2; f.at(0, 0, (j % 2 ? b.w : b.d) / 2, () => {
        T.joints(f, b.wall, -long / 2, long / 2, y0, y0 + b.h, { high: 0.3, wide: 0.6 }); if (!low || !(j % 2)) return
        const x = (j === 1 ? 1 : -1) * (long / 2 - 0.2); if (y0 < 0.2) f.box(long + 0.02, 0.22, 0.05, dim(b.wall, 0.62), 0, y0 + 0.11, 0.02); f.box(0.06, b.h - 0.1, 0.06, STEEL, x, b.y, 0.05); T.meter(f, x - Math.sign(x) * 0.24, 1.25); T.hood(f, x - Math.sign(x) * 0.24, 2.05)
      })
    })
  }
  T.fire = (f, x, y, z = 0.05) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.075, 0.06, 0, 0, -0.07, 0, 0.075, 0.06, 0], 3)); f.add(g, RED, x, y, z, 0, 0, 0, { edged: true }) }
  T.hood = (f, x, y) => { f.add(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 10), PALE, x, y, 0.045, Q); f.box(0.17, 0.05, 0.13, STEEL, x, y + 0.07, 0.065) }
  T.meter = (f, x, y) => { f.box(0.24, 0.32, 0.1, PALE, x, y, 0.05); f.as('small', () => { f.box(0.15, 0.11, 0.02, 0x4a5a70, x, y + 0.06, 0.105).box(0.025, 0.5, 0.025, STEEL, x + 0.06, y - 0.4, 0.02) }) }
  T.heater = (f, x, y) => { f.box(0.3, 0.44, 0.15, PALE, x, y, 0.085); f.as('small', () => { row(3, (a) => f.box(0.2, 0.02, 0.012, INK, x, y + 0.14 + a * 0.045, 0.163)); for (const s of pm) f.box(0.025, 0.3, 0.025, STEEL, x + s * 0.07, y - 0.36, 0.04) }) }
  T.wires = (f, x, y, h) => f.as('small', () => { for (const a of [0, 0.045, 0.09]) f.box(0.02, h, 0.02, a ? STEEL : INK, x + a, y + h / 2, 0.02); for (let k = 0.3; k < h; k += 0.75) f.box(0.15, 0.03, 0.03, STEEL, x + 0.045, y + k, 0.025) })
  T.louvre = (f, x, y, w, h, col = STEEL, z = 0.02) => { f.box(w, h, 0.03, INK, x, y, z); f.as('small', () => row(max(2, round(h / 0.085)), (a) => f.box(w - 0.04, 0.03, 0.04, col, x, y + a * h / max(2, round(h / 0.085)), z + 0.03))) }
  // what hangs at the side of a house where nobody looks; long: of the wall, n storeys from y up
  T.side = (f, long, o, v, j) => {
    for (let k = 0; k < o.n; k++) { const y = o.y + k * o.F; const s = (k + v + j) % 3; T.hood(f, 0.12, y + 1.2); if (s === 0) T.heater(f, -0.1, y + 0.62); else if (s === 1) T.meter(f, 0.1, y + 0.66); else T.hood(f, -0.14, y + 1.2) }
    T.wires(f, -long / 2 + 0.14, o.y + 0.1, o.n * o.F - 0.2)
  }

  // ----- windows -----
  // before a pane: the bar between two sliding sashes, a handle; now and then a rail against falling, a box of green
  T.sash = (f, x, y, w, h, n, col, z = 0.05) => {
    const e = floor(abs(n * 3.3)) % 5; f.as('small', () => {
      f.box(0.02, 0.12, 0.02, INK, x + 0.045, y - 0.02, z + 0.018)
      if (e === 1 || e === 3) { row(3, (a) => f.box(w, 0.024, 0.024, col, x, y - h / 2 + 0.16 + a * 0.12, z + 0.07)); for (const s of pm) f.box(0.024, 0.36, 0.07, col, x + s * w / 2, y - h / 2 + 0.16, z + 0.045) }
    })
    if (e === 2) { f.box(w * 0.86, 0.11, 0.13, 0x59636f, x, y - h / 2 + 0.03, z + 0.08); row(4, (a, i) => f.rock(0.085, 0.08 + (i % 2) * 0.03, 0.07, [0x3f6f56, 0x8aab7e], x + a * w * 0.2, y - h / 2 + 0.13, z + 0.08, { fine: 0, seed: i + floor(abs(n)) })) }
  }

  // ----- where the houses begin and end -----
  // under the first storey: a shadow gap, a row of small lamps that light the shop below; above the last one a stepped crown
  T.foot = (f, o) => { const m = (o.z0 + o.z1) / 2; f.box(o.w - 0.02, 0.05, o.z1 - o.z0 - 0.02, INK, 0, o.y - 0.085, m); f.as('small', () => row(5, (a) => f.box(0.09, 0.05, 0.13, INK, a * o.w / 5.4, o.y - 0.02, o.z1 + 0.12))); f.as('glow', () => row(5, (a) => f.box(0.07, 0.016, 0.1, [0xffe6b8, 0xfff6e2], a * o.w / 5.4, o.y - 0.05, o.z1 + 0.12))) }
  T.crown = (f, o, top) => {
    const m = (o.z0 + o.z1) / 2; const d = o.z1 - o.z0; const W = Tone.wall(o.wall)
    f.box(o.w + 0.1, 0.035, d + 0.1, INK, 0, top + 0.045, m); f.box(o.w + 0.13, 0.05, d + 0.13, o.trim, 0, top + 0.085, m) // the gap under the parapet, a string course
    for (const [n, at, ry, long] of [[4, o.z1 + 0.022, 0, o.w], [3, 0, 1, d], [3, 0, 3, d], [4, 0, 2, o.w]]) f.at(0, 0, ry % 2 ? m : 0, ry * Q, () => { const z = ry % 2 ? o.w / 2 + 0.024 : ry ? -(o.z0 - 0.024) : at; f.as('small', () => row(n - 1, (a) => flat(f, 0.018, 0.27, dim(o.wall, 0.8), a * long / n, top + 0.26, z + 0.004))); if (!W) return; row(n, (a, i) => { if ((i + n) % 2) f.as('small', () => f.box(0.09, 0.045, 0.03, INK, a * long / n, top + 0.17, z + 0.008)) }) }) // its slabs and the mouths of the gutters
  }

  // ----- roofs -----
  T.cooling = (f, x, y, z, r = 0.3) => { // a round cooling tower with its fan and pipe
    for (const s of pm) f.box(0.07, 0.14, r * 1.5, INK, x + s * r * 0.55, y + 0.07, z); f.rod(r * 0.92, r, 0.5, [0x9fb0c0, 0xdfe7ee], x, y + 0.39, z); f.rod(r * 0.7, r * 0.92, 0.12, PALE, x, y + 0.7, z); f.rod(r * 0.6, r * 0.6, 0.02, INK, x, y + 0.765, z)
    f.as('small', () => { for (let k = 0; k < 3; k++) f.box(r * 1.1, 0.02, 0.06, STEEL, x, y + 0.78, z, 0, k * Math.PI / 3); row(4, (a) => f.rod(r + 0.006, r + 0.006, 0.022, STEEL, x, y + 0.36 + a * 0.1, z)) }); f.box(0.07, 0.07, 0.4, STEEL, x + r * 0.5, y + 0.18, z + r + 0.1)
  }
  T.duct = (f, x0, x1, y, z) => { // a square duct on feet, its flanges, the mouth turned up
    const l = x1 - x0; f.box(l, 0.2, 0.22, [0x9aa8b6, 0xd6dee6], (x0 + x1) / 2, y + 0.26, z); f.box(0.22, 0.38, 0.22, [0x9aa8b6, 0xd6dee6], x1, y + 0.35, z).box(0.28, 0.05, 0.28, INK, x1, y + 0.56, z); row(max(2, round(l / 0.4)), (a) => f.box(0.03, 0.24, 0.26, STEEL, (x0 + x1) / 2 + a * l / max(2, round(l / 0.4)), y + 0.26, z)); for (const s of pm) f.box(0.05, 0.16, 0.2, INK, (x0 + x1) / 2 + s * l * 0.34, y + 0.08, z)
  }
  T.pipes = (f, x, y, z0, z1) => { const l = z1 - z0; f.as('small', () => { for (const a of [-0.09, 0, 0.09]) f.box(0.045, 0.045, l, a ? STEEL : [0x8a97a5, 0xc4ced8], x + a, y + 0.13, (z0 + z1) / 2); row(max(2, round(l / 0.5)), (a) => f.box(0.32, 0.05, 0.06, INK, x, y + 0.08, (z0 + z1) / 2 + a * l / max(2, round(l / 0.5)))) }) }
  T.sun = (f, x, y, z, n = 3) => row(n, (a) => f.turn(x + a * 0.46, y + 0.22, z, 0.42, 0, 0, () => { f.box(0.42, 0.03, 0.66, 0xaebac6).box(0.38, 0.034, 0.62, [0x1b2c4e, 0x2f4a78]); f.as('small', () => { f.box(0.012, 0.038, 0.62, 0x8fa6c4); row(3, (b) => f.box(0.38, 0.038, 0.012, 0x8fa6c4, 0, 0, b * 0.16)) }); f.box(0.04, 0.22, 0.04, INK, 0, -0.1, -0.24) }))
  T.gondola = (f, x, y, z) => { // the crane that lets the window cleaners down
    f.box(0.4, 0.24, 0.5, [0x7f8d9c, 0xb9c5d0], x, y + 0.24, z - 0.35); for (const s of pm) { f.box(0.05, 0.05, 1.0, STEEL, x + s * 0.17, y + 0.62, z); f.box(0.05, 0.42, 0.05, STEEL, x + s * 0.17, y + 0.46, z - 0.42); f.as('small', () => f.box(0.014, 0.5, 0.014, INK, x + s * 0.17, y + 0.36, z + 0.46)) }; f.box(0.56, 0.05, 0.05, STEEL, x, y + 0.62, z + 0.46); f.box(0.62, 0.2, 0.2, [0xd9e0e6, 0xf6f9fb], x, y + 0.1, z + 0.48)
  }
  T.rod = (f, x, y, z, h = 1.3) => { f.rod(0.012, 0.026, h, INK, x, y + h / 2, z); f.rod(0.07, 0.09, 0.06, STEEL, x, y + 0.03, z); f.ball(0.035, 0xe8eef4, x, y + h, z) }
  // o as in Uppers; s: which side the stair house is on; what stands in front of it goes by the kind and the height of the house
  T.roof = (f, o, v, s, tall) => {
    const top = o.y + o.n * o.F; const y = top + 0.04; const d = o.z1 - o.z0; const m = (o.z0 + o.z1) / 2; const deck = o.w - 0.5
    f.as('small', () => { row(4, (a) => f.box(0.02, 0.012, d - 0.4, 0x59646f, a * deck / 4, y + 0.004, m)); row(2, (a) => f.box(deck, 0.012, 0.02, 0x59646f, 0, y + 0.004, m + a * d / 3)) }) // seams of the sheet on the deck
    f.as('small', () => { for (const [x, z, w, ry] of [[0, o.z1 - 0.12, o.w - 0.34, 0], [0, o.z0 + 0.12, o.w - 0.34, 0], [o.w / 2 - 0.12, m, d - 0.34, Q], [-o.w / 2 + 0.12, m, d - 0.34, Q]]) f.at(x, top + 0.45, z, ry, () => { f.box(w, 0.03, 0.03, STEEL, 0, 0.24, 0).box(w, 0.02, 0.02, STEEL, 0, 0.12, 0); row(6, (a) => f.box(0.025, 0.24, 0.025, STEEL, a * w / 5.02, 0.12, 0)) }) })
    if (d < 2.2) return
    T.rod(f, s * (o.w / 2 - 0.3), y + 1.3, o.z0 + 0.4, 0.9); T.pipes(f, s * (o.w / 2 - 0.32), y, o.z0 + 1.35, o.z1 - 0.35); Rooftop.fan(f, s * (o.w / 2 - 1.26), y + 0.8, o.z0 + 0.7)
  }
  return T
})()
window.Trim = Trim
