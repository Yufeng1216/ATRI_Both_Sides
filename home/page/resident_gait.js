// How the residents walk: like people, not like dolls. The knee gives a little under the weight, bends well while the leg swings
// through, the heel comes down first and the toes push off last; hips and shoulders turn against each other. The length of a step
// goes with the pace, so that the feet do not slide. (people.js moves everybody else, with simple swings.)
'use strict'
window.ResidentGait = (() => {
  const RAD = Math.PI / 180
  // over one double step, from this heel's touch to its next; [when, degrees]
  const HIP = [[0, 27], [0.1, 24], [0.3, 6], [0.5, -11], [0.6, -7], [0.72, 14], [0.86, 30], [1, 27]]
  const KNEE = [[0, 4], [0.14, 17], [0.3, 7], [0.42, 6], [0.52, 17], [0.62, 42], [0.72, 62], [0.82, 44], [0.93, 9], [1, 4]]
  const SOLE = [[0, 17], [0.09, 0], [0.38, 0], [0.5, -16], [0.62, -50], [0.74, -34], [0.88, 2], [1, 17]] // against the ground, toes up
  const at = (list, p) => { p -= Math.floor(p); let i = 1; while (list[i][0] < p) i++; const [a, b] = [list[i - 1], list[i]]; const k = (p - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k) }
  // after the pose: who, their bones, seconds
  const walk = (who, b, t) => {
    const g = who.gait || (who.gait = { p: 0, t }); const dt = Math.min(0.1, Math.max(0, t - g.t)); g.t = t
    const v = who.speed * 4.3 * (who.size || 1); const on = who.pose ? 0 : Math.min(1, Math.max(0, (v - 0.12) / 0.6)); if (!on) return 0
    const run = Math.min(1, Math.max(0, (v - 2.4) / 1.6)); const wide = Math.min(1.25, 0.62 + 0.26 * v); g.p = (g.p + dt * v / (0.72 + 0.42 * v)) % 1
    const thigh = b.rightLowerLeg.position.length(); const shin = b.rightFoot.position.length(); let reach = 0; const lean = -0.03 * on - 0.1 * run
    for (const [side, p] of [['right', g.p], ['left', g.p + 0.5]]) {
      const hip = at(HIP, p) * wide * (1 + 0.25 * run) * RAD * on; const bend = at(KNEE, p) * (0.75 + 0.25 * wide) * (1 + 0.45 * run) * RAD * on; const sole = at(SOLE, p) * wide * RAD * on
      b[side + 'UpperLeg'].rotation.set(hip, 0, 0); b[side + 'LowerLeg'].rotation.set(-bend, 0, 0); b[side + 'Foot'].rotation.set(Math.max(-0.6, Math.min(0.5, sole - hip - lean + bend)), 0, 0)
      reach = Math.max(reach, thigh * Math.cos(hip + lean) + shin * Math.cos(hip + lean - bend) + 0.11 * Math.max(0, Math.sin(-sole))) // the heel is up, the toes are still down
    }
    const s = Math.cos(g.p * 2 * Math.PI) * on // the right leg before: 1
    b.hips.position.y = who.rest.y - (thigh + shin - reach) + 0.03 * run * Math.abs(Math.sin(g.p * 2 * Math.PI)); b.hips.rotation.set(lean, 0.09 * s * wide, 0.035 * Math.sin(g.p * 2 * Math.PI) * on)
    b.spine.rotation.set(0.01, -0.13 * s * wide, -0.03 * Math.sin(g.p * 2 * Math.PI) * on)
    return { s: s * wide, run }
  }
  walk.sole = (p) => at(SOLE, p) * RAD // (her_body.js)
  return walk
})()
