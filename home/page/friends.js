// Who lives on the story planets (../npcs.json): how they look. Each has a head and two arms
// that stories.js moves while they talk; all look to -z.
/* global THREE, Shapes */
'use strict'
window.Friends = (() => {
  const GOLD = 0xf2c75c
  // body(form), then parts that move: { x, y, z, draw(form) }
  function make (tall, body, parts) {
    const g = new THREE.Group(); g.add(Shapes.form(body)); g.tall = tall; g.parts = {}
    for (const [name, p] of Object.entries(parts)) { const j = Shapes.form(p.draw); j.position.set(p.x || 0, p.y, p.z || 0); g.add(j); g.parts[name] = j }
    return g
  }

  const prince = () => make(1.8, (f) => {
    const coat = [0x3f7f74, 0x7fc0a4]; f.shade(0.42)
    for (const k of [1, -1]) { f.lathe([[0.085, 0], [0.1, 0.06], [0.085, 0.34], [0.105, 0.36], [0, 0.36]], [0x5a3a28, 0x8a5c3f], k * 0.11, 0, 0); f.egg(0.085, 0.055, 0.14, 0x5a3a28, k * 0.11, 0.05, -0.06); f.lathe([[0.08, 0.34], [0.11, 0.62], [0, 0.66]], [0xe9e2d0, 0xfffaf0], k * 0.1, 0, 0) }
    f.lathe([[0.36, 0.5], [0.355, 0.56], [0.25, 0.85], [0.2, 1.05], [0.17, 1.17], [0, 1.2]], coat, 0, 0, 0); f.ring(0.355, 0.016, GOLD, 0, 0.54, 0, Math.PI / 2); f.lathe([[0.235, 0.86], [0.245, 0.9], [0.22, 0.94]], GOLD, 0, 0, 0); f.soft(0.09, 0.07, 0.03, 0.01, 0xfff0b0, 0, 0.9, -0.235)
    for (let i = 0; i < 4; i++) for (const k of [1, -1]) f.ball(0.018, GOLD, k * 0.055, 0.66 + i * 0.13, -0.315 + i * 0.03); for (const k of [1, -1]) { f.egg(0.1, 0.045, 0.1, GOLD, k * 0.2, 1.12, 0); for (let i = 0; i < 5; i++) f.rod(0.008, 0.008, 0.07, 0xf9dd8a, k * (0.2 + Math.cos(i * 0.7) * 0.07), 1.07, -0.09 + i * 0.045); f.star(0.05, 0xfff0b0, k * 0.2, 1.17, 0, -Math.PI / 2) }
  }, {
    arm1: { x: 0.24, y: 1.1, draw: (f) => sleeve(f) },
    'arm-1': { x: -0.24, y: 1.1, draw: (f) => sleeve(f) },
    scarf: { x: 0, y: 1.17, draw: (f) => { f.lathe([[0.13, -0.05], [0.19, -0.02], [0.19, 0.05], [0.12, 0.08]], [0xe0a83a, 0xffe08a], 0, 0, 0) } },
    tail: { x: 0.1, y: 1.17, z: 0.14, draw: (f) => { f.tube([[0, 0, 0], [0.05, 0, 0.3], [0.02, 0.06, 0.62], [0.08, 0.03, 0.95], [0.06, 0.1, 1.2]], 0.06, [0xe0a83a, 0xffe08a], 0.085); for (let i = -1; i < 2; i++) f.tube([[0.06 + i * 0.04, 0.1, 1.2], [0.07 + i * 0.05, 0.1, 1.34]], 0.012, 0xffe9a8) } },
    head: { y: 1.2, draw: (f) => {
      const skin = [0xf7d3c0, 0xffe9dc]; f.egg(0.235, 0.24, 0.225, skin, 0, 0.23, 0); for (const k of [1, -1]) { f.egg(0.035, 0.055, 0.04, 0xf7d3c0, k * 0.235, 0.21, 0); f.egg(0.034, 0.05, 0.015, 0x2f4a72, k * 0.09, 0.225, -0.214); f.ball(0.012, 0xffffff, k * 0.09 + 0.012, 0.245, -0.228); f.egg(0.04, 0.02, 0.01, 0xf5aea6, k * 0.135, 0.145, -0.19); f.soft(0.06, 0.012, 0.012, 0.005, 0xc99536, k * 0.09, 0.3, -0.212, 0, 0, k * -0.15) } f.ball(0.02, 0xf5c4b2, 0, 0.18, -0.23); f.tube([[-0.035, 0.115, -0.198], [0, 0.103, -0.204], [0.035, 0.115, -0.198]], 0.008, 0xc7705f)
      for (let i = 0; i < 46; i++) { const a = i * 2.39996; const y = 1 - i / 46 * 1.05; const r = Math.sqrt(1 - Math.min(1, y * y)); const x = Math.cos(a) * r; const z = Math.sin(a) * r; if (z < -0.25 && y < 0.5) continue; f.turn(x * 0.215, 0.25 + y * 0.215, z * 0.21, z * 0.9, 0, -x * 0.9, 1, () => f.egg(0.075, 0.1, 0.075, i % 3 ? [0xe3b045, 0xffe38f] : [0xd99f36, 0xf9d674], 0, 0.02, 0)) } f.tube([[0, 0.45, 0], [0.03, 0.56, -0.02], [0.1, 0.58, -0.04]], 0.025, 0xffe38f, 0.006)
    } }
  })
  const sleeve = (f) => { f.lathe([[0.05, -0.42], [0.085, -0.4], [0.075, -0.2], [0.09, -0.02], [0, 0.03]], [0x3f7f74, 0x7fc0a4], 0, 0, 0); f.lathe([[0.06, -0.43], [0.095, -0.4], [0.09, -0.35]], 0xffffff, 0, 0, 0); f.egg(0.05, 0.065, 0.045, 0xffe0d0, 0, -0.47, 0) }

  const sponge = () => make(1.65, (f) => {
    f.shade(0.5); for (const k of [1, -1]) { f.rod(0.035, 0.035, 0.34, 0xf7dd52, k * 0.17, 0.28, 0); f.rod(0.045, 0.045, 0.13, 0xffffff, k * 0.17, 0.15, 0); f.ring(0.046, 0.008, 0x5a8fd6, k * 0.17, 0.19, 0, Math.PI / 2); f.ring(0.046, 0.008, 0xe2564c, k * 0.17, 0.165, 0, Math.PI / 2); f.egg(0.075, 0.05, 0.085, 0x26262b, k * 0.17, 0.05, 0.02); f.egg(0.095, 0.065, 0.1, 0x26262b, k * 0.17, 0.06, -0.12); f.rod(0.06, 0.045, 0.12, [0x8a5a30, 0xb97b43], k * 0.17, 0.44, 0) }
  }, {
    arm1: { x: 0.45, y: 0.92, draw: (f) => stick(f) },
    'arm-1': { x: -0.45, y: 0.92, draw: (f) => stick(f) },
    head: { y: 0.42, draw: (f) => {
      // the body: a sponge with wavy edges, wider at the top
      const wave = (y0, w0, w1, h, d, c, r) => { const g = new THREE.BoxGeometry(1, 1, 1, 40, 40, 8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i); let y = p.getY(i); const z = p.getZ(i); const w = w0 + (w1 - w0) * (y + 0.5); const ex = Math.abs(x) * 2; const ey = Math.abs(y) * 2; const rx = r * Math.sin((y + 0.5) * Math.PI * 10) * Math.pow(ex, 6); const ry = r * Math.sin((x + 0.5) * Math.PI * 9) * Math.pow(ey, 6); const thin = 1 - 0.18 * Math.pow(Math.max(ex, ey), 8); p.setXYZ(i, x * w + Math.sign(x) * rx, y0 + (y + 0.5) * h + Math.sign(y) * ry, z * d * thin) } g.computeVertexNormals(); f.add(g, c) }
      wave(0.24, 0.8, 0.9, 0.86, 0.36, [0xf0cd3c, 0xfff07a], 0.022); f.soft(0.8, 0.2, 0.35, 0.05, [0x8a5a30, 0xb97b43], 0, 0.1, 0); f.soft(0.82, 0.11, 0.36, 0.03, 0xffffff, 0, 0.235, 0); for (const x of [-0.29, -0.12, 0.12, 0.29]) f.soft(0.11, 0.035, 0.01, 0.005, 0x2a2024, x, 0.13, -0.178)
      for (const k of [1, -1]) f.plate([[0, 0], [k * 0.15, 0.02], [k * 0.12, -0.07], [k * 0.02, -0.06]], 0.02, 0xffffff, 0.0, 0.295, -0.2, 0, 0, 0, 0.004); f.plate([[-0.035, 0.03], [0.035, 0.03], [0.022, -0.02], [0.05, -0.13], [0, -0.18], [-0.05, -0.13], [-0.022, -0.02]], 0.02, 0xe03c3c, 0, 0.26, -0.215, 0, 0, 0, 0.004)
      for (const [x, y, r] of [[-0.31, 0.98, 0.05], [0.33, 0.96, 0.036], [-0.36, 0.52, 0.036], [0.34, 0.45, 0.055], [-0.27, 0.41, 0.028], [0.24, 1.02, 0.024], [-0.05, 1.03, 0.03], [0.37, 0.72, 0.026], [-0.39, 0.76, 0.028]]) for (const z of [-0.176, 0.176]) f.egg(r, r * 0.88, 0.012, 0xc7a52a, x, y, z)
      for (const k of [1, -1]) { f.egg(0.135, 0.14, 0.05, 0xffffff, k * 0.13, 0.8, -0.165); f.egg(0.066, 0.068, 0.02, 0x4fb1e6, k * 0.105, 0.8, -0.208); f.egg(0.034, 0.036, 0.014, 0x17171c, k * 0.103, 0.8, -0.224); f.ball(0.012, 0xffffff, k * 0.103 + 0.02, 0.825, -0.235); for (let i = -1; i < 2; i++) f.turn(k * 0.13, 0.8, -0.17, 0, 0, -i * 0.42, 1, () => f.soft(0.02, 0.07, 0.02, 0.008, 0x17171c, 0, 0.17, 0)); f.egg(0.07, 0.055, 0.025, [0xf0c23a, 0xffdf66], k * 0.29, 0.59, -0.17); for (let i = 0; i < 3; i++) f.ball(0.009, 0xc9663a, k * 0.29 + Math.cos(i * 2.1) * 0.025, 0.605 + Math.sin(i * 2.1) * 0.02, -0.196) }
      f.tube([[0, 0.7, -0.18], [0, 0.72, -0.27], [0, 0.715, -0.34]], 0.034, 0xf7dd52, 0.036); f.ball(0.036, 0xf9e56a, 0, 0.715, -0.345); f.plate([[-0.24, 0.62], [-0.15, 0.545], [0, 0.515], [0.15, 0.545], [0.24, 0.62], [0.15, 0.46], [0, 0.4], [-0.15, 0.46]], 0.012, 0x7c1f2a, 0, 0, -0.18, 0, 0, 0, 0.004); f.egg(0.085, 0.032, 0.008, 0xf07a86, 0, 0.44, -0.19); for (const k of [1, -1]) f.soft(0.062, 0.07, 0.012, 0.008, 0xffffff, k * 0.042, 0.5, -0.194)
    } }
  })
  const stick = (f) => { f.lathe([[0.055, -0.1], [0.095, -0.08], [0.085, 0.02], [0, 0.06]], 0xffffff, 0, 0, 0); f.tube([[0, -0.08, 0], [0.01, -0.25, 0], [0, -0.42, -0.02]], 0.028, 0xf7dd52); f.egg(0.045, 0.05, 0.035, 0xf9e56a, 0, -0.45, -0.02); for (let i = -1; i < 2; i++) f.egg(0.014, 0.035, 0.014, 0xf9e56a, i * 0.025, -0.5, -0.025, 0, 0, i * 0.3) }

  const droid = () => make(1.55, (f) => {
    const white = [0xd9dde2, 0xffffff]; const blue = [0x2f62ad, 0x5a90d8]; const steel = [0x8d97a4, 0xc7cfd8]; f.shade(0.55); f.lathe([[0.27, 0.36], [0.31, 0.4], [0.315, 1.04], [0.29, 1.09], [0, 1.09]], white, 0, 0, 0); f.lathe([[0, 0.28], [0.2, 0.28], [0.27, 0.36]], steel, 0, 0, 0)
    const panel = (a, y, w, h, c) => f.turn(Math.sin(a) * -0.312, y, Math.cos(a) * -0.312, 0, a, 0, 1, () => f.soft(w, h, 0.03, 0.012, c, 0, 0, 0)); for (const a of [-0.2, 0.2]) { panel(a, 0.95, 0.1, 0.09, blue); panel(a, 0.62, 0.1, 0.32, white); panel(a, 0.62, 0.07, 0.26, steel) } panel(0, 0.82, 0.2, 0.05, blue); panel(0, 0.44, 0.24, 0.05, blue); for (let i = 0; i < 4; i++) panel(0.62, 0.55 + i * 0.09, 0.14, 0.035, i % 2 ? steel : blue); for (let i = 0; i < 7; i++) panel(1.5 + i * 0.55, 0.7, 0.17, 0.5, i % 2 ? white : [0xc3cad3, 0xe9edf1]); f.as('glow', () => { f.ball(0.018, 0xff5a4a, -0.13, 0.76, -0.3); f.ball(0.018, 0x7af0c0, -0.09, 0.76, -0.31) })
    for (const k of [1, -1]) { f.soft(0.12, 0.3, 0.3, 0.05, white, k * 0.39, 0.93, 0); f.rod(0.1, 0.1, 0.14, blue, k * 0.4, 0.95, 0, 0, 0, Math.PI / 2); f.soft(0.1, 0.62, 0.17, 0.04, white, k * 0.4, 0.55, 0.02); f.soft(0.03, 0.4, 0.08, 0.01, blue, k * 0.455, 0.58, 0.02); f.plate([[-0.24, 0], [0.24, 0], [0.16, 0.2], [-0.12, 0.2]], 0.16, white, k * 0.4, 0.06, 0.02, 0, Math.PI / 2, 0); f.soft(0.12, 0.08, 0.42, 0.03, 0x4a525e, k * 0.4, 0.04, 0.02); f.tube([[k * 0.33, 0.4, 0.12], [k * 0.42, 0.28, 0.2], [k * 0.4, 0.15, 0.2]], 0.016, 0x4a525e) } f.soft(0.12, 0.3, 0.12, 0.03, steel, 0, 0.25, -0.12); f.plate([[-0.2, 0], [0.18, 0], [0.1, 0.14], [-0.1, 0.14]], 0.18, white, 0, 0.05, -0.18, 0, Math.PI / 2, 0)
  }, {
    head: { y: 1.11, draw: (f) => {
      const silver = [0xaab4c0, 0xeef2f6]; const blue = 0x3f74c4; f.dome(0.31, silver, 0, 0.03, 0); f.lathe([[0.31, 0], [0.325, 0.01], [0.325, 0.045], [0.31, 0.055]], 0x8d97a4, 0, 0, 0);
      for (let i = 0; i < 8; i++) if (i) f.turn(0, 0, 0, 0, i * 0.785, 0, 1, () => { f.soft(0.15, 0.07, 0.03, 0.012, blue, 0, 0.1, -0.3, 0.3); f.soft(0.08, 0.06, 0.03, 0.012, i % 2 ? blue : 0xffffff, 0, 0.21, -0.245, 0.85) }); f.soft(0.17, 0.15, 0.12, 0.03, blue, 0, 0.18, -0.25, 0.25); f.ball(0.062, 0x12151b, 0, 0.19, -0.31); f.ring(0.062, 0.012, 0xc7cfd8, 0, 0.19, -0.325); f.as('glow', () => { f.ball(0.013, 0xffffff, 0.02, 0.215, -0.365); f.ball(0.036, 0xff5a4a, 0.14, 0.09, -0.275) }); f.rod(0.045, 0.05, 0.08, silver, -0.13, 0.27, -0.1); f.ball(0.04, 0x12151b, -0.13, 0.31, -0.1); f.rod(0.008, 0.008, 0.26, 0x8d97a4, 0.12, 0.4, 0.1); f.ball(0.02, 0xff5a4a, 0.12, 0.54, 0.1); f.rod(0.07, 0.08, 0.03, 0xf2b84a, 0, 0.345, 0)
    } }
  })
  return { make, prince, sponge, droid }
})()
