// The homes of the people who live in Tokyo, for whoever moves them (residents.js): where the bed is, what there is to do, who is
// in, and the doors that open for them. The rooms themselves: page/tokyo_family.js (plain data), page/tokyo_family_homes.js (looks).
'use strict'
const Family = require('./page/tokyo_family')
const Doors = require('./page/doors')
const Planet = require('./page/planet')
const Walk = require('./page/walk')

const Storeys = require('./page/storeys')
const Levels = require('./levels')
// who lives up in a tower: which (storeys.js), on which of its storeys, and what levels.js calls that
const UP = { victoria: [Storeys.tower, 1, 'tower1'], chiffon: [Storeys.mansion, 3, 'mansion3'] }
const NEAR = 1.5 // blocks: so close to their door it opens
const Homes = { IDS: Family.IDS, UP }
const made = {}; const opened = new Set() // the doors that were opened for somebody here, not by you
const o = () => Planet.get('tokyo')
const flat = (p) => ({ x: p.x, z: p.z })

// Homes.of(id) → { id, ward, name, door, step, inside, bed, spots, holds } or null; everything where it is on the planet.
// door: the middle of the doorway; step: before it in the street; inside: the first place in the room, looking into it.
// bed and spots: as in places.js, { does, x, z, seat | from, y, yaw, pose, item, secs, home, own }
Homes.of = (one) => {
  const id = Family.home(one); const q = Family.ALL[id]; if (!q) return null; if (made[id]) return made[id]
  const [mx, mz] = o().mid; const inside = Family.on(id, [q.inside[0], q.up ? 0.14 : 0, q.inside[1]])
  const step = q.step ? Walk.on(o(), Family.place(id), [q.step[0], 0, q.step[1]]) : Doors.before(id, 1.3)
  const who = (s) => ({ home: id, own: !!s.own, ...(s.who ? { who: s.who } : {}), does: s.does, pose: s.pose, item: s.item })
  const seats = Family.seats().filter((s) => s.home === id).map((s) => ({ ...who(s), x: mx + s.at[0], y: s.at[1], z: mz + s.at[2], yaw: s.yaw, seat: true }))
  const uses = Family.uses().filter((s) => s.home === id).map((s) => ({ ...who(s), x: mx + s.at[0], z: mz + s.at[1], ...(s.y ? { y: s.y } : {}), from: s.from, secs: s.secs }))
  const spots = [...seats, ...uses]
  return (made[id] = { id, ward: q.ward, name: q.name, door: flat(Doors.middle(id)), step: flat(step), inside: { ...flat(inside), ...(q.up ? { y: inside.y } : {}), yaw: inside.yaw }, bed: spots.find((s) => s.pose === 'sleep'), spots, holds: (x, z) => Family.holds(id, { x, z }) })
}
Homes.at = (x, z) => Family.IDS.find((id) => Family.holds(id, { x, z })) || null // whose home that is, if anybody's

Homes.lift = (id) => {
  if (!UP[id]) return null
  const [h, n] = UP[id]; const { x, y, z, yaw } = h.door(n)
  return { foot: flat(h.door(0)), secs: Storeys.SECS, y, top: { x, z, yaw } }
}
Homes.path = (id, from, to) => UP[id]
  ? Doors.through(() => Levels.way(UP[id][2], from, to).map(({ x, z }) => [x, z]))
  : []

// Homes.pass([{ id, x, z }, …], [{ x, z }, …]) → null, or what is open now, to be told to the window: view.tell('doors', open).
// First the residents who are on Tokyo, then anybody else who might stand in a doorway (you, ATRI). To be called about twice a
// second. A door opens for whoever lives behind it and shuts again behind them; one that you opened stays open.
Homes.pass = (list, others = []) => {
  let changed = false; const away = (id, p) => p.y !== undefined && Math.abs(p.y - 64 - (Family.DOORS[id].y || 0)) > 1.5 ? Infinity : Walk.apart(o(), p, Doors.middle(id)); const set = (id, open) => { Doors.set({ [id]: open }); changed = true }
  for (const [id, door] of Object.entries(Family.DOORS)) {
    const near = list.some((p) => Family.home(p.id) === door.home && away(id, p) < NEAR)
    if (!Doors.open[id]) { opened.delete(id); if (near) { set(id, true); opened.add(id) } } else if (opened.has(id) && !near && ![...list, ...others].some((p) => away(id, p) < 0.9)) { set(id, false); opened.delete(id) }
  }
  return changed ? Doors.open : null
}

module.exports = Homes
