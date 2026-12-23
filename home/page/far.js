// Fills the rest of each planet, its far side above all: which things (sponge_far.js and the
// like draw them), and what has to stay open. Where they go is worked out by Scene.scatter
// (shapes.js), the same every time; ../far.json has where they stop people (npm run far).
/* global Shapes, Tabby */
'use strict'
window.Far = (() => {
  const near = (x, z, list) => list.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)
  const line = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax; const dz = bz - az; const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * k, z - az - dz * k) }
  const back = (x, z, far, R) => { const k = (Math.PI * R - far) / (far || 1); return [x * k, z * k] } // from the point furthest away, as in ground.js
  // Open: where one arrives, waits for the whale, talks, and what is done there; the paths.
  const OPEN = {
    prince (x, z, far, r) {
      if (near(x, z, [[0, 5, 1.6 + r], [-4, 8, 1.2 + r], [-1.5, 10.5, 2.6 + r], [3, -2, 1.2 + r], [0, 1, 1.6 + r], [2, 2, 1.2 + r], [-3.5, -3.5, 1 + r], [-6.5, -4.5, 1 + r]])) return false
      return [[-4, 9, -1.6, 4.4], [-1.6, 4.4, 0.2, 0.8], [0.2, 0.8, -5, -4.5], [0.6, 1.4, 6.5, -4], [-0.6, 3, 8, 7.5]].every((l) => line(x, z, l) > 0.8 + r) && Math.hypot(x + 11, z - 7.5) > 4 + r
    },
    sponge (x, z, far, r) {
      if (near(x, z, [[0, 7, 1.8 + r], [-4, 10, 1.4 + r], [-1, 11.5, 3.4 + r], [6, -1, 1.6 + r], [1, -14, 1.6 + r], [-3, -16, 1.4 + r], [4, 11, 1.4 + r], [4, 25, 9 + r]])) return false
      if (far < 30 && Math.abs(z - 2.2 - Math.sin(x * 0.16) * 1.6) < 2.1 + r) return false
      if (far >= 28) { const [a, b] = back(x, z, far, 17); const u = a / 23.6; if (Math.abs(b - 1.75 + 1.27 * u - Math.sin(a * 0.4) * 1.5 * Math.max(0, 1 - u * u)) < 1.9 + r) return false }
      return true
    },
    wars (x, z, far, r) {
      if (near(x, z, [[0, 7, 1.8 + r], [-4, 10, 1.4 + r], [-1, 11.5, 3.4 + r], [4, 3, 1.6 + r], [-1, 6, 1.6 + r], [-2, 7, 1.2 + r], [9, 4.5, 4.2 + r], [-1, -1.5, 6 + r]])) return false
      const [a, b] = back(x, z, far, 17); return far < 28 || !near(a, b, [[6, 3, 4.6 + r * 0.6], [-8, -7, 3.2 + r * 0.6]]) // the lava lakes
    },
    ...Object.fromEntries(['tokyo', 'bamboo'].map((key) => [key, (x, z, far, r) => {
      if (near(x, z, [[0, 7, 1.8 + r], [-4, 10, 1.4 + r], [-1, 11.5, 3.4 + r], [4, 6, 1.7 + r], [4, 8, 1.3 + r]])) return false
      if (key === 'tokyo' && near(x, z, Tabby.line.map(([a, b]) => [a, b, 1.7 + r]))) return false // where the tabby bus walks
      return PLACES.every(([a, b]) => line(x, z, [0, 4, a, b]) > 0.8 + r) // the ways to its places
    }])),
    home (x, z, far, r) { return far > 33 + r && Math.hypot(x - 36, z - 5) > 11.5 + r && Math.hypot(x - 3, z - 18) > 9 + r }
  }
  const PLACES = [[-9, -5], [9, -4], [1, -11], [8, 6], [-12, 4], [-10, 10], [-15, 0], [16, 0], [6, 13], [-3, 15]]
  const SEEDS = { prince: 5, sponge: 9, wars: 12, home: 4, tokyo: 23, bamboo: 24 }
  const SEA = -1.15 // what is on her home's far side swims
  return { fill (key, scene, things) { scene.scatter(key === 'home' ? things.map((t) => ({ ...t, y: (t.y || 0) + SEA })) : things, { seed: SEEDS[key], free: OPEN[key] }) } }
})()
