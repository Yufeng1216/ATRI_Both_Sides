// The upper storeys of the hotel in Shibuya (tokyo_hotel_up.js): walking about there (walk.js asks here) and the lift that goes
// up to them. It takes whoever steps in, shut, and opens at the next storey; ../guest.js rides it. Used by the window and by node.
'use strict'
const Storeys = (() => {
  const node = typeof module !== 'undefined'; const Walk = node ? require('./walk') : window.Walk; const Planet = node ? require('./planet') : window.Planet; const Sites = node ? require('./tokyo_sites') : window.Sites
  const Up = node ? require('./tokyo_hotel_up') : window.HotelUp
  const IN = [-3, 3, -2.55, 1.95]; const ME = 0.21 // the inner walls; how wide one is, both in the hotel's own measure
  const S = { SECS: 3.6, NAMES: ['1楼', '2楼', '3楼'], HIGH: [0.1, ...Up.FLOORS] }
  const o = () => Planet.get('tokyo'); const place = () => Sites.at('hotel'); const on = (l, yaw) => Walk.on(o(), place(), l, yaw)
  let axes = null
  // where on storey n the way v goes through its floor: right, front, and how high that is, as one walks
  const spot = (v, n) => {
    const R = o().r + 1; if (!axes) { const p = place(); const m = o().mid; const up = Walk.way(o(), m[0] + p[0], m[1] + p[1]); const to = (a) => { const q = on(a, 0); const w = Walk.way(o(), q.x, q.z); const d = w[0] * up[0] + w[1] * up[1] + w[2] * up[2]; const g = w.map((c, i) => c / d - up[i]); const l = Math.hypot(...g); return g.map((c) => c / l) }; axes = { up, right: to([1, 0, 0]), front: to([0, 0, 1]), size: p[3] || 1 } }
    const dot = (a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]; const d = dot(axes.up); if (d < 0.9) return [99, 99, 0]; const l = (R + S.HIGH[n] * axes.size) / d; return [dot(axes.right) * l / axes.size, dot(axes.front) * l / axes.size, l - R + 64]
  }
  S.at = (n, l, yaw) => on([l[0], S.HIGH[n] + (l[2] || 0), l[1]], yaw) // [right, front, above the floor] on storey n
  S.cabin = (n) => S.at(n, [Up.LIFT.x, Up.LIFT.z], -Math.PI / 2)
  S.door = (n) => S.at(n, [Up.LIFT.x + 0.95, Up.LIFT.z], -Math.PI / 2)
  S.of = (p) => { if (Planet.of(p.x) !== o() || p.y > 78) return -1; const [x, z] = spot(Walk.way(o(), p.x, p.z), 0); return Math.abs(x) > 3.5 || Math.abs(z) > 3 ? -1 : p.y > on([0, S.HIGH[2], 0]).y - 1.2 ? 2 : p.y > on([0, S.HIGH[1], 0]).y - 1.2 ? 1 : 0 } // which storey somebody is on, -1: not in the house
  for (const n of [2, 1]) {
    const over = (v) => { const [x, z] = spot(v, n); return x > IN[0] - 0.4 && x < IN[1] + 0.4 && z > IN[2] - 0.4 && z < IN[3] + 0.4 }
    const shut = (v) => { const [x, z] = spot(v, n); return x < IN[0] + ME || x > IN[1] - ME || z < IN[2] + ME || z > IN[3] - ME || Up.SOLID[n - 1].some(([a, b, c, d]) => Math.hypot(Math.max(0, Math.abs(x - a) - c), Math.max(0, Math.abs(z - b) - d)) < ME) ? 9 : 0 }
    Walk.roofs.push({ key: 'tokyo', get y () { return on([0, S.HIGH[n], 0]).y }, high: (v) => spot(v, n)[2], over, shut })
  }
  return S
})()
if (typeof module !== 'undefined') module.exports = Storeys; else window.Storeys = Storeys
