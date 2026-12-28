// The whale bus: it comes to the stop, she, you or both sit down on its back, and it swims
// through the sky to the next planet. It lives out in the sky (planet.js SKY).
/* global THREE, Planet, Shapes */
'use strict'
const Whale = (() => {
  const W = { ride: null }; const COME = 3.5; const FLY = 24; const GO = 4 // seconds, as in home/bus.js
  const HOVER = 7; const BELLY = 0.8 // it levels out so high above a stop before it sinks; its belly keeps clear of the ground there
  // Two benches on its back, to sit on as on any other: DECK is where the feet stand, SEAT the spot of whoever sits (people.js: the cushion is 0.2 higher), ROWS how far back
  const DECK = 1.25; const SEAT = DECK + 0.26; const ROWS = [-0.24, 0.84]; const row = (i, of) => new THREE.Vector3(0, SEAT, ROWS[of > 1 && i ? 1 : 0]).applyMatrix4(g.matrixWorld)
  let g = null; const parts = {};
  function build (scene) {
    const FIN = [0x6fb0e0, 0x3a7cba]; const GOLD = [0xd3a552, 0xf6dc98]; const CREAM = [0xe6edf6, 0xffffff]
    g = new THREE.Group(); const add = (fn, to = g) => { const o = Shapes.form(fn); to.add(o); return o }; const fat = (o) => o.traverse((m) => { if (!m.geometry) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * 1.25); if (p.getY(i) < 0) p.setY(i, p.getY(i) * 1.35) } }) // a big fat fish, that is what everybody calls it
    fat(add((f) => {
      const body = [[0, -3.1], [0.5, -2.95], [1.02, -2.55], [1.38, -1.9], [1.52, -1], [1.5, 0], [1.3, 1], [0.92, 2], [0.52, 2.8], [0.3, 3.2], [0, 3.25]]; const round = (k, c, y, tall) => f.turn(0, y, 0, Math.PI / 2, 0, 0, 1, () => f.lathe(body.map(([r, z]) => [r * k, z * (0.98 + k * 0.02)]), c, 0, 0, 0, 0, 0, 0, { scale: [1, 1, tall] }))
      round(1, 0x4b93cf, 0, 0.8); round(0.965, 0xfffaf2, -0.13, 0.76); f.egg(1.2, 0.5, 2.3, 0x5fa6dc, 0, 0.72, -0.4)
      // a spot of its skin: z along it, a round it from the middle of the belly; out: how far off the skin
      const skin = (z, a, out = 0) => { // whichever is further out there, the blue of its back or the white of its belly
        let n = 0; while (n < body.length - 2 && body[n + 1][1] < z) n++; const [[r0, z0], [r1, z1]] = [body[n], body[n + 1]]; const r = Math.max(0.01, r0 + (r1 - r0) * (z - z0) / (z1 - z0)); const x = Math.sin(a); const y = -Math.cos(a)
        const back = r / Math.hypot(x, y / 0.8); const w = r * 0.965; const h = r * 0.733; const A = (x / w) ** 2 + (y / h) ** 2; const B = 0.13 * y / h ** 2; const C = (0.13 / h) ** 2 - 1; const q = B * B - A * C; const t = Math.max(back, q > 0 ? (-B + Math.sqrt(q)) / A : 0) + out; return [x * t, y * t, z]
      }
      const chin = (a) => -2.74 + (a / 1.5) ** 2 * 0.8 // how far back the chin is there
      for (let i = -5; i <= 5; i++) { const a = i * 0.19; const from = chin(a) + 0.2; f.tube(Array.from({ length: 12 }, (_, n) => skin(from + (0.35 - Math.abs(i) * 0.09 - from) * n / 11, a, 0)), 0.02, 0xa9c8de, 0.008) } // pleats of the throat, lying in its skin
      for (const k of [1, -1]) { f.egg(0.09, 0.16, 0.15, 0x22304a, k * 1.33, 0.1, -1.88); f.ball(0.05, 0xffffff, k * 1.41, 0.17, -1.93); f.ball(0.024, 0xffffff, k * 1.42, 0.05, -1.84); f.tube([[k * 1.3, 0.3, -2.08], [k * 1.38, 0.36, -1.9], [k * 1.4, 0.3, -1.7]], 0.02, 0x356fa8); f.egg(0.05, 0.09, 0.17, 0xf6b3c1, k * 1.36, -0.13, -1.66) }
      for (let i = 0; i < 26; i++) { const a = i * 2.4; const z = -2.4 + i * 0.19; const r = 1.0 - Math.abs(z) * 0.1; if (Math.abs(Math.cos(a)) > 0.45) f.egg(0.05 + i % 3 * 0.02, 0.018, 0.06 + i % 2 * 0.03, 0xcfe8f8, Math.cos(a) * r * 1.22, 0.62 - Math.abs(Math.cos(a)) * 0.2, z, 0, 0, -Math.sign(Math.cos(a)) * 0.9) } // freckles of light
      // the saddle: a quilted deck with two benches on it, fringe, rails, flowers, a lantern in front
      f.soft(1.75, 0.16, 2.6, 0.08, CREAM, 0, 1.08, 0); f.soft(1.5, 0.2, 2.36, 0.09, [0x5aa3d8, 0x9fd4f4], 0, 1.15, 0); for (const z of ROWS) { const top = SEAT + 0.2; f.soft(1.16, top - 0.1 - DECK + 0.06, 0.4, 0.05, [0x5aa3d8, 0x9fd4f4], 0, (top - 0.1 + DECK - 0.06) / 2, z + 0.02); f.soft(1.24, 0.12, 0.48, 0.06, [0x78bce8, 0xc1e5f5], 0, top - 0.06, z); f.soft(1.24, 0.36, 0.1, 0.05, [0x5aa3d8, 0x9fd4f4], 0, top + 0.13, z + 0.29, 0.12); for (const x of [-0.35, 0, 0.35]) f.ball(0.03, 0xf6dc98, x, top + 0.16, z + 0.235) }
      for (let i = 0; i < 14; i++) for (const k of [1, -1]) { f.tube([[k * 0.86, 1.05, -1.2 + i * 0.185], [k * 1.0, 0.92, -1.2 + i * 0.185], [k * 1.06, 0.74, -1.2 + i * 0.185]], 0.035, [0xfffaf2, 0xf6b3c1, 0x78bce8][i % 3], 0.02); f.ball(0.04, GOLD, k * 1.07, 0.7, -1.2 + i * 0.185) }
      for (const k of [1, -1]) { f.tube([[k * 0.82, 1.2, -1.2], [k * 0.86, 1.84, -0.95], [k * 0.86, 1.88, 0], [k * 0.86, 1.84, 0.95], [k * 0.82, 1.2, 1.24]], 0.035, GOLD); for (const z of [-0.55, 0, 0.55]) f.rod(0.02, 0.02, 0.68, GOLD, k * 0.85, 1.54, z); for (let i = 0; i < 9; i++) f.ball(0.06, [0xffffff, 0xf6b3c1, 0x78bce8][i % 3], k * 0.88, 1.92, -0.8 + i * 0.2) }
      f.tube([[0, 1, -1.6], [0, 1.9, -1.72], [0, 2.32, -1.95], [0, 2.3, -2.2]], 0.04, GOLD); f.cone(0.2, 0.16, GOLD, 0, 2.2, -2.2); f.as('glow', () => f.ball(0.15, 0xfff0c0, 0, 2.02, -2.2)); f.rod(0.11, 0.08, 0.05, GOLD, 0, 1.86, -2.2); f.star(0.15, 0xf6dc98, 0, 2.52, -1.96)
      f.tube([[0, 1.05, -2.0], [0.02, 1.22, -2.02], [0, 1.36, -2.05]], 0.05, 0xc1e5f5, 0.02)
    }))
    for (const k of [1, -1]) { const p = parts['fin' + k] = new THREE.Group(); p.position.set(k * 1.62, -0.45, -0.7); g.add(p); add((f) => { f.egg(0.95, 0.09, 0.38, FIN, k * 0.78, -0.05, 0.28, 0, k * -0.45, k * -0.12); f.egg(0.85, 0.05, 0.3, 0xe6f2fa, k * 0.76, -0.11, 0.29, 0, k * -0.45, k * -0.12) }, p) }
    const tail = parts.tail = new THREE.Group(); tail.position.set(0, 0.05, 3); g.add(tail); add((f) => { f.egg(0.34, 0.27, 0.75, 0x4b93cf, 0, 0.02, 0.35); for (const k of [1, -1]) { f.egg(0.82, 0.085, 0.36, FIN, k * 0.66, 0.1, 1.12, 0, k * 0.5, k * 0.1); f.egg(0.4, 0.05, 0.18, 0x9fd0f0, k * 0.6, 0.17, 1.08, 0, k * 0.5, k * 0.1) } f.ring(0.36, 0.05, 0xf6b3c1, 0, 0.02, 0.05); f.ball(0.09, GOLD, 0, -0.36, 0.05) }, tail)
    scene.add(g); g.visible = false
    parts.trail = [...Array(40)].map((_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09 + i % 3 * 0.04, 0), new THREE.MeshBasicMaterial({ color: [0xfff0c0, 0xffd3e2, 0xcdeeff][i % 3], transparent: true, depthWrite: false })); m.visible = false; m.life = 0; m.v = new THREE.Vector3(); scene.add(m); return m })
  }
  function berth (key) { // where it stops on a planet, out in the sky's own numbers
    const [x, low, z, yaw] = Planet.get(key).berth; const y = low + BELLY; const at = Planet.bend(new THREE.Vector3(x, y, z)); const up = Planet.bend(new THREE.Vector3(x, y + 1, z)).sub(at).normalize()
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
  // The world sets its riders down at the other end as soon as it has left the ground: so by then it has to be in the air here
  // as well, however slow this window is just then. gone: so far off that the planet it came from is only a shape.
  W.floor = SEAT - DECK
  W.start = (d) => { const a = berth(d.from); const b = berth(d.to); W.ride = { a, b, you: d.you, her: d.her, t: 0, from: d.from, to: d.to, since: performance.now(), gone: false, far: Math.min(Planet.get(d.from).r * 2.4 + 40, a.at.distanceTo(b.at) * 0.45) } }
  // where one of the residents sits on it (residents_whale.js), one of so many; null while it is not in the air
  W.rider = (i, of) => { if (!W.ride || !W.flies) return null; const p = row(i, of); return { x: p.x, y: p.y, z: p.z, turn: g.quaternion } }
  const smooth = (k) => k * k * (3 - 2 * k); const gentle = (k) => k * k * k * (k * (6 * k - 15) + 10) // on the long way to Tokyo: just as slow at either end
  // Moves it and whoever sits on it. Returns true while they are in the air.
  W.tick = (scene, t, dt, her, you) => {
    if (!g) build(scene)
    const r = W.ride; if (!r) { g.visible = false; for (const m of parts.trail) m.visible = false; return false }
    const real = (performance.now() - r.since) / 1000; r.t = r.t < COME && real >= COME ? COME : r.t + dt + Math.max(0, Math.min(real - r.t - dt, dt * 0.3)); g.visible = true; const { a, b } = r; let flying = false
    if (r.to === 'tokyo' && (r.you || r.her) && !Worlds.ready(r.to)) {
      const hold = COME + FLY * 0.84
      if (r.t > hold) {
        const now = performance.now()
        if (!r.waiting) { r.waiting = now; Wait.say('冬京马上就好', () => W.ride === r && !Worlds.ready(r.to)) }
        if (now - r.waiting < 6000) { r.t = hold; r.since = now - hold * 1000 }
        else r.late = true
      }
    }
    if (r.t < COME) { const k = 1 - smooth(r.t / COME); place(a.at.clone().addScaledVector(a.up, k * 22).addScaledVector(a.ahead, -Math.pow(k, 1.7) * 26), a.ahead.clone().addScaledVector(a.up, -k * 0.6), a.up) } else if (r.t < COME + FLY) {
      flying = true; const u = (r.t - COME) / FLY; const k = (a.at.distanceTo(b.at) > 900 ? gentle : smooth)(u); const over = (o) => ({ ...o, at: o.at.clone().addScaledVector(o.up, HOVER) })
      const path = r.path || (r.path = W.route(over(a), over(b))); const off = 1 - smooth(Math.min(1, u / 0.25)); const on = smooth(Math.max(0, (u - 0.68) / 0.32)) // how far it is still down at one stop, already down at the other
      const up = a.up.clone().lerp(b.up, k); if (up.length() < 0.2) up.add(new THREE.Vector3(0.3, 0.3, 0)); const p = path.getPoint(k); p.addScaledVector(up, Math.sin(t * 1.4) * 0.12 * (1 - off) * (1 - on)).addScaledVector(a.up, -HOVER * off).addScaledVector(b.up, -HOVER * on)
      const level = smooth(Math.min(1, Math.max(0, (u - 0.5) / 0.3))); const nose = path.getTangent(Math.min(0.999, Math.max(0.001, k))).normalize().lerp(a.ahead, off).lerp(b.ahead, level); if (nose.length() < 0.2) nose.copy(b.ahead) // level well before it touches down
      place(p, nose, up.normalize()); if (!r.gone) r.gone = p.distanceTo(a.at) > r.far
    } else if (r.t < COME + FLY + GO) { const k = Math.pow((r.t - COME - FLY) / GO, 2); place(b.at.clone().addScaledVector(b.up, k * 26).addScaledVector(b.ahead, k * 34), b.ahead.clone().addScaledVector(b.up, k * 0.8), b.up) } else { W.ride = null; return false }
    const beat = Math.sin(t * 2.2); parts.fin1.rotation.z = beat * 0.35; parts['fin-1'].rotation.z = -beat * 0.35; parts.tail.rotation.x = Math.sin(t * 2.2 - 0.8) * 0.28
    g.updateMatrixWorld(true); W.flies = flying
    if (flying) {
      for (const [who, on, i] of [[her, r.her, 0], [you, r.you, 1]]) if (on) who.riding = { pos: row(i, r.her && r.you ? 2 : 1), turn: g.quaternion }
      const m = parts.trail.find((q) => q.life <= 0); if (m) { m.life = 1; m.position.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 1.4, 3.6).applyMatrix4(g.matrixWorld); m.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5) }
    } else her.riding = you.riding = null
    for (const m of parts.trail) { m.life -= dt * 0.5; m.visible = m.life > 0; m.position.addScaledVector(m.v, dt); m.material.opacity = Math.max(0, m.life); m.scale.setScalar(0.4 + m.life); m.updateMatrixWorld(true) }
    return flying
  }
  return W
})()
window.Whale = Whale
