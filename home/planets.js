// The other little planets, so that she need not stay on one; each with somebody living there
// (npcs.json).
// Each stands on its own piece of the flat world (page/planet.js); island.js builds her home and
// calls these. Everything on them is a shape of the window (page/stories.js): here is only an even
// floor, and what one cannot walk through (page/solids.js, far.json).
const { LIST } = require('./page/planet')
const { STORY } = require('./page/solids')
const FAR = require('./far.json') // what far.js strewed about: [dx, dz, radius, height]
const NPCS = require('./npcs.json')
const SEA = 62
const GROUND = 63

function top (i, x, z) { // as island.js top(): the land of planet i
  const { mid, r } = LIST[i]; return Math.hypot(x - mid[0], z - mid[1]) <= r * 2.25 ? GROUND : null
}

function build (i, { set, fill, disc }) {
  const o = LIST[i]; const [mx, mz] = o.mid; const far = Math.floor(o.r * 2.25); const ground = 'smooth_sandstone' // never seen
  disc(o, far + 2, SEA, SEA + 5, 'barrier'); disc(o, far, GROUND + 1, SEA + 5, 'air'); disc(o, far, SEA, GROUND, ground)
  for (const [dx, dz, h = 1, wx = 1, wz = 1] of STORY[o.key]) fill([mx + dx, 64, mz + dz], [mx + dx + wx - 1, 63 + h, mz + dz + wz - 1], 'barrier')
  for (const [dx, dz, r, h] of FAR[o.key]) if (Math.hypot(dx, dz) < far) {
    const from = [Math.floor(mx + dx - r + 0.4), Math.floor(mz + dz - r + 0.4)]; fill([from[0], 64, from[1]], [Math.max(from[0], Math.ceil(mx + dx + r - 1.4)), 63 + Math.min(h, 5), Math.max(from[1], Math.ceil(mz + dz + r - 1.4))], 'barrier')
  }
  fill([o.stop[0] - 1, 64, o.stop[2] - 1], [o.stop[0] - 1, 65, o.stop[2] - 1], 'barrier')
  for (const n of Object.values(NPCS)) if (n.planet === o.key) set(...n.at, 'barrier')
}

const ANIMALS = ['summon fox 254 64 4 {PersistenceRequired:1b,Type:"red"}']

module.exports = { top, build, ANIMALS }
