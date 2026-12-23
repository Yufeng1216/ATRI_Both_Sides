// She and the roof over Shibuya (page/lookout.js): up in the glass lift and down again. Whoever calls her away
// up there gets her down first (body.js: _rise); once in the lift she stays in it till it opens.
const Planet = require('./page/planet')
const Lookout = require('./page/lookout')
const Walk = require('./page/walk')
const { sleep } = require('./sleep')

const place = { x: Planet.get('tokyo').mid[0] + Lookout.PLACE[0], z: Planet.get('tokyo').mid[1] + Lookout.PLACE[1] }
const aloft = (p) => p.y > 70 && Planet.of(p.x).key === 'tokyo' && Walk.apart(Planet.of(p.x), p, place) < 6 // (the temple in the valley and the big wheel are high up too)

async function ride (body, turn, top) { // top: whether she gets in up there
  const door = Lookout.door(top); const o = body.planet()
  if (top) await body.glide(turn, door.x, Lookout.Y, door.z, 1.8); else await body.walk(turn, Walk.open(o, door))
  await body.emptyHand(); while (Lookout.until(Date.now(), top) || Lookout.at(Date.now()).waits < 2) { body.check(turn); await sleep(100) }
  const at = () => Lookout.seat(Date.now(), 0); const s = at(); await body.onto(turn, [s.pos.x, s.pos.y, s.pos.z], s.yaw, 'cab0+lift')
  body.lifting = (async () => { // no getting out on the way
    while (Lookout.until(Date.now(), !top)) { const n = at(); Object.assign(body.at.pos, n.pos); body.at.yaw = n.yaw; await sleep(50) }
    const e = Lookout.door(!top); const me = body.at.pos; const from = { ...me }; body.pose = ''; body.seated = false; body.at.yaw = me.yaw = Math.atan2(-(e.x - me.x), -(e.z - me.z)); body.walks = true
    for (let k = 0; k < 1;) { k = Math.min(1, k + 0.05); Object.assign(me, { x: from.x + (e.x - from.x) * k, y: from.y + ((top ? 64 : Lookout.Y) - from.y) * k, z: from.z + (e.z - from.z) * k, fall: 0 }); await sleep(45) }
    body.walks = false
  })()
  try { await body.lifting } finally { body.lifting = null }
  body.check(turn)
}

module.exports = { aloft, Y: Lookout.Y, up: (body, turn) => ride(body, turn, false), down: (body, turn) => ride(body, turn, true) }
