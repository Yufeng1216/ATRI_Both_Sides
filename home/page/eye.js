// How far back the camera may stand from who it looks at, before something is in between.
// ../sight.bin, made from the very shapes that are drawn (bake.js, `npm run far`), says for every
// little piece round each ball what is filled there; what is thin (posts, strings) does not count.
'use strict'
const Eye = (() => {
  const P = typeof module !== 'undefined' ? require('./planet') : window.Planet
  const CELL = 0.4; const HIGH = 0.5; const FLOORS = 32; const Q = Math.PI / 4
  const E = { data: {} }
  const edge = (o) => Math.ceil((o.r + 1) * Math.PI / 2 / CELL)
  E.size = (o) => 6 * edge(o) ** 2 * FLOORS / 8
  const cell = (n, x, y, z) => { // which way → which piece of a cube round the ball
    const ax = Math.abs(x); const ay = Math.abs(y); const az = Math.abs(z); let f, m, a, b
    if (ay >= ax && ay >= az) { f = y > 0 ? 0 : 1; m = ay; a = x; b = z } else if (ax >= az) { f = x > 0 ? 2 : 3; m = ax; a = y; b = z } else { f = z > 0 ? 4 : 5; m = az; a = x; b = y }
    const i = Math.min(n - 1, Math.floor((Math.atan(a / m) / Q + 1) / 2 * n)); const j = Math.min(n - 1, Math.floor((Math.atan(b / m) / Q + 1) / 2 * n)); return (f * n + j) * n + i
  }
  const floor = (o, l) => Math.floor((l - o.r - 1) / HIGH) // l: how far from the ball's middle

  // ----- in node: fill(a, b, c): a triangle, from the ball's middle -----
  E.field = (o) => {
    const n = edge(o); const full = new Uint8Array(6 * n * n * FLOORS)
    const fill = (a, b, c) => {
      const far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); const m = Math.max(1, Math.ceil(Math.max(far(a, b), far(b, c), far(a, c)) / 0.2))
      for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const s = i / m; const t = j / m; const u = 1 - s - t; const x = a.x * u + b.x * s + c.x * t; const y = a.y * u + b.y * s + c.y * t; const z = a.z * u + b.z * s + c.z * t; const h = floor(o, Math.hypot(x, y, z)); if (h >= 0 && h < FLOORS) full[cell(n, x, y, z) * FLOORS + h] = 1 }
    }
    const done = () => {
      const out = new Uint8Array(full.length / 8)
      for (let f = 0; f < 6; f++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let h = 0; h < FLOORS; h++) {
        const k = ((f * n + j) * n + i) * FLOORS + h; if (!full[k]) continue; let many = 0; let room = 0
        for (let b = Math.max(0, j - 1); b <= Math.min(n - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(n - 1, i + 1); a++) for (let c = Math.max(0, h - 1); c <= Math.min(FLOORS - 1, h + 1); c++) { room++; many += full[((f * n + b) * n + a) * FLOORS + c] }
        if (many > room * 0.27) out[k >> 3] |= 1 << (k & 7)
      }
      return out
    }
    return { fill, done }
  }

  // ----- in the window -----
  E.load = (bytes) => { let i = 0; for (const o of P.LIST) { E.data[o.key] = bytes.subarray(i, i + E.size(o)); i += E.size(o) } }
  const NEAR = [[0, 0, 0], [0.22, 0, 0], [-0.22, 0, 0], [0, 0.22, 0], [0, -0.22, 0], [0, 0, 0.22], [0, 0, -0.22]]
  // from `at` along `dir` (both as things are drawn); not further than `far`. low(way): how high the ground is there; high(way): how high a ceiling is
  E.clear = (key, at, dir, far, low, high = null) => {
    const o = P.get(key); const d = E.data[key]; if (!d) return 99
    const n = edge(o); const [cx, cy, cz] = o.space; const x = at.x - cx; const y = at.y - cy; const z = at.z - cz
    const is = (a, b, c) => { const h = floor(o, Math.hypot(a, b, c)); if (h < 0 || h >= FLOORS) return false; const k = cell(n, a, b, c) * FLOORS + h; return !!(d[k >> 3] & (1 << (k & 7))) }
    let out = false // close to a wall already: that part of it does not count
    for (let s = 0.1; s <= far; s += 0.15) {
      const a = x + dir.x * s; const b = y + dir.y * s; const c = z + dir.z * s; const l = Math.hypot(a, b, c)
      if (l - o.r + 63 < low([a / l, b / l, c / l]) + 0.18) return Math.max(0.5, s - 0.25)
      if (high && l - o.r + 63 > high([a / l, b / l, c / l]) - 0.1) return Math.max(0.5, s - 0.25)
      const hit = is(a, b, c); if (!out && s < 0.9) { if (!hit) out = true; continue }
      if (hit || (s > 0.8 && NEAR.some(([p, q, r]) => is(a + p, b + q, c + r)))) return Math.max(0.5, s - 0.25)
    }
    return 99
  }
  return E
})()
if (typeof module !== 'undefined') module.exports = Eye; else window.Eye = Eye
