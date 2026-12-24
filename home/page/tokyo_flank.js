// The bare walls of Tokyo's walk-in shops, where they stand at a corner: a stone foot, narrow windows with the shop's light behind
// them, a lamp, pipes, a meter, a vent, flower pots; behind, the kitchen door. The walls are measured as they were drawn.
/* global THREE */
'use strict'
const Flank = (() => {
  const { abs, min, max, PI } = Math; const pm = [-1, 1]
  const STONE = [0x5f6570, 0x9aa0a8]; const DARK = [0x272c3a, 0x4a5164]; const STEEL = [0x8d98a6, 0xe2e8ee]; const LIT = [0xffc569, 0xfff1c4]; const POT = [0xa3553a, 0xdd8f63]; const LEAF = [0x2f7d4f, 0x9cc76a]
  // The outermost broad upright faces looking along an axis (0: x, 2: z) to one side: [how far out, from, to], or null
  function wall (f, from, axis, s) {
    const back = f.m.clone().invert(); const other = 2 - axis; const flat = {}
    for (const g of f.parts.body.slice(from)) {
      const p = g.clone().applyMatrix4(back).attributes.position.array
      for (let i = 0; i < p.length; i += 9) {
        const at = p[i + axis] * s; if (at < 1 || abs(p[i + 3 + axis] * s - at) + abs(p[i + 6 + axis] * s - at) > 0.02) continue
        const [a, b] = [i + other, i + 1]; const area = abs((p[a + 3] - p[a]) * (p[b + 6] - p[b]) - (p[b + 3] - p[b]) * (p[a + 6] - p[a])) / 2; if (area < 0.25 || min(p[b], p[b + 3], p[b + 6]) > 1.6) continue
        const key = Math.round(at * 25); const q = flat[key] = flat[key] || [0, 9, -9, 0]; q[0] += area; q[1] = min(q[1], p[a], p[a + 3], p[a + 6]); q[2] = max(q[2], p[a], p[a + 3], p[a + 6]); q[3] = max(q[3], at)
      }
    }
    const best = Object.values(flat).filter((q) => q[0] > 2.4).sort((a, b) => b[3] - a[3])[0]; return best ? [best[3], best[1], best[2]] : null
  }
  // Whether a board hangs there already (its corners, as signs.js would lay them)
  function boarded (f, from, s, at) {
    const back = f.m.clone().invert(); return f.signs.slice(from).some(([b, m]) => { const p = new THREE.Vector3(...(b.at || [0, 0, 0])).applyMatrix4(m).applyMatrix4(back); return p.x * s > at - 0.12 && p.y < 2.7 })
  }
  // one wall, its own front to +z: from -w to w. free: no board on it
  function dress (f, w, v, free) {
    f.box(w * 2, 0.34, 0.05, STONE, 0, 0.17, 0.025).box(w * 2, 0.03, 0.08, DARK, 0, 0.35, 0.03).box(w * 2, 0.05, 0.06, STEEL, 0, 2.42, 0.03)
    const n = w > 1.9 ? 3 : 2; const step = (w * 2 - 0.7) / n
    for (let k = 0; free && k < n; k++) {
      const x = -w + 0.6 + step * (k + 0.5) - 0.12; const wide = min(0.78, step - 0.3)
      if ((k + v) % 3 === 2) { // a trellis with something climbing it
        for (let j = 0; j < 4; j++) f.box(0.025, 1.35, 0.025, [0x8a5a34, 0xc48f58], x + (j - 1.5) * wide / 3, 1.2, 0.045); for (let j = 0; j < 4; j++) f.box(wide, 0.025, 0.02, [0x8a5a34, 0xc48f58], x, 0.66 + j * 0.36, 0.065)
        for (let j = 0; j < 8; j++) f.rock(0.13, 0.12, 0.06, j % 3 ? LEAF : [0xe07a9a, 0xffc3d3], x + Math.sin(j * 2.3 + v) * wide * 0.4, 0.62 + j * 0.155, 0.09, { fine: 0, seed: j + v }); continue
      }
      f.box(wide + 0.12, 1.3, 0.05, DARK, x, 1.42, 0.03); f.as('pane', () => f.add(new THREE.PlaneGeometry(wide, 1.18), LIT, x, 1.42, 0.058))
      f.box(0.035, 1.18, 0.03, DARK, x, 1.42, 0.07).box(wide, 0.03, 0.03, DARK, x, 1.68, 0.07).box(wide + 0.22, 0.05, 0.13, STEEL, x, 0.76, 0.065)
      if ((k + v) % 2) for (let j = 0; j < 3; j++) { f.box(0.16, 0.12, 0.1, POT, x + (j - 1) * 0.23, 0.84, 0.07); f.rock(0.085, 0.09, 0.06, j % 2 ? LEAF : [0xe8b23a, 0xffe58a], x + (j - 1) * 0.23, 0.96, 0.07, { fine: 0, seed: j + v }) }
      else f.box(wide + 0.2, 0.05, 0.2, DARK, x, 2.12, 0.1, 0.25)
    }
    const e = -w + 0.2; f.rod(0.035, 0.035, 2.3, STEEL, e, 1.2, 0.06); for (const y of [0.5, 1.3, 2.1]) f.box(0.12, 0.04, 0.09, DARK, e, y, 0.045); f.box(0.2, 0.28, 0.09, STEEL, e + 0.24, 1.55, 0.045).box(0.13, 0.1, 0.02, DARK, e + 0.24, 1.6, 0.095)
    const l = w - 0.24; f.box(0.1, 0.18, 0.05, DARK, l, 1.92, 0.025); f.as('glow', () => f.ball(0.075, LIT, l, 1.95, 0.1)); f.box(0.24, 0.2, 0.09, STEEL, l, 0.98, 0.045); for (let j = 0; j < 3; j++) f.box(0.2, 0.016, 0.1, DARK, l, 0.93 + j * 0.05, 0.05)
  }
  function behind (f, w, v) {
    f.box(w * 2, 0.3, 0.05, STONE, 0, 0.15, 0.025); const x = v % 2 ? 0.7 : -0.7
    f.box(0.98, 2.1, 0.06, DARK, x, 1.05, 0.03).box(0.84, 1.96, 0.05, [0x7a8a98, 0xb9c6d0], x, 1, 0.055); f.as('pane', () => f.add(new THREE.PlaneGeometry(0.5, 0.6), LIT, x, 1.5, 0.083)); f.box(0.05, 0.2, 0.05, STEEL, x + 0.32, 1, 0.09); f.as('glow', () => f.box(0.3, 0.05, 0.08, LIT, x, 2.2, 0.05))
    const y = -x; f.box(0.92, 0.62, 0.13, STEEL, y, 0.75, 0.065).ring(0.22, 0.02, DARK, y - 0.16, 0.75, 0.135); f.box(0.2, 0.4, 0.02, DARK, y + 0.3, 0.75, 0.135); f.rod(0.035, 0.035, 1.3, STEEL, y + 0.4, 1.7, 0.06); f.box(0.46, 0.34, 0.12, STEEL, y, 2.0, 0.06); for (let j = 0; j < 4; j++) f.box(0.4, 0.02, 0.13, DARK, y, 1.9 + j * 0.07, 0.065)
  }
  // The inside of the shop goes over to 'room', triangle by triangle: what stands within the walls, and the walls' own inner faces.
  function lamps (f, from, w, d, front) {
    const back = f.m.clone().invert()
    f.parts.body.push(...f.parts.body.splice(from).filter((g) => {
      const p = g.clone().applyMatrix4(back).attributes.position.array; const inner = []; const outer = []
      for (let i = 0; i < p.length; i += 9) {
        const [x, y, z] = [0, 1, 2].map((k) => (p[i + k] + p[i + 3 + k] + p[i + 6 + k]) / 3); let is = y < 2.9 && abs(x) < w + 0.05 && z > -d - 0.05 && z < front - 0.35
        if (is && (abs(x) > w - 0.4 || z < -d + 0.4 || y > 2.4)) { // of a wall or the ceiling only what looks in
          const [a, b, c, u, v, t] = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2], p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]]; const n = [b * t - c * v, c * u - a * t, a * v - b * u]; const l = Math.hypot(...n) || 1
          if ((abs(x) > w - 0.19 && n[0] * Math.sign(x) / l > -0.5) || (z < -d + 0.19 && n[2] / l < 0.5) || (y > 2.55 && n[1] / l > -0.5)) is = false
        }
        (is ? inner : outer).push(i / 3)
      }
      if (!inner.length) return true
      const part = (list) => { const q = new THREE.BufferGeometry(); for (const name in g.attributes) { const { array, itemSize: n, normalized } = g.attributes[name]; const to = new array.constructor(list.length * 3 * n); list.forEach((i, k) => to.set(array.subarray(i * n, (i + 3) * n), k * 3 * n)); q.setAttribute(name, new THREE.BufferAttribute(to, n, normalized)) } return q }
      f.parts.room.push(outer.length ? part(inner) : g); if (outer.length) f.parts.body.push(part(outer)); return false
    }))
  }
  return {
    on: (draw) => (f, v) => {
      const from = f.parts.body.length; const signs = f.signs.length; draw(f, v)
      const walls = pm.map((s) => wall(f, from, 0, s)); const rear = wall(f, from, 2, -1)
      for (const s of pm) { const q = walls[(s + 1) / 2]; if (q && q[2] - q[1] > 2) { const m = (q[1] + q[2]) / 2; f.at(s * q[0], 0, m, s * PI / 2, () => dress(f, min(2.3, (q[2] - q[1]) / 2 - 0.05), v + (s > 0 ? 1 : 0), !boarded(f, signs, s, q[0]))) } }
      const b = rear; if (b && b[2] - b[1] > 2) f.at((b[1] + b[2]) / 2, 0, -b[0], PI, () => behind(f, (b[2] - b[1]) / 2 - 0.05, v))
      if (rear && walls[0] && walls[1]) lamps(f, from, min(walls[0][0], walls[1][0]), rear[0], walls[0][2])
    }
  }
})()
window.Flank = Flank
