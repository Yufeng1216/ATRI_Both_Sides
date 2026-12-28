// The residents on the whale bus (bus.js, page/whale.js), to the small planets and back: they walk to its stop, wait until it is free, and
// fly. At most two together: whoever thinks of it may ask one they know along. Whom it suits where is in residents/<id>.json ("getaway").
// `travel` things in places.js are the wish to go; for a while they then do what there is to do over there, and come home the same way.
const S = require('./page/shinkansen')
const Planet = require('./page/planet')
const Walk = require('./page/walk')

const STAY = 45 * 60000; const PATIENCE = 100000; const YOUNG = 15; const STAYS_HOME = /小屋|梳妆台|晾衣服/ // ATRI's own room is hers
const name = (key) => Planet.get(key).name
const rail = (a, b) => S.CITIES.includes(a) && S.CITIES.includes(b)
const high = (o, x, z) => Walk.high(Walk.at(o, Walk.way(o, x, z)))
const stop = (key, i = 0) => { const [x, , z] = Planet.get(key).stop; return { ...Walk.open(Planet.get(key), { x: x + 0.5 + i * 0.9, z: z + 0.5 }) } } // two stand side by side
const Fish = {
  LIST: Planet.LIST.map((o) => o.key).filter((key) => !S.CITIES.includes(key)),
  places: (key) => Fish.LIST.filter((to) => to !== key).map((to) => ({ does: `坐大肥鱼去${name(to)}散散心`, travel: to, fish: true, spots: [{ does: '', ...stop(key) }] })),
  far: (p, place) => { const to = place ? place.travel || place.city : p.who.home.city; return to && to !== p.key && !rail(to, p.key) ? to : '' },
  // whether they may set out now, by themselves or with somebody
  may: (p, mate) => !Fish.LIST.includes(p.key) && (p.who.age >= YOUNG || (!!mate && mate.who.age >= 18)),
  // whom they could ask along: known to them, about, not busy
  mates: (all, p) => all.all.filter((q) => q !== p && q.key === p.key && p.who.knows && p.who.knows[q.id] && all.free(q) && !q.wait && !all.meets.has(q.id) && !all.will.holds(q) && all._block(q).go.length && !all._block(q).work),

  async go (all, p, place, stay, run, to) {
    const mate = p.mate && all.get(p.mate); const second = !!(mate && mate.trip && mate.trip.fish && mate.trip.over === to); const o = Planet.get(p.key); const spot = stop(p.key, second ? 1 : 0)
    const trip = p.trip = { place, stay, run, spot, over: to, fish: true, step: 'plan' }; p.goal = { spot }
    if (p.state.kind === 'in') p.at = { ...p.door, y: high(o, p.door.x, p.door.z), yaw: p.at.yaw }
    const out = Walk.apart(o, p.at, spot) < 0.6 ? [[p.at.x, p.at.z], [p.at.x, p.at.z]] : await all.ways.find(p.key, p.at, spot); if (p.trip !== trip) return
    if (!out) { p.trip = p.goal = null; p.mate = ''; p.until = Date.now() + 60000; return }
    trip.step = 'walk'; all._leg(p, out, run)
  },
  live (all, p, now) {
    const t = p.trip
    if (t.step === 'walk') { if (!all.there(p, now)) return; t.step = 'stop'; t.since = now; const o = Planet.get(p.key); const [x, , z] = o.berth; p.at = { ...p.at, yaw: Walk.toward(o, p.at, { x, z }) }; all._stand(p); return }
    if (t.step !== 'stop') return
    const g = all.guest; const mate = p.mate && all.get(p.mate); const back = t.over === p.who.home.city && Fish.LIST.includes(p.key); const comes = mate && mate.trip && mate.trip.fish && mate.trip.over === t.over && mate.key === p.key
    if ((comes ? mate.trip.step !== 'stop' : back && mate && mate.key === p.key) && now - t.since < PATIENCE) { if (!comes && !mate.trip) { mate.away = null; mate.until = 0 } return } // still on the way, or to be told that it is time
    if (!comes && p.mate) p.mate = ''
    if (!comes && p.who.age < YOUNG && t.over !== p.who.home.city) { p.trip = p.goal = null; p.until = now + 3000; return } // not alone, then not at all
    if (!all.bus || all.bus.busy || (g.pos && g.planet().key === p.key && !g.inCab && Walk.apart(g.planet(), g.pos, p.at) < 5 && now - t.since < PATIENCE)) return // it is out, or you were here first
    Fish.fly(all, comes && mate.trip.step === 'stop' ? [p, mate] : [p], t.over).catch((e) => console.log('residents_whale', e))
  },
  async fly (all, who, key) {
    const from = Planet.get(who[0].key); const to = Planet.get(key); const trips = who.map((p) => { p.trip.step = 'fly'; return p.trip }); const on = (p, i) => p.trip === trips[i]
    const went = await all.bus.fly(from, to, { who: who.map((p) => p.id) }, () => who.forEach((p, i) => { if (on(p, i)) all._to(p, { kind: 'ride', line: 'whale', seat: i, of: who.length }) }))
    who.forEach((p, i) => {
      if (!on(p, i)) return; if (!went) { p.trip.step = 'stop'; return }
      const t = p.trip; const now = Date.now(); const at = stop(key, i); p.key = key; p.at = { ...at, y: high(to, at.x, at.z), yaw: Walk.toward(to, { x: to.berth[0], z: to.berth[2] }, at) }; p.trip = p.goal = null; p.place = null; all._stand(p)
      p.did.push(`坐大肥鱼到了${name(key)}`); p.did = p.did.slice(-8)
      if (t.place && t.place.travel) { p.away = { key, until: now + STAY }; p.extra = null; p.until = now + 3000 + i * 4000 } else { p.mate = ''; all.go(p, t.place, t.stay, t.run) }
    })
  },
  // over there: one thing after the other that is open, what they like best first; null: time to go back
  visit (all, p, h, places) {
    if (!p.away || p.away.key !== p.key || S.CITIES.includes(p.key)) return null
    const mate = p.mate && all.get(p.mate); const together = mate && mate.key === p.key; if (Date.now() > p.away.until || (together && !mate.away)) { p.away = null; if (together) mate.until = 0; return null }
    const list = places(p.key).filter((q) => !q.travel && !STAYS_HOME.test(q.does) && !/候车亭/.test(q.does) && !p.did.includes(q.does) && all._open(q, h, p)); return list.length ? list[Math.floor(Math.random() * list.length)] : null
  },
  // the planets that suit them, as things to do here
  suits: (p, places) => { const own = Object.keys(p.who.getaway || {}); return places(p.key).filter((q) => q.fish && own.includes(q.travel)) },
  doing: (p) => { const t = p.trip; const to = name(t.over); const mate = p.mate ? '和认识的人一起，' : ''; return p.state.kind === 'ride' ? `${mate}坐在大肥鱼背上，飞往${to}` : t.step === 'stop' || t.step === 'fly' ? `${mate}在站牌下等大肥鱼，去${to}` : `${mate}走在路上，要去坐大肥鱼到${to}` }
}
module.exports = Fish
