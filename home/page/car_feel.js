// What the pad tells your hands at the wheel, in the manner of the great open road games: the triggers answer your feet, the grips the
// road. Beats only, each with a reason, and stillness between them; on an even road at an even speed there is next to nothing.
//   away from standing, foot down: a kick, then the right trigger flutters while the wheels look for hold, longer on snow
//   hard on the brake: the left trigger ticks, faster than you could; the last jolt as it stands
//   round a bend too fast: the grips work, the more the closer to the edge      kerbs, seams, slabs: one beat each, the harder the faster
//   along a wall: the trigger of that side      into something: a knock, and one after it
/* global Rumble */
'use strict'
const CarFeel = (() => {
  const F = {}; const { abs, min, max, sin } = Math; let next = 0; let way = 0; let slip = 0; let ground = 'tar'; let was = 0; let hard = 0; let side = 0
  const ROAD = { tar: [7.5, 0.05, 0.02], slabs: [1.05, 0.1, 0.06], rough: [0.6, 0.12, 0.1] } // every so many blocks, the fine motor, the heavy one
  // c: the car; gas: -1…1 what the foot asks; on: what lies under it; slick: 0…1 rain or snow
  F.tick = (c, gas, v0, dt, on, slick) => {
    const s = abs(c.v); next -= dt; const turn = s * s * abs(sin(c.steer || 0)) / 2.03 // how it is pushed outwards
    if (was < 0.15 && s >= 0.15 && gas > 0.75) { slip = 0.26 + 0.5 * slick; Rumble.feel(95, 0.16, 0.34, 3, 0, 0.5); next = 0.1 }
    if (gas < 0.4 || s > 6.5) slip = 0; slip = max(0, slip - dt); hard = gas < -0.55 && c.v > 1.4 ? hard + dt : 0; if (was > 0.5 && s < 0.12 && gas < -0.3) { Rumble.feel(70, 0.1, 0.24, 3, 0.25, 0); next = 0.3 } was = s
    if (on !== ground) { ground = on; way = 9 } way += s * dt; if (next > 0) return
    if (hard > 0.12) { next = 0.085; Rumble.feel(38, 0.05, 0.05 + 0.02 * s, 2, 0.42 + 0.03 * s, 0); return }
    if (slip > 0) { next = 0.075; Rumble.feel(34, 0.07, 0.03, 2, 0, 0.34); return }
    if (turn > 4.2) { next = 0.13; const k = min(1, (turn - 4.2) / 7); Rumble.feel(52, 0.06 + 0.12 * k, 0.05 + 0.16 * k, 1); return }
    const [every, weak, strong] = ROAD[ground] || ROAD.tar; if (s > 0.8 && way > every * (0.8 + s * 0.09)) { way = 0; next = 0.09; const k = 0.5 + min(1, s / 9); Rumble.feel(30, weak * k * (1 - 0.6 * slick), strong * k, 0) }
  }
  F.kerb = (k) => { Rumble.feel(62, 0.12 + 0.3 * k, 0.2 + 0.5 * k, 3); setTimeout(() => Rumble.feel(46, 0.06 + 0.14 * k, 0.1 + 0.24 * k, 2), 95) } // front wheels, back wheels
  F.scrape = (k, left) => { const t = performance.now(); if (t - side < 70) return; side = t; Rumble.feel(44, 0.18 + 0.2 * k, 0.06, 2, left ? 0.5 : 0, left ? 0 : 0.5) }
  F.crash = (k) => { Rumble.feel(120 + 140 * k, 0.3 + 0.6 * k, 0.35 + 0.65 * k, 5, 0.6 * k, 0.6 * k); setTimeout(() => Rumble.feel(80, 0.1, 0.22 * k, 4), 260 + 140 * k) }
  F.enter = () => { Rumble.feel(60, 0.22, 0.1, 3); setTimeout(() => Rumble.feel(150, 0.06, 0.16, 3), 260) }
  return F
})()
window.CarFeel = CarFeel
