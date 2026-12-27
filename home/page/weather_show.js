// What the weather (weather.js) and the season (season.js) do to Tokyo in the window: rain and snow round the camera, petals and ginkgo
// leaves on the wind, wet streets (tokyo_glow.js, ground.js; what they throw back: ink.js), snow on whatever lies open to the sky,
// umbrellas. Nothing falls under a roof: once the city stands, the graphics card draws it once from above, and how high the topmost
// thing is over every spot is kept as a picture wound round the ball (roofs); what drives about: weather_cars.js.
/* global Crowd, THREE, Planet, Season, Shapes, Sky, StreetGlow, Weather, WeatherCars, Worlds */
'use strict'
const WeatherShow = (() => {
  const S = { now: Weather.at(), level: 0, hour: 12 } // level: of the camera, over the ground
  const W = 2048; const H = 1024; const LOW = -5; const TALL = 65; const { PI, max, min, exp, asin, atan2, floor } = Math
  const tokyo = Planet.get('tokyo'); const heart = new THREE.Vector3(...tokyo.space); let roofs = null; let target = null

  // ----- the city from above -----
  const above = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { turn: { value: 0 }, back: { value: 1 }, heart: StreetGlow.heart }, defines: { STRAIGHT: '' },
    vertexShader: `uniform float turn, back; uniform vec4 heart; varying vec3 way; varying float high;
void main() { vec3 p = position - heart.xyz; float l = length(p); way = p / l; high = (l - heart.w - (${LOW}.)) / ${TALL}.;
  gl_Position = vec4((atan(way.z * back, way.x * back) * .15915494 + turn) * 2., asin(clamp(way.y, -1., 1.)) * .63661977, 1. - 2. * clamp(high, 0., 1.), 1.); }`,
    fragmentShader: `varying vec3 way; varying float high;
void main() { vec3 v = normalize(way); vec2 at = vec2(atan(v.z, v.x) * .15915494 + .5, asin(clamp(v.y, -1., 1.)) * .31830989 + .5) - gl_FragCoord.xy / vec2(${W}., ${H}.); at.x = fract(at.x + .5) - .5; if (abs(at.x) * max(.02, sqrt(1. - v.y * v.y)) > .003 || abs(at.y) > .004) discard; // a corner beyond the seam
  float h = clamp(high, 0., .9999) * 255.; gl_FragColor = vec4(floor(h) / 255., fract(h), 0., 1.); }` })
  S.survey = function * (renderer, draw, city) {
    if (S.surveyed) return
    const atlas = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, wrapS: THREE.RepeatWrapping })
    const mat = above(); const all = new THREE.Scene(); all.onBeforeRender = () => {}; const eye = new THREE.Camera()
    const blocks = city.children.filter((m) => /^(body|room|pane|glass)$/.test(m.userData.what || ''))
    const clear = new THREE.Color(); let first = true
    try {
      for (const [turn, back] of [[0, 1], [0.5, -1], [-0.5, -1]]) {
        mat.uniforms.turn.value = turn; mat.uniforms.back.value = back
        for (let i = 0; i < blocks.length;) {
          all.clear()
          for (let n = 0; i < blocks.length && n < 180000;) {
            const g = blocks[i++].geometry; const q = new THREE.Mesh(g, mat); q.frustumCulled = false; all.add(q); n += g.attributes.position.count
          }
          const prev = renderer.getRenderTarget(); const auto = renderer.autoClear
          try {
            renderer.setRenderTarget(atlas); renderer.autoClear = false
            if (first) { first = false; renderer.getClearColor(clear); const a = renderer.getClearAlpha(); renderer.setClearColor(0, 1); renderer.clear(); renderer.setClearColor(clear, a) }
            draw(all, eye)
          } finally { renderer.autoClear = auto; renderer.setRenderTarget(prev) }
          yield
        }
      }
      const gl = renderer.getContext()
      if (gl.fenceSync) {
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        try { while (fence && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) yield true } finally { if (fence) gl.deleteSync(fence) }
      }
      const data = new Uint8Array(W * H); const read = new Uint8Array(W * 64 * 4)
      for (let y = 0; y < H; y += 64) {
        renderer.readRenderTargetPixels(atlas, 0, y, W, 64, read)
        for (let i = 0; i < read.length; i += 4) data[y * W + i / 4] = read[i]
        yield
      }
      roofs = data; target = atlas; StreetGlow.roofs.value = target.texture; S.surveyed = true
    } finally { mat.dispose(); if (target !== atlas) atlas.dispose() }
  }
  const v = new THREE.Vector3()
  // [how high p (a spot of the bent world) is over the ground, how high what is over it reaches]
  S.over = (p) => { v.copy(p).sub(heart); const l = v.length(); v.divideScalar(l); const x = floor((atan2(v.z, v.x) / (2 * PI) + 0.5) * W) % W; const y = min(H - 1, floor((asin(max(-1, min(1, v.y))) / PI + 0.5) * H)); return [l - tokyo.r - 1, roofs ? roofs[y * W + x] / 255 * TALL + LOW + 0.13 : 99] }
  S.dry = (p) => { const [h, roof] = S.over(p); return h < roof - 0.35 || WeatherCars.over(p) } // whether something is over it

  // ----- what falls -----
  const BOX = [26, 15, 26]; let rain = null; let flakes = null; const shift = new THREE.Vector3(); let was = null
  S.like = () => flakes && flakes.U // where the eye is and how it moved, for what falls on other planets (kyoto_air.js)
  S.particles = () => [rain, flakes].filter(Boolean)
  const FALL = (body) => `attribute vec3 seed; attribute vec2 corner; uniform vec3 shift; uniform vec3 eye; uniform mat3 frame; uniform float t, much, light; varying vec2 q; varying float a; uniform vec4 heart; uniform sampler2D roofs; ${WeatherCars.GLSL}
float roofOver(vec3 v) { vec2 r = texture2D(roofs, vec2(atan(v.z, v.x) * .15915494 + .5, asin(clamp(v.y, -1., 1.)) * .31830989 + .5)).rg; return (r.x + r.y / 255.) * ${TALL}. + (${LOW}.); }
void main() { const vec3 box = vec3(${BOX.map((n) => n.toFixed(1)).join()}); q = corner; a = step(fract(seed.x * 7.31 + seed.z * 3.7), much);
${body}
  vec3 at = eye + frame * p; vec3 out1 = at - heart.xyz; float l = length(out1); float roof = roofOver(out1 / l); float high = l - heart.w; if (high < roof - .1 || high < 0. || a <= 0. || inCar(at)) { gl_Position = vec4(2., 2., 2., 1.); return; }
  a *= smoothstep(13., 9., length(p.xz)) * smoothstep(.5, 1.4, length(p)); vec3 to = -normalize(p); PLACE }`
  function falling (n, body, place, fragment, uniforms) {
    const g = new THREE.InstancedBufferGeometry(); g.instanceCount = n; const c = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap(([x, y]) => [x, y, 0]), 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(c.flat(), 2))
    const random = Shapes.random(5); g.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(n * 3).map(() => random()), 3))
    const U = { shift: { value: shift }, eye: { value: new THREE.Vector3() }, frame: { value: new THREE.Matrix3() }, t: { value: 0 }, much: { value: 0 }, light: { value: 1 }, heart: StreetGlow.heart, roofs: StreetGlow.roofs, cars: WeatherCars.boxes, ...uniforms }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: FALL(body).replace('PLACE', place), fragmentShader: 'varying vec2 q; varying float a; uniform float light;\n' + fragment, side: THREE.DoubleSide, transparent: true, depthWrite: false, defines: { STRAIGHT: '' }, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })) // the press reads what a thing is from the alpha under it
    m.frustumCulled = false; m.renderOrder = 8; m.visible = false; m.U = U; return m
  }
  function build (scene) {
    rain = falling(5200, '  vec3 p = mod(seed * box - shift - vec3(t * .9, t * (12. + 3. * seed.x), 0.), box) - box * .5; p.y += 2.;', 'vec3 fall = normalize(vec3(.07, 1., 0.)); vec3 wide = normalize(cross(fall, to)); gl_Position = projectionMatrix * viewMatrix * vec4(eye + frame * (p + wide * corner.x * .0045 * (1. + .12 * length(p)) + fall * corner.y * .23), 1.);',
      'void main() { gl_FragColor = vec4(mix(vec3(.66, .76, .96), vec3(.9, .95, 1.), light), a * .5 * (1. - q.x * q.x) * (1. - abs(q.y))); }')
    // snow, or what the trees let go: size, how it is stretched, two colours, how fast it sinks and sways
    flakes = falling(8000, '  float s = seed.y * 6.283 + t * (.5 + seed.x); vec3 p = mod(seed * box - shift - vec3(t * wind, t * sink * (.7 + .6 * seed.z), t * .15), box) - box * .5; p.y += 2.; p.x += sin(s) * sway; p.z += cos(s * .8) * sway; tint = mix(one, two, fract(seed.x * 13.));',
      'vec3 r = normalize(cross(vec3(0., 1., 0.), to)); vec3 u = cross(to, r); float w = spin > 0. ? t * spin * (1. + seed.y) + seed.x * 6. : 0.; vec2 c = corner * size * (.55 + .9 * fract(seed.z * 9.)); c.y *= spin > 0. ? .25 + .75 * abs(cos(w * 1.7)) : 1.; c = mat2(cos(w), sin(w), -sin(w), cos(w)) * c; gl_Position = projectionMatrix * viewMatrix * vec4(eye + frame * (p + r * c.x + u * c.y), 1.);',
      'varying vec3 tint; uniform float spin; void main() { float d = spin > 0. ? length(vec2(q.x, q.y * 1.7 + .35 * q.x * q.x)) : length(q); if (d > 1.) discard; gl_FragColor = vec4(tint * mix(.62, 1., light), a * (spin > 0. ? .95 : 1. - d * d * .55)); }',
      { one: { value: new THREE.Color(1, 1, 1) }, two: { value: new THREE.Color(0.9, 0.95, 1) }, size: { value: 0.03 }, sink: { value: 1.1 }, sway: { value: 0.3 }, spin: { value: 0 }, wind: { value: 0.35 } })
    flakes.material.vertexShader = 'uniform vec3 one, two; uniform float size, sink, sway, spin, wind; varying vec3 tint;\n' + flakes.material.vertexShader
    scene.add(rain, flakes)
  }
  const LEAF = { sakura: { one: 0xffd3df, two: 0xffb3c8, size: 0.038, sink: 0.62, sway: 0.5, spin: 1.3, wind: 0.6, much: 0.12 }, autumn: { one: 0xffcf3a, two: 0xe88a2a, size: 0.05, sink: 0.8, sway: 0.5, spin: 1.6, wind: 0.5, much: 0.04 } }; const SNOW = { one: 0xffffff, two: 0xe4eefc, size: 0.036, sink: 1.15, sway: 0.28, spin: 0, wind: 0.35 }
  let mine = null; let kind = null; S.fresh = () => { kind = null } // another season (redress.js): other leaves in the air
  const turn = new THREE.Matrix4(); const undo = new THREE.Quaternion(); const step = new THREE.Vector3()

  // here: on which planet; flying: on the whale; people: who may put up an umbrella
  S.tick = (scene, t, dt, here, flying, camera, people) => {
    if (!rain) build(scene)
    const on = here === 'tokyo' && !flying; const w = S.now = Weather.at(); const k = 1 - exp(-dt * 1.2); const ease = (u, to) => { u.value += ((on ? to : 0) - u.value) * k }
    ease(StreetGlow.wet, S.surveyed ? w.wet : 0); ease(StreetGlow.snow, S.surveyed ? w.white : 0); StreetGlow.time.value = t % 1000; StreetGlow.fall.value = on && w.kind === 'rain' ? w.fall : 0
    S.cover = (S.cover || 0) + ((here === 'tokyo' ? w.cloud : 0) - (S.cover || 0)) * k
    if (Season.now in LEAF ? kind !== (w.kind === 'snow') : kind === null) { kind = w.kind === 'snow' || !(Season.now in LEAF); const q = kind ? SNOW : LEAF[Season.now]; for (const n in q) if (flakes.U[n] && n !== 'much') { if (n === 'one' || n === 'two') flakes.U[n].value.set(q[n]).convertSRGBToLinear(); else flakes.U[n].value = q[n] } }
    const eye = camera.position; const frame = Sky.dome.quaternion; if (was) shift.add(step.copy(eye).sub(was).applyQuaternion(undo.copy(frame).invert())); if (!was || step.length() > 8) shift.set(0, 0, 0); was = (was || new THREE.Vector3()).copy(eye)
    for (const [m, much] of [[rain, w.kind === 'rain' ? w.fall : 0], [flakes, w.kind === 'snow' ? w.fall : (LEAF[Season.now] || { much: 0 }).much * (w.kind === 'rain' ? 0 : 1)]]) { const { U } = m; U.much.value = on && S.surveyed ? much : 0; m.visible = U.much.value > 0.01; U.eye.value.copy(eye); U.frame.value.setFromMatrix4(turn.makeRotationFromQuaternion(frame)); U.t.value = t % 3600; U.light.value = 1 - Sky.night * 0.75 }
    WeatherCars.tick(eye, on)
    Crowd.brolly.value = on ? Math.min(1, w.fall * (w.kind === 'snow' ? 0.8 : 1.5)) : 0
    const [high, roof] = S.over(eye); S.level = high; S.under = high < roof - 0.35 || WeatherCars.over(eye)
    if (mine) mine.visible = false // you may be on another planet
    for (const who of people) hold(who, on && w.fall > 0.12, dt)
  }

  // ----- an umbrella of clear vinyl, as every Japanese doorway has a dozen of -----
  const hand = new THREE.Vector3(); const spot = new THREE.Vector3()
  // A real dome: eight ribs bent over like bows, the film between them drawn in, its hem hanging in scallops; runner, stays, ferrule, crook.
  function umbrella (rim) {
    const [N, R, LOW, DEEP, FULL] = [8, 0.55, 0.53, 0.43, 1.36]; const TOP = LOW + DEEP; const DOWN = 1 - Math.cos(FULL)
    const at = (k, u, out = 0) => { const v = ((k % 1) + 1) % 1; const sag = Math.sin(v * PI); const q = u * FULL; const r = (R * Math.sin(q) / Math.sin(FULL) + out) * (1 - 0.055 * sag * u); const a = k * 2 * PI / N; return [r * Math.cos(a), TOP - DEEP * (1 - Math.cos(q)) / DOWN + 0.05 * sag * u ** 3 + out, r * Math.sin(a)] }
    const g = Shapes.form((f) => {
      const steel = 0xe9eef3; f.rod(0.0085, 0.0085, TOP + 0.02, steel, 0, TOP / 2 - 0.01, 0); f.tube([[0, 0.05, 0], [0, -0.09, 0], [0.006, -0.125, 0], [0.034, -0.15, 0], [0.064, -0.128, 0], [0.07, -0.1, 0]], 0.0135, rim); f.rod(0.0155, 0.0135, 0.05, steel, 0, 0.055, 0); f.rod(0.004, 0.01, 0.07, rim, 0, TOP + 0.045, 0); f.rod(0.03, 0.036, 0.018, rim, 0, TOP + 0.006, 0)
      const ring = TOP - 0.3; f.rod(0.021, 0.021, 0.06, steel, 0, ring, 0); f.rod(0.03, 0.03, 0.014, rim, 0, ring + 0.03, 0)
      for (let k = 0; k < N; k++) {
        f.as('small', () => { f.tube([0.03, 0.2, 0.4, 0.6, 0.8, 1].map((u) => at(k, u, -0.004)), 0.0052, steel); const m = at(k, 0.5, -0.008); f.tube([[0.02 * m[0] / 0.3, ring + 0.03, 0.02 * m[2] / 0.3], m], 0.0042, steel) }); f.ball(0.0125, rim, ...at(k, 1.015))
        f.tube([0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => at(k + Math.min(v, 0.999), 1)), 0.0075, rim)
      }
    })
    const film = []; const M = 5; const J = 9; for (let k = 0; k < N; k++) for (let m = 0; m < M; m++) for (let j = 0; j < J; j++) { const q = (m, j) => at(k + Math.min(0.9999, m / M), j / J); const [a, b, c, d] = [q(m, j), q(m + 1, j), q(m + 1, j + 1), q(m, j + 1)]; film.push(...a, ...b, ...c, ...a, ...c, ...d) }
    const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute(film, 3)); const round = new Float32Array(film.length); for (let i = 0; i < film.length; i += 3) { const v = [film[i], (film[i + 1] - LOW + 0.1) * 1.15, film[i + 2]]; const l = Math.hypot(...v); v.forEach((q, j) => { round[i + j] = q / l }) } p.setAttribute('normal', new THREE.BufferAttribute(round, 3))
    // clear vinyl shows where it turns away from you, so that its roundness can be read from every side
    const m = new THREE.Mesh(p, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { rim: { value: new THREE.Color(rim) }, night: Shapes.night },
      vertexShader: '#define PLANET_VERTEX\n#include <common>\nvarying vec3 vN, vE; varying float vH; void main(){ vec3 transformed = position;\n#include <project_vertex>\n\n#ifdef CARRIED\nvN = mat3(viewMatrix * carry * modelMatrix) * normal;\n#else\nvN = normalMatrix * normal;\n#endif\nvE = -mvPosition.xyz; vH = position.y; }',
      fragmentShader: `uniform vec3 rim; uniform float night; varying vec3 vN, vE; varying float vH; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float edge = 1. - abs(dot(n, normalize(vE))); float hem = 1. - smoothstep(${LOW.toFixed(2)}, ${(LOW + 0.07).toFixed(2)}, vH); float shine = smoothstep(.93, .97, dot(n, normalize(vec3(-.45, .75, .5)))) + .5 * smoothstep(.9, .93, dot(n, normalize(vec3(.5, .55, .6))));
        vec3 c = mix(vec3(.88, .95, 1.), rim, .34 + .4 * hem) * (1. - .45 * night); gl_FragColor = vec4(mix(c, vec3(1.), min(1., shine) * .8), .3 + .5 * edge * edge + .22 * hem + .4 * min(1., shine)); }` })); m.renderOrder = 6; m.userData.kind = 'glass'; g.add(m); return g
  }
  // yours: wide enough for the afro, deep blue as the pajamas, with their stars
  function yours () {
    const [N, R, TOP, DEEP] = [8, 0.98, 1.5, 0.36]; const at = (k, u, out = 0) => { const a = (k + 0.5) * 2 * PI / N; const r = R * Math.sin(u * 1.3) / Math.sin(1.3); return [r * Math.cos(a), TOP - DEEP * u * u + out, r * Math.sin(a)] }
    const mid = (p, q, v) => p.map((c, i) => c + (q[i] - c) * v)
    const g = Shapes.form((f) => {
      f.rod(0.013, 0.013, TOP, 0xd9dee6, 0, TOP / 2, 0); f.tube([[0, 0.02, 0], [0, -0.12, 0], [0.045, -0.17, 0], [0.09, -0.12, 0]], 0.021, 0xc99a5b); f.rod(0.005, 0.014, 0.09, 0xffd766, 0, TOP + 0.04, 0)
      for (let k = 0; k < N; k++) {
        f.as('small', () => { f.tube([0, 0.33, 0.66, 1].map((u) => at(k, u, -0.01)), 0.006, 0xd9dee6); f.tube([at(k, 0.55, -0.01), [0, TOP - DEEP - 0.12, 0]], 0.005, 0xd9dee6) }); f.tube([at(k, 1), at(k + 1, 1)], 0.011, 0xffd766); f.ball(0.02, 0xffd766, ...at(k, 1))
        const c = mid(at(k, 0.7), at(k + 1, 0.7), 0.3 + 0.4 * (k % 2)); f.ball(0.034, 0xffe08a, c[0], c[1] + 0.012, c[2]); const d = mid(at(k, 0.38), at(k + 1, 0.38), 0.6); if (k % 2) f.ball(0.022, 0xffe08a, d[0], d[1] + 0.01, d[2])
      }
    })
    const p = []; for (let k = 0; k < N; k++) for (let j = 0; j < 6; j++) { const [a, b, c, d] = [at(k, j / 6), at(k + 1, j / 6), at(k + 1, (j + 1) / 6), at(k, (j + 1) / 6)]; p.push(...a, ...b, ...c, ...a, ...c, ...d) }
    const cloth = new THREE.BufferGeometry(); cloth.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); cloth.computeVertexNormals()
    const m = new THREE.Mesh(cloth, new THREE.MeshLambertMaterial({ color: 0x3b50a6, side: THREE.DoubleSide, transparent: true, opacity: 0.86 })); m.renderOrder = 6; m.userData.kind = 'glass'; g.add(m); return g
  }
  function hold (who, falls, dt) {
    const wish = (who.wants === undefined ? falls : who.wants) && !/scoot/.test(who.pose || '') && who.placed && (who.group.visible || who.here) && !who.pose && !who.item && !who.riding && !who.swing && !(!who.wants && S.dry((window.Vr && Vr.on ? Planet.bend(spot.copy(who.group.position)) : spot.setFromMatrixPosition(who.group.matrixWorld)).add(step.copy(spot).sub(heart).normalize())))
    if (wish === !!who.up) who.unsure = 0; else if ((who.unsure = (who.unsure || 0) + dt) > (who.wants === undefined ? 0.5 : 0)) { who.up = wish; who.unsure = 0 } // at the edge of a roof one does not open and shut it all the time
    const up = !!who.up; who.brolly = max(0, min(1, (who.brolly || 0) + (up ? dt : -dt) * 3)); if (!who.umbrella) { if (!up) return; who.umbrella = who.tall ? umbrella(0x5fa8e0) : yours(); if (who.tall) { who.group.add(who.umbrella); Shapes.carry(who.group); who.umbrella.traverse((m) => { if (m.material && m.material.uniforms) m.material.uniforms.night = Shapes.night }) } else { mine = who.under = new THREE.Group(); who.under.add(who.umbrella); Shapes.carry(who.under); who.group.parent.add(who.under) } } // hers goes over the ball together with her: bent by itself it would be squeezed flat, the more so the further from the middle of the map; yours is seen from under it too, when you are not (home.js)
    const u = who.umbrella; u.visible = who.brolly > 0.02 && (who.group.visible || !!who.here); if (!u.visible) return; if (who.under) { mine.visible = true; who.under.position.copy(who.group.position); who.under.quaternion.copy(who.group.quaternion); who.under.scale.copy(who.group.scale); if (window.Vr && Vr.on) who.under.scale.multiplyScalar(Vr.taller()); /* over your real head (vr.js) */ Shapes.move(who.under, ...who.under.position.toArray()) } who.rarm.rotation.set(who.rarm.rotation.x * (1 - who.brolly) + 0.62 * who.brolly, 0, who.rarm.rotation.z * (1 - who.brolly)); who.relbow.rotation.x += (1.25 - who.relbow.rotation.x) * who.brolly
    who.group.updateMatrixWorld(true); hand.set(0, -0.2 * (who.tall || 1), 0); who.group.worldToLocal(who.relbow.localToWorld(hand)); u.position.copy(hand); const s = 0.12 + 0.88 * who.brolly; u.rotation.set(who.tall ? -0.1 : 0.05, 0, (who.tall ? 0.1 : 0.2) * (hand.x > 0 ? 1 : -1)); u.scale.set(s, who.tall ? 1.16 - 0.16 * who.brolly : 1, s)
  }
  S.umbrella = umbrella; return S
})()
window.WeatherShow = WeatherShow
