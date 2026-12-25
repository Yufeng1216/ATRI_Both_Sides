// ATRI in your car: she walks to its door, gets into the seat beside yours, and stays in it wherever it goes. While she sits there
// (body.inCar) her place is the car's, whoever moves it and whatever else is asked of her: nobody gets out before it stands.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const { sleep } = require('./sleep')

const POSE = 'sit+car'
const at = (car, y) => { const p = car.beside(-1); return { x: p.x, y: y === undefined ? p.y : y, z: p.z } }
const stands = (car) => Math.abs(car.at.v) < 0.3 && !(car.up && car.up())

// called for every picture of her that goes out (body.js)
function hold (body) {
  const p = body.car.hers(); Object.assign(body.at.pos, p, { wet: false, fall: 0 }); body.at.yaw = body.at.pos.yaw = body.car.at.yaw; body.seated = true; body.walks = false; if (!/\bcar\b/.test(body.pose)) body.pose = POSE
}

// → true once she sits in it; the reason why not, in words, else
async function board (body, turn, secs = 100) {
  const { car } = body; if (body.inCar) return true; if (!car || !car.at) return '没看见主人的车'
  const o = Planet.get('tokyo'); const late = Date.now() + secs * 1000; await body.emptyHand()
  for (;;) { // to where its door is by then
    body.check(turn); if (Date.now() > late) return stands(car) ? '走不到车门那里，没能上车' : '车一直在开，追不上，没能上车'
    const p = at(car); const far = Walk.apart(o, body.at.pos, p)
    if (far < 0.7) { if (stands(car)) break; await sleep(150); continue }
    if (far < 6 || stands(car)) await body.walk(turn, p, 0.4); else await sleep(400)
    if (Walk.apart(o, body.at.pos, at(car)) >= 0.7) await sleep(300)
  }
  const s = car.hers(); body.pose = ''; body.stood = null; await body.glide(turn, s.x, s.y, s.z, 1.5); body.check(turn)
  if (Walk.apart(o, car.hers(), s) > 0.8) return '车门还没拉开，车就开走了，没能上车'
  body.inCar = true; hold(body); return true
}

// she gets out beside it, as soon as it stands. False: it did not, or she was called to something else meanwhile
async function leave (body, turn, secs = 40) {
  if (!body.inCar) return true
  for (const late = Date.now() + secs * 1000; !stands(body.car);) { if (turn !== body.turn || Date.now() > late) return false; await sleep(100) }
  const o = Planet.get('tokyo'); const p = at(body.car); body.inCar = false; body.pose = ''; body.item = ''; body.seated = false; body.stood = null
  const { pos } = body.at; const from = { ...pos }; const y = Walk.high(Walk.at(o, Walk.way(o, p.x, p.z)) || Walk.level(64)); body.walks = body.gliding = true
  for (let k = 0; k < 1;) { k = Math.min(1, k + 0.08); Object.assign(pos, { x: from.x + (p.x - from.x) * k, y: from.y + (y - from.y) * k, z: from.z + (p.z - from.z) * k, fall: 0 }); await sleep(45) }
  body.walks = body.gliding = false; return true
}

// the whole ride: as long as you are in it. `inside`: whether you are
async function ride (body, turn) {
  const got = await board(body, turn); if (got !== true) return { ok: false, text: got }
  let with_ = false; for (const start = Date.now(); ;) { body.check(turn); const now = body.driven(); if (now) with_ = true; else if (with_ || Date.now() - start > 180e3) break; await sleep(200) }
  await sleep(700); body.check(turn); if (!await leave(body, turn)) { body.check(turn); return { ok: false, text: '车没有停，还坐在副驾驶上' } }
  return with_ ? '坐在副驾驶上，和主人一起开着小黑车兜了风' : '在主人的小黑车副驾驶上坐着等了一会儿，主人没有上车'
}

module.exports = { hold, board, leave, ride, POSE }
