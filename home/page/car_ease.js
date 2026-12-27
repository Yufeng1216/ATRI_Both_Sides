// How an old hand drives, for the car when it drives by itself (car_drive.js): the foot looks far ahead, brakes early and lightly, never
// jerks, lets the brake go just before the car stands, and keeps two seconds behind whoever drives in front. Speeds in blocks a
// second (5.6 is about 30 km/h). An emergency still stops it as hard as it must.
'use strict'
const CarEase = (() => {
  const { abs, min, max, sqrt } = Math
  const E = { PULL: 2, BRAKE: 1.9, JERK: 3.4, SIDE: 1.9, HARD: 13 }
  // the speed from which it comes down gently to `end` within `far`
  E.before = (far, end = 0, brake = E.BRAKE) => sqrt(end * end + 2 * brake * 0.8 * max(0, far))
  // behind somebody: gap between the two, how fast that one goes
  E.follow = (gap, lead, v) => { const want = 0.7 + v * 1.1; return max(0, min(lead + (gap - want) * 0.55, E.before(gap - 0.5, lead))) }
  // how fast every spot of a way can be taken without leaning
  E.bends = (line, step, base) => line.map((p, i) => {
    const a = line[max(0, i - 3)]; const b = line[min(line.length - 1, i + 3)]; const turn = Math.acos(max(-1, min(1, a.t[0] * b.t[0] + a.t[1] * b.t[1] + a.t[2] * b.t[2]))); const far = (min(line.length - 1, i + 3) - max(0, i - 3)) * step
    const wheel = Math.atan(2.03 * turn / max(far, 0.1)) * 1.2; const steers = wheel > 0.05 ? (0.78 / wheel - 1) / 0.11 : 99 // the faster, the less the wheels turn (car_drive.js)
    return max(1.5, min(p.pace || base, steers, sqrt(E.SIDE * far / max(turn, 1e-3))))
  })
  // The foot: a, what it does now, goes over softly to what is wanted. room: how far it is to what must not be touched
  class Foot {
    constructor () { this.a = 0; this.was = null; this.falls = 0 }
    tick (v, want, dt, room = Infinity) {
      const must = room < Infinity ? v * v / (2 * max(0.12, room)) : 0; const hard = must > E.BRAKE * 1.7
      if (this.was !== null && dt > 0) this.falls += (max(-E.BRAKE, min(0, (want - this.was) / dt)) - this.falls) * (1 - Math.exp(-dt * 6)); this.was = want // it goes along with a speed that sinks, not after it
      let a = max(-E.BRAKE * 1.35, min(E.PULL * (1 - 0.45 * min(1, v / 8)), (want - v) * 1.5 + (want < v + 0.3 ? this.falls : 0))); if (hard) a = -min(E.HARD, must * 1.15); else if (a < 0 && want < 0.25) a = max(a, -(0.35 + v * 1.1)) // the last bit rolls out
      const jerk = hard ? 60 : a > this.a && v < 1.2 ? 9 : a < this.a && a < 0 ? E.JERK * 1.5 : E.JERK; this.a += max(-jerk * dt, min(jerk * dt, a - this.a)); if (v < 0.04 && want < 0.12) this.a = 0
      return this.a
    }
  }
  E.Foot = Foot
  return E
})()
if (typeof module !== 'undefined') module.exports = CarEase; else window.CarEase = CarEase
