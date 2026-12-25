// What is behind your car, on its screen while it goes backwards: a small picture with round corners that lies on the map, taken from
// over the number plate, the right way round for somebody who looks at the screen (as in a mirror), and on it the way the car will take
// with the wheel as it is now. Drawn only from the driver's seat and only a few times a second. Also takes the picture for car_mirrors.js.
/* global CarModel, Drive, Planet, Sky, THREE, Worlds */
'use strict'
const CarRear = (() => {
  const C = { busy: false, on: false }; const { abs, sin, cos, tan, PI } = Math
  const [SW, SH] = [512, 288]; const [X, Y, W, H, R] = [172, 14, 318, 158, 20] // where it lies on the screen; below it the map goes on, with you in it
  const EACH = 100; const HIGH = 0.66; const eye = new THREE.PerspectiveCamera(74, W / H, 0.05, 3200); const v = new THREE.Vector3(); const to = new THREE.Vector3(); const up = new THREE.Vector3(); const turn = new THREE.Quaternion(); const UP = new THREE.Vector3(0, 1, 0)
  let target = null; let glass = null; let lines = null; let edge = null; let paint = null; let drew = 0
  const DOTS = 1.6 // so many points of its picture to one of the screen
  // a sheet with round corners, its picture right across it
  C.card = (w, h, r) => {
    const [a, b] = [w / 2, h / 2]; const s = new THREE.Shape(); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5)
    const g = new THREE.ShapeGeometry(s, 8); const p = g.attributes.position; const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g
  }
  // before the car is taken round the ball (car_model.js); w, h, at: the whole screen
  C.build = (g, w, h, [x, y, z, rx, ry]) => {
    target = new THREE.WebGLRenderTarget(W * DOTS, H * DOTS, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); const t = target.texture; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1
    const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; paint = c.getContext('2d'); paint.scale(2, 2); const over = new THREE.CanvasTexture(c); over.anisotropy = 4; const k = w / SW
    const sheet = (more, lift, wider = 0) => { const m = new THREE.Mesh(C.card((W + wider * 2) * k, (H + wider * 2) * k, (R + wider) * k), new THREE.MeshBasicMaterial({ opacity: 0.92, ...more })); m.geometry.translate((X + W / 2 - SW / 2) * k, (SH / 2 - Y - H / 2) * k, lift); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); m.visible = false; g.add(m); return m }
    edge = sheet({ color: 0xffffff }, 0.0006, 2.5); glass = sheet({ map: t }, 0.0014); lines = sheet({ map: over, transparent: true, opacity: 1, depthWrite: false }, 0.0022); lines.redraw = (fn) => { paint.clearRect(0, 0, W, H); fn(paint); over.needsUpdate = true }
  }
  const show = (on) => { edge.visible = glass.visible = lines.visible = on }
  // out in the world: a spot of the car's, so far to its right and behind its middle
  C.spot = (c, right, behind, y) => { const p = Drive.beside(Planet.get('tokyo'), c, 1, right, -behind); return Planet.bend(v.set(p.x, c.y + y, p.z)) }
  // one picture from behind the car, without it and whoever sits in it
  C.shoot = (renderer, draw, scene, from, at, right, into, you) => {
    const c = C.car; const high = at[2]; from.position.copy(C.spot(c, ...at)); to.copy(C.spot(c, ...right)); up.copy(C.spot(c, at[0], at[1], high + 1)).sub(from.position).normalize()
    from.up.copy(up); from.lookAt(to); from.updateMatrixWorld(true); from.matrixWorldInverse.copy(from.matrixWorld).invert(); turn.setFromUnitVectors(UP, up)
    into.texture.encoding = renderer.outputEncoding; const were = [CarModel.group, you.group].map((g) => { const was = g.visible; g.visible = false; return [g, was] }); C.busy = true
    try { Sky.from('tokyo', turn, from.position, () => { Worlds.seen('tokyo', from); renderer.setRenderTarget(into); draw(scene, from) }) } finally { renderer.setRenderTarget(null); C.busy = false; for (const [g, was] of were) g.visible = was }
  }
  // where a corner of its tail comes to, s further back: [to the right, behind]
  const way = (steer, s, side) => { const k = tan(steer) / 2.03; const a = -k * s; const [x, z] = abs(k) < 1e-4 ? [0, s] : [-(1 - cos(k * s)) / k, sin(k * s) / k]; const w = side * Drive.WIDE * 1.04; return [x + cos(a) * w + sin(a) * Drive.LONG, z - sin(a) * w + cos(a) * Drive.LONG] }
  function guide (c) { // two thin lines that lose themselves in the distance, and one across where it gets close
    const at = (s, side) => { const q = C.spot(c, ...way(c.steer || 0, s, side), 0.03).project(eye); return q.z < 1 ? [(1 - q.x) / 2 * W, (1 - q.y) / 2 * H] : null }
    lines.redraw((x) => {
      x.lineCap = 'round'; const FAR = 2.8; const N = 28; const s = (i) => 0.1 + (FAR - 0.1) * (i / N) ** 1.3; const runs = [-1, 1].map((side) => Array.from({ length: N + 1 }, (_, i) => at(s(i), side)))
      for (const [color, wide, much] of [['28, 35, 46', 4.6, 0.35], ['255, 255, 255', 2.4, 1]]) for (const run of runs) for (let i = 0; i < N; i++) if (run[i] && run[i + 1]) { x.strokeStyle = `rgba(${color}, ${(much * (1 - (i / N) ** 1.6)).toFixed(3)})`; x.lineWidth = wide * (1 - 0.45 * i / N); x.beginPath(); x.moveTo(...run[i]); x.lineTo(...run[i + 1]); x.stroke() }
      const [a, b] = [at(0.5, -1), at(0.5, 1)]; if (a && b) { x.strokeStyle = '#ffb35c'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke() }
    })
  }
  // after each picture, with the renderer's own way to draw (ink.js). car: Car; seated: you look from the driver's seat. Tells whether it took one.
  C.draw = (renderer, draw, scene, car, seated, you) => {
    if (!glass) return false; const now = performance.now(); const c = C.car = car.at; C.on = !!c && seated && car.gear === 'R'; if (!C.on) { show(false); return false } if (now - drew < EACH || !Worlds.ready('tokyo')) return false
    drew = now; C.shoot(renderer, draw, scene, eye, [0, Drive.LONG + 0.02, HIGH], [0, Drive.LONG + 1.5, 0], target, you); guide(c); show(true); return true
  }
  return C
})()
window.CarRear = CarRear
