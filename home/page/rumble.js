// What the pad lets your hands feel. Always short, and never without a stop: a knock is a knock, an engine is a few soft beats while it
// pulls, a road is a tick now and then, closer together the faster you go. 0 (LT + B on the pad) turns all of it off and on.
/* global Carry, Drive, Pad, Planet, Traffic, Train, Walk */
'use strict'
const Rumble = (() => {
  const R = {}; let off = false; try { off = localStorage.getItem('still') === '1' } catch {}
  let busy = 0; let way = 0; let told = null
  R.on = () => !off
  // weak: the fine quick motor; strong: the heavy slow one. What matters more than what is felt just now takes its place.
  R.feel = (long, weak, strong, matters = 1) => {
    const g = !off && Pad.now(); if (!g) return false; const now = performance.now(); if (busy > now && matters <= R.last) return false
    busy = now + long; R.last = matters; Pad.rumble(g, long, Math.min(1, weak), Math.min(1, strong)); return true
  }
  R.knock = (k) => R.feel(90 + 190 * k, 0.25 + 0.6 * k, 0.2 + 0.8 * k, 5) // into something; k: how hard, 0…1
  R.bump = (k) => R.feel(70, 0.1 + 0.3 * k, 0.15 + 0.45 * k, 3) // over a kerb, down from a jump
  R.touch = () => R.feel(120, 0.22, 0, 2) // something small: a door, a pat
  R.key = (code) => { if (code !== 'Digit0') return false; off = !off; try { localStorage.setItem('still', off ? '1' : '') } catch {} if (told) told(`手柄震动 ${off ? '关' : '开'}`); if (!off) R.feel(160, 0.4, 0.3, 9); return true }
  R.start = (say) => { told = say }

  // Little wheels on the ground: over how much of it a tick is felt, and how much of one. Paving has joints, tar is smooth, wood hollow.
  let on = 'slabs'; let asked = 0
  const under = (at) => { // tar in the streets of Tokyo, slabs beside them, grass and stones on the small planets
    const now = performance.now(); if (now - asked < 250) return on; asked = now; if (Planet.of(at.x).key !== 'tokyo') return on = 'rough'
    if (!Traffic.graph) return on; Drive.net(Traffic.graph); const s = Drive.nearest(Walk.way(Planet.get('tokyo'), at.x, at.z)); return on = s.d < s.e.s.width / 2 ? 'tar' : 'slabs'
  }
  const GROUND = { slabs: [1.5, 0.15, 0], tar: [5.2, 0.07, 0], rough: [0.8, 0.12, 0.08] }
  R.road = (pace, dt, ground = 'slabs', much = 1) => {
    if (pace < 1) { way = 0; return } way += pace * dt; const [every, weak, strong] = GROUND[ground] || GROUND.slabs; const far = every * (1 + pace * 0.12); if (way < far) return // faster: more often, but never one long buzz
    way = 0; const k = Math.min(1.5, 0.6 + pace / 9) * much; R.feel(28, weak * k, strong * k, 0)
  }

  // ----- carried along: the joints of the rails, two and two; the bus as it rises -----
  let next = 0; let rides = ''
  R.ride = (pose, dt) => {
    const now = /rail/.test(pose) ? 'rail' : /shin/.test(pose) ? 'shin' : ''; if (now !== rides) { rides = now; next = 1.5; if (now) R.feel(160, 0.2, 0.1, 2) } if (!now) return
    next -= dt; if (next > 0) return; next = now === 'rail' ? 3.4 : 6; if (now === 'rail' && Train.at(Date.now(), Number((/rail(\d+)/.exec(pose) || [0, 0])[1])).waits) return; const beat = () => R.feel(40, 0.05, now === 'rail' ? 0.16 : 0.07, 0); beat(); setTimeout(beat, 190)
  }
  R.rise = () => { R.feel(420, 0.18, 0.3, 3); setTimeout(() => R.feel(500, 0.1, 0.12, 2), 520) }
  // a door near by, a shell over the river
  let acted = -9e9; R.acted = () => { acted = performance.now() }; R.door = () => { if (performance.now() - acted < 600) R.touch() } // only the one you opened
  R.boom = (far) => { if (far < 90) R.feel(150, 0.05, 0.38 * (1 - far / 110), 1) }

  // ----- every frame, for you on foot -----
  let was = null; let wet = false; let fell = 0; let rail = 0; let swell = 0
  R.walk = (dt, at, pace) => { // at: as in steer.js
    if (was !== null && fell < -5.5 && at.fall === 0) R.bump(Math.min(1, (-fell - 5) / 9)); fell = at.fall; was = at.y; if (at.wet && !wet) R.feel(180, 0.3, 0.12, 2); wet = !!at.wet
    if (Carry.pose() && pace > 1) R.road(pace, dt, under(at))
    rail -= dt; if (rail > 0 || Planet.of(at.x).key !== 'tokyo') return; rail = 0.25 // a train that goes by close to you: one swell, then quiet till the next
    const c = Train.near(Date.now(), at.x - Train.MID[0], at.z - Train.MID[1]); const far = Walk.apart(Planet.get('tokyo'), at, { x: Train.MID[0] + c.x, z: Train.MID[1] + c.z }); if (c.waits || far > 5) { if (far > 9) swell = 0; return }
    if (swell < 5) { swell++; const k = Math.sin((swell - 0.5) / 5 * Math.PI); R.feel(200, 0.08 * k, 0.32 * k * (1 - far / 8), 2) }
  }
  return R
})()
window.Rumble = Rumble
