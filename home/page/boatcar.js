// What they drive in 比基尼海滩: a speedboat on wheels. +z is ahead. Boatcar.build(f, [dark, light])
// is the car standing still, Boatcar.wheel(f) one of its wheels, Boatcar.WHEELS where they go,
// Boatcar.driver(f) a fish on the way to work: shirt, tie, hat, both hands on the wheel.
/* global THREE */
'use strict'
window.Boatcar = (() => {
  const PI = Math.PI; const CREAM = [0xf3e2bd, 0xfff6de]; const METAL = [0x98a6b5, 0xeef5fa]; const TEAK = [0xa8703f, 0xd9a566]
  const LONG = 2.9; const clamp = (v) => Math.max(0, Math.min(1, v))
  // u: 0 at the stern, 1 at the tip of the bow
  const at = (u) => -1.35 + LONG * u
  const wide = (u) => 0.74 * (u < 0.4 ? 0.84 + 0.16 * Math.sin(u / 0.4 * PI / 2) : Math.cos((u - 0.4) / 0.6 * PI / 2) ** 0.7)
  const rail = (u) => 0.88 + 0.3 * clamp((u - 0.35) / 0.65) ** 2 + 0.05 * clamp(1 - u / 0.35) ** 2
  const keel = (u) => 0.3 + 0.62 * clamp((u - 0.55) / 0.45) ** 2.2
  const FROM = 0.2; const TO = 0.6; const RIM = 0.12; const FLOOR = 0.46

  // a sheet: way(u, v) -> [x, y, z]
  function sheet (f, c, nu, nv, way) {
    const g = new THREE.BufferGeometry(); const p = []; const index = []
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) p.push(...way(i / nu, j / nv))
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; const b = a + nv + 1; index.push(a, b, a + 1, b, b + 1, a + 1) }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals(); f.add(g, c)
  }
  const line = (from, to, x, y, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const u = from + (to - from) * i / n; return [x(u), y(u), at(u)] })
  const crown = (u, v) => [wide(u) * v, rail(u) + 0.07 * (1 - v * v) * Math.min(1, wide(u) * 2), at(u)]

  const WHEELS = [[-0.7, 0.29, -0.78], [0.7, 0.29, -0.78], [-0.68, 0.29, 0.62], [0.68, 0.29, 0.62]]
  function wheel (f) {
    f.ring(0.2, 0.09, 0x2f2c38, 0, 0, 0, 0, PI / 2); for (const k of [1, -1]) { f.ring(0.17, 0.016, 0xfffaf0, k * 0.075, 0, 0, 0, PI / 2); f.rod(0.13, 0.13, 0.03, METAL, k * 0.06, 0, 0, 0, 0, PI / 2); f.ball(0.045, 0xe8b64c, k * 0.09, 0, 0); for (let i = 0; i < 5; i++) f.ball(0.016, 0x6f7c8c, k * 0.082, Math.cos(i * 1.257) * 0.085, Math.sin(i * 1.257) * 0.085) }
  }

  function build (f, [low, high], wheels = true) {
    f.shade(0.8, 0, 0.05, 1.45)
    // the hull: painted above, cream along the water line, a transom of teak
    for (const k of [1, -1]) {
      sheet(f, [low, high], 26, 5, (u, v) => { const t = 0.36 + 0.64 * v; return [k * wide(u) * (0.8 + 0.2 * v), keel(u) + (rail(u) - keel(u)) * t, at(u)] })
      sheet(f, CREAM, 26, 4, (u, v) => [k * wide(u) * 0.8 * Math.sin(v * PI / 2), keel(u) + (rail(u) - keel(u)) * 0.36 * v * v, at(u)])
      f.tube(line(0, 1, (u) => k * (wide(u) + 0.015), (u) => rail(u) + 0.01, 34), 0.035, 0xfffaf0) // the rail
      for (const t of [0.36, 0.68]) f.tube(line(0, 0.995, (u) => k * (wide(u) * (0.8 + 0.2 * (t - 0.36) / 0.64) + (t < 0.5 ? 0.018 : 0.006)), (u) => keel(u) + (rail(u) - keel(u)) * t, 34), t < 0.5 ? 0.022 : 0.01, t < 0.5 ? 0xe8b64c : low)
      sheet(f, TEAK, 8, 1, (u, v) => { const q = FROM + (TO - FROM) * u; return [k * (wide(q) - RIM * v), rail(q) + 0.01, at(q)] }) // beside the seats
      sheet(f, CREAM, 8, 1, (u, v) => { const q = FROM + (TO - FROM) * u; return [k * (wide(q) - RIM), rail(q) + 0.01 + (FLOOR - rail(q)) * v, at(q)] })
      // mudguards
      for (const [, , z] of [WHEELS[0], WHEELS[2]]) f.ring(0.33, 0.045, [low, high], k * 0.74, 0.29, z, 0, PI / 2, 0, PI)
      for (const [, , z] of [WHEELS[0], WHEELS[2]]) f.rod(0.03, 0.03, 0.3, 0x6f7c8c, k * 0.6, 0.29, z, 0, 0, PI / 2)
    }
    sheet(f, TEAK, 4, 4, (u, v) => { const x = (u * 2 - 1) * wide(0); const deep = keel(0) + (rail(0) - keel(0)) * 0.36 * Math.abs(u * 2 - 1); return [x, deep + (rail(0) - deep) * v, at(0) - 0.004] })
    // decks fore and aft, with seams between the planks
    sheet(f, TEAK, 14, 8, (u, v) => crown(TO + (1 - TO) * u, v * 2 - 1)); sheet(f, TEAK, 5, 8, (u, v) => crown(FROM * u, v * 2 - 1))
    for (const v of [-0.6, -0.2, 0.2, 0.6]) for (const [a, b] of [[TO, 0.95], [0, FROM]]) f.tube(Array.from({ length: 9 }, (_, i) => { const q = crown(a + (b - a) * i / 8, v); q[1] += 0.004; return q }), 0.007, 0x7d4f2b)
    for (const q of [FROM, TO]) { sheet(f, CREAM, 1, 6, (u, v) => { const [x, y, z] = crown(q, (v * 2 - 1) * (1 - RIM / wide(q))); return [x, y + (FLOOR - y) * u, z] }); f.tube(Array.from({ length: 7 }, (_, i) => crown(q, (i / 3 - 1) * (1 - RIM / wide(q)))), 0.026, 0xe8b64c) }
    f.box(1.2, 0.02, (TO - FROM) * LONG, [0x8a5a36, 0xa8703f], 0, FLOOR, at((FROM + TO) / 2))
    // a padded bench, dashboard with dials, steering wheel, gear stick
    f.soft(1.12, 0.17, 0.5, 0.07, [high, 0xfffaf0], 0, 0.62, -0.3); for (let i = 0; i < 5; i++) f.turn(-0.44 + i * 0.22, 0.86, -0.6, -0.16, 0, 0, 1, () => f.soft(0.215, 0.46, 0.15, 0.065, i % 2 ? [low, high] : CREAM, 0, 0, 0))
    f.soft(1.1, 0.15, 0.08, 0.03, 0x6d452a, 0, 0.88, 0.335); for (const [x, r] of [[-0.3, 0.05], [-0.16, 0.035], [0.02, 0.05]]) { f.rod(r, r, 0.02, 0xfffaf0, x, 0.89, 0.29, PI / 2); f.ring(r, 0.009, 0xe8b64c, x, 0.89, 0.28); f.box(0.007, r * 0.8, 0.006, 0xd9404c, x + 0.008, 0.9, 0.276, 0, 0, -0.5) }
    f.rod(0.02, 0.025, 0.24, METAL, 0.25, 0.9, 0.2, -1.05); f.turn(0.25, 0.97, 0.1, 0.5, 0, 0, 1, () => { f.ring(0.17, 0.022, 0x4a3b34, 0, 0, 0); for (let i = 0; i < 3; i++) f.rod(0.011, 0.011, 0.17, 0xe8b64c, Math.sin(i * 2.094) * 0.085, Math.cos(i * 2.094) * 0.085, 0, 0, 0, -i * 2.094); f.ball(0.035, 0xd9404c, 0, 0, 0) })
    // windscreen in a frame, mirrors
    f.turn(0, 1.0, 0.46, -0.38, 0, 0, 1, () => { f.as('glass', () => f.box(1.04, 0.34, 0.015, 0xd9f6ff, 0, 0.17, 0)); for (const x of [-0.53, 0, 0.53]) f.rod(0.016, 0.016, 0.36, METAL, x, 0.18, 0); for (const y of [0.0, 0.36]) f.rod(0.018, 0.018, 1.08, METAL, 0, y, 0, 0, 0, PI / 2) })
    for (const k of [1, -1]) { f.tube([[k * 0.66, 0.92, 0.36], [k * 0.78, 1.02, 0.36], [k * 0.82, 1.1, 0.34]], 0.014, METAL); f.egg(0.075, 0.055, 0.025, METAL, k * 0.83, 1.13, 0.33) }
    // ahead: lamps in cups, a horn, an anchor, bumper, number plate
    for (const k of [1, -1]) { f.turn(k * 0.47, 0.92, 1.0, 0, k * 0.12, 0, 1, () => { f.lathe([[0, -0.13], [0.07, -0.11], [0.115, 0], [0.12, 0.05], [0.1, 0.05]], METAL, 0, 0, 0, PI / 2); f.as('glow', () => f.egg(0.095, 0.095, 0.045, 0xfff3b8, 0, 0, 0.045)) }); f.rod(0.02, 0.02, 0.16, METAL, k * 0.42, 0.9, 0.93, 0, 0, k * 0.9) }
    f.lathe([[0.02, 0], [0.025, 0.14], [0.08, 0.2]], 0xe8b64c, -0.2, 1.1, 0.72, PI / 2); f.ball(0.045, 0xd9404c, -0.2, 1.1, 0.68)
    f.tube([[-0.5, 0.42, 1.0], [-0.3, 0.42, 1.36], [0, 0.42, 1.48], [0.3, 0.42, 1.36], [0.5, 0.42, 1.0]], 0.045, METAL); for (const k of [1, -1]) f.tube([[k * 0.44, 0.42, 1.1], [k * 0.36, 0.45, 0.85], [k * 0.3, 0.5, 0.6]], 0.028, METAL)
    f.turn(0, 0.72, 1.42, -0.5, 0, 0, 0.7, () => { f.rod(0.022, 0.022, 0.32, 0x55616f, 0, 0, 0.03); f.ring(0.045, 0.014, 0x55616f, 0, 0.2, 0.03); f.rod(0.018, 0.018, 0.2, 0x55616f, 0, 0.11, 0.03, 0, 0, PI / 2); f.ring(0.14, 0.022, 0x55616f, 0, -0.03, 0.03, 0, 0, PI + 0.35, PI - 0.7) })
    // astern: an outboard motor, lamps, a pennant, number plate
    f.soft(0.26, 0.3, 0.2, 0.07, [low, high], 0, 1.02, -1.46); f.soft(0.27, 0.05, 0.21, 0.02, 0xfffaf0, 0, 1.04, -1.46); f.soft(0.09, 0.5, 0.12, 0.03, METAL, 0, 0.7, -1.47); f.egg(0.06, 0.06, 0.13, METAL, 0, 0.46, -1.5); for (let i = 0; i < 3; i++) f.turn(0, 0.46, -1.63, 0, 0, i * 2.094, 1, () => f.egg(0.045, 0.1, 0.015, 0xe8b64c, 0, 0.09, 0, 0, 0.5))
    f.as('glow', () => { for (const k of [1, -1]) f.ball(0.05, 0xff6b5e, k * 0.45, 0.78, -1.37) }); f.soft(0.3, 0.13, 0.02, 0.01, 0xfffaf0, 0.36, 0.58, -1.375); for (let i = 0; i < 3; i++) f.box(0.045, 0.07, 0.006, 0x3f5f8c, 0.28 + i * 0.08, 0.58, -1.39)
    f.rod(0.012, 0.012, 0.7, METAL, -0.5, 1.25, -1.22); f.plate([[0, 0.1], [0, -0.1], [-0.3, 0]], 0.012, 0xffd35e, -0.5, 1.5, -1.23, 0, -PI / 2 + PI, 0, 0.004)
    if (wheels) for (const [x, y, z] of WHEELS) f.at(x, y, z, 0, 1, () => wheel(f))
  }

  function driver (f) {
    const SKIN = [0x4fa39a, 0xa6e3cf]; const FIN = [0x2f7f80, 0x74c6b4]; const SHIRT = [0xe4ecf2, 0xffffff]
    f.at(0.25, 0, -0.3, 0, 1, () => {
      // trousers, shoes, a shirt with a tie, braces
      for (const k of [1, -1]) { f.tube([[k * 0.1, 0.76, 0.02], [k * 0.12, 0.79, 0.26], [k * 0.12, 0.6, 0.4]], 0.075, [0x5c4636, 0x7d6149]); f.egg(0.065, 0.05, 0.11, 0x33292a, k * 0.12, 0.53, 0.45) }
      f.lathe([[0, 0.68], [0.18, 0.7], [0.215, 0.84], [0.19, 1.02], [0.12, 1.14], [0, 1.16]], SHIRT, 0, 0, 0); for (const k of [1, -1]) f.tube([[k * 0.12, 0.76, 0.19], [k * 0.12, 0.95, 0.175], [k * 0.09, 1.1, 0.1]], 0.014, 0xc0453f)
      f.plate([[0, 0], [0.04, -0.04], [0.05, -0.24], [0, -0.3], [-0.05, -0.24], [-0.04, -0.04]], 0.012, 0xd9404c, 0, 1.09, 0.185, -0.24, 0, 0, 0.006); f.egg(0.034, 0.028, 0.024, 0xb8323d, 0, 1.1, 0.165)
      for (const k of [1, -1]) { f.tube([[k * 0.17, 1.06, 0], [k * 0.27, 0.93, 0.12], [k * 0.19, 0.99, 0.36]], 0.066, SHIRT, 0.05); f.egg(0.055, 0.05, 0.06, SKIN, k * 0.165, 1.01, 0.4); f.plate([[k * 0.01, 0], [k * 0.12, -0.04], [k * 0.03, -0.14]], 0.02, 0xffffff, 0, 1.16, 0.1, -0.3, 0, 0, 0.008) }
      // the head of a fish: long, thick lips, eyes on top, cheeks, a fin
      f.egg(0.225, 0.27, 0.25, SKIN, 0, 1.38, 0.0); f.egg(0.17, 0.13, 0.17, SKIN, 0, 1.28, 0.14); f.egg(0.13, 0.034, 0.05, [0xe07f6c, 0xffb49c], 0, 1.275, 0.29); f.egg(0.115, 0.034, 0.045, [0xd06a5c, 0xf59a86], 0, 1.225, 0.275)
      for (const k of [1, -1]) {
        f.ball(0.088, 0xffffff, k * 0.09, 1.47, 0.2); f.ball(0.04, 0x201d2a, k * 0.082, 1.47, 0.272); f.ball(0.014, 0xffffff, k * 0.082 + 0.014, 1.487, 0.306); f.turn(k * 0.09, 1.475, 0.196, -0.35, 0, 0, 1, () => f.dome(0.094, SKIN, 0, 0, 0)) // sleepy lids
        f.plate([[0, 0.07], [k * 0.16, 0.14], [k * 0.13, 0.02], [k * 0.17, -0.09], [0, -0.06]], 0.018, FIN, k * 0.205, 1.38, -0.03, 0, -k * 0.5, 0, 0.008); for (let i = 0; i < 2; i++) f.tube([[k * (0.2 - i * 0.012), 1.32, 0.1 + i * 0.045], [k * (0.205 - i * 0.012), 1.27, 0.09 + i * 0.045], [k * (0.19 - i * 0.012), 1.22, 0.095 + i * 0.045]], 0.007, FIN[0])
      }
      f.plate([[0, 0.12], [-0.13, 0.16], [-0.1, 0.02], [-0.15, -0.1], [0, -0.14]], 0.022, FIN, 0, 1.4, -0.21, 0, -PI / 2, 0, 0.01) // down the back of the head
      f.turn(0, 1.63, -0.03, -0.12, 0, 0, 1, () => { f.lathe([[0, 0], [0.29, 0], [0.295, 0.02], [0.17, 0.035], [0.16, 0.15], [0.1, 0.175], [0, 0.165]], [0x7a5a3c, 0xa98256], 0, -0.035, 0); f.lathe([[0.172, 0], [0.168, 0.045]], 0x3f2d23, 0, 0, 0) })
      f.lathe([[0.03, 0], [0.042, 0.1], [0.045, 0.1]], 0xfffaf0, -0.6, 0.93, 0.62); f.rod(0.04, 0.04, 0.005, 0x5b3a24, -0.6, 1.02, 0.62) // coffee on the dashboard
    })
  }
  return { build, driver, wheel, WHEELS }
})()
