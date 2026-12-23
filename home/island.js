// Her home, a little sea planet floating in the pink sky (page/planet.js wraps this flat world
// round a ball): an island round a bay, a hill, and across a bridge what is left of an old town
// street (the world whose sea has risen, as in her story). Here is the land itself; the cottage,
// the lighthouse and all her things are drawn by the window (page/home_house.js, garden.js,
// shore.js, meadow.js), and the world knows them only as unseen barrier blocks (page/solids.js).
//
// commands() gives the console commands that build it; PLACES is where things are, for body.js.
const { LIST } = require('./page/planet')
const planets = require('./planets')
const { WALLS, THINGS } = require('./page/solids')

const SEA = 62 // the bay's surface; the beach is level with it
const GROUND = 63 // the grass she walks on is this block; her feet are at 64

const PLACES = {
  pen: [-12, 64, -2],
  pier: [2, 64, 20],
  castle: [-13, 63, 14],
  mailbox: [11, 64, 0],
  garden: { from: [-3, 64, 4], to: [11, 64, 9] }
}

// A repeatable "random" number in 0..1 for a spot, so the island is the same every time.
function rnd (x, z, salt = 0) {
  const n = Math.sin(x * 127.1 + z * 311.7 + salt * 74.7) * 43758.5453
  return n - Math.floor(n)
}

// How far out a spot is: 0 in the middle, 1 at the island's edge.
function out (x, z) {
  const a = Math.atan2(z - 3, x)
  const wobble = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7 + 2)
  return Math.hypot(x / 23, (z - 3) / 24) / wobble
}
const bay = (x, z) => Math.hypot((x - 3) / 13, (z - 18) / 6.5) // under 1: water
const islet = (x, z) => Math.hypot((x - 36) / 8, (z - 5) / 7) * (1 + 0.08 * Math.sin(Math.atan2(z - 5, x - 36) * 5))

function top (x, z) { // y of the top block of land (or of the ground under shallow water), null for deep sea
  const i = islet(x, z); const o = out(x, z)
  if (i < 1.3) return i < 0.92 ? GROUND : i < 1.1 ? SEA : SEA - 1
  if (o >= 1.12) return null
  if (o >= 1) return o < 1.05 ? SEA - 1 : SEA - 2
  const b = bay(x, z)
  if (b < 1) return SEA - 1 - Math.round((1 - b) * 2)
  if (b < 1.5 || o > 0.89) return SEA
  const hill = 1 - Math.hypot(x + 13, z + 8) / 7
  return GROUND + (hill > 0 ? Math.min(3, Math.round(hill * 5)) : 0)
}

function commands () {
  const c = []
  const set = (x, y, z, b, mode = '') => c.push(`setblock ${x} ${y} ${z} ${b} ${mode}`.trim())
  const fill = (a, b, block, mode = '') => c.push(`fill ${a.join(' ')} ${b.join(' ')} ${block} ${mode}`.trim())

  // ----- the sea all round, two deep over an unseen floor and behind an unseen wall, as far as
  // the other side of the ball -----
  const disc = (o, r, y0, y1, b) => { for (let z = -r; z <= r; z++) { const w = Math.floor(Math.sqrt(r * r - z * z)); fill([o.mid[0] - w, y0, o.mid[1] + z], [o.mid[0] + w, y1, o.mid[1] + z], b) } }
  const sea = (o) => { const far = Math.floor(o.r * 2.25); disc(o, far + 2, SEA - 2, SEA + 3, 'barrier'); disc(o, far, SEA + 1, SEA + 30, 'air'); disc(o, far, SEA - 1, SEA, 'water') }
  sea(LIST[0])
  // ----- land: grass or sand on top -----
  for (let x = -30; x <= 48; x++) {
    for (let z = -28; z <= 34; z++) {
      const y = top(x, z)
      if (y === null) continue
      const sandy = y <= SEA
      fill([x, SEA - 5, z], [x, y - 1, z], sandy ? 'sandstone' : 'dirt')
      if (y < SEA) fill([x, y + 1, z], [x, SEA, z], 'water')
      set(x, y, z, sandy ? 'sand' : 'grass_block')
      const r = rnd(x, z, 9)
      if (y < SEA - 1) { if (r < 0.1) set(x, y + 1, z, 'seagrass'); else if (r > 0.95) set(x, y + 1, z, r > 0.975 ? 'tube_coral' : 'fire_coral') }
    }
  }

  // ----- what the window draws (page/): here only unseen barriers, so that nobody walks through it -----
  const solid = ([x, y, z, x2, y2, z2]) => c.push(`fill ${x} ${y} ${z} ${x2} ${y2} ${z2} barrier replace air`)
  WALLS.forEach(solid); THINGS.forEach(solid)
  c.push('fill 20 63 4 29 63 5 barrier replace air', 'fill 20 63 4 29 63 5 barrier replace water') // the bridge
  fill([1, 63, 11], [3, 63, 20], 'barrier') // the pier

  // ----- the rabbits' pen, two high: they jump -----
  for (const [a, b, d, e] of [[-15, -4, -9, -4], [-15, 0, -13, 0], [-11, 0, -9, 0], [-15, -4, -15, 0], [-9, -4, -9, 0]]) solid([a, 64, b, d, 65, e])
  solid([-12, 64, 0, -12, 64, 0])

  for (let i = 1; i < LIST.length; i++) planets.build(i, { set, fill, sea, disc })
  return c.filter(Boolean)
}

// Heights for the window's seas (foam along the shore), for each planet: 129 rows of z, one digit
// per x, the planet's middle in the middle; 0 = deep.
function maps () {
  return LIST.map((o, i) => {
    const rows = []
    for (let z = -64; z <= 64; z++) { let r = ''; for (let x = -64; x <= 64; x++) { const y = i ? planets.top(i, o.mid[0] + x, o.mid[1] + z) : top(o.mid[0] + x, o.mid[1] + z); r += y === null ? 0 : Math.max(1, Math.min(9, y - 58)) } rows.push(r) }
    return rows
  })
}

module.exports = { PLACES, SEA, GROUND, commands, top, maps }
