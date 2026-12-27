// The small whale on its string under the roof of your car: it hangs plumb and swings as the car pushes it, back when it pulls away, forward when
// it brakes, outward in a bend, and a little at every kerb. A pendulum reckoned out, not a picture of one.
/* global CarPaint, THREE */
'use strict'
const CarCharm = (() => {
  const { sin, cos, max, min, exp } = Math; const G = 10.6; const LONG = 0.3; const EASE = 1.5 // gravity in blocks, how long the string is taken to be, how soon it comes to rest
  const C = { x: 0, z: 0, vx: 0, vz: 0, twist: 0, vt: 0, pivot: null }; let v = null; let yaw = 0; let pushed = [0, 0]
  C.AT = [0.035, 1.161, -0.185]
  C.build = (g, cloth, cushion) => {
    const m = CarPaint.mesh(cloth, (f, coat) => coat(0.05, () => { f.add(cushion(0.05, 0.034, 0.075, 0.9), 0x4a86c0, 0, -0.116, 0); f.egg(0.018, 0.01, 0.028, 0xe8f0f6, 0, -0.125, -0.015); for (const s of [1, -1]) f.egg(0.018, 0.004, 0.012, 0x4a86c0, s * 0.014, -0.109, 0.042, 0, s * 0.6); f.rod(0.0015, 0.0015, 0.1, 0xe8e2d2, 0, -0.05, 0) }))
    C.pivot = new THREE.Group(); C.pivot.position.set(...C.AT); C.pivot.add(m); g.add(C.pivot)
  }
  // ahead, side: how the car is pushed, in blocks a second squared (side: to the left); tilt: how steep it stands
  C.swing = (dt, ahead, side, tilt = 0) => {
    for (let left = min(dt, 0.1); left > 1e-6;) {
      const d = min(left, 0.008); left -= d
      C.vx += (-(G / LONG) * sin(C.x + tilt) - ahead / LONG * cos(C.x) - EASE * C.vx) * d; C.vz += (-(G / LONG) * sin(C.z) + side / LONG * cos(C.z) - EASE * C.vz) * d; C.x += C.vx * d; C.z += C.vz * d
      for (const [k, w] of [['x', 'vx'], ['z', 'vz']]) if (Math.abs(C[k]) > 1.05) { C[k] = Math.sign(C[k]) * 1.05; C[w] *= -0.3 } // the roof
      C.vt += (-14 * C.twist - 1.1 * C.vt - C.vz * 0.5) * d; C.twist = max(-0.9, min(0.9, C.twist + C.vt * d))
    }
  }
  C.knock = (k) => { C.vx += (Math.random() - 0.5) * 5 * k; C.vz += (Math.random() - 0.5) * 5 * k }
  C.tick = (c, dt) => {
    if (!C.pivot || dt <= 0) return; if (v === null) { v = c.v; yaw = c.yaw }
    const turn = Math.atan2(sin(c.yaw - yaw), cos(c.yaw - yaw)) / dt; const now = [(c.v - v) / dt, c.v * turn].map((a) => max(-14, min(14, a))); v = c.v; yaw = c.yaw; const k = 1 - exp(-dt * 25); pushed = pushed.map((a, i) => a + (now[i] - a) * k)
    C.swing(dt, pushed[0] * 0.8, pushed[1] * 0.8, c.tilt || 0); C.pivot.rotation.set(C.x, C.twist, C.z)
  }
  return C
})()
if (typeof module !== 'undefined') module.exports = CarCharm; else window.CarCharm = CarCharm
