// The rooms under Tokyo's streets: a stair goes down from a narrow house to a room twice as large as that house, dug out behind it.
// Where they are, how one walks down and about there (walk.js asks), and the hole in the ground over the stair (ground.js).
// What is in them: tokyo_livehouse.js, tokyo_cellarbar.js, tokyo_foodhall.js. Used by the window and by node.
'use strict'
const Cellars = (() => {
  const node = typeof module !== 'undefined'; const Walk = node ? require('./walk') : window.Walk; const Planet = node ? require('./planet') : window.Planet; const Sites = node ? require('./tokyo_sites') : window.Sites
  const ROOMS = [node ? require('./tokyo_livehouse') : window.LiveHouse, node ? require('./tokyo_cellarbar') : window.CellarBar, node ? require('./tokyo_foodhall') : window.FoodHall]
  const ME = 0.21; const { abs, hypot, max, min } = Math; const o = () => Planet.get('tokyo'); const R = () => o().r + 1
  // the stair, in the measure of the house over it: half its width, where it begins (in front) and ends, how deep it goes; HOLE: how far back it is open to above
  const STAIR = { half: 0.95, top: 1.3, foot: -2.6, deep: 3.1, HOLE: -1.75, STEPS: 16 }
  const HIGH = 2.75 // of the rooms
  const C = { STAIR, HIGH, list: [] }

  function frame (place) { // right, front and height over the ball of the way v, in the measure of what stands at place
    let axes = null; const on = (l, yaw = 0) => Walk.on(o(), place(), l, yaw)
    const spot = (v) => { if (!axes) { const p = place(); const m = o().mid; const up = Walk.way(o(), m[0] + p[0], m[1] + p[1]); const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const to = (a) => { const q = on(a); const w = Walk.way(o(), q.x, q.z); const g = w.map((c, i) => c / dot(w, up) - up[i]); const l = hypot(...g); return g.map((c) => c / l) }; axes = { up, right: to([1, 0, 0]), front: to([0, 0, 1]), dot } }
      const { up, right, front, dot } = axes; const d = dot(up, v); return d < 0.9 ? [99, 99, 1] : [dot(right, v) * R() / d, dot(front, v) * R() / d, d] }
    return { on, spot }
  }
  for (const room of ROOMS) {
    const { key, half, long, SOLID } = room; const house = frame(() => Sites.at(key)); const { half: w, top, foot, deep } = STAIR
    const floor = -deep + (foot * foot - long * long) / (2 * R()) // both floors meet where the stair ends, though the ball bends between
    let own = null; const place = () => { if (!own) { const p = house.on([0, 0, foot - long]); const m = o().mid; own = [p.x - m[0], p.z - m[1], p.yaw, 1] } return own }
    const inner = frame(place)
    const step = (v) => { const [x, z, d] = house.spot(v); const k = max(0, min(1, (top - z) / (top - foot))); return [x, z, (R() + 0.06 - k * (deep + 0.06)) / d - R() + 64] }
    const about = (v) => { const [x, z, d] = inner.spot(v); return [x, z, (R() + floor) / d - R() + 64] }
    const onStair = (x, z, more = 0) => abs(x) < w + more && z < top && z > foot; const within = (x, z, more = 0) => abs(x) < half + more && abs(z) < long + more
    const cellar = { key, room, place, floor, at: (l, yaw) => inner.on([l[0], floor + (l[2] || 0), l[1]], yaw), stair: (z, yaw) => house.on([0, z > top ? 0.06 : 0.06 - (top - z) / (top - foot) * (deep + 0.06), z], yaw), door: (yaw) => house.on([0, 0, 2.9], yaw) }
    const way = (p) => Walk.way(o(), p.x, p.z); cellar.local = (p) => inner.spot(way(p)).slice(0, 2); cellar.above = (p) => { const [x, z] = house.spot(way(p)); return onStair(x, z, 0.3) } // where in the room; whether on the stair
    cellar.free = (x, z) => within(x, z, -ME) && SOLID.every(([p, q, c, d]) => hypot(max(0, abs(x - p) - c), max(0, abs(z - q) - d)) >= ME)
    const over = (v, y) => { const [x, z] = step(v); if (onStair(x, z, 0.3)) return y === undefined || y < 65.2; if (y !== undefined && y > 62.9) return false; const [a, b] = about(v); return within(a, b, 0.3) }
    const shut = (v, y) => {
      const [x, z] = step(v); if (z >= top && abs(x) < w + 1) return y > 63.4 ? Walk.shut(o(), v, 64, false) : 9 // out on top
      if (z > foot - 0.1) return abs(x) < w - ME ? 0 : 9; const [a, b] = about(v); if (b > long - ME) return abs(a) < w - ME ? 0 : 9
      return cellar.free(a, b) ? 0 : 9
    }
    const high = (v) => { const [x, z, y] = step(v); return onStair(x, z, 0.3) ? y : about(v)[2] }
    // how high the camera may be there: under the ceiling, and under the lintel of the stair
    const ceiling = (v) => { const [x, z, y] = step(v); return onStair(x, z, 0.3) ? (z > STAIR.HOLE ? 66.5 : y + 2.4) : about(v)[2] + HIGH - 0.12 }
    Walk.roofs.push({ key: 'tokyo', under: cellar, y: 64 + floor, over, shut, high, ceiling }); C.list.push(cellar)
  }
  C.of = (p) => { if (p.y > 63.3 || Planet.of(p.x) !== o()) return null; const roof = Walk.roof(o(), p); return roof && roof.under ? roof.under : null } // whose room, or the lower half of whose stair, somebody is in
  // the holes over the stairs, for the painter of the ground: their middle, right and front on the ball, half sizes
  C.holes = () => C.list.map(({ key }) => { const p = Sites.at(key); const m = o().mid; const mid = (STAIR.top + STAIR.HOLE) / 2; const at = Walk.on(o(), p, [0, 0, mid]); const way = (l) => { const q = Walk.on(o(), p, l); return Walk.way(o(), q.x, q.z) }; const up = Walk.way(o(), at.x, at.z); const to = (a, b) => { const g = a.map((q, i) => q - b[i]); const l = hypot(...g); return g.map((q) => q / l) }
    return { up, right: to(way([1, 0, mid]), way([-1, 0, mid])), front: to(way([0, 0, mid + 1]), way([0, 0, mid - 1])), size: [STAIR.half + 0.03, (STAIR.top - STAIR.HOLE) / 2], m } })
  C.uses = () => C.list.flatMap((c) => c.room.USES.map(({ at, ...u }) => { const p = c.at(at); const m = o().mid; return { ...u, at: [p.x - m[0], p.z - m[1]], y: p.y } }))
  C.seats = () => C.list.flatMap((c) => c.room.SEATS.map(({ at: [x, y, z], look: [u, v], ...s }) => { const p = c.at([x, z, y], Math.atan2(-u, -v)); const m = o().mid; return { ...s, at: [p.x - m[0], p.y, p.z - m[1]], yaw: p.yaw } }))
  C.song = (p) => { const c = p && C.of(p); return c ? c.room.song : '' }
  return C
})()
if (typeof module !== 'undefined') module.exports = Cellars; else window.Cellars = Cellars
