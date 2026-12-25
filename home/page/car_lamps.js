// The light your car throws ahead of it: two fans of rays, laid by the press (ink.js, BEAMS) on whatever really stands or lies there,
// brightest close before the car, cut off above as low beams are, and a little of it hanging in the air. Here: where the lamps are.
/* global CarModel, Ink, THREE */
'use strict'
const CarLamps = (() => {
  const L = {}; const m = new THREE.Matrix4(); const o = new THREE.Vector3(); let much = 0
  // parts: of car_model.js; on: whether they burn; night: 0…1
  L.tick = (parts, on, night, dt) => {
    much += ((on ? Math.min(1, night * 1.3) : 0) - much) * (1 - Math.exp(-dt * (on ? 9 : 5))); const b = Ink.beam; b.much = much < 0.01 ? 0 : much; if (!b.much) return
    const g = parts.group; g.updateWorldMatrix(true, false); m.multiplyMatrices(g.userData.carry, g.matrixWorld)
    CarModel.LAMPS.forEach((p, i) => b.at[i].set(...p).applyMatrix4(m)); o.set(0, 0, 0).applyMatrix4(m); b.way.set(0, 0, -1).applyMatrix4(m).sub(o).normalize(); b.up.set(0, 1, 0).applyMatrix4(m).sub(o).normalize()
  }
  L.off = () => { much = 0; Ink.beam.much = 0 }
  return L
})()
window.CarLamps = CarLamps
