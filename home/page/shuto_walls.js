// The walls against the noise along the expressway (tokyo_shuto.js), only where houses stand close beside it, so that nobody loses a
// view: grey louvres where a house is right behind, clear panes between steel posts everywhere else; in two bends the frames
// arch over the edge of the road, as the real ones do.
'use strict'
const ShutoWalls = (() => {
  const { ceil, max } = Math; const STEEL = 0xb9c4d0; const GREY = [0x8f99a6, 0xc4ccd6]; const SLAT = 0x6f7a8a; const GREEN = 0x2f8f6a; const CLEAR = 0xe6f6fb
  // [side: 1 right, -1 left, from, to, where of that the louvres are, arched]: along the ring, in blocks
  const RUNS = [
    [1, 12, 27, [[13, 20]]], [1, 91, 118, [[106, 118]], true], [1, 126, 140, []], [1, 215, 240, [[226, 236]]], [1, 250, 262, [[250, 256]]],
    [-1, 170, 194, [[180, 189]]], [-1, 235, 257, [[235, 242], [247, 254]]], [-1, 281, 303, [[285, 297]]], [-1, 347, 373, [[352, 362]], true]
  ]
  const BAY = 1.2; const W = {}
  W.at = (s, side) => RUNS.find((r) => r[0] === side && s >= r[1] && s <= r[2])
  W.arched = (s, side) => { const r = W.at(s, side); return !!(r && r[4]) }

  // of a piece of road from c to d: on (s, how far right, how high) → a spot of it, band: a strip along it, w: half the road
  W.draw = (f, on, band, c, d, side, w) => {
    for (const [k, from, to, louvres, arch] of RUNS) {
      const a = max(c, from); const b = Math.min(d, to); if (k !== side || b - a < 0.3) continue
      const z = side * (w + 0.075); const top = arch ? 1.62 : 1.5; const inner = side * (w + 0.045); const curve = [[z, top], [side * (w + 0.03), 1.92], [side * (w - 0.14), 2.18], [side * (w - 0.42), 2.34]]
      for (let i = ceil((a - from) / BAY - 1e-6) - 1; from + i * BAY < b - 0.02; i++) {
        const s = max(a, from + i * BAY); const e = Math.min(b, from + (i + 1) * BAY); if (e - s < 0.02) continue; const grey = louvres.some(([p, q]) => (s + e) / 2 > p && (s + e) / 2 < q)
        const edge = grey ? 1.02 : 0.3; if (grey) {
          f.as('small', () => { band(f, on, [s, e], [[z, 0.27], [z, 1.02]], GREY); for (let y = 0.4; y < 1; y += 0.115) band(f, on, [s, e], [[inner, y], [side * (w + 0.02), y + 0.035], [z, y + 0.06]], SLAT); for (const p of [0.34, 0.67]) { const m = s + (e - s) * p; band(f, on, [m - 0.012, m + 0.012], [[side * (w + 0.018), 0.3], [side * (w + 0.018), 1.02]], STEEL) } })
        }
        f.as('glass', () => { band(f, on, [s, e], [[z, edge], [z, top]], CLEAR); if (arch) band(f, on, [s, e], curve, CLEAR) })
        f.as('small', () => {
          band(f, on, [s, e], [[inner, 0.275], [inner, 0.325]], GREEN)
          for (const y of grey ? [1.04, top] : [0.36, 0.93, top]) f.tube([on(s, z, y), on(e, z, y)], 0.017, STEEL)
          if (arch) for (const p of curve.slice(2)) f.tube([on(s, ...p), on(e, ...p)], 0.015, STEEL)
          for (const q of [...(s === from + i * BAY ? [s] : []), ...(to - e < 0.02 ? [e] : [])]) { f.tube([on(q, z, 0.22), on(q, z, top)], 0.034, STEEL); if (arch) f.tube([[z, top], ...curve].map((p) => on(q, ...p)), 0.026, STEEL) }
        })
      }
    }
  }
  return W
})()
if (typeof module !== 'undefined') module.exports = ShutoWalls; else window.ShutoWalls = ShutoWalls
