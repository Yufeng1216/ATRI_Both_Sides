// The residents (residents.js) and their homes (homes.js): whose things are whose, who is asleep, who is in one room with whom,
// and the doors that open for them.
const TOKYO = require('./homes')
const KYOTO = require('./kyoto_homes')
const Planet = require('./page/planet')

const CITY = { tokyo: TOKYO, kyoto: KYOTO }
const city = (q) => (q ? Planet.of(q.x) : null)
const inside = (q) => (q && city(q) && CITY[city(q).key] ? CITY[city(q).key].at(q.x, q.z) : null)
module.exports = {
  of: (who) => (CITY[who.home.city] ? CITY[who.home.city].of(who.id) : null),
  asleep: (p) => p.state.kind === 'at' && /sleep/.test(p.state.pose || ''),
  about: (p) => p.state.kind !== 'in' && !module.exports.asleep(p), // out of bed and to be met
  mine: (p, q) => !q.home || q.home === p.id, // a thing to do: in the street and the shops, or at their own place
  bed: (p, list) => list.find((q) => q.bed && q.home === p.id) || null,
  inside,
  together: (a, b) => inside(a) === inside(b), // not through a wall
  doors (all, others, tell) { // called each half second
    for (const key in CITY) {
      const open = CITY[key].pass(all.filter((p) => p.key === key && p.state.kind !== 'in' && p.state.kind !== 'ride').map((p) => ({ id: p.id, x: p.at.x, z: p.at.z })), others.filter((q) => q && city(q) && city(q).key === key))
      if (open) tell('doors', open)
    }
  }
}
