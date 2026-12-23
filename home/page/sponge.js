// The town under the sea: three neighbours along the road, the burger place and the bucket across
// it, the squirrel's glass dome, the jellyfish fields behind, and in front the lagoon with its beach.
/* global Boatcar, THREE, Shapes */
'use strict'
window.Sponge = (() => {
  const METAL = [0x6d8fa6, 0xb4cfdb]; const WOOD = [0x8a5a36, 0xc58c55]; const PLANK = [0x9c6a40, 0xd6a066]; let random = null; const near = (a, b) => a + (b - a) * random()
  const road = (x) => 2.2 + Math.sin(x * 0.16) * 1.6 // as in ground.js

  function porthole (f, r, x, y, z, ry = 0, rx = 0) {
    f.turn(x, y, z, rx, ry, 0, 1, () => {
      f.ring(r, r * 0.17, METAL, 0, 0, 0); f.rod(r, r, 0.06, 0x8ed4ee, 0, 0, -0.02, Math.PI / 2); f.as('glow', () => { f.rod(r * 0.92, r * 0.92, 0.02, 0xa9e6f5, 0, 0, 0.02, Math.PI / 2); f.turn(-r * 0.3, r * 0.3, 0.035, 0, 0, -0.7, 1, () => { f.soft(r * 0.75, r * 0.13, 0.01, 0.005, 0xffffff, 0, 0, 0); f.soft(r * 0.4, r * 0.09, 0.01, 0.005, 0xffffff, 0, -r * 0.24, 0) }) })
      for (let i = 0; i < 8; i++) f.ball(r * 0.075, 0xe6f2f6, Math.cos(i * 0.785 + 0.39) * r, Math.sin(i * 0.785 + 0.39) * r, r * 0.16)
    })
  }

  // Something on a round wall: turned to its side of it, leaning as the wall does (above 0: the wall widens upwards).
  const on = (f, r, y, side, lean, fn) => f.at(0, 0, 0, side, 1, () => f.turn(0, y, r, lean, 0, 0, 1, fn))

  function pineapple (S) {
    S.put(9, -6, 0, (f) => {
      f.shade(3); const H = 2.95; const R = 2.35; const at = (v) => R * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), v < 0 ? 6 : 2.5)), 0.5) // how wide at v: -1 bottom .. 1 top; it sits broadly, its foot in the sand
      const tall = (v) => H + v * (v < 0 ? (H + 0.2) / 0.9 : H * 0.98)
      f.lathe(Array.from({ length: 25 }, (_, i) => { const v = -0.92 + i * 0.08; return [Math.max(0.01, at(Math.min(1, v))), tall(v)] }), [0xe58a25, 0xffc352], 0, 0, 0)
      for (let i = 0; i < 16; i++) { const a = 0.55 + i * 0.35; f.rock(near(0.5, 0.75), near(0.16, 0.28), near(0.4, 0.55), [0xe2cd98, 0xf7e9bd], Math.sin(a) * 1.95, 0, Math.cos(a) * 1.95, { seed: i, rough: 0.1, edged: false }) }
      const twist = 7; for (const way of [1, -1]) for (let i = 0; i < twist * 2; i++) f.tube(Array.from({ length: 13 }, (_, k) => { const v = -0.9 + k * 0.15; const a = i / twist * Math.PI + way * k * 0.19; const w = at(v) + 0.012; return [Math.sin(a) * w, tall(v), Math.cos(a) * w] }), 0.036, [0xb9661c, 0xdc8a2c]) // the lattice
      for (let k = 1; k < 12; k++) for (let i = 0; i < twist * 2; i++) { const v = -0.9 + k * 0.15; const a = (i + (k % 2 ? 0.5 : 0)) / twist * Math.PI + (k * 0.19) % (Math.PI / twist); const w = at(v); if (Math.abs(Math.sin(a)) < 0.36 && Math.cos(a) > 0 && v < -0.2) continue; f.turn(Math.sin(a) * w, tall(v), Math.cos(a) * w, 0, a, 0, 1, () => f.turn(0, 0, 0, -Math.asin(v * 0.75), 0, 0, 1, () => { f.cone(0.055, 0.11, [0xc9711f, 0xffe09a], 0, 0, 0.04, Math.PI / 2) })) }
      for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 8 - ring; i++) { // its leaves, bending outwards
        const a = i / (8 - ring) * Math.PI * 2 + ring * 0.4; const out = [1.75, 1.25, 0.8, 0.25][ring]; const up = [1.15, 1.75, 2.2, 2.6][ring]
        f.turn(0, 5.65, 0, 0, a, 0, 1, () => { const g = new THREE.SphereGeometry(1, 12, 16); const p = g.attributes.position; for (let q = 0; q < p.count; q++) { const k = (p.getY(q) + 1) / 2; const w = Math.sin(Math.min(1, k * 1.05 + 0.18) * Math.PI) ** 0.8; p.setXYZ(q, p.getX(q) * 0.36 * (w || 0), k * up - k * k * k * [0.55, 0.3, 0.1, 0][ring], 0.3 + p.getZ(q) * 0.07 * (w || 0) + k * k * out) } g.computeVertexNormals(); f.add(g, [[0x2f8a4a, 0x78cf6a], [0x3b9c52, 0x8fdc78], [0x45a95a, 0xa4e688], [0x55b765, 0xbcf09a]][ring]) })
      }
      // the door: a submarine's, with a wheel
      f.at(0, 0, 2.3, 0, 1, () => { f.soft(1.5, 1.5, 1.4, 0.06, METAL, 0, 0.75, -0.55); f.rod(0.75, 0.75, 1.4, METAL, 0, 1.5, -0.55, Math.PI / 2); // reaching out of the wall
        f.soft(1.16, 1.42, 0.3, 0.05, [0x4f748c, 0x7ea3b8], 0, 0.76, 0.05); f.rod(0.58, 0.58, 0.3, [0x5f859c, 0x86aabd], 0, 1.5, 0.05, Math.PI / 2); f.ring(0.2, 0.035, 0xdbeaf0, 0, 1.42, 0.27); for (let i = 0; i < 3; i++) f.rod(0.022, 0.022, 0.4, 0xdbeaf0, 0, 1.42, 0.27, 0, 0, i * 1.047); f.ball(0.06, 0xf4fafc, 0, 1.42, 0.29); for (const y of [0.45, 1.1]) f.soft(0.2, 0.1, 0.1, 0.03, 0xcfe0e8, -0.55, y, 0.2); for (let i = 0; i < 9; i++) f.ball(0.045, 0xe6f2f6, Math.cos(i / 8 * Math.PI) * 0.66, 1.5 + Math.sin(i / 8 * Math.PI) * 0.66, 0.16); for (const x of [-0.66, 0.66]) for (const y of [0.25, 0.75, 1.2]) f.ball(0.045, 0xe6f2f6, x, y, 0.16); f.soft(1.7, 0.14, 0.6, 0.05, [0xb9a98a, 0xe5d9ba], 0, 0.07, 0.4) })
      on(f, 2.34, 3.7, 0.62, -0.17, () => porthole(f, 0.5, 0, 0, 0)); on(f, 2.38, 2.3, -0.8, 0, () => porthole(f, 0.44, 0, 0, 0))
      f.tube([[1.85, 3.9, -0.3], [2.5, 4.05, -0.3], [2.6, 4.5, -0.3], [2.6, 5.3, -0.3]], 0.17, METAL); f.lathe([[0.17, 0], [0.3, 0.05], [0.3, 0.14], [0.2, 0.2]], METAL, 2.6, 5.2, -0.3); f.lathe([[0.36, 0], [0.3, 0.12], [0, 0.24]], METAL, 2.6, 5.55, -0.3); for (let i = 0; i < 4; i++) f.rod(0.02, 0.02, 0.26, 0xb4cfdb, 2.6 + Math.cos(i * 1.57) * 0.18, 5.46, -0.3 + Math.sin(i * 1.57) * 0.18)
    })
    S.put(6.6, -2, 0, (f) => { f.shade(0.3); f.soft(0.1, 0.95, 0.1, 0.03, WOOD, 0, 0.47, 0); f.soft(0.32, 0.26, 0.5, 0.1, [0x4f97c4, 0x8fd0ec], 0, 1.05, 0); f.soft(0.04, 0.2, 0.1, 0.01, 0xe2504c, 0.19, 1.16, -0.05) }) // the letterbox
  }

  function moai (S) { // the neighbour of a serious mind
    S.put(0, -7.2, 0, (f) => {
      f.shade(2.4); const stone = [0x3e6684, 0x7fa9c2]; const trim = [0x355a76, 0x6b97b1]
      f.add(tower(1.75, 1.3, 5.2, 1.35, 1.05), stone, 0, 0, 0); f.soft(2.75, 0.3, 2.25, 0.12, trim, 0, 5.1, 0); f.soft(2.35, 0.2, 1.9, 0.09, stone, 0, 5.33, 0); f.soft(2.2, 0.42, 0.62, 0.16, trim, 0, 4.05, 1.05); f.soft(0.55, 1.65, 0.75, 0.2, stone, 0, 3.1, 1.3); f.soft(0.72, 0.4, 0.55, 0.16, stone, 0, 2.38, 1.42); f.soft(1.25, 0.2, 0.25, 0.08, trim, 0, 1.98, 1.26)
      for (const k of [1, -1]) { porthole(f, 0.34, k * 0.68, 3.42, 1.24, 0); f.soft(0.42, 1.95, 0.85, 0.16, stone, k * 1.68, 3.2, 0); f.soft(0.34, 0.62, 0.95, 0.12, trim, k * 1.7, 2.3, 0); f.soft(0.36, 0.2, 0.92, 0.08, trim, k * 1.7, 4.12, 0) }
      f.soft(1.05, 1.5, 0.3, 0.08, [0x6b4a34, 0x9c7049], 0, 0.75, 1.42); f.rod(0.525, 0.525, 0.3, 0x9c7049, 0, 1.46, 1.42, Math.PI / 2); for (const x of [-0.26, 0, 0.26]) f.box(0.02, 1.7, 0.01, 0x5a3c2a, x, 0.9, 1.58); f.ball(0.06, 0xf2c75c, 0.34, 0.85, 1.62); f.lathe([[0.62, 0], [0.62, 0.08]], 0xd8e3e6, 0, 1.42, 1.44, Math.PI / 2); f.soft(1.6, 0.12, 0.7, 0.05, 0xa9bcc6, 0, 0.06, 1.85)
      for (let i = 0; i < 7; i++) f.soft(near(0.3, 0.55), 0.03, 0.03, 0.01, 0x355a76, near(-1, 1), near(0.5, 1.7) + (i % 2) * 2.9, 1.42 - i * 0.02 + (i % 2) * -0.2) // cracks
      for (const k of [1, -1]) f.at(k * 2.3, 0, 1.9, 0, 1, () => { f.lathe([[0.26, 0], [0.34, 0.36], [0.3, 0.36], [0, 0.32]], [0x7b98a8, 0xc2d6de], 0, 0, 0); for (let i = 0; i < 5; i++) f.tube([[0, 0.3, 0], [Math.cos(i * 1.26) * 0.12, 0.65, Math.sin(i * 1.26) * 0.12], [Math.cos(i * 1.26) * 0.34, 0.95, Math.sin(i * 1.26) * 0.34]], 0.05, [0x3b8f86, 0x86d6b8], 0.015) })
    })
  }
  function tower (w0, w1, h, d0, d1) { // a block with round corners, narrower at the top
    const s = new THREE.CylinderGeometry(1, 1, h, 40, 8); s.translate(0, h / 2, 0); const p = s.attributes.position
    for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h; const a = Math.atan2(p.getZ(i), p.getX(i)); const r = Math.hypot(p.getX(i), p.getZ(i)); const c = Math.cos(a); const z = Math.sin(a); const q = r / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(z), 5), 0.2); p.setX(i, c * q * (w0 + (w1 - w0) * k)); p.setZ(i, z * q * (d0 + (d1 - d0) * k)) }
    s.computeVertexNormals(); return s
  }

  function rock (S) { // somebody lies under this one
    S.put(-9.5, -5.6, 0.1, (f) => {
      f.shade(2.7); f.rock(2.3, 1.95, 2.2, [0x6d4434, 0xb0765a], 0, 0.1, 0, { seed: 2, rough: 0.1, edged: false }); for (let i = 0; i < 9; i++) { const a = i * 0.72 + 0.3; f.rock(near(0.2, 0.42), near(0.1, 0.2), near(0.2, 0.36), [0x8a5842, 0xc88f6d], Math.cos(a) * near(1.4, 2.1), near(0.3, 1.2), Math.sin(a) * near(1.3, 2), { seed: i, rough: 0.1, edged: false }) }
      f.rod(0.045, 0.055, 1, WOOD, 0, 2.4, 0); f.turn(0, 2.92, 0, 0, 0.5, 0, 1, () => { f.soft(0.95, 0.09, 0.09, 0.03, [0xc79a3a, 0xf4d46e], 0, 0, 0); f.plate([[0, 0.2], [0.34, 0], [0, -0.2]], 0.08, 0xf4d46e, 0.45, 0, 0); f.plate([[0, 0], [-0.24, 0.18], [-0.1, 0], [-0.24, -0.18]], 0.08, 0xf4d46e, -0.42, 0, 0) }); f.ball(0.07, 0xf4d46e, 0, 2.98, 0); for (const [x, z] of [[2.5, 0.8], [-2.4, 1.2]]) f.rock(0.4, 0.28, 0.36, [0x7a4d3a, 0xba8464], x, 0.1, z, { seed: x + 5, rough: 0.2, edged: false })
    })
  }

  function restaurant (S) { // like a great lobster pot, with flags and a glass front
    S.put(11, 11.4, Math.PI, (f) => { // its front looks to the road, over the yard
      f.shade(4.2, 0, 0, 2.6); f.soft(7.4, 0.24, 4.3, 0.08, [0xa79a7c, 0xd8cda9], 0, 0.12, 0); const arch = (x, r, w, c) => f.ring(r, w, c, x, 0.55, 0, 0, Math.PI / 2, 0, Math.PI)
      f.turn(0, 0.55, 0, 0, 0, Math.PI / 2, 1, () => f.add(new THREE.CylinderGeometry(1.95, 1.95, 6.4, 32, 1, false, 0, Math.PI), PLANK, 0, 0, 0)); f.box(6.4, 0.5, 3.9, PLANK, 0, 0.45, 0); for (let i = 0; i < 13; i++) { const a = 0.12 + i * 0.241; f.soft(6.5, 0.07, 0.3, 0.02, i % 2 ? [0x8f5f39, 0xb98352] : [0xa87246, 0xd09c66], 0, 0.55 + Math.sin(a) * 1.96, Math.cos(a) * 1.96, -a + Math.PI / 2) }
      for (const x of [-3.2, -1.6, 1.6, 3.2]) arch(x, 2.03, 0.12, WOOD); for (const x of [-3.22, 3.22]) { f.rod(0.5, 0.5, 0.12, METAL, x, 1.4, 0, 0, 0, Math.PI / 2); f.rod(0.38, 0.38, 0.14, 0x9fdcf0, x, 1.4, 0, 0, 0, Math.PI / 2) }
      f.soft(2.9, 1.95, 1.2, 0.05, [0x8a5a36, 0xb98352], 0, 1.05, 1.7); f.as('glow', () => { for (const x of [-0.98, 0.98]) f.box(0.72, 1.45, 0.02, 0xc9f2f8, x, 1, 2.33); f.box(1.1, 1.5, 0.02, 0xb4e8f4, 0, 0.98, 2.33) }); for (const x of [-1.4, -0.58, 0, 0.58, 1.4]) f.soft(0.09, 1.75, 0.12, 0.03, METAL, x, 1.02, 2.34); for (const y of [0.22, 1.82]) f.soft(2.95, 0.12, 0.14, 0.03, METAL, 0, y, 2.34); for (const x of [-0.12, 0.12]) f.rod(0.025, 0.025, 0.5, 0xf2c75c, x, 1, 2.42)
      f.turn(0, 2.05, 2.3, 0.35, 0, 0, 1, () => { for (let i = 0; i < 8; i++) f.soft(0.4, 0.05, 0.9, 0.02, i % 2 ? 0xffffff : 0xe2564c, -1.4 + i * 0.4, 0.1, 0.1) }) // awning
      f.rod(0.05, 0.05, 1.9, METAL, -2.6, 3.1, 0); for (const [i, c] of [0xe2564c, 0xffd35e, 0x5fbde4].entries()) f.plate([[0, 0], [0.62, -0.13], [0, -0.26]], 0.03, c, -2.58, 4 - i * 0.34, 0); f.tube([[2.3, 2.3, -0.4], [2.3, 3.1, -0.4], [2.3, 3.4, -0.2]], 0.16, METAL)
      for (const [x, z] of [[-3.1, 2.5], [3.1, 2.5]]) { f.lathe([[0.27, 0], [0.33, 0.25], [0.33, 0.45], [0.27, 0.72]], WOOD, x, 0.2, z); for (const y of [0.32, 0.8]) f.ring(0.31, 0.022, METAL, x, y, z, Math.PI / 2) }
    })
    S.put(16.8, 6.3, Math.PI, (f) => { // the sign: a clam holding a burger
      f.shade(0.7); f.rod(0.1, 0.14, 3.6, WOOD, 0, 1.8, 0); f.lathe([[0.4, 0], [0.3, 0.2], [0.14, 0.3]], [0xa79a7c, 0xd8cda9], 0, 0, 0)
      const shell = (y, flip) => { for (let i = -4; i <= 4; i++) f.turn(0, y, 0, 0, 0, -i * 0.3 + (flip ? Math.PI : 0), 1, () => f.egg(0.19, 0.62, 0.13, [0xd9584f, 0xffb29c], 0, 0.62, 0)) }; f.at(0, 3.75, 0, 0, 1, () => { shell(0.12, false); f.soft(0.8, 0.22, 0.4, 0.08, 0xc04a45, 0, 0.06, 0) }); f.soft(2.1, 0.56, 0.12, 0.05, WOOD, 0, 3.2, 0.12); for (const a of [0, Math.PI]) f.at(0, 3.2, 0.12, a, () => f.sign({ t: 'KRUSTY KRAB', at: [0, 0, 0.0625], w: 1.98, h: 0.44, bg: '#f4e2b8', fg: '#c0392f', dim: true, dots: 120 })); burger(f, 0, 4.4, 0.32, 0.62)
    })
    for (const [x, z, a] of [[8.4, 6.4, 0.2], [13.6, 6.6, -0.15]]) S.put(x, z, a, (f) => Boatcar.build(f, x < 10 ? [0xd94f4a, 0xff8f7c] : [0x3f8fc4, 0x8fd4f0]))
    S.put(5.6, 11.6, 0, (f) => { // a table outside: a reel with a parasol
      f.shade(1); f.lathe([[0.32, 0], [0.32, 0.08], [0.12, 0.12], [0.12, 0.66], [0.62, 0.7], [0.62, 0.78], [0, 0.78]], WOOD, 0, 0, 0); f.rod(0.03, 0.03, 1.7, 0xf4efe2, 0, 1.5, 0); parasol(f, 2.2, 0.95, 0xffd35e, 0xffffff); for (let i = 0; i < 3; i++) f.lathe([[0.18, 0], [0.22, 0.2], [0.18, 0.42], [0, 0.42]], PLANK, Math.cos(i * 2.1 + 0.5) * 1.02, 0, Math.sin(i * 2.1 + 0.5) * 1.02); burger(f, 0.2, 0.88, 0.12, 0.26); f.lathe([[0.05, 0], [0.07, 0.17], [0, 0.17]], 0xe2564c, -0.22, 0.78, 0.1)
    })
  }
  function burger (f, x, y, z, s) { f.at(x, y, z, 0, s, () => { f.lathe([[0, -0.36], [0.6, -0.36], [0.72, -0.25], [0.68, -0.14], [0, -0.14]], [0xc9863c, 0xeab468], 0, 0, 0); f.lathe([[0, -0.14], [0.72, -0.14], [0.76, -0.06], [0.72, 0.02], [0, 0.02]], 0x6f412a, 0, 0, 0); for (let i = 0; i < 12; i++) f.egg(0.2, 0.045, 0.13, 0x83cc62, Math.cos(i * 0.524) * 0.65, 0.05 + i % 2 * 0.02, Math.sin(i * 0.524) * 0.65, 0, -i * 0.524); f.rod(0.7, 0.7, 0.05, 0xffc94f, 0, 0.03, 0); f.rod(0.66, 0.66, 0.08, 0xe2564c, 0, 0.11, 0); f.lathe([[0.74, 0.15], [0.74, 0.27], [0.62, 0.47], [0.36, 0.6], [0, 0.64]], [0xd9954a, 0xf4c67e], 0, 0, 0); for (let i = 0; i < 14; i++) { const a = i * 2.4; const r = 0.12 + i * 0.035; f.egg(0.04, 0.02, 0.024, 0xfff3d0, Math.cos(a) * r, 0.655 - r * r * 0.55, Math.sin(a) * r, 0, a) } }) }
  function parasol (f, y, r, a, b) { for (let i = 0; i < 10; i++) f.add(new THREE.ConeGeometry(r, r * 0.42, 3, 1, false, i * Math.PI / 5, Math.PI / 5), i % 2 ? a : b, 0, y, 0); f.ball(r * 0.06, a, 0, y + r * 0.23, 0) }
  function bucket (S) { // nobody ever eats here
    S.put(-11.5, 10.8, Math.PI, (f) => {
      f.shade(2.6); const steel = [0x5b6b80, 0x9fb1c4]; f.lathe([[1.55, 0], [1.6, 0.2], [2.1, 3.3], [2.25, 3.35], [2.25, 3.6], [2.02, 3.62], [1.95, 3.3]], steel, 0, 0, 0); f.rod(1.95, 1.95, 0.05, 0x7d4a58, 0, 3.3, 0); for (let i = 0; i < 9; i++) f.rock(0.42, 0.3, 0.42, [0x7a3f4c, 0xc97a78], Math.cos(i * 2.4) * (0.35 + i * 0.13), 3.4, Math.sin(i * 2.4) * (0.35 + i * 0.13), { seed: i, edged: false, rough: 0.2 })
      for (const y of [0.55, 2.7]) f.ring(1.6 + y * 0.17, 0.05, 0xc3d2de, 0, y, 0, Math.PI / 2); for (let i = 0; i < 20; i++) f.ball(0.05, 0xd8e4ec, Math.cos(i * 0.314) * 2.24, 3.48, Math.sin(i * 0.314) * 2.24); f.tube([[-2.2, 3.4, 0], [-2.05, 4.4, 0], [-1.1, 5.3, 0], [0, 5.6, 0], [1.1, 5.3, 0], [2.05, 4.4, 0], [2.2, 3.4, 0]], 0.09, steel); f.tube([[-0.5, 5.52, 0], [0, 5.62, 0], [0.5, 5.52, 0]], 0.17, 0xd9584f)
      on(f, 1.55, 0, 0, 0.16, () => { f.soft(1.25, 1.75, 0.4, 0.08, 0x3b4658, 0, 0.88, 0); f.as('glow', () => f.box(0.95, 1.4, 0.02, 0xb7f0c4, 0, 0.86, 0.21)); f.soft(0.07, 1.5, 0.08, 0.02, 0x3b4658, 0, 0.86, 0.22) }); for (const k of [1, -1]) on(f, 1.9, 1.85, k * 0.66, 0.16, () => porthole(f, 0.3, 0, 0, 0))
      f.tube([[1.6, 1.6, 0.3], [2.9, 2.2, 0.8], [3.2, 3.3, 1], [2.7, 4.1, 1.5]], 0.13, 0x8397aa); f.ball(0.24, 0xd9584f, 2.7, 4.15, 1.5); for (let i = 0; i < 4; i++) f.egg(0.08, 0.26, 0.1, 0xe9eef2, 2.7 + (i - 1.5) * 0.13, 4.48 - Math.abs(i - 1.5) * 0.05, 1.5); f.egg(0.08, 0.17, 0.1, 0xe9eef2, 2.4, 4.24, 1.5, 0, 0, 0.9) // the big glove
    })
  }

  function dome (S) { // a piece of dry land with an oak
    S.put(-20, -8, 0.9, (f) => {
      f.as('glass', () => f.dome(4, 0xe3faff, 0, 0, 0)); f.ring(4.02, 0.14, METAL, 0, 0.08, 0, Math.PI / 2); for (const a of [0, Math.PI / 2]) f.ring(4.02, 0.035, 0xd8eaf0, 0, 0, 0, 0, a, 0, Math.PI); f.as('glow', () => f.tube([[-2.3, 2.6, 2], [-1.9, 3, 1.95], [-1.3, 3.35, 1.8]], 0.06, 0xffffff, 0.03))
      f.tube([[0, 0, 0], [0.12, 0.9, 0.05], [-0.08, 1.6, 0], [0, 2.1, 0]], 0.36, [0x6d4a30, 0xa87a4e], 0.2); for (let i = 0; i < 6; i++) f.tube([[Math.cos(i) * 0.2, 0.3, Math.sin(i) * 0.2], [Math.cos(i) * 0.85, 0, Math.sin(i) * 0.85]], 0.14, 0x7a5436, 0.04); for (const [x, y, z, r] of [[0, 2.7, 0, 0.95], [0.85, 2.35, 0.3, 0.68], [-0.8, 2.4, 0.2, 0.7], [0.1, 2.3, -0.85, 0.68], [-0.1, 2.2, 0.85, 0.6]]) f.rock(r, r * 0.75, r, [0x3f8a3f, 0x9cd866], x, y, z, { seed: x * 5 + 3, rough: 0.16, edged: false })
      f.lathe([[0.2, 0], [0.2, 0.32], [0, 0.32]], 0x4b3524, 0.28, 0.35, 0.3, 0.2); f.at(1.7, 0, 1.4, 0.4, 1, () => { for (const x of [-0.45, 0.45]) f.soft(0.07, 0.42, 0.5, 0.02, 0xe2564c, x, 0.2, 0); for (let i = 0; i < 4; i++) f.soft(1.15, 0.05, 0.13, 0.02, WOOD, 0, 0.42, -0.22 + i * 0.15) }); for (let i = 0; i < 14; i++) f.ball(0.06, [0xffffff, 0xffd35e, 0xf59ab0][i % 3], Math.cos(i * 2.4) * (1.4 + i * 0.13), 0.12, Math.sin(i * 2.4) * (1.4 + i * 0.13))
      f.rod(0.85, 0.85, 1.7, METAL, 0, 0.85, 4.3, 0, 0, 0); f.dome(0.85, METAL, 0, 1.7, 4.3); porthole(f, 0.42, 0, 1.1, 5.12); f.ring(0.88, 0.05, 0xe6f2f6, 0, 1.65, 4.3, Math.PI / 2)
    })
  }

  function beach (S) { // round the lagoon at (4, 25)
    const shade = (dx, dz, a, b, lean) => S.put(dx, dz, dx, (f) => { f.shade(1.3); f.turn(0, 0, 0, lean, 0, 0, 1, () => { f.rod(0.035, 0.035, 2.3, 0xfff8ea, 0, 1.1, 0); parasol(f, 2.15, 1.25, a, b) }); f.soft(0.85, 0.05, 1.8, 0.02, b === 0xffffff ? a : b, 1.1, 0.03, 0.2, 0, 0.2); for (let i = 0; i < 4; i++) f.soft(0.86, 0.055, 0.16, 0.02, 0xffffff, 1.1 + (-0.6 + i * 0.4) * 0.2, 0.034, 0.2 - 0.6 + i * 0.4, 0, 0.2); f.soft(0.5, 0.14, 0.28, 0.06, 0xffffff, 1, 0.1, -0.5, 0, 0.2) })
    shade(-7, 18, 0xe2564c, 0xffffff, 0.15); shade(10.2, 15.6, 0x4fb8dc, 0xfff0a8, -0.12); shade(15.5, 22, 0xf59ab0, 0xffffff, 0.1); shade(-6.5, 29, 0x7fd0a8, 0xffffff, -0.1)
    S.put(-3.2, 16.6, -2.6, (f) => { // the lifeguard's chair
      f.shade(1); for (const x of [-0.5, 0.5]) { f.tube([[x * 1.3, 0, 0.55], [x, 1.9, 0.2]], 0.05, 0xfffaf0); f.tube([[x * 1.3, 0, -0.65], [x, 2.7, -0.3]], 0.05, 0xfffaf0) } for (let i = 0; i < 5; i++) f.soft(1.15 - i * 0.04, 0.06, 0.09, 0.02, 0xe2564c, 0, 0.3 + i * 0.35, 0.5 - i * 0.07); f.soft(1.15, 0.08, 0.7, 0.03, 0xe2564c, 0, 1.9, 0); f.soft(1.1, 0.7, 0.07, 0.03, [0xe2564c, 0xff9080], 0, 2.35, -0.28); f.ring(0.26, 0.085, 0xffffff, 0.72, 1.5, 0.1, 0, Math.PI / 2); for (let i = 0; i < 4; i++) f.turn(0.72, 1.5, 0.1, i * 1.57, 0, 0, 1, () => f.soft(0.2, 0.1, 0.19, 0.03, 0xe2564c, 0, 0.26, 0)); f.rod(0.03, 0.03, 1.3, 0xfffaf0, -0.55, 3.1, -0.3); f.plate([[0, 0], [0.6, -0.17], [0, -0.34]], 0.03, 0xffd35e, -0.53, 3.7, -0.3)
    })
    S.put(3, 14.9, 0.4, (f) => { // a sand castle
      f.shade(0.9); const sand = [0xe0bd78, 0xffe9b4]; f.lathe([[1, 0], [0.92, 0.16], [0, 0.18]], sand, 0, 0, 0); for (const [x, z, h] of [[-0.45, -0.35, 0.6], [0.45, -0.35, 0.6], [-0.45, 0.4, 0.5], [0.45, 0.4, 0.5], [0, -0.05, 0.95]]) { f.lathe([[0.2, 0.15], [0.17, h], [0.22, h + 0.02], [0.22, h + 0.09], [0, h + 0.09]], sand, x, 0, z); for (let i = 0; i < 6; i++) f.soft(0.07, 0.08, 0.06, 0.015, 0xffe9b4, x + Math.cos(i * 1.047) * 0.18, h + 0.12, z + Math.sin(i * 1.047) * 0.18, 0, -i * 1.047) } for (const [x, z, w, r] of [[0, -0.38, 0.7, 0], [0, 0.42, 0.7, 0], [-0.46, 0, 0.6, 1.57], [0.46, 0, 0.6, 1.57]]) f.soft(w, 0.32, 0.12, 0.03, sand, x, 0.3, z, 0, r); f.rod(0.012, 0.012, 0.35, 0xffffff, 0, 1.2, -0.05); f.plate([[0, 0], [0.2, -0.06], [0, -0.12]], 0.01, 0xe2564c, 0, 1.36, -0.05); f.lathe([[0.12, 0], [0.17, 0.3], [0.15, 0.3], [0, 0.04]], 0x4fb8dc, 1.1, 0, 0.5); f.star(0.13, 0xff9a6a, -0.95, 0.06, 0.65, -Math.PI / 2)
    })
    S.put(-9.5, 23.5, 1.2, (f) => { for (const x of [-2.4, 2.4]) { f.rod(0.05, 0.06, 2.1, WOOD, x, 1.05, 0); f.ball(0.08, 0xffd35e, x, 2.12, 0) } for (let i = 0; i < 13; i++) f.box(0.018, 0.8, 0.018, 0xffffff, -2.35 + i * 0.39, 1.6, 0); for (let i = 0; i < 4; i++) f.box(4.8, 0.022, 0.022, 0xffffff, 0, 1.22 + i * 0.26, 0) }) // the net
    for (const [i, [a, b]] of [[0xffd35e, 0xe2564c], [0x5fbde4, 0xffffff], [0xf59ab0, 0x7fd0a8]].entries()) S.put(12.6 + i * 0.75, 18.2 + i * 0.1, -0.5, (f) => { f.shade(0.35); f.turn(0, 0, 0, -0.12, 0, 0, 1, () => { f.egg(0.27, 1.15, 0.05, a, 0, 1.05, 0); f.egg(0.06, 1.1, 0.056, b, 0, 1.05, 0); f.plate([[0, 0], [0.02, 0.26], [0.2, 0.05]], 0.02, b, 0, 0.3, -0.12, 0, Math.PI / 2, 0, 0.005) }) }) // surfboards
    S.put(8.4, 17.9, -0.6, (f) => { // the ice cream cart, on four wheels
      f.shade(0.95); f.soft(1.5, 0.8, 0.8, 0.12, [0xffb8cc, 0xfff2f4], 0, 0.75, 0); f.soft(1.6, 0.08, 0.9, 0.03, 0xffffff, 0, 1.18, 0); for (const x of [-0.48, 0.48]) { f.rod(0.03, 0.03, 0.92, 0x8a97a6, x, 0.3, 0, Math.PI / 2); for (const z of [-0.46, 0.46]) { f.ring(0.25, 0.05, 0x5fbde4, x, 0.3, z); f.ball(0.06, 0xffd35e, x, 0.3, z + Math.sign(z) * 0.03); for (let i = 0; i < 4; i++) f.rod(0.014, 0.014, 0.5, 0xffffff, x, 0.3, z, 0, 0, i * 0.785) } } for (const x of [-0.7, 0.7]) f.rod(0.025, 0.025, 1.2, 0xffffff, x, 1.8, 0); for (let i = 0; i < 6; i++) f.soft(0.3, 0.06, 1.15, 0.025, i % 2 ? 0xffffff : 0xf59ab0, -0.75 + i * 0.3, 2.4, 0); f.cone(0.15, 0.4, [0xc98a4a, 0xecbc78], 0, 1.45, 0.05, Math.PI); f.ball(0.17, 0xffb3cf, 0, 1.72, 0.05); f.ball(0.13, 0xfff3c8, 0, 1.9, 0.05); f.ball(0.04, 0xe2564c, 0, 2.05, 0.05); for (const [i, c] of [0x8fe0c0, 0xffd35e, 0xc79af0].entries()) f.lathe([[0.1, 0], [0.12, 0.12], [0, 0.17]], c, -0.55 + i * 0.16 + (i > 1 ? 0.75 : 0), 1.22, 0.1)
    })
    S.mover((g) => { g.add(Shapes.form((f) => { for (let i = 0; i < 6; i++) f.add(new THREE.SphereGeometry(0.3, 6, 14, i * Math.PI / 3, Math.PI / 3), [0xe2564c, 0xffffff, 0x4fb8dc, 0xffffff, 0xffd35e, 0xffffff][i]) })); return (t) => { const k = (t * 0.5) % 2; const u = k < 1 ? k : 2 - k; const h = 4 * (k % 1) * (1 - k % 1); const s = Math.sin(1.2); const c = Math.cos(1.2); const l = -2 + u * 4; g.position.set(-9.5 + l * s, 1.2 + h * 2, 23.5 + l * c); g.rotation.set(t * 2, t, 0) } }) // the ball over the net
    S.mover((g) => { g.add(Shapes.form((f) => { f.ring(0.55, 0.2, [0xffd35e, 0xfff0b0], 0, 0.1, 0, Math.PI / 2); f.tube([[0.5, 0.15, 0], [0.75, 0.5, 0], [0.68, 0.85, 0], [0.9, 0.9, 0]], 0.12, 0xffd35e, 0.09); f.cone(0.07, 0.2, 0xff914d, 1.05, 0.88, 0, 0, 0, -Math.PI / 2); f.ball(0.03, 0x2b2b2e, 0.86, 0.98, 0.08) })); return (t) => { g.position.set(4 + Math.cos(t * 0.09) * 3.5, 0.02 + Math.sin(t * 1.4) * 0.04, 24.5 + Math.sin(t * 0.11) * 3); g.rotation.set(0, t * 0.2, Math.sin(t * 1.1) * 0.06) } }) // a rubber duck adrift
    for (const [dx, dz] of [[-5.5, 21.5], [13, 27], [1, 33.5]]) S.put(dx, dz, dx, (f) => palm(f))
  }
  function palm (f) { f.shade(1.1); for (let i = 0; i < 9; i++) f.lathe([[0.17 - i * 0.008, 0], [0.22 - i * 0.008, 0.36], [0.1, 0.38]], [0x9a6b3f, 0xd3a368], Math.sin(i * 0.13) * i * 0.08, i * 0.34, 0, 0, 0, -i * 0.03); const x = 0.63; for (let i = 0; i < 8; i++) { const a = i * 0.785; f.turn(x, 3.1, 0, 0, a, 0, 1, () => { f.tube([[0, 0, 0], [0.6, 0.35, 0], [1.25, 0.15, 0], [1.7, -0.45, 0]], 0.045, 0x4fa35a, 0.015); for (let k = 1; k < 9; k++) { const u = k / 9; const px = 1.7 * u; const py = 1.35 * u - 1.62 * u * u; for (const s of [1, -1]) f.turn(px, py, 0, s * 0.55, s * -0.5, 0, 1, () => f.egg(0.09, 0.015, 0.34 * (1.1 - u * 0.6), [0x3f9a55, 0x8fd46c], 0, 0, s * 0.28)) } }) } for (let i = 0; i < 3; i++) f.ball(0.14, [0x6d4326, 0x9c6a40], x + Math.cos(i * 2.1) * 0.2, 2.95, Math.sin(i * 2.1) * 0.2) }

  function fields (S) { // where the jellyfish are
    S.put(-3.2, -13, 0.25, (f) => { f.shade(0.5); for (const x of [-0.75, 0.75]) f.rod(0.06, 0.08, 1.5, WOOD, x, 0.75, 0); f.soft(1.9, 0.75, 0.1, 0.04, PLANK, 0, 1.35, 0); f.soft(1.9, 0.03, 0.11, 0.01, 0x8a5a36, 0, 1.35, 0); jelly(f, 0, 1.4, 0.08, 0.42, 0xf28fbd) })
    const HILLS = [[-11, -20, 1], [9, -22, 1.2], [-1, -29, 1.35], [17, -17, 0.8]]
    for (const [i, [dx, dz, s]] of HILLS.entries()) S.put(dx, dz, i, (f) => { f.shade(4); f.rock(4, 1.5, 3.4, [0x55b088, 0xa9e39a], 0, 0, 0, { seed: i + 3, rough: 0.12, edged: false }); for (let k = 0; k < 7; k++) f.lathe([[0.03, 0], [0.03, 0.3], [0.16, 0.34], [0.1, 0.43], [0, 0.45]], [0x6fbf77, 0xffa6cf], Math.cos(k * 2.4) * k * 0.35, 1.35 - k * k * 0.018, Math.sin(k * 2.4) * k * 0.33) }, { s })
    const colors = [[0xe85f92, 0xffb0c8], [0x9a6fe0, 0xd9bdfc], [0xf28a3c, 0xffc98a], [0x3fb0cf, 0xa8ecf4], [0xf2c23f, 0xfff0a4]]
    const o = Planet.get('sponge'); const town = [...Object.values(Spots.city), ...Object.values(Spots.fair)].flat().map((q) => Walk.far(o, q)) // the city round the back (bikini_city.js)
    const clear = (x, z) => town.every(([a, b]) => Walk.apart(o, { x: o.mid[0] + x, z: o.mid[1] + z }, { x: o.mid[0] + a, z: o.mid[1] + b }) > 4.3)
    const open = (x, z) => clear(x, z) && HILLS.every(([a, b, s]) => Math.hypot(x - a, z - b) > 4.6 * s) && Math.abs(z - road(x)) > 2.6 && Math.hypot(x - 9, z + 6) > 4 && Math.hypot(x, z + 7) > 3.6 && Math.hypot(x + 9.5, z + 5.6) > 3.8 && !(Math.abs(x - 11) < 6.6 && z > 3 && z < 15) && !(Math.abs(x + 11.5) < 4.5 && z > 3 && z < 14) && Math.hypot(x + 20, z + 8) > 6 && Math.hypot(x - 4, z - 25) > 14.5 && Math.hypot(x + 4, z - 10) > 4 && Math.hypot(x, z - 9) > 5 && Math.hypot(x - 1, z + 15.5) > 3.5 && Math.hypot(x - 6.5, z + 0.5) > 2.5
    for (let i = 0; i < 120; i++) { const a = i * 2.39996; const r = 4 + Math.sqrt(i / 120) * 33; const x = Math.cos(a) * r; const z = Math.sin(a) * r; if (open(x, z)) S.put(x, z, a, (f) => coral(f, i, colors[i * 3 % 5]), { s: near(0.8, 1.35) }) }
    for (const [dx, dz] of [[-5.2, 5.2], [4.6, -1.3], [-15.6, 4], [18.6, 0.6], [-4.8, -2.2]]) S.put(dx, dz, 0, (f) => { f.shade(0.3); f.lathe([[0.17, 0], [0.12, 0.15], [0.055, 0.25], [0.05, 2.3], [0.1, 2.36]], METAL, 0, 0, 0); f.as('glow', () => f.ball(0.2, 0xfff6cf, 0, 2.56, 0)); f.lathe([[0.24, 0], [0.12, 0.1], [0, 0.14]], METAL, 0, 2.7, 0) })
    S.put(-17, -1.8, 0.7, (f) => { f.shade(1.1); f.turn(0, 0.95, 0, 0, 0, 0.5, 1, () => { f.rod(0.1, 0.12, 1.9, 0x7f8c99, 0, 0, 0); f.ring(0.2, 0.06, 0x7f8c99, 0, 1.12, 0); f.rod(0.07, 0.07, 1.1, 0x7f8c99, 0, 0.72, 0, 0, 0, Math.PI / 2); f.ring(0.75, 0.1, 0x7f8c99, 0, -0.3, 0, 0, 0, Math.PI, Math.PI); for (const k of [1, -1]) f.cone(0.18, 0.34, 0x7f8c99, k * 0.75, -0.22, 0, 0, 0, k * 0.3) }) }) // an old anchor
  }
  function coral (f, i, c) {
    f.shade(0.6); if (i % 5 === 0) { for (let k = 0; k < 7; k++) { const h = near(0.5, 1.25); const x = Math.cos(k * 2.4) * k * 0.075; const z = Math.sin(k * 2.4) * k * 0.075; f.lathe([[0.1, 0], [0.085, h * 0.5], [0.12, h], [0.1, h + 0.04], [0.065, h], [0.05, h - 0.12]], c, x, 0, z) } } else if (i % 5 === 1) { const grow = (x, y, a, l, w, n) => { const x1 = x + Math.sin(a) * l; const y1 = y + Math.cos(a) * l; f.tube([[x, y, 0], [(x + x1) / 2 + 0.02, (y + y1) / 2, 0.03], [x1, y1, 0]], w, c, w * 0.7); if (n) { grow(x1, y1, a - 0.45, l * 0.75, w * 0.7, n - 1); grow(x1, y1, a + 0.4, l * 0.72, w * 0.7, n - 1) } else f.ball(w * 1.05, c[1], x1, y1, 0) }; grow(0, 0, 0, 0.42, 0.09, 3) } else if (i % 5 === 2) { f.rock(0.55, 0.42, 0.5, c, 0, 0.2, 0, { seed: i, rough: 0.08, edged: false }); for (let k = 0; k < 16; k++) { const a = k * 2.4; const e = 0.25 + k * 0.075; f.ball(0.055, 0xffffff, Math.cos(a) * Math.sin(e) * 0.55, 0.2 + Math.cos(e) * 0.43, Math.sin(a) * Math.sin(e) * 0.52) } } else if (i % 5 === 3) { for (let k = 0; k < 5; k++) { const a = k * 1.257; const h = near(0.9, 1.9); f.tube([[Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], [Math.cos(a) * 0.2 + 0.08, h * 0.35, Math.sin(a) * 0.2], [Math.cos(a) * 0.2 - 0.08, h * 0.7, Math.sin(a) * 0.2], [Math.cos(a) * 0.3, h, Math.sin(a) * 0.3]], 0.075, [0x2f8f6f, 0x9be08d], 0.02) } } else { f.lathe([[0.05, 0], [0.1, 0.3], [0.5, 0.62], [0.56, 0.7], [0.48, 0.66], [0.06, 0.36]], c, 0, 0, 0); f.lathe([[0.05, 0], [0.07, 0.16], [0.3, 0.33], [0.34, 0.39], [0.05, 0.22]], c, 0.5, 0, 0.25) }
  }
  function jelly (f, x, y, z, s, c) { f.at(x, y, z, 0, s, () => { f.lathe([[0, 0.62], [0.24, 0.58], [0.42, 0.42], [0.5, 0.18], [0.47, 0.02], [0.4, -0.02], [0.3, 0.05], [0, 0.1]], [0xe86fa8, 0xffc0dc], 0, 0, 0); for (let i = 0; i < 9; i++) f.ball(0.075, 0xc75a9e, Math.cos(i * 2.4) * (0.1 + i * 0.032), 0.6 - i * i * 0.0052, Math.sin(i * 2.4) * (0.1 + i * 0.032)); for (let i = 0; i < 12; i++) f.ball(0.07, 0xffb0d4, Math.cos(i * 0.524) * 0.45, 0, Math.sin(i * 0.524) * 0.45) }) }

  function alive (S) {
    const bell = () => Shapes.form((f) => jelly(f, 0, 0, 0, 1, 0)); const arm = () => Shapes.form((f) => f.tube([[0, 0, 0], [0.07, -0.25, 0], [-0.06, -0.5, 0], [0.05, -0.75, 0], [-0.02, -0.95, 0]], 0.035, [0xc06ae0, 0xffa8d6], 0.015))
    for (let i = 0; i < 9; i++) S.mover((g) => {
      const b = bell(); const arms = [0, 1, 2, 3].map((k) => { const a = arm(); a.position.set(Math.cos(k * 1.57 + 0.78) * 0.2, 0.05, Math.sin(k * 1.57 + 0.78) * 0.2); g.add(a); return a }); g.add(b); g.scale.setScalar(0.62 + i % 3 * 0.12)
      const x = i < 7 ? -1 + (i % 4) * 3.4 - 4 : 6 - i * 0.6; const z = i < 7 ? -16 - (i % 3) * 3 : 5
      return (t) => { const a = t * 0.16 + i * 1.7; const p = Math.sin(t * 2.6 + i); g.position.set(x + Math.cos(a) * 2.4, 2.1 + i % 3 * 0.7 + Math.sin(t * 0.8 + i) * 0.35 + p * 0.06, z + Math.sin(a * 1.1) * 2); g.rotation.set(Math.sin(a) * 0.18, a, Math.cos(a) * 0.14); b.scale.set(1 + p * 0.09, 1 - p * 0.13, 1 + p * 0.09); arms.forEach((m, k) => { m.rotation.set(Math.sin(t * 2.6 + k + i) * 0.28, 0, Math.cos(t * 2.1 + k) * 0.2) }) }
    })
    S.mover((g) => { // somebody on the way to work
      g.add(Shapes.form((f) => { Boatcar.build(f, [0x3f9d68, 0xa4e3a0], false); Boatcar.driver(f) })); const round = Boatcar.WHEELS.map((at) => { const w = Shapes.form(Boatcar.wheel); w.position.set(...at); g.add(w); return w })
      return (t) => { const x = 26 - (t * 1.5) % 52; const slope = Math.cos(x * 0.16) * 0.256; g.position.set(x, Math.abs(Math.sin(t * 7)) * 0.025, road(x) - 0.75); g.rotation.set(0, Math.atan2(-1, -slope), 0); g.visible = Math.abs(x) < 25; for (const w of round) w.rotation.x = t * 1.5 / 0.29 }
    })
    S.mover((g) => { // the snail
      const body = Shapes.form((f) => { f.egg(0.17, 0.09, 0.42, [0x7fc7c0, 0xb8ecdc], 0, 0.08, 0); f.lathe([[0, -0.17], [0.2, -0.13], [0.3, 0], [0.2, 0.13], [0, 0.17]], [0xe0788c, 0xffc2c4], 0, 0.36, 0.06, 0, 0, Math.PI / 2); for (let i = 0; i < 16; i++) { const a = i * 0.75; const r = 0.27 - i * 0.016; for (const k of [1, -1]) f.ball(0.034 - i * 0.001, 0xb0466a, k * (0.075 + i * 0.006), 0.36 + Math.sin(a) * r, 0.06 + Math.cos(a) * r) } for (const k of [1, -1]) { f.rod(0.018, 0.022, 0.3, 0x8fd3c8, k * 0.07, 0.27, -0.33, 0.12); f.ball(0.06, 0xfff2a0, k * 0.07, 0.44, -0.35); f.ball(0.03, 0xd9404c, k * 0.07, 0.44, -0.4) } }); g.add(body)
      return (t) => { const a = t * 0.07; g.position.set(11.6 + Math.cos(a) * 0.9, 0, -1.3 + Math.sin(a) * 0.5); g.rotation.y = -a + Math.PI; body.scale.z = 1 + Math.sin(t * 2) * 0.05 }
    })
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x88ccdd, transparent: true, opacity: 0.35, depthWrite: false }); const geo = new THREE.SphereGeometry(1, 12, 9); const shine = new THREE.MeshBasicMaterial({ color: 0xffffff })
    for (let n = 0; n < 9; n++) S.mover((g) => { // bubbles, always, from here and there
      g.position.set(...[[3, 0.4], [-3.4, 2.6], [-15.5, 4.5], [3.6, -9.4], [5.2, -5.6], [-7.4, 5.6], [-14.5, -8.5], [13.4, -3.4], [19.5, 4.6]][n].flatMap((v, k) => k ? [0, v] : [v])); const all = Array.from({ length: 4 }, (_, i) => { const b = new THREE.Mesh(geo, m); const s = new THREE.Mesh(geo, shine); s.scale.setScalar(0.18); s.position.set(-0.45, 0.5, 0.55); b.add(s); b.k = n * 4 + i; g.add(b); return b })
      return (t) => { for (const b of all) { const k = (t * 0.06 + b.k * 0.29) % 1; b.position.set(Math.sin(t + b.k) * 0.25 + (b.k % 4 - 1.5) * 0.4, k * 9, Math.cos(t * 0.8 + b.k) * 0.25); b.scale.setScalar(Math.max(0.001, (0.07 + b.k % 4 * 0.05) * Math.min(1, k * 9, (1 - k) * 14))) } }
    })
  }
  return { build (S) { random = Shapes.random(99); pineapple(S); moai(S); rock(S); restaurant(S); bucket(S); dome(S); beach(S); fields(S); alive(S) } }
})()
