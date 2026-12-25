// 東京: the platform of the star line, in Ginza behind the shops, beside the loop. Low and open under a white roof; the way in
// is from the street at its end. In pieces, each lying on the ball (shinkansen.js says where).
/* global Planet, Shinkansen, TokyoMap, Walk */
'use strict'
const BulletStop = (() => {
  const { PI } = Math; const S = Shinkansen; const both = [1, -1]; const N = 8; const LONG = 2.2; const TOP = 0.6; const STEPS = 0.84; const [NEAR, WIDE] = [1.42, 2.7] // from the middle of the track to the edge; how wide it is
  const steel = [0xb9c2cc, 0xf4f8fb]; const stone = [0x9c9a94, 0xd2cec4]; const dark = [0x3a4152, 0x6a7286]
  const T = {}; const L = () => TokyoMap.rail; const at = (d, off) => { const p = L().at(S.TOKYO.s + d, S.TOKYO.off + off); return [p.x, p.z, p.yaw] }
  T.taken = (v) => { const [s, off] = L().near(v); const d = ((s - S.TOKYO.s + 1.5 * L().LONG) % L().LONG) - L().LONG / 2; return d > -12.4 && d < 11 && off > S.TOKYO.off - NEAR - WIDE - STEPS && off < S.TOKYO.off + 1.6 } // nothing else stands there
  // one piece of the platform; +z: to the track
  // the loop bends beside it: a piece is as long as the way to the next one is on the far side, so that no gap is left
  const span = (i) => { const o = Planet.get('tokyo'); const spot = (k) => { const p = at((k - (N - 1) / 2) * LONG, -NEAR - WIDE - STEPS); return { x: o.mid[0] + p[0], z: o.mid[1] + p[1] } }; return Math.max(Walk.apart(o, spot(i), spot(i - 1)), Walk.apart(o, spot(i), spot(i + 1)), LONG) + 0.05 }
  function piece (f, i) {
    const mid = WIDE / 2; const wide = span(i); f.box(wide, TOP, WIDE, stone, 0, TOP / 2, 0); f.box(wide, 0.03, WIDE, [0xb8b2a6, 0xe4ded0], 0, TOP + 0.005, 0); f.box(wide, 0.02, 0.1, 0xffffff, 0, TOP + 0.024, mid - 0.06); for (let k = 0; k < 5; k++) f.box(0.38, 0.02, 0.26, [0xd8a420, 0xffd040], -0.88 + k * 0.44, TOP + 0.026, mid - 0.42)
    const end = i === 0 ? -1 : i === N - 1 ? 1 : 0; for (const k of [0, 1]) { const y = TOP - 0.2 * (k + 1); f.box(wide, y, STEPS / 2, stone, 0, y / 2, -mid - STEPS * (0.25 + k / 2)); f.box(wide, 0.02, 0.05, 0xf0ece2, 0, y + 0.008, -mid - STEPS * (0.5 + k / 2) + 0.05) } f.box(wide, 0.02, 0.05, 0xf0ece2, 0, TOP + 0.024, -mid + 0.05) // two steps all along the back, their edges white; as deep as one walks (walk.js)
    if (i % 2 === 0 || end) { f.rod(0.07, 0.09, 2.9, steel, 0, TOP + 1.45, -0.55); f.tube([[0, TOP + 2.1, -0.55], [0, TOP + 2.75, 0.1], [0, TOP + 2.98, 0.9]], 0.045, steel); f.tube([[0, TOP + 2.2, -0.55], [0, TOP + 2.7, -0.9], [0, TOP + 2.86, -1.25]], 0.045, steel) }
    f.box(wide, 0.09, 1.75, [0xdfe6ee, 0xffffff], 0, TOP + 3.05, 0.34, -0.14); f.box(wide, 0.09, 1.0, [0xdfe6ee, 0xffffff], 0, TOP + 2.95, -0.98, 0.1); f.box(wide, 0.14, 0.05, [0x1c2a58, 0x37509a], 0, TOP + 3.17, 1.22); f.box(wide, 0.03, 0.06, 0xe8b84a, 0, TOP + 3.08, 1.23); f.as('glow', () => f.box(LONG - 0.3, 0.04, 0.1, 0xfff4dc, 0, TOP + 2.88, 0.2))
    if (end) { f.box(0.06, 0.05, 1.7, steel, end * (LONG / 2 - 0.05), TOP + 1, 0.3); for (const z of [-0.5, 0.3, 1.1]) f.rod(0.025, 0.025, 1, steel, end * (LONG / 2 - 0.05), TOP + 0.5, z) }
    if (i === 1 || i === 5) { for (const z of [-0.02, 0.02]) f.sign({ t: 'とうきょう\n東京　TOKYO\n' + (z > 0 ? 'きょうと  ▶' : '◀  きょうと'), at: [0.95, TOP + 1.75, -0.5 + z * 1.6], w: 1.7, h: 0.66, ry: z > 0 ? 0 : PI, bg: '#fbfbf7', fg: '#22304a', rim: '#37509a', dots: 170 }); f.box(1.78, 0.74, 0.05, steel, 0.95, TOP + 1.75, -0.5); for (const x of [0.2, 1.7]) f.rod(0.03, 0.03, 1.4, steel, x, TOP + 0.7, -0.5) }
    if (i === 2 || i === 6) for (const x of [-0.5, 0, 0.5]) { f.soft(0.44, 0.07, 0.42, 0.03, [0x2f4a86, 0x6f8fcc], x, TOP + 0.4, -0.85); f.soft(0.44, 0.4, 0.06, 0.03, [0x2f4a86, 0x6f8fcc], x, TOP + 0.66, -1.07); f.box(0.05, 0.38, 0.3, dark, x, TOP + 0.19, -0.85) }
    if (i === 0) { f.at(0.1, 0, -mid - STEPS - 0.4, () => { for (const k of both) f.rod(0.06, 0.07, 2.5, [0x1c2a58, 0x37509a], k * 0.95, 1.25, 0); f.box(2.2, 0.42, 0.12, [0x1c2a58, 0x37509a], 0, 2.5, 0); for (const k of both) f.sign({ t: '星の新幹線のりば', at: [0, 2.5, k * 0.07], w: 2.0, h: 0.3, ry: k > 0 ? 0 : PI, bg: '#1f2d5c', fg: '#ffe2a0', dots: 190 }) }) }
    if (i === 4) f.sign({ t: '京都ゆき\nほしわたり号', at: [0, TOP + 2.55, 0.62], w: 1.3, h: 0.44, ry: 0, bg: '#141a2c', fg: '#ffd98a', dots: 170 })
  }
  function bed (f, i, d) { // one piece of its track: stones, sleepers, two rails
    f.box(LONG + 0.04, 0.1, 2.3, [0x6a655e, 0x969086], 0, 0.02, 0); for (let k = 0; k < 4; k++) f.box(0.2, 0.08, 1.9, [0x9a978e, 0xc8c4ba], -0.83 + k * 0.55, 0.09, 0); for (const k of both) f.box(LONG + 0.06, 0.1, 0.08, steel, 0, 0.17, k * 0.62); if (d < -9.9) { f.box(0.2, 0.7, 2, [0xb03a30, 0xe8705c], -LONG / 2 + 0.2, 0.42, 0); f.box(0.22, 0.14, 2.02, 0xffffff, -LONG / 2 + 0.2, 0.5, 0) }
  }
  T.add = (put) => { // to the plan of the town (tokyo_plan.js)
    const mids = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * LONG); put(2.4, 0, piece, mids.map((d) => at(d, -NEAR - WIDE / 2))); const track = Array.from({ length: 10 }, (_, i) => -10.9 + i * LONG); put(1.5, 0, (f, i) => bed(f, i, track[i]), track.map((d) => at(d, 0)))
  }
  return T
})()
window.BulletStop = BulletStop
