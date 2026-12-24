// The people who hurry past in Tokyo, as plain as a shadow: one dark tone from head to foot, no face, no colours, only an outline
// one knows at once (a coat, long hair, a rucksack, an umbrella). Smooth all round, for they are painted flat (tokyo_crowd.js, which makes them walk).
/* global THREE, Shapes */
'use strict'
const Figures = (() => {
  const { sin, cos, PI } = Math
  const kinds = 'suit office long coat hood pack pupil bun rain trolley phone bag clerk cook maid'.split(' ')
  // which joint each part hangs on: 1 thigh, 2 shin, 3 foot, 4 arm, 5 what the left hand carries, 6 trunk, 7 head, 8 what is pulled along, 9 the shadow; its sign is its side
  function make (kind) {
    const f = new Shapes.Form(); const joints = []; let joint = 0; const is = (...names) => names.includes(kind)
    const part = (j) => { while (joints.length < f.parts.body.length) joints.push(joint); joint = j }
    // a smooth body: rows of [height, half width, half depth, its middle z, x]; deep: a shade darker (hair, shoes, bags)
    function skin (rows, { n = 8, deep = false, ends = true } = {}) {
      const p = []; const q = []; const spot = ([y, w, d, z = 0, x = 0], k) => { const a = k * 2 * PI / n; return [[x + w * sin(a), y, z + d * cos(a)], [sin(a), 0, cos(a)]] }
      const put = (...all) => all.forEach(([a, b]) => { p.push(...a); q.push(...b) })
      for (let i = 1; i < rows.length; i++) for (let k = 0; k < n; k++) { const [a, b, c, d] = [spot(rows[i - 1], k), spot(rows[i - 1], k + 1), spot(rows[i], k + 1), spot(rows[i], k)]; put(a, b, c, a, c, d) }
      if (ends) for (const [row, up] of [[rows[0], -1], [rows[rows.length - 1], 1]]) for (let k = 1; k < n - 1; k++) { const t = [0, k, k + 1].map((j) => [spot(row, j)[0], [0, up, 0]]); put(...(up > 0 ? t : t.reverse())) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); f.add(g, deep ? 0x000000 : 0xffffff)
    }
    // what most of them put up when it rains, with the arm that holds it (tokyo_crowd.js: joint 10)
    const canopy = () => { f.box(0.018, 1.05, 0.018, 0xffffff, 0.17, 1.6, 0.29); skin([[1.94, 0.6, 0.6, 0.24, 0.14], [2.06, 0.47, 0.47, 0.24, 0.14], [2.15, 0.24, 0.24, 0.24, 0.14], [2.19, 0.02, 0.02, 0.24, 0.14]], { n: 12, deep: true }) }
    const done = () => { part(0); const geo = f.meshes()[0].geometry; const ids = []; f.parts.body.forEach((g, i) => { for (let k = 0; k < g.attributes.position.count; k++) ids.push(joints[i]) }); geo.setAttribute('joint', new THREE.Float32BufferAttribute(ids, 1)); return geo }
    if (is('brolly')) { part(10); skin([[1.15, 0.032, 0.036, 0.29, 0.17], [1.2, 0.04, 0.046, 0.2, 0.22], [1.17, 0.047, 0.052, 0.02, 0.22], [1.4, 0.05, 0.058, 0, 0.2], [1.475, 0.044, 0.05, 0, 0.17]]); canopy(); return done() }
    const skirt = is('office', 'pupil', 'bun', 'maid'); const coat = is('coat', 'long', 'rain'); const woman = skirt || is('long', 'rain', 'bag'); const holds = is('rain', 'phone', 'clerk', 'cook', 'maid')
    const hip = woman ? 0.158 : 0.15; const waist = woman ? 0.115 : 0.142; const chest = woman ? 0.155 : 0.186; const should = woman ? 0.182 : 0.225
    for (const s of [-1, 1]) {
      const x = s * 0.082; const leg = skirt ? 0.8 : 1
      part(s); skin([[0.42, 0.056 * leg, 0.062 * leg, 0, x], [0.66, 0.072 * leg, 0.082 * leg, 0, x], [0.94, 0.084, 0.1, 0, x]], { n: 6, ends: false })
      part(s * 2); skin([[0.07, 0.036, 0.042, -0.008, x], [0.28, 0.05 * leg, 0.06 * leg, -0.014, x], [0.46, 0.056 * leg, 0.062 * leg, 0, x]], { n: 6, ends: false })
      part(s * 3); skin([[0, 0.048, 0.125, 0.048, x], [0.05, 0.046, 0.115, 0.04, x], [0.11, 0.036, 0.05, -0.006, x]], { n: 8, deep: true })
      part(s * 4); const up = s > 0 && holds; const y = should + 0.012
      skin(up ? [[1.15, 0.032, 0.036, 0.29, 0.17], [1.2, 0.04, 0.046, 0.2, 0.22], [1.17, 0.047, 0.052, 0.02, y], [1.4, 0.05, 0.058, 0, y - 0.02], [1.475, 0.044, 0.05, 0, y - 0.05], [1.515, 0.03, 0.036, 0, y - 0.1]] : [[0.8, 0.022, 0.04, 0.06, s * (y + 0.02)], [0.9, 0.03, 0.04, 0.045, s * (y + 0.02)], [1.18, 0.042, 0.048, -0.012, s * (y + 0.012)], [1.4, 0.05, 0.058, 0, s * (y - 0.02)], [1.475, 0.044, 0.05, 0, s * (y - 0.05)], [1.515, 0.03, 0.036, 0, s * (y - 0.1)]], { n: 6 })
      if (up && is('phone')) f.box(0.07, 0.14, 0.016, 0x000000, 0.17, 1.22, 0.33, -0.3)
      if (up && is('rain')) { part(10); canopy() }
    }
    part(6)
    if (coat) skin([[0.58, 0.215, 0.17, -0.01], [0.86, 0.182, 0.142], [1.1, 0.14, 0.108], [1.34, chest + 0.01, 0.122], [1.46, should - 0.02, 0.1], [1.53, 0.07, 0.066]])
    else skin([[0.88, hip, 0.11], [0.97, hip + 0.008, 0.114], [1.13, waist, 0.09], [1.34, chest, 0.113], [1.46, should - 0.02, 0.09], [1.53, 0.066, 0.062]])
    if (skirt) skin([[is('pupil') ? 0.68 : 0.56, is('pupil', 'maid') ? 0.25 : 0.165, is('pupil', 'maid') ? 0.2 : 0.13], [0.94, hip + 0.014, 0.118], [1.12, waist + 0.004, 0.094]], { ends: false, n: 10 })
    if (is('suit', 'clerk')) skin([[0.8, 0.178, 0.126, -0.006], [1.0, 0.164, 0.12], [1.14, 0.152, 0.1]], { ends: false })
    if (is('hood')) skin([[1.4, 0.13, 0.08, -0.07], [1.5, 0.15, 0.1, -0.075], [1.58, 0.1, 0.07, -0.07]])
    if (is('pack', 'pupil')) skin([[1.02, 0.12, 0.07, -0.17], [1.08, 0.15, 0.1, -0.18], [1.38, 0.15, 0.1, -0.17], [1.46, 0.1, 0.06, -0.15]], { deep: true })
    if (is('maid', 'cook', 'clerk')) skin([[0.72, 0.13, 0.02, 0.135], [1.0, 0.13, 0.02, 0.118], [1.36, 0.08, 0.02, 0.11]], { deep: true })
    part(7); const y = 1.54
    skin([[y - 0.06, 0.05, 0.052], [y + 0.05, 0.05, 0.054, 0.004]], { n: 6, ends: false })
    skin([[y + 0.03, 0.028, 0.034, 0.05], [y + 0.07, 0.066, 0.078, 0.03], [y + 0.15, 0.093, 0.108, 0.014], [y + 0.235, 0.098, 0.115, 0], [y + 0.31, 0.076, 0.09, -0.006], [y + 0.345, 0.03, 0.036, -0.008]])
    if (is('long', 'office', 'maid', 'bag')) { const low = is('long') ? 1.3 : is('bag') ? 1.46 : 1.5; skin([[low, is('long') ? 0.1 : 0.118, 0.045, -0.072], [y + 0.02, 0.122, 0.07, -0.05], [y + 0.18, 0.118, 0.112, -0.022], [y + 0.3, 0.096, 0.104, -0.014], [y + 0.365, 0.04, 0.045, -0.012]], { deep: true }) } else skin([[y + 0.1, 0.07, 0.04, -0.075], [y + 0.2, 0.108, 0.1, -0.03], [y + 0.31, 0.092, 0.106, -0.012], [y + 0.368, 0.036, 0.044, -0.008]], { deep: true })
    if (is('bun')) skin([[y + 0.27, 0.03, 0.03, -0.1], [y + 0.32, 0.06, 0.056, -0.1], [y + 0.39, 0.056, 0.052, -0.09], [y + 0.43, 0.02, 0.02, -0.09]], { n: 7, deep: true })
    if (is('hood')) skin([[y + 0.02, 0.116, 0.09, -0.04], [y + 0.2, 0.128, 0.124, -0.02], [y + 0.33, 0.1, 0.108, -0.02], [y + 0.395, 0.03, 0.036, -0.02]])
    if (is('cook')) skin([[y + 0.27, 0.112, 0.124], [y + 0.44, 0.12, 0.13, -0.01]])
    if (is('maid')) skin([[y + 0.33, 0.1, 0.03, 0.02], [y + 0.42, 0.086, 0.02, 0.01]])
    if (is('coat')) skin([[y + 0.265, 0.19, 0.2, 0], [y + 0.285, 0.185, 0.195, 0], [y + 0.29, 0.108, 0.12, 0], [y + 0.4, 0.092, 0.104, 0]], { n: 10, deep: true })
    if (is('suit', 'office', 'bag')) { part(-5); const x = -should - 0.034; f.box(0.02, 0.2, 0.02, 0x000000, x, 0.72, 0.1).box(0.02, 0.2, 0.02, 0x000000, x, 0.72, 0.02); f.box(is('bag') ? 0.13 : 0.075, 0.24, is('bag') ? 0.26 : 0.34, 0x000000, x, 0.52, 0.06) }
    if (is('trolley')) { part(8); f.box(0.24, 0.46, 0.17, 0x000000, 0.27, 0.31, -0.36).box(0.02, 0.5, 0.02, 0x000000, 0.27, 0.72, -0.26, 0.5) }
    part(9); f.add(new THREE.PlaneGeometry(0.72, 0.52), 0x000000, 0, 0.015, 0, -PI / 2) // its shadow
    return done()
  }
  // what tone each of them is, all through: slate, ink blue, dusk, stone
  const tones = [0x39425a, 0x2b3450, 0x454e66, 0x363a54, 0x4d566c, 0x2a3148]
  return { kinds, make, tones }
})()
if (typeof module !== 'undefined') module.exports = Figures; else window.Figures = Figures
