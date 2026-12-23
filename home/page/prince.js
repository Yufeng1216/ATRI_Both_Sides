// B-612: a meadow in the evening with the rose, three little volcanoes, a field of wheat for the
// fox, a pond, the well in the bit of desert where the aviator came down, and one baobab that
// was not pulled out in time.
/* global THREE, Shapes */
'use strict'
window.Prince = (() => {
  const BARK = [0x5a4038, 0x9a7a5e]; const GOLD = 0xf2c75c; let random = null
  const near = (a, b) => a + (b - a) * random()

  function volcano (S, dx, dz, size, awake) {
    S.put(dx, dz, dx, (f) => {
      f.shade(0.95); f.lathe([[0.86, 0], [0.7, 0.1], [0.55, 0.28], [0.42, 0.5], [0.34, 0.7], [0.31, 0.8], [0.26, 0.82], [0.2, 0.74], [0.12, 0.66], [0, 0.64]], [0x6b5560, 0xb08c7c], 0, 0, 0)
      for (let i = 0; i < 9; i++) { const a = i * 0.7; f.tube([[Math.cos(a) * 0.32, 0.76, Math.sin(a) * 0.32], [Math.cos(a + 0.1) * 0.5, 0.36, Math.sin(a + 0.1) * 0.5], [Math.cos(a) * 0.86, 0.02, Math.sin(a) * 0.86]], 0.035, i % 2 ? 0x8a6d68 : 0x5f4b56, 0.06) } // ridges
      if (awake) {
        f.as('glow', () => { f.rod(0.2, 0.2, 0.03, 0xffb04e, 0, 0.71, 0); f.rod(0.11, 0.11, 0.04, 0xffe49a, 0.03, 0.715, 0); for (const a of [0.5, 2.9, 4.4]) f.tube([[Math.cos(a) * 0.24, 0.8, Math.sin(a) * 0.24], [Math.cos(a) * 0.4, 0.6, Math.sin(a) * 0.4], [Math.cos(a + 0.2) * 0.55, 0.32, Math.sin(a + 0.2) * 0.55]], 0.045, [0xff7a3c, 0xffc05e], 0.02) })
      } else for (let i = 0; i < 5; i++) { f.egg(0.06, 0.1, 0.06, 0x8fce8f, Math.cos(i * 1.3) * 0.2, 0.84, Math.sin(i * 1.3) * 0.2); f.ball(0.035, [0xffffff, 0xf7b6cb][i % 2], Math.cos(i * 1.3) * 0.2, 0.95, Math.sin(i * 1.3) * 0.2) } // asleep: flowers in it
      for (let i = 0; i < 8; i++) f.rock(near(0.06, 0.13), 0.07, 0.09, [0x5d4b57, 0x8c7577], Math.cos(i * 0.8 + 0.3) * near(0.85, 1.1), 0.03, Math.sin(i * 0.8 + 0.3) * near(0.85, 1.1), { seed: i })
    }, { s: size })
    if (awake) S.mover((g) => {
      const puffs = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 9), new THREE.MeshLambertMaterial({ color: 0xf1ecf6, transparent: true, depthWrite: false })); g.add(m); m.k = i / 5; return m })
      g.position.set(dx, 0.75 * size, dz)
      return (t) => { for (const m of puffs) { const h = (t * 0.14 + m.k) % 1; m.position.set(Math.sin(t * 0.7 + m.k * 9) * 0.12 * h, h * 1.9, Math.cos(t * 0.6 + m.k * 7) * 0.1 * h); m.scale.setScalar(0.45 + h * 1.5); m.material.opacity = 0.75 * Math.min(1, h * 8) * (1 - h) } }
    })
  }

  function rose (S) {
    S.put(0, -0.6, 0, (f) => { // her bed: a ring of stones, the stem with thorns, the glass
      f.lathe([[0.62, 0], [0.62, 0.1], [0.56, 0.15], [0, 0.17]], [0x6b4a3c, 0x8d6550], 0, 0, 0); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; f.soft(0.25, near(0.15, 0.22), 0.17, 0.06, [0xa9959f, 0xe5d6cf], Math.cos(a) * 0.68, 0.09, Math.sin(a) * 0.68, 0, -a + Math.PI / 2, 0) }
      f.tube([[0, 0.15, 0], [0.04, 0.4, 0.02], [-0.03, 0.66, 0], [0, 0.9, 0]], 0.028, [0x3f7a50, 0x68ad6c], 0.02); for (const [y, a] of [[0.3, 1], [0.44, 4], [0.58, 2.4], [0.7, 5.5]]) f.cone(0.014, 0.06, 0xa9d18f, Math.cos(a) * 0.04, y, Math.sin(a) * 0.04, 0, -a, -Math.PI / 2)
      for (const [y, a, l] of [[0.36, 0.4, 0.27], [0.5, 2.6, 0.24], [0.62, 4.5, 0.2]]) f.turn(0, y, 0, 0, -a, 0.35, 1, () => { f.plate([[0, 0], [l * 0.35, l * 0.28], [l * 0.75, l * 0.2], [l, 0], [l * 0.75, -l * 0.2], [l * 0.35, -l * 0.28]], 0.008, [0x4f9560, 0x86c57f], 0.03, 0, 0, Math.PI / 2, 0, 0, 0.005); f.rod(0.006, 0.006, l, 0xa8d79a, l / 2 + 0.03, 0.008, 0, 0, 0, Math.PI / 2) })
      f.lathe([[0.52, 0.17], [0.56, 0.18], [0.56, 0.23], [0.5, 0.24]], 0xc9a36a, 0, 0, 0)
      f.as('glass', () => f.lathe([[0.5, 0.2], [0.5, 0.85], [0.47, 1.05], [0.37, 1.23], [0.2, 1.33], [0.05, 1.36]], 0xdff3ff, 0, 0, 0)); f.lathe([[0.02, 1.35], [0.05, 1.37], [0.03, 1.4], [0.075, 1.45], [0.05, 1.51], [0, 1.52]], GOLD, 0, 0, 0)
    }, { s: 1.15 })
    S.mover((g) => { // the flower itself: petals wound round each other
      g.add(Shapes.form((f) => {
        const petal = (a, out, y, size, open, c) => f.turn(Math.cos(a) * out, y, Math.sin(a) * out, 0, -a, 0, 1, () => f.turn(0, 0, 0, 0, 0, -open, 1, () => { f.add(new THREE.SphereGeometry(size, 14, 9, -0.95, 1.9, 0.5, 1.5), c, -size * 0.72, size * 0.55, 0, 0, Math.PI / 2, 0, { scale: [0.95, 1.1, 0.8] }) }))
        f.ball(0.065, [0x8c1230, 0xb31f3f], 0, 0.09, 0); for (let i = 0; i < 3; i++) petal(i * 2.1, 0.035, 0, 0.1, 0.05, [0x9c1634, 0xd02a4c]); for (let i = 0; i < 5; i++) petal(i * 1.257 + 0.5, 0.075, -0.01, 0.125, 0.35, [0xb01c3c, 0xe6405f]); for (let i = 0; i < 6; i++) petal(i * 1.047, 0.115, -0.03, 0.14, 0.75, [0xc22745, 0xf56a80])
        for (let i = 0; i < 5; i++) f.turn(0, -0.02, 0, 0, i * 1.257, -0.5, 1, () => f.cone(0.025, 0.16, 0x5fa765, 0.09, 0, 0, 0, 0, -Math.PI / 2))
      }))
      g.position.set(0, 1.04, -0.6); g.scale.setScalar(1.25); return (t) => { g.rotation.set(Math.sin(t * 0.7) * 0.07, Math.sin(t * 0.3) * 0.25, Math.cos(t * 0.9) * 0.07) }
    })
    S.put(1.25, -1.35, 0.6, (f) => { // the watering can
      f.shade(0.3); f.lathe([[0, 0], [0.18, 0], [0.19, 0.03], [0.17, 0.3], [0.15, 0.33], [0.13, 0.33]], [0x4f8f9c, 0x8fd0d0], 0, 0, 0); f.ring(0.182, 0.012, GOLD, 0, 0.07, 0, Math.PI / 2); f.ring(0.165, 0.012, GOLD, 0, 0.27, 0, Math.PI / 2)
      f.tube([[0.15, 0.08, 0], [0.3, 0.16, 0], [0.42, 0.36, 0]], 0.035, 0x76b9bd, 0.022); f.cone(0.075, 0.08, GOLD, 0.44, 0.39, 0, 0, 0, 2.3); f.tube([[-0.16, 0.08, 0], [-0.33, 0.2, 0], [-0.24, 0.4, 0], [-0.05, 0.42, 0], [0.12, 0.33, 0]], 0.018, 0x5fa3ac)
    })
    S.put(-1.7, -1.5, 0.75, (f) => { // the screen against the draught
      f.shade(0.75, 0, 0, 0.25); for (const [x, a] of [[-0.62, 0.35], [0, -0.35], [0.62, 0.35]]) f.at(x, 0, 0, a, 1, () => { f.soft(0.64, 1.05, 0.05, 0.02, [0x8fb8c9, 0xe8f3ee], 0, 0.62, 0); for (const y of [0.1, 1.15]) f.soft(0.68, 0.06, 0.07, 0.02, 0xb98a5c, 0, y, 0); for (const k of [-0.32, 0.32]) { f.rod(0.03, 0.03, 1.3, 0xb98a5c, k, 0.65, 0); f.ball(0.045, GOLD, k, 1.32, 0) } f.star(0.13, 0xf7d77e, 0, 0.75, 0.03); for (const [p, q] of [[-0.18, 0.45], [0.18, 0.98], [0.17, 0.4]]) f.star(0.05, 0xfff2c8, p, q, 0.03) })
    })
  }

  function meadow (S) {
    const tuft = (dx, dz, c, high = 0.5) => S.put(dx, dz, random() * 6, (f) => { for (let i = 0; i < 7; i++) { const a = i * 0.9; const l = high * near(0.7, 1.2); f.tube([[Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04], [Math.cos(a) * 0.08, l * 0.6, Math.sin(a) * 0.08], [Math.cos(a) * 0.2, l, Math.sin(a) * 0.2]], 0.026, c, 0.004) } })
    const flower = (dx, dz, c) => S.put(dx, dz, random() * 6, (f) => { const h = near(0.3, 0.6); f.tube([[0, 0, 0], [0.03, h * 0.5, 0], [0, h, 0.02]], 0.012, 0x6fb277); for (const k of [1, -1]) f.egg(0.08, 0.012, 0.03, 0x7fc083, k * 0.07, h * 0.35, 0, 0, 0, k * 0.4); for (let i = 0; i < 6; i++) f.egg(0.055, 0.015, 0.034, c, Math.cos(i * 1.047) * 0.06, h + 0.01, Math.sin(i * 1.047) * 0.06, 0, -i * 1.047, 0.25); f.ball(0.035, GOLD, 0, h + 0.02, 0) }, { s: 1.5 })
    const free = (x, z) => Math.hypot(x, z + 0.6) > 2 && Math.hypot(x + 7, z + 6.5) > 5 && Math.hypot(x - 10.5, z + 7.5) > 5.5 && Math.hypot(x - 12, z - 11.5) > 6 && Math.hypot(x + 11, z - 7.5) > 4 && Math.hypot(x + 4, z - 8) > 2 && Math.hypot(x, z - 5) > 1.4 && Math.hypot(x - 1, z - 9.5) > 3.5
    for (let i = 0; i < 150; i++) { const a = i * 2.39996; const r = 2.2 + Math.sqrt(i / 150) * 20; const x = Math.cos(a) * r; const z = Math.sin(a) * r; if (!free(x, z)) continue; if (i % 3) tuft(x, z, i % 2 ? [0x3f7f74, 0xa9d69b] : [0x4b8a6c, 0xc6e2a0]); else flower(x, z, [0xffffff, 0xf9bcd0, 0xffe08a, 0xc9c4fb][i % 4]) }
    for (const [dx, dz, s] of [[-6.5, 1.5, 0.5], [6.6, 3.2, 0.42], [3.4, -8.5, 0.7], [-13, -1, 0.8], [15, 2, 0.75], [-2, 14, 0.8]]) S.put(dx, dz, dx, (f) => { f.shade(1.2); f.rock(0.8, 0.55, 0.7, [0x6f7793, 0xb9bcd0], 0, 0.22, 0, { seed: dx + 9, rough: 0.3 }); f.rock(0.42, 0.3, 0.4, [0x7b819b, 0xc5c7d8], 0.75, 0.1, 0.3, { seed: dz + 4, rough: 0.3 }); for (let i = 0; i < 6; i++) f.egg(0.16, 0.05, 0.13, 0x7fbf8a, -0.3 + i * 0.13, 0.66 - Math.abs(i - 2.5) * 0.05, (i % 3 - 1) * 0.17) }, { s })
    // wheat, for the colour of his hair
    S.put(10.5, -7.5, 0, (f) => {}); for (let i = 0; i < 90; i++) { const a = i * 2.39996; const r = Math.sqrt(i / 90) * 5; S.put(10.5 + Math.cos(a) * r, -7.5 + Math.sin(a) * r, a, (f) => { for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.13; const h = near(0.65, 0.95); const lean = near(-0.1, 0.16); f.tube([[x, 0, 0], [x + lean * 0.4, h * 0.6, 0], [x + lean, h, 0]], 0.012, [0xb98a35, 0xe9bf58]); for (let q = 0; q < 4; q++) f.egg(0.035, 0.055, 0.03, [0xd99b32, 0xffdd80], x + lean + (q % 2 ? 0.022 : -0.022), h + q * 0.045, 0, 0, 0, q % 2 ? -0.4 : 0.4) } }) }
  }

  function things (S) {
    S.put(3.8, 1.6, -1.2, (f) => { // the chair, to be moved for one more sunset
      f.shade(0.45); f.soft(0.58, 0.07, 0.54, 0.03, [0xb98052, 0xdca873], 0, 0.44, 0); f.soft(0.5, 0.07, 0.46, 0.035, 0x7fa9c9, 0, 0.5, 0); for (const x of [-0.23, 0.23]) { f.tube([[x, 0, 0.23], [x, 0.45, 0.22], [x, 0.85, 0.27], [x * 0.96, 1.08, 0.32]], 0.03, [0x9a6741, 0xc99263]); f.rod(0.03, 0.022, 0.44, [0x9a6741, 0xc99263], x, 0.22, -0.21) } for (const y of [0.7, 0.86]) f.soft(0.46, 0.06, 0.03, 0.015, 0xd9a670, 0, y, 0.26); f.tube([[-0.23, 1.07, 0.32], [0, 1.16, 0.32], [0.23, 1.07, 0.32]], 0.036, 0xc99263); f.rod(0.014, 0.014, 0.42, 0xb98052, 0, 0.18, -0.21, 0, 0, Math.PI / 2)
    })
    S.put(5.4, 5.6, 0.5, (f) => { // the box with the sheep in it, and his drawing of it
      f.shade(0.65); f.soft(0.95, 0.55, 0.62, 0.03, [0xc79d66, 0xeacb95], 0, 0.28, 0); for (const y of [0.13, 0.43]) f.soft(1, 0.06, 0.66, 0.02, 0xb28450, 0, y, 0); for (const x of [-0.47, 0.47]) for (const z of [-0.3, 0.3]) f.soft(0.07, 0.57, 0.07, 0.02, 0xb28450, x, 0.285, z); for (const x of [-0.22, 0, 0.22]) { f.ring(0.065, 0.015, 0x8a6238, x, 0.29, 0.32); f.rod(0.06, 0.06, 0.02, 0x2f2430, x, 0.29, 0.312, Math.PI / 2) }
      f.turn(0.1, 0.57, 0.05, 0, 0.3, 0, 1, () => { f.box(0.4, 0.01, 0.3, 0xfffaf0, 0, 0.01, 0); for (let i = 0; i < 6; i++) f.egg(0.04, 0.006, 0.035, 0xc9cfe0, -0.03 + Math.cos(i) * 0.05, 0.018, Math.sin(i) * 0.04); f.egg(0.03, 0.007, 0.022, 0x6b6f86, 0.07, 0.02, 0) }); f.tube([[-0.3, 0.6, 0.1], [-0.15, 0.6, 0.18]], 0.012, 0xe2705f)
    })
    S.put(-3.1, 3.9, 0.4, (f) => { // his telescope
      f.shade(0.45); for (let i = 0; i < 3; i++) f.tube([[0, 0.95, 0], [Math.cos(i * 2.09) * 0.4, 0, Math.sin(i * 2.09) * 0.4]], 0.026, [0x7a4f34, 0xb98052], 0.018); f.ball(0.07, GOLD, 0, 0.98, 0); f.turn(0, 1.08, 0, -0.6, 0, 0, 1, () => { f.rod(0.1, 0.1, 0.62, 0x37548c, 0, 0, -0.1, Math.PI / 2); f.rod(0.075, 0.075, 0.4, 0x5b7bb5, 0, 0, 0.35, Math.PI / 2); f.rod(0.05, 0.06, 0.16, GOLD, 0, 0, 0.6, Math.PI / 2); for (const z of [-0.42, -0.02, 0.2]) f.ring(0.1, 0.018, GOLD, 0, 0, z); f.as('glow', () => f.rod(0.085, 0.085, 0.01, 0xcfe8ff, 0, 0, -0.42, Math.PI / 2)) })
    })
    S.put(-5.4, 5.4, 0, (f) => { // the lamplighter's lamp
      f.shade(0.4); f.lathe([[0.24, 0], [0.24, 0.08], [0.15, 0.14], [0.1, 0.35], [0.055, 0.5], [0.05, 2.1], [0.09, 2.16], [0.06, 2.24], [0.13, 2.32], [0, 2.32]], [0x26344f, 0x4b6288], 0, 0, 0); f.as('glow', () => { f.egg(0.09, 0.14, 0.09, 0xffe8a0, 0, 2.53, 0) }); f.as('glass', () => f.rod(0.2, 0.12, 0.42, 0xfff0c0, 0, 2.54, 0)); for (let i = 0; i < 4; i++) f.tube([[Math.cos(i * 1.57) * 0.13, 2.32, Math.sin(i * 1.57) * 0.13], [Math.cos(i * 1.57) * 0.2, 2.76, Math.sin(i * 1.57) * 0.2]], 0.014, 0x2f4266); f.lathe([[0.27, 2.75], [0.24, 2.79], [0.1, 2.92], [0.035, 2.98], [0.05, 3.04], [0, 3.09]], [0x2a3a58, 0x54709c], 0, 0, 0); f.tube([[-0.28, 2.05, 0], [0, 2.08, 0], [0.28, 2.05, 0]], 0.018, 0x3a5078)
    })
    for (let i = 0; i < 44; i++) { const a = i * 0.143 + (i % 3) * 0.1; const far = 3.7 + i % 4 * 0.14; if (Math.sin(a * 1.5) > 0.55) continue; S.put(-11 + Math.cos(a) * far, 7.5 + Math.sin(a) * far, 0, (f) => { const x = 0; const z = 0; const h = near(0.8, 1.4); f.tube([[x, 0, z], [x + 0.03, h * 0.6, z], [x + near(-0.1, 0.12), h, z]], 0.018, [0x4d8a62, 0xa3cf8b], 0.008); if (i % 2) f.egg(0.045, 0.14, 0.045, [0x6b4630, 0x93643f], x + 0.03, h * 0.86, z) }) } // reeds round the pond
    S.put(-11, 7.5, 0.3, (f) => { // lily leaves, and a paper boat
      for (const [x, z, r] of [[-1.2, 0.6, 0.36], [-0.5, 1.3, 0.28], [1.2, -0.9, 0.33], [0.6, -1.6, 0.25]]) { f.add(new THREE.CylinderGeometry(r, r, 0.03, 22, 1, false, 0.3, 5.6), [0x4f9a68, 0x7fc588], x, 0.05, z); if (r > 0.32) for (let i = 0; i < 7; i++) f.egg(0.09, 0.03, 0.045, [0xf7a9c4, 0xffffff], x + Math.cos(i * 0.9) * 0.08, 0.13, z + Math.sin(i * 0.9) * 0.08, 0, -i * 0.9, 0.6) }
    })
    S.mover((g) => { g.add(Shapes.form((f) => { f.plate([[-0.42, 0.16], [0.42, 0.16], [0.24, -0.06], [-0.24, -0.06]], 0.2, 0xfffaf0, 0, 0.06, 0, 0, 0, 0, 0.01); f.plate([[-0.2, 0.12], [0, 0.46], [0.2, 0.12]], 0.05, [0xe3e9f2, 0xffffff], 0, 0.06, 0, 0, 0, 0, 0.01) })); return (t) => { g.position.set(-11 + Math.sin(t * 0.13) * 1.4, 0.05 + Math.sin(t * 1.5) * 0.02, 7.3 + Math.cos(t * 0.17) * 1.1); g.rotation.set(Math.sin(t * 1.3) * 0.05, t * 0.13, Math.sin(t) * 0.05) } })
    S.put(8.8, 8.6, -0.7, (f) => { // the well in the desert
      f.shade(1.15); for (let row = 0; row < 4; row++) for (let i = 0; i < 14; i++) { const a = (i + row % 2 / 2) / 14 * Math.PI * 2; f.soft(0.36, 0.21, 0.24, 0.05, [[0xb49a83, 0xd9c3a5], [0xa38b7c, 0xccb49b], [0xc4ab8c, 0xe8d5b5]][(i * 3 + row) % 3], Math.cos(a) * 0.78, 0.11 + row * 0.21, Math.sin(a) * 0.78, 0, -a + Math.PI / 2, 0) } f.lathe([[0.66, 0.84], [0.96, 0.84], [0.98, 0.9], [0.94, 0.95], [0.66, 0.95]], 0xe5d2b2, 0, 0, 0); f.rod(0.66, 0.66, 0.02, 0x2b4a72, 0, 0.55, 0)
      for (const x of [-0.8, 0.8]) f.soft(0.13, 1.6, 0.13, 0.03, BARK, x, 1.65, 0); f.rod(0.07, 0.07, 1.9, 0xa87c55, 0, 2.05, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) f.ring(0.085, 0.02, 0xe8d3a0, -0.12 + i * 0.045, 2.05, 0, 0, Math.PI / 2); f.tube([[0.02, 2.0, 0.08], [0.02, 1.4, 0.08]], 0.014, 0xe8d3a0); f.lathe([[0, 1.12], [0.12, 1.12], [0.17, 1.36], [0.15, 1.36], [0.1, 1.15]], [0x8a5f3c, 0xc1905f], 0.02, 0, 0.08); f.ring(0.155, 0.014, 0x6f7a90, 0.02, 1.32, 0.08, Math.PI / 2); f.tube([[0.95, 2.05, 0], [1.08, 2.05, 0], [1.08, 1.8, 0], [1.22, 1.8, 0]], 0.022, 0x6f7a90)
      for (const k of [1, -1]) f.turn(0, 2.62, k * 0.36, k * 0.62, 0, 0, 1, () => { for (let i = 0; i < 6; i++) f.soft(0.36, 0.06, 0.92, 0.02, i % 2 ? [0xb3664a, 0xc97c59] : [0xa55a42, 0xbd6f50], -0.95 + i * 0.38, 0, 0) }); f.soft(2.35, 0.1, 0.12, 0.03, 0x8c4a38, 0, 2.86, 0)
    })
    S.put(13.4, 12.6, 2.5, (f) => { // the aviator's aeroplane, nose in the sand
      f.shade(2.6); f.turn(0, 0.95, 0, 0.16, 0, 0.1, 1, () => {
        const body = [0xc8452f, 0xf0764a]; const cloth = [0xf0d9a4, 0xfff3cf]
        f.lathe([[0, -2.4], [0.12, -2.35], [0.3, -1.4], [0.48, 0], [0.52, 1], [0.46, 1.4], [0, 1.45]], body, 0, 0, 0, Math.PI / 2); f.rod(0.53, 0.5, 0.22, 0x39465f, 0, 0, 1.42, Math.PI / 2); f.ball(0.14, GOLD, 0, 0, 1.62); f.turn(0, 0, 1.66, 0, 0, 0.7, 1, () => { f.soft(0.16, 1.05, 0.05, 0.02, [0x7a4f34, 0xb98052], 0, 0.55, 0, 0, 0.25); f.soft(0.16, 0.6, 0.05, 0.02, [0x7a4f34, 0xb98052], 0, -0.35, 0, 0, -0.25) })
        for (const y of [-0.28, 0.95]) { f.soft(5, 0.09, 0.95, 0.04, cloth, 0, y, 0.55); for (let i = -4; i <= 4; i++) f.box(0.03, 0.1, 0.93, 0xd9bb7c, i * 0.58, y + 0.004, 0.55); for (const k of [1, -1]) f.rod(0.26, 0.26, 0.1, [0x3e66a8, 0x5e8ad0], k * 1.95, y + 0.01, 0.55) } for (const x of [-1.9, -0.75, 0.75, 1.9]) for (const z of [0.25, 0.85]) f.rod(0.025, 0.025, 1.24, 0x8a5f3c, x, 0.33, z); for (const k of [1, -1]) f.tube([[k * 0.75, -0.24, 0.55], [k * 1.9, 0.92, 0.55]], 0.008, 0x5d6478)
        f.lathe([[0.24, 0], [0.3, 0.03], [0.3, 0.09], [0.24, 0.1]], 0x6b3a2a, 0, 0.38, -0.35); f.as('glass', () => f.soft(0.4, 0.22, 0.03, 0.01, 0xdff2ff, 0, 0.6, -0.05, -0.3)); f.plate([[0, 0], [0.1, 0.62], [0.42, 0.7], [0.55, 0]], 0.04, body, 0, 0.1, -1.85, 0, Math.PI / 2, 0); f.soft(1.7, 0.05, 0.5, 0.02, cloth, 0, 0.1, -2.1)
      }); for (const k of [1, -1]) { f.ring(0.26, 0.07, 0x3a3440, k * 0.55, 0.3, 1.1, 0, Math.PI / 2); f.rod(0.1, 0.1, 0.08, 0xb9bccb, k * 0.55, 0.3, 1.1, 0, 0, Math.PI / 2); f.tube([[k * 0.55, 0.3, 1.1], [k * 0.3, 0.75, 0.9]], 0.03, 0x5d6478) } f.rock(1.5, 0.35, 0.8, [0xe3bd80, 0xf8e2b4], 0.2, 0.02, 2, { edged: false, rough: 0.15 }); for (const [x, z] of [[1.9, -0.9], [2.4, -0.4]]) f.soft(0.42, 0.3, 0.34, 0.03, [0x8a5f3c, 0xbf8f60], x, 0.15, z, 0, x, 0)
    })
    // the baobab, its roots all over the far side
    S.put(-4.5, 17.5, 0, (f) => {
      f.shade(3); f.lathe([[2.1, 0], [1.5, 0.35], [1.2, 0.9], [1.12, 2.2], [1.2, 3.4], [0.95, 4.1], [0.5, 4.5]], BARK, 0, 0, 0); for (let i = 0; i < 9; i++) { const a = i * 0.7; f.tube([[Math.cos(a) * 0.9, 1.2, Math.sin(a) * 0.9], [Math.cos(a) * 1.6, 0.35, Math.sin(a) * 1.6], [Math.cos(a + 0.2) * 2.7, 0.08, Math.sin(a + 0.2) * 2.7], [Math.cos(a + 0.35) * 3.7, -0.15, Math.sin(a + 0.35) * 3.7]], 0.34, BARK, 0.06) }
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3; const l = near(1.5, 2.3); const y = near(5.1, 6.1); f.tube([[Math.cos(a) * 0.5, 3.7, Math.sin(a) * 0.5], [Math.cos(a) * l * 0.7, 4.5, Math.sin(a) * l * 0.7], [Math.cos(a) * l, y, Math.sin(a) * l]], 0.27, BARK, 0.07); f.rock(near(0.8, 1.15), near(0.5, 0.7), near(0.8, 1.1), [0x3e7a63, 0xa6d391], Math.cos(a) * l, y + 0.25, Math.sin(a) * l, { seed: i, rough: 0.22, edged: false }) } f.rock(1.2, 0.8, 1.2, [0x468768, 0xb7dd98], 0, 6, 0, { seed: 3, rough: 0.2, edged: false }); f.as('glow', () => { for (let i = 0; i < 12; i++) f.star(0.1, 0xffe28a, Math.cos(i * 2.4) * 1.9, 4.6 + i % 4 * 0.3, Math.sin(i * 2.4) * 1.9) })
    }, { s: 0.85 })
    for (const [dx, dz] of [[-8, 1.5], [6.8, 0.2], [2.5, 7.8], [-2.2, -7.5]]) S.put(dx, dz, dx, (f) => { f.shade(0.25); f.tube([[0, 0, 0], [0.03, 0.2, 0], [0, 0.42, 0]], 0.045, BARK, 0.02); for (let i = 0; i < 6; i++) f.egg(0.13, 0.035, 0.07, [0x5fa56d, 0xa6d894], Math.cos(i * 1.05) * 0.14, 0.42 + i % 2 * 0.07, Math.sin(i * 1.05) * 0.14, 0, -i * 1.05, 0.35) }) // sprouts he has yet to pull
  }

  function alive (S) {
    for (const [i, c] of [0xffe08a, 0xf9bcd0, 0xbfe3ff].entries()) S.mover((g) => { // butterflies
      const wings = [1, -1].map((k) => { const w = Shapes.form((f) => { f.egg(0.09, 0.006, 0.07, c, k * 0.09, 0, -0.03); f.egg(0.06, 0.006, 0.05, 0xffffff, k * 0.07, 0, 0.06) }); w.k = k; g.add(w); return w }); g.add(Shapes.form((f) => f.egg(0.014, 0.014, 0.08, 0x4b3c50, 0, 0, 0)))
      return (t) => { const a = t * 0.35 + i * 2.1; g.position.set(Math.cos(a) * (2.4 + i) + Math.sin(t * 1.1) * 0.4, 1.1 + Math.sin(t * 1.7 + i) * 0.35, Math.sin(a * 1.2) * (2.2 + i)); g.rotation.y = -a + Math.PI; for (const w of wings) w.rotation.z = w.k * (0.3 + Math.sin(t * 15 + i) * 0.8) }
    })
    S.mover((g) => { // fireflies over the wheat
      const m = Array.from({ length: 12 }, (_, i) => { const p = Shapes.form((f) => f.as('glow', () => f.ball(0.035, 0xffeb9c, 0, 0, 0))); g.add(p); p.k = i; return p }); g.position.set(10, 0, -7)
      return (t) => { for (const p of m) { p.position.set(Math.cos(p.k * 2.4 + t * 0.1) * (1 + p.k * 0.32), 1 + Math.sin(t * 0.6 + p.k * 1.7) * 0.5, Math.sin(p.k * 2.4 + t * 0.13) * (1 + p.k * 0.32)); p.scale.setScalar(0.5 + 0.5 * Math.sin(t * 2 + p.k * 2)) } }
    })
  }
  return { build (S) { random = Shapes.random(612); volcano(S, -5, -4.5, 1.15, true); volcano(S, -8.2, -5.8, 1.3, true); volcano(S, -6.6, -8.6, 1, false); rose(S); meadow(S); things(S); alive(S) } }
})()
