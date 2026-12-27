// How ほしわたり moves: three white cars with a night-blue belt and a thread of gold, a long nose at both ends, 2+1 seats
// that turn over at the end of the line (what they are built of: bullet_model.js; who rides in them: bullet_folk.js); its rails are light, seen only close to a station or to a train, and dust of stars
// goes past the windows. Everything lies where shinkansen.js says, out in the world itself (x + Planet.SKY).
/* global BulletFolk, BulletModel, THREE, Planet, Shapes, Shinkansen */
'use strict'
const Bullet = (() => {
  const B = {}; const S = Shinkansen; const { PI, sin, cos, min, max } = Math; const both = [1, -1]; const row = (n, f) => Array.from({ length: n }, (_, i) => f(i)); const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const M = BulletModel; const HALF = M.HALF; const F = S.FLOOR

  // ----- what is written over the doors at the ends -----
  function board () { const c = document.createElement('canvas'); c.width = 768; c.height = 72; const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding; return { c, map, was: '' } }
  function write (b, text) { if (b.was === text) return; b.was = text; const g = b.c.getContext('2d'); g.fillStyle = '#141a2c'; g.fillRect(0, 0, 768, 72); g.fillStyle = '#ffd98a'; g.textAlign = 'center'; g.textBaseline = 'middle'; let n = 40; do g.font = `600 ${n}px "Yu Gothic UI","Noto Sans JP",sans-serif`; while (g.measureText(text).width > 744 && n-- > 18); g.fillText(text, 384, 38); b.map.needsUpdate = true }

  // on its sides: the name with a star, where it goes in little lamps, the number of the car
  function label () {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; const font = (n, w = 700) => `${w} ${n}px "Yu Gothic UI","Noto Sans JP",sans-serif`
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f0c870'; g.strokeStyle = '#f0c870'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8 - PI / 2; const r = i % 2 ? 11 : i % 4 ? 26 : 46; g[i ? 'lineTo' : 'moveTo'](128 + r * cos(a), 62 + r * sin(a)) } g.closePath(); g.fill(); g.lineWidth = 5; g.beginPath(); g.ellipse(128, 66, 104, 30, -0.22, 0.35, 2.75); g.stroke()
    g.fillStyle = '#ffffff'; g.font = font(44); g.fillText('ほしわたり', 128, 150); g.font = font(19, 600); g.fillStyle = '#c4d2f4'; g.fillText('H O S H I W A T A R I', 128, 190); g.fillStyle = '#1b2c66'; for (const i of [0, 1, 2]) { g.font = font(66); g.fillText(String(i + 1), 256 + 42.7 + i * 85.3, 246) }
    const b = { c, map, was: '' }; return b
  }
  function goes (b, to) { if (b.was === to) return; b.was = to; const g = b.c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.clearRect(256, 0, 256, 113); g.fillStyle = '#10131c'; g.fillRect(258, 4, 252, 104); g.font = '700 44px "Yu Gothic UI","Noto Sans JP",sans-serif'; g.fillStyle = '#ffb648'; g.fillText(to === 'kyoto' ? '京都 ゆき' : '東京 ゆき', 384, 58); b.map.needsUpdate = true }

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
    const body = [0, 1, 2].map((i) => M.body(i)); const [two, one, door] = [(f, coat) => M.chair(f, coat, [-0.24, 0.24]), (f, coat) => M.chair(f, coat, [0]), M.leaf].map((fn, i) => M.part(fn, i === 2 ? 'skin' : 'cabin')); const lamps = [1, -1].map((u) => [0xfff6e0, 0xff3a30].map((c, red) => Shapes.form((f) => M.eyes(f, u, c, !red))))
    const words = [0, 1, 2].map((i) => M.decal([[-2.42, 1.93, 0.56, 0.35, 0, 0.5, 0.5, 1], [2.36, 2.66, 0.5, 0.115, 0.5, 0.78, 1, 1], [1.02 + 0.06, 1.05, 0.2, 0.2, 0.5 + i / 6, 0.3, 0.5 + (i + 1) / 6, 0.7]]))
    trains = [0, 1].map(() => { const text = board(); const plate = new THREE.MeshBasicMaterial({ map: text.map }); const side = label(); const paper = new THREE.MeshBasicMaterial({ map: side.map, transparent: true, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, polygonOffset: true, polygonOffsetFactor: -2 }); return { text, side, paper, cars: [0, 1, 2].map((i) => {
      const g = new THREE.Group(); g.add(body[i].clone()); const w = new THREE.Mesh(words[i], paper); w.userData.kind = 'small'; g.add(w); const c = { g, chairs: [], doors: [], lamps: [] }; for (const x of S.ROWS) for (const [z, form] of [[0.48, two], [-0.7, one]]) { const m = form.clone(); m.position.set(x, F, z); g.add(m); c.chairs.push(m) }
      for (const k of both) { const m = door.clone(); m.position.set(S.DOOR, 0, k * 1.235); m.rotation.y = k > 0 ? 0 : PI; g.add(m); c.doors.push([m, k]) }
      for (const u of both) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.16), plate); m.position.set(u * (HALF - 0.08), 2.8, 0); m.rotation.y = -u * PI / 2; g.add(m) }
      if (i !== 1) { const u = i === 0 ? 1 : -1; c.lamps = lamps[i === 0 ? 0 : 1].map((m) => { const q = m.clone(); g.add(q); return q }); c.u = u } scene.add(g); return c
    }) } })
  }
  const X = new THREE.Vector3(); const eye = new THREE.Vector3()
  const code = (who) => { const m = who.placed && /shin(\d+)/.exec(who.pose || ''); return m ? +m[1] : -1 }
  // Before anything is drawn: whoever sits in it is taken along (people.js: riding); up: which way is up there.
  B.hold = (all) => { const now = Date.now(); for (const who of all) { const n = code(who); if (n < 0) { if (who.riding && who.riding.rail) who.riding = null; continue } const s = S.seat(now, 0, n); const up = new THREE.Vector3(...s.up); who.riding = { rail: 1 + Math.floor(n / 36), pose: who.pose, up, turn: new THREE.Quaternion(...s.turn), pos: new THREE.Vector3(...s.world).add(X.set(Planet.SKY, 0, 0)) } } }
  // What is seen of the two planets of the line aboard: apart.js. How far one is above the ground of one, and which two they are (from: none while it waits):
  B.above = (key, camera) => { const o = Planet.get(key); return eye.set(...o.space).distanceTo(camera) - o.r - 1 }; B.way = null
  B.wants = (all) => { const list = []; for (const who of all) if (who.riding && who.riding.rail) { const t = S.at(Date.now(), who.riding.rail - 1); list.push(t.to, t.from) } return list }
  B.dark = 0
  B.tick = (scene, t, camera, own, night) => {
    if (!trains) build(scene); const now = Date.now(); const { from, to } = S.line(); const w = B.uniforms.where.value; B.uniforms.t.value = t % 1000; B.uniforms.size.value = devicePixelRatio
    w[0].set(from, 24, 44, 0.3 + 0.7 * night); w[1].set(to, 24, 44, 0.3 + 0.7 * night); B.dark = own ? S.space(S.at(now, own - 1).s) : 0; if (own) { const q = S.at(now, own - 1); B.way = { from: q.waits ? '' : q.from, to: q.waits ? q.city : q.to } } else B.way = null; B.uniforms.dark.value = B.dark; stars.visible = B.dark > 0.01; way.visible = !!own || Math.min(B.above('tokyo', camera), B.above('kyoto', camera)) < 300 // from the other planets nothing of the line is seen
    trains.forEach((train, n) => { // (near: whoever stands in the city does not see it go round overhead)
      const at = S.at(now, n); const m = S.car(now, n, 1); const mid = eye.set(...m.pos).clone(); const d = mid.distanceTo(camera); const near = own ? 1 : 1 - min(smooth(from + 28, from + 52, at.s), smooth(from + 28, from + 52, from + to - at.s)); const big = own === n + 1 ? 1 : (1 - smooth(95, 165, d)) * near; const far = Math.min(at.k, 1 - at.k) > 0 ? 1 : 0
      w[2 + n].set(at.s, 15, 46, big * smooth(from + 8, from + 26, at.s) * (1 - smooth(to - 26, to - 8, at.s)) * (0.45 + 0.55 * max(night, B.dark, 0.3 * far))); if (d < 60) { write(train.text, S.says(now, n)); goes(train.side, at.to); train.paper.color.setScalar(1 - 0.35 * night) }
      train.cars.forEach((c, i) => {
        c.g.visible = big > 0.01; if (!c.g.visible) return; const q = i === 1 ? m : S.car(now, n, i); c.g.position.set(...q.pos).sub(mid).multiplyScalar(big).add(mid); c.g.position.x += Planet.SKY; c.g.quaternion.set(...S.quat(q.dir, q.up, q.right)); c.g.scale.setScalar(big)
        const close = d < 42; for (const s of c.chairs) { s.visible = close; s.rotation.y = PI * (1 - at.seats) } const side = at.city === 'tokyo' ? -1 : 1; for (const [leaf0, k] of c.doors) { const o = k === side ? at.open : 0; leaf0.position.x = S.DOOR - 0.62 * smooth(0.25, 1, o); leaf0.position.z = k * (1.235 + 0.085 * smooth(0, 0.3, o)) }
        c.lamps.forEach((l, red) => { l.visible = ((at.seats > 0.5 ? 1 : -1) === c.u) !== !!red }); c.g.updateMatrixWorld(true)
      })
    }); M.town.value = S.space(S.at(now, own ? own - 1 : 0).s) * (own ? 1 : 0.5); BulletFolk.tick(scene, now, camera)
  }
  return B
})()
window.Bullet = Bullet
