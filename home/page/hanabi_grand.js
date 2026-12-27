// The night of the great fireworks, once a month (season.js): shells as wide as a ward, over every ward of Tokyo at once. Nothing of it is
// kept as a list of sparks: one small set of stars serves for every shell there is, and the graphics card works out from the shell's own few
// numbers where each star is. A programme of four minutes, over and over till morning: a volley to begin with, waves of colour that go
// round the city, a silence and one enormous shell, flowers of flowers, a fall of sparks from the expressway, golden willows, the finale.
/* global HanabiTime, Season, Shapes, Shuto, Planet, THREE, TokyoMap */
'use strict'
const HanabiGrand = (() => {
  const { PI, sin, cos, min, max, floor, exp, hypot, abs } = Math; const node = typeof document === 'undefined'
  const G = { flash: { much: 0, r: 1, g: 1, b: 1 }, LONG: 240 }
  const STARS = 1400; const SEG = 7; const POOL = 150; const PUFFS = 200; const REACH = 76 // how many blocks away a place still counts
  // colours, as light: vermilion, gold, emerald, blue, violet, silver, rose, lemon, aqua, brocade
  const INK = [[1, 0.13, 0.05], [1, 0.62, 0.12], [0.08, 1, 0.42], [0.1, 0.38, 1], [0.62, 0.16, 1], [0.82, 0.92, 1], [1, 0.16, 0.5], [1, 0.95, 0.3], [0.1, 0.95, 1], [1, 0.5, 0.12]]
  const KIND = { peony: 0, kiku: 1, willow: 2, thousand: 3, palm: 4, ring: 5, shape: 6, comet: 7, fan: 8, cross: 9, falls: 10, salute: 11 }
  const LIFE = [3.4, 4.6, 9.5, 5.2, 4.6, 3.4, 4.2, 2.1, 2.6, 3.8, 14, 2.4]; const MANY = [560, 700, 1400, 1300, 620, 360, 300, 60, 240, 900, 1400, 420]
  const FORM = { heart: (a) => [1.02 * sin(a) ** 3, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 15], star: (a) => { const k = a / (2 * PI) * 10; const i = floor(k); const u = k - i; const p = (j) => { const r = j % 2 ? 0.42 : 1; return [r * sin(j * PI / 5), r * cos(j * PI / 5)] }; const [m, n] = [p(i), p(i + 1)]; return [m[0] + (n[0] - m[0]) * u, m[1] + (n[1] - m[1]) * u] }, smile: (a) => { const u = a / (2 * PI); if (u < 0.62) return [cos(a / 0.62), sin(a / 0.62)]; if (u < 0.84) { const w = PI * (1.15 + 0.7 * (u - 0.62) / 0.22); return [0.6 * cos(w), 0.6 * sin(w)] } const s = u < 0.92 ? -1 : 1; const w = (u * 25) * PI; return [s * 0.34 + 0.07 * cos(w), 0.3 + 0.12 * sin(w)] }, moon: (a) => (a < PI * 1.3 ? [cos(a / 1.3 * 1.5 + 0.8), sin(a / 1.3 * 1.5 + 0.8)] : [0.35 + 0.72 * cos((a - PI * 1.3) / 0.7 * 1.3 + 1.2), 0.1 + 0.72 * sin((a - PI * 1.3) / 0.7 * 1.3 + 1.2)]) }; const FORMS = Object.keys(FORM)

  // ----- the programme: what one place sends up, [when, kind, across, how high, how far back, radius, colour, colour it turns to, more] -----
  const HIGH = 41
  function programme (site, round) { // site: which place; the waves go round by it. round: which time it is played
    const dice = Shapes.random(97 + site * 131 + round * 17); for (let i = 0; i < 4; i++) dice(); const E = []; const r = (a, b) => a + (b - a) * dice(); const one = (l) => l[floor(dice() * l.length)]
    const up = (t, kind, x, y, z, R, a, b = a, more = 0) => E.push({ t, kind: KIND[kind], x, y, z, R, a, b, more, lift: kind === 'fan' || kind === 'falls' || kind === 'comet' ? 0 : 1.9, seed: dice() })
    const wave = site * 0.37 % 1.6
    // 1. everything at once
    for (let k = 0; k < 7; k++) up(0.1 * k, 'fan', (k - 3) * 3.4, 6, 0, 24, 1, 9, (k - 3) * 0.16); for (const k of [-1, 0, 1]) up(3 + abs(k) * 0.35, 'willow', k * 15, HIGH + 7 - abs(k) * 5, 0, 23, 9, 1); for (let k = 0; k < 9; k++) up(8 + k * 0.17, 'kiku', (k - 4) * 6.5, HIGH - 6 + 8 * sin(k * 1.9), r(-6, 6), 13, [0, 3, 6, 2, 1][k % 5], 5); up(11, 'peony', 0, HIGH + 6, 0, 24, 0, 1, 1); for (let k = 0; k < 6; k++) up(12.6 + k * 0.12, 'salute', r(-20, 20), HIGH + r(-6, 8), 0, 9, 5)
    // 2. waves of two colours that run round the city
    const PAIR = [[0, 1], [3, 8], [6, 5], [2, 7], [4, 6], [1, 0]]
    for (let k = 0; k < 17; k++) { const [a, b] = PAIR[floor(k / 3) % 6]; const t = 18 + k * 2.35 + wave; const side = k % 2 ? 1 : -1; up(t, k % 3 === 2 ? 'ring' : 'peony', side * r(5, 14), HIGH + r(-5, 6), r(-5, 5), r(15, 20), a, b, k % 3 === 0 ? 1 : 0); up(t + 0.5, k % 2 ? 'kiku' : 'peony', -side * r(6, 15), HIGH - 9 + r(-3, 3), r(-5, 5), r(10, 13), b, a); if (k % 4 === 1) for (const q of [-1, 0, 1]) up(t + 0.9, 'fan', q * 5, 6, 0, 17, a, b, q * 0.22) }
    // 3. silence; one line of light goes up, and up; then the greatest of all (at every other place)
    if (site % 2 === round % 2) up(66, 'willow', 0, HIGH + 19, 0, 42, 9, 1, 2); else up(69.5, 'kiku', 0, HIGH + 10, 0, 32, 5, 3, 1)
    // 4. flowers that burst into flowers, things one knows, stars that part in four
    for (let k = 0; k < 6; k++) { const t = 80 + k * 6.2 + wave; up(t, 'thousand', k % 2 ? 11 : -11, HIGH + r(-3, 5), r(-4, 4), r(18, 22), k % 3 === 0 ? 5 : one([0, 2, 3, 6]), one([1, 7, 8, 4])); up(t + 1.7, 'cross', k % 2 ? -13 : 13, HIGH - 4, 0, 16, one([1, 7]), one([0, 3, 2])); up(t + 3.2, 'shape', 0, HIGH - 1, 0, 14, [6, 1, 7, 7, 6, 1][k], [0, 7, 1, 5, 6, 1][k], [0, 1, 2, 3, 0, 1][k]); up(t + 4.4, 'palm', r(-16, 16), HIGH, 0, 19, one([1, 9]), one([2, 0, 3])) }
    // 5. sparks fall from the expressway (tick() puts them there), fans sweep to and fro
    for (let k = 0; k < 26; k++) up(120 + k * 0.95 + wave * 0.5, 'fan', 13 * sin(k * 0.62), 6, 0, 18 + 5 * sin(k * 1.3), [1, 6, 8, 5][floor(k / 7) % 4], 9, 0.42 * sin(k * 0.62)); for (let k = 0; k < 6; k++) up(124 + k * 3.9, 'ring', r(-14, 14), HIGH + 3, 0, 16, one([3, 4, 8]), 5, 1)
    // 6. only gold, slowly
    for (let k = 0; k < 8; k++) up(151 + k * 3.6 + wave, 'willow', [0, -17, 15, -8, 19, -20, 7, 0][k], HIGH + [5, -4, 0, 8, -6, 2, 9, 12][k], r(-6, 6), [22, 17, 18, 20, 16, 18, 21, 29][k], 9, k % 3 === 2 ? 5 : 1)
    // 7. the finale: faster and faster, low, high and highest, till the sky is one light
    for (let t = 186, k = 0; t < 222; k++) { const p = (t - 186) / 36; const kind = ['peony', 'kiku', 'peony', 'thousand', 'kiku', 'cross', 'palm'][k % 7]; up(t, kind, r(-24, 24), HIGH - 8 + 18 * dice(), r(-8, 8), r(12, 19) + 4 * p, floor(dice() * 9), floor(dice() * 9), k % 3 ? 0 : 1); if (k % 3 === 0) up(t + 0.1, 'fan', r(-16, 16), 6, 0, 20, one([1, 5, 6]), 9, r(-0.4, 0.4)); if (p > 0.45 && k % 2) up(t + 0.2, 'salute', r(-24, 24), HIGH + r(-10, 10), 0, 9, 5); t += 1.15 - 0.72 * p }
    for (let k = 0; k < 7; k++) up(221.5 + 0.22 * k, 'willow', (k - 3) * 9, HIGH + 8 - 3 * abs(k - 3), (k % 3 - 1) * 8, 25, 9, k % 2 ? 5 : 1, 2); for (let k = 0; k < 14; k++) up(224 + k * 0.13, 'salute', r(-28, 28), HIGH + r(-6, 16), r(-8, 8), 10, 5)
    return E.sort((p, q) => p.t - q.t)
  }
  G.programme = programme; G.KIND = KIND
  // where they are sent up: two places in every ward
  let places = null; G.places = () => places || (places = TokyoMap.WARDS.flatMap((w, k) => [[-15, -9], [14, 9]].map((p) => { const v = TokyoMap.way(k, p[0], p[1]); const c = TokyoMap.way(k, 0, 0); const d = c[0] * v[0] + c[1] * v[1] + c[2] * v[2]; let z = c.map((q, i) => q - v[i] * d); const l = hypot(...z) || 1; z = z.map((q) => q / l); return { v, z, x: [v[1] * z[2] - v[2] * z[1], v[2] * z[0] - v[0] * z[2], v[0] * z[1] - v[1] * z[0]] } })))

  // ----- the picture -----
  const VERT = `attribute vec4 star; attribute vec3 other; uniform vec3 at, east, up, north, ink, turned; uniform vec4 shell; uniform float age, life; varying vec3 tint; varying vec3 q;
// shell: kind, radius, more, seed
vec3 flight(float a, out float fall) { float k = shell.x, R = shell.y; vec3 d = star.xyz; fall = 0.;
  if (k < .5) { fall = .42 * a * a; return d * R * (1. - exp(-2.7 * a)); }                                              // peony
  if (k < 1.5) { fall = .5 * a * a; return d * R * (.93 + .14 * star.w) * (1. - exp(-1.9 * a)); }                      // chrysanthemum
  if (k < 2.5) { float e = 1. - exp(-1.25 * a); fall = R * .021 * a * a + .05 * a * a * a * .3; return d * R * (.72 + .34 * star.w) * e; } // willow
  if (k < 3.5) { float n = floor(star.w * 38.); vec3 c = normalize(fract(sin(vec3(n * 12.9, n * 78.2, n * 37.7) + shell.w * 9.) * 4375.85) - .5) * R * (.45 + .5 * fract(n * .618)); float b = max(0., a - 1.35 - .5 * fract(n * .381)); fall = .3 * a * a; return c * (1. - exp(-2.2 * a)) + d * R * .24 * (1. - exp(-3.4 * b)); } // a thousand flowers
  if (k < 4.5) { float n = floor(star.w * 15.); vec3 c = normalize(fract(sin(vec3(n * 12.9, n * 78.2, n * 37.7) + shell.w * 5.) * 4375.85) - .5 + vec3(0., .22, 0.)); fall = .95 * a * a; return (c + d * .045 * (.3 + a)) * R * (.55 + .5 * fract(star.w * 97.)) * (1. - exp(-1.7 * a)); } // palm
  if (k < 5.5) { float w = star.w * 6.2832; vec3 r = vec3(cos(w), 0., sin(w)); float s = .5 + shell.w; r = vec3(r.x, r.z * sin(s), r.z * cos(s)); fall = .4 * a * a; return mix(r, d * .42, step(.72, fract(star.w * 71.))) * R * (1. - exp(-2.4 * a)); } // a ring round a ball
  if (k < 6.5) { fall = .3 * a * a; return vec3(other.xy, other.z * .12) * R * (1. - exp(-2.3 * a)); }                    // things one knows
  if (k < 7.5) { return vec3(0.); }                                                                                    // comet: on its way up
  if (k < 8.5) { float w = shell.z + (star.w - .5) * .62; fall = 3.1 * a * a; return vec3(sin(w), cos(w), d.z * .07) * R * (.45 + .75 * fract(star.w * 53.)) * (1. - exp(-1.5 * a)) * 1.35; } // a fan from the ground
  if (k < 9.5) { float n = floor(star.w * 90.); vec3 c = normalize(fract(sin(vec3(n * 12.9, n * 78.2, n * 37.7) + shell.w * 7.) * 4375.85) - .5); float b = max(0., a - 1.15); vec3 e = normalize(cross(c, vec3(.3, .8, .5))); vec3 g = cross(c, e); float h = floor(fract(star.w * 90.) * 4.) * 1.5708; fall = .4 * a * a; return c * R * .72 * (1. - exp(-2. * a)) + (e * cos(h) + g * sin(h)) * R * .34 * (1. - exp(-2.6 * b)); } // stars that part in four
  if (k < 10.5) { fall = .75 * a * a; return vec3((star.w - .5) * shell.y * 2. + d.x * .5 * a, -.2 * a, d.z * .35 * a); }      // the fall of sparks
  fall = .2 * a * a; return d * R * (1. - exp(-6. * a)); }                                                              // a flash
void main() { float k = shell.x; float rnd = fract(star.w * 317.7), own = age, live = life; gl_Position = vec4(2., 2., 2., 1.); tint = vec3(0.); q = vec3(0.);
  if (k > 9.5 && k < 10.5) { live = 2.1 + rnd; float born = fract(star.w * 911.3) * live; float cyc = age + born; own = mod(cyc, live); if (age - own < -.01 || age - own > life - 2.6) return; } else live *= .74 + .26 * rnd;
  if (own < 0. || own >= live) return; float lag = position.x; float reach = k < .5 ? .16 : k < 1.5 ? .62 : k < 2.5 ? 1.75 : k < 3.5 ? .22 : k < 4.5 ? .7 : k < 6.5 ? .13 : k < 7.5 ? .5 : k < 8.5 ? .42 : k < 9.5 ? .32 : k < 10.5 ? .3 : .05;
  float a = max(0., own - lag * min(own, reach)); float fall; vec3 p = flight(a, fall); float fall2; vec3 p2 = flight(a + .03, fall2); 
  if (k > 6.5 && k < 7.5) { float w = clamp(a / life, 0., 1.); float s = 1. - pow(1. - w, 1.7); float s2 = 1. - pow(1. - min(1., w + .02), 1.7); p = vec3(star.x * .16 * lag, shell.y * s, star.z * .16 * lag); p2 = vec3(p.x, shell.y * s2 + .02, p.z); }
  mat3 F = mat3(east, up, north); vec3 w0 = at + F * p - up * fall, w1 = at + F * p2 - up * fall2; vec4 v = viewMatrix * vec4(w0, 1.), v2 = viewMatrix * vec4(w1, 1.); if (v.z > -.2) return; float far = -v.z;
  vec2 along = v2.xy / -v2.z - v.xy / far; along = length(along) < 1e-6 ? vec2(1., 0.) : normalize(along); float u = own / live; float wide = (k > 1.5 && k < 2.5 ? .06 : k > 3.5 && k < 4.5 ? .13 : k > 6.5 && k < 7.5 ? .1 : k > 9.5 && k < 10.5 ? .05 : .085) * (1. - .55 * lag) * (1. + .012 * far); float grain = max(wide, far * .0013);
  v.xy += vec2(-along.y, along.x) * position.y * grain + along * (position.x < .001 ? grain * .9 : 0.); gl_Position = projectionMatrix * v;
  vec3 c = mix(ink, turned, smoothstep(.34, .52, u + .1 * rnd)); float hot = exp(-own * 5.); float gold = k > 1.5 && k < 2.5 ? 1. : 0.;
  float much = 1. - smoothstep(k > 1.5 && k < 2.5 ? .72 : .6, 1., u); float blink = .5 + .5 * sin(own * (24. + 30. * rnd) + star.w * 400.);
  if (gold > .5) { c = mix(ink, vec3(1., .33, .07), smoothstep(.2, .95, u)); much *= .55 + .75 * pow(blink, 3.) * smoothstep(.12, .4, u) + .3 * (1. - u); if (shell.z > 1.5) much *= 1.15; }
  if (k < 1.5 && shell.z > .5 && u > .45) much *= .25 + 1.7 * pow(blink, 5.);                                              // it ends in glitter
  if (k > 2.5 && k < 3.5) much *= mix(.35, 1.35, step(1.35 + .5 * fract(floor(star.w * 38.) * .381), own)); if (k > 9.5 && k < 10.5) { c = mix(vec3(1., .96, .82), vec3(1., .6, .2), u); much *= .8; } if (k > 10.5) { c = vec3(1.); much = exp(-own * 3.) + .8 * pow(blink, 9.); }
  c = mix(c, vec3(1., .97, .88), min(1., hot * 1.)); c = mix(c, c * vec3(1., .72, .42), lag * .6);
  tint = c * much * (1. - lag * lag * .85) * (1. + 1.1 * hot) * (wide / grain) * (k > 1.5 && k < 2.5 ? 1.05 : 1.25); q = vec3(position.y, lag, 0.); }`
  const FRAG = 'varying vec3 tint; varying vec3 q; void main() { float d = abs(q.x); float l = (1. - smoothstep(.12, 1., d)) * .72 + (1. - smoothstep(0., .42, d)) * .7; gl_FragColor = vec4(tint * l + vec3(1.) * dot(tint, vec3(.33)) * (1. - smoothstep(0., .3, d)) * (1. - q.y) * .22, 1.); }'
  const PVERT = 'attribute vec4 spot; attribute vec4 look; varying vec2 q; varying vec4 tint; void main() { q = position.xy; tint = look; vec4 v = viewMatrix * vec4(spot.xyz, 1.); v.xy += position.xy * spot.w; gl_Position = look.a <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * v; }'
  const PFRAG = 'varying vec2 q; varying vec4 tint; void main() { float r = length(q); if (r > 1.) discard; float m = 1. - r; gl_FragColor = vec4(tint.rgb * (m * m * .75 + pow(m, 7.) * .9) * tint.a, 1.); }'
  let group = null; const pool = []; let puffs = null; let spots; let looks; let flakes = []
  const night = { transparent: true, depthWrite: false, side: node ? 2 : THREE.DoubleSide, defines: { STRAIGHT: '' } }; const add = () => ({ blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })
  function build (scene) {
    group = new THREE.Group(); const dice = Shapes.random(4711); const star = new Float32Array(STARS * 4)
    for (let i = 0; i < STARS; i++) { const y = 1 - 2 * (i * 0.7548776662 % 1); const a = 2 * PI * (i * 0.569840291 % 1); const s = Math.sqrt(1 - y * y); star.set([s * cos(a), y, s * sin(a), dice()], i * 4) }
    const strip = []; const index = []; for (let j = 0; j <= SEG; j++) { strip.push(j / SEG, -1, 0, j / SEG, 1, 0); if (j) index.push(j * 2 - 2, j * 2 - 1, j * 2, j * 2, j * 2 - 1, j * 2 + 1) }
    const own = { position: new THREE.Float32BufferAttribute(strip, 3), star: new THREE.InstancedBufferAttribute(star, 4) }; const shapes = FORMS.map((name) => { const l = new Float32Array(MANY[6] * 3); for (let i = 0; i < MANY[6]; i++) { const [x, y] = FORM[name](i / MANY[6] * 2 * PI); l.set([x, y, dice() * 2 - 1], i * 3) } return new THREE.InstancedBufferAttribute(l, 3) }); const none = new THREE.InstancedBufferAttribute(new Float32Array(STARS * 3), 3)
    const make = (other) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(index); g.setAttribute('position', own.position); g.setAttribute('star', own.star); g.setAttribute('other', other); return g }
    // (a geometry of its own for every shell, for how many stars it has; the numbers in it are the same few kilobytes for all)
    for (let i = 0; i < POOL; i++) { const v = () => ({ value: new THREE.Vector3() }); const U = { at: v(), east: v(), up: v(), north: v(), ink: v(), turned: v(), shell: { value: new THREE.Vector4() }, age: { value: 0 }, life: { value: 1 } }; const m = new THREE.Mesh(make(none), new THREE.ShaderMaterial({ ...night, ...add(), uniforms: U, vertexShader: VERT, fragmentShader: FRAG })); m.frustumCulled = false; m.renderOrder = 9; m.visible = false; group.add(m); pool.push({ m, U, e: null }) }
    G.shapes = shapes; G.none = none
    const p = new THREE.InstancedBufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); spots = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4); looks = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4); spots.setUsage(THREE.DynamicDrawUsage); looks.setUsage(THREE.DynamicDrawUsage); p.setAttribute('spot', spots); p.setAttribute('look', looks); p.instanceCount = 0
    puffs = new THREE.Mesh(p, new THREE.ShaderMaterial({ ...night, ...add(), vertexShader: PVERT, fragmentShader: PFRAG })); puffs.frustumCulled = false; puffs.renderOrder = 8; group.add(puffs); scene.add(group)
  }

  // ----- as it goes -----
  const lists = new Map(); const show = (site, round) => { const key = site + ':' + round; if (!lists.has(key)) { if (lists.size > 60) lists.clear(); lists.set(key, programme(site, round)) } return lists.get(key) }
  let last = -1; let falls = null; const eye = new THREE.Vector3()
  const lineOfFalls = () => { if (falls) return falls; const S = Shuto; falls = []; for (let s = 8; s < S.loop.long; s += 15) { const c = S.spot(S.loop, s); falls.push({ v: c.v, t: c.t, h: c.h }) } return falls }
  G.age = (now) => now % G.LONG
  // now: seconds since half past six; null: none tonight. where: which planet one is on
  G.tick = (scene, dt, here, flying, camera) => {
    const F = G.flash; F.much *= exp(-dt * 3.4); let now = here === 'tokyo' && !flying ? HanabiTime.at() : -1; if (now >= 0 && !Season.hanabi(new Date(), (now / 3600 + 18.5) % 24)) now = -1; if (G.force !== undefined && here === 'tokyo') now = G.force += dt
    if (now < 0) { if (group && group.visible) { group.visible = false; for (const p of pool) { p.e = null; p.m.visible = false } flakes = [] } last = -1; return }
    if (!group) build(scene); group.visible = true; const o = Planet.get('tokyo'); const R = o.r + 1; const [sx, sy, sz] = o.space; eye.copy(camera.position); if (G.ears) G.ears(eye); const ex = (eye.x - sx); const ey = (eye.y - sy); const ez = (eye.z - sz); const el = hypot(ex, ey, ez)
    const round = floor(now / G.LONG); const t = now % G.LONG; if (last < 0 || now < last || now - last > 2) last = now - 0.05; const from = last % G.LONG > t ? 0 : last % G.LONG; last = now
    const near = G.places().map((p, i) => ({ p, i, far: Math.acos(max(-1, min(1, (p.v[0] * ex + p.v[1] * ey + p.v[2] * ez) / el))) * R })).filter((q) => q.far < REACH).sort((a, b) => a.far - b.far)
    const light = (e, w, power) => { const c = INK[e.a]; const d = hypot(w[0] - eye.x, w[1] - eye.y, w[2] - eye.z); const k = power * min(1, 46 / d); if (k > F.much * 0.4) { const m = k / (k + F.much); F.r += (c[0] - F.r) * m; F.g += (c[1] - F.g) * m; F.b += (c[2] - F.b) * m } F.much = min(1.5, F.much + k) }
    const start = (e, frame, w, rank) => { // a shell opens: the free one, or whichever is nearest its end
      let best = pool.find((p) => !p.e); if (!best) { best = pool.reduce((a, b) => (a.U.age.value / a.U.life.value > b.U.age.value / b.U.life.value ? a : b)); if (best.U.age.value / best.U.life.value < 0.5 && rank > 3) return }
      const { m, U } = best; best.e = e; U.at.value.set(...w); U.east.value.set(...frame.x); U.up.value.set(...frame.v); U.north.value.set(...frame.z); U.ink.value.set(...INK[e.a]); U.turned.value.set(...INK[e.b]); U.shell.value.set(e.kind, e.R, e.more, e.seed); U.age.value = 0; U.life.value = LIFE[e.kind] * (e.kind === KIND.willow && e.more === 2 ? 1.25 : 1)
      m.geometry.setAttribute('other', e.kind === KIND.shape ? G.shapes[e.more] : G.none); m.geometry.instanceCount = floor(MANY[e.kind] * (e.R > 26 ? 1 : rank < 2 ? 1 : rank < 5 ? 0.72 : 0.5)); m.visible = true
    }
    near.forEach(({ p, i }, rank) => {
      for (const e of show(i, round)) {
        if (e.t > t + 2.2) break; const w = [0, 1, 2].map((k) => [sx, sy, sz][k] + p.v[k] * (R + e.y) + p.x[k] * e.x + p.z[k] * e.z)
        if (e.lift && e.t - e.lift > from && e.t - e.lift <= t && (e.kind !== KIND.salute)) { const foot = [0, 1, 2].map((k) => w[k] - p.v[k] * (e.y - 8)); start({ kind: KIND.comet, R: e.y - 8, a: 9, b: 1, more: 0, seed: e.seed }, p, foot, rank + 2); heard('rise', w, e) }
        if (e.t <= from || e.t > t) continue; start(e, p, w, rank); const big = e.R / 18
        if (e.lift) { flakes.push({ w, c: INK[e.a], age: 0, life: 0.55, size: e.R * 1.5, much: e.kind === KIND.salute ? 1.5 : 0.8 }, { w, c: INK[e.a], age: 0, life: 7 + 4 * big, size: e.R * 0.75, much: 0.05, up: p.v, smoke: true }); light(e, w, (e.kind === KIND.salute ? 0.5 : 0.62) * big); heard('burst', w, e) } else { light(e, w, 0.12); if (e.kind === KIND.fan) heard('fan', w, e) }
      }
    })
    if (from < 121 && t >= 121 || from < 134 && t >= 134) for (const c of lineOfFalls()) { const d = Math.acos(max(-1, min(1, (c.v[0] * ex + c.v[1] * ey + c.v[2] * ez) / el))) * R; if (d < 42) start({ kind: KIND.falls, R: 7.6, a: 7, b: 1, more: 0, seed: 0 }, { x: c.t, v: c.v, z: [c.t[1] * c.v[2] - c.t[2] * c.v[1], c.t[2] * c.v[0] - c.t[0] * c.v[2], c.t[0] * c.v[1] - c.t[1] * c.v[0]] }, [0, 1, 2].map((k) => [sx, sy, sz][k] + c.v[k] * (R + c.h - 0.1)), 0) }
    for (const q of pool) if (q.e) { q.U.age.value += dt; if (q.U.age.value >= q.U.life.value) { q.e = null; q.m.visible = false } }
    // what glows in the air: the flash itself, and the smoke, which takes on the light of whatever bursts next
    if (flakes.length > PUFFS) flakes.splice(0, flakes.length - PUFFS); let n = 0; flakes = flakes.filter((q) => (q.age += dt) < q.life)
    for (const q of flakes) { const u = q.age / q.life; const drift = q.smoke ? q.age * 0.5 : 0; const k = q.smoke ? q.much * (1 - u) * min(1, q.age * 1.5) * (1 + 3.2 * F.much) : q.much * (1 - u) ** 3; const c = q.smoke ? [(q.c[0] + F.r) / 2 + 0.2, (q.c[1] + F.g) / 2 + 0.2, (q.c[2] + F.b) / 2 + 0.25] : q.c; spots.array.set([q.w[0] + (q.up ? -q.up[0] * drift : 0) + drift * 0.6, q.w[1] + (q.up ? -q.up[1] * drift : 0), q.w[2] + (q.up ? -q.up[2] * drift : 0), q.size * (q.smoke ? 1 + 0.9 * u : 0.5 + u)], n * 4); looks.array.set([...c, k], n * 4); n++ }
    puffs.geometry.instanceCount = n; spots.needsUpdate = looks.needsUpdate = true; G.count = [pool.filter((p) => p.e).length, n]
  }
  const heard = (what, w, e) => { if (G.sound) G.sound(what, w, e) } // hanabi_sound.js
  return G
})()
if (typeof module !== 'undefined') module.exports = HanabiGrand; else window.HanabiGrand = HanabiGrand
