// The life of Tokyo's streets put into its scenery: hurried passers-by (tokyo_crowd.js), cars going round (tokyo_traffic.js), and
// staff and customers in the shops one can walk into. None of them is in anybody's way. Only in the window: nothing here is baked.
/* global Crowd, Inside, Roads, Shapes, Sites, TokyoPlan, Traffic, TokyoMap, Manners */
'use strict'
const Bustle = (() => {
  const node = typeof document === 'undefined'
  const B = {}
  // The ways people take, short enough to be written down with the plan (far.js): each is a straight line on its ward's sheet.
  B.short = () => Crowd.paths().map(({ i, type, side, run, len, x, z, endX, endZ }) => [i, type, side, run.length, len, x, z, endX, endZ])
  B.long = (list) => list.map(([i, type, side, n, len, x, z, endX, endZ]) => ({
    i, key: TokyoMap.WARDS[i].key, type, side, len, x, z, endX, endZ, run: Array.from({ length: n }, (_, k) => { const [a, b] = [x + (endX - x) * k / (n - 1), z + (endZ - z) * k / (n - 1)]; return { x: a, z: b, v: TokyoMap.way(i, a, b) } })
  }))

  // Set out a little at a time, like everything else (shapes.js)
  B.build = (scene) => {
    if (node) return
    scene.later(function * () {
      const ways = TokyoPlan.plan.ways ? B.long(TokyoPlan.plan.ways) : Crowd.paths(); yield
      const list = yield * Traffic.plan(); yield * Manners.lanes(ways, list.routes); Manners.start(list.cars, ways)
      scene.free(Crowd.walkers(Crowd.cast(ways))); yield
      scene.free(Traffic.fleet(list.cars.concat(window.ShutoCars ? window.ShutoCars.list() : [])))
    })
  }

  // Who is in a shop: whoever works there, and one or two looking round
  const about = (name) => {
    const shop = Inside[name]; const { uses, size } = shop; const list = (shop.crowd || []).map((p) => ({ ...p })); const front = size[2] * 0.55
    const by = (u, kind) => { const [x, z] = u.at; const l = Math.hypot(x, z - front) || 1; const k = Math.min(0.85, l * 0.6) / l; const p = [x - x * k, z + (front - z) * k]; return { kind, x: p[0], z: p[1], y: 0.06, yaw: Math.atan2(x - p[0], z - p[1]) } }
    if (name === 'sento') return list
    if (!shop.crowd) return [by(uses[1] || uses[0], 'browse'), by(uses[uses.length - 1], 'phone')]
    const x = shop.plan === 'rear' ? 0.2 : 0.75
    list.push({ ...by(uses[1], 'browse'), figure: 'office' }, { kind: 'pack', x, z: 1.75, y: 0.06, yaw: Math.PI, path: [[x + 0.15, -0.35], [x - 0.35, -0.3], [x - 0.3, 1.2]] })
    return list
  }
  const SHOPS = () => Object.keys(Inside).filter((name) => Sites.SHOPS.includes(name) && name !== 'footbath')
  B.indoors = (live) => { if (!node) for (const name of SHOPS()) live(1, (g) => { const people = Crowd.indoors(about(name)); g.add(people); g.userData.passes = true; return () => { if (g.parent.visible) people.updateTime() } }, Sites.all(name)) }
  return B
})()
window.Bustle = Bustle
