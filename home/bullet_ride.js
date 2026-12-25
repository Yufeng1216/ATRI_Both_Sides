// Getting on and off ほしわたり, the bullet train between Tokyo and Kyoto (page/shinkansen.js), always on foot and by its clock:
// what E does for you on its platforms and aboard (guest.js), and how ATRI goes there and back (life.js).
const S = require('./page/shinkansen')
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const { sleep } = require('./sleep')

const NAMES = { tokyo: '东京', kyoto: '京都' }
const pair = (key) => (key === 'tokyo' ? 'kyoto' : key === 'kyoto' ? 'tokyo' : '')
const secs = (s) => Math.max(1, Math.ceil(s))
const near = (o, p) => pair(o.key) && !(p.y > 68) && [-7, -5, -3, -1, 1, 3, 5, 7].some((a) => Walk.apart(o, p, S.platform(o.key, a)) < 1.7)
const yours = (train) => S.code(train, ...S.YOU)
const of = (cabin) => S.at(Date.now(), Math.floor(cabin / 36))
// a place in the middle car, `along` it and `across`: on the floor of the aisle, or outside before the door
const inside = (train, along, across) => { const c = S.car(Date.now(), train, 1); return S.map(c.pos.map((q, i) => q + c.dir[i] * along + c.right[i] * across + c.up[i] * S.FLOOR), c.dir).pos }

// → [what is said, doing it] on a platform, or null
function offer (guest, p) {
  const o = guest.planet(); if (!near(o, p)) return null
  const n = S.next(o.key, Date.now()); const to = NAMES[pair(o.key)]
  if (!n.stands) return [`新干线 → ${to}   还有 ${secs(n.comes)} 秒进站`]
  if (!S.at(Date.now(), n.train).free) return [n.leaves > 5 ? `新干线 → ${to}   座位正在转向` : `新干线 → ${to}   马上开车，坐下一班`]
  return [`E  坐上新干线 → ${to}   ${secs(n.leaves)} 秒后发车`, () => guest._board(S, yours(n.train))]
}
// → the same, once you sit in it
function aboard (guest) {
  const t = of(guest.cabin); const to = NAMES[t.to]
  const who = !t.waits && guest.residents && guest.residents.offer(guest.pos); if (who) return [`新干线 → ${to}   ${who[1]}`, who[2]]
  if (!t.waits) return [`新干线 → ${to}   还有 ${secs(t.left)} 秒   ${guest.alight ? '到站就下车   E  不下了' : 'E  到站下车'}`, () => { guest.alight = !guest.alight }]
  if (t.open < 1) return [`新干线 → ${to}`]
  return [S.WAIT - t.waits < 10 ? `${NAMES[t.city]}到了   E  下车` : `新干线 → ${to}   ${secs(t.waits)} 秒后发车   E  下车`, () => guest._board()]
}
// asked for on the way: as soon as the doors are open
function arrives (guest) { if (guest.alight && of(guest.cabin).open === 1) { guest.alight = false; guest._board() } }
const riding = (cabin) => { const t = of(cabin); return t.waits ? `坐在新干线“ほしわたり”上，停在${NAMES[t.city]}站` : `坐在新干线“ほしわたり”上，从${NAMES[t.from]}去${NAMES[t.to]}` }
const seat = (cabin) => S.seat(Date.now(), 1, cabin)
// where you stand when you have got off: { o, x, z, yaw }, or null while it runs
function out (cabin) { const { city } = of(cabin); if (!city) return null; const o = Planet.get(city); const p = Walk.open(o, S.platform(city)); return { o, ...p, yaw: Walk.toward(o, p, S.platform(city, S.DOOR - 3)) } } // along the platform: with the train behind you there is no room for the camera

// She goes over to the other city: to the platform, aboard when it stands there, next to your seat, off again over there.
async function travel (body, turn) {
  const from = body.planet().key; const to = pair(from); if (!to) return false
  const o = Planet.get(from); const spot = Walk.open(o, S.platform(from, S.DOOR - 0.8)); if (!await body.walk(turn, spot, 0.5)) return false
  await body.emptyHand(); body.at.yaw = Walk.toward(o, body.at.pos, S.rails(from, S.DOOR)); const late = Date.now() + 1.2e3 * S.ROUND; let train
  for (;;) { body.check(turn); train = S.here(from, Date.now()); const t = train === undefined ? null : S.at(Date.now(), train); if (t && t.free && t.waits > 9 && !body.touched) break; if (Date.now() > late) return false; await sleep(200) }
  const code = S.code(train, ...S.HER); const [along] = S.SEATS[S.HER[1]]
  body.lifting = (async () => { // from here on nobody calls her out of it before it is there
    const me = body.at.pos; const go = async (p, pace = 1.7) => { const a = { ...me }; const long = Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) / pace; if (Math.hypot(p.x - a.x, p.z - a.z) > 0.05) body.at.yaw = me.yaw = Walk.towards(Planet.of(a.x), a, p); const t0 = Date.now(); for (let k = 0; k < 1;) { k = Math.min(1, (Date.now() - t0) / 1000 / (long || 0.01)); Object.assign(me, { x: a.x + (p.x - a.x) * k, y: a.y + (p.y - a.y) * k, z: a.z + (p.z - a.z) * k, fall: 0 }); await sleep(45) } }
    const mine = body.at; const same = () => body.at === mine; const side = from === 'tokyo' ? -1 : 1
    body.walks = body.gliding = true; await go(inside(train, S.DOOR, side * 1.1)); await go(inside(train, S.DOOR, -0.2)); await go(inside(train, along, -0.2)); body.walks = body.gliding = false
    body.seated = true; body.pose = `sit+cab0+shin${code}`; body.item = ''; body.riding = to
    while (same()) { const s = S.seat(Date.now(), 0, code); Object.assign(me, s.pos, { fall: 0 }); body.at.yaw = me.yaw = s.yaw; const t = S.at(Date.now(), train); if (t.city === to && t.open === 1) break; await sleep(50) }
    body.riding = ''; body.pose = ''; body.seated = false; if (!same()) return
    const back = to === 'tokyo' ? -1 : 1; const p = S.platform(to, S.DOOR); const q = Planet.get(to); Object.assign(me, inside(train, along, -0.2)); body.walks = body.gliding = true
    await go(inside(train, S.DOOR, -0.2)); await go(inside(train, S.DOOR, back * 1.1)); const e = Walk.open(q, p); await go({ ...e, y: Walk.high(Walk.at(q, Walk.way(q, e.x, e.z))) }); body.walks = body.gliding = false; body.stood = { ...e }
  })()
  try { await body.lifting } finally { body.lifting = null; body.walks = body.gliding = false; body.riding = '' }
  body.check(turn); return true
}

module.exports = { S, NAMES, pair, near, offer, aboard, arrives, riding, seat, out, travel, yours }
