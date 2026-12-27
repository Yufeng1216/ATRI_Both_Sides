// The light of the hour, on every planet: where the sun (or the moon) stands, what it warms and what it leaves cool, its rays between
// houses and trees, the glow round lamps, a flash in the windows and on the water. All of it is laid over the finished drawing
// (ink.js), so no line is smeared; the flat steps of the comic turn with the sun, for the one lamp of the world is moved with it.
// Nothing is drawn twice for it: two passes over a picture a quarter as wide and as high, and a little sum in the last one.
/* global THREE */
'use strict'
const Shine = (() => {
  const S = { on: true }; const v3 = (...a) => new THREE.Vector3(...a)
  // by the hour: the colour of the light itself, what it does to a wall it falls on, and to one it does not
  const LOOK = {
    dawn: { sun: [1, 0.78, 0.66], lit: [1.09, 1, 0.94], shade: [0.93, 0.95, 1.06], rays: 0.85, halo: 0.8 },
    day: { sun: [1, 0.96, 0.86], lit: [1.045, 1.02, 0.965], shade: [0.95, 0.985, 1.05], rays: 0.42, halo: 0.5 },
    dusk: { sun: [1, 0.64, 0.34], lit: [1.17, 0.99, 0.8], shade: [0.83, 0.83, 1.09], rays: 1, halo: 1 },
    night: { sun: [0.66, 0.78, 1], lit: [1.02, 1.03, 1.06], shade: [0.95, 0.97, 1.03], rays: 0.12, halo: 0.3 }
  }
  // and each planet has an air of its own. at: its sun hangs there for ever (heavens.js). ripple: the net of light under water; high: the sun stands at least so high
  const AIR = {
    home: { sun: [1, 0.95, 0.97] }, prince: { sun: [1, 0.9, 0.62], always: 'dusk', much: 0.45, halo: 0, rays: 0, dark: 0.8 }, sponge: { sun: [0.7, 1, 1], ripple: 1, high: 0.95, rays: 1.2, halo: 0.4 },
    wars: { sun: [1, 0.86, 0.62], halo: 0.35, at: [0.2, -1.72] }, tokyo: { sun: [1, 0.98, 0.96] }, bamboo: { sun: [0.97, 1, 0.82], rays: 1.35 }, kyoto: { sun: [1, 0.94, 0.84], rays: 1.15 }
  }
  const TIMES = [[0, 'night'], [4.8, 'night'], [6.4, 'dawn'], [8.8, 'day'], [15.4, 'day'], [17.8, 'dusk'], [18.8, 'dusk'], [20.4, 'night'], [24, 'night']]

  S.GLSL = `
// SHINE: the light of the hour (shine.js)
uniform sampler2D soft; uniform vec4 sunAt; uniform vec3 sunHue, sunLit, sunShade, skyHue; uniform vec4 glow; uniform mat4 out0f; uniform vec2 wave; // sunAt: which way it is from the eye, w: how much of it there is. glow: lamps, rays, colours, halo. wave: the time, light under water
vec3 spot(vec2 a) { return vec3((a * 2. - 1.) * wide, -1.) / max(w(a), 1e-5); }
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5); }
float drift(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1., 0., 0.)), f.x), mix(hash3(i + vec3(0., 1., 0.)), hash3(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(hash3(i + vec3(0., 0., 1.)), hash3(i + vec3(1., 0., 1.)), f.x), mix(hash3(i + vec3(0., 1., 1.)), hash3(i + vec3(1.)), f.x), f.y), f.z); }
float steps(float v, float n) { vec2 q = mat2(.707, .707, -.707, .707) * gl_FragCoord.xy / 5.; float s = v * n; float d = 1. - smoothstep(-.12, .12, length(fract(q) - .5) - .74 * fract(s)); return mix(v, (floor(s) + d) / n, .42); } // light in steps as well, with dots between them
vec3 shine(vec3 k, vec2 at) {
  if (glow.z < .001) return k; // turned off
  float w0 = w(at); float sky = step(w0, SKY); vec3 look = normalize(vec3((at * 2. - 1.) * wide, -1.)); float a0 = texture2D(picture, at).a;
  float body = step(.89, a0) * step(a0, .95), pane = step(.76, a0) * step(a0, .84), wet = step(.27, a0) * step(a0, .33); float z = 1. / max(w0, 1e-5);
  if (sky < .5 && z < 260.) {
    vec2 ex = vec2(px.x * 1.5, 0.), ey = vec2(0., px.y * 1.5); vec3 p = spot(at), r = spot(at + ex) - p, l = p - spot(at - ex), u = spot(at + ey) - p, d = p - spot(at - ey);
    vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d)); float near1 = 1. - smoothstep(90., 260., z);
    float on = smoothstep(-.06, .3, dot(n, sunAt.xyz)); k *= mix(vec3(1.), mix(sunShade, sunLit, on), glow.z * near1 * (1. - body)); // people keep their own colours, passers-by their grey
    if (pane > .5) { vec3 m = reflect(look, n); float s = max(dot(m, sunAt.xyz), 0.); float edge = pow(1. - abs(dot(look, n)), 3.); k = mix(k, skyHue, edge * .34 * near1); k += sunHue * sunAt.w * (smoothstep(.985, .9985, s) * .95 + pow(s, 14.) * .32) * (1. - k * .5); }
    vec3 here = wet > .5 || wave.y > .01 ? (out0f * vec4(p, 1.)).xyz : vec3(0.);
    if (wet > .5 && z < 90.) { vec3 q = here * 5.; vec3 b = vec3(drift(q + wave.x * vec3(.9, .4, .2)), drift(q.yzx * 1.3 - wave.x * .7), drift(q.zxy * 1.1 + wave.x * .5)) - .5; float s = max(dot(reflect(look, normalize(n + b * .34)), sunAt.xyz), 0.); k += sunHue * sunAt.w * smoothstep(.955, .985, s) * .75 * (.08 + .92 * street.w) * smoothstep(.4, .95, (a0 - .27) / .06) * (1. - smoothstep(40., 90., z)); }
    if (wave.y > .01) { vec3 q = here * 1.5; float c = abs(drift(q + wave.x * vec3(.16, .1, .06)) - drift(q * 1.13 + 9. - wave.x * vec3(.1, .14, .05))); float net = 1. - smoothstep(.0, .06, c); k += sunHue * net * .2 * wave.y * smoothstep(.1, .8, on) * (1. - smoothstep(14., 44., z)) * (1. - .5 * body); }
  }
  float c = max(dot(look, sunAt.xyz), 0.); float ring = steps(clamp(pow(c, 26.) * .62 + pow(c, 5.) * .22, 0., 1.), 7.); vec3 add = sunHue * glow.w * sunAt.w * sky * (ring + smoothstep(.9982, .9988, c) * .9);
  vec4 s = texture2D(soft, at); add += s.rgb * glow.x * (1. - .5 * body); float air1 = sky > .5 ? .65 : .22 + .78 * (1. - exp(-z / 14.)); add += sunHue * steps(clamp(s.a, 0., 1.), 8.) * glow.y * air1 * (1. - .75 * body); // the more air between, the more of it one sees
  if (wave.y > .01) { vec3 a1 = normalize(cross(sunAt.xyz, vec3(0., .01, 1.))), a2 = cross(sunAt.xyz, a1); float turn1 = atan(dot(look, a1), dot(look, a2)); float s1 = smoothstep(.42, .8, drift(vec3(turn1 * 9., wave.x * .12, 3.))) * .6 + smoothstep(.45, .8, drift(vec3(turn1 * 23., wave.x * .2, 7.))) * .4; add += sunHue * s1 * pow(c, 1.6) * .42 * wave.y * air1 * (1. - .7 * body); } // down from the face of the water
  return k + (1. - clamp(k, 0., 1.)) * (1. - exp(-add));
}`
  const FULL = 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }'
  // What gives light in the picture: lamps, neon, lit windows (rgb), and the sky near the sun (a)
  const FIND = `varying vec2 at; uniform sampler2D picture, deep; uniform vec2 px, wide; uniform float near, far, least; uniform vec4 sunAt;
void main() { vec4 a = texture2D(picture, at + px * vec2(-1., -1.)), b = texture2D(picture, at + px * vec2(1., -1.)), c = texture2D(picture, at + px * vec2(-1., 1.)), d = texture2D(picture, at + px); vec3 k = (a.rgb + b.rgb + c.rgb + d.rgb) * .25; float m = max(k.r, max(k.g, k.b)); float al = a.a;
  float w0 = 1. / near - texture2D(deep, at).x * (1. / near - 1. / far); float sky = step(w0, .0004); float off = step(w0, .0038); float body = step(.89, al) * step(al, .95);
  float full = m - min(k.r, min(k.g, k.b)); float much = smoothstep(least, 1.02, m + full * .22) * (1. - off) * (1. - .85 * body) * (1. - step(.24, al) * step(al, .36)); vec3 look = normalize(vec3((at * 2. - 1.) * wide, -1.));
  gl_FragColor = vec4(k * much, sky * pow(max(dot(look, sunAt.xyz), 0.), 9.)); }`
  // Two rounds: the light spreads (across, then down) while the bright sky is drawn out away from the sun
  const SPREAD = `varying vec2 at; uniform sampler2D from; uniform vec2 way, sun; uniform float reach, fine;
void main() { vec3 k = texture2D(from, at).rgb * .16; 
  k += (texture2D(from, at + way).rgb + texture2D(from, at - way).rgb) * .15; k += (texture2D(from, at + way * 2.2).rgb + texture2D(from, at - way * 2.2).rgb) * .12; k += (texture2D(from, at + way * 3.8).rgb + texture2D(from, at - way * 3.8).rgb) * .08; k += (texture2D(from, at + way * 6.).rgb + texture2D(from, at - way * 6.).rgb) * .05; k += (texture2D(from, at + way * 9.).rgb + texture2D(from, at - way * 9.).rgb) * .02;
  float a = 0.; if (reach > .001) { vec2 to = (sun - at) * reach; float all = 0.; for (int i = 0; i < 18; i++) { float f = float(i) / 18.; float much = 1. - f * .55; vec2 q = at + to * f * fine; a += texture2D(from, clamp(q, .002, .998)).a * much; all += much; } a /= all; }
  gl_FragColor = vec4(k, a); }`

  let small = null; let other = null; let page; let find; let spread; let scene; let camera; const size = { w: 0, h: 0 }
  const now = { sun: v3(1, 1, 0.5), hue: v3(1, 1, 1), lit: v3(1, 1, 1), shade: v3(1, 1, 1), air: v3(1, 1, 1), much: 0, rays: 0, halo: 0, colours: 1, night: 0, ripple: 0, first: true }
  S.uniforms = () => { S.U = { soft: { value: null }, sunAt: { value: new THREE.Vector4(0, 1, 0, 0) }, sunHue: { value: now.hue }, sunLit: { value: now.lit }, sunShade: { value: now.shade }, skyHue: { value: now.air }, glow: { value: new THREE.Vector4() }, out0f: { value: new THREE.Matrix4() }, wave: { value: new THREE.Vector2() } }; return S.U }
  function make () {
    const same = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false })
    find = same(FIND, { picture: { value: null }, deep: { value: null }, px: { value: new THREE.Vector2() }, wide: { value: null }, near: { value: 1 }, far: { value: 1 }, least: { value: 1 }, sunAt: S.U.sunAt })
    spread = same(SPREAD, { from: { value: null }, way: { value: new THREE.Vector2() }, sun: { value: new THREE.Vector2() }, reach: { value: 0 }, fine: { value: 1 } })
    page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), find); page.frustumCulled = false; scene = new THREE.Scene(); scene.onBeforeRender = () => {}; scene.add(page); camera = new THREE.Camera()
  }
  // Where the light comes from for this eye, and how much of everything there is just now
  S.aim = (eye) => {
    const sun = S.U.sunAt.value; const d = v3().copy(now.sun).transformDirection(eye.matrixWorldInverse); sun.set(d.x, d.y, d.z, now.much)
    S.U.out0f.value.copy(eye.matrixWorld); S.U.glow.value.set(0.5 + 1.5 * now.night, now.rays * now.much, Math.max(0.002, now.colours), now.halo); S.night = now.night; return d
  }
  // The picture is there, its lines are not yet: gather the light of it.
  S.gather = (renderer, draw, picture, U, eye) => {
    if (!S.on) { S.U.glow.value.set(0, 0, 0, 0); return }
    if (!page) make(); const w = Math.max(2, picture.width >> 2); const h = Math.max(2, picture.height >> 2)
    if (size.w !== w || size.h !== h) { for (const t of [small, other]) if (t) t.dispose(); [small, other] = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false })); size.w = w; size.h = h }
    const d = S.aim(eye)
    const f = find.uniforms; f.picture.value = U.picture.value; f.deep.value = U.deep.value; f.px.value.set(1 / picture.width, 1 / picture.height); f.wide.value = U.wide.value; f.near.value = eye.near; f.far.value = eye.far; f.least.value = 1 - 0.5 * now.night
    const pass = (m, to) => { page.material = m; renderer.setRenderTarget(to); draw(scene, camera) }; const was = renderer.autoClear; renderer.autoClear = true; pass(find, small)
    const s = spread.uniforms; const front = Math.max(0, Math.min(1, (-d.z - 0.12) / 0.3)); if (d.z < -0.05) s.sun.value.set(d.x / -d.z / U.wide.value.x * 0.5 + 0.5, d.y / -d.z / U.wide.value.y * 0.5 + 0.5); s.reach.value = front * 0.82 * (S.U.glow.value.y > 0.01 ? 1 : 0)
    s.from.value = small.texture; s.way.value.set(1 / w, 0); s.fine.value = 1; pass(spread, other); s.from.value = other.texture; s.way.value.set(0, 1 / h); s.fine.value = 0.07; pass(spread, small)
    renderer.autoClear = was; S.U.soft.value = small.texture
  }

  const at = (h) => { let i = 1; while (TIMES[i][0] < h) i++; const k = (h - TIMES[i - 1][0]) / (TIMES[i][0] - TIMES[i - 1][0]); return [TIMES[i - 1][1], TIMES[i][1], k * k * (3 - 2 * k)] }
  const STANDS = Math.atan2(0.5, 1) // which way the lamp of the world has always come from: there the sun is at noon
  // Where it stands, over ground that lies flat: [direction, how high]
  S.way = (hour, least = 0.1) => {
    const day = hour > 5.2 && hour < 19.6; const far = day ? (hour - 12.2) / 7 : ((hour + 24 - 12.4) % 24 - 12) / 5; const turn = STANDS + far * 1.45; const high = day ? Math.max(least, Math.cos(far * Math.PI / 2) * 1.05 + 0.02) : 0.62
    return v3(Math.cos(turn) * Math.cos(high), Math.sin(high), Math.sin(turn) * Math.cos(high))
  }
  const to = v3(); const flat = v3()
  S.tick = (t, dt, hour, here, turn, lamp, { night = 0, cover = 0, air = null, flying = false } = {}) => {
    const mine = AIR[here] || AIR.home; const [from, next, far] = mine.always ? [mine.always, mine.always, 0] : at(hour); const a = LOOK[from]; const b = LOOK[next]; const k = now.first ? 1 : 1 - Math.exp(-dt * 0.8); const mix = (x, y) => x + (y - x) * far
    if (mine.at) { const [y, a] = mine.at; const r = Math.sqrt(1 - y * y); flat.set(Math.cos(a) * r, y, Math.sin(a) * r) } else flat.copy(S.way(mine.always ? 17.9 : hour, mine.high || 0.1)); to.copy(flat).applyQuaternion(turn); if (now.first) now.sun.copy(to); else now.sun.lerp(to, 1 - Math.exp(-dt * 5)).normalize()
    now.hue.lerp(to.set(...[0, 1, 2].map((i) => mix(a.sun[i], b.sun[i]) * mine.sun[i])), k); now.lit.lerp(to.set(...[0, 1, 2].map((i) => mix(a.lit[i], b.lit[i]))), k); now.shade.lerp(to.set(...[0, 1, 2].map((i) => mix(a.shade[i], b.shade[i]))), k)
    const clear = 1 - 0.86 * cover; const go = (key, v) => { now[key] += (v - now[key]) * k }
    go('much', clear * (mine.much || 1) * (flying ? 0 : 1)); go('rays', mix(a.rays, b.rays) * (mine.rays ?? 1)); go('halo', mix(a.halo, b.halo) * (mine.halo ?? 1)); go('colours', (0.35 + 0.65 * clear) * (mine.much || 1)); go('night', Math.max(night, mine.dark || 0)); go('ripple', mine.ripple || 0); if (air) now.air.set(air.r, air.g, air.b)
    if (S.U) S.U.wave.value.set(t % 600, now.ripple * (1 - 0.6 * night)); now.first = false
    // the lamp all flat steps go by turns with it, though never so low that streets lie in the dark, and at night it is back where it was
    if (lamp && S.on) { to.copy(flat); to.y = Math.max(to.y, 0.62); to.normalize(); lamp.position.lerp(to.lerp(flat.set(1, 1, 0.5).normalize(), Math.min(1, night * 1.2)).normalize(), now.set ? k : 1); now.set = true }
  }
  return S
})()
if (typeof module !== 'undefined') module.exports = Shine; else window.Shine = Shine
