// What moves in Kyoto's air and water, and what one hears there: petals in the spring, fireflies on summer nights, red leaves in
// autumn, snow in winter, each only on its own side (kyoto_land.js); koi in the pond of the golden house, a boat under the long bridge, lanterns
// that people have let go on the river, the great bell. Tokyo's weather does not come here.
/* global KyotoKit, KyotoLand, KyotoMap, KyotoSights, Planet, Shapes, Sky, Sound, StreetSound, THREE, Walk, WeatherShow */
'use strict'
const KyotoAir = (() => {
  const A = {}; const M = KyotoMap; const L = KyotoLand; const { PI, sin, cos, min, max, exp, random, floor, hypot, acos } = Math; const H = PI / 2
  const planet = Planet.get('kyoto'); const core = new THREE.Vector3(...planet.space)

  // ----- petals, fireflies, leaves, snow: one cloud round the eye; what a flake is depends on where it is -----
  const N = 2600; let cloud = null; let bell = 0
  const VERT = `attribute vec3 seed; attribute vec2 corner; uniform vec3 shift, eye, core; uniform mat3 frame; uniform float t, much, night; varying vec2 q; varying float a, kind; varying vec3 tint;
vec4 seasons(vec3 v){ float a = atan(v.x, v.z) / 1.5707963 + .8 * (.055 * sin(v.y * 9. + v.x * 3.) + .04 * sin(v.y * 23. + 1.7) + .02 * sin(v.x * 31. + v.z * 27.)); vec4 d = abs(mod(a - vec4(0., 1., 2., 3.) + 6., 4.) - 2.); d = min(d, 4. - d); return 1. - smoothstep(.37, .63, d); }
void main(){ const vec3 box = vec3(22., 13., 22.); q = corner; gl_Position = vec4(2., 2., 2., 1.); float pick = fract(seed.x * 7.31 + seed.z * 3.7), slow = seed.y * 6.283 + t * (.5 + seed.x);
  vec3 p = mod(seed * box - shift - vec3(t * .3, t * .75 * (.7 + .6 * seed.z), t * .15), box) - box * .5; p.y += 1.5; vec3 v = normalize(eye + frame * p - core); vec4 s = seasons(v); s /= dot(s, vec4(1.));
  kind = pick < s.x ? 0. : pick < s.x + s.y ? 1. : pick < s.x + s.y + s.z ? 2. : 3.; float share = fract(seed.y * 17.3 + seed.x * 5.1);
  if (kind == 1.) { if (night < .3) { if (share > .06) return; } else { p = mod(seed * vec3(22., 2.4, 22.) - vec3(shift.x, 0., shift.z), vec3(22., 2.4, 22.)) - vec3(11., 0., 11.); p.y = p.y - 1.2 - .0; if (share > .22) return; } }
  if (share > (kind == 0. ? .5 : kind == 2. ? .3 : 1.)) return; float sway = kind == 3. ? .25 : .5; p.x += sin(slow) * sway; p.z += cos(slow * .8) * sway; if (kind == 1. && night >= .3) p.y += .35 * sin(slow * .7 + 2.);
  vec3 at = eye + frame * p; if (length(at - core) < 32.2) return; a = much * smoothstep(11., 8., length(p.xz)) * smoothstep(.5, 1.3, length(p)); vec3 to = -normalize(p), r = normalize(cross(vec3(0., 1., 0.), to)), u = cross(to, r);
  float size = kind == 0. ? .036 : kind == 1. ? (night < .3 ? .03 : .055) : kind == 2. ? .058 : .034, w = kind == 3. || (kind == 1. && night >= .3) ? 0. : t * 1.4 * (1. + seed.y) + seed.x * 6.; vec2 c = corner * size * (.6 + .8 * fract(seed.z * 9.)); c.y *= w != 0. ? .3 + .7 * abs(cos(w * 1.7)) : 1.; c = mat2(cos(w), sin(w), -sin(w), cos(w)) * c;
  float f = fract(seed.x * 13.); tint = kind == 0. ? mix(vec3(1., .77, .85), vec3(1., .95, .97), f) : kind == 1. ? (night < .3 ? vec3(.7, .85, .45) : vec3(.86, 1., .42)) : kind == 2. ? (f < .45 ? vec3(.84, .22, .13) : f < .8 ? vec3(.95, .5, .17) : vec3(.97, .78, .28)) : vec3(1.);
  if (kind == 1. && night >= .3) { a *= smoothstep(.1, .9, .5 + .5 * sin(t * (1.1 + seed.z) + seed.y * 40.)); kind = 4.; } gl_Position = projectionMatrix * viewMatrix * vec4(eye + frame * (p + r * c.x + u * c.y), 1.); }`
  const FRAG = `varying vec2 q; varying float a, kind; varying vec3 tint; uniform float light;
void main(){ float d = length(q), k = a; if (kind < 1.5) { d = length(vec2(q.x, q.y * 1.6 + .3 * q.x * q.x)); if (q.x > .72 && abs(q.y) < (q.x - .72) * .9) discard; } else if (kind < 2.5) { float w = atan(q.y, q.x); d = length(q) / (.45 + .55 * pow(abs(cos(w * 2.5)), .7)); } if (d > 1.) discard;
  if (kind > 3.5) { gl_FragColor = vec4(mix(tint, vec3(1.), smoothstep(.35, 0., d)), a * (smoothstep(1., 0., d) * .55 + smoothstep(.32, .2, d))); return; }
  gl_FragColor = vec4(tint * mix(.55, 1., light), kind > 2.5 ? a * (1. - d * d * .5) : a * .95); }`
  function build (scene) {
    const like = WeatherShow.like && WeatherShow.like(); if (!like) return
    const g = new THREE.InstancedBufferGeometry(); g.instanceCount = N; const c = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; g.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap(([x, y]) => [x, y, 0]), 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(c.flat(), 2))
    const dice = Shapes.random(11); g.setAttribute('seed', new THREE.InstancedBufferAttribute(new Float32Array(N * 3).map(() => dice()), 3)); const U = { shift: like.shift, eye: like.eye, frame: like.frame, core: { value: core }, t: { value: 0 }, much: { value: 0 }, night: { value: 0 }, light: { value: 1 } }
    cloud = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false, defines: { STRAIGHT: '' }, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }))
    cloud.frustumCulled = false; cloud.renderOrder = 8; cloud.visible = false; cloud.U = U; scene.add(cloud)
  }
  // under one of the roofs one can go under
  const ROOMS = Object.values(M.SITES).filter((s) => /shop|home|bath|temple/.test(s.kind || '') || s.key === 'hondo'); const v = new THREE.Vector3()
  A.under = (p) => { v.copy(p).sub(core); const l = v.length(); v.divideScalar(l); const q = [v.x, v.y, v.z]; if (l > 33 + 12) return false; if (v.y > 0.8 && Math.abs(v.x / v.y * 33) < 10 && v.z / v.y * 33 > -6.6 && v.z / v.y * 33 < 4.6 && l < 38) return true; if (M.arcade(q) && l < 33 + 5.4) return true
    return ROOMS.some((s) => { const c = M.dot(q, s.v); if (c < 0.9) return false; const x = M.dot(q, s.right) * 33; const z = M.dot(q, s.f) * 33; return Math.abs(x) < s.w - 0.2 && z > -s.back + 0.2 && z < s.front - 0.5 && l < 33 + (s.h || L.high(q)) + 2.7 }) }
  A.tick = (scene, t, dt, here, flying, camera, who) => {
    if (!cloud) build(scene); if (cloud) { const on = here === 'kyoto' && !flying; const { U } = cloud; const to = on && !A.under(camera.position) ? 1 : 0; U.much.value = !on ? 0 : U.much.value + (to - U.much.value) * (1 - exp(-dt * 4)); cloud.visible = U.much.value > 0.01; U.t.value = t % 3600; U.night.value = Sky.night; U.light.value = 1 - Sky.night * 0.72 }
    if (here === 'kyoto' && !flying && who && who.placed && who.pos.x < 5000) { const p = Walk.way(planet, who.pos.x, who.pos.z); if (/hang/.test(who.pose || '') && M.dot(p, M.spot('minami', 0, -8).v) > 0.9985 && t > bell + 6.5) { bell = t + 0.9; gong() } }
  }

  // ----- things that stand about for what there is to do, and what moves -----
  A.build = (S, { put, spot, within }) => {
    const K = KyotoKit; const { C } = K; const each = K.each; const both = [-1, 1]
    // 筮竹筒: the six-sided box a stick is shaken out of, the drawers of paper beside it
    const lots = (f, red) => { const wood = red ? C.vermilion : C.wood; f.shade(0.8); f.box(1.1, 0.72, 0.5, wood, 0, 0.36, 0); f.box(1.2, 0.05, 0.58, C.pale, 0, 0.74, 0); f.add(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 6), [0xa87840, 0xd8ac70], -0.32, 0.88, 0.02, 0, 0, H * 0.94); f.rod(0.012, 0.012, 0.16, C.pale, -0.12, 0.89, 0.02, 0, 0, H); f.box(0.55, 0.5, 0.36, C.wood, 0.28, 1.0, -0.04); each(12, (i) => { const x = 0.28 - 0.18 + (i % 4) * 0.12; const y = 0.84 + floor(i / 4) * 0.155; f.box(0.1, 0.13, 0.015, C.pale, x, y, 0.145); f.ball(0.01, C.gold, x, y, 0.158) }); for (const k of both) f.box(0.06, 1.75, 0.06, wood, k * 0.56, 0.87, -0.22); f.box(1.5, 0.05, 0.75, red ? C.tile : C.dark, 0, 1.8, 0, 0.12); f.sign({ t: 'おみくじ', at: [0, 0.4, 0.255], w: 0.85, h: 0.32, bg: null, fg: red ? '#ffffff' : '#ffe9bc', dim: true, dots: 150 }) }
    spot(S, 'kiyo', -3.9, 3.35, 180, (f) => lots(f, false)); spot(S, 'inari', 3.45, -8.1, -90, (f) => lots(f, true))
    // the rake of the garden of stones, leaning on the veranda; a jar of food by the koi; a table of paper lanterns by the river
    spot(S, 'yuki', -5.75, -4.0, 0, (f) => { K.bar(f, C.bamboo, [0, 0.05, 0.35], [0.1, 1.75, -0.35], 0.045); f.box(0.62, 0.12, 0.05, C.wood, 0, 0.12, 0.33); each(6, (i) => f.box(0.05, 0.12, 0.04, C.wood, -0.26 + i * 0.104, 0.05, 0.34)) })
    spot(S, 'kin', 1.15, 8.75, 30, (f) => { K.post(f, 0, 0, 0, 0.72, 0.12, C.wood); f.box(0.4, 0.05, 0.32, C.pale, 0, 0.74, 0); f.lathe([[0.07, 0], [0.12, 0.08], [0.09, 0.2], [0.1, 0.21]], [0x4a6a78, 0x9ab8c0], -0.06, 0.765, 0); f.box(0.26, 0.2, 0.02, C.pale, 0, 0.5, 0.075); f.sign({ t: '鯉のえさ', at: [0, 0.5, 0.09], w: 0.24, h: 0.15, bg: null, fg: '#3a2a20', dim: true, dots: 170 }) })
    spot(S, 'kamo', 5.75, -2.9, -90, (f) => { f.shade(0.8); f.box(1.3, 0.06, 0.6, C.pale, 0, 0.62, 0); for (const a of both) for (const b of both) f.box(0.06, 0.6, 0.06, C.wood, a * 0.58, 0.3, b * 0.24); each(5, (i) => f.at(-0.46 + i * 0.23, 0.65, 0.04 * sin(i * 4), 0.2 * i, 0.8, () => floats(f))); f.box(0.6, 0.24, 0.03, C.wood, 0, 0.42, 0.31); f.sign({ t: '灯籠流し', at: [0, 0.42, 0.33], w: 0.55, h: 0.2, bg: null, fg: '#ffe9bc', dim: true, dots: 160 }) })
    const floats = (f) => { f.box(0.24, 0.03, 0.24, C.wood, 0, 0.015, 0); f.as('glow', () => f.box(0.17, 0.2, 0.17, [0xffb45e, 0xfff0c0], 0, 0.14, 0)); for (const a of both) for (const b of both) f.box(0.014, 0.23, 0.014, C.wood, a * 0.088, 0.14, b * 0.088) }

    // the bell in its house, and the beam: they swing when somebody strikes
    const { v: bv, f: bf } = M.SITES.shoro; const [bx, bz] = M.flat(bv); const by = M.SITES.shoro.h
    S.mover((g) => { g.userData.passes = true; g.position.set(bx, by, bz); g.rotation.y = M.turn(bv, bf); const b = Shapes.form((f) => f.at(0, -1.56, 0, 0, 1, () => KyotoSights.bell(f))); b.position.y = 3.2; g.add(b); const beam = Shapes.form((f) => { f.rod(0.09, 0.09, 1.5, C.pale, 0, 0, 0, H); for (const z of [-0.45, 0.45]) f.rod(0.012, 0.012, 1.15, C.straw, 0, 0.58, z) }); beam.position.set(0, 2.05, 1.55); g.add(beam)
      return (t) => { const s = t - bell; const go = s > -0.9 && s < 5 ? (s < 0 ? -0.42 * sin((s + 0.9) / 0.9 * PI) * (s < -0.2 ? 1 : 0.4) : 0.16 * cos(s * 2.2) * exp(-s * 0.8)) : 0; beam.position.z = 1.55 - go; b.rotation.x = s > 0 && s < 9 ? 0.02 * sin(s * 5) * exp(-s * 0.5) : 0 } })

    // koi: they wander round the isles, never through them
    const pond = (() => { const free = []; for (let i = 0; i < 900 && free.length < 60; i++) { const a = i * 2.399; const r = 6.4 * Math.sqrt((i % 300) / 300); const p = M.spot('kin', r * cos(a), 1.5 + r * sin(a)).v; if (L.water(p) < -0.75 && L.deck(p) < -8) free.push(p) } return free })()
    const KOI = [[[0xe8542c, 0xffa070], [0xf0ece0, 0xffffff]], [[0xf0ece0, 0xffffff], [0xd8402a, 0xff8060]], [[0xd8a030, 0xffe08a], [0xe8b84a, 0xfff0a8]], [[0x2a2c34, 0x5a5e6a], [0xe8542c, 0xffa070]], [[0xf0ece0, 0xffffff], [0x2a2c34, 0x5a5e6a]]]
    const swim = (n) => (g) => {
      g.userData.passes = true; const [c1, c2] = KOI[n % 5]; const s = 0.8 + 0.35 * ((n * 0.618) % 1); const body = Shapes.form((f) => { f.egg(0.055, 0.05, 0.2, c1, 0, 0, 0); f.egg(0.045, 0.03, 0.07, c2, 0, 0.026, 0.06); f.egg(0.035, 0.026, 0.05, c2, 0.01, 0.025, -0.08); for (const k of both) f.add(new THREE.ConeGeometry(0.03, 0.1, 5), c1, k * 0.07, -0.01, 0.07, 0, 0, k * 1.9) }); const tail = Shapes.form((f) => { f.add(new THREE.ConeGeometry(0.05, 0.16, 6), c1, 0, 0, -0.06, H); f.plate([[0, -0.01], [0.075, -0.1], [0, -0.06], [-0.075, -0.1]], 0.01, c1, 0, 0, -0.1, H) }); tail.position.z = -0.15; g.scale.setScalar(s); g.add(body, tail)
      const step = 26 + n * 3; const pick = (i) => pond[floor(abs1(sin(i * 91.7 + n * 13.1)) * pond.length)]; const abs1 = (x) => (x * 43758.5 % 1 + 1) % 1; let was = null
      return (t) => { const k = t / step * 4 + n * 7; const i = floor(k); const u = k - i; const w = u * u * (3 - 2 * u); const [a, b] = [pick(i), pick(i + 1)]; let p = M.unit(a.map((q, j) => q + (b[j] - q) * w)); const near = min(...isles.map(([q, r]) => M.apart(p, q) - r)); if (near < 0.3) { const q = isles.reduce((m, e) => (M.apart(p, e[0]) - e[1] < M.apart(p, m[0]) - m[1] ? e : m)); const out = p.map((x, j) => x - q[0][j]); const l = hypot(...out) || 1; p = M.unit(p.map((x, j) => x + out[j] / l * (0.3 - near) / 33)) } // round an isle
        const [x, z] = M.flat(p); if (was) { const d = hypot(x - was[0], z - was[1]); if (d > 1e-4) { const to = Math.atan2(x - was[0], z - was[1]); g.rotation.y += Math.atan2(sin(to - g.rotation.y), cos(to - g.rotation.y)) * 0.12 } } was = [x, z]; g.position.set(x, -0.45 + 0.03 * sin(t * 0.7 + n), z); tail.rotation.y = 0.45 * sin(t * (5 + n % 3) + n) } }
    const isles = M.ISLES.map(([q, r]) => [q.v || q, r]); if (pond.length > 8) for (let n = 0; n < 9; n++) S.mover(swim(n))

    // a flat boat under the long bridge, poled by nobody one could wake; it goes up and down the river in twenty minutes
    const line = L.RIVER; const long = L.long(line); const drift = (g, s, y, side = 0) => { const q = L.along(line, s, side); const [x, z] = M.flat(q.v); g.position.set(x, y, z); g.rotation.y = M.turn(q.v, q.f) }
    S.mover((g) => { g.userData.passes = true; g.add(Shapes.form((f) => { f.box(1.05, 0.1, 3.2, C.wood, 0, 0.02, 0); for (const k of both) f.box(0.08, 0.34, 3.4, C.pale, k * 0.54, 0.18, 0, 0, 0, k * -0.12); for (const k of both) f.box(1.06, 0.1, 0.7, C.wood, 0, 0.18, k * 1.85, k * -0.42); each(3, (i) => f.box(1, 0.05, 0.28, C.pale, 0, 0.28, -0.9 + i * 0.9)); f.soft(0.4, 0.06, 0.24, 0.03, C.cloth, -0.22, 0.33, 0); f.rod(0.02, 0.02, 3, C.bamboo, 0.36, 0.4, 0, H, 0.06); K.andon(f, 0, 0.2, 1.75, 0.8, {}) })); return (t) => { const s = long * (0.66 + 0.24 * sin(t / 190)); drift(g, s, -1.12 + 0.02 * sin(t * 1.1), 0.7 * sin(t / 40)); g.rotation.z = 0.02 * sin(t * 0.9) } })
    // lanterns on the river, only when it is dark
    for (let n = 0; n < 14; n++) S.mover((g) => { g.userData.passes = true; g.add(Shapes.form((f) => floats(f))); return (t, dt, night) => { g.visible = night > 0.45; const s = (long * (n * 0.0714 + 0.02 * sin(n * 5)) + t * 0.16) % long; const edge = min(1, s / 2, (long - s) / 2); g.scale.setScalar(max(0.01, edge)); drift(g, s, -1.14 + 0.012 * sin(t * 1.7 + n), 1.9 * sin(n * 2.3) + 0.4 * sin(t / 9 + n)); g.rotation.y += t * 0.1 + n } })
  }

  // ----- what one hears -----
  const tools = () => window.StreetSound.tools; let spots = null; let steps = 0; let stream = null
  const PLAY = {
    // 鶯 in the plum and cherry trees, cicadas, a scops owl on summer nights, a dry wind in the reeds, crickets, snow falling off a branch, the bamboo that tips over (鹿威し)
    warbler: (to, t) => { const { slide } = tools(); slide(to, t, 'sine', [1650, 1660], 0.75, 0.1); slide(to, t + 0.8, 'sine', [2500, 3500, 2300], 0.16, 0.16); slide(to, t + 0.98, 'sine', [2900, 2050], 0.2, 0.13); return 7 + random() * 9 },
    higurashi: (to, t) => { const { slide } = tools(); for (let i = 0; i < 14; i++) slide(to, t + i * 0.105 + i * i * 0.004, 'sine', [3900 - i * 30, 3500 - i * 40], 0.07, 0.075 * (1 - i / 16)); return 5 + random() * 6 },
    frogs: (to, t) => { const { slide } = tools(); for (let i = 0; i < 5; i++) slide(to, t + i * 0.19, 'triangle', [820 + random() * 90, 760], 0.09, 0.05); return 1.5 + random() * 3 },
    crickets: (to, t) => { const { slide } = tools(); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) slide(to, t + k * 0.55 + i * 0.045, 'sine', [4300, 4350], 0.03, 0.05); return 2.4 + random() * 2 },
    shishi: (to, t) => { const { slide, puff } = tools(); slide(to, t, 'triangle', [520, 390], 0.12, 0.34); puff(to, t, 0.05, 0.3, 900, 2); slide(to, t + 0.02, 'sine', [1040, 800], 0.07, 0.1); return 13 + random() * 7 },
    bamboo: (to, t) => { const { puff, slide } = tools(); puff(to, t, 3.4, 0.05, 2400, 0.4); if (random() < 0.5) slide(to, t + 1 + random(), 'triangle', [330, 290], 0.12, 0.12); return 3 + random() * 2 },
    snow: (to, t) => { const { puff } = tools(); puff(to, t, 0.5, 0.07, 380, 0.7); return 14 + random() * 16 },
    chime: (to, t) => { const { slide } = tools(); const p = 2500 + random() * 500; slide(to, t, 'sine', [p, p], 1.8, 0.05); slide(to, t + 0.02, 'sine', [p * 2.6, p * 2.6], 0.6, 0.02); return 4 + random() * 7 },
    geta: (to, t) => { const { slide } = tools(); for (let i = 0; i < 6; i++) slide(to, t + i * 0.42, 'triangle', [i % 2 ? 780 : 690, 600], 0.05, 0.09); return 12 + random() * 14 }
  }
  function gong () { if (!Sound.ctx || !tools()) return; const { from, slide, puff } = tools(); const t = Sound.ctx.currentTime + 0.88; const to = from(0.75, 0, 0.8); for (const [k, a, long] of [[1, 0.55, 11], [1.006, 0.3, 11], [2.03, 0.26, 7], [2.71, 0.16, 5], [4.2, 0.07, 2.5]]) slide(to, t, 'sine', [92 * k * 1.012, 92 * k], long, a); puff(to, t, 0.14, 0.2, 380) }
  A.gong = gong
  function find () {
    const p = (on, x, z) => M.spot(on, x, z).v; const day = (h) => h > 5.5 && h < 18.5; const night = (h) => !day(h); spots = []; const put = (what, v, reach, loud, when = () => true) => spots.push({ what, v, reach, loud, when, next: random() * 5 })
    put('warbler', p('haru', 4, 9), 13, 0.4, day); put('warbler', p('kiyo', 5, -9), 14, 0.42, day); put('higurashi', p('take', 6, 6), 15, 0.3, (h) => h > 15.5 && h < 19.5); put('higurashi', p('kamo', 12, 2), 13, 0.24, day); put('frogs', p('kamo', 0, 3), 11, 0.35, night); put('bamboo', p('take', 1, 2), 11, 0.6); put('crickets', p('ogura', -4, 8), 13, 0.4, (h) => h > 17 || h < 5); put('crickets', p('kin', 4, 11), 12, 0.36, (h) => h > 17 || h < 5)
    put('shishi', p('kin', -3, 9), 10, 0.5); put('shishi', KyotoSpots.at('shino', 0, 0).v, 5, 0.3); put('snow', p('inari', 4, 2), 13, 0.5); put('snow', p('yuki', -9, 6), 12, 0.4); put('chime', KyotoSpots.at('akane', 0, 3.4).v, 8, 0.4); put('geta', p('gion', 0, 4), 8, 0.4, (h) => h > 16.5 || h < 1); put('chime', p('kamo', -6, 0), 9, 0.3)
  }
  const place = (v, y = 65.2) => { const [x, z] = M.flat(v); return { x: planet.mid[0] + x, z: planet.mid[1] + z, y } }
  A.hear = (dt, here, who, hour) => { // like StreetSound.tick
    if (!Sound.ctx || !tools()) return; const there = here === 'kyoto' && who.placed && who.pos.x < 5000; const { ctx } = Sound; steps += dt
    const v = there ? Walk.way(planet, who.pos.x, who.pos.z) : null
    if (there && !stream) { const s = ctx.createBufferSource(); s.buffer = tools().noise(); s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.4; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); const at = Sound.at(place(v)); g.connect(at); s.start(); stream = { s, g, f, at } }
    if (stream && there && random() < 0.1) { let best = null; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; const q = Walk.along(v, Walk.turned(v, [sin(a), 0, Math.cos(a)]), 3 / (planet.r + 1))[0]; const far = max(0, L.river(q)); if (!best || far < best.far) best = { far, q } } if (L.river(v) > 0.6) Sound.move(stream.at, place(best.q), true) } // from where the water is
    if (stream) { const d = there ? min(max(0, L.river(v)), M.apart(v, M.spot('kiyo', 11.6, -1).v) - 1) : 99; stream.g.gain.setTargetAtTime(there ? 0.05 * max(0, 1 - max(0, d) / 9) ** 1.5 : 0, ctx.currentTime, 0.6); stream.f.frequency.setTargetAtTime(850 + 250 * sin(ctx.currentTime * 0.6), ctx.currentTime, 0.5); if (!there && stream.g.gain.value < 0.0004) { stream.s.stop(); stream = null } }
    if (!there || steps < 0.12) return; steps = 0; if (!spots) find(); const t = ctx.currentTime
    for (const s of spots) { if (t < s.next || !s.when(hour)) continue; const d = M.apart(v, s.v); if (d > s.reach) { s.next = t + 0.5; continue } const off = d / s.reach; s.next = t + PLAY[s.what](tools().from(s.loud * (1 - off) ** 1.4, off, 0.35, place(s.v, /warbler|higurashi/.test(s.what) ? 68 : 65.3)), t + 0.03) }
  }
  void acos
  return A
})()
window.KyotoAir = KyotoAir
