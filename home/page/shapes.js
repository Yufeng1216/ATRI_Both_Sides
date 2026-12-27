// The kit the story planets are made with. A Form collects shapes with smooth or edged corners
// and a colour that runs from low to high; at the end they become a few merged meshes. Everything
// in one Form stands straight and undistorted on the ball, at the spot it was made for
// (planet.js frame); what moves about is carried whole instead (`Shapes.mover`).
/* global THREE, Planet, Season, Signs */
'use strict'
const Shapes = (() => {
  const S = {}
  const LIVE = typeof document !== 'undefined' // not in node, where nobody reads
  // a colour of four parts (join()) is still only a colour: its fourth says nothing
  if (THREE.ShaderChunk) for (const [k, was, now] of [['color_pars_vertex', 'varying vec4 vColor', 'varying vec3 vColor'], ['color_pars_fragment', 'varying vec4 vColor', 'varying vec3 vColor'], ['color_vertex', 'vColor = vec4( 1.0 )', 'vColor = vec3( 1.0 )'], ['color_vertex', 'vColor *= color;', 'vColor *= color.rgb;'], ['color_fragment', 'diffuseColor *= vColor', 'diffuseColor.rgb *= vColor']]) { const c = THREE.ShaderChunk[k]; if (!c.includes(was)) throw new Error('shader chunk ' + k); THREE.ShaderChunk[k] = c.replace(was, now) }
  const white = { vertexColors: true, side: THREE.DoubleSide }
  const MATS = {
    body: new THREE.MeshLambertMaterial(white),
    small: new THREE.MeshLambertMaterial({ ...white, opacity: 0.15 }), // little plants and pebbles: hardly any ink (ink.js goes by the opacity), or they would be black blots
    glow: new THREE.MeshBasicMaterial({ ...white, opacity: 0.98 }),
    glass: new THREE.MeshLambertMaterial({ ...white, transparent: true, opacity: 0.3, depthWrite: false }),
    shade: new THREE.MeshBasicMaterial({ color: 0x2a2440, transparent: true, opacity: 0.075, depthWrite: false, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2 })
  }
  // 'pane': a window. By day it is glass; at night its colour is what one sees behind it: a lit room, or a dark one.
  S.night = { value: 0 }; const empty = () => ({ body: [], small: [], glow: [], glass: [], shade: [], pane: [], room: [], flood: [] })
  const lit = (m) => { m.onBeforeCompile = (s) => { s.uniforms.night = S.night; s.fragmentShader = 'uniform float night;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	float room = dot(vColor, vec3(.3, .5, .2)); diffuseColor.rgb = mix(mix(vec3(.045, .085, .14), vec3(.3, .43, .54), smoothstep(.1, 1., room)), vColor, smoothstep(.1, .8, night));`) }; m.customProgramCacheKey = () => 'pane'; return m }
  MATS.pane = lit(new THREE.MeshBasicMaterial(white)); if (LIVE && window.Depths) window.Depths.lit(MATS.pane)
  // 'room': like body, but inside a house whose lamps are on: at night it keeps its own colours (tokyo_flank.js)
  const warm = (m) => { m.onBeforeCompile = (s) => { s.uniforms.night = S.night; s.fragmentShader = 'uniform float night;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor * vec3(.74, .66, .54) * night;') }; m.customProgramCacheKey = () => 'room'; return m }
  MATS.room = warm(new THREE.MeshLambertMaterial({ ...white, opacity: 0.98 })) // .98: no shadow of the sun falls on it (cast.js)
  // 'flood': what has floodlights on it (the red tower, the great dome). By day its own colour; at night the hue in that colour comes out, pure: orange burns, cream turns to gold, a breath of lilac to violet.
  const flood = (m) => { m.onBeforeCompile = (s) => { s.uniforms.night = S.night; s.fragmentShader = 'uniform float night;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'float most = max(vColor.r, max(vColor.g, vColor.b)), least = min(vColor.r, min(vColor.g, vColor.b)) * .9; totalEmissiveRadiance += (vColor - least) / max(most - least, .02) * most * .92 * night; diffuseColor.rgb *= 1. - .6 * night;') }; m.customProgramCacheKey = () => 'flood'; return m }
  MATS.flood = flood(new THREE.MeshLambertMaterial(white))
  // Something alive that carries its own lamps: street light does not reach what moves (tokyo_glow.js), so it is lit from here
  const own = {}
  S.lamplit = (g) => { g.traverse((m) => { const kind = ['body', 'small'].find((k) => m.material === MATS[k]); if (kind) { if (!own[kind]) { own[kind] = warm(MATS[kind].clone()); own[kind].userData.lamplit = true } m.material = own[kind] } }); return g }
  const col = new THREE.Color(); const col2 = new THREE.Color()
  S.random = (seed) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647 }

  class Form {
    constructor () { this.parts = empty(); this.signs = []; this.m = new THREE.Matrix4(); this.kind = 'body'; this.apart = false; this.extra = null }

    // What a festival puts on the thing: fn draws it from the season of just then. In a city it is kept apart from the thing itself, so that
    // it alone is changed for the next festival (Scene.layered, redress.js).
    worn (fn) {
      if (!this.apart) { fn(this); return this }
      const { parts, signs } = this; const { parts: p, signs: q } = this.extra = this.extra || { parts: empty(), signs: [] }; const asked = Season.asked; this.parts = p; this.signs = q
      try { fn(this) } finally { this.parts = parts; this.signs = signs; Season.asked = asked } return this
    }

    // Everything fn adds is moved there first.
    at (x, y, z, ry = 0, s = 1, fn) { if (typeof ry === 'function') { fn = ry; ry = 0 } else if (typeof s === 'function') { fn = s; s = 1 } return this.turn(x, y, z, 0, ry, 0, s, fn) }
    turn (x, y, z, rx, ry, rz, s, fn) {
      if (typeof s === 'function') { fn = s; s = 1 }
      const before = this.m; const size = typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)
      this.m = before.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), size))
      fn(this); this.m = before; return this
    }

    as (kind, fn) { const k = this.kind; this.kind = kind; fn(this); this.kind = k; return this } // 'glow' | 'glass' | 'shade' | 'small': hardly any ink, for nets of thin bars

    sign (board) { if (!board.at) throw new Error('a sign without a place: ' + board.t); this.signs.push([board, this.m]); return this } // something written (signs.js)

    // color: one, or [low, high]. edged: flat faces with sharp corners.
    add (geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, { edged = false, scale = null } = {}) {
      let g = geo.index ? geo.toNonIndexed() : geo; let kind = this.kind
      const coat = this.tone && this.tone(this, g, color, x, y, z, kind, geo.type); if (coat) ({ color, kind } = coat) // tokyo_tone.js
      if (edged) g.computeVertexNormals()
      const n = g.attributes.position.count; const c = new Float32Array(n * 3)
      if (Array.isArray(color)) {
        g.computeBoundingBox(); const { min, max } = g.boundingBox; const p = g.attributes.position
        for (let i = 0; i < n; i++) { col.set(color[0]).lerp(col2.set(color[1]), (p.getY(i) - min.y) / (max.y - min.y || 1)); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b }
      } else { col.set(color); for (let i = 0; i < c.length; i += 3) { c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b } }
      if (g === geo) g = geo.clone()
      g.setAttribute('color', new THREE.BufferAttribute(c, 3))
      const s = scale ? new THREE.Vector3(...scale) : new THREE.Vector3(1, 1, 1)
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), s)); g.applyMatrix4(this.m)
      if (kind === 'pane' && LIVE && window.Depths) g.setAttribute('pane', new THREE.BufferAttribute(window.Depths.of(g, this.deep || 0), 4)) // the room behind it (tokyo_depths.js); this.deep: the number of the house
      this.parts[kind].push(g); return this
    }

    // ----- shapes: size, colour, x, y, z of the middle, turns, {edged, scale} -----
    box (w, h, d, c, ...at) { return this.add(new THREE.BoxGeometry(w, h, d), c, ...at) }
    soft (w, h, d, r, c, ...at) { return this.add(rounded(w, h, d, Math.min(r, w / 2, h / 2, d / 2)), c, ...at) } // a box with round corners
    rod (top, bottom, h, c, ...at) {
      const wide = Math.max(top, bottom); if (wide <= 1) return this.add(new THREE.CylinderGeometry(top, bottom, h, wide > 0.5 ? 28 : wide > 0.12 ? 16 : wide > 0.02 ? 8 : 5), c, ...at)
      const cap = (r, y, up) => { const all = []; for (let i = 0; i <= 5; i++) all.push(new THREE.Vector2(r * i / 5, y)); return up ? all.reverse() : all } // its flat ends in rings, to follow the ground
      return this.add(new THREE.LatheGeometry([...cap(bottom, -h / 2), new THREE.Vector2(bottom, -h / 2), new THREE.Vector2(top, h / 2), ...cap(top, h / 2, true)], 36), c, ...at)
    }
    cone (r, h, c, ...at) { return this.add(new THREE.ConeGeometry(r, h, r > 0.5 ? 24 : 12), c, ...at) }
    ball (r, c, ...at) { return this.add(new THREE.SphereGeometry(r, r > 0.8 ? 32 : r > 0.15 ? 18 : r > 0.05 ? 10 : 7, r > 0.8 ? 22 : r > 0.15 ? 12 : r > 0.05 ? 7 : 5), c, ...at) }
    egg (rx, ry, rz, c, x, y, z, a = 0, b = 0, d = 0) { const r = Math.max(rx, ry, rz); return this.add(new THREE.SphereGeometry(1, r > 0.8 ? 30 : r > 0.3 ? 20 : r > 0.1 ? 12 : 8, r > 0.8 ? 20 : r > 0.3 ? 13 : r > 0.1 ? 8 : 5), c, x, y, z, a, b, d, { scale: [rx, ry, rz] }) }
    dome (r, c, ...at) { return this.add(new THREE.SphereGeometry(r, r > 0.25 ? 30 : 14, r > 0.25 ? 12 : 6, 0, Math.PI * 2, 0, Math.PI / 2), c, ...at) }
    ring (r, thick, c, x, y, z, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(r, thick, thick > 0.05 ? 8 : 5, Math.max(6, Math.round(arc * (r > 0.8 ? 6 : r > 0.2 ? 4 : 2.6))), arc), c, x, y, z, rx, ry, rz) }
    lathe (points, c, x, y, z, rx, ry, rz, more) { return this.add(new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), ((r) => r > 0.6 ? 32 : r > 0.2 ? 18 : 10)(Math.max(...points.map(([r]) => r)))), c, x, y, z, rx, ry, rz, more) } // [[radius, height], ...] turned round y
    // a pipe along [[x, y, z], ...], from thick to thin
    tube (points, thick, c, thin = thick) {
      const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))); const many = thick > 0.12 ? 10 : thick > 0.03 ? 6 : thick > 0.015 ? 5 : 4; const long = points.length === 2 ? 2 : points.length * (thick > 0.03 ? 5 : thick > 0.015 ? 3 : 2); const g = new THREE.TubeGeometry(curve, long, 1, many) // the thinner, the fewer corners
      const p = g.attributes.position; const round = many + 1; const mid = new THREE.Vector3(); const v = new THREE.Vector3()
      for (let i = 0; i <= long; i++) { curve.getPointAt(i / long, mid); const r = thick + (thin - thick) * i / long; for (let k = 0; k < round; k++) { v.fromBufferAttribute(p, i * round + k).sub(mid).multiplyScalar(r).add(mid); p.setXYZ(i * round + k, v.x, v.y, v.z) } }
      return this.add(g, c)
    }

    // a flat shape from its outline [[x, y], ...], `deep` thick, with a soft edge
    plate (points, deep, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, edge = 0.02) {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(...p))), { depth: deep, bevelEnabled: edge > 0, bevelSize: edge, bevelThickness: edge, bevelSegments: 2 }); g.translate(0, 0, -deep / 2)
      return this.add(g, c, x, y, z, rx, ry, rz)
    }

    star (r, c, ...at) { return this.plate(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2; const k = i % 2 ? r * 0.5 : r; return [Math.cos(a) * k, Math.sin(a) * k] }), r * 0.25, c, ...at) }
    // a lumpy stone, a cliff, a cloud of leaves: a ball pushed in and out
    rock (rx, ry, rz, c, x, y, z, { seed = 1, rough = 0.25, edged = true, fine = 2, ry: turn = 0 } = {}) {
      const g = new THREE.IcosahedronGeometry(1, fine); const p = g.attributes.position; const v = new THREE.Vector3()
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + rough * (Math.sin(v.x * 3.1 + seed * 1.7) * Math.cos(v.y * 2.7 + seed) + Math.sin(v.z * 4.3 + seed * 2.3 + v.x * 2) * 0.6) * 0.7; p.setXYZ(i, v.x * k * rx, v.y * k * ry, v.z * k * rz) }
      if (!edged) { const q = new THREE.SphereGeometry(1, 18, 12); const w = q.attributes.position; for (let i = 0; i < w.count; i++) { v.fromBufferAttribute(w, i); const k = 1 + rough * (Math.sin(v.x * 3.1 + seed * 1.7) * Math.cos(v.y * 2.7 + seed) + Math.sin(v.z * 4.3 + seed * 2.3 + v.x * 2) * 0.6) * 0.7; w.setXYZ(i, v.x * k * rx, v.y * k * ry, v.z * k * rz) } q.computeVertexNormals(); return this.add(q, c, x, y, z, 0, turn, 0) }
      return this.add(g, c, x, y, z, 0, turn, 0, { edged: true })
    }

    shade (r, x = 0, z = 0, rz = r) { return this.as('shade', () => { for (const k of [1.12, 0.96, 0.8, 0.6]) this.add(new THREE.RingGeometry(0, 1, r > 1 ? 28 : 18, r > 1 ? 6 : 1), 0xffffff, x, 0.02, z, -Math.PI / 2, 0, 0, { scale: [r * k, rz * k, 1] }) }) } // the soft shadow a thing stands in

    meshes (still = false) { // still: for the city, which keeps no corner twice (what moves is read corner by corner elsewhere)
      const all = []
      for (const kind in this.parts) {
        const parts = this.parts[kind]; if (!parts.length) continue
        const g = LIVE && still ? weld(join(parts)) : join(parts); const m = new THREE.Mesh(g, MATS[kind]); m.userData.kind = kind; if (kind === 'glass') m.renderOrder = 6; all.push(m)
      }
      return all
    }

    group () { const g = new THREE.Group(); g.add(...this.meshes()); if (this.signs.length && LIVE) g.add(...Signs.sheet(this.signs.map(([b, m]) => [b, Signs.quad(b, m)]))); return g }
  }

  const made = new Map() // the same box is asked for again and again
  function rounded (w, h, d, r) {
    const big = Math.max(w, h, d); if (big < 0.1) return new THREE.BoxGeometry(w, h, d)
    const key = [w, h, d, r].map((x) => x.toFixed(3)).join(); if (made.has(key)) return made.get(key).clone()
    const n1 = big < 0.7 || r < 0.07 ? 3 : 6; const g = new THREE.BoxGeometry(w, h, d, n1, n1, n1); const p = g.attributes.position; const n = g.attributes.normal; const v = new THREE.Vector3(); const i = new THREE.Vector3()
    const squeeze = (x, half) => { const t = Math.max(-1, Math.min(1, x / half)); const k = half - r; const a = Math.abs(t); if (n1 === 3) return Math.sign(t) * (a > 0.9 ? half : k); return Math.sign(t) * (a > 2 / 3 ? k + r * Math.min(1, (a - 2 / 3) * 3) : k * a * 1.5) }
    for (let k = 0; k < p.count; k++) {
      v.set(squeeze(p.getX(k), w / 2), squeeze(p.getY(k), h / 2), squeeze(p.getZ(k), d / 2))
      i.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z)))
      v.sub(i); if (v.lengthSq() < 1e-9) v.fromBufferAttribute(n, k); v.normalize(); n.setXYZ(k, v.x, v.y, v.z); v.multiplyScalar(r).add(i); p.setXYZ(k, v.x, v.y, v.z)
    }
    const flat = g.toNonIndexed(); if (made.size < 3000) made.set(key, flat); return flat.clone()
  }

  function join (parts) {
    const count = parts.reduce((n, p) => n + p.attributes.position.count, 0); const g = new THREE.BufferGeometry()
    const all = new Float32Array(count * 3); let at = 0; for (const p of parts) { const a = p.attributes.position.array; all.set(a, at); at += a.length } g.setAttribute('position', new THREE.BufferAttribute(all, 3))
    for (const [name, much] of [['normal', 127], ['color', 255]]) { // directions and colours need no more than a byte each; four to a corner: of three the driver would keep a second copy in its own measure
      const to = new (much > 127 ? Uint8Array : Int8Array)(count * 4); let i = 0
      for (const p of parts) {
        const { array: a, itemSize: n } = p.attributes[name]; if (n === 4) { to.set(a, i); i += a.length; continue }
        const whole = !(a instanceof Float32Array); for (let k = 0; k < a.length; k += 3, i += 4) { for (let q = 0; q < 3; q++) to[i + q] = whole ? a[k + q] : Math.round(Math.max(-1, Math.min(1, a[k + q])) * much); to[i + 3] = much }
      }
      g.setAttribute(name, new THREE.BufferAttribute(to, 4, true))
    }
    if (parts.some((p) => p.index)) { // some know their faces already (weld())
      const faces = new (count > 65535 ? Uint32Array : Uint16Array)(parts.reduce((n, p) => n + (p.index || p.attributes.position).count, 0)); let to = 0; let from = 0
      for (const p of parts) { const n = p.attributes.position.count; if (p.index) { const a = p.index.array; for (let k = 0; k < a.length; k++) faces[to++] = a[k] + from } else for (let k = 0; k < n; k++) faces[to++] = from + k; from += n }
      g.setIndex(new THREE.BufferAttribute(faces, 1))
    }
    if (parts[0].attributes.pane) { const all = new Float32Array(count * 4); let i = 0; for (const p of parts) { all.set(p.attributes.pane.array, i); i += p.attributes.pane.array.length } g.setAttribute('pane', new THREE.BufferAttribute(all, 4)) }
    return g
  }
  // Corners that are the same in every way are kept once, and the faces say which they use: a third less for the card, which holds all this
  // several times over, and less to lay on the ball. (Not for panes, whose corners each know their own room, and not in node.)
  let slots = new Int32Array(1 << 16)
  function weld (g) {
    const p = g.attributes.position.array; const n = p.length / 3; if (n < 24 || g.index || g.attributes.pane) return g
    const q = g.attributes.normal.array; const c = g.attributes.color.array; if (slots.length < n * 2) slots = new Int32Array(2 ** Math.ceil(Math.log2(n * 2))); const mask = 2 ** Math.ceil(Math.log2(n * 2)) - 1; slots.fill(-1, 0, mask + 1)
    const bits = new Int32Array(p.buffer, p.byteOffset, p.length); const way = new Int32Array(q.buffer, q.byteOffset, n); const tint = new Int32Array(c.buffer, c.byteOffset, n); const index = n > 65535 ? new Uint32Array(n) : new Uint16Array(n); const own = new Int32Array(n); let m = 0
    for (let i = 0; i < n; i++) {
      const j = i * 3; let h = Math.imul(bits[j], 73856093) ^ Math.imul(bits[j + 1], 19349663) ^ Math.imul(bits[j + 2], 83492791) ^ Math.imul(way[i], 40503) ^ Math.imul(tint[i], 2654435); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; h &= mask
      for (;;) { const k = slots[h]; if (k < 0) { slots[h] = m; own[m] = i; index[i] = m++; break } const o = own[k]; const l = o * 3; if (bits[l] === bits[j] && bits[l + 1] === bits[j + 1] && bits[l + 2] === bits[j + 2] && way[o] === way[i] && tint[o] === tint[i]) { index[i] = k; break } h = (h + 1) & mask }
    }
    if (m > n * 0.86) return g // hardly anything alike
    const P = new Float32Array(m * 3); const N = new Int8Array(m * 4); const C = new Uint8Array(m * 4); const N4 = new Int32Array(N.buffer); const C4 = new Int32Array(C.buffer); for (let i = 0; i < m; i++) { const o = own[i]; P[i * 3] = p[o * 3]; P[i * 3 + 1] = p[o * 3 + 1]; P[i * 3 + 2] = p[o * 3 + 2]; N4[i] = way[o]; C4[i] = tint[o] }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g
  }
  S.Form = Form; S.weld = weld
  S.form = (fn) => { const f = new Form(); fn(f); return f.group() } // a loose piece, to be moved by hand

  const LOW = 1.3; const follow = (h) => { const k = Math.max(0, Math.min(1, (h - 0.3) / (LOW - 0.3))); return 1 - k * k * (3 - 2 * k) }
  const spot = new THREE.Matrix4(); const LAID = {} // the same materials for what is on the ball already
  for (const k in MATS) { LAID[k] = MATS[k].clone(); if (k === 'pane') { lit(LAID[k]); if (LIVE && window.Depths) window.Depths.lit(LAID[k]) } if (k === 'room') warm(LAID[k]); if (k === 'flood') flood(LAID[k]); if ((k === 'body' || k === 'small') && LIVE && window.StreetGlow) window.StreetGlow.lit(LAID[k], S.night); LAID[k].defines = { ...LAID[k].defines, STRAIGHT: '' } }

  S.LAID = LAID // built.js
  const spread = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * i + 1) / n; const a = i * 2.39996; return new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)) })
  const PARTS = [spread(12), spread(42), spread(96)] // parts of a ball, evenly spread

  // One planet's scenery. put(dx, dz, ry, fn, {y, s}): fn(form) draws a thing standing there.
  // mover(fn(group) → tick(t, dt, night)): something alive; place it with group.position (dx, height, dz).
  // None of it is made at once: work(ms) does a little of what there is to do, always in the same
  // order, and says when all is done (worlds.js, a few milliseconds a frame; far.js, in one go).
  class Scene {
    // mid: what dx, dz are counted from (her home counts from the world's own 0, 0). ground(x, z): how
    // high it is there, where it is not even; then y only says so when it is no whole number.
    constructor (key, mid = Planet.get(key).mid) { this.o = Planet.get(key); this.mid = mid; this.taken = []; this.list = empty(); this.fine = empty() // fine: too small to be seen from another planet
      this.signs = []
      this.movers = []; this.loose = []; this.solids = []
      this.root = new THREE.Group(); this.small = new THREE.Group(); this.root.add(this.small); this.todo = []; this.now = null
    }

    later (job) { this.todo.push(job); return this } // what a job itself asks for comes right after it
    put (...what) { return this.later(() => this.lay(...what)) }
    scatter (...what) { return this.later(() => this.strew(...what)) }
    mover (make) { const inner = new THREE.Group(); this.later(() => this.live(make, inner)); return inner }
    work (ms = Infinity) {
      const end = performance.now() + ms; this.waits = false
      do {
        if (this.now) { const q = this.now.next(); if (q.done) this.now = null; else if (q.value === 'wait') { this.waits = true; return false } continue }
        const job = this.todo.shift(); if (!job) return true
        const rest = this.todo; this.todo = []; const r = job(); this.todo = this.todo.length ? this.todo.concat(rest) : rest; if (r && r.next) this.now = r
      } while (performance.now() < end)
      return false
    }

    // From now on what goes by the season or the festival is kept in meshes of its own (userData.wear)
    layered () { const d = this.dress = new Scene(this.o.key, this.mid); d.root = this.root; d.small = this.small; d.mark = {}; return this }

    lay (dx, dz, ry, fn, { y = 0, s = 1, apart = false } = {}) { // apart: a thing that is there for the season alone
      if (this.built && !this.built.has(this.key)) return this // it comes ready made (built.js)
      const f = new Form(); f.apart = !!this.dress; const asked = f.apart ? Season.asked : 0; const at = [dx, dz, ry, y, s]; this.shape(f, at, fn); if (!f.apart) { this.bring(f, at); return this }
      const whole = apart || Season.asked !== asked; const { extra } = f; if (this.onLaid) this.onLaid(whole, extra, f)
      if (whole && extra) { for (const k in extra.parts) f.parts[k].push(...extra.parts[k]); f.signs.push(...extra.signs) }
      (whole ? this.dress : this).bring(f, at); if (extra && !whole) { f.parts = extra.parts; f.signs = extra.signs; this.dress.bring(f, at) }
      return this
    }

    shape (f, [dx, dz, ry, y, s], fn) { const x = this.mid[0] + dx; const z = this.mid[1] + dz; const lies = this.ground && Number.isInteger(y) ? this.ground(x, z) : 0; f.at(x, lies || 64 + y, z, ry, s, fn) }
    bring (f, [dx, dz, ry, y, s]) {
      const x = this.mid[0] + dx; const z = this.mid[1] + dz; let wide = 0; let tall = 0; const done = []
      const lies = this.ground && Number.isInteger(y) ? this.ground(x, z) : 0; if (lies) y = lies - 64 // on a planet with hills and a shore: wherever the ground really is
      Planet.frame(x, 64 + y, z, spot)
      for (const m of f.meshes(true)) { // laid on the ball here and now; the light goes on falling as if it stood on top
        const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) { wide = Math.max(wide, Math.hypot(p.getX(i) - x, p.getZ(i) - z)); if (m.userData.kind !== 'shade') tall = Math.max(tall, p.getY(i) - 64 - y) }
        this.bed(p, x, y, z, lies); p.applyMatrix4(spot); done.push(m)
      }
      if (LIVE) for (const [b, m] of f.signs) { const g = Signs.quad(b, m); const p = g.attributes.position; this.bed(p, x, y, z, lies); p.applyMatrix4(spot); this.signs.push([b, g]) }
      const list = wide < 1.3 ? this.fine : this.list; for (const m of done) list[m.userData.kind === 'body' && wide < 0.5 && tall < 0.75 ? 'small' : m.userData.kind].push(m.geometry)
      this.taken.push({ v: this.way(dx, dz), r: Math.min(wide, 6) })
    }

    // The ground falls away from under whatever is flat below: what is near the ground follows it
    // down, more the lower it is, so that nothing hovers at its edges and all above stands straight.
    bed (p, x, y, z, lies = 0) {
      const R = this.o.r + 1 + y; const flat = this.o.upright.some(([x0, z0, x1, z1]) => x > x0 - 3 && x < x1 + 3 && z > z0 - 3 && z < z1 + 3) // near these the ground is not round
      const a = p.array; const top = 64 + y; let back = null; const v = new THREE.Vector3(); if (flat) back = new THREE.Matrix4().copy(spot).invert()
      for (let i = 0; i < a.length; i += 3) {
        const h = a[i + 1] - top; if (h > LOW) continue
        const dx = a[i] - x; const dz = a[i + 2] - z; const drop = flat ? top - Planet.bend(v.set(a[i], top, a[i + 2])).applyMatrix4(back).y : R - Math.sqrt(Math.max(0, R * R - dx * dx - dz * dz))
        a[i + 1] -= (drop + (lies ? lies - this.ground(a[i], a[i + 2]) : 0)) * follow(h)
      }
    }

    // Which way a spot lies from the middle of the ball, and back.
    way (dx, dz) { const x = this.mid[0] + dx - this.o.mid[0]; const z = this.mid[1] + dz - this.o.mid[1]; const far = Math.hypot(x, z); const a = far / this.o.r; const k = far > 1e-6 ? Math.sin(a) / far : 0; return new THREE.Vector3(x * k, Math.cos(a), z * k) }
    spot (v) { const a = Math.acos(Math.max(-1, Math.min(1, v.y))) * this.o.r; const k = a / (Math.hypot(v.x, v.z) || 1); return [v.x * k + this.o.mid[0] - this.mid[0], v.z * k + this.o.mid[1] - this.mid[1]] }

    settle (g) { // the same for the still parts of something alive
      const R = this.o.r + 1
      for (const c of g.children) if (c.position.lengthSq() + Math.abs(c.rotation.x) + Math.abs(c.rotation.y) + Math.abs(c.rotation.z) < 1e-9) for (const m of [c, ...c.children]) {
        if (!m.geometry || m.position.lengthSq() > 0) continue
        const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const h = p.getY(i); if (h < LOW) p.setY(i, h - (R - Math.sqrt(Math.max(0, R * R - p.getX(i) ** 2 - p.getZ(i) ** 2))) * follow(h)) }
      }
    }

    // Fills what is still empty, all round the ball: each thing goes where it is furthest from the
    // others. things: [{ r: how wide, n: how many, draw: (f, random, i) | move: (g, random, i) → tick,
    // s: [smallest, largest], y, solid: how high it stops people, where: (dx, dz, far) → may it be there }]
    // front: [[x, z, ry, s], ...] puts copies exactly there (from the planet's middle), back: the same, counted from the
    // point furthest away. These come first; n is then how many more are strewn (0 when it is left out).
    * strew (things, { seed = 1, free = () => true } = {}) {
      const random = S.random(seed); const R = this.o.r; const big = this.taken.filter((q) => q.r > 1.4)
      const set = (thing, i, v, dx, dz, r, s, ry) => {
        const mark = this.taken.length
        if (thing.move) this.live((g) => { g.position.set(dx, thing.y || 0, dz); g.rotation.y = ry; g.scale.setScalar(s); const tick = thing.move(g, random, i); this.settle(g); return tick }); else this.lay(dx, dz, ry, (f) => thing.draw(f, random, i), { y: thing.y || 0, s, apart: !!thing.apart })
        this.taken.length = mark; const own = { v, r, thing }; this.taken.push(own); if (r > 1.4) big.push(own)
        if (thing.solid) this.solids.push([Math.round(dx * 10) / 10, Math.round(dz * 10) / 10, Math.round(r * 8) / 10, Math.ceil(thing.solid * s)])
      }
      const fixed = (thing) => (thing.front || []).map((q) => [q, q[0], q[1]]).concat((thing.back || []).map((q) => { const l = Math.hypot(q[0], q[1]) || 1e-3; const k = (Math.PI * R - l) / l; return [q, q[0] * k, q[1] * k] }))
      const jobs = things.flatMap((thing, t) => fixed(thing).map(([q, dx, dz], i) => ({ thing, i, q, dx, dz, key: t + '.' + i })))
      for (const { thing, i, q, dx, dz, key } of this.order ? this.order.run(jobs, this) : jobs) { this.key = key; set(thing, i, this.way(dx, dz), dx, dz, thing.r * (q[3] || 1), q[3] || 1, q[2] || 0); if (this.order) this.order.done(); yield } // order: near_first.js
      for (const thing of things) for (let j = 0, had = fixed(thing).length; j < (thing.n === undefined ? (had ? 0 : 1) : thing.n); j++) {
        const i = had + j
        const s = thing.s ? thing.s[0] + (thing.s[1] - thing.s[0]) * random() : 1; const r = thing.r * s; let best = null; let most = -1; const same = big.concat(this.taken.filter((q) => q.thing === thing))
        for (let n = 0; n < (r > 1.4 ? 260 : 50); n++) {
          const y = 1 - 2 * random(); const a = random() * Math.PI * 2; const v = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); const [dx, dz] = this.spot(v); const far = Math.acos(y) * R
          if (!free(dx, dz, far, r) || (thing.where && !thing.where(dx, dz, far)) || this.taken.some((q) => v.angleTo(q.v) * R < q.r + r + 0.15)) continue
          const room = same.reduce((k, q) => Math.min(k, v.angleTo(q.v) * R - q.r), 99); if (room > most) { most = room; best = { v, dx, dz } }
        }
        if (!best) continue
        const ry = thing.face === undefined ? random() * Math.PI * 2 : thing.face; set(thing, i, best.v, best.dx, best.dz, r, s, ry); yield
      }
    }

    free (o) { this.root.add(o); this.loose.push(o); return this } // what knows its own place on the ball, all of it at once: o.updateTime() (tokyo_bustle.js)
    live (make, inner = new THREE.Group()) { const g = new THREE.Group(); g.add(inner); const tick = make(inner); S.carry(g); this.root.add(g); this.movers.push({ g, inner, tick }); inner.updateMatrix() }
    // Everything that stands still becomes a few big meshes, one for each part of the ball, so that what lies beyond the
    // horizon need not be drawn; whatever has more than `few` corners. Once with the graphics card they are not kept here as well.
    finish (few = 0) {
      const parts = this.merge(few); while (!parts.next().done) {}
      return this.root
    }

    * merge (few = 0) {
      for (const [lists, to] of [[this.list, this.root], [this.fine, this.small]]) for (const kind in lists) {
        if (!lists[kind].length) continue; const parts = PARTS[this.o.r > 50 ? (!this.mark && /body|small|pane/.test(kind) ? 2 : 1) : kind === 'body' && this.o.r > 26 ? 1 : 0]; const some = parts.map(() => []); const left = []
        let scanned = 0
        for (const g of lists[kind]) {
          if (++scanned % 256 === 0) yield
          if (g.userData.parts !== parts) {
            const v = this.up(g); let best = 0; let most = -2
            for (let i = 0; i < parts.length; i++) { const d = parts[i].dot(v); if (d > most) { most = d; best = i } }
            g.userData.parts = parts; g.userData.part = best
          }
          some[g.userData.part].push(g)
        }
        if (this.stop) some.sort((a, b) => this.distance(a[0]) - this.distance(b[0]))
        for (const all of some) {
          if (!all.length) continue; if (few && all.reduce((n, p) => n + p.attributes.position.count, 0) < few) { left.push(...all); continue }
          const m = new THREE.Mesh(join(all), LAID[kind]); m.userData.what = kind; if (this.mark) m.userData.wear = this.mark; if (kind === 'glass') m.renderOrder = 6; yield; yield * this.reach(m); to.add(m); for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) if (a) a.onUpload(function () { this.array = null }); yield m
        }
        lists[kind] = left
      }
      if (!few && this.signs.length) { const boards = yield * Signs.pages(this.signs, true, this.berth); if (this.mark) for (const m of boards) m.userData.wear = this.mark; this.root.add(...boards); this.signs = [] }
      if (this.dress) { this.dress.berth = this.berth; this.dress.stop = this.stop; yield * this.dress.merge(few) }
      return this.root
    }

    distance (g) { return g ? this.up(g).distanceToSquared(this.stop) : Infinity }
    up (g) { if (g.userData.up) return g.userData.up; const a = g.attributes.position.array; const k = Math.floor(a.length / 6) * 3; const [x, y, z] = this.o.space; return (g.userData.up = new THREE.Vector3(a[k] - x, a[k + 1] - y, a[k + 2] - z).normalize()) } // over which spot it stands, more or less
    // m.userData.lies: [over which spot, from how far round the ball one can see some of it]
    * reach (m) {
      m.geometry.computeBoundingSphere(); const a = m.geometry.attributes.position.array; const [x, y, z] = this.o.space; const v = m.geometry.boundingSphere.center.clone().sub(Scene.v.set(x, y, z)).normalize(); let far = 0; let side = 2; let high = 0
      for (let i = 0; i < a.length; i += 3) { if (i % 24576 === 0) yield; const p = a[i] - x; const q = a[i + 1] - y; const r = a[i + 2] - z; const l = Math.sqrt(p * p + q * q + r * r); const c = (p * v.x + q * v.y + r * v.z) / l; if (c >= side && l <= high) continue; const d = Math.acos(Math.max(-1, Math.min(1, c))) + Math.acos(Math.min(1, this.o.r / l)); if (d > far) { far = d; side = c; high = l } } // neither further out nor higher than the furthest so far: no need to work it out
      m.userData.lies = [v, far]
    }

    seen (camera, near) { // draws only what can be seen from there (sight.js)
      window.Sight.take(camera, this.o, this.o.key === 'home')
      const [x, y, z] = this.o.space; const v = Scene.v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const r = this.o.r + 13; const wide = Math.tan(camera.fov * Math.PI / 360) * Math.max(1, camera.aspect); const deep = Math.max(0, -v.z)
      this.root.visible = v.z < r && Math.abs(v.x) < deep * wide * 1.05 + r * Math.sqrt(1 + wide * wide) && Math.abs(v.y) < deep * wide * 1.05 + r * Math.sqrt(1 + wide * wide); this.small.visible = near || v.length() < r + 40; if (!this.root.visible) return
      const eye = Scene.v.setFromMatrixPosition(camera.matrixWorld).sub(Scene.w.set(x, y, z)); const own = Math.acos(Math.min(1, this.o.r / eye.length())); eye.normalize(); const co = Math.cos(own); const so = Math.sin(own)
      for (const list of [this.root.children, this.small.children]) for (const m of list) if (m.userData.lies) { const { center, radius } = m.geometry.boundingSphere; const l = m.userData.lies; if (l.length < 4) l[2] = Math.cos(l[1]), l[3] = Math.sin(l[1]); m.visible = (own + l[1] >= Math.PI || eye.dot(l[0]) > co * l[2] - so * l[3]) && window.Sight.ball(center, radius + 1); m.userData.near = center.distanceTo(window.Sight.eye) - radius }
      const turn = this.turn = (this.turn || 0) + 1; this.movers.forEach((m, i) => {
        const { g, inner } = m; const p = inner.position; g.visible = eye.angleTo(this.way(p.x, p.z)) < own + 0.8; if (!g.visible || window.Sight.all) return
        if (m.far === undefined || (turn + i) % 16 === 0) m.far = window.Sight.reach(g, p)
        g.visible = m.far === Infinity || window.Sight.ball(Scene.w.copy(p).applyMatrix4(g.userData.carry), m.far + 4)
      })
    }

    stir () { for (const o of this.loose) o.updateTime(Date.now(), window.Sight) }
    tick (t, dt, night) {
      this.stir()
      for (const m of this.movers) { if (m.tick) m.tick(t, dt, night); const p = m.inner.position; if (m.atX !== p.x || m.atZ !== p.z) { m.atX = p.x; m.atZ = p.z; S.move(m.g, this.mid[0] + p.x, 64, this.mid[1] + p.z, this.mid) } }
    }
  }
  Scene.v = new THREE.Vector3(); Scene.w = new THREE.Vector3(); S.Scene = Scene

  // ----- carried whole: people, animals, whatever moves -----
  // carry(object): from now on its place on the ball is what move() says, for all of it at once.
  S.carry = (o) => {
    const m = o.userData.carry = o.userData.carry || new THREE.Matrix4()
    const own = new Map() // what shares a material goes on sharing one
    o.traverse((c) => {
      if (!c.material || (c.material.defines && 'CARRIED' in c.material.defines)) return
      if (!own.has(c.material)) own.set(c.material, Planet.carried(c.material, m)); c.material = own.get(c.material)
    })
    return o
  }
  const inner = new THREE.Matrix4()
  // mid: its children are at dx, dy, dz from there, as a Scene's movers are.
  S.move = (o, x, y, z, mid = null) => {
    Planet.frame(x, y, z, o.userData.carry)
    if (mid) { o.userData.carry.multiply(inner.makeTranslation(mid[0], 64, mid[1])) }
  }
  return S
})()
window.Shapes = Shapes
