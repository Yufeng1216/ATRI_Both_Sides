// How ほしわたり looks: three white cars with a night-blue belt and a thread of gold, a long flat nose at both ends, 2+1 seats
// that turn over at the end of the line; its rails are light, seen only close to a station or to a train, and dust of stars
// goes past the windows. Everything lies where shinkansen.js says, out in the world itself (x + Planet.SKY).
/* global THREE, Planet, Shapes, Shinkansen */
'use strict'
const Bullet = (() => {
  const B = {}; const S = Shinkansen; const { PI, sin, cos, min, max } = Math; const both = [1, -1]; const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)); const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const WHITE = [0xcfd6e2, 0xffffff]; const NAVY = [0x1c2a58, 0x37509a]; const GOLD = 0xe8b84a; const DARK = [0x1a2030, 0x3a4660]; const CREAM = [0xe9e2d4, 0xfffaf0]; const WOOD = [0xb98c5c, 0xe0b888]; const F = S.FLOOR; const HALF = 2.8; const LONG = 2.5 // half a car; how long the nose is
  const SILL = 1.72; const HEAD = 2.52
  // half of the cut through a car: [height, half width], from below the floor up to the middle of the roof
  const CUT = [[0.34, 0.98], [0.42, 1.14], [0.62, 1.23], [0.86, 1.265], [1.2, 1.28], [1.34, 1.28], [1.6, 1.275], [SILL, 1.27], [2.1, 1.245], [HEAD, 1.185], [2.76, 1.1], [2.98, 0.9], [3.12, 0.62], [3.19, 0.3], [3.21, 0]]
  function skin (f, xs, at, color, inside = false) { // sheets of four corners each, sorted by colour; color(x, height in the cut) or null: a hole
    const sorts = new Map()
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < CUT.length; j++) for (const k of both) {
      const c = color((xs[i] + xs[i + 1]) / 2, (CUT[j][0] + CUT[j + 1][0]) / 2, k); if (c === null) continue
      const q = [at(xs[i], j, k), at(xs[i + 1], j, k), at(xs[i + 1], j + 1, k), at(xs[i], j + 1, k)]; const g = sorts.get(c) || sorts.set(c, []).get(c); const turn = (k > 0) !== inside; g.push(...(turn ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]))
    }
    for (const [c, points] of sorts) { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(points.length / 3 * 2 * 3), 2)); g.computeVertexNormals(); f.add(g, c); g = null }
  }
  const window4 = (x) => S.ROWS.some((r) => Math.abs(x - r) < 0.4); const DOOR = [S.DOOR - 0.31, S.DOOR + 0.31]
  function shell (f) {
    const xs = [...new Set([-HALF, HALF, ...DOOR, ...S.ROWS.flatMap((r) => [r - 0.4, r + 0.4])])].sort((a, b) => a - b); const hole = (x, y) => (x > DOOR[0] && x < DOOR[1] ? y > 0.86 && y < 2.76 : y > SILL && y < HEAD && window4(x))
    skin(f, xs, (x, j, k) => [x, CUT[j][0], k * CUT[j][1]], (x, y) => (hole(x, y) ? null : y > 1.34 && y < HEAD ? NAVY : WHITE)); f.shade(0)
    skin(f, xs, (x, j, k) => [x, j < 3 ? F - 0.02 : CUT[j][0] - (j > 10 ? 0.09 : 0), k * max(0, CUT[j][1] - 0.075)], (x, y) => (y < 0.86 || hole(x, y) ? null : y > SILL && y < HEAD ? WOOD : CREAM), true)
    for (const k of both) { f.box(2 * HALF, 0.03, 0.02, GOLD, 0, 1.3, k * 1.283); for (const r of S.ROWS) { f.box(0.86, 0.045, 0.13, CREAM, r, SILL, k * 1.235); f.box(0.86, 0.04, 0.12, CREAM, r, HEAD, k * 1.155); for (const u of both) f.box(0.035, HEAD - SILL, 0.1, CREAM, r + u * 0.41, (HEAD + SILL) / 2, k * 1.2, k * 0.1) } for (const x of DOOR) f.box(0.035, 1.92, 0.11, WHITE, x, 1.8, k * 1.225); f.box(0.62, 0.05, 0.24, [0x8a93a0, 0xc8d0d8], S.DOOR, F - 0.03, k * 1.22) }
    // the floor and its carpet, racks, lamps, wheels; the walls at both ends with the way through
    f.box(2 * HALF, 0.06, 2.42, [0x7a6a5c, 0xb09c88], 0, F - 0.03, 0); f.box(2 * HALF - 0.1, 0.012, 0.42, [0x2c3a68, 0x5468a4], 0, F + 0.004, -0.23); for (const s of row(9, (i) => i)) f.add(new THREE.CircleGeometry(0.05, 5), GOLD, -2.2 + s * 0.55, F + 0.012, -0.23 + (s % 2 ? 0.1 : -0.1), -PI / 2)
    for (const k of both) { f.box(4.4, 0.03, 0.3, WOOD, -0.25, 2.6, k * 0.98); f.box(4.4, 0.05, 0.025, GOLD, -0.25, 2.63, k * 0.83); for (const x of [-1.9, 1.1]) f.soft(0.5, 0.2, 0.24, 0.05, [[0x8a4a3a, 0xc87a5a], [0x3a6a6a, 0x7ab0a8]][k > 0 ? 0 : 1], x, 2.72, k * 0.97); f.as('glow', () => f.box(4.9, 0.03, 0.1, 0xfff4dc, 0, 2.965, k * 0.52)) }
    f.box(5.2, 0.4, 1.5, DARK, 0, 0.44, 0); for (const u of both) for (const s of both) f.rod(0.27, 0.27, 1.5, DARK, u * 1.7 + s * 0.42, 0.42, 0, PI / 2)
    for (const u of both) { for (const k of both) f.box(0.06, 2.14, 0.72, CREAM, u * (HALF - 0.03), F + 1.05, k * 0.8); f.box(0.06, 0.3, 0.9, CREAM, u * (HALF - 0.03), 2.84, 0) }
  }
  const link = (f, u) => { for (const [w, h, y, z] of [[1.1, 0.12, 2.78, 0], [1.1, 0.1, 0.82, 0]]) f.box(0.14, h, w, DARK, u * (HALF + 0.03), y, z); for (const k of both) f.box(0.14, 2, 0.12, DARK, u * (HALF + 0.03), 1.8, k * 0.52) } // the bellows
  function nose (f, u) { // u 1: at the end towards Kyoto
    const n = 14; const xs = row(n + 1, (i) => i / n); const high = (t) => 1 - 0.78 * Math.pow(smooth(0, 1.02, t), 0.92); const wide = (t) => 1 - 0.5 * t ** 2.6; const point = (t, j, k) => [u * (HALF - 0.01 + LONG * t), 0.34 + (CUT[j][0] - 0.34) * high(t), k * CUT[j][1] * wide(t) * (1 - 0.18 * t * j / 14)]
    skin(f, xs, (t, j, k) => point(t, j, k), (t, y) => (t > 0.2 && t < 0.48 && y > 2.5 ? DARK : y > 1.34 && y < HEAD && t < 0.72 - (y - 1.34) * 0.45 ? NAVY : WHITE), u < 0)
    const end = CUT.map((_, j) => point(1, j, 1)); f.add(new THREE.SphereGeometry(1, 16, 10), WHITE, u * (HALF + LONG - 0.02), 0.34 + 0.32, 0, 0, 0, 0, { scale: [0.16, 0.34, end[4][2]] }); for (const k of both) { const p = point(0.42, 5, k); f.tube(row(8, (i) => { const q = point(i / 7 * 0.96, 4, k); return [q[0], q[1] + 0.03, q[2] + k * 0.006] }), 0.013, GOLD); void p }
    f.box(1.4, 0.16, 1.5, DARK, u * (HALF + 0.7), 0.32, 0)
  }
  const eyes = (f, u, tint) => f.as('glow', () => { for (const k of both) f.egg(0.2, 0.05, 0.1, tint, u * (HALF + LONG * 0.8), 0.98, k * 0.6, 0, u * k * -0.35, u * -0.34) })
  const chair = (f, zs) => { // looking to +x, turning round its own middle
    f.rod(0.12, 0.16, 0.24, DARK, 0, 0.12, 0); for (const z of zs) { f.soft(0.44, 0.13, 0.42, 0.05, [0x2f4a86, 0x6f8fcc], 0.02, 0.38, z); f.at(-0.21, 0.42, z, () => { f.turn(0, 0, 0, 0, 0, 0.13, 1, () => { f.soft(0.12, 0.78, 0.42, 0.05, [0x2f4a86, 0x6f8fcc], 0, 0.36, 0); f.soft(0.13, 0.17, 0.36, 0.04, CREAM, 0.012, 0.64, 0); f.box(0.02, 0.22, 0.34, WOOD, -0.068, 0.28, 0) }) }) }
    const e = zs.length > 1 ? 0.48 : 0.245; for (const z of zs.length > 1 ? [-e, 0, e] : [-e, e]) f.soft(0.4, 0.05, 0.055, 0.02, WOOD, 0.02, 0.62, z)
  }
  const leaf = (f) => { f.box(0.6, 1.88, 0.05, WHITE, 0, 1.8, 0); f.box(0.6, 0.86, 0.055, NAVY, 0, 1.92, 0); f.box(0.6, 0.03, 0.06, GOLD, 0, 1.3, 0); f.box(0.3, 0.62, 0.06, [0x6f8fb0, 0xbcd8ee], 0, 2.06, 0) }

  // ----- what is written over the doors at the ends -----
  function board () { const c = document.createElement('canvas'); c.width = 768; c.height = 72; const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding; return { c, map, was: '' } }
  function write (b, text) { if (b.was === text) return; b.was = text; const g = b.c.getContext('2d'); g.fillStyle = '#141a2c'; g.fillRect(0, 0, 768, 72); g.fillStyle = '#ffd98a'; g.textAlign = 'center'; g.textBaseline = 'middle'; let n = 40; do g.font = `600 ${n}px "Yu Gothic UI","Noto Sans JP",sans-serif`; while (g.measureText(text).width > 744 && n-- > 18); g.fillText(text, 384, 38); b.map.needsUpdate = true }

  // ----- the way of light and the dust of stars -----
  const HAZE = 'uniform vec4 where[4];' // the stations and the trains: x: how far along, y: up to where it is bright, z: till where it is seen, w: how much
  function light () {
    const { from, to } = S.line(); const [a, b] = [from + 7, to - 7]; const n = Math.round((b - a) / 0.8); const p = []; const u = []; const ix = []
    for (const k of both) { const base = p.length / 3; for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n; const q = S.on(s, k * S.aside(s)); for (const e of both) { p.push(...q.pos.map((v, j) => v + q.right[j] * e * 0.95 + q.up[j] * 0.13)); u.push(e, s) } if (i < n) { const c = base + i * 2; ix.push(c, c + 1, c + 2, c + 1, c + 3, c + 2) } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix)
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: B.uniforms, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: HAZE + `varying vec2 v; uniform float t; void main(){ float a = 0.; for (int i = 0; i < 4; i++) { float d = abs(v.y - where[i].x); a = max(a, where[i].w * (1. - smoothstep(where[i].y, where[i].z, d))); }
        float x = abs(v.x); float w = fwidth(v.x) + .03; float rail = 1. - smoothstep(.03, .03 + w, abs(x - .65)); float f = fract(v.y * 1.25); float tie = smoothstep(.3, .36, f) * (1. - smoothstep(.6, .66, f)) * (1. - smoothstep(.8, .95, x)); float run = .75 + .25 * sin(v.y * .7 - t * 5.);
        a *= rail * run + tie * .28 + .1 * (1. - x); if (a < .004) discard; gl_FragColor = vec4(mix(vec3(.55, .72, 1.), vec3(1., .9, .68), rail), a); }` })); m.frustumCulled = false; m.renderOrder = 7; return m
  }
  function dust () {
    const { from, to } = S.line(); let n = 7; const random = () => ((n = (n * 16807) % 2147483647) / 2147483647); const p = []; const c = []
    for (let i = 0; i < 2600; i++) { const s = from + 40 + (to - from - 80) * random(); const a = random() * 2 * PI; const r = 5.5 + 60 * random() ** 1.6; const q = S.on(s); p.push(...q.pos.map((v, j) => v + q.right[j] * cos(a) * r + q.up[j] * sin(a) * r)); c.push(random(), random()) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(c, 2))
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: B.uniforms, vertexShader: 'varying vec3 k; uniform float dark, size, t; void main(){ vec4 q = viewMatrix * vec4(position, 1.); float d = -q.z; gl_Position = projectionMatrix * q; gl_PointSize = size * clamp(26. / max(d, 1.), .9, 4.) * (.6 + uv.x); float a = dark * (1. - smoothstep(60., 120., d)) * (.65 + .35 * sin(t * (1. + uv.y * 2.) + uv.x * 40.)); k = mix(vec3(1., .86, .7), vec3(.72, .84, 1.), uv.y) * a; }', fragmentShader: 'varying vec3 k; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(k * (1. - smoothstep(.12, .5, r)), 1.); }' })); m.frustumCulled = false; m.renderOrder = 7; return m
  }

  // ----- in the window -----
  let trains = null; let way; let stars
  function build (scene) {
    B.uniforms = { t: { value: 0 }, dark: { value: 0 }, size: { value: 1 }, where: { value: row(4, () => new THREE.Vector4(0, 0, 1, 0)) } }; scene.add(way = light()); scene.add(stars = dust())
    const body = [0, 1, 2].map((i) => Shapes.form((f) => { f.shade(1.1, 0, 0, 2.8); shell(f); if (i !== 0) link(f, 1); if (i !== 2) link(f, -1); if (i === 0) nose(f, 1); if (i === 2) nose(f, -1) })); const [two, one, door] = [(f) => chair(f, [-0.24, 0.24]), (f) => chair(f, [0]), leaf].map((fn) => Shapes.form(fn)); const lamps = [1, -1].map((u) => [0xfff6d0, 0xff3a30].map((c) => Shapes.form((f) => eyes(f, u, c))))
    trains = [0, 1].map(() => { const text = board(); const plate = new THREE.MeshBasicMaterial({ map: text.map }); return { text, cars: [0, 1, 2].map((i) => {
      const g = new THREE.Group(); g.add(body[i].clone()); const c = { g, chairs: [], doors: [], lamps: [] }; for (const x of S.ROWS) for (const [z, form] of [[0.48, two], [-0.7, one]]) { const m = form.clone(); m.position.set(x, F, z); g.add(m); c.chairs.push(m) }
      for (const k of both) { const m = door.clone(); m.position.set(S.DOOR, 0, k * 1.235); m.rotation.y = k > 0 ? 0 : PI; g.add(m); c.doors.push([m, k]) }
      for (const u of both) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.16), plate); m.position.set(u * (HALF - 0.075), 2.8, 0); m.rotation.y = -u * PI / 2; g.add(m) }
      if (i !== 1) { const u = i === 0 ? 1 : -1; c.lamps = lamps[i === 0 ? 0 : 1].map((m) => { const q = m.clone(); g.add(q); return q }); c.u = u } scene.add(g); return c
    }) } })
  }
  const X = new THREE.Vector3(); const Y = new THREE.Vector3(); const eye = new THREE.Vector3()
  const code = (who) => { const m = who.placed && /shin(\d+)/.exec(who.pose || ''); return m ? +m[1] : -1 }
  // Before anything is drawn: whoever sits in it is taken along (people.js: riding); up: which way is up there.
  B.hold = (all) => { const now = Date.now(); for (const who of all) { const n = code(who); if (n < 0) { if (who.riding && who.riding.rail) who.riding = null; continue } const s = S.seat(now, 0, n); const up = new THREE.Vector3(...s.up); who.riding = { rail: 1 + Math.floor(n / 36), pose: who.pose, up, turn: new THREE.Quaternion(...s.turn), pos: new THREE.Vector3(...s.world).add(X.set(Planet.SKY, 0, 0)) } } }
  // The two planets of the line never see one another. Aboard, the one left behind goes, the other comes only when it is near:
  // for ink.js, how much there is to be seen of each ({ shape: how far it is only a disc, seen }), or null when nobody rides.
  B.view = (key, camera) => { const o = Planet.get(key); const d = eye.set(...o.space).distanceTo(camera) - o.r; return { shape: smooth(26, 66, d), seen: 1 - smooth(66, 128, d) } }
  B.wants = (all) => { const list = []; for (const who of all) if (who.riding && who.riding.rail) { const t = S.at(Date.now(), who.riding.rail - 1); list.push(t.to, t.from) } return list }
  B.dark = 0
  B.tick = (scene, t, camera, own, night) => {
    if (!trains) build(scene); const now = Date.now(); const { from, to } = S.line(); const w = B.uniforms.where.value; B.uniforms.t.value = t % 1000; B.uniforms.size.value = devicePixelRatio
    w[0].set(from, 24, 44, 0.3 + 0.7 * night); w[1].set(to, 24, 44, 0.3 + 0.7 * night); B.dark = own ? S.space(S.at(now, own - 1).s) : 0; B.uniforms.dark.value = B.dark; stars.visible = B.dark > 0.01
    trains.forEach((train, n) => {
      const at = S.at(now, n); const m = S.car(now, n, 1); const mid = eye.set(...m.pos).clone(); const d = mid.distanceTo(camera); const big = own === n + 1 ? 1 : 1 - smooth(95, 165, d); const far = Math.min(at.k, 1 - at.k) > 0 ? 1 : 0
      w[2 + n].set(at.s, 15, 46, big * smooth(from + 8, from + 26, at.s) * (1 - smooth(to - 26, to - 8, at.s)) * (0.45 + 0.55 * max(night, B.dark, 0.3 * far))); if (d < 60) write(train.text, S.says(now, n))
      train.cars.forEach((c, i) => {
        c.g.visible = big > 0.01; if (!c.g.visible) return; const q = i === 1 ? m : S.car(now, n, i); c.g.position.set(...q.pos).sub(mid).multiplyScalar(big).add(mid); c.g.position.x += Planet.SKY; c.g.quaternion.set(...S.quat(q.dir, q.up, q.right)); c.g.scale.setScalar(big)
        const close = d < 42; for (const s of c.chairs) { s.visible = close; s.rotation.y = PI * (1 - at.seats) } const side = at.city === 'tokyo' ? -1 : 1; for (const [leaf0, k] of c.doors) { const o = k === side ? at.open : 0; leaf0.position.x = S.DOOR - 0.62 * smooth(0.25, 1, o); leaf0.position.z = k * (1.235 + 0.085 * smooth(0, 0.3, o)) }
        c.lamps.forEach((l, red) => { l.visible = ((at.seats > 0.5 ? 1 : -1) === c.u) !== !!red }); c.g.updateMatrixWorld(true)
      })
    }); Y.set(0, 1, 0)
  }
  return B
})()
window.Bullet = Bullet
