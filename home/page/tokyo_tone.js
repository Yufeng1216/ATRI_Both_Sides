// The colours of Tokyo. Seen from above it is one cold family: white tile, concrete, blue-grey glass, charcoal, silver; at the foot
// of the houses, where the young and the families are, it is as colourful as ever. Tone.wear(style, draw) is that draw in a coat of
// its own: above the ground floor its colours turn cold, and its windows become panes, glass by day and lit from within at night
// (shapes.js: 'pane'). style: { k: how cold above (0 to 1), foot: how cold at the foot, wall: '#hex' for the great walls, cut: how
// high the old house is kept, bare: without what hung there, upper: (f, v, boards) what stands on it instead (tokyo_uppers.js), plain: no joints on its walls (tokyo_trim.js) }.
/* global THREE, Trim */
'use strict'
const Tone = (() => {
  const { max, min, abs, floor, sin } = Math
  const c = new THREE.Color(); const d = new THREE.Color(); const o = {}; const v3 = new THREE.Vector3(); const size = new THREE.Vector3(); const mid = new THREE.Vector3()
  const FOOT = 2.7 // the ground floor
  const T = {}

  // ----- one colour -----
  T.cold = (hex, k, light = 0, large = false) => { // large: too much of it to pass for gilding
    if (k <= 0) return hex
    c.set(hex); d.copy(c); c.getHSL(o); const plant = !large && o.h > 0.2 && o.h < 0.45 && o.s > 0.18; const gold = !large && o.h > 0.09 && o.h < 0.16 && o.s > 0.5 && o.l < 0.75
    if (plant) d.setHSL(o.h + 0.02, o.s * 0.5, o.l * 0.86); else if (gold) d.setHSL(o.h, o.s * 0.5, o.l * 0.92); else d.setHSL(0.59 + 0.02 * sin(o.h * 9), min(0.3, 0.05 + o.s * 0.15), max(0.05, min(0.97, o.l * 0.9 + light)))
    return c.lerp(d, plant || gold ? min(1, k * 1.1) : k).getHex()
  }
  const both = (color, fn) => (Array.isArray(color) ? color.map(fn) : fn(color))
  const shade = (hex, k) => c.set(hex).multiplyScalar(k).getHex()
  T.wall = (hex) => [shade(hex, 0.84), shade(hex, 1.0)] // a wall: a little darker towards the ground

  // ----- windows ----- (style.wide: how long one may be, 5 unless said)
  // What is behind a pane at night: most rooms are lit, cold white in the offices, some warm, some dark. n: any number, always the same answer.
  const NIGHT = [[0x6f9ac4, 0xe4f3ff], [0x5f8cbc, 0xc8e2f8], [0xc89a5c, 0xffe8c0], [0x86aac8, 0xf4faff], [0x111d33, 0x1e3050], [0xb8843f, 0xffd894], [0x6f9ac4, 0xdcedfb], [0x0f1a2e, 0x1a2a48], [0x35587f, 0x6f9cc6], [0x8fb0cc, 0xeef6fc]]
  T.room = (n) => { const k = abs(sin(n * 12.9898) * 43758.5453); return NIGHT[floor((k - floor(k)) * NIGHT.length)] }
  const at = (p) => p.x * 7.13 + p.y * 3.77 + p.z * 5.31
  const LAMPS = (a) => { c.set(a); return c.r > 0.93 && c.g > 0.85 && c.b < 0.97 && c.r - c.b > 0.04 } // the cream every lit window has been painted with
  const BLUE = (a, b) => { c.set(a); d.set(b); return c.b > c.r + 0.1 && c.b > 0.3 && c.r < 0.36 && d.b > d.r + 0.08 && d.g > 0.7 } // and the blue of the dark ones

  const paint = (style) => function (f, g, color, x, y, z, kind, type) {
    g.computeBoundingBox(); g.boundingBox.getSize(size); g.boundingBox.getCenter(mid); v3.set(mid.x + x, mid.y + y, mid.z + z).applyMatrix4(f.m); const high = v3.y; const big = max(size.x, size.y, size.z); const thin = min(size.x, size.y, size.z); const middle = size.x + size.y + size.z - big - thin
    const foot = high < FOOT && size.y < 3; const pair = Array.isArray(color)
    if (pair && thin < 0.35 && middle > 0.16 && big < (style.wide || 5) && (!foot || style.foot > 0.5)) {
      if (kind === 'glow' && LAMPS(color[1])) return foot ? { color: [0x8aa8c4, 0xe6f2fc], kind } : { color: T.room(at(v3) + (style.seed || 0)), kind: 'pane' }
      if (kind === 'body' && BLUE(...color)) return { color: T.room(at(v3) + (style.seed || 0)), kind: 'pane' }
    }
    const solid = style.solid && kind === 'body' && type === 'BoxGeometry' && thin > 0.9 && size.y > 1.4 ? { m: f.m.clone(), x, y, z, w: size.x, h: size.y, d: size.z } : null; if (solid) { style.solid.push(solid); solid.wall = pair ? color[1] : color }
    let k = foot ? style.foot || 0 : style.k; if (!k) return null
    if (style.wall && !foot && kind === 'body' && big > 1.5 && middle > 1) { if (solid) solid.wall = style.wall; return { color: T.wall(style.wall), kind } }
    if (kind === 'glow') k *= 0.55; else if (big < 0.3) k *= 0.8
    color = both(color, (h) => T.cold(h, k, style.light || 0, big > 1.2 && middle > 0.25)); if (solid) solid.wall = pair ? color[1] : color; return { color, kind }
  }

  // ----- a house in its coat -----
  // what of a piece lies below `top`; its new corners take their colours from between the old ones
  function below (g, top) {
    const names = ['position', 'normal', 'color', ...(g.attributes.pane ? ['pane'] : [])]; const size = names.map((n) => g.attributes[n].itemSize); const from = names.map((n) => g.attributes[n].array); const to = names.map(() => []); const p = from[0]
    for (let i = 0; i < p.length; i += 9) {
      const face = [0, 1, 2].map((j) => from.map((a, n) => Array.from(a.subarray((i / 3 + j) * size[n], (i / 3 + j + 1) * size[n])))); const kept = []
      for (let j = 0; j < 3; j++) { const a = face[j]; const b = face[(j + 1) % 3]; const [ya, yb] = [a[0][1], b[0][1]]; if (ya <= top) kept.push(a); if ((ya <= top) !== (yb <= top)) { const t = (top - ya) / (yb - ya); kept.push(a.map((q, n) => q.map((s, m) => s + (b[n][m] - s) * t))) } }
      for (let j = 1; j + 1 < kept.length; j++) for (const q of [kept[0], kept[j], kept[j + 1]]) q.forEach((s, n) => to[n].push(...s))
    }
    if (!to[0].length) return null; const less = new THREE.BufferGeometry(); names.forEach((n, i) => less.setAttribute(n, new THREE.BufferAttribute(new Float32Array(to[i]), size[i]))); return less
  }
  function keep (f, from, boards, top, bare) { // the old house up to there; whatever only hangs over a little (awnings, lamps, trees before the door) stays whole
    for (const kind in from) {
      const own = f.parts[kind].splice(from[kind]); for (const g of own) { g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox; if (bare && a.y > top - 0.9 && a.z > 1.05) continue; if (b.y <= top + 0.02) f.parts[kind].push(g); else if (a.y < top - 0.1) { const q = !bare && a.z > 1.35 && b.y < top + 1.2 ? g : below(g, top); if (q) f.parts[kind].push(q) } }
    }
    const loose = []; for (const s of f.signs.splice(boards)) { const y = v3.set(...s[0].at).applyMatrix4(s[1]).y; if (y + s[0].h / 2 < top + 0.1) f.signs.push(s); else if (s[0].kind === 'ad') loose.push(s[0]) }
    return loose
  }
  T.wear = (style, draw) => (f, v = 0) => {
    const out = f.m; const tone = f.tone; const from = {}; for (const k in f.parts) from[k] = f.parts[k].length; const boards = f.signs.length
    f.m = new THREE.Matrix4(); const solid = style.plain ? null : []; f.tone = paint({ ...style, solid })
    try { draw(f, v); f.tone = null; for (const b of (solid || []).slice(0, 5)) { const m = f.m; f.m = b.m; Trim.skin(f, b, !!style.cut && b.y - b.h / 2 < 0.4); f.m = m } if (style.upper) { const loose = keep(f, from, boards, typeof style.cut === 'function' ? style.cut(v) : style.cut || FOOT, style.bare); f.tone = null; style.upper(f, v, loose) } } finally { f.tone = tone; f.m = out }
    for (const k in from) for (let n = from[k]; n < f.parts[k].length; n++) f.parts[k][n].applyMatrix4(out)
    for (let n = boards; n < f.signs.length; n++) f.signs[n][1] = out.clone().multiply(f.signs[n][1])
  }
  return T
})()
window.Tone = Tone
