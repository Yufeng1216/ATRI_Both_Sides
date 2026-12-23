// Where only you go: the theme hotel in Shibuya (page/tokyo_hotel.js). When you are in there she waits before its door.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Sites = require('./page/tokyo_sites')

const HALF = [3.5, 3] // of the house
let own = null
const place = () => { if (!own) { const o = Planet.get('tokyo'); const at = Sites.at('hotel'); own = { o, far: 1.75 * (at[3] || 1), spots: [[0, 0], [-2.2, -1.4], [0, -1.4], [2.2, -1.4], [-2.2, 1.2], [2.2, 1.2]].map(([x, z]) => Walk.on(o, at, [x, 0, z])), door: Walk.on(o, at, [1.9, 0, HALF[1] + 1.3]) } } return own }
const inside = (p) => { const h = place(); return Planet.of(p.x) === h.o && p.y < 78 && h.spots.some((s) => Walk.apart(h.o, p, s) < h.far) }
// the spot she goes to when she wants to be with somebody at p
const beside = (p) => inside(p) ? { x: place().door.x, y: 64, z: place().door.z } : p
module.exports = { inside, beside }
