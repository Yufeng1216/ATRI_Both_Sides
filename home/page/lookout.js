// The roof over Shibuya that one can go up to: SHIBUYA SKY. A lift inside the tower goes up and down by the
// clock, like the big wheel (wheel.js), so the world (node) and the window agree about it; up there one walks about on
// the open deck (walk.js asks here). The tower itself: tokyo_sky.js.
'use strict'
const Lookout = (() => {
  const node = typeof module !== 'undefined'; const Walk = node ? require('./walk') : window.Walk; const Planet = node ? require('./planet') : window.Planet; const Sites = node ? require('./tokyo_sites') : window.Sites
  const { lift: LIFT, top: DECK } = (node ? require('./tokyo_inside') : window.Inside).sky // where in the tower the lift goes, its doors to the front; what is on the deck
  const PI = Math.PI; const HIGH = 26; const WAIT = 9; const RIDE = 10; const ROUND = 2 * (WAIT + RIDE); const HALF = DECK.half; const TOP = HIGH - 0.12 // the car's floor is 0.12 thick
  const R = { HIGH, HALF, LIFT, DECK, WAIT, RIDE, ROUND, get PLACE () { return Sites.at('sky') } }
  const o = () => Planet.get('tokyo'); const on = (l, yaw) => Walk.on(o(), R.PLACE, l, yaw)
  // now: milliseconds → h: how high it is, top: which end it is at or goes to, waits: seconds it still stands there (0: under way)
  R.at = (now) => { const t = now / 1000 % ROUND; const half = t % (WAIT + RIDE); const top = t >= WAIT + RIDE; const k = Math.max(0, half - WAIT) / RIDE; const e = k * k * (3 - 2 * k); return { h: TOP * (top ? 1 - e : e), top: k ? !top : top, waits: Math.max(0, WAIT - half), left: top ? ROUND - t : t < 0.01 ? 0 : ROUND - t } }
  R.until = (now, top) => { const t = now / 1000 % ROUND; const own = top ? WAIT + RIDE : 0; const d = ((t - own) % ROUND + ROUND) % ROUND; return d < WAIT ? 0 : ROUND - d } // till it stands open there
  R.seat = (now, n) => { const p = on([LIFT[0] + (n ? -0.32 : 0.32), R.at(now).h + 0.12, LIFT[1]], PI); return { pos: { x: p.x, y: p.y, z: p.z }, yaw: p.yaw } }
  R.door = (top) => on([LIFT[0], top ? HIGH : 0, LIFT[1] + 1.6], PI) // before its doors

  // ----- walking on the roof -----
  let axes = null
  const spot = (v, high = HIGH) => { // where on the deck: right, front, from its middle
    if (!axes) { const p = R.PLACE; const m = o().mid; const at = Walk.way(o(), m[0] + p[0], m[1] + p[1]); const to = (l) => { const q = on(l, 0); const w = Walk.way(o(), q.x, q.z); const d = w[0] * at[0] + w[1] * at[1] + w[2] * at[2]; const g = w.map((c, i) => c / d - at[i]); const n = Math.hypot(...g); return g.map((c) => c / n) }; axes = [at, to([1, 0, 0]), to([0, 0, 1])] }
    const d = axes.map((a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]); if (d[0] < 0.9) return [99, 99]; const far = (o().r + 1 + high) / d[0]; return [d[1] * far, d[2] * far]
  }
  R.spot = spot; R.Y = 64 + HIGH
  R.shaft = (v, high = HIGH) => { const [x, z] = spot(v, high); return Math.abs(x - LIFT[0]) < 0.85 && Math.abs(z - LIFT[1]) < 0.85 } // nobody walks into it, neither here nor below (bake.js)
  R.up = (p) => p.y > 80 && Planet.of(p.x).key === 'tokyo' // is one up there (the temple in the valley is as high)
  R.over = (v) => { const [x, z] = spot(v); return Math.abs(x) < HALF + 0.3 && Math.abs(z) < HALF + 0.3 }
  R.shut = (v) => { const [x, z] = spot(v); return Math.abs(x) > HALF - 0.2 || R.shaft(v) || Math.abs(z) > HALF - 0.2 || DECK.solid.some(([a, b, c, d]) => Math.abs(x - a) < c + 0.2 && Math.abs(z - b) < d + 0.2) ? 9 : 0 }
  Walk.roofs.push({ key: 'tokyo', y: 64 + HIGH, over: R.over, shut: R.shut })
  return R
})()
if (typeof module !== 'undefined') module.exports = Lookout; else window.Lookout = Lookout
