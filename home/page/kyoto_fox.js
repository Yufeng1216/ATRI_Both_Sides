// The fox of Inari in Kyoto: white, red marks on the face, a bib, a key by its side. Made like the mascots of Tokyo (mascots.js).
/* global Sculpt */
'use strict'
Object.assign(window.Friends, (() => {
  const { actor, group, oval, loft, sweep, dot, line, mirror, eye, grin, paw, foot, ink, gold, sides, pi, ring, stroke, cheeks, ear, muzzle } = Sculpt
  const white = '#fffaf2', red = '#d8432f', cream = '#f3e4cc'
  const inaho = actor(124, 36, (b, joint) => {
    for (const k of sides) { foot(b, white, k * 13, k * 3, 9); sweep(b, white, [[k * 13, 6, k * 3, 7], [k * 13, 16, k * 2, 7.6], [k * 12, 26, 0, 9], [k * 11, 32, 0, 5]], 14) }
    loft(b, white, [[20, 0], [22, 20, 18], [33, 26, 23], [50, 24, 21], [64, 19, 17], [74, 0]], 30, (c) => dot(c, cream, 0, 42, 14, 20))
    const t = joint('tail', 0, 34, 20); sweep(t, [white, white, white, white, cream, cream], [[0, 0, 0, 6], [2, 6, 14, 11], [4, 24, 24, 15], [2, 46, 24, 14], [-3, 64, 15, 8], [-6, 74, 8, 0]], 16)
    loft(b, red, [[56, 26, 24], [58, 27, 25], [66, 21, 19], [72, 17, 15], [73, 15, 13]], 30, (c) => { for (let i = -4; i < 5; i++) dot(c, '#ffd9a0', i * 11, 61, 1.5, 1.5) }); for (const k of sides) oval(b, gold, k * 5, 58, -25, 4, 4, 4)
    const h = joint('head', 0, 75, -2, 0.06)
    loft(h, white, [[-4, 0], [-2, 18, 17], [5, 31, 25], [15, 36, 28], [25, 33, 27], [35, 24, 21], [41, 0]], 36, (c) => {
      mirror(c, () => { eye(c, 14, 19, 7.6, '#c8862a', 0.12, '', 1.04); cheeks(c, 24, 8, 5); line(c, red, 'M8 31 C11 35 17 35 21 32', 2.2); line(c, red, 'M29 12 L21 11', 1.8); line(c, red, 'M30 7 L23 7.5', 1.8) }); dot(c, red, 0, 32, 2.6, 4.2); grin(c, 0, 4, 9)
    })
    muzzle(h, ink, 12, -36, 3.6); for (const k of sides) ear(h, white, red, k * 24, 30, 2, 11, 27, -k * 0.24)
    for (const k of sides) {
      const a = joint('arm' + k, k * 24, 58, 0, k * 0.28); sweep(a, white, [[0, 6, 0, 0], [0, 3, 0, 7], [k * 5, -10, -3, 8], [k * 6, -20, -10, 7.4], [k * 6, -26, -15, 6]], 14); paw(a, white, k * 6, -28, -16, 7.6)
      if (k > 0) { const q = group(a, 7, -30, -22, 0.15); stroke(q, gold, [[0, -12, 0], [0, 26, 0]], 2.2); ring(q, gold, 0, -18, 0, 7, 2.2).rotation.y = pi; for (const y of [18, 24]) stroke(q, gold, [[0, y, 0], [9, y, 0]], 2) } // the key of the storehouse
    }
  })
  return { inaho }
})())
