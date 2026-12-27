// Houses of Tokyo with storeys one lives on far above the ground, the hotel in Shibuya (tokyo_hotel_up.js) and the tower of flats at
// the bay (tokyo_mansion.js): walking about up there (walk.js asks here) and the lift that goes up. It takes whoever steps in, shut,
// and opens at the storey one chose; ../guest.js rides it. Used by the window and by node.
'use strict'
const Storeys = (() => {
  const node = typeof module !== 'undefined'; const Walk = node ? require('./walk') : window.Walk; const Planet = node ? require('./planet') : window.Planet; const Sites = node ? require('./tokyo_sites') : window.Sites
  const Hotel = node ? require('./tokyo_hotel_up') : window.HotelUp; const Mansion = node ? require('./tokyo_mansion') : window.Mansion
  const Family = node ? require('./tokyo_family') : window.Family
  const Doors = node ? require('./doors') : window.Doors
  const ME = 0.21; const o = () => Planet.get('tokyo') // how wide one is
  // name: in tokyo_sites.js; HIGH: the upper face of every floor; IN: the inner walls; SOLID: what stands on each floor above the first; all in the house's own measure
  // doors: { storey: name in doors.js }, in walls that run along x
  function house ({ name, NAMES, HIGH, IN, SOLID, LIFT, does, place = () => Sites.at(name), doors = {} }) {
    const on = (l, yaw) => Walk.on(o(), place(), l, yaw); const last = HIGH.length - 1; let axes = null
    // where on storey n the way v goes through its floor: right, front, and how high that is, as one walks
    const spot = (v, n) => {
      const R = o().r + 1; if (!axes) { const p = place(); const m = o().mid; const up = Walk.way(o(), m[0] + p[0], m[1] + p[1]); const to = (a) => { const q = on(a, 0); const w = Walk.way(o(), q.x, q.z); const d = w[0] * up[0] + w[1] * up[1] + w[2] * up[2]; const g = w.map((c, i) => c / d - up[i]); const l = Math.hypot(...g); return g.map((c) => c / l) }; axes = { up, right: to([1, 0, 0]), front: to([0, 0, 1]), size: p[3] || 1 } }
      const dot = (a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]; const d = dot(axes.up); if (d < 0.9) return [99, 99, 0]; const l = (R + HIGH[n] * axes.size) / d; return [dot(axes.right) * l / axes.size, dot(axes.front) * l / axes.size, l - R + 64]
    }
    const h = { name, NAMES, does, HIGH, doors }
    h.at = (n, l, yaw) => on([l[0], HIGH[n] + (l[2] || 0), l[1]], yaw) // [right, front, above the floor] on storey n
    h.cabin = (n) => h.at(n, [LIFT.x, LIFT.z], -Math.PI / 2)
    h.door = (n) => h.at(n, [LIFT.x + 0.95, LIFT.z], -Math.PI / 2)
    h.of = (p) => { // which storey somebody is on, -1: not in the house
      if (Planet.of(p.x) !== o() || p.y < 63 || p.y > on([0, HIGH[last], 0]).y + 3) return -1; const [x, z] = spot(Walk.way(o(), p.x, p.z), 0); if (x < IN[0] - 0.5 || x > IN[1] + 0.5 || z < IN[2] - 0.45 || z > IN[3] + 1.05) return -1
      for (let n = last; n; n--) if (p.y > on([0, HIGH[n], 0]).y - 1.2) return n; return 0
    }
    h.local = (p, n) => spot(Walk.way(o(), p.x, p.z), n).slice(0, 2); h.exit = [LIFT.x + 0.95, LIFT.z]
    h.LIFT = LIFT; h.place = place; h.free = (n, x, z) => (!doors[n] || !Doors.shut(doors[n]) || Math.abs(z - Doors.ALL[doors[n]].hinge[1]) > ME + 0.05) && x >= IN[0] + ME && x <= IN[1] - ME && z >= IN[2] + ME && z <= IN[3] - ME && SOLID[n - 1].every(([a, b, c, d]) => Math.hypot(Math.max(0, Math.abs(x - a) - c), Math.max(0, Math.abs(z - b) - d)) >= ME)
    for (let n = last; n; n--) {
      const over = (v) => { const [x, z] = spot(v, n); return x > IN[0] - 0.4 && x < IN[1] + 0.4 && z > IN[2] - 0.4 && z < IN[3] + 0.4 }
      const shut = (v) => { const [x, z] = spot(v, n); return h.free(n, x, z) ? 0 : 9 }
      Walk.roofs.push({ key: 'tokyo', get y () { return on([0, HIGH[n], 0]).y }, high: (v) => spot(v, n)[2], over, shut })
    }
    return h
  }
  const S = { SECS: 5 } // doors shut, the ride, doors open (page/lift_ride.js)
  S.hotel = house({ name: 'hotel', NAMES: ['1楼', '2楼', '3楼'], HIGH: [0.1, ...Hotel.FLOORS], IN: [-3, 3, -2.55, 1.95], SOLID: Hotel.SOLID, LIFT: Hotel.LIFT, does: '在涩谷城堡酒店坐电梯' })
  S.mansion = house({ ...Mansion, name: 'mansion', doors: { 2: 'bay', 3: 'chiffon' }, does: '在台场的塔楼公寓坐电梯' })
  S.tower = house({ ...Family.ALL.victoria.tower, name: 'tower', place: () => Family.place('victoria'), doors: { 1: 'victoria' }, does: '在六本木的公寓坐电梯' })
  S.list = [S.hotel, S.mansion, S.tower]
  S.of = (p) => { for (const h of S.list) { const n = h.of(p); if (n >= 0) return [h, n] } return null } // [the house, the storey]
  // what one does and where one sits up there, as ../uses.js and ../seats.js want it: at: [x, z] for uses, [x, height in the house, z] for seats
  S.uses = (h, list) => list.map(({ floor, at, ...u }) => { const p = h.at(floor, at); const m = o().mid; return { ...u, at: [p.x - m[0], p.z - m[1]], y: p.y } })
  return S
})()
if (typeof module !== 'undefined') module.exports = Storeys; else window.Storeys = Storeys
