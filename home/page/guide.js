// The way to the place you have picked on the map: a stream of fine golden dust, low over the ground of the planet itself,
// which drifts along the streets from your feet towards it, and is gone when you are there. Which way that is
// home/guide.js works out; the map draws the same line (Guide.road). Also: the name of a ward, for a moment, as you step into it.
/* global THREE, Planet, TokyoMap, Walk */
'use strict'
window.Guide = (() => {
  const G = { goal: null, road: [] } // goal: { name, x, z, long }; road: ways of the ball, half a block apart
  const AHEAD = 60; const STEP = 0.5; const EACH = 9; const MANY = Math.round(AHEAD / STEP)
  let mesh = null; let send = () => {}; let fresh = false; let ward = -1; let since = 0; let you = null; let passed = 0; const now = { value: 0 }; const from = { value: 0 }; const to = { value: 0 }
  const note = document.createElement('div'); note.id = 'ward'; document.body.appendChild(note)
  const tell = (big, small, long = 2600) => { note.innerHTML = ''; for (const [tag, t] of [['b', big], ['span', small]]) { const e = document.createElement(tag); e.textContent = t; note.append(e) } note.classList.add('on'); clearTimeout(note.t); note.t = setTimeout(() => note.classList.remove('on'), long) }

  const mix = (a, b, k) => { const x = a[0] + (b[0] - a[0]) * k; const y = a[1] + (b[1] - a[1]) * k; const z = a[2] + (b[2] - a[2]) * k; const l = Math.hypot(x, y, z); return [x / l, y / l, z / l] }
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  // From corner to corner, then drawn smooth, but never into a wall.
  function smooth (o, list) {
    const step = STEP / (o.r + 1); let p = [list[0]]; for (let i = 1; i < list.length; i++) { const n = Math.max(1, Math.round(apart(list[i - 1], list[i]) / step)); for (let k = 1; k <= n; k++) p.push(mix(list[i - 1], list[i], k / n)) }
    const ok = (v) => Walk.at(o, v) !== 255; const solid = p.map((v) => !ok(v))
    for (let t = 0; t < 70; t++) p = p.map((v, i) => { if (!i || i === p.length - 1 || solid[i]) return v; const q = mix(v, mix(p[i - 1], p[i + 1], 0.5), 0.8); return t % 10 === 9 && !ok(q) ? v : q }); return p
  }
  G.pick = (goal) => { G.goal = goal; G.road = []; fresh = true; send(goal ? { name: goal.name, x: goal.x, z: goal.z } : null) }
  G.start = (socket) => {
    send = (d) => socket.emit('guide', d)
    socket.on('guide', (d) => {
      if (d && d.there !== undefined) { if (d.there) tell(d.there, '到了', 2000); d = null } G.goal = d; fresh = true
      const o = d && Planet.get(d.key); G.road = d && d.out.length && you ? smooth(o, [you, ...d.out.map(([x, z]) => Walk.way(o, x, z))]) : []
    })
  }

  function build (scene) {
    const g = new THREE.BufferGeometry(); const n = MANY * EACH; for (const name of ['position', 'up', 'on']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const seed = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) seed[i] = Math.random(); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4)); const far = new Float32Array(n); for (let i = 0; i < n; i++) far[i] = Math.floor(i / EACH) * STEP; g.setAttribute('far', new THREE.BufferAttribute(far, 1))
    // Every grain drifts three blocks along its piece of the way, rising and sinking, and begins anew; one in nine is a soft
    // breath of light. Laid over the picture so that it shows on a pale street by day as well; the picture's alpha belongs to ink.js.
    const paint = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { now, from, to },
      vertexShader: `attribute vec3 up, on; attribute vec4 seed; attribute float far; uniform float now, from, to; varying vec2 vS; void main(){
  float k = fract(seed.x + now * (.17 + .1 * seed.y)), at = far + k * 3.; float soft = step(.89, seed.w); vec3 side = cross(up, on); float a = seed.z * 6.2832;
  float bundle = .16 + .1 * sin(at * .9 + now * .7); vec3 p = position + on * k * 3. + side * (sin(a + at * 1.7 + now * .9) * bundle + (seed.y - .5) * .5) + up * (.05 + .3 * seed.z * seed.z + .09 * sin(a * 3. + now * 1.3) + .1 * k);
  vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float there = smoothstep(.4, 1.5, at - from) * smoothstep(-.3, .8, to - at) * (1. - smoothstep(30., 56., at - from)) * smoothstep(0., .18, k) * smoothstep(1., .72, k);
  float twinkle = .62 + .38 * sin(now * (2.5 + 3. * seed.y) + a * 5.); gl_PointSize = clamp(mix(.1 + .11 * seed.w * seed.w, .75, soft) * 900. * projectionMatrix[1][1] / max(.2, -v.z), mix(3., 8., soft), mix(26., 130., soft)); vS = vec2(there * mix(twinkle, .2, soft), soft); if (there < .01) gl_Position = vec4(2., 2., 2., 1.); }`,
      fragmentShader: `varying vec2 vS; void main(){ float r = length(gl_PointCoord * 2. - 1.); if (r > 1.) discard; float glow = (1. - r) * (1. - r), heart = (1. - smoothstep(.12, .34, r)) * (1. - vS.y);
  vec3 c = mix(vec3(1., .69, .2), vec3(1., .95, .74), heart); float a = (heart + .62 * glow) * vS.x; gl_FragColor = vec4(c * a, a * mix(.45, .95, heart)); }` })
    mesh = new THREE.Points(g, paint); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 7; scene.add(mesh)
  }
  const A = new THREE.Vector3(); const B = new THREE.Vector3(); const C = new THREE.Vector3()
  function lay (o) { // where each half block of the way lies, and which way is up and on from there
    const { position: p, up: u, on: w } = mesh.geometry.attributes; const n = Math.min(MANY, G.road.length); let last = 64; const high = (v) => { const k = Walk.at(o, v); if (k !== 255) last = Math.max(62.2, Walk.high(k)); return last }; const put = (to, v, h) => { const [x, z] = Walk.flat(o, v); return Planet.bend(to.set(x, h, z)) }
    for (let i = 0; i < n; i++) {
      const v = G.road[i]; const h = high(v); put(A, v, h); put(B, v, h + 1).sub(A).normalize(); const e = Math.min(i + 1, G.road.length - 1); put(C, G.road[e], h).sub(put(new THREE.Vector3(), G.road[e - 1], h)).normalize()
      for (let k = i * EACH; k < (i + 1) * EACH; k++) { p.setXYZ(k, A.x, A.y, A.z); u.setXYZ(k, B.x, B.y, B.z); w.setXYZ(k, C.x, C.y, C.z) }
    }
    p.needsUpdate = u.needsUpdate = w.needsUpdate = true; mesh.geometry.setDrawRange(0, n * EACH); to.value = (G.road.length - 1) * STEP; passed = 0
  }

  // who: you, on foot on planet o, or null
  G.tick = (scene, t, dt, o, who) => {
    if (!mesh) build(scene); you = o && who ? Walk.way(o, who.pos.x, who.pos.z) : null; now.value = t % 1100
    if (o && o.key === 'tokyo' && who) { // half a second on the new ground first: along the border it must not flicker
      const w = TokyoMap.ward(you); since = w === ward ? 0 : since + dt; if (since > 0.5 || ward < 0) { if (ward >= 0 || since > 0) { const q = TokyoMap.WARDS[w]; tell(q.sign, q.kana) } ward = w; since = 0 }
    } else ward = -1
    mesh.visible = !!you && G.road.length > 3; if (!mesh.visible) return; if (fresh) { fresh = false; lay(o) }
    while (passed + 1 < G.road.length && apart(G.road[passed + 1], you) < apart(G.road[passed], you)) passed++; from.value = passed * STEP
  }
  return G
})()
