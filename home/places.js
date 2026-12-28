// What there is to do on a planet for somebody who lives there (residents.js): every seat (seats.js) and every small thing to do
// (uses.js) that is on the ground and not in your own rooms (in a resident's home: `home` says whose, `own`: for nobody else, `who`: for that one of them alone, `bed`), with where one stands for it. The same list goes to the model that decides for them, by number.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const { SEATS } = require('./seats')
const { USES } = require('./uses')
const { UP } = require('./homes')
const Levels = require('./levels')
const Doors = require('./page/doors')

const PRIVATE = /东京公寓|暖桌|向日葵庄|地图|塔楼公寓|酒店/ // your own flat, the maps, bedrooms
const BARRED = /酒吧|居酒屋|威士忌|啤酒|小钢珠|柏青哥/ // not for the young ones among them
const made = {}
function places (key) {
  if (made[key]) return made[key]
  const o = Planet.get(key); const list = []; const by = new Map()
  const ward = (x, z) => { if (key === 'kyoto') return require('./kyoto_words').near(x, z); if (key !== 'tokyo') return ''; const M = require('./page/tokyo_map'); return M.WARDS[M.ward(Walk.way(o, x, z))].name }
  const add = (does, x, z, more, { home, own, who } = {}) => {
    if (PRIVATE.test(does)) return
    const spot = { does, x, z, ...more }; const had = by.get(does); if (had) { had.spots.push(spot); return }
    const one = { id: list.length + 1, city: key, does, ward: ward(x, z), adult: BARRED.test(does), spots: [spot], ...(home ? { home, ...(own ? { own } : {}), ...(who ? { who } : {}), ...(/sleep/.test(more.pose) ? { bed: true } : {}) } : {}) }; by.set(does, one); list.push(one)
  }
  for (const s of SEATS[key] || []) { const [x, y, z] = s.at; if ((!o.hills && ((y > 66 && !s.home) || y < 63.5)) || !s.does || (/sleep/.test(s.pose) && !s.home)) continue; add(s.does, x, z, { y, yaw: s.yaw, pose: s.pose, item: s.item || '', seat: true }, s) }
  for (const u of USES[key] || []) {
    if ((u.y && !u.home) || u.roof || u.map || !u.does) continue
    const goal = { x: o.mid[0] + u.at[0], z: o.mid[1] + u.at[1] }
    const more = { pose: u.pose || '', item: u.item || '', when: u.when, secs: u.secs }
    if (u.y) {
      // The resident's fixed-position branch (seat) preserves height even for standing poses.
      const at = Doors.through(() => Levels.way(UP[u.home][2], UP[u.home][0].door(UP[u.home][1]), goal).at(-1))
      add(u.does, at.x, at.z, { ...more, y: at.y, seat: true, yaw: Walk.toward(o, at, goal) }, u)
    } else if (u.seat) { const s = { x: o.mid[0] + u.seat.x, z: o.mid[1] + u.seat.z }; add(u.does, s.x, s.z, { ...more, y: u.seat.y, seat: true, yaw: Walk.toward(o, s, { x: s.x + u.seat.to[0], z: s.z + u.seat.to[1] }) }, u) }
    else add(u.does, goal.x, goal.z, more, u)
  }
  for (const q of [...require('./residents_rail').places(key), ...require('./residents_whale').places(key)]) list.push({ id: list.length + 1, city: key, ward: '', adult: false, ...q })
  return (made[key] = list)
}
module.exports = { places }
