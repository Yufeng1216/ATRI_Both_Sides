// The city beyond the roofs of Tokyo, cut out of grey paper: a pale row far off, darker ones before it,
// each house with a lit face, a side in the shade, a dark line round it and bright windows. Drawn on a
// Sheet of heavens.js, one house after the other, the far ones first.
'use strict'
window.Skyline = (() => {
  const ROWS = [
    { n: 74, foot: -200, low: 128, high: 214, wide: [34, 62], face: [0xcfd3da, 0xc3c8d1], side: 0xaab0bc, line: 0x737b89, pane: 0xf1f4f8, dark: 0xb2b8c4, pen: 1.5 },
    { n: 82, foot: -200, low: 84, high: 156, wide: [30, 58], face: [0x9aa1ae, 0x8b929f], side: 0x686f7d, line: 0x262a35, pane: 0xdfe5ee, dark: 0x5b6270, pen: 2.1 },
    { n: 58, foot: -330, low: 96, high: 158, wide: [44, 76], face: [0x747b89, 0x676e7c], side: 0x474d5a, line: 0x1c1f29, pane: 0xc9d1dd, dark: 0x3f4552, pen: 2.6 } // only seen from high up
  ]
  const MOUNT = -1.35 // where the mountain stands: low houses before it
  // o: the row; w, h: of the whole; put(x, y, tint, lit)
  function house (put, random, o, w, h, i) {
    const quad = (a, b, c, d, tint, lit) => { for (const q of [a, b, c, a, c, d]) put(...q, tint, lit) }
    const box = (x, y, u, v, tint, lit) => quad([x, y], [u, y], [u, v], [x, v], tint, lit)
    const pen = (points, thick = o.pen) => { for (let k = 0; k < points.length - 1; k++) { const [a, b] = [points[k], points[k + 1]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const x = (b[0] - a[0]) / l * thick / 2; const y = (b[1] - a[1]) / l * thick / 2; quad([a[0] - x - y, a[1] - y + x], [a[0] - x + y, a[1] - y - x], [b[0] + x + y, b[1] + y - x], [b[0] + x - y, b[1] + y + x], o.line) } }
    const s = i % 5 < 3 ? 1 : -1; const face = o.face[i % 2]
    // a block: its face, the shaded side of it (s), the line round both
    const block = (x, y, u, v, deep) => {
      if (!y) y = -420 // down behind the ground, however high one stands
      const e = s > 0 ? u : x; const m = e - s * deep; const drop = deep * 0.34; const f = s > 0 ? x : u
      quad([f, y], [m, y], [m, v], [f, v], face); quad([m, y], [e, y], [e, v - drop], [m, v], o.side); pen([[f, y], [f, v], [m, v], [e, v - drop], [e, y]]); pen([[m, v], [m, y]], o.pen * 0.6)
      return s > 0 ? [f, m] : [m, f] // from where to where its face goes
    }
    // windows on a face: in rows, in bands, or tall slits; not on every floor
    const windows = ([a, b], y, v, kind) => {
      a += 3.4; b -= 3.4; const wide = b - a; if (wide < 6) return
      if (kind === 0) { const n = Math.max(2, Math.round(wide / 5.2)); const u = wide / n; for (let q = v - 9; q > y; q -= 7.2) { if (random() < 0.3) continue; const from = Math.floor(random() * n * 0.5); const to = n - Math.floor(random() * n * 0.4); for (let k = from; k < to; k++) box(a + k * u + 0.9, q, a + (k + 1) * u - 0.9, q + 3.7, o.pane, true) } } else if (kind === 1) { for (let q = v - 8; q > y; q -= 5.6) { const lit = random() < 0.45; const cut = random() < 0.4 ? wide * random() * 0.5 : 0; box(a, q, b - cut, q + 2.3, lit ? o.pane : o.dark, lit) } } else { const n = Math.max(2, Math.round(wide / 7)); const u = wide / n; for (let k = 0; k < n; k++) { const lit = random() < 0.5; box(a + (k + 0.28) * u, y, a + (k + 0.72) * u, v - 7 - random() * 5, lit ? o.pane : o.dark, lit) } }
    }
    const x = -w / 2; const deep = w * (0.2 + random() * 0.12); const kind = i % 7
    const top = (y) => { // on the roof: a house for the lift, a tank, a mast, a board
      const at = -s * w * (0.08 + random() * 0.16); const k = Math.floor(random() * 5)
      if (k < 2) { const b = w * 0.17; box(at - b, y, at + b, y + 7, face); pen([[at - b, y], [at - b, y + 7], [at + b, y + 7], [at + b, y]]) } else if (k === 2) { for (const q of [-5, 5]) pen([[at + q, y], [at + q, y + 5]], o.pen * 0.7); box(at - 7, y + 4, at + 7, y + 12, o.side); pen([[at - 7, y + 4], [at - 7, y + 12], [at + 7, y + 12], [at + 7, y + 4], [at - 7, y + 4]]) } else if (k === 3) { box(at - 9, y + 3, at + 9, y + 13, o.pane, true); pen([[at - 9, y + 3], [at - 9, y + 13], [at + 9, y + 13], [at + 9, y + 3], [at - 9, y + 3]]); pen([[at - 6, y], [at - 6, y + 3]]); pen([[at + 6, y], [at + 6, y + 3]]) }
      if (k !== 3 && random() < 0.5) pen([[at + 2, y + (k < 2 ? 7 : k === 2 ? 12 : 0)], [at + 2, y + 22 + random() * 8]], o.pen * 0.7)
    }
    if (kind === 3 && h > 110) { // stepped, with a spire
      windows(block(x, 0, -x, h * 0.72, deep), 20, h * 0.72, 2); windows(block(x * 0.72, h * 0.72, -x * 0.72, h * 0.88, deep * 0.72), h * 0.74, h * 0.88, 0); block(x * 0.42, h * 0.88, -x * 0.42, h * 0.97, deep * 0.42); pen([[0, h * 0.97], [0, h * 1.17]], o.pen * 1.3)
    } else if (kind === 5 && h > 100) { // two towers on one foot
      windows(block(x, 0, x * 0.12, h, deep * 0.5), h * 0.6, h, 0); windows(block(-x * 0.12, 0, -x, h * 0.94, deep * 0.5), h * 0.6, h * 0.94, 0); windows(block(x, 0, -x, h * 0.62, deep), 20, h * 0.62, 1)
    } else if (kind === 1) { // one part higher than the other
      const m = s * w * 0.1; const [a, b] = s > 0 ? [x, m] : [m, -x]; windows(block(a, 0, b, h, deep * 0.6), 20, h, 0); const [p, q] = s > 0 ? [m, -x] : [x, m]; windows(block(p, 0, q, h * 0.78, deep * 0.6), 20, h * 0.78, 1)
    } else { windows(block(x, 0, -x, h, deep), 20, h, [0, 0, 1, 0, 2, 0, 1][kind]); top(h) }
  }
  return {
    // sheet: a Sheet; far: how far away it is
    draw (sheet, random, far) {
      for (const [r, o] of ROWS.entries()) for (let i = 0; i < o.n; i++) {
        const a = (i + r * 0.5 + (random() - 0.5) * 0.45) / o.n * Math.PI * 2; const off = Math.abs(Math.atan2(Math.sin(a - MOUNT), Math.cos(a - MOUNT))); const free = Math.min(1, Math.max(0, (off - 0.36) / 0.3))
        const w = o.wide[0] + random() * (o.wide[1] - o.wide[0]); let h = o.low + Math.pow(random(), 1.5) * (o.high - o.low); h = Math.min(h, [142, 104, 999][r] + free * 200) + (i % 9 === 4 && free === 1 && r < 2 ? 34 : 0)
        const y = o.foot / Math.hypot(far, o.foot); sheet.at(y, a, 1, 0, o.face[0], 0, (line, fill, put) => { const k = 1 / Math.sqrt(1 - y * y); house((x, z, tint, lit) => put(x, z * k, tint, lit), random, o, w, h, i) })
      }
    }
  }
})()
