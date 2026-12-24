// The stair with the red handrails (tokyo_nooks.js; drawn in tokyo_nooks_art.js, redstair): walking up it. The ground's own
// picture (../bake.js) knows nothing above one's knee, so walk.js asks here for whoever is on it or just before it.
'use strict'
const RedStair = (() => {
  const node = typeof module !== 'undefined'; const Walk = node ? require('./walk') : window.Walk; const Planet = node ? require('./planet') : window.Planet; const Sites = node ? require('./tokyo_sites') : window.Sites
  const { abs, hypot, floor, min, max } = Math; const ME = 0.2
  const S = { N: 13, UP: 0.215, DEEP: 0.27, FOOT: 2.2, BACK: -2.86, WIDE: 1.42 }; S.TOP = S.N * S.UP // steps, how high and deep; where the lowest begins; the rail at the end; the rails at the sides
  const o = () => Planet.get('tokyo'); let axes = null
  const spot = (v) => { // right, front, and how much further out the ground of its own flat floor is there (as in tokyo_park.js)
    if (!axes) { const p = Sites.at('redstair'); const m = o().mid; const up = Walk.way(o(), m[0] + p[0], m[1] + p[1]); const to = (l) => { const q = Walk.on(o(), p, l); const w = Walk.way(o(), q.x, q.z); const d = w[0] * up[0] + w[1] * up[1] + w[2] * up[2]; const g = w.map((c, i) => c / d - up[i]); const s = hypot(...g); return g.map((c) => c / s) }; axes = { up, right: to([1, 0, 0]), front: to([0, 0, 1]) } }
    const dot = (a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]; const d = dot(axes.up); if (d < 0.99) return [99, 99, 1]; const l = (o().r + 1) / d; return [dot(axes.right) * l, dot(axes.front) * l, d]
  }
  S.rise = (z) => max(0, min(S.N, floor((S.FOOT - z) / S.DEEP) + 1)) * S.UP
  S.barred = (x, z) => abs(x) > S.WIDE - ME || z < S.BACK + ME || (abs(x) < 0.03 + ME && z < 2.16 && z > S.FOOT - S.N * S.DEEP - 0.45 - ME) || hypot(x - 1.28, z + 2.55) < 0.14 + ME || hypot(x + 1.32, z + 2.6) < 0.06 + ME // the rails, the tree and the lamp up there
  const RING = Array.from({ length: 8 }, (_, i) => i * Math.PI / 4)
  Walk.stairs.push({
    key: 'tokyo', y: 64, over: (v) => { const [x, z] = spot(v); return abs(x) < 1.7 && z < 2.7 && z > -3 },
    shut: (v, y) => { const [x, z] = spot(v); if (abs(x) < 1.7 && z < S.FOOT) return S.barred(x, z) ? 9 : 0; let n = 0 // before it: what else stands there
      for (const a of RING) { const q = Walk.along(v, Walk.turned(v, [Math.sin(a), 0, Math.cos(a)]), 0.27 / (o().r + 1))[0]; const [p, r] = spot(q); if (abs(p) < S.WIDE && r < 2.45) continue; const k = Walk.at(o(), q); if (k === 255 || Walk.high(k) > y + 1.1) n++ } return n },
    high: (v) => { const [, z, d] = spot(v); if (z > S.FOOT) return Walk.at(o(), v) === 255 ? 64.05 : Walk.high(Walk.at(o(), v)); return (o().r + 1 + S.rise(z)) / d - o().r + 63 }
  })
  S.at = (x, z) => Walk.on(o(), Sites.at('redstair'), [x, S.rise(z), z])
  const use = (x, z, from, say, does, pose, secs, told) => { const p = S.at(x, z); const m = o().mid; return { at: [p.x - m[0], p.z - m[1]], y: p.y, from, say, does, pose, item: '', secs, told, own: true } } // she waits at the foot
  S.uses = () => [use(0.6, -1.7, 1.3, '停下来，回头看', '站在新宿一段红扶手的石阶上回头看', 'think', 9, ['好像一直在找谁。是哪里，是谁，想不起来。', '擦肩而过的人也停下来，回过了头。', '风把头发吹到前面，那一秒长得像一整个夏天。'])]
  return S
})()
if (typeof module !== 'undefined') module.exports = RedStair; else window.RedStair = RedStair
