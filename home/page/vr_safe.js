// What keeps you from coming too close with a headset on: your head does not go through a wall unseen (it grows dark, and light again as you lean
// back), and your feet stop before somebody instead of walking into their face.
/* global THREE, Planet, Walk, Residents */
'use strict'
window.VrSafe = (() => {
  const S = {}; const back = new THREE.Quaternion(); const v = new THREE.Vector3(); const FROM = 1.05; const TO = 0.72 // blocks: from here on slower, no nearer than this
  const people = () => { const all = []; const her = window.homePeople && window.homePeople[0]; if (her && her.placed && her.group.visible) all.push(her.group.position); for (const p of Object.values(Residents.all)) if (p.who && p.who.group.visible) all.push(p.who.group.position); return all }

  // the left stick, less what of it leads into somebody. at: your eyes in the world, turn: how the ground lies there, yaw: where you look
  S.step = (x, y, at, turn, yaw) => {
    if (Math.hypot(x, y) < 0.15) return [x, y]; back.copy(turn).invert(); const s = Math.sin(yaw); const c = Math.cos(yaw)
    for (const p of people()) {
      Planet.bend(v.copy(p)).sub(at).applyQuaternion(back); if (v.y > 1 || v.y < -3) continue; const far = Math.hypot(v.x, v.z); if (far > FROM || far < 0.05) continue
      const rx = (v.x * c - v.z * s) / far; const ry = (v.x * s + v.z * c) / far // on the stick: which way they are
      const into = x * rx + y * ry; if (into <= 0) continue; const less = into * Math.min(1, (FROM - far) / (FROM - TO)); x -= rx * less; y -= ry * less
    } return [x, y]
  }

  // 0..1: how dark it is, with your head at `eye` while your feet stand at `who` (on the map)
  let dark = 0
  S.wall = (dt, here, eye, feet, who) => { // feet: your eyes if you stood upright; whatever lies between there and your head counts
    const o = Planet.get(here); const n = Math.ceil(eye.distanceTo(feet) / 0.15); let shut = false
    for (let i = 1; i <= n && !shut; i++) {
      v.copy(feet).lerp(eye, i / n); v.set(v.x - o.space[0], v.y - o.space[1], v.z - o.space[2]).normalize(); const w = [v.x, v.y, v.z]; const roof = Walk.roof(o, who, w)
      if (roof) shut = roof.shut(w, who.y) >= 4; else { const k = Walk.at(o, w); shut = k === 255 || Walk.high(k) > who.y + 1.3 }
    }
    dark += ((shut ? 1 : 0) - dark) * (1 - Math.exp(-dt * (shut ? 16 : 6))); return dark
  }
  S.clear = () => { dark = 0; return 0 }
  return S
})()
