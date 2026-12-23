// Lays out a town on the near side of a planet: streets first, then houses wall to wall along them, then low houses in
// the gaps behind. x, z from the planet's middle. Used by tokyo_plan.js and bamboo_town.js.
'use strict'
const Town = (() => {
  // [how far (x, z) is from the line, the nearest spot on it]
  const away = (x, z, line) => { let best = [1e9]; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i]; const [c, d] = line[i + 1]; const u = c - a; const v = d - b; const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); const l = Math.hypot(x - a - u * t, z - b - v * t); if (l < best[0]) best = [l, a + u * t, b + v * t] } return best }
  const circle = (r, n = 72) => Array.from({ length: n + 1 }, (_, i) => [r * Math.sin(i * 2 * Math.PI / n), r * Math.cos(i * 2 * Math.PI / n)])
  // streets: [points, half the width, how far behind the edge a house's middle stands]; free: [x, z, r] where no house may be;
  // half: a house's half width; gap: from one house to the next; first: houses standing already; walk: free space before a house
  function plan ({ streets, free, half = 1.62, gap = 3.5, walk = 0.72, reach = 24.6, first = [] }) {
    const houses = first.slice(); const rows = []; const yards = []
    const fits = (x, z, g) => Math.hypot(x, z) < reach && free.every(([a, b, r]) => Math.hypot(x - a, z - b) > r + half) && houses.every(([a, b]) => Math.hypot(x - a, z - b) > g) && streets.every(([l, w]) => away(x, z, l)[0] > w + half + walk)
    for (const [line, wide, deep] of streets) for (const s of [-1, 1]) for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = line[i]; const [c, d] = line[i + 1]; const l = Math.hypot(c - a, d - b); const n = Math.ceil(l / 0.22)
      for (let k = 0; k < n; k++) { const x = a + (c - a) * k / n + (d - b) / l * s * (wide + deep); const z = b + (d - b) * k / n - (c - a) / l * s * (wide + deep); if (fits(x, z, gap)) { const [, u, v] = away(x, z, line); rows.push([x, z, Math.atan2(u - x, v - z)]); houses.push(rows[rows.length - 1]) } }
    }
    const look = (x, z) => { let best = [1e9]; for (const [l] of streets) { const q = away(x, z, l); if (q[0] < best[0]) best = q } return Math.atan2(best[1] - x, best[2] - z) }
    for (let i = -24; i <= 24; i += 0.5) for (let k = -24; k <= 24; k += 0.5) if (fits(i, k, gap + 0.2)) { yards.push([i, k, look(i, k)]); houses.push(yards[yards.length - 1]) }
    // nothing behind it: it is seen from there too
    const open = ([x, z, a]) => { const u = x - 3.2 * Math.sin(a); const v = z - 3.2 * Math.cos(a); return houses.every(([p, q]) => Math.hypot(p - u, q - v) > 2.9) && Math.hypot(u, v) < 24 }
    return { houses, rows, yards, open }
  }
  // the same streets for the ground's painter: the distance to them, in GLSL
  const n = (v) => v.toFixed(2); const glsl = (points) => points.slice(1).map(([x, z], i) => `d=min(d,line(p,vec2(${n(points[i][0])},${n(points[i][1])}),vec2(${n(x)},${n(z)})));`).join('')
  return { away, circle, plan, glsl }
})()
window.Town = Town
