// What holds the roof of your car up, in the round: posts, the rails along the roof and the sill of the windows are bars with a front, two
// flanks and a back that stand in the body and run into each other, the last post is a thick painted panel, and on the tail sits a small
// wing. car_model.js hands over the shapes they follow: body(z, v), glass(z, u), out(on, z, v).
/* global THREE */
'use strict'
const CarFrame = (() => {
  const C = {}; const { min, max, abs, hypot, floor } = Math; const PAINT = 0x20232a; const BLACK = 0x171920
  const mix = (a, b, k) => a + (b - a) * k; const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const less = (a, b) => a.map((q, i) => q - b[i]); const unit = (a) => { const l = hypot(...a) || 1; return a.map((q) => q / l) }
  const made = (p, n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g }

  // a bar along line: [[where, which way it looks], ...]; wide: [at its start, at its end]; deep: how far it goes in; its outer edges are cut
  C.bar = (line, wide, deep, lift = 0.008, sides = [1, -1]) => {
    const p = []; const n = []; const last = line.length - 1; const cut = 0.007
    const rings = line.map(([at, up], i) => {
      const t = unit(less(line[min(last, i + 1)][0], line[max(0, i - 1)][0])); const r = unit(cross(up, t)); const o = unit(cross(t, r)); const w = mix(wide[0], wide[1], i / last) / 2; const spot = (x, y) => at.map((q, k) => q + r[k] * x + o[k] * y); const way = (x, y) => unit(r.map((q, k) => q * x + o[k] * y))
      return { p: [[-w, -deep], [-w, lift - cut], [-w + cut, lift], [w - cut, lift], [w, lift - cut], [w, -deep]].map((q) => spot(...q)), n: [[-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [0, -1]].map((q) => way(...q)), t }
    })
    for (const s of sides) {
      const put = (at, way) => { p.push(at[0] * s, at[1], at[2]); n.push(way[0] * s, way[1], way[2]) }
      for (let i = 0; i < last; i++) for (let j = 0; j < 6; j++) { const [a, b] = [rings[i], rings[i + 1]]; const k = (j + 1) % 6; for (const [q, m] of [[a, j], [b, j], [a, k], [a, k], [b, j], [b, k]]) put(q.p[m], q.n[j]) }
      for (const [q, way] of [[rings[0], -1], [rings[last], 1]]) for (let j = 1; j < 5; j++) for (const m of [0, j, j + 1]) put(q.p[m], q.t.map((x) => x * way))
    }
    return made(p, n)
  }
  // a thick panel: at(i, j) → [where, which way it looks]
  C.slab = (at, n0, m0, lift, deep, sides = [1, -1]) => {
    const p = []; const n = []; const spot = (i, j, d) => { const [q, o] = at(i / n0, j / m0); return q.map((x, k) => x + o[k] * d) }; const way = (i, j) => at(i / n0, j / m0)[1]
    for (const s of sides) {
      const put = (q, o) => { p.push(q[0] * s, q[1], q[2]); n.push(o[0] * s, o[1], o[2]) }
      for (let i = 0; i < n0; i++) for (let j = 0; j < m0; j++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) { const o = way(i + a, j + b); put(spot(i + a, j + b, lift), o); put.back = put.back || []; put.back.push([spot(i + a, j + b, -deep), o.map((q) => -q)]) }
      for (const [q, o] of put.back) put(q, o)
      const rim = (a, b) => { const q = [spot(...a, lift), spot(...b, lift), spot(...a, -deep), spot(...b, -deep)]; const o = unit(cross(less(q[1], q[0]), less(q[2], q[0]))); for (const k of [0, 1, 2, 2, 1, 3]) put(q[k], o) }
      for (let i = 0; i < n0; i++) { rim([i, 0], [i + 1, 0]); rim([i, m0], [i + 1, m0]) } for (let j = 0; j < m0; j++) { rim([0, j], [0, j + 1]); rim([n0, j], [n0, j + 1]) }
    }
    return made(p, n)
  }

  C.build = (f, coat, { body, glass, out }) => {
    const on = (z, u) => { const [x, y] = glass(z, max(0, u)); return [[x, y + min(0, u) * 0.1, z], out(glass, z, max(0.02, u))] } // u below 0: down in the door
    const run = (points, more = 6) => { const all = []; for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < more; k++) all.push(on(mix(points[i][0], points[i + 1][0], k / more), mix(points[i][1], points[i + 1][1], k / more))); all.push(on(...points[points.length - 1])); return all }
    const foot = (line, d) => [[line[0][0].map((q, k) => q + d[k]), line[0][1]], ...line]; const ends = (line, a, b) => foot(foot(line, a).reverse(), b).reverse() // it starts, and ends, a little further on, inside the body
    coat(0.9, () => {
      f.add(C.bar(foot(run([[-0.775, 2.75], [-0.6, 2.95], [-0.36, 3], [-0.12, 3]], 8), [0, -0.09, -0.02]), [0.052, 0.046], 0.034, 0.012), BLACK) // the first post, out of the bonnet and up to the roof
      f.add(C.bar(run([[-0.13, 3], [0.4, 3], [0.8, 3], [1.1, 3]], 9), [0.05, 0.056], 0.045, 0.012), BLACK) // the rail along the roof
      f.add(C.bar(run([[0.2, -0.7], [0.2, 0], [0.2, 1.5], [0.2, 3]], 6), [0.1, 0.066], 0.05, 0.01), BLACK) // between the doors
      f.add(C.bar(run([[0.85, -0.7], [0.86, 0], [0.9, 1.5], [0.96, 2.95]], 5), [0.045, 0.036], 0.04, 0.009), BLACK); f.add(C.bar(run([[-0.52, -0.5], [-0.52, 0], [-0.52, 1], [-0.535, 2.9]], 5), [0.024, 0.02], 0.03, 0.008), BLACK)
      f.add(C.bar(run([[-0.12, 3], [-0.13, 4], [-0.14, 5]], 7), [0.046, 0.046], 0.018, 0.01), BLACK); f.add(C.bar(run([[0.8, 3], [0.8, 4], [0.8, 5]], 7), [0.06, 0.06], 0.035, 0.01), BLACK) // across the roof
      f.add(C.bar(ends(run([[-0.74, 0.02], [0.2, 0.02], [1.24, 0.02]], 22), [-0.03, -0.05, -0.05], [-0.07, -0.06, 0]), [0.036, 0.036], 0.075, 0.012), BLACK) // the sill: glass and doors meet in it
    })
    const last = (i, j) => { const [q, o] = on(mix(mix(1.02, 1.1, j), 1.35, i), mix(-0.3, 3.05, j)); const k = max(0, (i - 0.55) / 0.45) ** 2 * (1 - 0.75 * j ** 3); return [[q[0] - 0.02 * k, mix(q[1], min(q[1], lid(body, q[0], q[2])) - 0.022, k), q[2]], o] } // the last post: at its end it goes down into the lid of the tail
    coat(1, () => f.add(C.slab(last, 14, 10, 0.011, 0.045), PAINT))
    wing(f, coat, body)
  }

  const lid = (body, x, z) => { let q = z; let a = 1; for (let k = 0; k < 6; k++) { a = 1; let b = 2; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (body(q, m)[0] > x) a = m; else b = m } q = min(1.4995, q + z - body(q, a)[2]) } return body(q, a)[1] } // how high the tail is there
  const edge = (body, x) => { let a = 1.2; let b = 1.4998; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (body(m, 1)[0] > x) a = m; else b = m } return body(a, 1)[2] } // and where it ends
  // the small wing: it grows out of the lid of the tail, rises to a lip and loses itself towards both sides
  function wing (f, coat, body) {
    const WIDE = 0.53; const back0 = edge(body, 0.02); const drop = back0 - edge(body, 0.48); const y00 = lid(body, 0, back0 - 0.05); const y01 = lid(body, 0.48, back0 - drop - 0.03) // one clean curve from side to side
    const ring = (x) => { // seen from the side: from the lid up to the lip, round it, and back under it
      const k = (1 - abs(x / WIDE) ** 2.4) ** 0.8; const c = abs(x / WIDE); const back = back0 - drop * c ** 3.4 + 0.035 * k - 0.02; const front = back - 0.06 - 0.12 * k; const y1 = mix(y00, y01, c ** 2.2); const y0 = y1 + 0.004; const high = y1 - 0.012 + 0.085 * k
      return [[front, y0 - 0.012], [mix(front, back, 0.3), mix(y0, high, 0.26) + 0.01 * k], [mix(front, back, 0.66), mix(y0, high, 0.6) + 0.008 * k], [back - 0.01, high], [back + 0.004, high - 0.007], [back - 0.004, high - 0.022], [mix(front, back, 0.7), y1 - 0.012 + 0.018 * k], [mix(front, back, 0.35), min(y0, y1) - 0.02]].map(([z, y]) => [x, y, z])
    }
    const N = 28; const rings = Array.from({ length: N + 1 }, (_, i) => ring(mix(-WIDE, WIDE, i / N))); const p = []; const n = []
    for (let i = 0; i < N; i++) for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; const q = [rings[i][j], rings[i + 1][j], rings[i][k], rings[i + 1][k]]; let o = unit(cross(less(q[1], q[0]), less(q[2], q[0]))); if ((j < 3 && o[1] < 0) || (j > 4 && o[1] > 0) || ((j === 3 || j === 4) && o[2] < 0)) o = o.map((x) => -x); for (const m of [0, 1, 2, 2, 1, 3]) { p.push(...q[m]); n.push(...o) } }
    coat(0.9, () => f.add(made(p, n), BLACK))
  }
  return C
})()
window.CarFrame = CarFrame
