// Lays out a town on the near side of a planet: streets first, then houses wall to wall along them, then low houses in
// the gaps behind. x, z from the planet's middle. Used by tokyo_plan.js and bamboo_town.js.
'use strict'
const Town = (() => {
  // [how far (x, z) is from the line, the nearest spot on it]
  const away = (x, z, line) => { let best = [1e9]; let near = Infinity; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i]; const [c, d] = line[i + 1]; const u = c - a; const v = d - b; const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); const p = x - a - u * t; const q = z - b - v * t; if (p * p + q * q > near) continue; const l = Math.hypot(p, q); if (l < best[0]) { best = [l, a + u * t, b + v * t]; near = l * l * 1.000001 } } return best }
  const circle = (r, n = 72) => Array.from({ length: n + 1 }, (_, i) => [r * Math.sin(i * 2 * Math.PI / n), r * Math.cos(i * 2 * Math.PI / n)])
  // ----- footprints: [x, z, turned, half its width, how far it reaches back, how far to the front] -----
  const lean = (x, z, BALL) => { const far = Math.hypot(x, z) || 1e-6; const a = far / BALL; const [k, n] = [-z / far, x / far]; return { v: [x / far * Math.sin(a), Math.cos(a), z / far * Math.sin(a)], turn: (p, w = 1) => { const [c, s] = [Math.cos(a), Math.sin(a) * w]; const u = [-k, 0, -n]; const d = (u[0] * p[0] + u[2] * p[2]) * (1 - c); return [p[0] * c - u[2] * p[1] * s + u[0] * d, p[1] * c + (u[2] * p[0] - u[0] * p[2]) * s, p[2] * c + u[0] * p[1] * s + u[2] * d] } } }
  const corners = ([x, z, r, w, back, front], more) => [[-w - more, -back - more], [w + more, -back - more], [w + more, front + more], [-w - more, front + more]].map(([a, b]) => [a * Math.cos(r) + b * Math.sin(r), 0, -a * Math.sin(r) + b * Math.cos(r)])
  // do two of them touch, on the ball (its radius) as it is? `more`: how much air there has to be
  function touch (a, b, more = 0, BALL = 17) {
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > Math.hypot(a[3], Math.max(a[4], a[5])) + Math.hypot(b[3], Math.max(b[4], b[5])) + more + 1.5) return false
    const A = lean(a[0], a[1], BALL); const B = lean(b[0], b[1], BALL); const mine = corners(a, more).map(([x, , z]) => [x, z])
    const other = corners(b, 0).map((p) => { const q = B.turn(p); return A.turn([0, 1, 2].map((n) => q[n] + (B.v[n] - A.v[n]) * (BALL + 1)), -1) }).map(([x, , z]) => [x, z])
    for (const list of [mine, other]) for (let i = 0; i < 4; i++) { const [p, q] = [list[i], list[(i + 1) % 4]]; const n = [q[1] - p[1], p[0] - q[0]]; const on = (l) => l.map((c) => c[0] * n[0] + c[1] * n[1]); const [m, o] = [on(mine), on(other)]; if (Math.max(...m) <= Math.min(...o) || Math.max(...o) <= Math.min(...m)) return false }
    return true
  }
  // streets: [points, half the width, how far behind the edge a house's middle stands]; free: [x, z, r] where no house may be;
  // half: a house's half width; gap: from one house to the next; first: houses standing already; walk: free space before a house
  function plan ({ streets, free, half = 1.62, gap = 3.5, walk = 0.72, reach = 24.6, first = [], size = null, boxes = [], ball = 17, inside = null, wide = 24, square = false }) { // inside: may one stand there; size: [half width, back, front], if no house may cut another's corner; square: those behind stand back to back with the rows and look along or across the nearest street, never slantwise
    const houses = first.slice(); const rows = []; const yards = []
    const fits = (x, z, g) => Math.hypot(x, z) < reach && (!inside || inside(x, z)) && free.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + half) && houses.every(([a, b]) => Math.hypot(x - a, z - b) > g) && streets.every(([l, w]) => away(x, z, l)[0] > w + half + walk)
    const clear = (own) => (!inside || inside(...own)) && !boxes.some((b) => touch([...own, ...size], b, 0.05, ball)) && (!size || houses.every((h) => !touch([...own, ...size], [...h, ...size], 0, ball)))
    for (const [line, wide, deep] of streets) for (const s of [-1, 1]) for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = line[i]; const [c, d] = line[i + 1]; const l = Math.hypot(c - a, d - b); const n = Math.ceil(l / 0.22)
      for (let k = 0; k < n; k++) { const x = a + (c - a) * k / n + (d - b) / l * s * (wide + deep); const z = b + (d - b) * k / n - (c - a) / l * s * (wide + deep); if (fits(x, z, gap)) { const [, u, v] = away(x, z, line); const own = [x, z, Math.atan2(u - x, v - z)]; if (clear(own)) { rows.push(own); houses.push(own) } } }
    }
    const look = (x, z) => { let best = [1e9]; let on = null; for (const [l] of streets) { const q = away(x, z, l); if (q[0] < best[0]) { best = q; on = l } } if (!square) return Math.atan2(best[1] - x, best[2] - z)
      let near = [1e9]; for (let i = 0; i + 1 < on.length; i++) { const q = away(x, z, [on[i], on[i + 1]]); if (q[0] < near[0]) near = [q[0], on[i + 1][0] - on[i][0], on[i + 1][1] - on[i][1]] } // across the piece of it that is nearest
      const [, u, v] = near; const s = Math.sign((best[1] - x) * -v + (best[2] - z) * u) || 1; return Math.atan2(-v * s, u * s) }
    if (square) for (const [x, z, a] of rows.slice()) { const b = size[1] * 2 + 0.06; const own = [x - b * Math.sin(a), z - b * Math.cos(a), a + Math.PI]; if (Math.hypot(own[0], own[1]) < reach && streets.every(([l, w]) => away(own[0], own[1], l)[0] > w + half + walk) && clear(own)) { yards.push(own); houses.push(own) } }
    for (let i = -wide; i <= wide; i += 0.5) for (let k = -wide; k <= wide; k += 0.5) if (fits(i, k, gap + 0.2)) { const own = [i, k, look(i, k)]; if (clear(own)) { yards.push(own); houses.push(own) } }
    // nothing behind it: it is seen from there too
    const open = ([x, z, a]) => { const u = x - 3.2 * Math.sin(a); const v = z - 3.2 * Math.cos(a); return houses.every(([p, q]) => Math.hypot(p - u, q - v) > 2.9) && Math.hypot(u, v) < 24 }
    return { houses, rows, yards, open }
  }
  // the same streets for the ground's painter: the distance to them, in GLSL
  const n = (v) => v.toFixed(2); const glsl = (points) => points.slice(1).map(([x, z], i) => `d=min(d,line(p,vec2(${n(points[i][0])},${n(points[i][1])}),vec2(${n(x)},${n(z)})));`).join('')
  return { away, circle, plan, touch, glsl, corners }
})()
if (typeof module !== 'undefined') module.exports = Town; else window.Town = Town
