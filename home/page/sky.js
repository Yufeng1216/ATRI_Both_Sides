// What is round the little planets: the pink sky and its hours, clouds that drift about each,
// and the seas that wrap them. A planet nobody has been to yet has no blocks in the window: its
// sea then paints the land too, so that it can be seen in the sky from the others.
/* global Apart, Bullet, THREE, Planet, Walk, WeatherShow */
'use strict'
const Sky = (() => {
  // hour: overhead, middle, low, underneath, how light it is
  const HOURS = [
    [0, 0x2a2350, 0x5b4384, 0xb0709f, 0x2b2b5c, 0.36], [5, 0x3a2f66, 0x7a5596, 0xe39bb0, 0x3a3a72, 0.42],
    [6.5, 0xe88fb4, 0xf9b9c4, 0xffe3cf, 0xa9a5e0, 0.8], [9, 0xf19ec2, 0xfac1d8, 0xffe9ea, 0xcfd0fa, 1],
    [16, 0xf09abd, 0xfabdd2, 0xffeee6, 0xcbcdf8, 1], [18, 0xe27fae, 0xfba9ae, 0xffd9a8, 0xa58fd0, 0.86],
    [19.5, 0x6a4a94, 0xb768a4, 0xf7a08f, 0x54458c, 0.56], [21.5, 0x2e2656, 0x60478a, 0xbd789f, 0x2f2f62, 0.38], [24, 0x2a2350, 0x5b4384, 0xb0709f, 0x2b2b5c, 0.36]]
  const S = { light: 1, night: 0, glow: 0, dome: null } // glow: how much of dawn or dusk it is
  const c = (h) => new THREE.Color(h)
  const straight = (o) => { o.defines = Object.assign(o.defines || {}, { STRAIGHT: '' }); return o }
  let stars; const clouds = []
  // Each other planet's own sky (overhead, middle, low, underneath) at dawn, by day, at dusk and
  // by night; `stars`: how many are out even by day. The prince's is the same at every hour:
  // navy, with yellow stars. Her home goes by HOURS alone.
  const SKIES = {
    prince: { day: [0x0b1740, 0x142a5e, 0x2f4f8c, 0x081230], stars: 0.55 },
    sponge: { dawn: [0x6fb8c4, 0x8fd0c4, 0xffd0a8, 0x4f9fc8], day: [0x5cc6ae, 0x50bcbc, 0x369fdf, 0x2478c8], dusk: [0x4a7fb0, 0xc58ab0, 0xffa878, 0x2f6aa8], night: [0x123a5c, 0x1c5a78, 0x2f86a0, 0x0d2a4a] },
    wars: { dawn: [0xa0a0b8, 0xe0b8a8, 0xffd8a8, 0x8f7068], day: [0x8fa0ae, 0xcdb9a2, 0xf7dcb0, 0x86685f], dusk: [0x6a5878, 0xd07858, 0xffb060, 0x5a3c48], night: [0x1c2036, 0x3a3450, 0x7a5a58, 0x1c1a2c] },
    tokyo: { dawn: [0x5c82aa, 0xa9bccd, 0xf0dccb, 0x8d9db0], day: [0x4f82b0, 0x92b6d2, 0xdbe7ef, 0x9db0c0], dusk: [0x2b3d6c, 0x6b7aa6, 0xe6ab92, 0x3b4964], night: [0x070f25, 0x14274a, 0x39568a, 0x0c172e] },
    bamboo: { dawn: [0x7088a8, 0xc0bcc0, 0xf8dcc8, 0x98b0a8], day: [0x4f6f92, 0x93b3bd, 0xeeeedd, 0x8cb0a6], dusk: [0x40507c, 0xa87c90, 0xf0b090, 0x587080], night: [0x101c30, 0x203a4c, 0x4c6c74, 0x142830], stars: 0.05 },
    kyoto: { dawn: [0x8a9ac8, 0xd8bcd0, 0xfbe0cc, 0xa8a4b8], day: [0x5b92c8, 0xa6c8e2, 0xf6ecdf, 0xb4bcc4], dusk: [0x3a3a78, 0xb0688c, 0xffa868, 0x5a4a6c], night: [0x0c1230, 0x232a5a, 0x5a4a7c, 0x12142c], stars: 0.06 }
  }
  const TIMES = [[0, 'night'], [4.8, 'night'], [6.5, 'dawn'], [8.5, 'day'], [16, 'day'], [18.2, 'dusk'], [20.5, 'night'], [24, 'night']]
  function part (h) { // which two times of day it is between, and how far
    let i = 1; while (TIMES[i][0] < h) i++
    const k = (h - TIMES[i - 1][0]) / (TIMES[i][0] - TIMES[i - 1][0]); return [TIMES[i - 1][1], TIMES[i][1], k * k * (3 - 2 * k)]
  }

  function at (h) {
    let i = 1; while (HOURS[i][0] < h) i++
    const a = HOURS[i - 1]; const b = HOURS[i]; const k = (h - a[0]) / (b[0] - a[0])
    return [...[1, 2, 3, 4].map((n) => c(a[n]).lerp(c(b[n]), k)), a[5] + (b[5] - a[5]) * k]
  }

  const POS = 'varying vec3 vP; varying vec3 vN; varying vec3 vE; void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vE = -m.xyz; gl_Position = projectionMatrix * m; }'
  S.build = (scene) => {
    S.dome = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: c(0) }, b: { value: c(0) }, d: { value: c(0) }, e: { value: c(0) } }, vertexShader: POS,
      fragmentShader: 'varying vec3 vP; uniform vec3 a,b,d,e; void main(){ float y = normalize(vP).y; vec3 k = y > 0. ? mix(d, mix(b, a, smoothstep(.25, .95, y)), smoothstep(0., .4, y)) : mix(d, e, smoothstep(0., -.7, y)); gl_FragColor = vec4(k, 1.); }' }))
    S.dome.renderOrder = -10; scene.add(S.dome)

    const pts = []
    for (let i = 0; i < 700; i++) { const y = 1 - 2 * (i + 0.5) / 700; const a = i * 2.39996; const r = Math.sqrt(1 - y * y); const k = 480 + (i * 37 % 60); pts.push(Math.cos(a + i % 7) * r * k, y * k, Math.sin(a + i % 7) * r * k) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    stars = new THREE.Points(g, straight(new THREE.PointsMaterial({ color: 0xfff4fb, size: 2.2, sizeAttenuation: false, transparent: true, depthWrite: false }))); stars.renderOrder = -9; scene.add(stars)

    window.Heavens.build(scene)

    const white = straight(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })); S.white = white; const heaps = HEAPS.map(heap)
    const deep = straight(new THREE.MeshBasicMaterial({ color: 0x4a9bd6 })); S.deep = deep
    S.seas = Planet.LIST.map((o, i) => planet(scene, o, i, white, deep, heaps))
    LAND.forEach((rows, i) => {
      const n = rows.length; const data = new Uint8Array(n * n * 4)
      rows.forEach((row, z) => { for (let x = 0; x < n; x++) data[(z * n + x) * 4] = Math.round(Number(row[x]) / 9 * 255) })
      const land = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); land.magFilter = land.minFilter = THREE.LinearFilter; land.needsUpdate = true; S.seas[i].land.value = land
    })
  }

  // a cloud as in a picture book: high in the middle, low at both ends, flat underneath; [x, y, z, how big] of its heads
  const HEAPS = [
    [[0, 1.15, 0, 1.75], [-1.75, 0.65, 0.15, 1.2], [1.7, 0.75, -0.1, 1.3], [-3.0, 0.25, 0, 0.75], [3.05, 0.3, 0.1, 0.8], [0.6, 0.45, 1.05, 1.05], [-0.7, 0.4, -1.05, 1.0]],
    [[-0.7, 0.95, 0, 1.45], [0.95, 1.3, -0.1, 1.65], [2.5, 0.55, 0.1, 1.05], [-2.3, 0.45, 0.1, 0.95], [3.6, 0.15, 0, 0.6], [0.2, 0.35, 1.0, 0.95], [1.3, 0.35, -1.1, 0.9]],
    [[0, 0.8, 0, 1.3], [-1.35, 0.4, 0.1, 0.9], [1.4, 0.45, -0.1, 0.95], [-2.25, 0.12, 0, 0.5], [2.35, 0.15, 0, 0.55], [0.2, 0.3, 0.75, 0.8]]
  ]
  function heap (heads) {
    const at = []; const tint = []; const index = []; const low = c(0xe6dcf8); const high = c(0xffffff); const k = new THREE.Color()
    for (const [x, y, z, r] of heads) {
      const ball = new THREE.SphereGeometry(r, 26, 18); const p = ball.attributes.position; const from = at.length / 3
      for (let i = 0; i < p.count; i++) { let v = p.getY(i) + y; if (v < 0) v *= 0.12; at.push(p.getX(i) + x, v, p.getZ(i) + z); k.copy(low).lerp(high, Math.min(1, Math.max(0, (v + 0.1) / 0.75))); tint.push(k.r, k.g, k.b) }
      for (const i of ball.index.array) index.push(from + i)
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); g.setIndex(index); g.computeVertexNormals(); return g
  }

  const time = { value: 0 }; const light = { value: 1 }; const about = {}; S.about = (key) => about[key] || [] // its ground and its clouds (apart.js)
  // fair-weather clouds going round a planet: how many, how far above the ground, how big
  function puffy (scene, o, white, heaps, count, high, big, from = 0) {
    const puffs = new THREE.Group(); puffs.position.set(...o.space); puffs.userData.key = o.key
    for (let i = 0; i < count; i++) {
      const y = 0.78 - 1.7 * (i + 0.5) / count; const a = i * 2.4 + from; const r = Math.sqrt(1 - y * y); const h = o.r + high + (i * 5 % 9); const p = new THREE.Mesh(heaps[i % heaps.length], white)
      p.position.set(Math.cos(a) * r * h, y * h, Math.sin(a) * r * h); p.userData.big = big + (i * 7 % 5) * 0.14 * big / 0.8; p.scale.setScalar(p.userData.big); puffs.add(p)
    }
    scene.add(puffs); clouds.push(puffs); (about[o.key] = about[o.key] || []).push(puffs)
  }
  // Kyoto's ground takes a while to lay out, and is not seen from anywhere else: it is done a little at a time once everything else is there,
  // or at once when somebody goes there (worlds.js)
  S.waiting = {}; const laid = function * (job, key) { (about[key] = about[key] || []).push(yield * job); delete S.waiting[key] }
  S.need = (key) => { const job = S.waiting[key]; if (job) while (!job.next().done); }
  S.idle = (ms) => { const end = performance.now() + ms; for (const key in S.waiting) while (S.waiting[key] && performance.now() < end) S.waiting[key].next(); window.Heavens.idle() }
  function planet (scene, o, index, white, deepMaterial, heaps) {
    const mid = new THREE.Vector3(...o.space); const R = o.r
    if (o.dry) { const U = { t: time, light, land: { value: null }, bare: { value: 1 } }; { const m = window.Ground.build(scene, o, U); if (m && m.next) S.waiting[o.key] = laid(m, o.key); else if (m) (about[o.key] = about[o.key] || []).push(m) } if (o.key === 'tokyo') { puffy(scene, o, white, heaps, 44, 39, 2.1); puffy(scene, o, white, heaps, 38, 52, 1.5, 1.1) }; return U }
    puffy(scene, o, white, heaps, 17, 14, 0.8)

    // the sea: a dark ball, and over it a clear one with waves that knows where the land is
    const deep = new THREE.Mesh(new THREE.SphereGeometry(R - 3.5, 48, 32), deepMaterial); deep.position.copy(mid); scene.add(deep)
    const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAFormat)
    const U = { t: time, light, land: { value: blank }, bare: { value: 0 } } // bare: paint the land too, where nothing else does
    const sea = new THREE.Mesh(new THREE.SphereGeometry(R - 0.13, 96, 64), new THREE.ShaderMaterial({ transparent: true, /* writes its depth: no ink under water */ uniforms: U, vertexShader: POS, fragmentShader: `
      varying vec3 vP; varying vec3 vN; varying vec3 vE; uniform float t, light, bare; uniform sampler2D land;
      vec2 rnd(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5); }
      float cells(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); vec2 o = .5 + .42 * sin(t * .7 + 6.28 * rnd(i + g)); float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }
      void main(){
        vec3 n = normalize(vP); float a = acos(clamp(n.y, -1., 1.)); vec2 dir = length(n.xz) > 1e-4 ? normalize(n.xz) : vec2(0.); vec2 p = dir * a * ${R.toFixed(1)};
        float h = texture2D(land, (p + 64.5) / 129.).r * 9.;
        vec2 w = abs(n.y) > .55 ? n.xz : (abs(n.x) > abs(n.z) ? n.yz : n.xy);
        float net = 1. - smoothstep(.02, .1, cells(w * 15.));
        vec3 k = mix(vec3(.27, .60, .87), vec3(.45, .80, .95), smoothstep(0., 2.2, h)); k = mix(k, vec3(.74, .95, .96), smoothstep(2., 3.9, h));
        k += net * mix(.07, .16, smoothstep(0., 3., h));
        float wave = sin(h * 5.2 - t * 1.3 + sin(p.x * .7) + sin(p.y * .8)); float foam = smoothstep(2.5, 3.6, h) * smoothstep(.55, .85, wave); foam = max(foam, smoothstep(3.55, 3.8, h + .16 * sin(p.x * 3. + t) * sin(p.y * 3. - t)));
        k = mix(k, vec3(1.), foam * .85);
        float dry = bare * smoothstep(3.6, 3.9, h); k = mix(k, mix(vec3(.98, .93, .83), vec3(.55, .76, .52), smoothstep(4.3, 4.7, h)), dry);
        float rim = pow(1. - clamp(dot(normalize(vN), normalize(vE)), 0., 1.), 2.6); k = mix(k, vec3(1., .86, .93), rim * .7);
        gl_FragColor = vec4(k * mix(vec3(.38, .42, .72), vec3(1.), light), mix(.93, .62, smoothstep(0., 3.5, h)) + foam * .3 + dry);
      }` }))
    sea.position.copy(mid); sea.renderOrder = 5; scene.add(sea)
    // a soft breath of air round it
    const glow = new THREE.Mesh(new THREE.SphereGeometry(R + 5, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { light }, vertexShader: POS,
      fragmentShader: 'varying vec3 vN; varying vec3 vE; uniform float light; void main(){ float k = pow(clamp(-dot(normalize(vN), normalize(vE)), 0., 1.) * 1.5, 2.2); gl_FragColor = vec4(mix(vec3(.75,.7,1.), vec3(1.,.96,.98), light), clamp(k, 0., 1.) * .4); }' }))
    glow.position.copy(mid); glow.renderOrder = -5; scene.add(glow)
    return U
  }

  // The sky goes along with whoever is watched, as over flat land: walking straight on it holds
  // still, and it turns only when one turns to look. ground: the turn of the ground under them;
  // flying: with the whale, where it comes back to how it was painted.
  let last = null; let round = 0; const sky = new THREE.Quaternion(); const spin = new THREE.Quaternion(); const high = new THREE.Vector3(); const Y = new THREE.Vector3(0, 1, 0)
  S.follow = (ground, dt, flying) => {
    const now = high.copy(Y).applyQuaternion(ground).toArray()
    if (!last || now[0] * last[0] + now[1] * last[1] + now[2] * last[2] < 0.94) round = 0; else round += Walk.veer(last, now)
    if (flying) round = Math.atan2(Math.sin(round), Math.cos(round)) * Math.exp(-dt * 0.4)
    last = now; sky.copy(ground).multiply(spin.setFromAxisAngle(Y, round)); S.turn = sky
  }

  // the clouds stand level for whoever looks, broad side on, wherever on the ball they are
  const Z = new THREE.Vector3(); const X = new THREE.Vector3(); const up = new THREE.Vector3(); const face = new THREE.Matrix4(); const undo = new THREE.Quaternion()
  function upright (puffs, eye) {
    up.copy(Y).applyQuaternion(sky); puffs.updateMatrixWorld(); undo.copy(puffs.quaternion).invert()
    for (const p of puffs.children) {
      Z.copy(eye).sub(p.getWorldPosition(X)); if (p.userData.big) { const full = p.userData.big; const d = Apart.way ? Z.length() / full : 99; p.scale.setScalar(full * Math.max(0.001, Math.min(1, (d - 4.5) / 6))) } // the train or the whale comes through: it makes way, none floats into the carriage
      X.crossVectors(up, Z); if (X.lengthSq() < 1) continue; X.normalize(); Z.crossVectors(X, up); p.quaternion.setFromRotationMatrix(face.makeBasis(X, up, Z)).premultiply(undo)
    }
  }

  // here: on which planet; eye: the camera, so
  // that the sky is the same distance away on every side
  let first = true; const mix = {}; const much = {}
  let then = null
  S.tick = (t, dt, hour, here, eye, now = false) => {
    then = [t, hour, here, eye]; const k = first || now ? 1 : 1 - Math.exp(-dt * 0.55); first = false
    for (const key in SKIES) mix[key] = (mix[key] || 0) + ((key === here ? 1 : 0) - (mix[key] || 0)) * k
    const [a, b, d, e, l] = at(hour); const tints = [a, b, d, e]; let out = 0; const [from, to, far] = part(hour)
    S.glow = (from === 'dawn' || from === 'dusk' ? 1 - far : 0) + (to === 'dawn' || to === 'dusk' ? far : 0)
    const dim = (0.32 + 0.68 * Math.min(1, Math.max(0, (l - 0.36) / 0.5))) * (1 - 0.25 * S.glow)
    for (const key in SKIES) { const q = SKIES[key]; if (mix[key] < 0.003) continue; out += mix[key] * (q.stars || 0); tints.forEach((col, i) => col.lerp(c((q[from] || q.day)[i]).lerp(c((q[to] || q.day)[i]), far), mix[key])) }
    const grey = (window.WeatherShow && WeatherShow.cover) || 0; if (grey > 0.01) for (const [i, col] of tints.entries()) { const v = (col.r * 0.35 + col.g * 0.5 + col.b * 0.15) * (i === 2 ? 0.96 : 1.02); col.lerp(new THREE.Color(v * 0.93, v * 0.98, v * 1.08), grey * 0.82) } // clouds from edge to edge
    const space = Math.max(Bullet.dark, Apart.dark); if (space > 0) { [0x070a1e, 0x0b1030, 0x131a44, 0x060818].forEach((h, i) => tints[i].lerp(c(h), space)); out = Math.max(out, space) } // between two planets
    const u = S.dome.material.uniforms; u.a.value = tints[0]; u.b.value = tints[1]; u.d.value = tints[2]; u.e.value = tints[3]
    S.air = S.air || new THREE.Color(); S.air.copy(tints[2]).lerp(tints[1], 0.5)
    S.light = l * (1 - 0.2 * grey); S.night = Math.max(0, Math.min(1, (0.85 - S.light) / 0.45)); light.value = window.Ground.home.light.value = 1 - S.night; S.deep.color.set(0x4a9bd6).multiplyScalar(1 - S.night * 0.62)
    S.white.color.copy(c(0xffffff)).lerp(tints[1], S.night * (0.6 + 0.22 * (mix.tokyo || 0)))
    const starry = Math.max(S.night, out) * (1 - grey); stars.material.opacity = starry; stars.visible = starry > 0.02
    for (const key in SKIES) much[key] = mix[key] * (1 - space); window.Heavens.tick(t, much, sky, eye, dim, tints[1])
    time.value = window.Ground.home.t.value = t % 1000; S.dome.quaternion.copy(sky); S.dome.position.copy(eye); stars.quaternion.copy(sky); stars.position.copy(eye); for (const p of clouds) { p.visible = here === p.userData.key; if (p.visible) p.rotation.y += dt * 0.012; upright(p, eye) }
  }
  // For one picture from somewhere else (her_eyes.js): the sky over planet `key` (none: as it is), the ground lying like `ground`.
  S.from = (key, ground, eye, fn) => {
    const [t, hour, here, mine] = then; const was = sky.clone(); sky.copy(ground); S.tick(t, 0, hour, key || here, eye, true)
    try { fn() } finally { sky.copy(was); S.tick(t, 0, hour, here, mine, true) }
  }
  S.noon = (eye, fn) => { // for a picture by daylight, whatever the hour (globe_land.js)
    const [t, hour, here, mine] = then; const night = Shapes.night.value; Shapes.night.value = 0; S.tick(t, 0, 12, here, eye, true)
    try { fn() } finally { Shapes.night.value = night; S.tick(t, 0, hour, here, mine, true) }
  }
  return S
})()
window.Sky = Sky
