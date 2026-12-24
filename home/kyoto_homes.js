// The homes of the two who live in Kyoto, told as homes.js tells those in Tokyo: where the bed is, what there is to do, who is in,
// and the doors that open for them. The data: page/kyoto_spots.js, the rooms: page/kyoto_inside.js.
'use strict'
const Spots = require('./page/kyoto_spots')
const Doors = require('./page/doors')
const Planet = require('./page/planet')
const Walk = require('./page/walk')

const NEAR = 1.5
const Homes = { IDS: Object.keys(Spots.HOMES) }; const made = {}; const opened = new Set(); const o = () => Planet.get('kyoto')
const flat = ({ x, z }) => ({ x: o().mid[0] + x, z: o().mid[1] + z })
// → { id, ward, name, door, step, inside, bed, spots, holds } or null; spots: { does, x, z, seat | from, y, yaw, pose, item, secs, home, own }
Homes.of = (id) => {
  const h = Spots.HOMES[id]; if (!h) return null; if (made[id]) return made[id]
  const { hinge, wide } = h.door; const mid = hinge[0] - wide / 2; const inside = Spots.on(id, ...h.inside, [0, -1]); const who = (s) => ({ home: id, own: !!s.own, does: s.does, pose: s.pose, item: s.item || '' })
  const spots = [...Spots.seats().filter((s) => s.home === id).map((s) => ({ ...who(s), ...flat({ x: s.at[0], z: s.at[2] }), y: s.at[1], yaw: s.yaw, seat: true })), ...Spots.uses().filter((s) => s.home === id).map((s) => ({ ...who(s), ...flat({ x: s.at[0], z: s.at[1] }), from: s.from, secs: s.secs }))]
  return (made[id] = { id, ward: '', name: h.name, door: flat(Spots.on(id, mid, hinge[1])), step: flat(Spots.on(id, mid, hinge[1] + 1.3)), inside: { ...flat(inside), yaw: inside.yaw }, bed: spots.find((s) => s.pose === 'sleep'), spots, holds: (x, z) => Spots.within(id, Walk.way(o(), x, z)) })
}
Homes.at = (x, z) => Homes.IDS.find((id) => Homes.of(id).holds(x, z)) || null
// list: the residents who are in Kyoto, [{ id, x, z }]; others: you, ATRI. → null, or the doors as they are now, for view.tell('doors', open)
Homes.pass = (list, others = []) => {
  let changed = false; const away = (id, p) => Walk.apart(o(), p, Doors.middle(id)); const set = (id, open) => { Doors.set({ [id]: open }); changed = true }
  for (const id of Homes.IDS) {
    const near = list.some((p) => p.id === id && away(id, p) < NEAR)
    if (!Doors.open[id]) { opened.delete(id); if (near) { set(id, true); opened.add(id) } } else if (opened.has(id) && !near && ![...list, ...others].some((p) => away(id, p) < 0.9)) { set(id, false); opened.delete(id) }
  }
  return changed ? Doors.open : null
}
module.exports = Homes
