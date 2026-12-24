// Who wears which adverts. The houses of Tokyo are drawn plain; here each front is measured as it stands and gets what its street
// asks for: great pictures and sleeves of signs in the busy streets (tokyo_boards.js), or colours that fade floor by floor from the
// shops up to the cold city (tokyo_blend.js, whose table says how many of each kind of house).
/* global Blend, Boards, Sites, Town, TokyoMap */
'use strict'
const Dress = (() => {
  const { min, max, abs, hypot, round } = Math
  // the streets people think of when they think of the ward: hardly a front there without something
  const MAIN = { akihabara: ['avenue', 'M', 'S', 'C'], shinjuku: ['M', 'C', 'S', 'I'], shibuya: ['S', 'L', 'R', 'G', 'D'], ikebukuro: ['avenue', 'M', 'C', 'S'], harajuku: ['P', 'S'], ueno: ['A', 'S'], asakusa: ['M', 'S'] }
  const MORE = { akihabara: 45, shinjuku: 40, shibuya: 28, ikebukuro: 25, harajuku: 15, ueno: 15, asakusa: 0 }
  const FLOOR = 2.7

  // Where the front of a house just drawn is: how far out nearly all of what looks forward lies, how wide that is and how high.
  function front (f, from) {
    const slabs = []; let all = 0; const back = f.m.clone().invert(); const straight = back.equals(f.m) // as it was drawn, not as it is turned to its street
    for (const kind of ['body', 'pane', 'glow']) for (const g of f.parts[kind].slice(from[kind])) {
      const p = (straight ? g : g.clone().applyMatrix4(back)).attributes.position.array
      for (let i = 0; i < p.length; i += 9) {
        const [ax, ay, bx, by] = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 6] - p[i], p[i + 7] - p[i + 1]]; const area = abs(ax * by - ay * bx) / 2; if (area < 0.02) continue
        const [az, bz] = [p[i + 5] - p[i + 2], p[i + 8] - p[i + 2]]; if (abs(az) + abs(bz) > 0.05) continue // it looks straight ahead
        const y = (p[i + 1] + p[i + 4] + p[i + 7]) / 3; if (y < FLOOR || p[i + 2] < 0.2) continue
        slabs.push([p[i + 2], area, min(p[i], p[i + 3], p[i + 6]), max(p[i], p[i + 3], p[i + 6]), max(p[i + 1], p[i + 4], p[i + 7])]); all += area
      }
    }
    if (!slabs.length) return null
    slabs.sort((a, b) => a[0] - b[0]); let sum = 0; let d = 0; for (const s of slabs) { sum += s[1]; d = s[0]; if (sum > all * 0.93) break }
    let [left, right, top] = [0, 0, 0]; for (const s of slabs) if (s[0] > d - 0.75 && s[0] < d + 0.02 && s[1] > 0.12) { left = min(left, s[2]); right = max(right, s[3]); top = max(top, s[4]) }
    const w = min(-left, right, 1.79); return w > 1 && top > 3.8 ? { w, d: d + 0.02, h: top - 0.15 } : null
  }
  const spread = (n) => { const k = abs(Math.sin(n * 91.17 + 3.1) * 7919.13); return (k - Math.floor(k)) * 100 }
  function on (kind, ward, draw, [x, z, a]) { // the draw of one house at that spot of its ward
    const [own, nr] = kind.split('.'); const row = Blend.table[ward] && Blend.table[ward][nr === undefined ? (kind === 'both' ? 'today' : kind) : nr]; if (!row || (nr !== undefined && own !== ward)) return draw
    const t = Sites.WARDS[ward]; const [u, v] = [x + 4.6 * Math.sin(a), z + 4.6 * Math.cos(a)]
    const main = (MAIN[ward] || []).some((name) => { const s = name === 'avenue' ? t.avenue && [t.avenue, Sites.AVENUE] : t.streets.find((q) => q[3] === name); return s && Town.away(u, v, s[0])[0] < s[1] + 1.4 })
    const corner = t.round && hypot(x - t.round[0], z - t.round[1]) < t.round[2] + 5 // round the scramble: all of them
    const [boards, blend] = corner ? [100, 0] : main ? [min(100, row[0] + (MORE[ward] || 0)), 100] : row
    return (f, i) => {
      const from = {}; for (const k in f.parts) from[k] = f.parts[k].length
      draw(f, i); const wall = front(f, from); if (!wall) return; const n = spread(i * 7 + x + z * 3)
      const o = { ward, v: i, ...wall, storeys: max(2, round((wall.h - 2.65) / 1.55) + 1), ground: false }
      if (n < boards) Boards.dress(f, o); else if (n < boards + blend) Blend.house(f, o)
    }
  }
  return { on, front }
})()
window.Dress = Dress
