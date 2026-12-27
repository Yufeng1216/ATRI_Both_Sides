// The air of a printed picture: what is near stands there in ink and full colour; further off everything goes, layer after layer, into coloured
// haze, and where one layer turns into the next it does so in dots. By day it is apricot and blue, at night rose, violet and a cold blue,
// and the lamps shine into it. The look was chosen by the owner of this world (8 by day, 9 at night). Laid over the finished drawing (ink.js).
// Seeing the city comes first: near and halfway off all is clear, only far away there is a breath of it, and from high up, or with the whole planet in view, none.
/* global THREE, Planet */
// People have a little of the same light on them (ink.js: street1, street2).
'use strict'
const Mist = (() => {
  const M = { on: true }; const v = (h) => { const q = new THREE.Color(h); return new THREE.Vector3(q.r, q.g, q.b) }
  // by day and at night: low down on the one side and on the other, higher up, the light behind it all
  const LOOK = { day: { left: v(0xffb094), right: v(0xffd2a0), high: v(0x9ab4ec), glow: v(0xffd9b0) }, dusk: { left: v(0xff8a70), right: v(0xffb878), high: v(0x8a7ae0), glow: v(0xffb070) }, night: { left: v(0xd8489c), right: v(0x3a8fe0), high: v(0x3a2a9c), glow: v(0xff6ab4) } }
  const MUCH = M.MUCH = { tokyo: 0.4, kyoto: 0.32, home: 0.16, bamboo: 0.24, wars: 0.2, prince: 0.14, sponge: 0 } // how much of it there is, at the most
  const LIGHT = { tokyo: 0.92, kyoto: 0.62, home: 0.32, bamboo: 0.5, wars: 0.4, prince: 0.3, sponge: 0 } // how much light of the street there is on people
  M.low = 1 // 1: the camera is down in the streets, 0: high over them
  M.GLSL = `
// MIST: layers of coloured haze (mist.js)
uniform vec3 mistLeft, mistRight, mistHigh, mistGlow, mistUp, mistEast; uniform vec4 mistHow; // mistHow: how much, where it begins, where it is thickest, how much the lamps shine into it
float mistDots(float size, float full) { vec2 q = mat2(.866, .5, -.5, .866) * gl_FragCoord.xy / size; return 1. - smoothstep(-.09, .09, length(fract(q) - .5) - .74 * sqrt(full)); }
vec3 mist(vec3 k, vec2 at) {
  if (mistHow.x < .01) return k; vec2 o = px * .6; float ws[4]; ws[0] = w(at + o); ws[1] = w(at - o); ws[2] = w(at + vec2(o.x, -o.y)); ws[3] = w(at + vec2(-o.x, o.y));
  float f = 0., sky = 0.; for (int i = 0; i < 4; i++) { float s = step(ws[i], SKY); sky += s * .25; float z = 1. / max(ws[i], 1e-5); f += (1. - s) * .25 * smoothstep(mistHow.y, mistHow.z, z) * (1. - .55 * smoothstep(140., 300., z)); }
  float a0 = texture2D(picture, at).a; float body = step(.89, a0) * step(a0, .95); vec3 look = normalize(vec3((at * 2. - 1.) * wide, -1.)); float up = dot(look, mistUp); float u = .5 + .5 * dot(normalize(look - mistUp * up), mistEast); u = smoothstep(.12, .88, u);
  vec3 low = mix(mistLeft, mistRight, u); vec3 air = mix(low, mistHigh, smoothstep(-.02, .42, up));
  vec3 lamps1 = texture2D(soft, at).rgb; air += lamps1 * mistHow.w * (.5 + .5 * low); // lamps shine into it
  float q = f * 4.; float d = mistDots(5.2, fract(q)); float layer = (floor(q) + mix(fract(q), d, .62 * (1. - smoothstep(.75, 1., f)))) / 4.; float much = mistHow.x * (.42 * f + .56 * min(layer, 1.)) * (1. - .55 * body); k = mix(k, air, min(much, .94));
  if (sky > .01) { float h = 1. - smoothstep(-.04, .5, up); float s = h * h * mistHow.x * 1.15; float qs = s * 5.; float ds = mistDots(6.4, fract(qs)); s = mix(s, (floor(qs) + ds) / 5., .5); k = mix(k, mix(k, low, .86) + mistGlow * .1 * h, s * sky); }
  return k;
}`
  let U = null; const now = { left: v(0), right: v(0), high: v(0), glow: v(0), much: 0 }
  M.uniforms = () => { const x = () => ({ value: new THREE.Vector3() }); return (U = { mistLeft: x(), mistRight: x(), mistHigh: x(), mistGlow: x(), mistUp: x(), mistEast: x(), mistHow: { value: new THREE.Vector4(0, 10, 72, 0) } }) }
  const up = new THREE.Vector3(); const east = new THREE.Vector3(); let ready = false
  // night: 0..1, glow: how much of dusk or dawn there is; stand: which way is up where the camera is; fall: rain or snow, 0..1
  M.tick = (dt, here, flying, camera, stand, { night = 0, dusk = 0, fall = 0 } = {}) => {
    if (!U) return; const ease = ready ? 1 - Math.exp(-dt * 1.2) : 1; ready = true; const o = Planet.get(here); const high = (Math.hypot(camera.position.x - o.space[0], camera.position.y - o.space[1], camera.position.z - o.space[2]) - o.r - 1) / o.r; const k = Math.max(0, Math.min(1, (high - 0.12) / 0.26)); M.low = 1 - k * k * (3 - 2 * k)
    const want = !M.on || flying ? 0 : (MUCH[here] || 0) * (1 + 0.25 * fall) * M.low; now.much += (want - now.much) * ease
    for (const k of ['left', 'right', 'high', 'glow']) { up.copy(LOOK.day[k]).lerp(LOOK.dusk[k], dusk * (1 - night)).lerp(LOOK.night[k], night); now[k].lerp(up, ease) } U.mistLeft.value.copy(now.left); U.mistRight.value.copy(now.right); U.mistHigh.value.copy(now.high); U.mistGlow.value.copy(now.glow)
    const I = window.Ink; if (I && I.street3) { const [a, b] = [I.street1.value, I.street2.value]; const mix = (d, n) => d + (n - d) * night; a.x = 1; a.y = mix(0.9, 0.74); a.z = mix(0.78, 0.42); b.x = mix(0.8, 0.78); b.y = mix(0.86, 0.46); b.z = 1; I.street3.value += ((flying ? 0 : (LIGHT[here] || 0) * mix(0.42 + 0.3 * dusk, 1)) - I.street3.value) * ease }
    const wide = 0.45 + 0.55 * Math.min(1, o.r / 60); U.mistHow.value.set(now.much, (24 - 6 * fall) * wide, (92 - 22 * fall) * wide, 0.35 + 0.6 * night); up.set(0, 1, 0).applyQuaternion(stand); east.set(0.83, 0, 0.56).addScaledVector(up, -(0.83 * up.x + 0.56 * up.z)).normalize(); U.mistUp.value.copy(up).transformDirection(camera.matrixWorldInverse); U.mistEast.value.copy(east).transformDirection(camera.matrixWorldInverse)
  }
  return M
})()
window.Mist = Mist
