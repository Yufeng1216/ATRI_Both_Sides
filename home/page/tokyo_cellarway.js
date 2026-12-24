// The way down to what lies under Tokyo's streets (cellars.js): a narrow house that is all stair, with its boards outside, and the
// shell of the room below. CellarWay.house(f, v, style) stands in the row of a street; CellarWay.shell(f, style) lies under the ground.
/* global Ads, Uppers */
'use strict'
const CellarWay = (() => {
  const Q = Math.PI / 2; const pm = [-1, 1]; const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i - (n - 1) / 2, i) }
  const W = 0.95; const TOP = 1.3; const FOOT = -2.6; const DEEP = 3.1; const HOLE = -1.75; const STEPS = 16; const HIGH = 2.75
  const lit = (f, ...b) => f.as('glow', () => f.box(...b))
  // style: { wall, trim, step, nose (the light along the steps), rail, sign(f), side(f, s): what hangs on the walls of the stair, front(f), upper: a kind of tokyo_uppers.js with its colours }
  function house (f, v, style) {
    const { wall, trim, step, nose } = style
    f.as('room', () => {
      // sixteen steps, each with a line of light under its edge
      for (let i = 0; i < STEPS; i++) { const y = 0.05 - (i + 1) * (DEEP + 0.05) / STEPS; const z = TOP - (i + 0.5) * (TOP - FOOT) / STEPS; const d = (TOP - FOOT) / STEPS; f.box(1.92, 0.24, d + 0.02, step, 0, y - 0.12 + 0.1, z); f.as('small', () => f.box(1.9, 0.02, 0.03, trim, 0, y + 0.1, z + d / 2 - 0.01)); lit(f, 1.8, 0.02, 0.012, nose, 0, y + 0.06, z + d / 2 + 0.013) }
      // the shaft: walls from the street down to the foot, a sloping ceiling over its lower end
      for (const s of pm) { f.box(0.14, DEEP + 3.0, 4.1, wall, s * 1.03, (2.7 - DEEP) / 2 - 0.1, -0.62); f.box(0.02, 0.1, 5.1, trim, s * 0.95, -1.38, -0.65, 0.666); f.turn(s * 0.89, -0.62, -0.65, Math.atan2(DEEP, TOP - FOOT), 0, 0, () => { f.rod(0.022, 0.022, 4.8, style.rail, 0, 0, 0, Q); for (const z of [-2, -0.7, 0.7, 2]) f.box(0.05, 0.02, 0.02, style.rail, s * 0.03, -0.01, z) }) }
      f.box(1.94, 0.16, 1.0, wall, 0, -0.42, -2.24).box(1.94, 3.0, 0.14, wall, 0, 1.12, HOLE - 0.06)
      style.side(f, -1); style.side(f, 1); style.lintel(f)
    })
    // the front of the house: an open doorway, a mat, boards on both sides
    f.box(2.5, 0.09, 1.0, step, 0, 0.0, 1.86); for (const s of pm) f.box(0.32, 2.76, 0.24, wall, s * 1.14, 1.38, 2.1).box(0.14, 2.76, 0.9, wall, s * 1.2, 1.38, 1.6)
    f.box(2.6, 0.7, 0.34, wall, 0, 2.42, 2.12).box(2.6, 0.1, 5.0, wall, 0, 2.74, -0.2); for (const s of pm) f.box(0.12, 2.78, 4.8, wall, s * 1.24, 1.39, -0.36); f.box(2.6, 2.78, 0.12, wall, 0, 1.39, -2.72)
    style.front(f, v)
    window.Uppers.on({ kind: style.upper.kind, n: style.upper.n, w: 2.56, z0: -2.74, z1: 2.1, wall: style.upper.wall, trim: style.upper.trim }, 2.8)(f, v, style.boards ? style.boards(v) : [])
  }
  // floor, walls and ceiling of the room, and the doorway where the stair comes in (+z)
  function shell (f, { half, long }, { floor, wall, ceil, trim }) {
    f.as('room', () => {
      f.box(2 * half + 0.2, 0.1, 2 * long + 0.2, floor, 0, -0.05, 0).box(2 * half + 0.2, 0.1, 2 * long + 0.2, ceil, 0, HIGH + 0.05, 0); for (const s of pm) f.box(0.12, HIGH, 2 * long + 0.2, wall, s * (half + 0.06), HIGH / 2, 0)
      f.box(2 * half, HIGH, 0.12, wall, 0, HIGH / 2, -long - 0.06); const w = half - W; for (const s of pm) f.box(w, HIGH, 0.12, wall, s * (W + w / 2), HIGH / 2, long + 0.02).box(0.12, 2.36, 0.5, trim, s * (W + 0.05), 1.16, long + 0.02); f.box(2 * W + 0.1, HIGH - 2.3, 0.4, wall, 0, (HIGH + 2.3) / 2, long + 0.05).box(2 * W + 0.24, 0.08, 0.5, trim, 0, 2.32, long + 0.02)
      f.box(2 * W + 0.1, 0.1, 0.6, floor, 0, -0.06, long + 0.1)
    })
  }
  return { house, shell, HIGH, lit, row, pm, Q }
})()
window.CellarWay = CellarWay
