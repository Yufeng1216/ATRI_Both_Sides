// The whale bus: it comes to the stop, she, you or both sit down on its back, and it swims
// through the sky to the next planet. It lives out in the sky (planet.js SKY).
/* global THREE, Planet, Shapes */
'use strict'
const Whale = (() => {
  const W = { ride: null }; const COME = 3.5; const FLY = 14; const GO = 4 // seconds, as in home/bus.js
  let g = null; const parts = {};
  function build (scene) {
    const SKIN = [0x8fc4ea, 0x3f86c4]; const FIN = [0x6fb0e0, 0x3a7cba]; const GOLD = [0xd3a552, 0xf6dc98]; const CREAM = [0xe6edf6, 0xffffff]
    g = new THREE.Group(); const add = (fn, to = g) => { const o = Shapes.form(fn); to.add(o); return o }
    add((f) => {
      const body = [[0, -3.1], [0.5, -2.95], [1.02, -2.55], [1.38, -1.9], [1.52, -1], [1.5, 0], [1.3, 1], [0.92, 2], [0.52, 2.8], [0.3, 3.2], [0, 3.25]]; const round = (k, c, y, tall) => f.turn(0, y, 0, Math.PI / 2, 0, 0, 1, () => f.lathe(body.map(([r, z]) => [r * k, z * (0.98 + k * 0.02)]), c, 0, 0, 0, 0, 0, 0, { scale: [1, 1, tall] }))
      round(1, 0x4b93cf, 0, 0.8); round(0.965, 0xfffaf2, -0.13, 0.76); f.egg(1.2, 0.5, 2.3, 0x5fa6dc, 0, 0.72, -0.4)
      for (let i = -4; i <= 4; i++) f.tube([[i * 0.12, -0.62 + Math.abs(i) * 0.02, -2.86], [i * 0.24, -1.12 + Math.abs(i) * 0.05, -2], [i * 0.28, -1.29 + Math.abs(i) * 0.07, -1], [i * 0.25, -1.24 + Math.abs(i) * 0.06, 0.1]], 0.022, 0xb9d3e6, 0.01) // pleats of the throat
      f.tube([[-1.27, -0.18, -1.95], [-0.9, -0.42, -2.6], [0, -0.5, -3.02], [0.9, -0.42, -2.6], [1.27, -0.18, -1.95]], 0.03, 0x356fa8) // a smile
      for (const k of [1, -1]) { f.egg(0.09, 0.16, 0.15, 0x22304a, k * 1.33, 0.1, -1.88); f.ball(0.05, 0xffffff, k * 1.41, 0.17, -1.93); f.ball(0.024, 0xffffff, k * 1.42, 0.05, -1.84); f.tube([[k * 1.3, 0.3, -2.08], [k * 1.38, 0.36, -1.9], [k * 1.4, 0.3, -1.7]], 0.02, 0x356fa8); f.egg(0.05, 0.09, 0.17, 0xf6b3c1, k * 1.36, -0.13, -1.66) }
      for (let i = 0; i < 26; i++) { const a = i * 2.4; const z = -2.4 + i * 0.19; const r = 1.0 - Math.abs(z) * 0.1; if (Math.abs(Math.cos(a)) > 0.45) f.egg(0.05 + i % 3 * 0.02, 0.018, 0.06 + i % 2 * 0.03, 0xcfe8f8, Math.cos(a) * r * 1.22, 0.62 - Math.abs(Math.cos(a)) * 0.2, z, 0, 0, -Math.sign(Math.cos(a)) * 0.9) } // freckles of light
      // the saddle: a quilted seat for two, fringe, rails, flowers, a lantern in front
      f.soft(1.75, 0.16, 2.6, 0.08, CREAM, 0, 1.08, 0); f.soft(1.5, 0.2, 2.36, 0.09, [0x5aa3d8, 0x9fd4f4], 0, 1.15, 0); for (const z of [-0.5, 0.55]) { f.soft(1.2, 0.12, 0.78, 0.06, [0x78bce8, 0xc1e5f5], 0, 1.25, z); for (const x of [-0.35, 0, 0.35]) f.ball(0.03, 0xf6dc98, x, 1.31, z) } f.soft(1.3, 0.5, 0.14, 0.07, [0x5aa3d8, 0x9fd4f4], 0, 1.45, 1.12, 0.15)
      for (let i = 0; i < 14; i++) for (const k of [1, -1]) { f.tube([[k * 0.86, 1.05, -1.2 + i * 0.185], [k * 1.0, 0.92, -1.2 + i * 0.185], [k * 1.06, 0.74, -1.2 + i * 0.185]], 0.035, [0xfffaf2, 0xf6b3c1, 0x78bce8][i % 3], 0.02); f.ball(0.04, GOLD, k * 1.07, 0.7, -1.2 + i * 0.185) }
      for (const k of [1, -1]) { f.tube([[k * 0.82, 1.2, -1.2], [k * 0.86, 1.62, -0.9], [k * 0.86, 1.64, 0], [k * 0.86, 1.62, 0.9], [k * 0.82, 1.2, 1.2]], 0.035, GOLD); for (const z of [-0.55, 0, 0.55]) f.rod(0.02, 0.02, 0.44, GOLD, k * 0.85, 1.42, z); for (let i = 0; i < 9; i++) f.ball(0.06, [0xffffff, 0xf6b3c1, 0x78bce8][i % 3], k * 0.88, 1.68, -0.8 + i * 0.2) }
      f.tube([[0, 1, -1.6], [0, 1.9, -1.72], [0, 2.32, -1.95], [0, 2.3, -2.2]], 0.04, GOLD); f.cone(0.2, 0.16, GOLD, 0, 2.2, -2.2); f.as('glow', () => f.ball(0.15, 0xfff0c0, 0, 2.02, -2.2)); f.rod(0.11, 0.08, 0.05, GOLD, 0, 1.86, -2.2); f.star(0.15, 0xf6dc98, 0, 2.52, -1.96)
      f.tube([[0, 1.05, -2.0], [0.02, 1.22, -2.02], [0, 1.36, -2.05]], 0.05, 0xc1e5f5, 0.02)
    })
    for (const k of [1, -1]) { const p = parts['fin' + k] = new THREE.Group(); p.position.set(k * 1.32, -0.4, -0.7); g.add(p); add((f) => { f.egg(0.95, 0.09, 0.38, FIN, k * 0.78, -0.05, 0.28, 0, k * -0.45, k * -0.12); f.egg(0.85, 0.05, 0.3, 0xe6f2fa, k * 0.76, -0.11, 0.29, 0, k * -0.45, k * -0.12) }, p) }
    const tail = parts.tail = new THREE.Group(); tail.position.set(0, 0.05, 3); g.add(tail); add((f) => { f.egg(0.34, 0.27, 0.75, 0x4b93cf, 0, 0.02, 0.35); for (const k of [1, -1]) { f.egg(0.82, 0.085, 0.36, FIN, k * 0.66, 0.1, 1.12, 0, k * 0.5, k * 0.1); f.egg(0.4, 0.05, 0.18, 0x9fd0f0, k * 0.6, 0.17, 1.08, 0, k * 0.5, k * 0.1) } f.ring(0.36, 0.05, 0xf6b3c1, 0, 0.02, 0.05); f.ball(0.09, GOLD, 0, -0.36, 0.05) }, tail)
    scene.add(g); g.visible = false
    parts.trail = [...Array(40)].map((_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09 + i % 3 * 0.04, 0), new THREE.MeshBasicMaterial({ color: [0xfff0c0, 0xffd3e2, 0xcdeeff][i % 3], transparent: true, depthWrite: false })); m.visible = false; m.life = 0; m.v = new THREE.Vector3(); scene.add(m); return m })
  }
  function berth (key) { // where it stops on a planet, out in the sky's own numbers
    const [x, y, z, yaw] = Planet.get(key).berth; const at = Planet.bend(new THREE.Vector3(x, y, z)); const up = Planet.bend(new THREE.Vector3(x, y + 1, z)).sub(at).normalize()
    const ahead = Planet.bend(new THREE.Vector3(x - Math.sin(yaw + Math.PI / 2), y, z - Math.cos(yaw + Math.PI / 2))).sub(at).normalize()
    return { at, up, ahead }
  }
  function place (pos, ahead, up) {
    const z = ahead.clone().negate().normalize(); const x = up.clone().cross(z).normalize(); const y = z.clone().cross(x)
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.copy(pos); g.position.x += Planet.SKY; W.up = y
  }
  // Its way from one berth to another: up and ahead, down from above; round whatever planet is between.
  W.route = (a, b) => {
    const far = a.at.distanceTo(b.at) * 0.42; const [c, d] = [a.at.clone().addScaledVector(a.up, far * 0.75).addScaledVector(a.ahead, far * 0.8), b.at.clone().addScaledVector(b.up, far * 0.75).addScaledVector(b.ahead, -far * 0.8)]
    let path; const mid = new THREE.Vector3(); const off = new THREE.Vector3()
    for (let n = 0; n < 60; n++) {
      path = new THREE.CubicBezierCurve3(a.at, c, d, b.at); let worst = 0; let where = 0.5
      for (let i = 4; i < 97; i++) { const p = path.getPoint(i / 100); for (const o of Planet.LIST) { mid.set(...o.space); const near = Math.min(p.distanceTo(a.at), p.distanceTo(b.at)); const lack = o.r + Math.min(14, near * 0.6) - p.distanceTo(mid); if (lack > worst) { worst = lack; where = i / 100; off.copy(p).sub(mid).normalize() } } }
      if (!worst) break
      const push = Math.max(1.5, worst) * 0.9; c.addScaledVector(off, push * (1 - where) * 2); d.addScaledVector(off, push * where * 2)
    }
    return path
  }
  W.start = (d) => { W.ride = { a: berth(d.from), b: berth(d.to), you: d.you, her: d.her, t: 0, to: d.to } }
  const smooth = (k) => k * k * (3 - 2 * k)
  // Moves it and whoever sits on it. Returns true while they are in the air.
  W.tick = (scene, t, dt, her, you) => {
    if (!g) build(scene)
    const r = W.ride; if (!r) { g.visible = false; for (const m of parts.trail) m.visible = false; return false }
    r.t += dt; g.visible = true; const { a, b } = r; let flying = false
    if (r.t < COME) { const k = 1 - smooth(r.t / COME); place(a.at.clone().addScaledVector(a.up, k * 22).addScaledVector(a.ahead, -k * 26), a.ahead.clone().addScaledVector(a.up, -k * 0.6), a.up) } else if (r.t < COME + FLY) {
      flying = true; const k = smooth((r.t - COME) / FLY)
      const path = r.path || (r.path = W.route(a, b))
      const up = a.up.clone().lerp(b.up, k); if (up.length() < 0.2) up.add(new THREE.Vector3(0.3, 0.3, 0)); const p = path.getPoint(k); p.addScaledVector(up, Math.sin(t * 1.4) * 0.12)
      place(p, path.getTangent(Math.min(0.999, Math.max(0.001, k))), up.normalize())
    } else if (r.t < COME + FLY + GO) { const k = Math.pow((r.t - COME - FLY) / GO, 2); place(b.at.clone().addScaledVector(b.up, k * 26).addScaledVector(b.ahead, k * 34), b.ahead.clone().addScaledVector(b.up, k * 0.8), b.up) } else { W.ride = null; return false }
    const beat = Math.sin(t * 2.2); parts.fin1.rotation.z = beat * 0.35; parts['fin-1'].rotation.z = -beat * 0.35; parts.tail.rotation.x = Math.sin(t * 2.2 - 0.8) * 0.28
    g.updateMatrixWorld(true)
    if (flying) {
      for (const [who, on, z] of [[her, r.her, r.you ? -0.45 : -0.1], [you, r.you, r.her ? 0.6 : -0.1]]) if (on) who.riding = { pos: new THREE.Vector3(0, 1.02, z).applyMatrix4(g.matrixWorld), turn: g.quaternion }
      const m = parts.trail.find((q) => q.life <= 0); if (m) { m.life = 1; m.position.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.4, 3.6).applyMatrix4(g.matrixWorld); m.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5) }
    } else her.riding = you.riding = null
    for (const m of parts.trail) { m.life -= dt * 0.5; m.visible = m.life > 0; m.position.addScaledVector(m.v, dt); m.material.opacity = Math.max(0, m.life); m.scale.setScalar(0.4 + m.life); m.updateMatrixWorld(true) }
    return flying
  }
  return W
})()
window.Whale = Whale
