// What stands in the way on each planet: for whoever walks, as unseen barrier blocks (../island.js,
// ../planets.js), and for the camera, which must not look out from inside a wall (home.js).
// The far sides are strewn by far.js; ../far.json, made from the window itself, tells where.
'use strict'
const Solids = (() => {
  // her home, in the world's own numbers: [x, y, z, x2, y2, z2], all included
  const HOUSE = [[4, 64, -9, 12, 67, -9], [4, 64, -3, 7, 67, -3], [9, 64, -3, 12, 67, -3], [8, 66, -3, 8, 67, -3], [4, 64, -8, 4, 67, -4], [12, 64, -8, 12, 67, -4], [3, 71, -6, 13, 71, -6]]
  for (let i = 0; i < 5; i++) { HOUSE.push([3, 67 + i, -10 + i, 13, 67 + i, -10 + i], [3, 67 + i, -2 - i, 13, 67 + i, -2 - i]); if (i && i < 4) for (const x of [4, 12]) HOUSE.push([x, 67 + i, -9 + i, x, 67 + i, -3 - i]) }
  const WALLS = [...HOUSE, [-14, 67, -11, -12, 79, -9], [-2, 64, -8, -2, 68, -8], [17, 64, 4, 17, 66, 4], [-17, 64, -5, -17, 66, -5], [8, 64, -13, 8, 66, -13]]
  // too small for the camera to mind: bed, desk, vanity, piano; letterbox, tea, washing line, cart; easel,
  // windmill, telescope, hutch, lounger; bus stop, whale stop, lamps of the street, posts of bridge and pier
  const THINGS = [[5, 64, -8, 6, 64, -5], [8, 64, -8, 9, 65, -8], [10, 64, -8, 11, 64, -8], [11, 64, -6, 11, 65, -4], [11, 64, 0, 11, 65, 0], [0, 64, -4, 0, 64, -4], [14, 64, -6, 14, 65, -6], [19, 64, -6, 19, 65, -6], [14, 64, -1, 16, 64, -1],
    [-9, 64, 4, -9, 65, 4], [-18, 64, 1, -17, 66, 1], [-11, 67, -7, -11, 68, -7], [-14, 64, -3, -14, 64, -3], [-8, 63, 12, -8, 63, 12], [35, 64, 9, 37, 65, 9], [35, 64, 6, 35, 65, 6], [33, 64, 3, 33, 66, 3], [40, 64, 3, 40, 66, 3]]
  for (let x = 20; x <= 29; x++) for (const z of [3, 6]) THINGS.push([x, 64, z, x, 64, z])
  for (const z of [13, 20]) for (const x of [0, 4]) THINGS.push([x, 64, z, x, 64, z])

  // the others: [dx, dz, height, wide x, wide z] from the planet's middle
  const round = (...all) => all.map(([x, z, r, h]) => { const a = Math.round(x - r); const b = Math.round(z - r); return [a, b, h, Math.max(1, Math.round(x + r) - a), Math.max(1, Math.round(z + r) - b)] }) // from middle and half width
  const STORY = {
    prince: [[-1, -1, 1, 2, 1], [-6, -6, 2, 2, 2], [-9, -7, 2, 2, 2], [-8, -10, 2, 2, 2], [3, 1], [5, 5], [-4, 3, 2], [-6, 5, 3], [-13, 6, 1, 4, 4], [8, 8, 2, 2, 2], [12, 11, 2, 4, 4], [-6, 16, 4, 3, 3], [-2, -2]],
    sponge: [[7, -8, 5, 4, 4], [-2, -9, 5, 4, 4], [-11, -7, 3, 4, 3], [7, 9, 4, 8, 5], [16, 6, 4], [7, 6, 1, 3, 1], [12, 6, 1, 3, 1], [5, 11], [-13, 9, 4, 4, 4], [-23, -11, 5, 6, 6], [-6, 5, 3], [4, -2, 3], [-16, 4, 3], [18, 0, 3], [-5, -3, 3], [-4, -13, 2]],
    wars: [[-8, -8, 3, 5, 5], [-1, -10, 3, 4, 3], [-10, -1, 3, 4, 3], [4, -6, 2, 3, 2], [-2, -3, 3], [0, 0], [7, 3, 2, 4, 4], [19, -4, 5, 4, 4], [-19, -6, 2, 4, 4], [4, 16, 1, 3, 2], [-9, 19, 3, 6, 4]],
    tokyo: [], bamboo: [] // theirs come from their *_far.js
  }
  return { HOUSE, WALLS, THINGS, STORY }
})()
if (typeof module !== 'undefined') module.exports = Solids; else window.Solids = Solids
