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
  // Check the height and span of the surface, not just one occupied cell.
  E.clear = (key, at, dir, far, low, high = null) => {
    const o = P.get(key); const d = E.data[key]; const n = edge(o)
    const [cx, cy, cz] = o.space; const x = at.x - cx; const y = at.y - cy; const z = at.z - cz
    const full = (a, b, c) => {
      const h = floor(o, Math.hypot(a, b, c)); if (!d || h < 0 || h >= FLOORS) return false
      const k = cell(n, a, b, c) * FLOORS + h; return !!(d[k >> 3] & (1 << (k & 7)))
    }
    const wall = (a, b, c) => {
      if (!full(a, b, c)) return false
      const l = Math.hypot(a, b, c); const u = a / l; const v = b / l; const w = c / l
      const across = (p, q, r) => {
        let span = 0
        for (const sign of [-1, 1]) for (let i = 1; i <= 7; i++) {
          const k = sign * i * 0.36
          if (!full(a + k * p, b + k * q, c + k * r)) break
          span++
        }
        return span
      }
      const tall = across(u, v, w)
      const h = Math.hypot(u, w); const p = h ? w / h : 1; const r = h ? -u / h : 0
      let wide = 0; let broad = 0
      for (let i = 0; i < 8; i++) {
        const t = i * Math.PI / 8; const m = Math.cos(t); const k = Math.sin(t)
        const span = across(p * m + v * r * k, h * k, r * m - v * p * k)
        if (span >= 5) broad++
        wide = Math.max(wide, span)
      }
      return (tall >= 6 && wide >= 5) || (l > o.r + 3 && broad >= 6)
    }
    function trace (x, y, z, dir, distance, padding = 0.3) {
      for (let s = 0.18; s <= distance + 0.32; s += 0.14) {
        const a = x + dir.x * s; const b = y + dir.y * s; const c = z + dir.z * s; const l = Math.hypot(a, b, c)
        const way = [a / l, b / l, c / l]; const level = l - o.r + 63; const limit = Math.max(0.1, s - padding)
        if (level < low(way) + 0.18 || (high && level > high(way) - 0.1) || wall(a, b, c)) return limit
      }
      return 99
    }
    // Leave a little more room when braking than at the hard stop.
    const limit = trace(x, y, z, dir, far, 0.24)
    // Only brake for a crossing on the projected sight line.
    function forecast (prev, dt, now) {
      if (!prev || prev.key !== key || dt <= 0 || limit < now) return 99
      const dx = (x - prev.x) / dt; const dy = (y - prev.y) / dt; const dz = (z - prev.z) / dt
      const u = (dir.x - prev.dir.x) / dt; const v = (dir.y - prev.dir.y) / dt; const w = (dir.z - prev.dir.z) / dt
      if (Math.abs(Math.hypot(x, y, z) - Math.hypot(prev.x, prev.y, prev.z)) > 0.4 * dt) return 99
      const speed = Math.hypot(dx, dy, dz) + now * Math.hypot(u, v, w)
      if (speed < 0.1 || speed > 14) return 99
      let cap = 99
      for (let t = 0.025; t < Math.min(0.6, now / 5); t += 0.04) {
        const ray = { x: dir.x + u * t, y: dir.y + v * t, z: dir.z + w * t }
        const lead = Math.max(0, 4.3 * t - 0.24)
        const hit = trace(x + dx * t, y + dy * t, z + dz * t, ray, now - lead)
        cap = Math.min(cap, hit + lead)
      }
      return cap
    }
    return { key, x, y, z, dir, limit, forecast }
  }
  return E
})()
if (typeof module !== 'undefined') module.exports = Eye; else window.Eye = Eye
