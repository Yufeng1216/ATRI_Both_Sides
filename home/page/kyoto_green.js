// Where Kyoto's trees and street lamps stand: worked out from the setting out, the same every time.
'use strict'
const KyotoGreen = (() => {
  const node = typeof module !== 'undefined'; const M = node ? require('./kyoto_map') : window.KyotoMap; const L = node ? require('./kyoto_land') : window.KyotoLand; const G = {}
  const { sin, cos, PI, sqrt, abs, floor, max } = Math
  // kept free: [district, x, z, how far]
  const FREE = [['eki', 0, 11, 7.5], ['eki', 11.5, 9.6, 6], ['eki', -11, -7.2, 5.5], ['eki', -16, -7, 4], ['kiyo', 4.5, -7, 3.2], ['minami', 0, 0, 7], ['kin', 0, 8.6, 2.4], ['kamo', 6.6, 9.8, 2], ['kiyo', -9.5, 6, 2.6], ['yuki', -10.4, 0, 6.6], ['inari', -1, 17.6, 1.6], ['inari', 0, -15, 4], ['haru', 0, -6, 3], ['haru', 0, 6.4, 1.2], ['ogura', 0, 6.9, 1.7], ['ogura', 0.6, 8.5, 1.5], ['ogura', 1, 18.8, 2.8], ['ogura', 5.2, 13, 2.2], ['ogura', -2.6, 15.9, 1.3], ['ogura', 5.2, 9.2, 1.4]]
  // set by hand: [district, x, z, kind, size]
  const SET = [
    ['eki', -6.2, 7.6, 'cherry', 0.8], ['eki', 13, -12.2, 'maple', 0.85], ['eki', -7.8, -13, 'maple', 0.8], ['haru', 3.6, 3.6, 'cherry', 0.62], ['haru', -3.5, 3.7, 'cherry', 0.66],
    ['kiyo', -4.6, -3, 'cherry', 1], ['kiyo', -5.6, 0.6, 'cherry', 0.95], ['kiyo', 0.2, -8.6, 'cherry', 1.05], ['kiyo', 3.2, -10.4, 'cherry', 0.9], ['kiyo', 9.4, -7.4, 'cherry', 1], ['kiyo', 6.6, -8.4, 'cherry', 0.85], ['kiyo', -2.2, -6.2, 'cherry', 0.9], ['kiyo', 10.6, 2.6, 'cherry', 0.95], ['kiyo', -6.2, 9.6, 'cherry', 1], ['kiyo', -1.4, 11, 'cherry', 1], ['kiyo', 4, 11.4, 'cherry', 0.95],
    ['kin', -3.4, 2.4, 'pine', 0.62], ['kin', 3.7, 1.3, 'pine', 0.7], ['kin', 2.6, -7.2, 'pine', 0.95], ['kin', -5.2, -7.4, 'maple', 1], ['kin', 7.4, -5.8, 'maple', 1.05], ['kin', -8, -3.8, 'maple', 0.95], ['kin', 8.8, 5.2, 'maple', 0.9], ['kin', -8, 5.8, 'maple', 1], ['kin', -3.8, 8.4, 'maple', 0.8], ['kin', 4.2, 7.9, 'maple', 0.78],
    ['yuki', -4.9, 1.6, 'pine', 0.8], ['kamo', 6.0, -9.4, 'willow', 0.95], ['kamo', 5.9, -3.2, 'willow', 1], ['kamo', 5.9, 2.8, 'willow', 0.95], ['kamo', 5.9, 6.4, 'willow', 0.9], ['gion', -2.6, 13.8, 'willow', 0.8], ['ogura', 5.6, 4.2, 'maple', 0.9], ['ogura', -5.4, 4, 'maple', 0.95], ['ogura', 3.4, -6.8, 'pine', 0.9], ['ogura', 10.6, 4.9, 'maple', 1],
    ['ogura', -2.7, 7.9, 'maple', 0.95], ['ogura', 3.6, 7.6, 'maple', 0.8], ['ogura', -1.9, 12.7, 'maple', 0.78], ['ogura', -3.1, 13.8, 'gold', 0.8], ['ogura', 6.9, 10.7, 'maple', 1.05], ['ogura', 7.2, 14.4, 'maple', 1.15], ['ogura', -6.8, 13.6, 'maple', 1.1], ['ogura', -2.2, 20.6, 'maple', 1.15], ['ogura', 1.6, 21.3, 'gold', 1.1], ['ogura', 5, 20.4, 'maple', 1.2], ['ogura', -5, 18.2, 'maple', 1.1]
  ]
  let had = null
  G.lists = () => {
    if (had) return had; let seed = 20261; const random = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647 }
    const trees = []; const lamps = []; const sites = Object.values(M.SITES); const free = FREE.map(([on, x, z, r]) => [M.spot(on, x, z).v, r]); let n = 0
    const add = (v, kind, s) => trees.push({ v, kind, s, seed: ++n, r: (kind === 'bamboo' ? 0.9 : kind === 'cedar' ? 1.05 : 1.6) * s })
    for (const [on, x, z, kind, s] of SET) add(M.spot(on, x, z).v, kind, s)
    const fits = (v, r, gap = 0) => !free.some(([c, w]) => M.apart(v, c) < w + r * 0.4) && !trees.some((t) => M.apart(v, t.v) < t.r + r + gap) && L.water(v) > 0.7 && L.lanes(v) > 0.45 && !sites.some((s) => L.box(v, s) < r * 0.8) && L.deck(v) < -8 && !M.DECKS.some((d) => { const [x, z] = M.on(d.on, v); const [a, b, c, e] = d.box; return x > a - r && x < c + r && z > b - r && z < e + r }) && ![...M.YARDS.map((y) => ({ on: y.on, box: [y.x - y.w, y.z - y.d, y.x + y.w, y.z + y.d] })), M.GRAVEL].some((y) => { const [x, z] = M.on(y.on, v); return M.dot(v, M.SHEETS[y.on].c) > 0.5 && x > y.box[0] - r * 0.7 && x < y.box[2] + r * 0.7 && z > y.box[1] - r * 0.7 && z < y.box[3] + r * 0.7 })
    // the bamboo path: close on both sides
    const path = L.lane('竹の道'); for (let i = 0; i < 900; i++) { const s = random() * L.long(path); const off = (random() < 0.5 ? -1 : 1) * (1.9 + 4.2 * random() ** 1.5); const { v } = L.along(path, s, off); const [x, z] = M.on('take', v); if (M.dot(v, M.SHEETS.take.c) < 0.7 || x < -13 || x > 16 || z < -5.5 || z > 9) continue; if (fits(v, 0.5)) add(v, 'bamboo', 0.85 + 0.25 * random()) }
    for (let i = 0; i < 5200; i++) {
      const y = 1 - 2 * random(); const a = random() * 2 * PI; const q = sqrt(1 - y * y); const v = [q * sin(a), y, q * cos(a)]; const s = L.season(v); const ina = M.apart(v, M.SHEETS.inari.c) < 17 && L.high(v) > 0.4; const wood = L.high(v) > 0.9 || y < -0.72; const k = random()
      const kind = ina ? (k < 0.7 ? 'cedar' : 'bare') : s === 0 ? (k < 0.72 ? 'cherry' : k < 0.9 ? 'young' : 'pine') : s === 1 ? (k < 0.75 ? 'green' : k < 0.9 ? 'cedar' : 'pine') : s === 2 ? (k < 0.74 ? 'maple' : k < 0.86 ? 'gold' : 'pine') : (k < 0.45 ? 'bare' : k < 0.75 ? 'cedar' : 'pine'); const size = 0.75 + 0.4 * random()
      if (fits(v, (kind === 'cedar' ? 1.05 : 1.6) * size, wood ? -0.35 : 1.5)) add(v, kind, size)
    }
    // lamps along the lanes, now left, now right
    const lit = (v, wide, much) => glow.push([v, wide, much]); const glow = []
    for (const l of L.LANES) { if (/千本|池|路地|渡月/.test(l.name)) continue; const long = L.long(l); let k = 0; for (let s = 2.2; s < long - 1; s += l.laid === 'stone' ? 5.2 : 6.4) { for (const side of [k % 2 ? 1 : -1, k % 2 ? -1 : 1]) { const q = L.along(l, s, side * (l.w + 0.26)); if (L.lanes(q.v) < 0.16 || L.water(q.v) < 0.8 || sites.some((t) => L.box(q.v, t) < 0.2) || trees.some((t) => M.apart(t.v, q.v) < 0.7) || lamps.some((t) => M.apart(t.v, q.v) < 3.4) || L.deck(q.v) > -8 || free.slice(1, 4).some(([c, r]) => M.apart(q.v, c) < r)) continue; lamps.push({ v: q.v, f: q.right.map((x) => -x * side), name: l.name, earth: l.laid === 'earth' }); lit(q.v, 2.7, 0.75); break } k++ } }
    for (const s of sites) { const door = M.go(s.v, s.f, s.front + 0.5); if (s.kind === 'mise') lit(door, 3.4, 0.95); else if (s.kind === 'row') lit(door, 2.2, s.on === 'gion' ? 0.7 : 0.45); else lit(door, 3.2, 0.7) }
    const tunnel = L.lane('千本鳥居'); for (let s = 5; s < L.long(tunnel); s += 3) lit(L.along(tunnel, s).v, 2, 0.5)
    for (const [on, x, z, w, m] of [['eki', 0, 9, 6, 0.6], ['eki', 0, 0, 9, 0.5], ['kiyo', 3, 1, 5, 0.6], ['kamo', -6, -5, 3, 0.7], ['kamo', -6, 0, 3, 0.7], ['kamo', -6, 5, 3, 0.7], ['kin', -1, -3.4, 4, 0.5], ['minami', 0, 0, 5, 0.4]]) lit(M.spot(on, x, z).v, w, m)
    const fallen = trees.filter((t) => /cherry|maple|gold|green/.test(t.kind)).map((t) => [t.v, 2.6 * t.s, 0.62])
    return (had = { trees, lamps, glow, fallen })
  }
  return G
})()
if (typeof module !== 'undefined') module.exports = KyotoGreen; else window.KyotoGreen = KyotoGreen
