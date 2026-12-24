// The look of everything: a printed comic. Light falls in flat steps with dots of ink between
// them (Ink.install, in the materials themselves), then the finished picture gets its lines:
// thick round whatever stands before something further off, thin along folds and where colours
// meet, and fuller colours (Ink.wrap: one more pass over the whole window).
/* global THREE */
'use strict'
const Ink = (() => {
  const I = { on: true, air: { value: { x: 0, y: 0, z: 0, w: 0 } }, dot: { value: { x: 5, y: 5 } } } // dot: a plain object, so that every material shares it
  I.install = () => {
    const lib = THREE.ShaderLib.lambert; const mark = 'reflectedLight.directDiffuse *= BRDF_Diffuse_Lambert'
    lib.fragmentShader = lib.fragmentShader.replace('void main() {', `
uniform vec2 inkDot;
vec3 comic(vec3 k) { // lit, or not: dots of light lead over
  float m = max(k.r, max(k.g, k.b)); if (m < .0001) return k;
  vec2 q = mat2(.707, .707, -.707, .707) * gl_FragCoord.xy / inkDot; float dot_ = length(fract(q) - .5); float lit = m / 1.6; // 1.6: full sun (home.js)
#ifdef ALPHATEST
  return k / m * 1.6 * mix(.72, max(.86, min(lit, 1.6)), smoothstep(.3, .33, lit)); // people: two flat tones, no dots on a face
#endif
  float dots = 1. - smoothstep(-.1, .1, dot_ - .74 * smoothstep(.27, .44, lit)); float level = mix(mix(.2, .62, dots * step(.27, lit)), max(.8, min(lit, 1.6)), smoothstep(.42, .45, lit));
  return k / m * 1.6 * level;
}
void main() {`)
      .replace(mark, 'reflectedLight.directDiffuse = comic(reflectedLight.directDiffuse);\n\t' + mark); lib.uniforms.inkDot = I.dot
    // people (doll.js): light from over the onlooker's left shoulder, whichever way they turn, so that a face is never in the dark, and only a little of the hour's own light; one soft warm shadow
    const soft = THREE.ShaderLib.phong; const end = '#include <aomap_fragment>'
    soft.fragmentShader = soft.fragmentShader.replace(end, `#if defined( DOLL ) && NUM_DIR_LIGHTS > 0
	float tone = smoothstep(.02, .2, dot(normal, normalize(vec3(-.42, .72, .56)))); vec3 full = mix(vec3(1.), pow(clamp(directionalLights[0].color / .51, 0., 1.), vec3(.42)), .18) * 1.07; tone = .3 + .7 * tone;
	#ifdef FACE
	tone = 1.;
	#endif
	reflectedLight.indirectDiffuse = vec3(0.); reflectedLight.directDiffuse = diffuseColor.rgb * full * mix(pow(diffuseColor.rgb, vec3(.35, .75, .6)) * vec3(.97, .92, .96), vec3(1.), tone); reflectedLight.directSpecular = vec3(0.); diffuseColor.a = .92; // .92: a person, to the press
#endif
	` + end)
  }

  const VERTEX = 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }'
  const FRAGMENT = `
#define SKY .0004 /* 1 / distance: beyond every planet (the furthest are 2150 blocks away) */
varying vec2 at; uniform sampler2D picture, deep; uniform vec2 px; /* one point of the screen, whatever its pixels */ uniform float near, far; uniform vec4 others[8]; uniform vec3 tints[8]; uniform float rounds[8]; uniform vec2 wide; uniform vec4 air; // air: what the distance fades into, w: how much. others: the planets as the camera sees them, w: how far each is only a shape
float w(vec2 p) { return max(0., 1. / near - texture2D(deep, p).x * (1. / near - 1. / far)); } // 1 / distance: straight along any flat face
float bend(vec2 d, float w0) { float a = w(at + d), b = w(at - d); return abs(a + b - 2. * w0) / max(w0, max(a, b)); }
float lum(vec3 k) { return dot(k, vec3(.35, .5, .15)); }
// Another planet than the one we are on is a plain disc, deep at the rim and light within. rgb, a: how much so.
vec4 shape(vec2 at, float z) {
  vec3 p = vec3((at * 2. - 1.) * wide * z, -z); for (int i = 0; i < 8; i++) if (distance(p, others[i].xyz) < rounds[i] + 18. + z * .004) { float out1 = length(cross(normalize(p), others[i].xyz)) / rounds[i]; return vec4(mix(mix(tints[i], vec3(1.), .24), pow(tints[i], vec3(1.4)) * .97, smoothstep(.735, .75, out1)), others[i].w); }
  return vec4(0.);
}
vec3 press(vec2 at) {
  float w0 = w(at); vec4 mine = texture2D(picture, at); vec3 k = mine.rgb; float sky = step(w0, SKY);
  // the nearest thing round here decides how thick the line is; its alpha (the material's opacity), how soon it gets one (grass, ground: late)
  vec2 o = px * 2.; float w1 = w(at + o), w2 = w(at - o), w3 = w(at + vec2(o.x, -o.y)), w4 = w(at + vec2(-o.x, o.y)); float top = max(w0, max(max(w1, w2), max(w3, w4))); float z = 1. / max(top, .0004);
  vec4 whose = top == w0 ? mine : texture2D(picture, top == w1 ? at + o : top == w2 ? at - o : top == w3 ? at + vec2(o.x, -o.y) : at + vec2(-o.x, o.y)); float much = whose.a;
  float person = step(.89, much) * step(much, .95), body = step(.89, mine.a) * step(mine.a, .95); // people: finer lines, their colours left as they are
  float low = min(w0, min(min(w1, w2), min(w3, w4))); float out0 = max(1. - body, smoothstep(.15, .4, 1. / max(low, .0004) - z)); // the outline of a person, not a fold inside it: black
  vec2 d = px * mix(1.55, .7, smoothstep(9., 70., z)) * (1. - .45 * person + .3 * person * out0); float e = max(max(bend(vec2(d.x, 0.), w0), bend(vec2(0., d.y), w0)), max(bend(d * .72, w0), bend(vec2(d.x, -d.y) * .72, w0)));
  float line = smoothstep(.035, .1, e * much) + .75 * (1. - person) * smoothstep(.008, .022, e * much * much) * (1. - smoothstep(12., 34., z));
  vec4 flat0 = w0 > SKY ? shape(at, 1. / w0) : vec4(0.); vec4 flat1 = shape(at, z); line *= 1. - flat1.a;
  // where one colour meets another
  vec2 c = px * .8; vec3 r = texture2D(picture, at + vec2(c.x, 0.)).rgb, l = texture2D(picture, at - vec2(c.x, 0.)).rgb, u = texture2D(picture, at + vec2(0., c.y)).rgb, b = texture2D(picture, at - vec2(0., c.y)).rgb;
  vec3 gx = abs(r - l), gy = abs(u - b); float g = max(max(gx.r, max(gx.g, gx.b)), max(gy.r, max(gy.g, gy.b)));
  float pane = step(.76, mine.a) * step(mine.a, .84); // glass with a room behind it (tokyo_depths.js): clear, no lines of ours, its colours left as they are
  line = max(line, .4 * (1. - pane) * smoothstep(.34, .6, g) * (1. - smoothstep(8., 26., z)) * (1. - sky) * (1. - body));
  // fuller, flatter colours
  vec3 own = k; float v = lum(k); float s = v * 9.; float f = (floor(s) + smoothstep(.3, .7, fract(s))) / 9.; k *= mix(1., f / max(v, .05), .5 * (1. - sky)); k = mix(vec3(lum(k)), k, 1.26); k = mix(k, k * k * (3. - 2. * k), .34); k = mix(k, own, max(body, pane));
  float haze = w0 > SKY ? air.w * smoothstep(15., 78., 1. / w0) * (1. - smoothstep(140., 300., 1. / w0)) * (1. - body) : 0.; k = mix(k, air.rgb, haze); // further off everything is paler and quieter, its lines as well; no blur, which would smear them
  vec3 ink = mix(vec3(.07, .06, .14), k * .25, .35); ink = mix(ink, air.rgb * .72, min(1., air.w * 1.5) * smoothstep(20., 80., z) * (1. - smoothstep(140., 300., z))); ink = mix(ink, mix(whose.rgb * whose.rgb * vec3(.5, .4, .45), vec3(.05, .04, .08), out0), person); k = mix(clamp(k, 0., 1.), flat0.rgb, flat0.a); return mix(k, ink, clamp(line, 0., 1.) * (1. - flat1.a) * mix(.3, 1., smoothstep(.13, .22, much)) * mix(1., .55, smoothstep(40., 160., z)));
}
void main() { // four looks at every spot, for smooth lines
  vec2 q = px * .25; gl_FragColor = vec4((press(at + vec2(q.x, q.y * 1.5)) + press(at + vec2(-q.x * 1.5, q.y)) + press(at - vec2(q.x, q.y * 1.5)) + press(at + vec2(q.x * 1.5, -q.y))) * .25, 1.);
}`
  I.others = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 1e5, 0)); I.tints = Array.from({ length: 8 }, () => new THREE.Color()); I.rounds = Array.from({ length: 8 }, () => 1)
  let target = null; let scene; let camera; let U; const size = new THREE.Vector2()
  function make (renderer) {
    I.air.value = new THREE.Vector4(I.air.value.x, I.air.value.y, I.air.value.z, I.air.value.w); U = { air: I.air, picture: { value: null }, deep: { value: null }, px: { value: new THREE.Vector2() }, near: { value: 1 }, far: { value: 1 }, others: { value: I.others }, tints: { value: I.tints }, rounds: { value: I.rounds }, wide: { value: new THREE.Vector2() } }
    const page = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERTEX, fragmentShader: FRAGMENT, depthTest: false, depthWrite: false })); page.frustumCulled = false
    scene = new THREE.Scene(); scene.onBeforeRender = () => {}; scene.add(page); camera = new THREE.Camera()
  }
  const FINE = 1.6 // how many times finer than the window it is first drawn, as far as 4 million dots go
  function fit (renderer) {
    renderer.getDrawingBufferSize(size); const px = renderer.getPixelRatio(); const k = Math.max(1, Math.min(FINE, Math.sqrt(4e6 / (size.x * size.y)))); const w = Math.round(size.x * k); const h = Math.round(size.y * k)
    if (target && target.width === w && target.height === h) return
    if (target) { target.depthTexture.dispose(); target.dispose() }
    target = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); target.texture.encoding = renderer.outputEncoding; target.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType)
    U.picture.value = target.texture; U.deep.value = target.depthTexture; U.px.value.set(px / size.x, px / size.y); I.dot.value.x = I.dot.value.y = 5 * k * px
  }
  // From now on what `renderer` draws goes through the press first. resize: called before each picture.
  // after(draw, what, eye): once the picture is done, with the renderer's own way to draw.
  I.wrap = (renderer, resize, after = () => {}) => {
    if (renderer.inked) return
    renderer.inked = true; const draw = renderer.render.bind(renderer); make(renderer)
    renderer.render = (what, eye) => {
      resize(renderer); if (!I.on) return draw(what, eye) // (then without the mirror)
      fit(renderer); renderer.setRenderTarget(target); draw(what, eye); U.near.value = eye.near; U.far.value = eye.far; U.wide.value.y = Math.tan(eye.fov * Math.PI / 360); U.wide.value.x = U.wide.value.y * eye.aspect
      renderer.setRenderTarget(null); draw(scene, camera); after(draw, what, eye)
    }
  }
  return I
})()
window.Ink = Ink
