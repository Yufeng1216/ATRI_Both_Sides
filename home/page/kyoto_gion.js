// 花見小路 in Gion, closer up: the pavement of slabs between setts, the corner house with its red walls, the way into the alley, and
// what hangs and stands before the tea houses of the rows (kyoto_houses.js asks for bits()).
/* global KyotoKit, KyotoHouses, KyotoLand, KyotoMap */
'use strict'
const KyotoGion = (() => {
  const K = KyotoKit; const { C, H, both, each, bar, post, pole, gable, hip, slats, shoji, noren, chochin, andon, inuyarai, sudare, bush } = K; const { sin, round, PI } = Math
  const RED = [0x7b2c20, 0xb4553d]; const SLAB = [[0x9a978f, 0xcfcbc0], [0x908d86, 0xc4c0b5], [0xa39f96, 0xd8d3c8]]; const WHITE = [0xffe2cc, 0xfffaf2]
  // a lantern with the ring of dumplings of this quarter round it
  const dango = (f, x, y, z, s) => { chochin(f, x, y, z, s, { c: WHITE }); each(8, (i, a) => f.ball(0.026 * s, C.cloth, x + 0.185 * s * sin(a), y - 0.05 * s, z + 0.185 * s * Math.cos(a))); f.rod(0.168 * s, 0.168 * s, 0.045 * s, C.cloth, x, y + 0.2 * s, z) }

  function paving (S, run) { // slabs in the middle, rows of small setts, a gutter on either side
    const lane = KyotoLand.lane('花見小路'); run(S, lane, 0, 0.92, (f, i, l) => {
      const cut = i % 2 ? 0.34 : -0.34; for (const [x0, x1] of [[-1.12, -0.36 + cut * 0.4], [-0.36 + cut * 0.4, 0.42 + cut * 0.4], [0.42 + cut * 0.4, 1.12]]) f.box(x1 - x0 - 0.02, 0.05, l - 0.02, SLAB[(i * 5 + round(x0 * 3) + 9) % 3], (x0 + x1) / 2, -0.004, 0)
      for (const k of both) { each(4, (j) => each(2, (m) => f.box(0.24, 0.05, l / 4 - 0.018, SLAB[(i + j * 2 + m) % 3], k * (1.26 + m * 0.258), -0.009, -l / 2 + l * (j + 0.5) / 4))); f.box(0.2, 0.05, l, [0x4b4a48, 0x6f6d69], k * 1.76, -0.018, 0); f.box(0.09, 0.07, l, SLAB[2], k * 1.92, -0.002, 0); if (i % 5 === 2) each(5, (j) => f.box(0.16, 0.012, 0.03, C.ink, k * 1.76, 0.01, -0.12 + j * 0.06)) }
    }, { h: (v) => KyotoLand.high(v) })
  }

  // before the houses of a row: name plates, a low trestle fence, lanterns in a line, a sprig over the door. b: where the front is
  function bits (f, n, { w, b, dx, lx, lw, door }) {
    each(3, (i) => { f.box(0.09, 0.3, 0.025, i % 2 ? C.pale : C.white, dx - door * 0.62, 1.92 - i * 0.34, b + 0.125); f.box(0.02, 0.2, 0.004, C.ink, dx - door * 0.62, 1.92 - i * 0.34, b + 0.14) }) // who lives and works there
    each(4, (i) => dango(f, lx + (i - 1.5) * lw * 0.27, 2.02, b + 0.62, 0.44)); f.box(lw, 0.02, 0.02, C.ink, lx, 2.22, b + 0.62)
    if (n % 3 === 1) { const z = b + 0.62; for (const q of both) { post(f, lx + q * lw * 0.44, 0, z, 0.72, 0.075, C.red); f.box(0.075, 0.05, 0.34, C.red, lx + q * lw * 0.44, 0.03, z) } for (const y of [0.2, 0.42, 0.66]) f.box(lw * 0.94, 0.045, 0.045, C.red, lx, y, z); each(round(lw / 0.17), (i) => f.box(0.03, 0.5, 0.03, C.red, lx - lw * 0.43 + i * 0.165, 0.42, z)) }
    if (n % 3 === 2) { f.lathe([[0.1, 0], [0.16, 0.12], [0.13, 0.3], [0.15, 0.34]], [0x33424c, 0x6a828c], lx - lw * 0.3, 0.02, b + 0.66); each(5, (i) => f.tube([[lx - lw * 0.3, 0.32, b + 0.66], [lx - lw * 0.3 + 0.1 * (i - 2), 0.75, b + 0.66 + 0.03 * i], [lx - lw * 0.3 + 0.2 * (i - 2), 1.02 + 0.06 * (i % 2), b + 0.7]], 0.012, C.bamboo, 0.005)) }
    f.rod(0.02, 0.02, 0.4, C.straw, dx, 2.16, b + 0.2, 0, 0, H); each(5, (i) => f.box(0.05, 0.12, 0.008, 0xfffdf4, dx - 0.16 + i * 0.08, 2.08, b + 0.2)); f.box(1.2, 0.03, 0.5, C.stone, dx, 0.02, b + 0.42); for (const k of both) { f.cone(0.055, 0.09, 0xffffff, dx + k * 0.55, 0.06, b + 0.5) } // a rope of straw, a doorstep sprinkled with water, two heaps of salt
  }

  // the great tea house on the corner: red walls to two streets; +z the lane, +x the avenue
  function corner (f, s) {
    const w = s.w - 0.06; const a = -s.back + 0.2; const b = s.front - 0.5; const d = b - a; const m = (a + b) / 2; const low = 2.75; const c = C.red
    f.shade(s.w + 0.5, 0, 0, s.back + 0.4); f.box(2 * w + 0.1, 1.7, d + 0.1, C.stone, 0, -0.7, m); f.box(2 * w, low, d, RED, 0, low / 2 + 0.1, m); f.box(2 * w + 0.05, 0.5, d + 0.05, C.stone, 0, 0.3, m)
    const side = (long, entry) => { // one front, from its middle, looking along +z
      for (let i = 0; i <= 4; i++) post(f, -long + i * long / 2, 0.1, 0.02, low, 0.13, c); for (const y of [0.62, 2.3, low]) f.box(2 * long, 0.12, 0.13, c, 0, y, 0.03)
      each(4, (i) => { const x = -long + (i + 0.5) * long / 2; const l = long / 2 - 0.16; if (entry && i === 1) { f.box(l + 0.1, 2.05, 0.05, C.ink, x, 1.15, 0.03); f.as('room', () => f.box(l - 0.1, 1.5, 0.02, [0xd99a48, 0xffe2a8], x, 1.2, 0.06)); noren(f, x, 2.14, 0.2, l, 0.95, 0x4a231c, ['花', '灯', '楼'], { fg: '#f3e3c0' }); return } if (i % 2 === (entry ? 0 : 1)) { f.as('room', () => f.box(l, 1.2, 0.02, [0xf0c885, C.paper], x, 1.5, 0.05)); slats(f, x, 1.5, 0.12, l, 1.36, round(l / 0.085), c, 0.05) } else { f.box(l * 0.62, 0.58, 0.04, C.ink, x, 1.68, 0.05); f.as('room', () => f.box(l * 0.58, 0.54, 0.02, [0xf0c885, C.paper], x, 1.68, 0.065)); slats(f, x, 1.68, 0.1, l * 0.62, 0.58, 7, c, 0.04) } })
      each(entry ? 3 : 4, (i) => { const x = entry ? [-long * 0.75, long * 0.25, long * 0.75][i] : -long * 0.75 + i * long / 2; inuyarai(f, x, 0.06, long / 2 - 0.12, { h: 0.7, out: 0.42 }) }); each(4, (i) => dango(f, -long * 0.75 + i * long / 2, 2.12, 0.62, 0.62))
    }
    f.at(0, 0, b, 0, 1, () => side(w, true)); f.at(w, 0, m, H, 1, () => side(d / 2, false)); KyotoHouses.pent(f, w + 0.45, low - 0.05, b, 0.95); f.at(w, 0, m, H, 1, () => KyotoHouses.pent(f, d / 2 + 0.4, low - 0.05, 0, 0.95))
    // upstairs: screens all round behind a gallery, blinds let down at different heights
    const y = low + 0.36; const up = 2; f.box(2 * w - 0.3, up, d - 0.3, C.ochre, -0.1, y + up / 2, m - 0.1); const gallery = (long, n) => { f.box(2 * long + 0.1, 0.09, 0.6, c, 0, 0.06, 0.25); for (const q of [0.34, 0.66]) f.box(2 * long + 0.1, 0.05, 0.05, c, 0, q, 0.52); each(round(long / 0.13), (i) => f.box(0.03, 0.62, 0.03, c, -long + 0.05 + i * 0.262, 0.36, 0.52)); each(n, (i) => { const x = -long + (i + 0.5) * 2 * long / n; shoji(f, x, 1, 0.03, 2 * long / n - 0.12, 1.45, 3, 5, { c, foot: 0.25 }); sudare(f, x, up - 0.08, 0.5, 2 * long / n - 0.16, [0.62, 0.95, 0.5, 0.8][i % 4]) }); for (let i = 0; i <= n; i++) post(f, -long + i * 2 * long / n, 0, 0.02, up, 0.11, c); f.box(2 * long, 0.13, 0.13, c, 0, up - 0.04, 0.04) }
    f.at(-0.1, y, b - 0.25, 0, 1, () => gallery(w - 0.15, 4)); f.at(w - 0.25, y, m - 0.1, H, 1, () => gallery(d / 2 - 0.15, 5)); hip(f, -0.05, y + up + 0.02, m - 0.05, w + 0.75, d / 2 + 0.8, 1.55, { gabled: true, ridge: 0.42, lift: 0.14, trim: C.red })
    f.box(0.5, 1.5, 0.07, C.dark, w + 0.1, y + 0.3, b + 0.35, 0, PI / 4, 0); f.sign({ t: '花灯楼', at: [w + 0.13, y + 0.3, b + 0.38], w: 0.36, h: 1.3, ry: PI / 4, down: true, bg: null, fg: '#f3dfae', dim: true, dots: 150 }); chochin(f, w + 0.32, 1.75, b + 0.5, 1.25, { c: [0xff5a34, 0xffb890], text: '花灯', fg: '#fff4e0' }); andon(f, -w * 0.02, 0, b + 0.62, 0.9, { text: '花' }); K.stones(f, w + 0.35, 0, b + 0.12, 0.4, 0.42, { ry: PI / 4, seed: 5 }); KyotoHouses.shoki(f, 0, low + 0.3, b + 0.4)
  }

  function alley (f) { // under a small roof into the narrow way to the river
    for (const k of both) { post(f, k * 0.82, -0.05, 0, 2.3, 0.14, C.red); K.fence(f, k * 1.02, -0.05, 0.3, 'bamboo', { h: 1.7 }) } f.box(1.95, 0.16, 0.18, C.red, 0, 2.2, 0); slats(f, 0, 1.98, 0, 1.5, 0.26, 15, C.red, 0.03); gable(f, 0, 2.36, 0, 1.25, 0.62, 0.4, {}); f.box(0.62, 0.26, 0.05, C.pale, 0, 2.2, 0.12); f.sign({ t: '路地', at: [0, 2.2, 0.15], w: 0.52, h: 0.2, bg: null, fg: '#3a1a14', dim: true, dots: 150 }); chochin(f, 0.56, 1.66, 0.14, 0.72, { c: [0xff5a34, 0xffb890], text: '祇園', fg: '#fff4e0' })
  }

  function build (S, { site, spot, run }) {
    paving(S, run); spot(S, 'gion', 2.75, -5.15, -90, alley); each(5, (i) => spot(S, 'gion', 4 + i * 1.05, -5.15 + (i % 2 ? 0.78 : -0.78), 0, (f) => { andon(f, 0, 0, 0, 0.6, { h: 0.4 }); if (i % 2) bush(f, 0.3, 0, 0.2, { seed: i }) }))
    void site
  }
  return { build, bits, corner, dango, RED }
})()
window.KyotoGion = KyotoGion
