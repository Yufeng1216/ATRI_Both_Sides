// How far back the camera may stand from who it looks at, before something is in between.
/* global Planet, Solids, Meadow, Walk */
'use strict'
window.Eye = (() => {
  const boxes = {}
  function of (key) { // what is higher than the camera minds: boxes on the map [x0, y0, z0, x1, y1, z1], and posts on the ball [which way, how wide, how high]
    if (boxes[key]) return boxes[key]
    const o = Planet.get(key); const [mx, mz] = o.mid; const all = { box: [], post: [] }
    if (key === 'home') for (const [a, b, c, d, e, f] of Solids.WALLS) all.box.push([a, b, c, d + 1, e + 1, f + 1]); else {
      for (const [dx, dz, h = 1, wx = 1, wz = 1] of Solids.STORY[key]) if (h > 1) all.box.push([mx + dx, 64, mz + dz, mx + dx + wx, 64 + h, mz + dz + wz])
      const s = window.Stories.scenes[key]; for (const [dx, dz, r, h] of (s && s.solids) || []) if (h > 1) all.post.push([Walk.way(o, mx + dx, mz + dz), r / (o.r + 1), 64 + h])
    }
    return (boxes[key] = all)
  }
  return {
    // from `eye` (flat world) along `dir` (as seen by who stands there); not further than `far`
    clear (key, eye, dir, far) {
      const o = Planet.get(key); const { box, post } = of(key); const R = o.r + eye.y - 63; const room = 0.3; const v = Walk.way(o, eye.x, eye.z); const d3 = Walk.turned(v, [dir.x, dir.y, dir.z])
      const inside = (x, y, z, w, more) => box.some((b) => x > b[0] - more && x < b[3] + more && y > b[1] - more && y < b[4] + more && z > b[2] - more && z < b[5] + more) ||
        post.some(([p, r, h]) => y < h + more && p[0] * w[0] + p[1] * w[1] + p[2] * w[2] > Math.cos(r + more / R))
      if (inside(eye.x, eye.y, eye.z, v, 0)) return far // (never blind)
      for (let d = 0.3; d <= far; d += 0.2) {
        const q = [0, 1, 2].map((i) => v[i] * R + d3[i] * d); const l = Math.hypot(...q); const w = q.map((a) => a / l); const high = l - o.r + 63
        const [x, z] = Walk.flat(o, w); const ground = key === 'home' ? Math.max(62.87, Meadow.skin(x, z)) : 64
        if (high < ground + 0.18 || inside(x, high, z, w, d > 0.8 ? room : 0.05)) return Math.max(0.5, d - 0.25)
      }
      return 99
    }
  }
})()
