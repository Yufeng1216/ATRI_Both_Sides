// The plan of Tokyo's near side: streets first, then the places one comes for, then houses wall to wall along every
// street. x, z from the middle, +z south. Far side: tokyo_far.js; drawings: tokyo_sights.js.
//   ring   the avenue of the tabby bus (tabby.js)        gate (0,-2.6), lane of stalls to the temple hall (0,-16.4), pagoda east of it
//   west   the scramble (-11,2)                          tower (-7.7,-8.6)       east: electric town round (8,-4)
//   south  the park with its cherry trees (14.5,12)      outmost: the belt road r 26.7, shared with the far side
/* global Sights, Shitamachi, Tabby, Town, Tokyo */
'use strict'
const TokyoPlan = (() => {
  const { sin, cos, PI, pm, row, tile, sun, shadow, pin, oval, bulb, wire, edge } = Shitamachi
  const ring = Tabby.line.filter((_, i) => i % 4 === 0).map(([x, z]) => [x, z]); ring.push(ring[0])
  const belt = Town.circle(26.7)
  // [points, half its width, how far behind its edge the houses' middles stand]
  const STREETS = [[ring, 1.95, 2.85], [[[-0.6, 3], [-7.4, 2.5]], 1.3, 2.5], [[[1.2, 0.4], [4.6, -1.2], [8, -3.2]], 1.2, 2.5], [[[-4.8, 13.2], [-5.6, 20], [-6, 26.7]], 1.2, 2.5],
    [[[16, -9.3], [23, -13.4]], 1.2, 2.5], [[[-11.6, -13.8], [-18, -20]], 1.2, 2.5], [[[7.2, -19.7], [9.2, -25]], 1.2, 2.5], [belt, 1.3, 2.4]]
  // [x, z, how far no house may come near]: squares, places, and where people arrive and act
  const FREE = [[0, 7, 2], [-4, 10, 1.8], [-1, 11.5, 3.6], [4, 6, 2], [-2, 11, 1.4], [0, -2.6, 3.1], [0, -7, 3.6], [0, -10.6, 3.6], [0, -16.4, 4.7], [5.9, -14.2, 2.4], [-7.7, -8.6, 3.5], [-11, 2, 4.1], [8, -4, 1.9], [8, -6.7, 1.9], [14.5, 11.5, 5.6], [0, 1.4, 2.2], [-4.6, 0.2, 1.9], [-4.4, 5.2, 1.6], [5.2, -1.6, 1.4]]
  // round the scramble first: tall houses with screens, shoulder to shoulder
  const corner = row(7, (j) => 2.15 + j * 0.62).map((a) => [-11 + 6.05 * sin(a), 2 + 6.05 * cos(a), a + PI]).filter(([x, z]) => STREETS.every(([l, w]) => Town.away(x, z, l)[0] > w + 1.7))
  const { houses, rows: fronts, yards, open } = Town.plan({ streets: STREETS, free: FREE, first: corner })
  const two = fronts.map(open)

  const THINGS = []; const put = (r, solid, draw, front) => THINGS.push({ r, solid, draw: (f, random, i) => draw(f, i), front, n: 0 })
  put(3, 9, (f, i) => Sights.block(f, i * 3 + 1), corner) // i * 3 + 1: those with a screen on the roof
  put(2.4, 8, (f, i) => i % 6 === 4 && !two[i] ? Tokyo.shop(f, [2, 4, 5, 0][(i / 6 | 0) % 4]) : Sights.block(f, i, two[i]), fronts)
  put(2.2, 6, (f, i) => Tokyo.shop(f, i * 2 + 5), yards)
  put(3.2, 0, Sights.gate, [[0, -2.6]])
  put(1.2, 4, Sights.stall, row(4, (j) => [-2.75, -5.9 - j * 2.06, PI / 2]).concat([[2.75, -9.0, -PI / 2], [2.75, -11.06, -PI / 2], [2.75, -13.1, -PI / 2]]))
  put(1.2, 3, Sights.taiyaki, [[2.55, -6.6, -PI / 2]])
  put(4.4, 8, Sights.hall, [[0, -16.6]]); put(2.1, 9, Sights.pagoda, [[5.9, -14.2]]); put(1.1, 2, Sights.censer, [[0, -12.1, 0, 0.72]])
  put(3.6, 12, Sights.tower, [[-7.7, -8.6]]); put(1.9, 3, Sights.capsules, [[8, -6.7]])
  put(0.6, 2, Sights.dog, [[-7.9, 4.4, -2.2]]); put(1.6, 5, Sights.light, [[-8.3, -0.6, -2.3], [-13.6, -0.7, 2.4], [-13.8, 4.6, 0.8]])
  put(1, 0, Sights.crowd, [[-7.6, 0.6, -1.4], [-9.6, -1.7, -0.4], [-12.6, -1.6, 0.4], [-14.7, 1.2, 1.5], [-14.4, 3.4, 1.9], [-9.4, 5.6, 3.4]])
  put(0.5, 0, (f, i) => { shadow(f, 0.4); Sights.person(f, i * 5 + 2) }, [[-10.4, 1.2, 0.8], [-11.8, 2.8, -2.2], [-11.4, 0.4, 2.9], [-9.7, 2.9, -1.2], [1.0, -9.6, 0.2], [-1.0, -10.6, 3], [0.9, -4.7, 3.3], [-1.6, -13.2, 2.8], [1.7, -13.3, 3.4], [-4.6, -11.2, 0.8], [6.6, -3.4, 2], [9.7, -4.6, -0.7], [-6.5, 12.4, 1]])
  put(2, 3, Sights.cherry, [[11.3, 8.8], [15.2, 7.7], [18.6, 10.4], [18.4, 14.6], [14.6, 16.2], [10.9, 14.5], [-3.7, -13.9, 0, 0.7], [3.6, -19.2, 0, 0.7]])
  put(1.2, 0, Sights.picnic, [[13.4, 11.2, 0.4], [15.9, 13.7, 2.2], [12.7, 13.4, -0.8]])
  // the lotus pond's swans, to be paddled
  put(1, 1, (f, i) => { f.egg(0.62, 0.34, 0.9, [0xe8edf4, 0xffffff], 0, 0.22, 0); f.tube([[0, 0.3, 0.7], [0, 0.85, 1.02], [0, 1.35, 0.86], [0, 1.5, 1.04]], 0.13, 0xffffff, 0.12); f.egg(0.15, 0.14, 0.19, 0xffffff, 0, 1.52, 1.08); f.cone(0.06, 0.2, 0xff8a3a, 0, 1.49, 1.32, PI / 2); for (const s of pm) { oval(f, 0x2a2a34, s * 0.12, 1.57, 1.16, 0.025); f.egg(0.13, 0.34, 0.56, 0xffffff, s * 0.58, 0.5, -0.1) } f.box(0.7, 0.1, 0.5, [0xe88aa6, 0x7cc4e8, 0xffd45a][i % 3], 0, 0.52, -0.1).box(0.7, 0.4, 0.08, [0xe88aa6, 0x7cc4e8, 0xffd45a][i % 3], 0, 0.72, -0.36) }, [[16.6, 10.5, 0.7], [15.9, 11.7, 2.6]])
  put(0.9, 1, Sights.rickshaw, [[-3.4, 0.5, 0.5], [-4.8, -0.2, 0.7], [3.7, 0.4, -0.5]]); put(1, 2, Sights.board, [[-3.9, 5.1, 1.1]]); put(1, 0, Sights.crowd, [[3.1, -5.0, 0.4], [-2.6, 2.3, 2.4], [5.3, -2.2, -0.9]])
  put(1.5, 1, Sights.taxi, [[-4.4, -8.6, PI / 2], [-4.4, -5.6, PI / 2]])
  // along the kerbs: lamps, bollards with a chain, letterboxes, clipped bushes
  const kerbs = []; for (let i = 0, last = -9; i < Tabby.line.length; i++) { const p = Tabby.line[i]; const q = Tabby.line[(i + 1) % Tabby.line.length]; if (p[2] - last < 2.9) continue; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); const s = kerbs.length % 2 ? 1 : -1; const x = p[0] + (q[1] - p[1]) / l * s * 2.25; const z = p[1] - (q[0] - p[0]) / l * s * 2.25; if (FREE.slice(0, 5).every(([a, b, r]) => Math.hypot(x - a, z - b) > r + 0.3)) kerbs.push([x, z, Math.atan2(p[0] - x, p[1] - z)]); last = p[2] }
  put(0.5, 0, (f, i) => {
    shadow(f, 0.35)
    if (i % 3 === 0) { pin(f, 0.06, 3.9, tile, 0, 1.9, 0); pin(f, 0.12, 0.5, tile, 0, 0.2, 0); wire(f, [[0, 3.8, 0], [0, 4.15, -0.2], [0, 4.1, -0.55]], 0.045, tile, 5); f.as('glow', () => oval(f, bulb, 0, 3.98, -0.55, 0.2, 0.13, 0.26)); f.box(0.04, 0.9, 0.42, i % 2 ? 0xe88aa6 : 0x3fa06a, 0, 2.9, -0.28).rock(0.2, 0.16, 0.2, [0xf49ab2, 0xffe0ea], 0, 2.2, 0, { fine: 1, seed: i }) } else if (i % 3 === 1) { f.box(0.5, 0.3, 1.1, [0x8c8f98, 0xc6c7ca], 0, 0.1, 0); f.at(0, 0, 0, 0, () => row(4, (j, a) => f.rock(0.27, 0.26, 0.22, [0x2f7d4f, 0x9cc76a], 0, 0.42, a * 0.27, { fine: 1, seed: i + j }))); row(5, (j, a) => oval(f, [0xffd34a, 0xf49ab2][i % 2], 0.14, 0.62, a * 0.2, 0.05)) } else { for (const s of pm) { pin(f, 0.055, 0.75, edge, 0, 0.35, s * 0.42); oval(f, sun, 0, 0.74, s * 0.42, 0.07) } wire(f, [[0, 0.62, -0.42], [0, 0.42, 0], [0, 0.62, 0.42]], 0.022, edge, 5) }
  }, kerbs)
  return { THINGS, STREETS, FREE, houses, ring }
})()
window.TokyoPlan = TokyoPlan
