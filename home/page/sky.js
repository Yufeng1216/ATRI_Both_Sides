// What is round the little planets: the pink sky and its hours, clouds that drift about each,
// and the seas that wrap them. A planet nobody has been to yet has no blocks in the window: its
// sea then paints the land too, so that it can be seen in the sky from the others.
/* global THREE, Planet */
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
    tokyo: { dawn: [0x7098b8, 0xd0c0b0, 0xffdca0, 0xc89878], day: [0x5fa6c8, 0xa5d2d4, 0xf9e3b4, 0xdca982], dusk: [0x5a5880, 0xd08060, 0xffb858, 0x805048], night: [0x1a2440, 0x34405c, 0x806850, 0x241c28] },
    bamboo: { dawn: [0x7088a8, 0xc0bcc0, 0xf8dcc8, 0x98b0a8], day: [0x4f6f92, 0x93b3bd, 0xeeeedd, 0x8cb0a6], dusk: [0x40507c, 0xa87c90, 0xf0b090, 0x587080], night: [0x101c30, 0x203a4c, 0x4c6c74, 0x142830], stars: 0.05 }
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

    const white = straight(new THREE.MeshLambertMaterial({ color: 0xfff0f5, emissive: 0xffc9dc, emissiveIntensity: 0.12 })); S.white = white
    const deep = straight(new THREE.MeshBasicMaterial({ color: 0x4a9bd6 })); S.deep = deep
    S.seas = Planet.LIST.map((o, i) => planet(scene, o, i, white, deep))
    LAND.forEach((rows, i) => {
      const n = rows.length; const data = new Uint8Array(n * n * 4)
      rows.forEach((row, z) => { for (let x = 0; x < n; x++) data[(z * n + x) * 4] = Math.round(Number(row[x]) / 9 * 255) })
      const land = new THREE.DataTexture(data, n, n, THREE.RGBAFormat); land.magFilter = land.minFilter = THREE.LinearFilter; land.needsUpdate = true; S.seas[i].land.value = land
    })
  }

  const time = { value: 0 }; const light = { value: 1 }; const v3 = (a) => `vec3(${a.map((x) => x.toFixed(3)).join(',')})`
  function planet (scene, o, index, white, deepMaterial) {
    const mid = new THREE.Vector3(...o.space); const R = o.r
    if (o.dry) { const U = { t: time, light, land: { value: null }, bare: { value: 1 } }; window.Ground.build(scene, o, U); return U }
    // puffs of cloud going round the planet
    const puffs = new THREE.Group(); puffs.position.copy(mid)
    const count = 26
    for (let i = 0; i < count; i++) {
      const p = new THREE.Group(); const y = 0.75 - 1.7 * (i + 0.5) / count; const a = i * 2.4; const r = Math.sqrt(1 - y * y); const h = R + 13 + (i * 5 % 9)
      p.position.set(Math.cos(a) * r * h, y * h, Math.sin(a) * r * h); p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.position.clone().normalize())
      for (let k = 0; k < 4 + i % 3; k++) { const s = 0.8 + ((i * 7 + k * 5) % 9) / 9; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 2), white); m.position.set((k - 2) * 1.25, s * 0.35, ((k * 3 + i) % 3 - 1) * 0.6); m.scale.y = 0.75; p.add(m) }
      puffs.add(p)
    }
    scene.add(puffs); clouds.push(puffs)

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

  // up: the turn of the ground under whoever is watched; here: on which planet; eye: the camera, so
  // that the sky is the same distance away on every side
  let first = true; const mix = {}; const much = {}
  S.tick = (t, dt, hour, up, here, eye) => {
    const k = first ? 1 : 1 - Math.exp(-dt * 0.55); first = false
    for (const key in SKIES) mix[key] = (mix[key] || 0) + ((key === here ? 1 : 0) - (mix[key] || 0)) * k
    const [a, b, d, e, l] = at(hour); const sky = [a, b, d, e]; let out = 0; const [from, to, far] = part(hour)
    S.glow = (from === 'dawn' || from === 'dusk' ? 1 - far : 0) + (to === 'dawn' || to === 'dusk' ? far : 0)
    const dim = (0.32 + 0.68 * Math.min(1, Math.max(0, (l - 0.36) / 0.5))) * (1 - 0.25 * S.glow)
    for (const key in SKIES) { const q = SKIES[key]; if (mix[key] < 0.003) continue; out += mix[key] * (q.stars || 0); sky.forEach((col, i) => col.lerp(c((q[from] || q.day)[i]).lerp(c((q[to] || q.day)[i]), far), mix[key])) }
    const u = S.dome.material.uniforms; u.a.value = sky[0]; u.b.value = sky[1]; u.d.value = sky[2]; u.e.value = sky[3]
    S.air = S.air || new THREE.Color(); S.air.copy(sky[2]).lerp(sky[1], 0.5)
    S.light = l; S.night = Math.max(0, Math.min(1, (0.85 - l) / 0.45)); light.value = window.Ground.home.light.value = 1 - S.night; S.deep.color.set(0x4a9bd6).multiplyScalar(1 - S.night * 0.62)
    S.white.color.copy(c(0xfff6f8)).lerp(sky[1], 0.12 + S.night * 0.6)
    const starry = Math.max(S.night, out); stars.material.opacity = starry; stars.visible = starry > 0.02
    for (const key in SKIES) much[key] = mix[key]; window.Heavens.tick(t, much, up, eye, dim, sky[1])
    time.value = window.Ground.home.t.value = t % 1000; S.dome.quaternion.copy(up); S.dome.position.copy(eye); stars.position.copy(eye); for (const p of clouds) p.rotation.y += dt * 0.012
  }
  return S
})()
window.Sky = Sky
