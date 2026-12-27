// What hangs in the sky of each story planet: hollow flowers over the town under the sea, yellow
// stars and a crescent over B-612, two suns and a grey station over the desert, a white mountain behind
// Tokyo's roofs, hills in the mist, the low blue hills round Kyoto. sky.js shows
// them as much as one is there, and turns them with the ground.
/* global THREE, Planet, Shapes, Skyline */
'use strict'
window.Heavens = (() => {
  // On so small a ball the ground ends far below the level of one's eyes: what stands on the horizon has its foot down there.
  const LOW = -0.28; const FAR = 520; const FRONT = new THREE.Vector3(0, 0, 1)
  const VERTEX = 'attribute vec3 tint; attribute float beat; attribute vec3 brush; varying vec3 vC; varying float vB; varying vec3 vS; void main(){ vC = tint; vB = beat; vS = brush; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'
  // Flat drawings on the sky. draw(line, fill): points are [x, y] round the drawing's own middle.
  class Sheet {
    constructor () { this.p = []; this.c = []; this.b = []; this.s = [] } // s: how far across a brush line (-1..1), how soft its edge is, how thick the paint
    at (y, a, size, tilt, color, beat, draw) { // y: how high, 0 horizon .. 1 overhead; a: round the sky
      const r = Math.sqrt(1 - y * y); const mid = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(FAR); const look = new THREE.Matrix4().lookAt(new THREE.Vector3(), mid, new THREE.Vector3(0, 1, 0)); const q = new THREE.Quaternion().setFromRotationMatrix(look).multiply(new THREE.Quaternion().setFromAxisAngle(FRONT, tilt)); const v = new THREE.Vector3(); const c = new THREE.Color()
      const put = (x, z, tint, lit = false) => { v.set(x * size, z * size, 0).applyQuaternion(q).add(mid); this.p.push(v.x, v.y, v.z); c.set(tint).toArray(this.c, this.c.length); this.b.push(beat); this.s.push(0, 0, lit ? 2 : 1) } // lit: a window, bright at night too
      const fill = (outline, tint = color) => { for (let i = 0; i < outline.length; i++) { const e = outline[(i + 1) % outline.length]; put(0, 0, tint); put(...outline[i], tint); put(...e, tint) } } // star-shaped round 0, 0
      const line = (points, thick, tint = color) => { // closed, of even width
        const n = points.length; const side = points.map((p, i) => { const a = points[(i + n - 1) % n]; const b = points[(i + 1) % n]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] })
        for (let i = 0; i < n; i++) { const k = (i + 1) % n; const w = (j) => thick / 2 * (1 + 0.22 * Math.sin(j / n * Math.PI * 6)); const o = (j, s) => [points[j][0] + side[j][0] * w(j) * s, points[j][1] + side[j][1] * w(j) * s]; for (const q of [o(i, 1), o(i, -1), o(k, 1), o(k, 1), o(i, -1), o(k, -1)]) put(...q, tint) }
      }
      // closed; soft 0..1: from a pen to an airbrush; paint: how much of it covers the sky
      const brush = (points, thick, soft, paint) => {
        const n = points.length; const w = thick / 2 * (1 + soft); const at = (i) => points[(i + n) % n]
        const turn = points.map((p, i) => { const a = at(i - 1); const b = at(i + 1); const cross = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]); return 2 * cross / (Math.hypot(p[0] - a[0], p[1] - a[1]) * Math.hypot(b[0] - p[0], b[1] - p[1]) * Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) })
        const reach = (i, e) => { let r = w * (1 + 0.16 * Math.sin(i / n * 31) * (1 - soft)); for (let k = -4; k <= 4; k++) { const c = -turn[(i + k + n) % n] * e; if (c > 0) r = Math.min(r, 0.8 / c + Math.abs(k) * 0.006) } return r } // on the inner side of a bend no further than its middle: it must not lie on itself
        const edge = (i, e) => { const a = at(i - 1); const b = at(i + 1); const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const r = reach(i, e) * e; return [points[i][0] + (b[1] - a[1]) / l * r, points[i][1] - (b[0] - a[0]) / l * r] }
        for (let i = 0; i < n; i++) { const k = (i + 1) % n; for (const [j, e] of [[i, 1], [i, 0], [k, 1], [k, 1], [i, 0], [k, 0], [i, 0], [i, -1], [k, 0], [k, 0], [i, -1], [k, -1]]) { put(...(e ? edge(j, e) : points[j]), color); this.s.splice(-3, 3, e, 0.12 + soft * 0.88, paint) } }
      }
      draw(line, fill, put, brush); return this
    }

    // whole: what is filled in comes and goes in dots, like print, not see-through: one would look through a house at those behind it
    mesh (whole = false) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('tint', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('beat', new THREE.Float32BufferAttribute(this.b, 1)); g.setAttribute('brush', new THREE.Float32BufferAttribute(this.s, 3))
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { whole: { value: whole ? 1 : 0 }, much: { value: 0 }, dim: { value: 1 }, air: { value: new THREE.Color() }, t: { value: 0 } }, vertexShader: VERTEX, fragmentShader: 'varying vec3 vC; varying float vB; varying vec3 vS; uniform float much, t, dim, whole; uniform vec3 air; void main(){ float seen = much; if (whole > .5) { vec2 q = mat2(.707, .707, -.707, .707) * gl_FragCoord.xy * .9; if (much < .995 && .5 + .25 * (cos(q.x) + cos(q.y)) > much) discard; seen = 1.; } float ink = vS.y > 0. ? vS.z * (1. - smoothstep(1. - vS.y, 1., abs(vS.x))) : 1.; if (vS.y > 0.) ink *= dim; gl_FragColor = vec4(vS.y > 0. ? vC : mix(air, vC, vS.z > 1.5 ? max(dim, .8) : dim), ink * seen * (vB > 0. ? .72 + .28 * sin(t * (.8 + fract(vB * 7.3)) + vB * 9.) : 1.)); }' }))
      m.renderOrder = -8; return m
    }
  }

  // Spots all over the sky, none on another: [height, round, size], big ones first.
  function strew (count, seed, low, high, size) {
    const random = Shapes.random(seed); const all = []
    for (let i = 0; i < count; i++) for (let n = 0; n < 60; n++) {
      const y = low + (high - low) * random(); const a = random() * Math.PI * 2; const r = Math.sqrt(1 - y * y); const v = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(FAR); const s = size(i)
      if (all.some((q) => q.v.distanceTo(v) < (q.s + s) * 1.12 + 4)) continue
      all.push({ v, s, spot: [y, a, s] }); break
    }
    return all.map((q) => q.spot)
  }

  // A smooth closed line through `points`.
  const smooth = (points, fine) => {
    const n = points.length; const out = []
    for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]); for (let k = 0; k < fine; k++) { const u = k / fine; out.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u * u * u))) } }
    return out
  }
  // The cartoon's flowers: one brush line round five or so clubs of uneven length, narrow where
  // they meet and round at the end, and a small ring in the middle. Nothing is filled in.
  function flower (petals, random) {
    const each = Array.from({ length: petals }, (_, i) => ({ a: (i + (random() - 0.5) * 0.24) / petals * Math.PI * 2, long: 0.84 + random() * 0.3, wide: (0.215 + random() * 0.05) * Math.sqrt(5 / petals), lean: (random() - 0.5) * 0.14 })); const points = []
    each.forEach((p, i) => {
      const next = each[(i + 1) % petals]; const gap = (next.a - p.a + Math.PI * 2) % (Math.PI * 2); const c = Math.cos(p.a); const q = Math.sin(p.a)
      for (const [along, across] of [[0.44, -0.56], [0.7, -0.9], [0.9, -0.82], [0.995, -0.4], [0.995, 0.4], [0.9, 0.82], [0.7, 0.9], [0.44, 0.56]]) { const x = along * p.long; const y = across * p.wide + p.lean * along * along; points.push([x * c - y * q, x * q + y * c]) }
      const a = p.a + gap / 2; const deep = 0.27 + random() * 0.04; points.push([Math.cos(a) * deep, Math.sin(a) * deep])
    })
    const tilt = random() * 3; const ring = Array.from({ length: 20 }, (_, k) => { const a = k / 20 * Math.PI * 2; const x = Math.cos(a) * 0.098; const y = Math.sin(a) * 0.068; return [x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt)] })
    return [smooth(points, 7), ring]
  }
  function sponge () {
    const s = new Sheet(); const random = Shapes.random(41)
    const near = [0xe9e06c, 0xb9562a, 0xe07a80, 0xf2f6e4, 0x7a4fb0, 0xe9e06c, 0x2c62b4, 0xe39a3c, 0x7fcf6a, 0xc65a9a, 0xf2f6e4] // small and clear
    const far = [0x2a7fca, 0x2f9478, 0x5a74c8, 0x3a9a90, 0x2f8fd0, 0x4f9a5c] // large, sprayed on, almost the sky's own colour
    const spots = strew(76, 5, -0.32, 0.96, (i) => i < 7 ? 100 + i * 7 : i < 26 ? 44 + i % 4 * 6 : 23 + (i * 7) % 13)
    spots.forEach(([y, a, size]) => { const big = size > 90; const middle = size > 42; s.at(y, a, size, random() * 6, big ? far[Math.floor(random() * far.length)] : near[Math.floor(random() * near.length)], 0, (line, fill, put, brush) => { for (const o of flower(random() < 0.78 ? 5 : 6, random)) brush(o, big ? 0.085 : middle ? 0.062 : 0.075, big ? 0.9 : middle ? 0.3 : 0.12, big ? 0.62 : 0.88) }) })
    return s.mesh()
  }
  function prince () {
    const s = new Sheet(); const five = (r) => Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5 + Math.PI / 2; const q = k % 2 ? r * 0.47 : r; return [Math.cos(a) * q, Math.sin(a) * q] })
    for (const [i, [y, a, size]] of strew(130, 8, -0.35, 0.98, (i) => i < 14 ? 17 : i < 50 ? 10 : 5.5).entries()) { s.at(y, a, size, Math.sin(i * 5) * 0.4, [0xffd95a, 0xffe68c, 0xffc93c][i % 3], 0.1 + i * 0.37, (line, fill) => { fill(five(1)); if (size > 9) fill(five(0.5), 0xfff3bd) }) }
    s.at(0.5, -2.05, 40, 0.35, 0xffe28a, 0, (line, fill, put) => { // a crescent
      const N = 40; const outer = (k) => { const a = 0.95 + k / N * (Math.PI * 2 - 1.9); return [Math.cos(a), Math.sin(a)] }; const inner = (k) => { const [ox, oy] = outer(k); const e = outer(0); const u = Math.sin(k / N * Math.PI); return [e[0] + (ox - e[0]) * (1 - 0.42 * Math.pow(u, 0.6)), oy * (1 - 0.1 * u)] }
      for (let k = 0; k < N; k++) for (const q of [outer(k), inner(k), outer(k + 1), outer(k + 1), inner(k), inner(k + 1)]) put(...q, 0xffe28a)
    })
    s.at(0.42, 0.3, 26, 0.4, 0xf3b56a, 0, (line, fill, put) => { const circle = (r, q = 1) => Array.from({ length: 44 }, (_, k) => [Math.cos(k / 44 * Math.PI * 2) * r, Math.sin(k / 44 * Math.PI * 2) * r * q]); const ring = (a, b, tint, front) => { const N = 40; const p = (k, r) => { const w = (front ? Math.PI : 0) + k / N * Math.PI; return [Math.cos(w) * r, Math.sin(w) * r * 0.27] }; for (let k = 0; k < N; k++) for (const q of [p(k, a), p(k, b), p(k + 1, a), p(k + 1, a), p(k, b), p(k + 1, b)]) put(...q, tint) }
      const rings = (front) => { ring(1.3, 1.5, 0xd9a86a, front); ring(1.54, 1.92, 0xffe6a8, front); ring(1.98, 2.1, 0xf2c680, front) }
      rings(false); fill(circle(1), 0xe59a5c); fill(circle(0.93), 0xf3b56a)
      for (const [y, h, tint] of [[0.56, 0.1, 0xffcf8a], [0.2, 0.14, 0xe8a05e], [-0.42, 0.12, 0xffcf8a], [-0.72, 0.08, 0xe8a05e]]) for (let k = 0; k < 24; k++) { const x = (j) => (j / 12 - 1) * 0.93 * Math.sqrt(1 - y * y / 0.87); const at = (j, e) => [x(j), y + e * h * Math.sqrt(Math.max(0, 1 - (j / 12 - 1) ** 2)) - 0.05 * (1 - (j / 12 - 1) ** 2)]; for (const q of [at(k, 1), at(k, -1), at(k + 1, 1), at(k + 1, 1), at(k, -1), at(k + 1, -1)]) put(...q, tint) } // its bands
      ring(1.0, 1.24, 0xc98248, true); rings(true) }) // a neighbour with a ring: half of it behind
    s.at(0.62, 1.9, 15, 0, 0x8fb4e8, 0, (line, fill) => { const circle = (r) => Array.from({ length: 36 }, (_, k) => [Math.cos(k / 36 * Math.PI * 2) * r, Math.sin(k / 36 * Math.PI * 2) * r]); fill(circle(1), 0x6f97d6); fill(circle(0.72), 0x8fb4e8) })
    return s.mesh()
  }
  function wars () {
    const s = new Sheet(); const circle = (r, q = 1) => Array.from({ length: 52 }, (_, k) => [Math.cos(k / 52 * Math.PI * 2) * r, Math.sin(k / 52 * Math.PI * 2) * r * q])
    const sun = (y, a, size, warm, light) => s.at(y, a, size, 0, light, 0, (line, fill) => { fill(circle(1.55), warm[0]); fill(circle(1.25), warm[1]); fill(circle(1), light) })
    sun(0.2, -1.72, 44, [0xf6c795, 0xfbd9a6], 0xfff6dc); sun(0.12, -1.44, 29, [0xf0b184, 0xf6bd8c], 0xffd9ae)
    s.at(0.6, 0.78, 58, 0.2, 0x9a9c9f, 0, (line, fill) => { fill(circle(1), 0x8b8e95); fill(circle(0.93), 0x9da0a6); for (let i = -3; i <= 3; i++) if (i) line(circle(Math.sqrt(1 - i * i * 0.07), 0.001).map(([x, y]) => [x * 0.94, y + i * 0.25]), 0.012, 0x858990); line(circle(1, 0.02), 0.055, 0x6d7178) }) // the grey station
    s.at(0.665, 0.72, 15, 0.2, 0x7b7e83, 0, (line, fill) => { fill(circle(1), 0x777b82); fill(circle(0.72), 0x868a91); fill(circle(0.24), 0xa5e6b0) })
    for (let i = 0; i < 9; i++) s.at(0.1 + i % 4 * 0.13, i * 2.4 + 0.8, 90 + i * 9, 0, 0xffe9c8, 0, (line, fill) => { fill(circle(1, 0.035 + i % 3 * 0.012), 0xffe4bd) }) // long thin clouds
    return s.mesh()
  }
  const circle = (r, q = 1, x = 0, y = 0) => Array.from({ length: 36 }, (_, k) => [x + Math.cos(k / 36 * Math.PI * 2) * r, y + Math.sin(k / 36 * Math.PI * 2) * r * q])
  // Mount Fuji as on a keyring: one light blue, a white cap with a wavy hem, a few strokes of white, a thin blue line round it.
  function fuji (put) {
    const LINE = 0x5b7fae; const TOP = 0.56; const WIDE = 1.32
    const wave = (pts, x) => { let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++; const at = (k) => pts[Math.max(0, Math.min(pts.length - 1, k))][1]; const u = Math.max(0, Math.min(1, (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]))); const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return 0.5 * (2 * q + (r - p) * u + (2 * p - 5 * q + 4 * r - s) * u * u + (3 * q - p - 3 * r + s) * u * u * u) } // a soft line through pts
    const side = (x) => { const d = Math.max(0, Math.abs(x) - 0.13); const slope = TOP - 0.8 * d + 0.2 * d * d; const top = TOP + 0.012 * Math.sin(x * 34 + 0.7); const k = Math.max(0, Math.min(1, (Math.abs(x) - 0.09) / 0.08)); return top * (1 - k * k * (3 - 2 * k)) + slope * k * k * (3 - 2 * k) }
    const HEM = [[-0.52, 0.26], [-0.43, 0.215], [-0.345, 0.2], [-0.285, 0.275], [-0.2, 0.225], [-0.115, 0.205], [-0.05, 0.3], [0.03, 0.225], [0.115, 0.19], [0.185, 0.285], [0.26, 0.225], [0.34, 0.185], [0.43, 0.21], [0.52, 0.26]]
    const hem = (x) => Math.abs(x) > 0.52 ? 9 : wave(HEM, x)
    const N = 240; const at = (i) => (i / N * 2 - 1) * WIDE; const quad = (a, b, c, d, tint) => { for (const q of [a, b, c, a, c, d]) put(...q, tint) }
    for (let i = 0; i < N; i++) { const x = at(i); const y = at(i + 1); const lo = Math.min(hem(x), side(x)); const hi = Math.min(hem(y), side(y)); quad([x, -0.6], [y, -0.6], [y, hi], [x, lo], 0x86a6c8); if (lo < side(x) || hi < side(y)) quad([x, lo], [y, hi], [y, side(y)], [x, side(x)], 0xffffff) }
    const strip = (pts, thick, tint, round) => { const n = pts.length; const e = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)]; const b = pts[Math.min(n - 1, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const w = thick / 2 * (round ? Math.pow(Math.sin((i + 0.35) / (n - 0.3) * Math.PI), 0.4) : 1); return [[p[0] - (b[1] - a[1]) / l * w, p[1] + (b[0] - a[0]) / l * w], [p[0] + (b[1] - a[1]) / l * w, p[1] - (b[0] - a[0]) / l * w]] }); for (let i = 0; i < n - 1; i++) quad(e[i][0], e[i][1], e[i + 1][1], e[i + 1][0], tint) }
    const row = (from, to, n, f) => Array.from({ length: n + 1 }, (_, i) => { const x = from + (to - from) * i / n; return [x, f(x)] })
    let edge = -0.52; while (hem(edge) > side(edge)) edge += 0.002; let end = 0.52; while (hem(end) > side(end)) end -= 0.002
    strip(row(edge, end, 130, hem), 0.0085, LINE); strip(row(-WIDE, WIDE, 260, side), 0.013, LINE)
    for (const [x, y, u, v, bend] of [[-0.6, 0.085, -0.38, 0.16, 0.014], [-0.5, 0.045, -0.37, 0.09, 0.008], [-0.83, -0.03, -0.66, 0.035, 0.01], [0.36, 0.125, 0.56, 0.035, -0.012], [0.5, 0.13, 0.63, 0.07, -0.007], [0.72, 0.005, 0.88, -0.05, -0.008]]) strip(Array.from({ length: 19 }, (_, i) => { const t = i / 18; return [x + (u - x) * t, y + (v - y) * t - Math.sin(t * Math.PI) * Math.abs(bend)] }), 0.015, 0xf4fbff, true)
  }
  function tokyo () { // a snow-capped mountain far off, a grey city (skyline.js), swallows (its clouds are real ones: sky.js)
    const s = new Sheet(); const random = Shapes.random(63)
    s.at(LOW + 0.08, -1.35, 230, 0, 0x86a6c8, 0, (line, fill, put) => fuji((x, y, tint) => put(x, y > -0.5 ? y + 0.25 : -1, tint))) // high enough for its blue to show over the roofs
    Skyline.draw(s, random, FAR)
    for (let i = 0; i < 16; i++) s.at(0.28 + random() * 0.3, 0.5 + random() * 1.4, 5 + random() * 4, random() - 0.5, 0x35536e, 0, (line, fill) => { fill([[1, 0.45], [0.35, 0.2], [0, -0.08], [-0.35, 0.2], [-1, 0.45], [-0.3, 0.02], [-0.18, -0.5], [0, -0.22], [0.18, -0.5], [0.3, 0.02]]) })
    return s.mesh(true)
  }
  // ranges of hills all round, one behind the other
  const ranges = (s, random, tints, high = 1) => {
    for (const [n, tint] of tints.entries()) for (let i = 0; i < 14; i++) s.at(LOW + (0.16 - n * 0.045) * high, i * 0.449 + n * 0.2, 125, 0, tint, 0, (line, fill, put) => { const N = 26; const h = Array.from({ length: N + 1 }, (_, k) => (0.32 + 0.3 * Math.sin(k * 0.5 + i * 2.1 + n) * Math.sin(k * 0.23 + i) + random() * 0.03 - n * 0.07) * Math.pow(Math.sin(Math.min(1, Math.max(0, k / N)) * Math.PI), 0.35)); for (let k = 0; k < N; k++) { const x = (q) => (q / N * 2 - 1) * 1.05; for (const p of [[x(k), -4], [x(k + 1), -4], [x(k), h[k]], [x(k), h[k]], [x(k + 1), -4], [x(k + 1), h[k + 1]]]) put(...p, tint) } })
  }
  function kyoto () { // the low blue hills on three sides of the old capital, geese
    const s = new Sheet(); const random = Shapes.random(65); ranges(s, random, [0xc3cede, 0xa3b4c8, 0x8499ac], 0.72)
    for (let i = 0; i < 7; i++) s.at(0.24 + Math.abs(i - 3) * 0.018, 2.2 + i * 0.035, 5, 0.1, 0x4a5a70, 0, (line, fill) => fill([[1, 0.3], [0.3, 0.16], [0, -0.1], [-0.3, 0.16], [-1, 0.3], [-0.2, 0.02], [0, -0.3], [0.2, 0.02]]))
    return s.mesh()
  }
  function bamboo () { // ranges of hills in the mist, a large moon, cranes
    const s = new Sheet(); const random = Shapes.random(64)
    s.at(0.42, -1.9, 52, 0, 0xfdf6dc, 0, (line, fill) => { fill(circle(1.16), 0xc4d0c8); fill(circle(1), 0xfdf6dc); fill(circle(0.2, 0.7, 0.3, 0.2), 0xf0e6c8); fill(circle(0.13, 0.7, -0.35, -0.3), 0xf0e6c8) })
    ranges(s, random, [0xb9ccc8, 0x9ab6b4, 0x7c9f9f])
    for (let i = 0; i < 16; i++) s.at(0.03 + random() * 0.4, random() * 6.28, 60 + random() * 60, 0, 0xf4f4ea, 0, (line, fill) => { fill(circle(1, 0.05), 0xe6ece4); fill(circle(0.6, 0.045, 0.2, 0.03), 0xf6f6ee) })
    for (let i = 0; i < 9; i++) s.at(0.34 + random() * 0.18, -1.3 + random() * 0.9, 7 + random() * 3, random() * 0.4, 0xffffff, 0, (line, fill) => { fill([[1.1, 0.5], [0.3, 0.12], [0.1, -0.15], [-0.3, 0.12], [-1.1, 0.42], [-0.25, 0.3], [0, 0.12], [0.35, 0.34]], 0xffffff); fill([[0.1, -0.1], [0.04, -0.7], [-0.04, -0.1]], 0x4a5a5a) })
    return s.mesh()
  }
  const sheets = {}; const DRAW = { sponge, prince, wars, tokyo, bamboo, kyoto }; let into = null; let drawn = 0; const draw = (k) => { sheets[k] = DRAW[k](); into.add(sheets[k]) }
  // What stands on the horizon goes when one rises far above the ground (on the whale), higher than any roof.
  const low = (key, eye) => { const o = Planet.get(key); const up = Math.hypot(eye.x - o.space[0], eye.y - o.space[1], eye.z - o.space[2]) - o.r; return Math.max(0, Math.min(1, (70 - up) / 30)) }
  return {
    build (scene) { into = scene },
    idle () { const now = performance.now(); if (now - drawn < 1500) return; drawn = now; const k = Object.keys(DRAW).find((q) => !sheets[q]); if (k) draw(k) }, // the others, one at a time, before they are needed
    // much: how much of each is seen, 0..1; dim, air: at night what is filled in fades into the sky's own colour (not see-through: one would see how it is laid); up: the turn of the ground; eye: where one looks from
    tick (t, much, up, eye, dim, air) { for (const k in DRAW) if (much[k] > 0 && !sheets[k]) draw(k); for (const k in sheets) { const m = sheets[k]; const v = (much[k] || 0) * (/tokyo|bamboo|kyoto/.test(k) ? low(k, eye) : 1); m.visible = v > 0.01; m.material.uniforms.much.value = v; m.material.uniforms.t.value = t % 1000; m.material.uniforms.dim.value = k === 'prince' ? 1 : dim; m.material.uniforms.air.value = air; m.quaternion.copy(up); m.position.copy(eye) } }
  }
})()
