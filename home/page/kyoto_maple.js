// 紅葉亭: a hall for playing cards of old poems, built out from under a cliff on tall stilts over a pond, a waterfall beside it, a red
// bridge below, maples all round. It stands on Kyoto's autumn side, up a path of steps from the bamboo lane (kyoto_map.js: 紅葉坂).
/* global THREE, Shapes, KyotoKit, KyotoLand, KyotoMap, KyotoSights */
'use strict'
const KyotoMaple = (() => {
  const K = KyotoKit; const L = KyotoLand; const M = KyotoMap; const T = KyotoSights; const { C, H, both, each, bar, post, pole, gable, hip, slats, shoji, chochin, andon, toro, sudare, bench, parasol, fence, bush } = K; const { sin, cos, PI, abs, round } = Math
  const RED = [0x7a2a1e, 0xb5482f]; const GOLD = [0xb98a2e, 0xf2d27a]; const UP = 3.4; const ROCK = [[0x55575a, 0x9a9c98], [0x4b5250, 0x8c948c], [0x5e5a56, 0xa8a298]]; const MOSS = [0x4f7040, 0x93ab62]
  const LEAF = [[1, 0.03], [0.36, 0.2], [0.52, 0.8], [0.1, 0.42], [-0.3, 0.98], [-0.18, 0.36], [-0.88, 0.62], [-0.44, 0.1], [-0.96, -0.24], [-0.36, -0.14], [-0.2, -0.9], [0.06, -0.24], [0.62, -0.66], [0.34, -0.06]] // a maple leaf, seen flat
  const leaf = (f, x, y, z, s, c, turn = 0) => f.plate(LEAF.map(([a, b]) => { const q = turn; return [s * (a * cos(q) - b * sin(q)), s * (a * sin(q) + b * cos(q))] }), 0.012, c, x, y, z)

  // the hall itself; +z looks out over the pond, +x is where the steps arrive. down(x, z): how far below the floor the ground is there
  function hall (f, down) {
    const w = 2.5; const b = 1.9; const out = 4.05; f.box(2 * w + 0.3, 0.34, b + 1.95, C.dark, 0, -0.12, 0.03)
    each(4, (i) => each(2, (j) => { const x = -1.84 + i * 1.225; const z = -0.82 + j * 1.72; f.box(1.2, 0.05, 1.7, C.tatami, x, 0.075, z); for (const k of both) f.box(0.05, 0.052, 1.7, [0x23402f, 0x3d6a4c], x + k * 0.585, 0.077, z) })) // straw mats with green borders
    each(18, (i) => f.box(0.3, 0.09, out - b - 0.02, [[0x8a5b3c, 0xbd8a5e], [0x80523a, 0xb07f58], [0x936646, 0xc99868]][(i * 5) % 3], -2.6 + i * 0.306, 0.0, (b + out) / 2)) // the boards over the water
    f.box(5.6, 0.26, 0.17, RED, 0, -0.16, out); for (const k of both) f.box(0.17, 0.26, out - b, RED, k * 2.74, -0.16, (b + out) / 2)
    // stilts, tied crosswise and wedged as the old carpenters did it
    const xs = [-2.5, -1.25, 0, 1.25, 2.5]; const zs = [2.05, 3, 3.92]
    for (const x of xs) for (const z of zs) { const l = down(x, z) + 0.7; pole(f, x, -l, z, l - 0.1, 0.13, RED); f.rod(0.23, 0.27, 0.22, C.stone, x, -l + 0.72, z); f.box(0.36, 0.14, 0.36, RED, x, -0.3, z) }
    for (let y = -0.95; y > -3.7; y -= 0.95) { for (const z of zs) { f.box(5.7, 0.2, 0.09, RED, 0, y, z); for (const k of both) f.box(0.04, 0.24, 0.13, GOLD, k * 2.87, y, z) } for (const x of xs) { f.box(0.09, 0.2, 2.5, RED, x, y + 0.22, 2.98); f.box(0.16, 0.16, 0.05, C.dark, x, y + 0.22, 4.26) } }
    for (const k of both) for (const i of [0, 1]) bar(f, RED, [k * (1.25 * i), -0.4, out - 0.1], [k * (1.25 * (i + 1)), -1.75, out - 0.1], 0.07)
    // pillars, beams, the frieze of carved leaves above the openings
    for (const x of [-2.42, -0.95, 0.95, 2.42]) for (const z of [-1.78, b - 0.08]) { pole(f, x, 0, z, 2.75, 0.105, RED); f.rod(0.125, 0.125, 0.14, GOLD, x, 0.16, z); f.rod(0.12, 0.12, 0.08, GOLD, x, 2.34, z); T.brackets(f, x, 2.78, z, 0.5, RED) }
    for (const z of [-1.78, b - 0.08]) { f.box(5.1, 0.13, 0.13, RED, 0, 2.2, z); f.box(5.1, 0.15, 0.15, RED, 0, 2.68, z) } for (const k of both) for (const y of [2.2, 2.68]) f.box(0.13, 0.13, 3.7, RED, k * 2.42, y, 0.03)
    for (const [x, l] of [[-1.68, 1.34], [0, 1.78], [1.68, 1.34]]) { slats(f, x, 2.44, b - 0.08, l, 0.34, round(l / 0.075), RED, 0.03); each(3, (i) => leaf(f, x + (i - 1) * l * 0.3, 2.44, b - 0.03, 0.12, GOLD, i * 1.3 + x)) }
    // paper doors pushed to the sides, a wall of gold leaf behind with a maple painted over it
    for (const k of both) { shoji(f, k * 1.96, 1.12, b - 0.1, 0.8, 2.05, 3, 6, { c: RED, foot: 0.4, back: true }); shoji(f, k * 1.74, 1.12, b - 0.17, 0.8, 2.05, 3, 6, { c: RED, foot: 0.4, back: true }) }
    f.box(5, 2.7, 0.12, C.ochre, 0, 1.36, -1.86); f.as('room', () => { each(6, (i) => { const x = -1.95 + i * 0.78; f.box(0.76, 1.72, 0.05, i % 2 ? [0xc79a3c, 0xf6dc8c] : [0xbf9034, 0xefd07c], x, 1.02, -1.7 + (i % 2) * 0.07, 0, (i % 2 ? 1 : -1) * 0.11, 0) }) })
    f.tube([[-1.9, 0.2, -1.56], [-1.2, 0.75, -1.56], [-0.5, 0.95, -1.56], [0.4, 1.35, -1.56], [1.7, 1.5, -1.56]], 0.055, C.dark, 0.02); f.tube([[-0.9, 0.85, -1.56], [-0.6, 1.3, -1.56], [0.1, 1.68, -1.56]], 0.035, C.dark, 0.012)
    each(46, (i) => { const u = ((i * 0.618) % 1); const x = -1.75 + 3.6 * u; const y = 0.72 + 0.9 * u * 0.7 + 0.42 * sin(i * 2.7); if (y < 1.82 && y > 0.25) leaf(f, x, y, -1.545 + 0.004 * (i % 4), 0.075 + 0.03 * (i % 3), [0xc8371f, 0xe2622c, 0xa82a22, 0xf0953c][i % 4], i * 1.7) }); f.as('glow', () => f.add(new THREE.CircleGeometry(0.23, 28), 0xfff2cc, 1.55, 0.72, -1.55))
    // the side to the cliff: a round window; the other: half open, where one comes in
    f.box(0.12, 2.6, 3.6, C.ochre, -2.42, 1.35, 0); f.as('room', () => f.at(-2.35, 1.3, 0, H, 1, () => { f.add(new THREE.CircleGeometry(0.72, 36), [0xf0d290, C.paper]);})); f.at(-2.34, 1.3, 0, H, 1, () => { f.ring(0.73, 0.045, RED, 0, 0, 0); for (const q of [-0.36, 0, 0.36]) { f.box(0.022, 1.42 * cos(q * 1.2), 0.02, RED, q, 0, 0.01); f.box(1.42 * cos(q * 1.2), 0.022, 0.02, RED, 0, q, 0.01) } })
    f.box(0.12, 2.6, 1.25, C.ochre, 2.42, 1.35, -1.2); f.box(0.13, 0.42, 1.25, C.dark, 2.43, 0.3, -1.2); post(f, 2.42, 0, -0.52, 2.6, 0.11, RED)
    // the cards laid out for a game, two cushions, the reader's stand, flowers
    for (const s of both) each(24, (i) => { const x = -0.92 + (i % 12) * 0.165 + (i % 12 > 5 ? 0.09 : 0); const z = 0.02 + s * (0.2 + 0.2 * floor2(i / 12)); f.box(0.115, 0.014, 0.16, 0xfffaf0, x, 0.112, z, 0, 0.05 * sin(i * 7), 0); f.box(0.125, 0.008, 0.17, 0x2c6a4c, x, 0.104, z, 0, 0.05 * sin(i * 7), 0); each(3, (j) => f.box(0.008, 0.004, 0.09, C.ink, x - 0.03 + j * 0.03, 0.121, z)) })
    for (const s of both) f.soft(0.6, 0.09, 0.56, 0.04, [0x5a2a5c, 0x8d5490], 0, 0.14, s * 1.02 + 0.02); f.soft(0.5, 0.08, 0.5, 0.04, [0x2f4470, 0x5a74a8], -1.75, 0.14, 0.05); f.box(0.36, 0.04, 0.26, RED, -1.35, 0.46, 0.05, 0, 0, 0.35); post(f, -1.35, 0.1, 0.05, 0.36, 0.05, RED); f.box(0.12, 0.02, 0.17, 0xfffaf0, -1.36, 0.5, 0.05, 0, 0, 0.35)
    for (const [x, z] of [[-2.05, -1.25], [2.05, -1.25], [-2.05, 1.45]]) andon(f, x, 0.1, z, 0.85, {}); f.lathe([[0.07, 0], [0.13, 0.1], [0.09, 0.26], [0.11, 0.3]], [0x2f4a5a, 0x7fa0b0], 1.55, 0.1, -1.25); f.tube([[1.55, 0.36, -1.25], [1.7, 0.7, -1.2], [1.5, 1, -1.22]], 0.014, C.dark, 0.006); each(9, (i) => leaf(f, 1.55 + 0.17 * sin(i * 2), 0.62 + i * 0.05, -1.19 + 0.02 * (i % 3), 0.085, C.cloth, i))
    // a railing with bronze knobs on the three open sides, lamps along the eaves
    const knobs = [0x3f5a4c, 0x7d9a80]; T.rail(f, -2.66, out - 0.1, 2.66, out - 0.1, 0.02, { h: 0.82, c: RED, gap: 0.88, knobs }); T.rail(f, -2.66, b + 0.1, -2.66, out - 0.1, 0.02, { h: 0.82, c: RED, gap: 0.9 }); T.rail(f, 2.66, b + 0.35, 2.66, out - 0.1, 0.02, { h: 0.82, c: RED, gap: 0.9, knobs })
    each(6, (i) => chochin(f, -2.25 + i * 0.9, 2.3, out - 0.32, 0.72, { c: i % 2 ? [0xffb45e, 0xfff4d0] : [0xff5a34, 0xffb890], text: i % 2 ? '紅' : '葉', fg: i % 2 ? '#8a1f2a' : '#fff4e0' })); for (const x of [-2.6, 2.6]) { pole(f, x, 0, out - 0.12, 2.66, 0.075, RED) } f.box(5.5, 0.13, 0.12, RED, 0, 2.68, out - 0.12); for (const x of [-0.95, 0.95]) pole(f, x, 0, out - 0.12, 2.66, 0.07, RED); for (const x of [-2.6, -0.95, 0.95, 2.6]) bar(f, RED, [x, 2.68, b - 0.1], [x, 2.68, out - 0.1], 0.1)
    for (const x of [-1.8, 1.8]) sudare(f, x, 2.58, out - 0.2, 1.35, 0.5, C.straw)
    f.box(1.5, 0.5, 0.08, C.dark, 0, 2.98, out - 0.02, -0.18); f.box(1.58, 0.58, 0.05, GOLD, 0, 2.98, out - 0.06, -0.18); f.sign({ t: '紅葉亭', at: [0, 2.985, out + 0.03], w: 1.3, h: 0.38, rx: -0.18, bg: null, fg: '#f6d987', dim: true, dots: 190 })
    // the roofs: a wide one over all, a lantern storey with lit screens above it
    f.box(5.2, 0.05, out + 1.8, [0x6a4a34, 0x9a7352], 0, 2.94, 1.12); hip(f, 0, 3.02, 1.14, 3.55, 3.72, 1.55, { gabled: true, ridge: 0.52, lift: 0.34, c: T.BARK, trim: RED, rolls: 0.34 })
    f.at(0, 3.95, 1.14, 0, 1, () => { f.box(2.7, 1.25, 2, C.white, 0, 0.42, 0); for (const k of both) { f.at(0, 0.5, k * 1.01, k > 0 ? 0 : PI, 1, () => { for (const x of [-0.86, 0, 0.86]) shoji(f, x, 0.06, 0.01, 0.8, 0.62, 3, 3, { c: RED }) }); f.at(k * 1.36, 0.5, 0, k * H, 1, () => { for (const x of [-0.45, 0.45]) shoji(f, x, 0.06, 0.01, 0.8, 0.62, 3, 3, { c: RED }) }) } for (const x of [-1.36, 1.36]) for (const z of [-1.01, 1.01]) post(f, x, -0.2, z, 1.3, 0.11, RED); T.rail(f, -1.6, 1.24, 1.6, 1.24, 0.02, { h: 0.34, c: RED, gap: 0.5 }); hip(f, 0, 1.06, 0, 2.15, 1.85, 0.95, { gabled: true, ridge: 0.5, lift: 0.26, c: T.BARK, trim: RED, rolls: 0.32 }) })
  }
  const floor2 = Math.floor

  // the cliff: broken blocks laid up like the real thing, each with moss where it lies flat
  const crag = (f, x, y, z, rx, ry, rz, i, moss = true) => { f.rock(rx, ry, rz, ROCK[i % 3], x, y, z, { fine: 1, seed: i * 3 + 1, rough: 0.42 }); if (moss) f.rock(rx * 0.78, ry * 0.2, rz * 0.74, MOSS, x, y + ry * 0.76, z, { fine: 1, seed: i + 40, rough: 0.35 }) }
  function cliff (S, spot) {
    // behind the hall and leaning over it
    spot(S, 'ogura', 1, 18.9, 180, (f) => { const list = [[-3.4, 0.6, 0.2, 1.3, 1.7, 1.1], [-2, 1.2, -0.1, 1.4, 2.1, 1.1], [-0.4, 1.4, -0.2, 1.3, 2.3, 1.1], [1.1, 1.1, -0.1, 1.4, 2, 1.1], [2.5, 0.5, 0.1, 1.2, 1.5, 1], [-2.7, 3.1, -0.3, 1.4, 1.5, 1.2], [-1, 3.8, -0.1, 1.6, 1.5, 1.3], [0.7, 3.5, -0.2, 1.4, 1.4, 1.2], [-1.7, 5.1, 0.25, 1.7, 0.95, 1.35], [0.2, 5, 0.1, 1.4, 0.85, 1.2]]; list.forEach(([x, y, z, a, b, c], i) => crag(f, x, y, z, a, b, c, i, y > 2 || i % 2 === 0)); each(5, (i) => f.tube([[-2.6 + i * 1.05, 4.9 - (i % 2) * 0.7, 1.1], [-2.5 + i * 1.05, 4.3 - (i % 2) * 0.7, 1.3], [-2.62 + i * 1.05, 3.5 - (i % 3) * 0.4, 1.25]], 0.022, MOSS, 0.01)) }, { h: UP })
    // beside the pond, right and left, and what the stilts' feet stand among
    spot(S, 'ogura', 5.1, 12.8, -120, (f) => { [[-1.9, 1, 0, 1.2, 1.5, 0.9], [-1.4, 2.9, -0.4, 1.1, 1.4, 0.9], [1.7, 1.1, 0, 1.2, 1.5, 0.9], [1.4, 2.8, -0.35, 1.1, 1.3, 0.9], [-0.1, 0.9, -0.75, 1.1, 1.8, 0.7], [0, 3, -0.95, 1.2, 1.7, 0.8], [2.9, 0.6, 0.2, 0.9, 1.1, 0.8], [-3, 0.7, 0.1, 0.9, 1.2, 0.8]].forEach((q, i) => crag(f, ...q, i + 11)) }, { h: 0 })
    for (const [x, z, a, b] of [[-0.9, 14.6, 0.95, 1.5], [0.3, 15.2, 1.1, 1.7], [1.7, 15.4, 1.2, 1.7], [3, 15.1, 1.1, 1.6], [4.2, 14.8, 0.9, 1.5]]) spot(S, 'ogura', x, z, 180, (f) => crag(f, 0, 1, 0, a, b, 0.75, round(x * 7 + 20), false), { h: 0 })
    const mid = M.spot('ogura', 1.7, 12.2).v; each(30, (i, a) => { const s = M.SHEETS.ogura; const d = [0, 1, 2].map((j) => s.x[j] * sin(a) + s.z[j] * cos(a)); const t = M.unit(d.map((q, j) => q - mid[j] * M.dot(d, mid))); let l = 1; let v; do { l += 0.12; v = M.go(mid, t, l) } while (L.pond(v) < 0.1 && l < 6); const [x, z] = M.on('ogura', v); if (z > 14 || L.deck(v) > -8 || L.lanes(v) < 0.25 || (x > 4 && z > 11.4)) return; const r = 0.24 + 0.17 * abs(sin(i * 5.7)); spot(S, 'ogura', x, z, i * 40, (f) => { f.rock(r * 1.3, r, r, C.stone, 0, r * 0.2, 0, { fine: 1, seed: i + 4, rough: 0.4 }); if (i % 4 === 1) bush(f, 0.2, 0.5, 0.3, { seed: i }); if (i % 5 === 2) each(6, (j) => f.tube([[0.1 * j - 0.3, 0, 0.4], [0.12 * j - 0.36, 0.3, 0.42], [0.18 * j - 0.52, 0.5, 0.5]], 0.012, MOSS, 0.004)) }) })
  }

  // the water that comes down: one sheet, over which threads of white run for ever, foam and rings where it lands
  const TALL = 5.4
  function fall (S) {
    const { v, f } = M.spot('ogura', 4.62, 12.95, -128); const [x, z] = M.flat(v); const turn = M.turn(v, f)
    S.mover((g) => {
      g.userData.passes = true; g.position.set(x, L.POND + 1.7e-4, z); g.rotation.y = turn
      const p = []; const uv = []; const at = (s, t) => [(s - 0.5) * (1.05 + 0.5 * t), TALL * (1 - t), -0.35 + 0.6 * Math.sqrt(t) + 0.06 * sin(s * 9 + t * 2) - 0.16 * (2 * s - 1) ** 2]; const [N, J] = [10, 22]
      for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) for (const [a, b] of [[i, j], [i, j + 1], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i + 1, j]]) { p.push(...at(a / N, b / J)); uv.push(a / N, b / J) }
      const water = new THREE.BufferGeometry(); water.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); water.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const now = { value: 0 }
      g.add(new THREE.Mesh(water, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { now, night: Shapes.night }, vertexShader: '#define PLANET_VERTEX\n#include <common>\nvarying vec2 vU; void main(){ vU = uv; vec3 transformed = position;\n#include <project_vertex>\n}',
        fragmentShader: `varying vec2 vU; uniform float now, night; float h(float n){ return fract(sin(n * 91.7) * 4375.5); }
        float thread(float many, float fast, float seed){ float x = vU.x * many + .35 * sin(vU.y * 5. + seed), c = floor(x), k = h(c + seed); float y = fract(vU.y * (1.1 + .5 * k) - now * fast * (.8 + .4 * k) + k * 7.); return smoothstep(.5, .12, abs(fract(x) - .5) * (1.2 + k)) * smoothstep(0., .25, y) * smoothstep(1., .55, y); }
        void main(){ float side = min(vU.x, 1. - vU.x); float ragged = .045 * sin(vU.y * 31. - now * 9.) + .035 * sin(vU.y * 77. - now * 13.); if (side < .05 + ragged) discard; float w = max(thread(9., .62, 1.), .8 * thread(17., .85, 5.)); w = max(w, smoothstep(.86, 1., vU.y)); w = max(w, .7 * smoothstep(.06, 0., vU.y)); float band = floor(w * 3. + .5) / 3.;
          vec3 c = mix(mix(vec3(.45, .68, .78), vec3(.62, .82, .9), smoothstep(.1, .5, side)), vec3(.97, 1., 1.), band); gl_FragColor = vec4(c * (1. - .55 * night), .12); }` })))
      const foam = [0, 1, 2].map((k) => { const a = Shapes.form((q) => each(9, (i) => q.egg(0.17 + 0.09 * ((i + k) % 3), 0.1 + 0.05 * (i % 2), 0.17, 0xf4fcff, -0.68 + i * 0.17, 0, 0.3 + 0.2 * sin(i * 3 + k * 2)))); g.add(a); return a })
      const rings = [0, 1, 2].map(() => { const a = Shapes.form((q) => q.as('small', () => q.ring(1, 0.018, 0xf2fcff, 0, 0, 0, H))); g.add(a); return a })
      return (t) => { now.value = t % 1000; foam.forEach((a, k) => { const q = (t * 1.3 + k / 3) % 1; a.position.y = 0.02 + 0.1 * sin(q * PI); a.scale.setScalar(0.8 + 0.3 * q) }); rings.forEach((a, k) => { const q = (t * 0.33 + k / 3) % 1; a.position.set(0, 0.02, 0.5); a.scale.set(0.5 + 1.3 * q, 1 - q, 0.35 + 0.9 * q) }) }
    })
  }

  function gate (f) { // before the path: two pillars under a small roof
    for (const k of both) { post(f, k * 1.12, -0.1, 0, 2.45, 0.19, RED); post(f, k * 1.12, -0.1, -0.7, 2.1, 0.13, RED); f.box(0.3, 0.16, 0.3, C.stone, k * 1.12, 0.02, 0); bar(f, RED, [k * 1.12, 1.7, -0.7], [k * 1.12, 1.7, 0], 0.09); fence(f, k * 2.2, 0, 1.9, 'brush', { h: 1.25 }); andon(f, k * 1.55, 0, 0.45, 0.95, { text: '紅' }) }
    f.box(2.9, 0.19, 0.2, RED, 0, 2.2, 0); f.box(2.6, 0.12, 0.12, RED, 0, 1.92, 0); each(5, (i) => leaf(f, -0.88 + i * 0.44, 2.06, 0.07, 0.1, GOLD, i)); gable(f, 0, 2.42, -0.22, 1.75, 1.05, 0.62, { c: T.BARK, rolls: 9 }); f.box(1.16, 0.4, 0.07, C.dark, 0, 2.55, 0.86, -0.12); f.sign({ t: '紅葉亭', at: [0, 2.55, 0.905], w: 1, h: 0.32, rx: -0.12, bg: null, fg: '#f6d987', dim: true, dots: 170 }); for (const k of both) chochin(f, k * 0.86, 1.62, 0.12, 0.72, { c: [0xff5a34, 0xffb890], text: '葉', fg: '#fff4e0' })
  }

  function build (S, { site, spot, within }) {
    site(S, 'momiji', (f, s) => hall(f, (x, z) => UP - L.high(within(s, x, z)))); cliff(S, spot); fall(S); spot(S, 'ogura', 0, 6.7, 180, gate)
    spot(S, 'ogura', 2.02, 9.5, 90, (f) => T.longBridge(f, 1.72, 0.62, { piers: 1, red: true, water: -0.7 }), { h: 0.42 })
    spot(S, 'ogura', 5.3, 8.7, -30, (f) => { bench(f, 0, 0, 0, 1.6, 0.7); parasol(f, 0, 0, -0.65, 0.95) }); for (const [x, z] of [[-1.5, 8.6], [-3.4, 10.2], [-3.6, 13.4], [4.6, 10.7]]) spot(S, 'ogura', x, z, 40, (f) => toro(f, 0, 0, 0, 0.85))
    const path = L.lane('紅葉坂'); for (let s = 5.6; s < L.long(path) - 0.6; s += 1.5) { const q = L.along(path, s, -(path.w + 0.12)); spot(S, 'ogura', ...M.on('ogura', q.v), 0, (f) => { pole(f, 0, -0.2, 0, 0.95, 0.045, RED) }) } // posts beside the steps
  }
  return { build, leaf, LEAF, RED }
})()
window.KyotoMaple = KyotoMaple
