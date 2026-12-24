// Your own little car: a black electric family car with a round back, as one sees them all over Tokyo. No maker's name on it. It looks
// to -z, the ground is y = 0, the seat at the wheel is on the right as in Japan. Its parts that move or light up are handed out with it.
/* global THREE, POSES, Shapes */
'use strict'
const CarModel = (() => {
  const C = { SIZE: 1.1, SEAT: [0.27, 0.06, 0.2], YOU: 0.84, EYE: [0.27, 1.06, 0.14] }; const { sin, cos, PI, min, max, abs } = Math
  const INK = 0x14161b; const TRIM = 0x23262d; const SOFT = 0xe9e6df; const CARPET = 0x22242a; const STEEL = 0x8d949d; const WHEEL = 0.232; const FRONT = -0.925; const BACK = 0.925
  const mix = (a, b, k) => a + (b - a) * k; const ease = (k) => (k = min(1, max(0, k)), k * k * (3 - 2 * k))
  const along = (table, z) => { let i = 0; while (i < table.length - 2 && z > table[i + 1][0]) i++; const [a, b] = [table[i], table[i + 1]]; const k = ease((z - a[0]) / (b[0] - a[0])); return a.slice(1).map((q, j) => mix(q, b[j + 1], k)) }
  // a skin over ribs: each rib the same number of points [x, y], one at every z
  function skin (ribs, both = true) {
    const n = ribs[0].p.length; const v = []; const index = []
    for (const s of both ? [1, -1] : [1]) {
      const from = v.length / 3; for (const r of ribs) for (const [x, y] of r.p) v.push(x * s, y, r.z)
      for (let i = 0; i < ribs.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = from + i * n + j; const q = [a, a + n, a + 1, a + 1, a + n, a + n + 1]; index.push(...(s > 0 ? q : [q[0], q[2], q[1], q[3], q[5], q[4]])) }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(index); g.computeVertexNormals(); return g
  }
  // z: how wide it is at the sill, at its widest, at the shoulder; how high the sill, the shoulder, the lid (bonnet, tail)
  const SIDE = [[-1.5, 0.36, 0.43, 0.36, 0.2, 0.47, 0.5], [-1.44, 0.46, 0.535, 0.46, 0.17, 0.55, 0.585], [-1.3, 0.54, 0.6, 0.53, 0.165, 0.62, 0.66], [-0.92, 0.575, 0.625, 0.565, 0.17, 0.7, 0.745], [-0.62, 0.57, 0.62, 0.57, 0.17, 0.735, 0.785], [0.2, 0.57, 0.62, 0.575, 0.17, 0.77, 0.8], [0.92, 0.58, 0.632, 0.58, 0.18, 0.81, 0.85], [1.28, 0.55, 0.61, 0.55, 0.22, 0.83, 0.875], [1.43, 0.5, 0.56, 0.5, 0.27, 0.82, 0.86], [1.5, 0.45, 0.5, 0.45, 0.33, 0.7, 0.72]]
  const ROOF = [[-0.8, 0.775, 0.5], [-0.42, 1.045, 0.45], [-0.12, 1.215, 0.42], [0.12, 1.262, 0.415], [0.4, 1.255, 0.41], [0.78, 1.175, 0.4], [1.08, 1.04, 0.42], [1.34, 0.885, 0.46]] // z: how high, how wide it is up there
  const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n))
  const fine = (p) => { const q = []; const at = (i) => p[min(p.length - 1, max(0, i))]; for (let i = 0; i < p.length - 1; i++) for (const k of [0, 1 / 3, 2 / 3]) q.push([0, 1].map((j) => { const [a, b, c, d] = [at(i - 1)[j], at(i)[j], at(i + 1)[j], at(i + 2)[j]]; return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k) })); q.push(p[p.length - 1]); return q }
  const flank = (z) => { const [sill, wide, top, low, belt] = along(SIDE, z); return [[sill * 0.9, low], [sill, low + 0.035], [mix(sill, wide, 0.72), mix(low, belt, 0.3)], [wide, mix(low, belt, 0.56)], [wide - 0.008, mix(low, belt, 0.74)], [mix(wide, top, 0.45), mix(low, belt, 0.92)], [top, belt]] }
  const lid = (z) => { const [, , top, , belt, high] = along(SIDE, z); return [[top, belt], [top * 0.9, mix(belt, high, 0.62)], [top * 0.62, mix(belt, high, 0.92)], [0, high]] }
  const pane = (z) => { const [, , top, , belt] = along(SIDE, z); const [high, wide] = along(ROOF, z); const h = max(0.004, high - belt); return [[top - 0.012, belt], [mix(top, wide, 0.42), belt + h * 0.42], [mix(top, wide, 0.86), belt + h * 0.8], [wide * 0.86, belt + h * 0.955], [wide * 0.5, high - 0.004], [0, high]] }

  // What one sees in black paint: the sky on whatever lies flat, a bright line where it turns over the shoulder, the pale street low
  // on the doors, and black between. [how much the skin looks up, the colour]
  const PAINT = [[-1, 0x040506], [-0.45, 0x060709], [-0.2, 0x1d222b], [-0.08, 0x090a0d], [0.16, 0x07080b], [0.34, 0x10131a], [0.56, 0x8e9db4], [0.68, 0x5f6c80], [0.84, 0x0f1218], [1, 0x151a22]]
  const GLASS = [[-1, 0x05070a], [0, 0x0a0e15], [0.3, 0x141b27], [0.5, 0x46566c], [0.62, 0x1b2431], [1, 0x2a3546]]
  function shine (g, table) {
    const n = g.attributes.normal; const p = g.attributes.position; const c = new Float32Array(n.count * 3); const [a, b] = [new THREE.Color(), new THREE.Color()]
    for (let i = 0; i < n.count; i++) { const y = n.getY(i) * (n.getX(i) * p.getX(i) + n.getY(i) * (p.getY(i) - 0.5) < 0 ? -1 : 1); let k = 0; while (k < table.length - 2 && y > table[k + 1][0]) k++; a.setHex(table[k][1]).lerp(b.setHex(table[k + 1][1]), min(1, max(0, (y - table[k][0]) / (table[k + 1][0] - table[k][0])))); a.toArray(c, i * 3) }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g
  }
  // at the wheel: legs stretched out, both hands on it. (YOU: a hand's breadth smaller in there, or your hair would be through the roof)
  C.turned = 0
  // your eyes in there: the glass is clear from inside
  C.inside = (parts, on) => { parts.glass.material.opacity = on ? 0.1 : 0.84; parts.roof.material.opacity = on ? 0.3 : 0.98; parts.cabin[0].visible = !on; parts.cabin[1].visible = on }
  POSES.drive = (h) => {
    const a = max(-0.5, min(0.5, C.turned * 0.4)); h.root.position.y = 0.21 - h.hip; h.root.rotation.x = 0.16; h.lleg.rotation.set(1.42, 0, 0.03); h.rleg.rotation.set(1.42, 0, -0.03); h.lknee.rotation.x = h.rknee.rotation.x = -0.12
    h.larm.rotation.set(1.05 - a, 0, -0.06); h.rarm.rotation.set(1.05 + a, 0, 0.06); h.head.rotation.x -= 0.08; h.head.rotation.y += a * 0.6
  }
  C.build = () => {
    const g = new THREE.Group(); const parts = { group: g, wheels: [], fronts: [] }; const own = (geo, material, kind = 'body', order = 0) => { const m = new THREE.Mesh(geo, material); m.userData.kind = kind; m.renderOrder = order; g.add(m); return m }
    // ----- the paint -----
    const paint = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x8ea0b8, shininess: 90, side: THREE.DoubleSide }); const coat = (geo) => own(shine(geo, PAINT), paint)
    coat(skin(steps(-1.5, 1.5, 46).map((z) => ({ z, p: fine(flank(z)) })))); coat(skin(steps(-1.5, -0.68, 14).map((z) => ({ z, p: fine(lid(z)) })))); coat(skin(steps(1.22, 1.5, 8).map((z) => ({ z, p: fine(lid(z)) }))))
    const cap = (z) => { const f = flank(z); const l = lid(z); const [low, high] = [f[0][1], l[3][1]]; const all = [...f, ...l.slice(1)]; return skin([{ z, p: all }, { z: z + Math.sign(z) * 0.028, p: all.map(([x, y]) => [x * 0.82, mix((low + high) / 2, y, 0.8)]) }, { z: z + Math.sign(z) * 0.034, p: all.map(([, y]) => [0, mix((low + high) / 2, y, 0.8)]) }]) }
    coat(cap(-1.5)); coat(cap(1.5))
    // ----- glass: from the bonnet over your heads to the tail in one sweep -----
    const tint = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x9fb2ca, shininess: 110, side: THREE.DoubleSide, transparent: true, opacity: 0.84, depthWrite: false })
    const dark = tint.clone(); dark.opacity = 0.98
    parts.glass = own(shine(skin(steps(-0.8, 1.34, 34).map((z) => ({ z, p: z < -0.12 || z > 0.8 ? pane(z) : pane(z).slice(0, 4).concat([pane(z)[3], pane(z)[3]]) }))), GLASS), tint, 'glass', 6); parts.roof = own(shine(skin(steps(-0.12, 0.8, 16).map((z) => ({ z, p: pane(z).slice(3) }))), GLASS), dark, 'glass', 7)
    const line = (n, a, b, k = 14) => steps(a, b, k).map((z) => { const [x, y] = pane(z)[n]; return [x, y, z] }); const both = (points, thick, f, c = INK) => { for (const s of [1, -1]) f.tube(points.map(([x, y, z]) => [x * s, y, z]), thick, c) }

    g.add(Shapes.form((f) => {
      f.shade(1, 0, 0, 1.7)
      both(line(3, -0.72, 1.3), 0.017, f); both(line(0, -0.76, 1.34), 0.012, f); for (const z of [0.2]) both(pane(z).slice(0, 4).map(([x, y]) => [x + 0.004, y, z]), 0.02, f) // the edge of the roof, the sill of the windows, the post between the doors
      both([[0.5, 0.775, -0.8], ...line(3, -0.6, -0.12, 5)], 0.02, f); f.tube([-0.4, -0.2, 0, 0.2, 0.4].map((x) => [x, 1.205 - abs(x) * 0.05, -0.13]), 0.016, INK); f.tube([-0.38, -0.19, 0, 0.19, 0.38].map((x) => [x, 1.19 - abs(x) * 0.05, 0.72]), 0.022, INK)
      f.box(0.98, 0.03, 0.12, INK, 0, 0.9, 1.37, 0.24); f.box(0.99, 0.012, 0.03, TRIM, 0, 0.918, 1.43, 0.3) // the little lip on the tail
      f.box(0.98, 0.05, 2.2, INK, 0, 0.165, 0); for (const s of [1, -1]) f.box(0.05, 0.05, 1.3, TRIM, s * 0.575, 0.19, 0)
      // nose and tail: black plastic below, the plate
      f.box(0.76, 0.075, 0.06, TRIM, 0, 0.235, -1.5); f.box(0.56, 0.035, 0.05, INK, 0, 0.3, -1.52); f.box(0.86, 0.12, 0.07, TRIM, 0, 0.29, 1.49); for (const s of [1, -1]) { f.box(0.13, 0.035, 0.05, TRIM, s * 0.36, 0.3, -1.475, 0, s * -0.35); f.box(0.12, 0.022, 0.03, 0x5c1016, s * 0.33, 0.335, 1.527) }
      f.box(0.27, 0.135, 0.012, 0xf4f4ef, 0, 0.33, -1.56); f.box(0.27, 0.135, 0.012, 0xf4f4ef, 0, 0.56, 1.545, 0.1)
      // the arches round the wheels, the seams of the doors, their flush handles, the mirrors
      for (const s of [1, -1]) {
        for (const z of [FRONT, BACK]) { f.add(new THREE.CylinderGeometry(0.292, 0.292, 0.02, 34).rotateZ(PI / 2), TRIM, s * 0.622, WHEEL + 0.012, z); f.add(new THREE.TorusGeometry(0.288, 0.016, 6, 30).rotateY(PI / 2), TRIM, s * 0.633, WHEEL + 0.012, z) }
        for (const z of [-0.55, 0.2, 0.8]) f.tube(flank(z).slice(1).map(([x, y]) => [s * (x + 0.002), y, z]), 0.0045, 0x040506)
        for (const z of [0.02, 0.62]) f.box(0.012, 0.024, 0.15, 0x272b33, s * (flank(z)[5][0] + 0.02), 0.665, z)
        f.box(0.1, 0.02, 0.05, INK, s * 0.62, 0.815, -0.5); f.ball(0.066, [0x14161c, 0x2c313b], s * 0.69, 0.845, -0.49, 0, 0, 0, { scale: [1.1, 0.7, 0.55] }); f.ball(0.058, [0x6f8197, 0xc4d2e2], s * 0.69, 0.845, -0.458, 0, 0, 0, { scale: [1.1, 0.68, 0.12] })
      }
    }))
    // ----- inside: pale seats, a bare board with a strip of wood, one large screen; when you sit in it at night its lamps are on -----
    const room = () => Shapes.form((f) => {
      f.box(1, 0.02, 1.9, CARPET, 0, 0.2, 0.2); f.box(1.02, 0.1, 0.2, TRIM, 0, 0.755, -0.56); f.box(1, 0.025, 0.03, 0x8f6f4e, 0, 0.73, -0.455); f.box(1, 0.16, 0.1, SOFT, 0, 0.64, -0.5); f.box(0.2, 0.17, 0.95, TRIM, 0, 0.3, 0); f.box(0.16, 0.01, 0.4, 0x2e3138, 0, 0.392, -0.1)
      for (const x of [-0.29, 0.29]) { f.box(0.38, 0.1, 0.42, SOFT, x, 0.27, 0.16); f.box(0.37, 0.5, 0.09, SOFT, x, 0.53, 0.405, 0.16); f.box(0.2, 0.12, 0.06, SOFT, x, 0.85, 0.47, 0.12) }
      f.box(0.96, 0.1, 0.38, SOFT, 0, 0.3, 0.86); f.box(0.96, 0.42, 0.09, SOFT, 0, 0.52, 1.09, 0.22); f.box(0.96, 0.02, 0.3, CARPET, 0, 0.72, 1.24); for (const x of [-0.3, 0, 0.3]) f.box(0.16, 0.09, 0.05, SOFT, x, 0.77, 1.13, 0.2)
      f.box(0.33, 0.19, 0.012, 0x0a0b0e, 0, 0.78, -0.42, -0.16); f.box(0.02, 0.1, 0.03, TRIM, 0, 0.72, -0.45)
      f.box(0.17, 0.04, 0.014, INK, 0, 1.12, -0.2, 0.3) // the mirror
    })
    parts.cabin = [room(), Shapes.lamplit(room())]; parts.cabin[1].visible = false; g.add(...parts.cabin)
    // ----- the wheel in your hands -----
    const wheel = Shapes.form((f) => { f.add(new THREE.TorusGeometry(0.128, 0.0145, 10, 34), 0x1b1d23, 0, 0, 0); f.box(0.23, 0.032, 0.018, 0x1b1d23, 0, 0, 0); f.box(0.03, 0.11, 0.016, 0x1b1d23, 0, -0.06, 0); f.ball(0.042, 0x24272e, 0, 0, 0.004, 0, 0, 0, { scale: [1.2, 0.9, 0.4] }); for (const s of [1, -1]) f.ball(0.009, STEEL, s * 0.062, 0, 0.012) })
    const stem = new THREE.Group(); stem.position.set(0.27, 0.7, -0.27); stem.rotation.x = -0.42; stem.add(wheel); g.add(stem); parts.wheel = wheel
    // ----- wheels: tyre, a dark disc with ten blades -----
    for (const [x, z] of [[1, FRONT], [-1, FRONT], [1, BACK], [-1, BACK]]) {
      const w = Shapes.form((f) => {
        f.add(new THREE.CylinderGeometry(WHEEL, WHEEL, 0.15, 36).rotateZ(PI / 2), 0x16171b, 0, 0, 0); f.add(new THREE.TorusGeometry(WHEEL - 0.022, 0.022, 8, 36).rotateY(PI / 2), 0x1d1e23, x * 0.068, 0, 0); f.add(new THREE.CylinderGeometry(0.182, 0.182, 0.012, 34).rotateZ(PI / 2), 0x2a2d34, x * 0.076, 0, 0); f.add(new THREE.TorusGeometry(0.18, 0.007, 6, 36).rotateY(PI / 2), STEEL, x * 0.083, 0, 0)
        for (let k = 0; k < 10; k++) { const a = k * PI / 5; f.box(0.012, 0.13, k % 2 ? 0.02 : 0.034, k % 2 ? 0x5d646e : STEEL, x * 0.084, cos(a) * 0.106, sin(a) * 0.106, a + 0.16) } f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.014, 18).rotateZ(PI / 2), 0x3a3e46, x * 0.088, 0, 0)
      })
      const turn = new THREE.Group(); turn.position.set(x * 0.555, WHEEL, z); turn.add(w); g.add(turn); parts.wheels.push(w); if (z < 0) parts.fronts.push(turn)
    }
    // ----- lamps -----
    const lamp = (color, fn) => { const m = Shapes.form((f) => f.as('glow', () => fn(f))).children[0]; m.material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }); g.add(m); return m }
    const eye = (f, k, big) => { for (const s of [1, -1]) f.add(new THREE.SphereGeometry(1, 16, 8), 0xffffff, s * 0.42, 0.565 + (big ? 0 : 0.004), -1.405, 0.1, s * -0.75, s * 0.2, { scale: big ? [0.125, 0.034, 0.036] : [0.1, 0.017, 0.05] }) }
    parts.shell = lamp(0x39414f, (f) => eye(f, 1, true)); parts.head = lamp(0xf4f8ff, (f) => { eye(f, 1, false) })
    parts.tail = lamp(0x7d0f18, (f) => { for (const s of [1, -1]) f.tube([[s * 0.3, 0.745, 1.505], [s * 0.4, 0.752, 1.485], [s * 0.49, 0.745, 1.43], [s * 0.515, 0.7, 1.405], [s * 0.47, 0.672, 1.462], [s * 0.36, 0.668, 1.497]], 0.0135, 0xffffff) })
    parts.right = lamp(0xffa02e, (f) => { f.box(0.05, 0.014, 0.05, 0xffffff, 0.505, 0.525, -1.385, 0, -0.9); f.box(0.09, 0.014, 0.02, 0xffffff, 0.4, 0.71, 1.51) }); parts.left = lamp(0xffa02e, (f) => { f.box(0.05, 0.014, 0.05, 0xffffff, -0.505, 0.525, -1.385, 0, 0.9); f.box(0.09, 0.014, 0.02, 0xffffff, -0.4, 0.71, 1.51) })
    // ----- written things: the plate, and what is on the screen -----
    const written = (w, h, W, H, draw, x, y, z, rx, ry, live) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); draw(c.getContext('2d'), W, H); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), live ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshLambertMaterial({ map: t, emissive: 0x5a5a5a, emissiveMap: t })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, 'YXZ'); g.add(m); m.redraw = (fn) => { fn(c.getContext('2d'), W, H); t.needsUpdate = true }; return m }
    const plate = (x, W, H) => { x.fillStyle = '#f6f6f1'; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#14532f'; x.textAlign = 'center'; x.lineWidth = 3; x.strokeRect(4, 4, W - 8, H - 8); x.font = '600 34px "Yu Gothic", sans-serif'; x.fillText('練馬 330', W / 2, 44); x.font = '700 30px "Yu Gothic", sans-serif'; x.fillText('ひ', 30, 100); x.font = '700 66px "Arial Narrow", Arial, sans-serif'; x.fillText('10-17', W / 2 + 22, 112) }
    written(0.262, 0.128, 256, 128, plate, 0, 0.33, -1.5675, 0, PI); written(0.262, 0.128, 256, 128, plate, 0, 0.56, 1.5525, -0.1, 0)
    parts.screen = written(0.312, 0.176, 512, 288, (x, W, H) => { x.fillStyle = '#0e1116'; x.fillRect(0, 0, W, H) }, 0, 0.7805, -0.4125, -0.16, 0, true)
    // ----- what the lamps throw on the street -----
    { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); for (const s of [38, 90]) { const q = x.createRadialGradient(s, 236, 4, s, 150, 128); q.addColorStop(0, 'rgba(255,246,222,.62)'); q.addColorStop(0.45, 'rgba(255,244,214,.26)'); q.addColorStop(1, 'rgba(255,240,205,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 256) }
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 5.2).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(0, 0.035, -4); m.userData.kind = 'shade'; m.renderOrder = 5; g.add(m); parts.beam = m }
    g.rotation.order = 'YXZ'; g.scale.setScalar(C.SIZE); Shapes.carry(g); return parts
  }
  return C
})()
window.CarModel = CarModel
