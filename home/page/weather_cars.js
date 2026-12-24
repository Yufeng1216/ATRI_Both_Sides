// The roofs that move: the cars of the train, the tabby bus, the cabins of the big wheel, your own car. The city seen from above
// (weather_show.js) knows only what stands still; here is where these are just now, so that nothing falls inside them.
/* global Planet, Tabby, THREE, Train, Walk, Wheel */
'use strict'
const WeatherCars = (() => {
  const MOST = 3; const o = Planet.get('tokyo'); const far = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(9, 9, 9) // a box with nothing in it
  const M = { MOST, boxes: { value: Array.from({ length: MOST }, () => far) } } // each turns a spot of the bent world into one of its box, -1 to 1
  // [where it stands: x, z, turned], the middle of its box from there, half its size
  function * all (now) {
    for (let k = 0; k < Train.TRAINS; k++) for (let i = 0; i < 2; i++) { const p = Train.at(now, k, i); yield [[p.x, p.z, p.yaw], [0, 1.66, 0], [2.54, 1.68, 1.08]] }
    const mine = M.yours && M.yours(); if (mine) yield [mine, [0, 0.72, 0.1], [0.66, 0.66, 1.42]]
    const c = Tabby.at(now); yield [[c.x, c.z, c.yaw], [0, 1.66, 0], [1.34, 1.66, 1.9]]
    for (let k = 0; k < Wheel.N; k++) { const [x, y] = Wheel.cabin(now, k); yield [Wheel.PLACE, [x, y - 1.05, 0], [0.76, 1.02, 0.58]] }
  }
  M.yours = null // your own car (car.js): () => [x, z, turned], or null
  const spot = (at, l) => { const q = Walk.on(o, at, l); return Planet.bend(new THREE.Vector3(q.x, q.y, q.z)) }
  function box ([at, [x, y, z], half], c) {
    const [a, b, d] = [[x + 1, y, z], [x, y + 1, z], [x, y, z + 1]].map((l, i) => spot(at, l).sub(c).normalize().multiplyScalar(half[i]))
    return new THREE.Matrix4().makeBasis(a, b, d).setPosition(c).invert()
  }
  M.tick = (eye, on) => { // the nearest ones; what falls is seen some thirteen blocks round the camera
    const near = []; if (on) for (const b of all(Date.now())) { const c = spot(b[0], b[1]); const d = c.distanceTo(eye); if (d < 17) near.push([d, b, c]) }
    near.sort((a, b) => a[0] - b[0]); M.boxes.value = Array.from({ length: MOST }, (_, i) => near[i] ? box(near[i][1], near[i][2]) : far)
  }
  const v = new THREE.Vector3(); M.over = (p) => M.boxes.value.some((m) => { v.copy(p).applyMatrix4(m); return Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) < 1 }) // whether p (of the bent world) is in one
  M.GLSL = `uniform mat4 cars[${MOST}]; bool inCar(vec3 p) { for (int n = 0; n < ${MOST}; n++) { vec3 c = abs((cars[n] * vec4(p, 1.)).xyz); if (max(c.x, max(c.y, c.z)) < 1.) return true; } return false; }\n`
  return M
})()
window.WeatherCars = WeatherCars
