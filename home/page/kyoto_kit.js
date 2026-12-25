// What Kyoto is joined together from: roofs, lattices, paper screens, lanterns, fences and the trees of four seasons.
// A form carries the season of its spot (f.season: 0 spring, 1 summer, 2 autumn, 3 winter), so that snow lies where it is winter.
/* global THREE */
'use strict'
const KyotoKit = (() => {
  const { PI, sin, cos, abs, max, min, sqrt, round, floor } = Math; const H = PI / 2; const both = [-1, 1]
  const C = {
    dark: [0x2f2320, 0x4d3a30], wood: [0x4a3529, 0x76563f], pale: [0x9c7a55, 0xc9a77a], red: [0x5c2b22, 0x86473a], tile: [0x4d535c, 0x8b929b], roll: 0x6f7680, bark: [0x4f4035, 0x84715c], ochre: [0xb8965f, 0xdcc08c], white: [0xd8d2c2, 0xf5f0e2], sand: [0xc4ad84, 0xe5d4ae],
    stone: [0x77756f, 0xb9b5aa], moss: [0x5b7a4c, 0x9fb273], vermilion: [0xb93422, 0xe5583a], gold: [0xc88d22, 0xffe28c], paper: 0xfff1d2, straw: [0xa88a54, 0xd8bf85], tatami: [0xa9ab6d, 0xc6c78c], ink: 0x231c1c, indigo: [0x24365e, 0x3c5788], snow: [0xdbe5f2, 0xffffff], bamboo: [0x8f9a4e, 0xc9c676], cloth: [0xb3222b, 0xd8413f]
  }
  const each = (n, fn) => { for (let i = 0; i < n; i++) fn(i, i * 2 * PI / n) }
  const sheet = (f, c, n, m, point) => { const g = new THREE.PlaneGeometry(1, 1, n, m); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...point((i % (n + 1)) / n, floor(i / (n + 1)) / m)); g.computeVertexNormals(); f.add(g, c) }
  const bar = (f, c, a, b, w, d = w) => { // a square timber from a to b
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v.length(); const g = new THREE.BoxGeometry(w, l, d); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), new THREE.Vector3(1, 1, 1))); f.add(g, c)
  }
  const post = (f, x, y, z, h, w = 0.12, c = C.wood) => f.box(w, h, w, c, x, y + h / 2, z)
  const pole = (f, x, y, z, h, r = 0.12, c = C.wood) => f.add(new THREE.CylinderGeometry(r * 0.95, r, h, r > 0.1 ? 10 : 7), c, x, y + h / 2, z)

  // ----- roofs -----
  // two slopes with the ridge along x: w, d: half its size with the eaves; h: how high it rises
  function gable (f, x, y, z, w, d, h, { c = C.tile, thick = 0.1, up = 0.1, rolls = 0.27, ends = true } = {}) {
    f.at(x, y, z, 0, 1, () => {
      const top = (t) => h * (1 - t) + up * sin(t * PI) // it swells a little, as the town's roofs do
      for (const k of both) {
        sheet(f, c, 1, 5, (s, t) => [w * (2 * s - 1), top(t), k * d * t]); sheet(f, C.dark, 1, 1, (s, t) => [w * (2 * s - 1), top(t) - thick, k * d * t])
        f.box(2 * w, thick + 0.05, 0.05, C.roll, 0, top(1) - thick / 2, k * d); for (const s of both) sheet(f, C.dark, 1, 3, (u, t) => [s * w, top(t) + 0.02 - u * (thick + 0.06), k * d * t])
        const n = max(3, round(2 * w / rolls)); each(n + 1, (i) => { const a = -w + 2 * w * i / n; sheet(f, C.roll, 2, 3, (s, t) => [a + (s - 0.5) * 0.1, top(t) + (s === 0.5 ? 0.055 : 0.004), k * (d + 0.01) * t]); f.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 7), C.tile, a, top(1) - 0.01, k * (d + 0.02), H) })
        if (f.season === 3) { sheet(f, C.snow, 8, 4, (s, t) => [(w - 0.06) * (2 * s - 1), top(t * 0.97) + 0.1 + 0.03 * sin(s * 9 + t * 4), k * d * (t * 0.95)]); sheet(f, C.snow, 8, 1, (s, t) => [(w - 0.06) * (2 * s - 1), top(0.92) + 0.11 - t * 0.13, k * d * 0.95]) }
      }
      f.box(2 * w + 0.04, 0.17, 0.2, C.roll, 0, h + 0.06, 0); f.box(2 * w + 0.1, 0.06, 0.26, C.tile, 0, h + 0.17, 0); if (f.season === 3) f.box(2 * w, 0.09, 0.24, C.snow, 0, h + 0.24, 0)
      if (ends) for (const k of both) { f.box(0.09, 0.3, 0.3, C.tile, k * (w + 0.03), h + 0.12, 0); f.box(0.1, 0.12, 0.1, C.roll, k * (w + 0.04), h + 0.3, 0) }
    })
  }
  // four slopes: ridge: how long the ridge is, of the width (0: a pyramid); gabled: with a gable above (irimoya)
  function hip (f, x, y, z, w, d, h, { ridge = 0.5, lift = 0.22, c = C.tile, curve = 1.45, rolls = 0.3, gabled = false, trim = C.dark, crown = true, raft = true } = {}) {
    f.at(x, y, z, 0, 1, () => {
      const g = 0.5; const rise = (u) => lift * (0.2 * u * u + 0.8 * u ** 6); const top = (u, t) => h * (1 - t) ** curve + rise(u) * t * t; const half = (t) => gabled ? w * (ridge + (1 - ridge) * max(0, (t - g) / (1 - g))) : w * (ridge + (1 - ridge) * t)
      for (const k of both) {
        const front = (s, t, up = 0) => { const u = 2 * s - 1; return [u * half(t), top(u, t) + up, k * d * t] }; const flank = (s, t, up = 0) => { const q = gabled ? g + (1 - g) * t : t; const u = 2 * s - 1; return [k * half(q), top(u, q) + up, u * d * q] }
        sheet(f, c, 10, 6, (s, t) => front(s, t)); sheet(f, c, 8, 4, (s, t) => flank(s, t))
        for (const side of [0, 1]) { const e = side ? flank : front; sheet(f, C.roll, 10, 1, (s, t) => { const p = e(s, 1); p[1] -= t * 0.13; return p }); sheet(f, trim, 10, 1, (s, t) => { const p = e(s, 1); return [p[0] * (1 - t * 0.14), p[1] - 0.13 - t * 0.1 + 0.1 * t * (1 - abs(2 * s - 1)), p[2] * (1 - t * 0.14)] }) }
        if (rolls) {
          const n = max(4, round(2 * w / rolls)); each(n + 1, (i) => { const a = -w + 2 * w * i / n; const from = max(0, gabled ? (abs(a) <= w * ridge ? 0 : g + (1 - g) * (abs(a) / w - ridge) / (1 - ridge)) : (abs(a) / w - ridge) / (1 - ridge)); if (from > 0.97) return; sheet(f, C.roll, 1, 4, (s, v) => { const t = from + (1 - from) * v; const u = min(1, abs(a) / max(1e-3, half(t))) * Math.sign(a); return [a + (s - 0.5) * 0.09, top(u, t) + 0.03, k * (d * t + 0.01)] }) })
          const m = max(4, round(2 * d / rolls)); each(m + 1, (i) => { const a = -d + 2 * d * i / m; const from = max(gabled ? g : 0, abs(a) / d); if (from > 0.97) return; sheet(f, C.roll, 1, 3, (s, v) => { const t = from + (1 - from) * v; return [k * (half(t) + 0.01), top(min(1, abs(a) / (d * t || 1)) * Math.sign(a), t) + 0.03, a + (s - 0.5) * 0.09] }) })
        }
        for (const m of both) sheet(f, C.roll, 2, 6, (s, v) => { const t = gabled ? g + (1 - g) * v : v; const p = [m * half(t), top(1, t), k * d * t]; return [p[0] + (s - 0.5) * 0.17, p[1] + (s === 0.5 ? 0.13 : 0.02), p[2] - m * k * (s - 0.5) * 0.17] })
        if (gabled) { sheet(f, C.white, 6, 1, (s, t) => { const u = 2 * s - 1; return [k * w * ridge * 0.93, t * top(0, abs(u) * g) + (1 - t) * top(0, g) * 0.9, u * d * g] }); for (const m of both) bar(f, C.dark, [k * w * ridge, h - 0.04, 0], [k * w * ridge, top(0, g) - 0.02, m * d * g], 0.09, 0.16); f.box(0.06, 0.3, 0.22, C.dark, k * w * ridge * 1.01, h - 0.3, 0) }
        if (f.season === 3) { sheet(f, C.snow, 8, 5, (s, t) => { const p = front(0.03 + s * 0.94, t * 0.95, 0.1); return p }); sheet(f, C.snow, 8, 4, (s, t) => flank(0.03 + s * 0.94, t * 0.95, 0.1)); sheet(f, C.snow, 8, 1, (s, t) => { const p = front(0.03 + s * 0.94, 0.95, 0.1 - t * 0.12); return p }) }
        if (raft) { const n = round(2 * w / 0.34); f.as('small', () => { each(n, (i) => { const a = -w * 0.95 + 1.9 * w * (i + 0.5) / n; bar(f, trim, [a, rise(a / w) - 0.2, k * d * 0.96], [a * 0.99, -0.06, k * d * 0.72], 0.07) }); const m = round(2 * d / 0.34); each(m, (i) => { const a = -d * 0.95 + 1.9 * d * (i + 0.5) / m; bar(f, trim, [k * w * 0.96, rise(a / d) - 0.2, a], [k * w * 0.72, -0.06, a * 0.99], 0.07) }) }) }
      }
      if (crown && ridge > 0) { const l = 2 * w * ridge; f.box(l + 0.1, 0.24, 0.2, C.roll, 0, h + 0.1, 0); f.box(l + 0.2, 0.08, 0.3, C.tile, 0, h + 0.25, 0); for (const k of both) { f.box(0.14, 0.42, 0.34, C.tile, k * (l / 2 + 0.08), h + 0.16, 0); f.cone(0.08, 0.26, C.tile, k * (l / 2 + 0.08), h + 0.48, 0) } if (f.season === 3) f.box(l, 0.1, 0.28, C.snow, 0, h + 0.33, 0) }
    })
  }

  // ----- joinery -----
  const slats = (f, x, y, z, w, h, n, c = C.wood, deep = 0.05) => { f.box(w + 0.08, 0.07, 0.09, c, x, y + h / 2, z); f.box(w + 0.08, 0.07, 0.09, c, x, y - h / 2, z); const t = min(0.05, w / n * 0.5); each(n, (i) => f.box(t, h, deep, c, x - w / 2 + w * (i + 0.5) / n, y, z)) } // upright bars
  // a paper screen: white by day, lit by night
  function shoji (f, x, y, z, w, h, nx = 3, ny = 5, { c = C.wood, foot = 0, back = false } = {}) {
    f.at(x, y, z, 0, 1, () => { f.as('room', () => f.box(w, h - foot, 0.02, [0xf6dfae, C.paper], 0, foot / 2, 0)); if (foot) f.box(w, foot, 0.03, C.pale, 0, -h / 2 + foot / 2, 0)
      for (const s of back ? both : [1]) { for (const k of both) { f.box(0.05, h, 0.04, c, k * (w / 2 - 0.025), 0, s * 0.012); f.box(w, 0.05, 0.04, c, 0, k * (h / 2 - 0.025), s * 0.012) } each(nx - 1, (i) => f.box(0.018, h - foot, 0.02, c, -w / 2 + w * (i + 1) / nx, foot / 2, s * 0.02)); each(ny - 1, (i) => f.box(w, 0.018, 0.02, c, 0, -h / 2 + foot + (h - foot) * (i + 1) / ny, s * 0.02)) } })
  }
  // the short curtain at a shop's door, with its name
  function noren (f, x, y, z, w, h, c, text, { ry = 0, fg = '#f7f0de', n = 3 } = {}) {
    f.at(x, y, z, ry, 1, () => { f.rod(0.02, 0.02, w + 0.24, C.pale, 0, 0, 0, 0, 0, H); const q = w / n; each(n, (i) => { const a = -w / 2 + q * (i + 0.5); sheet(f, c, 4, 3, (s, t) => [a + (s - 0.5) * (q - 0.025), -t * h, 0.02 + 0.03 * sin(s * 5 + i * 2 + t) * t]); if (text && text[i]) for (const k of both) f.sign({ t: text[i], at: [a, -h * 0.55, 0.02 + k * 0.045], w: q * 0.72, h: h * 0.6, ry: k > 0 ? 0 : PI, fg, bg: null, dim: true, dots: 180 }) }) })
  }
  // a paper lantern; text: painted on it
  function chochin (f, x, y, z, s = 1, { c = [0xffb45e, 0xfff0c4], text = '', fg = '#3a1a14', tall = 1, ry = 0 } = {}) {
    f.at(x, y, z, ry, s, () => { const r = 0.2; const pts = []; for (let i = 0; i <= 8; i++) { const a = i / 8; pts.push([r * (0.62 + 0.38 * sin(a * PI)) * (i % 2 ? 1 : 0.965), (a - 0.5) * 0.62 * tall]) } f.as('glow', () => f.add(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 14), c)); for (const k of both) f.rod(0.135, 0.135, 0.06, C.ink, 0, k * 0.33 * tall, 0); f.rod(0.008, 0.008, 0.16, C.ink, 0, 0.42 * tall, 0); if (text) for (const k of both) f.sign({ t: text, at: [0, 0, k * 0.215], w: 0.26, h: 0.46 * tall, ry: k > 0 ? 0 : PI, fg, bg: null, down: true, dots: 170 }) })
  }
  // a paper lamp on the ground or beside a door
  function andon (f, x, y, z, s = 1, { h = 0.62, w = 0.3, text = '', legs = 0.12 } = {}) {
    f.at(x, y, z, 0, s, () => { f.as('glow', () => f.box(w - 0.04, h, w - 0.04, [0xffa850, 0xfff0c8], 0, legs + h / 2, 0)); for (const a of both) for (const b of both) f.box(0.03, h + legs + 0.05, 0.03, C.dark, a * w / 2, (h + legs) / 2, b * w / 2); for (const q of [legs, legs + h / 2, legs + h]) for (const k of both) { f.box(w, 0.025, 0.025, C.dark, 0, q, k * w / 2); f.box(0.025, 0.025, w, C.dark, k * w / 2, q, 0) } f.box(w + 0.1, 0.04, w + 0.1, C.dark, 0, legs + h + 0.04, 0); if (text) f.sign({ t: text, at: [0, legs + h / 2, w / 2 + 0.005], w: w * 0.7, h: h * 0.86, fg: '#2a1a16', bg: null, down: true, dots: 200 }) })
  }
  // a street lamp like a tall paper lamp under a little roof
  function lamp (f, s = 1, text = '') { f.at(0, 0, 0, 0, s, () => { f.box(0.34, 0.16, 0.34, C.stone, 0, 0.06, 0); post(f, 0, 0.1, 0, 1.5, 0.1, C.dark); andon(f, 0, 1.5, 0, 1, { h: 0.5, w: 0.32, text, legs: 0.05 }); for (const k of both) f.turn(0, 2.16, k * 0.1, k * 0.5, 0, 0, () => f.box(0.56, 0.035, 0.32, C.dark, 0, 0, k * 0.05)); if (f.season === 3) f.soft(0.44, 0.09, 0.34, 0.04, C.snow, 0, 2.25, 0) }) }
  // a stone lantern
  function toro (f, x, y, z, s = 1) {
    f.at(x, y, z, 0, s, () => { const c = C.stone; f.add(new THREE.CylinderGeometry(0.3, 0.36, 0.16, 6), c, 0, 0.08, 0); f.rod(0.105, 0.125, 0.8, c, 0, 0.55, 0); f.rod(0.14, 0.14, 0.05, c, 0, 0.55, 0); f.add(new THREE.CylinderGeometry(0.27, 0.16, 0.14, 6), c, 0, 0.99, 0); f.as('glow', () => f.box(0.19, 0.2, 0.19, [0xff9c40, 0xffe6a6], 0, 1.18, 0)); each(6, (i, a) => f.box(0.055, 0.26, 0.055, c, 0.165 * sin(a), 1.18, 0.165 * cos(a), 0, a, 0)); f.add(new THREE.CylinderGeometry(0.07, 0.4, 0.2, 6), c, 0, 1.4, 0); f.ball(0.075, c, 0, 1.56, 0); f.cone(0.045, 0.12, c, 0, 1.65, 0); if (f.season === 3) { f.add(new THREE.CylinderGeometry(0.06, 0.36, 0.13, 6), C.snow, 0, 1.49, 0) } else f.rock(0.1, 0.03, 0.1, C.moss, 0.14, 1.44, 0.08, { fine: 0 }) })
  }
  // split bamboo bent before the wall, to keep dogs and mud off
  function inuyarai (f, x, z, w, { h = 0.62, out = 0.38, c = C.bamboo } = {}) {
    f.at(x, 0, z, 0, 1, () => { const n = round(w / 0.085); f.as('small', () => each(n, (i) => { const a = -w / 2 + w * (i + 0.5) / n; sheet(f, i % 3 ? c : C.straw, 1, 5, (s, t) => { const q = t * H; return [a + (s - 0.5) * 0.07, h * cos(q) ** 0.8, out * sin(q)] }) })); for (const t of [0.25, 0.72]) { const q = t * H; f.box(w, 0.03, 0.03, C.wood, 0, h * cos(q) ** 0.8 + 0.01, out * sin(q) + 0.015) } })
  }
  // a reed blind
  const sudare = (f, x, y, z, w, h, c = C.straw) => { f.as('small', () => each(round(h / 0.055), (i) => f.box(w, 0.032, 0.018, i % 2 ? c : C.pale, x, y - i * 0.055, z))); for (const k of [-0.32, 0, 0.32]) f.box(0.02, h, 0.026, C.dark, x + k * w, y - h / 2 + 0.03, z + 0.004); f.rod(0.03, 0.03, w + 0.06, C.pale, x, y + 0.02, z, 0, 0, H) }
  // a low bench spread with red cloth
  function bench (f, x, y, z, w = 1.5, d = 0.8, { ry = 0, cloth = C.cloth, h = 0.42 } = {}) { f.at(x, y, z, ry, 1, () => { for (const a of both) for (const b of both) f.box(0.08, h - 0.04, 0.08, C.wood, a * (w / 2 - 0.1), (h - 0.04) / 2, b * (d / 2 - 0.08)); f.box(w, 0.06, d, C.pale, 0, h - 0.05, 0); if (cloth) { f.box(w * 0.86, 0.025, d + 0.03, cloth, 0, h - 0.005, 0); for (const k of both) f.box(w * 0.86, 0.17, 0.015, cloth, 0, h - 0.09, k * (d / 2 + 0.018)) } }) }
  // the big red paper umbrella over it
  function parasol (f, x, y, z, s = 1, c = [0xa81e28, 0xe0473f]) {
    f.at(x, y, z, 0, s, () => { f.rod(0.03, 0.035, 2.6, C.bamboo, 0, 1.3, 0); f.box(0.4, 0.12, 0.4, C.stone, 0, 0.05, 0); const n = 24; const r = 1.28; const at = (i, t) => { const a = i / n * 2 * PI; return [r * t * sin(a), 2.62 - 0.52 * t ** 1.25, r * t * cos(a)] }; sheet(f, c, n, 3, (s1, t) => at(s1 * n, t)); f.as('small', () => each(n, (i) => bar(f, C.pale, [at(i, 0.06)[0], at(i, 0.06)[1] - 0.03, at(i, 0.06)[2]], [at(i, 1)[0], at(i, 1)[1] - 0.02, at(i, 1)[2]], 0.014))); f.rod(0.09, 0.07, 0.09, C.ink, 0, 2.66, 0); sheet(f, 0xf6ead0, n, 1, (s1, t) => { const p = at(s1 * n, 0.62 + 0.07 * t); p[1] += 0.008; return p }) })
  }
  // fences: 'brush' of twigs, 'bamboo' of split canes, 'low' hoops along a path
  function fence (f, x, z, w, kind = 'bamboo', { h = 1.35, ry = 0, y = 0 } = {}) {
    f.at(x, y, z, ry, 1, () => {
      if (kind === 'low') { const n = max(2, round(w / 0.5)); each(n, (i) => { const a = -w / 2 + w * (i + 0.5) / n; f.tube([[a - 0.27, 0, 0], [a - 0.18, 0.26, 0], [a, 0.36, 0], [a + 0.18, 0.26, 0], [a + 0.27, 0, 0]], 0.02, C.bamboo) }); return }
      for (const k of [-0.5, 0.5]) pole(f, k * w, -0.1, 0, h + 0.18, 0.055, C.dark)
      if (kind === 'brush') { f.as('small', () => each(round(w / 0.07), (i) => { const a = -w / 2 + 0.07 * (i + 0.5); f.box(0.045, h + 0.12 * sin(i * 5.1), 0.09, i % 3 ? [0x5b4433, 0x8d6c4c] : [0x6d5740, 0xa58560], a, h / 2, 0.02 * sin(i * 3), 0, 0, 0.03 * sin(i * 2.3)) })); for (const q of [0.2, 0.55, 0.9]) for (const k of both) f.box(w, 0.05, 0.035, C.bamboo, 0, h * q, k * 0.065) }
      else { f.as('small', () => each(round(w / 0.075), (i) => f.box(0.066, h, 0.022, i % 4 ? C.bamboo : C.straw, -w / 2 + 0.075 * (i + 0.5), h / 2, 0))); for (const q of [0.12, 0.38, 0.64, 0.9]) for (const k of both) f.box(w, 0.06, 0.03, [0x9a8a48, 0xc9b56a], 0, h * q, k * 0.03); f.box(w + 0.05, 0.05, 0.12, C.bamboo, 0, h + 0.02, 0) }
      if (f.season === 3) f.soft(w, 0.07, 0.13, 0.03, C.snow, 0, h + 0.07, 0)
    })
  }
  // an earthen wall with a little roof of tiles; lines: the pale lines of a temple's
  function wall (f, x, z, w, { ry = 0, h = 1.75, c = C.ochre, lines = true, y = 0 } = {}) {
    f.at(x, y, z, ry, 1, () => { f.box(w, 0.5, 0.42, C.stone, 0, 0, 0); f.box(w, h - 0.2, 0.3, c, 0, h / 2 + 0.1, 0); if (lines) each(4, (i) => { for (const k of both) f.box(w, 0.035, 0.012, C.white, 0, 0.55 + i * (h - 0.6) / 4, k * 0.156) }); gable(f, 0, h, 0, w / 2 + 0.02, 0.42, 0.22, { rolls: 0.24, up: 0.02, ends: false, thick: 0.06 }) })
  }
  // rough stones laid up: a wall before a slope; faces +z
  function stones (f, x, y, z, w, h, { ry = 0, seed = 1, deep = 0.35 } = {}) { f.at(x, y, z, ry, 1, () => { f.box(w, h, deep * 0.8, [0x5f5d58, 0x7f7c74], 0, h / 2, -deep * 0.2); const rows = max(1, round(h / 0.42)); const n = max(1, round(w / 0.55)); each(rows, (j) => each(n, (i) => { const k = sin(i * 7.3 + j * 3.1 + seed); const wide = w / n; f.soft(wide * (0.93 + 0.05 * k), h / rows * 0.93, deep * (0.8 + 0.2 * k), 0.07, [[0x6f6c66, 0xa5a198], [0x7d7a70, 0xb7b1a2], [0x65665f, 0x99998c]][(i + j * 2 + seed) % 3], -w / 2 + wide * (i + 0.5 + (j % 2 ? 0.12 : -0.12)) * 0.985, h / rows * (j + 0.5), 0.02 * k) })) }) }
  // where one rinses one's hands
  function basin (f, x, y, z, s = 1) { f.at(x, y, z, 0, s, () => { f.rock(0.42, 0.3, 0.36, C.stone, 0, 0.24, 0, { rough: 0.15, edged: false }); f.rod(0.2, 0.2, 0.03, [0x3f7f8c, 0x7fc4c8], 0, 0.525, 0); f.ring(0.21, 0.03, C.stone, 0, 0.53, 0, H); f.tube([[0.5, 0, -0.1], [0.5, 0.85, -0.1]], 0.035, C.bamboo); f.tube([[0.52, 0.8, -0.1], [0.12, 0.72, -0.02]], 0.028, C.bamboo); f.box(0.02, 0.2, 0.02, 0xbfe9ee, 0.12, 0.62, -0.02); bar(f, C.pale, [-0.3, 0.57, 0.12], [0.28, 0.57, 0.1], 0.02); f.rod(0.05, 0.045, 0.07, C.pale, 0.28, 0.58, 0.1); for (const [a, b, r] of [[-0.6, 0.2, 0.14], [0.55, 0.35, 0.12], [-0.45, 0.5, 0.1]]) f.rock(r, r * 0.7, r, C.stone, a, 0.04, b, { fine: 0 }) }) }
  // steps of stone going up: each [height] on its own
  const steps = (f, x, y, z, w, n, up, deep, c = C.stone) => each(n, (i) => f.box(w, up + 0.25, deep, c, x, y + up * (i + 1) - (up + 0.25) / 2, z - deep * i))

  // ----- trees -----
  // a limb along points, from thick to thin, with six sides: there are thousands of them
  function limb (f, points, thick, c, thin = thick) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))); const long = points.length * 2; const g = new THREE.TubeGeometry(curve, long, 1, 6); const p = g.attributes.position; const mid = new THREE.Vector3(); const v = new THREE.Vector3()
    for (let i = 0; i <= long; i++) { curve.getPointAt(i / long, mid); const r = thick + (thin - thick) * i / long; for (let k = 0; k < 7; k++) { v.fromBufferAttribute(p, i * 7 + k).sub(mid).multiplyScalar(r).add(mid); p.setXYZ(i * 7 + k, v.x, v.y, v.z) } }
    f.add(g, c)
  }
  // a soft head of blossom or leaves: lumpy, lit as if it were round
  function puff (f, r, flat, c, x, y, z, seed, fine = 2) {
    const g = new THREE.IcosahedronGeometry(1, fine); const p = g.attributes.position; const n = g.attributes.normal; const v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const k = 1 + 0.16 * sin(v.x * 5 + seed) * cos(v.z * 4.6 + seed * 2) + 0.1 * sin(v.y * 7 + v.x * 6 + seed * 3); p.setXYZ(i, v.x * k * r, v.y * k * r * flat, v.z * k * r); n.setXYZ(i, v.x, v.y * 0.8 + 0.3, v.z) }
    n.needsUpdate = true; f.add(g, c, x, y, z)
  }
  // heads of leaves [x, y, z, how big] with single leaves round them; tints: [[low, high], ...]
  function crown (f, heads, tints, { leaves = 26, size = 0.1, flat = 0.72, seed = 1, fine = 1 } = {}) {
    let k = seed * 77 + 5; const random = () => { k = (k * 16807 + 11) % 2147483647; return k / 2147483647 }; const at = tints.map(() => []); const lit = tints.map(() => [])
    heads.forEach(([x, y, z, r], i) => { puff(f, r, flat, tints[i % tints.length], x, y, z, seed + i, r > 0.3 ? fine + 1 : fine)
      each(leaves, () => { const a = random() * 2 * PI; const b = random() * 1.8 - 0.8; const q = sqrt(max(0, 1 - b * b)); const l = r * (0.94 + random() * 0.34); const p = [x + cos(a) * q * l, y + b * l * flat, z + sin(a) * q * l]; const s = size * (0.6 + random() * 0.8); const c = random() * 6; const e = random() * 1.4 - 0.7; const u = [cos(c) * s, e * s, sin(c) * s]; const v = [-sin(c) * s * 0.7, (0.5 - random()) * s, cos(c) * s * 0.7]; const which = floor(random() * at.length); const list = at[which]; const m1 = [cos(a) * q, b * 0.8 + 0.35, sin(a) * q]; for (let j = 0; j < 6; j++) lit[which].push(...m1)
        const P = (m, n) => [p[0] + u[0] * m + v[0] * n, p[1] + u[1] * m + v[1] * n, p[2] + u[2] * m + v[2] * n]; list.push(...P(-1, 0), ...P(0, -1), ...P(1, 0), ...P(-1, 0), ...P(1, 0), ...P(0, 1)) }) })
    f.as('small', () => at.forEach((list, i) => { if (!list.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(list.length / 3 * 2), 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(lit[i], 3)); f.add(g, tints[i][1]) }))
  }
  // the boughs of a maple: flat, one over the other, every leaf with its points
  const STAR = [[1, 0], [0.24, 0.3], [0.1, 0.95], [-0.32, 0.26], [-0.95, 0.42], [-0.44, 0], [-0.95, -0.42], [-0.32, -0.26], [0.1, -0.95], [0.24, -0.3]]
  function boughs (f, heads, tints, { leaves = 44, size = 0.17, seed = 1 } = {}) {
    let k = seed * 91 + 7; const random = () => { k = (k * 16807 + 11) % 2147483647; return k / 2147483647 }; const at = tints.map(() => []); const lit = tints.map(() => [])
    heads.forEach(([x, y, z, r], i) => {
      for (const [dy, q] of [[-0.16, 1], [0.16, 0.72]]) puff(f, r * q * 0.86, 0.2, tints[(i + (dy > 0 ? 1 : 0)) % tints.length], x + 0.1 * r * sin(i + dy * 9), y + dy * r, z + 0.1 * r * cos(i * 2), seed + i + dy, 1)
      each(leaves, (j) => { const a = random() * 2 * PI; const low = j % 3 ? 1 : 0; const l = r * (low ? 1.08 : 0.8) * sqrt(0.18 + 0.95 * random()); const p = [x + cos(a) * l, y + (low ? -0.13 : 0.2) * r + 0.13 * r * (1 - l / r) + 0.09 * (random() - 0.4), z + sin(a) * l]; const s = size * (0.6 + 0.7 * random()); const t = random() * 6; const tip = 0.25 + 0.5 * random(); const c = cos(a); const e = sin(a); const which = floor(random() * at.length); const out = STAR.map(([u, v]) => { const m = (u * cos(t) - v * sin(t)) * s; const n = (u * sin(t) + v * cos(t)) * s; return [p[0] + c * m - e * n, p[1] - tip * m, p[2] + e * m + c * n] })
        for (let m = 0; m < 10; m += 2) { const q = [out[(m + 9) % 10], out[m], out[(m + 1) % 10]]; at[which].push(...q[0], ...q[2], ...q[1], ...p, ...q[2], ...q[0]); for (let n = 0; n < 6; n++) lit[which].push(c * 0.35, 0.9, e * 0.35) } })
    })
    f.as('small', () => at.forEach((list, i) => { if (!list.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(list.length / 3 * 2), 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(lit[i], 3)); f.add(g, tints[i][1]) }))
  }
  const LEAVES = { cherry: [[0xf3a6bf, 0xffe3ec], [0xf7bccd, 0xfff6f9], [0xea93b0, 0xffd2e0]], green: [[0x1f6b3f, 0x7dbd4e], [0x2f7f45, 0x9bd05c], [0x18573f, 0x5da24a]], maple: [[0xc8371f, 0xf87a42], [0xd9521f, 0xffab4e], [0xb42a26, 0xf0573c]], gold: [[0xc97f1c, 0xffd350], [0xd8932a, 0xffe67a]], young: [[0x6fa84a, 0xcbe57e], [0x88bb52, 0xdcef9a]] }
  function tree (f, { kind = '', seed = 1, s = 1, wide = 1 } = {}) { // kind: left out, what the season makes of it
    const q = sin(seed * 12.9898) * 43758.5; const w = q - floor(q); const lean = (w - 0.5) * 0.7; const S = f.season; kind = kind || ['cherry', 'green', 'maple', 'bare'][S || 0]
    f.at(0, 0, 0, seed * 2.4, s, () => {
      f.shade(1.5 * wide); const bark = kind === 'cherry' ? [0x3d2a2a, 0x6b4a44] : C.dark; const h = 1.9 + w * 0.5
      limb(f, [[0, -0.25, 0], [0.05, 0.5, 0.02], [lean * 0.5, 1.2, 0.08], [lean, h, 0]], 0.18, bark, 0.1); each(4, (i, a) => limb(f, [[0.1 * cos(a), 0.14, 0.1 * sin(a)], [0.32 * cos(a), -0.05, 0.32 * sin(a)]], 0.075, bark, 0.02))
      const heads = []; const n = 5; each(n, (i, a) => { a += seed; const l = (1.05 + 0.4 * sin(seed * 3 + i * 2)) * wide; const y = h + 0.65 + 0.35 * sin(i * 2.4 + seed); const p = [lean + cos(a) * l, y, sin(a) * l]; limb(f, [[lean * 0.9, h - 0.25, 0], [lean + cos(a) * l * 0.45, h + 0.2, sin(a) * l * 0.45], p], 0.085, bark, 0.03); heads.push([...p, 0.72 + 0.16 * sin(i + seed)]); if (kind === 'bare') each(3, (j) => limb(f, [p, [p[0] + 0.45 * cos(a + j - 1), p[1] + 0.35, p[2] + 0.45 * sin(a + j - 1)]], 0.03, bark, 0.01)) })
      heads.push([lean, h + 1.25, 0, 0.95], [lean + 0.35 * cos(seed), h + 0.6, 0.35 * sin(seed), 0.85])
      if (kind === 'bare') { limb(f, [[lean, h, 0], [lean + 0.1, h + 0.7, 0.1], [lean, h + 1.4, 0]], 0.08, bark, 0.02); for (const [x, y, z, r] of heads) { f.egg(r * 0.5, 0.07, r * 0.34, C.snow, x, y + 0.08, z, 0, x + z, 0); f.egg(r * 0.26, 0.05, r * 0.2, C.snow, x * 0.6, y - 0.24, z * 0.6) } } else if (kind === 'maple' || kind === 'gold') boughs(f, heads, LEAVES[kind], { seed }); else crown(f, heads, LEAVES[kind], { seed, leaves: kind === 'cherry' ? 40 : 30, size: 0.095 })
      if (S === 3 && kind !== 'bare') for (const [x, y, z, r] of heads) f.egg(r * 0.8, 0.12, r * 0.8, C.snow, x, y + r * 0.66, z)
    })
  }
  function pine (f, { seed = 1, s = 1, lean = 0.6 } = {}) { // trained for years, in flat clouds of needles
    f.at(0, 0, 0, seed * 1.9, s, () => { f.shade(1.2); const c = [[0x173f35, 0x4c8a5a], [0x1f4f3c, 0x6aa262]]; const at = [[0, -0.2, 0], [0.16, 0.6, 0.05], [-0.12, 1.2, 0], [lean * 0.6, 1.9, 0.1], [lean, 2.6, 0]]; limb(f, at, 0.16, [0x4a2f28, 0x8a5a44], 0.06); const pads = [[-0.95, 1.35, 0.25, 0.72], [0.95, 1.7, -0.35, 0.7], [-0.35, 2.05, -0.6, 0.62], [1.35, 2.35, 0.4, 0.62], [lean, 2.95, 0, 0.75], [0.1, 2.5, 0.55, 0.5]]
      pads.forEach(([x, y, z, r], i) => { limb(f, [at[min(4, 2 + floor(i / 2))], [x * 0.6, y - 0.15, z * 0.6], [x, y - 0.06, z]], 0.06, [0x4a2f28, 0x8a5a44], 0.025); f.rock(r, r * 0.26, r * 0.8, c[i % 2], x, y, z, { fine: 1, seed: seed + i, rough: 0.5 }); f.rock(r * 0.6, r * 0.24, r * 0.55, c[(i + 1) % 2], x + 0.1, y + 0.16, z, { fine: 1, seed: seed + i + 9, rough: 0.5 }); if (f.season === 3) f.egg(r * 0.8, 0.09, r * 0.62, C.snow, x, y + r * 0.3, z) }) })
  }
  function cedar (f, { seed = 1, s = 1 } = {}) { f.at(0, 0, 0, seed, s, () => { f.shade(1); f.rod(0.09, 0.19, 5.4, [0x5a3a2c, 0x8b5e45], 0, 2.6, 0); const c = [[0x16392f, 0x3f7050], [0x1c4636, 0x558a58]]; each(6, (i) => { const y = 1.9 + i * 0.75; const r = 1.05 - i * 0.14; f.add(new THREE.ConeGeometry(r, 1.35, 9, 1), c[i % 2], 0.05 * sin(i * 3 + seed), y + 0.3, 0.05 * cos(i * 2), 0, i + seed, 0, { edged: true }); if (f.season === 3) f.add(new THREE.ConeGeometry(r * 0.78, 0.8, 9, 1, true), C.snow, 0.05 * sin(i * 3 + seed), y + 0.63, 0.05 * cos(i * 2), 0, i + seed, 0, { edged: true }) }) }) }
  function willow (f, { seed = 1, s = 1 } = {}) { f.at(0, 0, 0, seed, s, () => { f.shade(1.3); f.tube([[0, -0.2, 0], [0.1, 0.9, 0], [-0.05, 1.8, 0.1], [0.05, 2.7, 0]], 0.18, C.dark, 0.08); const c = LEAVES.young; f.rock(0.95, 0.5, 0.95, [0x4f9a48, 0xb8dc72], 0.05, 3.0, 0, { fine: 1, seed, rough: 0.5 }); f.as('small', () => each(30, (i) => { const a = i * 2.4 + seed; const r = 0.35 + 0.85 * ((i * 0.618) % 1); const l = 1.5 + 0.9 * ((i * 0.37) % 1); sheet(f, c[i % 2], 1, 5, (u, t) => { const q = r + 0.3 * sin(t * 1.6); return [cos(a) * q - sin(a) * (u - 0.5) * 0.13 * (1.1 - t), 3.15 - 0.35 * r - l * t ** 1.4, sin(a) * q + cos(a) * (u - 0.5) * 0.13 * (1.1 - t)] }) })) }) }
  const bush = (f, x, z, r, { c = null, seed = 1 } = {}) => { const S = f.season || 0; f.rock(r, r * 0.72, r, c || [[0x4f8f4a, 0x9acb62], [0x256b42, 0x68a850], [0x8f5a2c, 0xd98a3c], [0x3d6250, 0x7f9a78]][S], x, r * 0.42, z, { fine: 1, seed, rough: 0.22 }); if (S === 3) f.egg(r * 0.82, r * 0.3, r * 0.82, C.snow, x, r * 0.86, z); else if (S === 0) f.as('small', () => each(9, (i) => { const a = i * 2.4; f.ball(0.045, 0xf6a6c0, x + cos(a) * r * 0.8, r * (0.55 + 0.4 * ((i * 0.6) % 1)), z + sin(a) * r * 0.8) })) }
  const rockery = (f, list) => list.forEach(([x, z, r, h = r * 0.8], i) => { f.rock(r, h, r * 0.85, C.stone, x, h * 0.32, z, { seed: i + 3, fine: 1, rough: 0.35 }); if (f.season === 3) f.egg(r * 0.7, 0.08, r * 0.6, C.snow, x, h * 0.32 + h * 0.86, z) })
  const crest = (f, x, y, z, r, c = 0xf4ecd8) => { each(5, (i, a) => f.egg(r * 0.42, r * 0.42, 0.012, c, x + sin(a) * r * 0.5, y + cos(a) * r * 0.5, z)); f.ball(r * 0.17, C.gold, x, y, z + 0.01) } // a plum blossom
  // where one waits for the whale: a waiting arbour as in a tea garden; its bench is `high`
  function arbour (f, high = 0.5) {
    f.shade(1.6, 0, 0, 1.1); f.box(2.9, 0.16, 1.7, C.stone, 0, 0.02, 0); for (const x of both) { f.tube([[x * 1.2, 0, 0.62], [x * 1.23, 0.9, 0.66], [x * 1.18, 2.1, 0.62]], 0.07, C.wood); post(f, x * 1.2, 0, -0.66, 2.3, 0.12) } f.box(2.6, 0.1, 0.1, C.wood, 0, 2.1, 0.62); f.box(2.6, 0.1, 0.1, C.wood, 0, 2.3, -0.66)
    f.box(2.4, 2.1, 0.1, C.ochre, 0, 1.12, -0.68); f.add(new THREE.CircleGeometry(0.42, 24), [0xffe0a0, 0xfff8e0], 0.45, 1.45, -0.62); f.ring(0.43, 0.035, C.wood, 0.45, 1.45, -0.62); for (const q of [-0.2, 0, 0.2]) { f.rod(0.012, 0.012, 0.76, C.bamboo, 0.45 + q, 1.45, -0.61); f.rod(0.012, 0.012, 0.76, C.bamboo, 0.45, 1.45 + q, -0.61, 0, 0, H) }
    for (const x of both) { f.box(0.08, 1.2, 0.7, C.ochre, x * 1.2, 0.68, -0.34); f.box(0.1, 0.07, 0.8, C.wood, x * 1.2, 1.3, -0.3) } f.box(2.36, 0.08, 0.5, C.pale, 0, high - 0.04, -0.4); for (const x of [-0.9, 0, 0.9]) f.box(0.08, high - 0.1, 0.4, C.wood, x, high / 2 - 0.05, -0.4); each(3, (i) => f.soft(0.42, 0.06, 0.42, 0.03, [[0x8a3f4a, 0xc87a80], [0x2f4f86, 0x7fa0d0]][i % 2], (i - 1) * 0.72, high + 0.02, -0.4))
    hip(f, 0, 2.3, 0, 1.75, 1.25, 1.05, { ridge: 0.45, lift: 0.05, c: [0x6a5638, 0xb09868], rolls: 0, curve: 1.1, crown: false, raft: false }); for (let i = 0; i < 6; i++) f.box(0.12, 0.12, 0.5, C.wood, -0.7 + i * 0.28, 3.38, 0); f.rod(0.07, 0.07, 1.7, C.bamboo, 0, 3.46, 0, 0, 0, H); chochin(f, -1.05, 1.78, 0.72, 0.8, { text: '鯨' }); chochin(f, 1.05, 1.78, 0.72, 0.8, { text: '鯨' })
  }
  return { limb, puff, arbour, C, H, both, each, sheet, bar, post, pole, gable, hip, slats, shoji, noren, chochin, andon, lamp, toro, inuyarai, sudare, bench, parasol, fence, wall, stones, basin, steps, crown, boughs, LEAVES, tree, pine, cedar, willow, bush, rockery, crest }
})()
window.KyotoKit = KyotoKit
