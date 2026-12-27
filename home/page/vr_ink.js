// The press of the headset: the same comic as in the window (ink.js, mist.js, shine.js: their numbers are used here), made for two eyes and little
// time. One look at every spot instead of four, for the card has already smoothed the edges (vr_stereo.js). Shadows are those of vr_cast.js. Everything is reckoned from the spot
// in the world and from the middle between the eyes, never from the glass before them: so both eyes agree about every line and every dot. Left
// out: the red and blue edges, rays, what a wet street throws back (each eye would see another picture in it). At the end the quiet things:
// dark round the edge while you walk, dark altogether while you are set down somewhere.
/* global THREE, Ink, Shine, Stereo, VrCast */
'use strict'
const VrInk = (() => {
  const V = { calm: 0, shut: 0, glowing: true }; const FULL = 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }'
  const HEAD = `
#define SKY .0004
varying vec2 at; uniform sampler2D picture, deep; uniform float near, far; uniform float eye; uniform vec4 span[2]; uniform vec3 seat[2]; // span: left, right, down, up, how far each eye sees at one block; seat: where it is, from the middle
uniform vec2 dot1; // one dot of the sheet, in halves of it
vec2 to(vec2 p) { return vec2((clamp(p.x, .0006, .9994) + eye) * .5, p.y); }
float w(vec2 p) { return max(0., 1. / near - texture2D(deep, to(p)).x * (1. / near - 1. / far)); }
vec3 gaze(vec2 p) { vec4 s = eye < .5 ? span[0] : span[1]; return vec3(mix(s.x, s.y, p.x), mix(s.z, s.w, p.y), -1.); }
`
  const PRESS = `${HEAD}${Stereo.NET}
uniform sampler2D soft; uniform vec4 air, glow, sunAt, mistHow; uniform vec3 sunHue, sunLit, sunShade, skyHue, mistLeft, mistRight, mistHigh, mistGlow, mistUp, mistEast; uniform mat4 out0f; uniform vec4 quiet; uniform float dots;
uniform vec4 beamAt[2]; uniform vec3 beamWay, beamUp;
float lum(vec3 k) { return dot(k, vec3(.35, .5, .15)); }
float ink(vec2 net, float size, float full) { mat2 m = mat2(.866, .5, -.5, .866); vec2 q = m * net / size; float soft1 = clamp(length(fwidth(q)) * .7, .06, .6); return mix(1. - smoothstep(-soft1, soft1, length(fract(q) - .5) - .74 * sqrt(full)), full, smoothstep(.3, .6, soft1)); } // a dot too small to be seen becomes its grey
float beam(vec3 p) {
  vec3 right = cross(beamWay, beamUp); float all = 0.;
  for (int i = 0; i < 2; i++) { float s = i == 0 ? 1. : -1.; vec3 d = p - beamAt[i].xyz; float ahead = dot(d, beamWay); if (ahead < .04) continue; float a = atan(dot(d, right), ahead) - s * .07; float up = dot(d, beamUp) / ahead; float l = length(d); all += exp(-a * a * 7.5) * (1. - smoothstep(.62, .98, abs(a))) * (1. - smoothstep(-.015, .05, up)) * smoothstep(-1.7, -.28, up) * smoothstep(.04, .5, ahead) / (1. + l * l * .018) * (1. - smoothstep(15., 25., l)); }
  return all * beamAt[0].w;
}
${VrCast.GLSL}
void main() {
  float shut = quiet.y; vec3 look0 = gaze(at); vec3 seat0 = eye < .5 ? seat[0] : seat[1]; if (shut > .995) { gl_FragColor = vec4(.03, .028, .05, 1.); return; }
  // lines: thick round what stands before something further off, thin along folds
  float w0 = w(at); vec4 mine = texture2D(picture, to(at)); vec3 k = mine.rgb; float sky = step(w0, SKY); vec2 px = dot1;
  float r1 = w(at + vec2(px.x, 0.)), l1 = w(at - vec2(px.x, 0.)), u1 = w(at + vec2(0., px.y)), d1 = w(at - vec2(0., px.y)); vec2 o = px * .8;
  float a1 = w(at + o), b1 = w(at - o), a2 = w(at + vec2(o.x, -o.y)), b2 = w(at + vec2(-o.x, o.y)); float top = max(w0, max(max(max(r1, l1), max(u1, d1)), max(max(a1, b1), max(a2, b2)))); float low = min(w0, min(min(min(r1, l1), min(u1, d1)), min(min(a1, b1), min(a2, b2)))); float z = 1. / max(top, SKY);
  float e = max(max(abs(r1 + l1 - 2. * w0) / max(w0, max(r1, l1)), abs(u1 + d1 - 2. * w0) / max(w0, max(u1, d1))), max(abs(a1 + b1 - 2. * w0) / max(w0, max(a1, b1)), abs(a2 + b2 - 2. * w0) / max(w0, max(a2, b2))));
  vec4 whose = mine; if (top > w0 * 1.02) { vec2 q = top == r1 ? vec2(px.x, 0.) : top == l1 ? vec2(-px.x, 0.) : top == u1 ? vec2(0., px.y) : top == d1 ? vec2(0., -px.y) : top == a1 ? o : top == b1 ? -o : top == a2 ? vec2(o.x, -o.y) : vec2(-o.x, o.y); whose = texture2D(picture, to(at + q * 1.5)); }
  float much = whose.a; float person = step(.89, much) * step(much, .95), body = step(.89, mine.a) * step(mine.a, .95), pane = step(.76, mine.a) * step(mine.a, .84); float out0 = max(1. - body, smoothstep(.15, .4, 1. / max(low, SKY) - z));
  float line = smoothstep(.03, .09, e * much) * mix(1., .5 + .5 * out0, person) + .75 * (1. - person) * smoothstep(.008, .022, e * much * much) * (1. - smoothstep(10., 26., z));
  // where one colour meets another, close by
  if (z < 14. && sky < .5 && body < .5 && pane < .5) { vec2 c = px * .7; vec3 gx = abs(texture2D(picture, to(at + vec2(c.x, 0.))).rgb - texture2D(picture, to(at - vec2(c.x, 0.))).rgb), gy = abs(texture2D(picture, to(at + vec2(0., c.y))).rgb - texture2D(picture, to(at - vec2(0., c.y))).rgb); line = max(line, .4 * smoothstep(.34, .6, max(max(gx.r, max(gx.g, gx.b)), max(gy.r, max(gy.g, gy.b)))) * (1. - smoothstep(6., 14., z))); }
  // fuller, flatter colours
  vec3 own = k; float v = lum(k); float s = v * 9.; float f = (floor(s) + smoothstep(.3, .7, fract(s))) / 9.; k *= mix(1., f / max(v, .05), .5 * (1. - sky)); k = mix(vec3(lum(k)), k, 1.26); k = mix(k, k * k * (3. - 2. * k), .34); k = mix(k, own, max(body, pane));
  float far0 = 1. / max(w0, 1e-5); float haze = sky < .5 ? air.w * smoothstep(15., 78., far0) * (1. - smoothstep(140., 300., far0)) * (1. - body) : 0.; k = mix(k, air.rgb, haze);
  vec3 pen = mix(vec3(.07, .06, .14), k * .25, .35); pen = mix(pen, air.rgb * .72, min(1., air.w * 1.5) * smoothstep(20., 80., z) * (1. - smoothstep(140., 300., z))); pen = mix(pen, mix(whose.rgb * whose.rgb * vec3(.5, .4, .45), vec3(.05, .04, .08), out0), person);
  k = clamp(k, 0., 1.); float strong = clamp(line, 0., 1.) * mix(.3, 1., smoothstep(.13, .22, much)) * mix(1., .4, smoothstep(24., 110., z)); // far off the lines are thin and pale
  // where it is, from the middle between the eyes: all that follows goes by that
  vec3 p = look0 * far0 + seat0; vec3 look = normalize(sky > .5 ? look0 : p); vec2 net = stereoNet(mat3(out0f) * look);
  if (sky < .5 && far0 < 260. && body < .5) { // what the sun warms and what it leaves cool
    vec3 px1 = abs(r1 - w0) < abs(l1 - w0) ? gaze(at + vec2(px.x, 0.)) / max(r1, 1e-5) - look0 * far0 : look0 * far0 - gaze(at - vec2(px.x, 0.)) / max(l1, 1e-5); vec3 py1 = abs(u1 - w0) < abs(d1 - w0) ? gaze(at + vec2(0., px.y)) / max(u1, 1e-5) - look0 * far0 : look0 * far0 - gaze(at - vec2(0., px.y)) / max(d1, 1e-5);
    vec3 n = normalize(cross(px1, py1)); float near1 = 1. - smoothstep(60., 200., far0); k *= mix(vec3(1.), mix(sunShade, sunLit, smoothstep(-.06, .3, dot(n, sunAt.xyz))), glow.z * near1);
    if (pane > .5) k = mix(k, skyHue, pow(1. - abs(dot(look, n)), 3.) * .34 * near1);
    k = castVr(k, p, n, seat0, net, far0, mine.a); // shadows (vr_cast.js)
  }
  k = mix(k, pen, strong);
  if (beamAt[0].w > .01 && far0 < 60.) k += (1. - k) * (1. - exp(-1.25 * beam(p) * vec3(1., .93, .78) * (k + .1)));
  vec3 lamps1 = texture2D(soft, to(at)).rgb;
  if (mistHow.x > .01) { // haze, layer behind layer, dots between them
    float t = (1. - sky) * smoothstep(mistHow.y, mistHow.z, far0) * (1. - .55 * smoothstep(140., 300., far0)); float up = dot(look, mistUp); float side = smoothstep(.12, .88, .5 + .5 * dot(normalize(look - mistUp * up), mistEast)); vec3 low1 = mix(mistLeft, mistRight, side); vec3 far1 = mix(low1, mistHigh, smoothstep(-.02, .42, up)) + lamps1 * mistHow.w * (.5 + .5 * low1);
    float q = t * 4.; float layer = (floor(q) + mix(fract(q), ink(net, dots * 1.1, fract(q)), .7 * (1. - smoothstep(.75, 1., t)))) / 4.; k = mix(k, far1, min(mistHow.x * (.42 * t + .56 * min(layer, 1.)) * (1. - .55 * body), .94));
    if (sky > .5) { float h = 1. - smoothstep(-.04, .5, up); float m = h * h * mistHow.x * 1.15; float qm = m * 5.; m = mix(m, (floor(qm) + ink(net, dots * 1.35, fract(qm))) / 5., .5); k = mix(k, mix(k, low1, .86) + mistGlow * .1 * h, m); }
  }
  vec3 add = lamps1 * glow.x * (1. - .5 * body); if (sky > .5) { float c = max(dot(look, sunAt.xyz), 0.); float ring = clamp(pow(c, 26.) * .62 + pow(c, 5.) * .22, 0., 1.) * 7.; add += sunHue * glow.w * sunAt.w * ((floor(ring) + mix(fract(ring), ink(net, dots, fract(ring)), .42)) / 7. + smoothstep(.9982, .9988, c) * .9); }
  k += (1. - clamp(k, 0., 1.)) * (1. - exp(-add));
  // quiet: x: how far the dark comes in from the edge, y: all of it
  float edge = length(look0.xy / vec2(1., .92)); k = mix(k, vec3(.03, .028, .05), max(shut, quiet.x * smoothstep(1.02 - .42 * quiet.x, 1.12 - .22 * quiet.x, edge)));
  gl_FragColor = vec4(min(k, vec3(1.)), 1.);
}`
  // What gives light, small and soft (as shine.js does it, without rays): it lies on the lamp it comes from, the same in both eyes
  const FIND = `${HEAD}uniform float least; void main() { float half1 = step(.5, at.x); vec2 q = vec2(at.x * 2. - half1, at.y); vec2 a0 = vec2((q.x + half1) * .5, q.y); vec2 o = dot1 * vec2(.5, 1.); vec4 a = texture2D(picture, a0 - o), b = texture2D(picture, a0 + vec2(o.x, -o.y)), c = texture2D(picture, a0 + vec2(-o.x, o.y)), d = texture2D(picture, a0 + o); vec3 k = (a.rgb + b.rgb + c.rgb + d.rgb) * .25; float m = max(k.r, max(k.g, k.b)); float al = a.a;
  float w0 = 1. / near - texture2D(deep, a0).x * (1. / near - 1. / far); float body = step(.89, al) * step(al, .95); float full = m - min(k.r, min(k.g, k.b)); float much = smoothstep(least, 1.02, m + full * .22) * (1. - step(w0, .0038)) * (1. - .85 * body) * (1. - step(.24, al) * step(al, .36)); gl_FragColor = vec4(k * much, 1.); }`
  const SPREAD = `varying vec2 at; uniform sampler2D from; uniform vec2 way; vec3 one(vec2 o) { float h = step(.5, at.x); return texture2D(from, vec2(clamp(at.x + o.x, h * .5 + .002, h * .5 + .498), at.y + o.y)).rgb; }
void main() { vec3 k = one(vec2(0.)) * .16; k += (one(way * 1.4) + one(-way * 1.4)) * .17; k += (one(way * 3.4) + one(-way * 3.4)) * .13; k += (one(way * 6.5) + one(-way * 6.5)) * .08; k += (one(way * 10.5) + one(-way * 10.5)) * .04; gl_FragColor = vec4(k, 1.); }`

  let U = null; let F = null; let B = null; let page; let press; let find; let spread; let scene; let camera; let small = []; let out = null; let black = null
  const material = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false, extensions: { derivatives: true } })
  function make () {
    const I = Ink.uniforms(); const same = { picture: { value: null }, deep: { value: null }, near: { value: 1 }, far: { value: 1 }, eye: { value: 0 }, span: { value: [0, 1].map(() => new THREE.Vector4()) }, seat: { value: [0, 1].map(() => new THREE.Vector3()) }, dot1: { value: new THREE.Vector2() } }
    black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat); black.needsUpdate = true
    U = { ...same, soft: { value: black }, quiet: { value: new THREE.Vector4() }, dots: { value: 9 } }; for (const k of ['air', 'glow', 'sunAt', 'mistHow', 'sunHue', 'sunLit', 'sunShade', 'skyHue', 'mistLeft', 'mistRight', 'mistHigh', 'mistGlow', 'mistUp', 'mistEast', 'out0f', 'beamAt', 'beamWay', 'beamUp', ...VrCast.NAMES]) U[k] = I[k]
    F = { ...same, least: { value: 1 } }; B = { from: { value: null }, way: { value: new THREE.Vector2() } }; press = material(U, PRESS); find = material(F, FIND); spread = material(B, SPREAD)
    page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), press); page.frustumCulled = false; scene = new THREE.Scene(); scene.onBeforeRender = () => {}; scene.add(page); camera = new THREE.Camera(); out = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })
  }
  // Where the finished pictures go: the headset's own sheet
  V.glass = (renderer, framebuffer, w, h) => { if (!out) make(); if (!V.first) { renderer.setRenderTarget(out); renderer.setRenderTarget(null); V.first = true } renderer.properties.get(out).__webglFramebuffer = framebuffer; out.width = w; out.height = h; return out }
  // eyes: [{ span: [l, r, b, t], seat: Vector3, port: { x, y, width, height } }, ...]; middle: the camera between them
  V.draw = (renderer, draw, middle, eyes) => {
    if (!U) make(); U.picture.value = Stereo.picture; U.deep.value = Stereo.deep; U.near.value = middle.near; U.far.value = middle.far; U.dot1.value.set(2.6 / Stereo.wide, 1.3 / Stereo.high); U.quiet.value.set(V.calm, V.shut, 0, 0); eyes.forEach((e, i) => { U.span.value[i].set(...e.span); U.seat.value[i].copy(e.seat) }); Shine.aim(middle); Ink.beams(middle)
    const clear = renderer.autoClear; renderer.autoClear = false; const pass = (m, to) => { page.material = m; renderer.setRenderTarget(to); draw(scene, camera) }
    if (V.glowing && V.shut < 0.99) {
      const w = Math.max(2, Stereo.wide >> 3); const h = Math.max(2, Stereo.high >> 2); if (!small[0] || small[0].width !== w || small[0].height !== h) { small.forEach((t) => t.dispose()); small = [0, 1].map(() => new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false })) }
      F.least.value = 1 - 0.5 * (Shine.night || 0); pass(find, small[0]); B.from.value = small[0].texture; B.way.value.set(1 / w, 0); pass(spread, small[1]); B.from.value = small[1].texture; B.way.value.set(0, 1 / h); pass(spread, small[0]); U.soft.value = small[0].texture
    } else U.soft.value = black
    eyes.forEach((e, i) => { U.eye.value = i; out.viewport.set(e.port.x, e.port.y, e.port.width, e.port.height); out.scissor.copy(out.viewport); pass(press, out) }); renderer.setRenderTarget(null); renderer.autoClear = clear
  }
  V.drop = () => { small.forEach((t) => t.dispose()); small = [] }
  return V
})()
window.VrInk = VrInk
