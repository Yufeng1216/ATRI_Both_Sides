// The residents on the bullet train between Tokyo and Kyoto (page/shinkansen.js): they walk to the platform, wait for it, sit down,
// ride and walk on over there. Anything they are to do in the other city begins with this (residents.js: go). `travel` things in
// places.js are the wish to go and look around there: for some hours they then do what residents/<id>.json has under "visit".
const S = require('./page/shinkansen')
const Planet = require('./page/planet')
const Walk = require('./page/walk')

const HOURS = 2.5 * 36e5; const NAMES = { tokyo: '东京', kyoto: '京都' }
const other = (key) => (key === 'tokyo' ? 'kyoto' : 'tokyo')
const high = (o, x, z) => Walk.high(Walk.at(o, Walk.way(o, x, z)))
const Rail = {
  NAMES, other,
  sits: (now, s) => { const q = S.sits(now, s.train, s.car, s.seat); return { ...q.pos, yaw: q.yaw, key: q.planet } },
  // for places.js
  places: (key) => (S.CITIES.includes(key) ? [{ does: `坐新干线去${NAMES[other(key)]}逛逛`, travel: other(key), spots: [-6, -4.6, 6, 7].map((a) => ({ does: '', ...S.platform(key, a) })) }] : []),
  // whether that has to begin with the train
  far: (p, place) => { const to = place ? place.travel || place.city : p.who.home.city; return to && to !== p.key && S.CITIES.includes(to) && S.CITIES.includes(p.key) ? to : '' },
  go (all, p, place, stay, run, to) {
    const o = Planet.get(p.key); const spot = { ...Walk.open(o, S.platform(p.key, [-6.4, -5.2, 5.6, 6.8][p.id.length * 7 % 4])) }
    const trip = p.trip = { place, stay, run, spot, over: to, step: 'plan' }; p.goal = { spot }
    if (p.state.kind === 'in') p.at = { ...p.door, y: high(o, p.door.x, p.door.z), yaw: p.at.yaw }
    return all.ways.find(p.key, p.at, spot).then((out) => { if (p.trip !== trip) return; if (!out) { p.trip = p.goal = null; p.until = Date.now() + 60000; return } trip.step = 'walk'; all._leg(p, out, run) })
  },
  live (all, p, now) {
    const t = p.trip; const s = p.state
    if (t.step === 'walk') { if (!all.there(p, now)) return; t.step = 'platform'; const o = Planet.get(p.key); p.at = { ...p.at, yaw: Walk.toward(o, p.at, S.rails(p.key, 0)) }; all._stand(p) } else if (t.step === 'platform') {
      const train = S.here(p.key, now); if (train === undefined) return; const c = S.at(now, train); if (!c.free || c.waits < 5) return
      const taken = all.all.filter((q) => q.state.line === 'bullet' && q.state.train === train); for (const car of [1, 0, 2]) for (let seat = 0; seat < 12; seat++) {
        if ([S.YOU, S.HER].some(([a, b]) => a === car && b === seat) || taken.some((q) => q.state.car === car && q.state.seat === seat)) continue
        t.step = 'ride'; all._to(p, { kind: 'ride', line: 'bullet', train, car, seat }); return
      }
    } else if (t.step === 'ride') {
      const c = S.at(now, s.train); if (c.city !== t.over || c.open < 1) return
      const o = Planet.get(t.over); const e = Walk.open(o, S.platform(t.over, S.DOOR + (1 - s.car) * S.STEP)); p.key = t.over; p.at = { ...e, y: high(o, e.x, e.z), yaw: Walk.toward(o, S.rails(t.over, 0), e) }; p.trip = p.goal = null; p.place = null; all._stand(p)
      if (t.place && t.place.travel) { p.away = { key: t.over, until: now + HOURS }; p.did.push(`坐新干线到了${NAMES[t.over]}`); p.did = p.did.slice(-8); p.extra = null; p.until = now + 3000 } else all.go(p, t.place, t.stay, t.run)
    }
  },
  // away from home for a while: the next thing of theirs over there, or null when it is time to go back
  visit (all, p, h, places) {
    if (!p.away || p.away.key !== p.key) return null; if (Date.now() > p.away.until) { p.away = null; return null }
    const list = (p.who.visit || []).map((w) => places(p.key).find((q) => q.does.includes(w))).filter((q) => q && !q.home && all._open(q, h, p)); return list.length ? list[(p.tour = (p.tour || 0) + 1) % list.length] : null
  },
  doing: (p) => { const s = p.state; const t = p.trip; const to = NAMES[t.over]; return s.kind === 'ride' ? `坐在新干线上，去${to}` : t.step === 'platform' ? `在站台等去${to}的新干线` : `走在路上，要去坐新干线到${to}` }
}
module.exports = Rail
