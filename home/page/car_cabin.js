// Inside your car: pale seats with stitched seams, a bare board with a strip of wood that runs on into the doors, one large screen, a
// wheel with two little rollers, two trays that charge a telephone, a thin line of light for the night. Everything the same lacquer
// as outside (car_paint.js), lit from its own lamps.
/* global CarPaint, THREE */
'use strict'
const CarCabin = (() => {
  const C = { SCREEN: [0, 0.788, -0.4125, -0.16, 0] }; const { PI, cos, sin, abs, sign } = Math; const H = PI / 2; const both = [1, -1]
  const SOFT = 0xe6e2d9; const SHADE = 0xcfc9bd; const SEAM = 0xa8a196; const INK = 0x17191e; const TRIM = 0x25282f; const CARPET = 0x1c1e23; const WOOD = [0x7a5a3c, 0xa88058]; const STEEL = 0xaab2bc
  // a cushion: a box blown up a little, narrower to one end
  const cushion = (w, h, d, puff = 0.6, taper = 0) => { const g = new THREE.SphereGeometry(1, 16, 12); const p = g.attributes.position; const q = (v, e) => sign(v) * abs(v) ** e; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const v = q(y, puff); p.setXYZ(i, q(x, puff) * w / 2 * (1 - taper * (v * 0.5 + 0.5)), v * h / 2, q(z, puff) * d / 2) } g.computeVertexNormals(); return g }

  function seat (f, coat, x, z, wide = 0.38) {
    f.at(x, 0, z, () => {
      coat(0.05, () => {
        f.add(cushion(wide * 0.66, 0.1, 0.42, 0.45), SOFT, 0, 0.275, 0); for (const s of both) f.add(cushion(wide * 0.24, 0.12, 0.42, 0.55), SHADE, s * wide * 0.4, 0.285, 0)
        f.turn(0, 0.3, 0.2, 0.16, 0, 0, () => { f.add(cushion(wide * 0.64, 0.5, 0.09, 0.45, 0.1), SOFT, 0, 0.26, 0.03); for (const s of both) f.add(cushion(wide * 0.23, 0.46, 0.12, 0.55, 0.2), SHADE, s * wide * 0.39, 0.23, 0.015); f.add(cushion(0.2, 0.12, 0.07, 0.55), SOFT, 0, 0.59, 0.035); for (const s of both) f.rod(0.007, 0.007, 0.06, STEEL, s * 0.045, 0.52, 0.04); f.soft(wide * 0.8, 0.44, 0.02, 0.008, TRIM, 0, 0.26, 0.075) })
      })
      coat(0, () => { for (const k of [-0.09, 0, 0.09]) f.box(wide * 0.56, 0.003, 0.004, SEAM, 0, 0.3265, k); f.turn(0, 0.3, 0.2, 0.16, 0, 0, () => { for (const k of [0.14, 0.24, 0.34]) f.box(wide * 0.54, 0.004, 0.003, SEAM, 0, k, -0.0155) }); f.box(wide * 0.7, 0.12, 0.34, INK, 0, 0.21, 0.02) })
    })
  }
  function room (f, coat) {
    coat(0, () => { f.box(1.06, 0.02, 1.9, CARPET, 0, 0.19, 0.2); for (const [x, z] of [[-0.29, -0.2], [0.29, -0.2], [-0.29, 0.6], [0.29, 0.6]]) f.soft(0.36, 0.012, 0.36, 0.005, 0x2b2e35, x, 0.205, z); f.box(1.08, 0.5, 0.02, 0x101216, 0, 0.42, -0.66) })
    // the board
    coat(0.12, () => { f.add(cushion(1.03, 0.08, 0.3, 0.35), TRIM, 0, 0.752, -0.57); f.soft(1.1, 0.15, 0.1, 0.03, SOFT, 0, 0.62, -0.5); f.soft(1.06, 0.1, 0.12, 0.03, TRIM, 0, 0.52, -0.54); f.box(1.08, 0.008, 0.012, 0x050608, 0, 0.7, -0.45) })
    coat(0.45, () => f.soft(1.09, 0.028, 0.03, 0.01, WOOD, 0, 0.722, -0.462)); coat(0, () => { for (let k = -4; k <= 4; k++) f.box(0.1, 0.0015, 0.002, 0x6a4c30, k * 0.118, 0.72 + 0.005 * sin(k * 5), -0.446) })
    // the doors, wood and light running on along them
    for (const s of both) {
      coat(0.05, () => { for (const [z, long] of [[-0.14, 0.62], [0.4, 0.44]]) { f.soft(0.035, 0.34, long, 0.014, SHADE, s * 0.545, 0.5, z); f.add(cushion(0.075, 0.05, long * 0.62, 0.5), SOFT, s * 0.515, 0.55, z + 0.03); f.soft(0.05, 0.075, long * 0.7, 0.012, TRIM, s * 0.525, 0.33, z) } }); coat(0.45, () => f.soft(0.02, 0.025, 1.2, 0.008, WOOD, s * 0.532, 0.655, 0.18))
      coat(1.3, () => { for (const z of [-0.2, 0.47]) f.soft(0.014, 0.014, 0.075, 0.005, STEEL, s * 0.52, 0.61, z) }); coat(0.1, () => { for (const z of [-0.36, 0.36]) f.add(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 20).rotateZ(H), 0x33373f, s * 0.524, 0.42, z) })
    }
    // between the seats: two trays, two cups' places, where the elbow rests
    coat(0.2, () => { f.soft(0.2, 0.2, 0.96, 0.03, TRIM, 0, 0.3, 0); for (const s of both) f.turn(s * 0.045, 0.41, -0.32, 0.35, 0, 0, () => f.soft(0.078, 0.006, 0.15, 0.003, 0x3b3f48, 0, 0, 0)) }); coat(0.05, () => f.add(cushion(0.19, 0.06, 0.34, 0.45), SOFT, 0, 0.415, 0.27)); coat(1.2, () => { for (const z of [-0.14, -0.03]) f.add(new THREE.TorusGeometry(0.036, 0.004, 6, 22).rotateX(H), STEEL, 0, 0.402, z) }); coat(0, () => { for (const z of [-0.14, -0.03]) f.rod(0.035, 0.035, 0.004, 0x050608, 0, 0.401, z) })
    coat(0.3, () => { f.turn(0.045, 0.418, -0.32, 0.35, 0, 0, () => f.soft(0.062, 0.007, 0.125, 0.003, 0x20304e, 0, 0.004, 0)) }) // somebody's telephone, a blue one
    coat(1.2, () => { f.turn(0.22, 0.27, -0.5, 0.5, 0, 0, () => f.soft(0.075, 0.05, 0.012, 0.006, STEEL, 0, 0, 0)); f.turn(0.34, 0.27, -0.5, 0.35, 0, 0, () => f.soft(0.045, 0.11, 0.012, 0.006, STEEL, 0, 0, 0)) }) // pedals
    seat(f, coat, -0.28, 0.17); seat(f, coat, 0.28, 0.17)
    // the back seat, for three
    coat(0.05, () => { for (const x of [-0.214, 0, 0.214]) { f.add(cushion(0.208, 0.11, 0.38, 0.45), x ? SOFT : SHADE, x, 0.3, 0.86); f.turn(x, 0.33, 1.02, 0.24, 0, 0, () => { f.add(cushion(0.208, 0.44, 0.1, 0.45), x ? SOFT : SHADE, 0, 0.2, 0.02); f.add(cushion(0.17, 0.09, 0.06, 0.55), SOFT, 0, 0.45, 0.03) }) } f.box(1.0, 0.02, 0.24, CARPET, 0, 0.745, 1.24) })
    coat(0, () => { for (const x of [-0.214, 0.214]) for (const k of [0.12, 0.22, 0.32]) f.turn(x, 0.33, 1.02, 0.24, 0, 0, () => f.box(0.16, 0.004, 0.003, SEAM, 0, k, -0.0335)) })
    // the screen's back and foot, the mirror, sun blinds
    coat(0.8, () => { f.turn(0, 0.788, -0.42, -0.16, 0, 0, () => f.soft(0.342, 0.202, 0.013, 0.006, 0x090a0d, 0, 0, 0)); f.tube([[0, 0.76, -0.435], [0, 0.73, -0.49]], 0.018, INK) }); coat(0.4, () => { f.soft(0.2, 0.052, 0.016, 0.008, INK, 0, 1.115, -0.2, 0.3); f.tube([[0, 1.13, -0.2], [0, 1.17, -0.17]], 0.007, INK) }); coat(1.75, () => f.soft(0.186, 0.04, 0.004, 0.002, 0x8d99a8, 0, 1.113, -0.191, 0.3))
    coat(0.05, () => { for (const x of [-0.24, 0.24]) f.soft(0.26, 0.01, 0.1, 0.004, 0xd8d3c8, x * 0.8, 1.125, -0.06, 0.3) })
    // tissues for whoever cries at films, and a small whale that hangs from the mirror
    coat(0.05, () => { f.add(cushion(0.05, 0.034, 0.075, 0.9), 0x4a86c0, 0.035, 1.045, -0.185); f.egg(0.018, 0.01, 0.028, 0xe8f0f6, 0.035, 1.036, -0.2); for (const s of both) f.egg(0.018, 0.004, 0.012, 0x4a86c0, 0.035 + s * 0.014, 1.052, -0.143, 0, s * 0.6); f.rod(0.0015, 0.0015, 0.035, 0xe8e2d2, 0.035, 1.079, -0.185); f.soft(0.12, 0.05, 0.09, 0.01, 0x2f4d86, -0.36, 0.745 + 0.028, 1.23); f.egg(0.03, 0.03, 0.02, 0xffffff, -0.36, 0.805, 1.23) })
  }
  C.build = (g, parts) => {
    const cloth = CarPaint.make('CABIN'); g.add(CarPaint.mesh(cloth, room))
    const wheel = CarPaint.mesh(cloth, (f, coat) => {
      coat(0.12, () => { f.add(new THREE.TorusGeometry(0.126, 0.0145, 14, 54), 0x1b1d23, 0, 0, 0); f.add(cushion(0.105, 0.075, 0.035, 0.6), 0x24272e, 0, -0.004, -0.002); for (const s of both) f.turn(s * 0.085, -0.002, 0, 0, 0, s * 0.06, () => f.soft(0.09, 0.03, 0.014, 0.006, 0x1b1d23, 0, 0, 0)); f.soft(0.034, 0.08, 0.013, 0.006, 0x1b1d23, 0, -0.078, 0) })
      coat(1.25, () => { for (const s of both) f.add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.011, 14), STEEL, s * 0.066, 0, 0.012); f.add(new THREE.TorusGeometry(0.0128, 0.0018, 6, 20), STEEL, 0, -0.004, 0.0165) }); coat(0, () => { for (let k = 0; k < 4; k++) f.add(new THREE.TorusGeometry(0.1262, 0.0149, 6, 3, 0.02), 0x44484f, 0, 0, 0, 0, 0, k * H + 0.75) })
    })
    const stem = new THREE.Group(); stem.position.set(0.27, 0.7, -0.27); stem.rotation.x = -0.42; stem.add(wheel); stem.add(CarPaint.mesh(cloth, (f, coat) => coat(0.15, () => { f.add(new THREE.CylinderGeometry(0.026, 0.034, 0.16, 18).rotateX(H), 0x17191e, 0, -0.004, -0.09); for (const s of both) f.turn(s * 0.055, 0.012, -0.03, 0, 0, s * 0.3, () => f.soft(0.075, 0.012, 0.01, 0.004, 0x23262d, 0, 0, 0)) }))); g.add(stem); parts.wheel = wheel
    // the thin line of light, from door to door
    const glow = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x9cc4ff, opacity: 0.8 })); const tube = new THREE.CatmullRomCurve3([[-0.525, 0.638, 0.7], [-0.525, 0.638, -0.3], [-0.5, 0.688, -0.44], [0, 0.702, -0.447], [0.5, 0.688, -0.44], [0.525, 0.638, -0.3], [0.525, 0.638, 0.7]].map((p) => new THREE.Vector3(...p))); glow.geometry = new THREE.TubeGeometry(tube, 60, 0.0035, 5); glow.userData.kind = 'glow'; g.add(glow); parts.line = glow
  }
  return C
})()
window.CarCabin = CarCabin
