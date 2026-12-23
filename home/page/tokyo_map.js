// The map of Tokyo: twelve wards, each a round of its own, laid out evenly over the whole ball (the corners of an
// icosahedron), and the railway that winds between them, all the way round, past every one. A ward is planned on a flat
// sheet of its own: x, z from its middle, +z to its station; put() says where that is on the planet.
//   the line       between the wards, never through one; it parts them into two rows of six
//   the tabby bus  stays in one row (Asakusa, Akihabara, Ikebukuro, Beika), so the two never meet (tabby.js, train.js)
//   the whale bus  comes down in Odaiba, well away from both (planet.js)
// For the scenery (tokyo_plan.js, tokyo_ground.js) as well as for the world (seats.js, uses.js, life.js, globe.js).
'use strict'
const TokyoMap = (() => {
  const P = typeof module !== 'undefined' ? require('./planet') : window.Planet; const W = typeof module !== 'undefined' ? require('./walk') : window.Walk
  const { sin, cos, PI, hypot } = Math; const H = PI / 2; const o = P.get('tokyo'); const R = o.r; const BALL = R + 1
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = (a) => { const l = hypot(...a); return a.map((q) => q / l) }; const mix = (a, b, k) => unit(a.map((q, i) => q + (b[i] - q) * k))
  // name, how it is written there, in kana, the word of its voice (voice/): along the line, from Asakusa on
  const WARDS = [['浅草', '浅草', 'あさくさ', 'asakusa'], ['上野', '上野', 'うえの', 'ueno'], ['秋叶原', '秋葉原', 'あきはばら', 'akihabara'], ['池袋', '池袋', 'いけぶくろ', 'ikebukuro'], ['新宿', '新宿', 'しんじゅく', 'shinjuku'], ['原宿', '原宿', 'はらじゅく', 'harajuku'],
    ['涩谷', '渋谷', 'しぶや', 'shibuya'], ['台场', 'お台場', 'おだいば', 'odaiba'], ['六本木', '六本木', 'ろっぽんぎ', 'roppongi'], ['银座', '銀座', 'ぎんざ', 'ginza'], ['米花町', '米花町', 'べいかちょう', 'beika'], ['两国', '両国', 'りょうごく', 'ryogoku']].map(([name, sign, kana, key]) => ({ name, sign, kana, key }))
  // which corner each has, and beyond which side its station lies (the neighbour's corner)
  const CORNERS = [[0, 5], [3, 0], [2, 7], [6, 7], [11, 10], [9, 11], [7, 8], [8, 4], [4, 9], [5, 10], [10, 1], [1, 2]]
  const LINE = [[0, 1], [0, 5], [0, 4], [0, 3], [2, 3], [2, 7], [6, 7], [6, 11], [10, 11], [9, 11], [8, 11], [7, 8], [3, 8], [4, 8], [4, 9], [5, 9], [5, 10], [1, 10], [1, 6], [1, 2]] // the sides it runs along, one after the other
  const L = Math.atan(2); const ball = (t, a) => [sin(t) * sin(a), cos(t), sin(t) * cos(a)]
  const corner = [[0, 1, 0], ...[0, 1, 2, 3, 4].map((i) => ball(L, i * 2 * PI / 5)), ...[0, 1, 2, 3, 4].map((i) => ball(PI - L, (i + 0.5) * 2 * PI / 5)), [0, -1, 0]]
  const EDGE = L / 2 * R // from the middle of a ward to the middle of each of its five sides, on the sheet
  const M = { WARDS, EDGE, R, K: R / 34 } // K: the sheets were drawn for a ball of 34
  WARDS.forEach((w, i) => { // its own three directions: up, to the right (x), to the station (z)
    const [c, s] = CORNERS[i]; const y = corner[c]; const z = unit(corner[s].map((q, k) => q - y[k] * dot(corner[s], y))); Object.assign(w, { i, y, z, x: cross(y, z), corner: c })
    // its five sides: how it lies (degrees, 0: the station), who is beyond, whether the rails run there
    w.sides = [-144, -72, 0, 72, 144].map((deg) => { const v = way(w, EDGE * 2 * sin(deg * PI / 180), EDGE * 2 * cos(deg * PI / 180)); const n = corner.findIndex((q) => dot(q, v) > 0.999); return { deg, to: CORNERS.findIndex((q) => q[0] === n), rail: LINE.some(([a, b]) => (a === c && b === n) || (a === n && b === c)) } })
  })
  function way (w, x, z) { const v = W.way({ mid: [0, 0], r: R }, x, z); return [0, 1, 2].map((k) => w.x[k] * v[0] + w.y[k] * v[1] + w.z[k] * v[2]) } // from the sheet to the ball
  const flat = (v) => { const [x, z] = W.flat({ mid: [0, 0], r: R }, v); return [x, z] }
  const local = (w, v) => flat([dot(v, w.x), dot(v, w.y), dot(v, w.z)]) // and back: where a way lies on the sheet of w
  const heading = (v, d) => { const g = W.turned(v, d, true); return Math.atan2(g[0], g[2]) } // a direction along the ball, as a turn on the planet's map
  // [x, z, turned, size] on the sheet of ward i → the same on the planet's map (the middle itself has no direction there)
  M.put = (i, [x, z, a = 0, s = 1]) => {
    const w = WARDS[i]; if (hypot(x, z) < 1e-3) x = 1e-3
    const v = way(w, x, z); const d = W.turned(W.way({ mid: [0, 0], r: R }, x, z), [sin(a), 0, cos(a)]); const [gx, gz] = flat(v); return [gx, gz, heading(v, [0, 1, 2].map((k) => w.x[k] * d[0] + w.y[k] * d[1] + w.z[k] * d[2])), s]
  }
  M.way = (i, x, z) => way(WARDS[i], x, z)
  M.ward = (v) => { let best = 0; WARDS.forEach((w, i) => { if (dot(v, w.y) > dot(v, WARDS[best].y)) best = i }); return best } // whose ground it is
  M.name = (x, z) => WARDS[M.ward(W.way({ mid: [0, 0], r: R }, x, z))]
  const no = Object.fromEntries(WARDS.map((w, i) => [w.key, i])); M.no = no

  // ----- lines on the ball: closed, given by the ways they pass through -----
  // One can ask such a line for the spot `s` blocks along and `off` blocks to its right.
  function loop (points) {
    const n = points.length; const far = [0]; for (let i = 0; i < n; i++) far.push(far[i] + Math.acos(Math.min(1, dot(points[i], points[(i + 1) % n]))) * BALL)
    const LONG = far[n]; const G = { LONG, points, far }
    G.at = (s, off = 0) => {
      s = ((s % LONG) + LONG) % LONG; let a = 0; let b = n; while (b - a > 1) { const m = (a + b) >> 1; if (far[m] <= s) a = m; else b = m }
      const get = (k) => points[(k + n) % n]; const k = (s - far[a]) / (far[a + 1] - far[a]); const v = mix(get(a), get(a + 1), k)
      const t0 = get(a + 1).map((q, i) => q - get(a - 1)[i]); const t1 = get(a + 2).map((q, i) => q - get(a)[i]); let t = unit(t0).map((q, i) => q * (1 - k) + unit(t1)[i] * k); const d = dot(t, v); t = unit(t.map((q, i) => q - v[i] * d))
      const right = cross(t, v); const p = off ? unit(v.map((q, i) => q + right[i] * off / BALL)) : v
      const [x, z] = flat(p); return { x, z, yaw: heading(p, right), v: p, t, right } // yaw: turned so that its x goes along the line and its z to the right
    }
    G.near = (v) => { let best = 0; let most = -2; for (let i = 0; i < n; i++) { const c = dot(v, points[i]); if (c > most) { most = c; best = i } } // [how far along, how far to the right]
      let s = far[best]; for (let k = 0; k < 3; k++) { const q = G.at(s); s += dot(v, q.t) * BALL } const q = G.at(s); return [((s % LONG) + LONG) % LONG, dot(v, q.right) * BALL] }
    return G
  }
  const round = (list, gap, ...wides) => { // even steps, and every bend made round over so many blocks to each side
    let p = []; list.forEach((a, i) => { const b = list[(i + 1) % list.length]; const n = Math.max(1, Math.round(Math.acos(Math.min(1, dot(a, b))) * BALL / gap)); for (let k = 0; k < n; k++) p.push(mix(a, b, k / n)) })
    const n = p.length; for (const m of wides.map((w) => Math.round(w / gap))) p = p.map((_, i) => { const s = [0, 0, 0]; for (let k = -m; k <= m; k++) p[(i + k + n) % n].forEach((q, j) => { s[j] += q }); return unit(s) })
    return p
  }

  // the railway: from the corner where three wards meet to the next
  const meet = LINE.map(([a, b], i) => { const [c, d] = LINE[(i + 1) % LINE.length]; return unit([...new Set([a, b, c, d])].reduce((s, k) => s.map((q, j) => q + corner[k][j]), [0, 0, 0])) })
  M.rail = loop(round(meet, 0.25, 6, 1.5))
  WARDS.forEach((w) => { const [s, off] = M.rail.near(way(w, 0, EDGE)); w.s = s; w.side = M.rail.near(w.y)[1] > 0 ? 1 : -1; void off }) // where along it the station is, and on which side of the train

  // the tabby bus: there and back along one broad avenue, round in a ring at both ends. [ward, x, z], as drawn
  const AVENUE = [['asakusa', 7.6, 1.6], ['asakusa', 8.5, -5.5], ['asakusa', EDGE * sin(0.8 * PI), EDGE * cos(0.8 * PI)], ['akihabara', 5.2, -6.6], ['akihabara', 0, -2.2], ['akihabara', -6.4, 2.2], ['ikebukuro', EDGE * sin(0.4 * PI), EDGE * cos(0.4 * PI)], ['ikebukuro', 6.4, 1.6], ['ikebukuro', 0, -2.2], ['ikebukuro', -5.2, -7], ['beika', -EDGE * sin(0.4 * PI), EDGE * cos(0.4 * PI)], ['beika', -6.2, 2.2]].map(([k, x, z]) => Math.abs(hypot(x, z) - EDGE) < 0.01 ? [k, x, z] : [k, x * M.K, z * M.K])
  const LANE = 1.5; const RING = 2.9
  const street = round(AVENUE.map(([k, x, z]) => way(WARDS[no[k]], x, z)).concat(AVENUE.slice(1, -1).reverse().map(([k, x, z]) => way(WARDS[no[k]], x, z))), 0.5, 1.6, 1.6)
  const half = street.slice(0, street.length / 2 + 1); M.avenue = half
  const ends = [street[0], half[half.length - 1]].map((v, i, both) => { const inner = i ? half[half.length - 6] : half[5]; const d = unit(inner.map((q, k) => q - v[k] * dot(inner, v))); return unit(v.map((q, k) => q - d[k] * RING * 0.9 / BALL)) }); M.rings = ends
  M.cat = (() => {
    const beside = (v, w, s) => { const t = unit(w.map((q, i) => q - v[i] * dot(v, w))); const r = cross(t, v); return unit(v.map((q, i) => q + r[i] * s * LANE / BALL)) }
    const out = half.slice(4, -4).map((v, i) => beside(v, half[i + 5], 1)); const home = half.slice(4, -4).map((v, i) => beside(v, half[i + 5], -1)).reverse()
    const turn = (c, a, b) => { const to = (p) => unit(p.map((q, i) => q - c[i] * dot(p, c))); const e = to(unit(a.map((q, i) => q + b[i]))); const f = cross(c, e); return [55, 90, 125, 160, 200, 235, 270, 305].map((g) => { const x = g * PI / 180; return unit(c.map((q, i) => q + (e[i] * cos(x) + f[i] * sin(x)) * RING / BALL)) }) }
    const A = turn(ends[1], out[out.length - 1], home[0]); const B = turn(ends[0], home[home.length - 1], out[0]); const way1 = (l, a) => dot(l[0], a) > dot(l[l.length - 1], a) ? l : l.slice().reverse()
    return loop(round([...out, ...way1(A, out[out.length - 1]), ...home, ...way1(B, home[home.length - 1])], 0.4, 0.9, 0.9))
  })()

  // ----- the spots one can sit in, use or ride: [x, z, turned] on the map -----
  M.SPOTS = {}
  return M
})()
if (typeof module !== 'undefined') module.exports = TokyoMap; else window.TokyoMap = TokyoMap
