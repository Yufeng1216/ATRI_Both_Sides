// The look of everything: a printed comic. Light falls in flat steps with dots of ink between
// them (Ink.install, in the materials themselves), then the finished picture gets its lines:
// thick round whatever stands before something further off, thin along folds and where colours
// meet, and fuller colours (Ink.wrap: one more pass over the whole window).
/* global THREE */
'use strict'
const Ink = (() => {
  const I = { on: true, street1: { value: { x: 1, y: 0.7, z: 0.4 } }, street2: { value: { x: 0.8, y: 0.4, z: 1 } }, street3: { value: 0 }, air: { value: { x: 0, y: 0, z: 0, w: 0 } }, dot: { value: { x: 5, y: 5 } } } // dot: a plain object, so that every material shares it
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
    soft.uniforms.inkStreet1 = I.street1; soft.uniforms.inkStreet2 = I.street2; soft.uniforms.inkStreet3 = I.street3; soft.fragmentShader = soft.fragmentShader.replace('void main() {', '#ifdef DOLL\nuniform vec3 inkStreet1, inkStreet2; uniform float inkStreet3;\n#endif\nvoid main() {').replace(end, `#if defined( DOLL ) && NUM_DIR_LIGHTS > 0
	float tone = smoothstep(.02, .2, dot(normal, normalize(vec3(-.42, .72, .56)))); vec3 full = mix(vec3(1.), pow(clamp(directionalLights[0].color / .51, 0., 1.), vec3(.42)), .18) * 1.07; tone = .3 + .7 * tone;
	#ifdef MILD
	tone = .55 + .45 * tone;
	#endif
	#ifdef FACE
	tone = 1.;
	#endif
	reflectedLight.indirectDiffuse = vec3(0.); reflectedLight.directDiffuse = diffuseColor.rgb * full * mix(pow(diffuseColor.rgb, vec3(.35, .75, .6)) * vec3(.97, .92, .96), vec3(1.), tone); reflectedLight.directSpecular = vec3(0.);
	{ // the light of the street on them: a shop's warmth from the one side, the violet of the evening from the other; hardly any of it on a face (mist.js)
	#ifdef FACE
	float held = .16;
	#else
	float held = .5;
	#endif
	float side = smoothstep(-.75, .75, normal.x), edge = smoothstep(.2, .85, abs(normal.x)); vec3 hue = mix(inkStreet2, inkStreet1, side); vec3 own = reflectedLight.directDiffuse; float much = inkStreet3 * held * (.35 + .65 * edge);
	own = mix(own, own * (.45 + .75 * hue), much); reflectedLight.directDiffuse = own + (1. - min(own, 1.)) * hue * much * .16 * edge; }
	diffuseColor.a = .92; // .92: a person, to the press
#endif
	` + end)
  }

  const VERTEX = 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }'
  const FRAGMENT = `
uniform float share; // how much there is to be seen of a planet that comes or goes: less than all of it, and it is only painted over the sky here
uniform vec4 street; // the planet whose streets are wet, as the camera sees its middle; w: how wet
#define SKY .0004 /* 1 / distance: beyond every planet (the furthest are 2150 blocks away) */
varying vec2 at; uniform sampler2D picture, deep; uniform vec2 px; /* one point of the screen, whatever its pixels */ uniform float near, far; uniform vec2 wide; uniform vec4 air; // air: what the distance fades into, w: how much
float w(vec2 p) { return max(0., 1. / near - texture2D(deep, p).x * (1. / near - 1. / far)); } // 1 / distance: straight along any flat face
float bend(vec2 d, float w0) { float a = w(at + d), b = w(at - d); return abs(a + b - 2. * w0) / max(w0, max(a, b)); }
float lum(vec3 k) { return dot(k, vec3(.35, .5, .15)); }
vec3 press(vec2 at) {
  float w0 = w(at); vec4 mine = texture2D(picture, at); vec3 k = mine.rgb; float sky = step(w0, SKY);
  // the nearest thing round here decides how thick the line is; its alpha (the material's opacity), how soon it gets one (grass, ground: late)
  vec2 o = px * 2.; float w1 = w(at + o), w2 = w(at - o), w3 = w(at + vec2(o.x, -o.y)), w4 = w(at + vec2(-o.x, o.y)); float top = max(w0, max(max(w1, w2), max(w3, w4))); float z = 1. / max(top, .0004);
  vec4 whose = top == w0 ? mine : texture2D(picture, top == w1 ? at + o : top == w2 ? at - o : top == w3 ? at + vec2(o.x, -o.y) : at + vec2(-o.x, o.y)); float much = whose.a;
  float person = step(.89, much) * step(much, .95), body = step(.89, mine.a) * step(mine.a, .95); // people: finer lines, their colours left as they are
  float low = min(w0, min(min(w1, w2), min(w3, w4))); float out0 = max(1. - body, smoothstep(.15, .4, 1. / max(low, .0004) - z)); // the outline of a person, not a fold inside it: black
  vec2 d = px * mix(1.55, .7, smoothstep(9., 70., z)) * (1. - .45 * person + .3 * person * out0); float e = max(max(bend(vec2(d.x, 0.), w0), bend(vec2(0., d.y), w0)), max(bend(d * .72, w0), bend(vec2(d.x, -d.y) * .72, w0)));
  float line = smoothstep(.035, .1, e * much) + .75 * (1. - person) * smoothstep(.008, .022, e * much * much) * (1. - smoothstep(12., 34., z));
  // where one colour meets another
  vec2 c = px * .8; vec3 r = texture2D(picture, at + vec2(c.x, 0.)).rgb, l = texture2D(picture, at - vec2(c.x, 0.)).rgb, u = texture2D(picture, at + vec2(0., c.y)).rgb, b = texture2D(picture, at - vec2(0., c.y)).rgb;
  vec3 gx = abs(r - l), gy = abs(u - b); float g = max(max(gx.r, max(gx.g, gx.b)), max(gy.r, max(gy.g, gy.b)));
  float pane = step(.76, mine.a) * step(mine.a, .84); // glass with a room behind it (tokyo_depths.js): clear, no lines of ours, its colours left as they are
  line = max(line, .4 * (1. - pane) * smoothstep(.34, .6, g) * (1. - smoothstep(8., 26., z)) * (1. - sky) * (1. - body));
  // fuller, flatter colours
  vec3 own = k; float v = lum(k); float s = v * 9.; float f = (floor(s) + smoothstep(.3, .7, fract(s))) / 9.; k *= mix(1., f / max(v, .05), .5 * (1. - sky)); k = mix(vec3(lum(k)), k, 1.26); k = mix(k, k * k * (3. - 2. * k), .34); k = mix(k, own, max(body, pane));
  float haze = w0 > SKY ? air.w * smoothstep(15., 78., 1. / w0) * (1. - smoothstep(140., 300., 1. / w0)) * (1. - body) : 0.; k = mix(k, air.rgb, haze); // further off everything is paler and quieter, its lines as well; no blur, which would smear them
  vec3 ink = mix(vec3(.07, .06, .14), k * .25, .35); ink = mix(ink, air.rgb * .72, min(1., air.w * 1.5) * smoothstep(20., 80., z) * (1. - smoothstep(140., 300., z))); ink = mix(ink, mix(whose.rgb * whose.rgb * vec3(.5, .4, .45), vec3(.05, .04, .08), out0), person); k = clamp(k, 0., 1.); return mix(k, ink, clamp(line, 0., 1.) * mix(.3, 1., smoothstep(.13, .22, much)) * mix(1., .55, smoothstep(40., 160., z)));
}
// What a wet street throws back: from that spot on along the mirrored look, until it runs into something in the picture. rgb, how much.
vec4 glance(vec2 at) {
  float shine = (texture2D(picture, at).a - .27) / .06; float w0 = w(at); if (street.w < .02 || shine < .04 || shine > 1.1 || w0 < .012) return vec4(0.);
  float z = 1. / w0; vec3 p = vec3((at * 2. - 1.) * wide * z, -z); vec3 up = normalize(p - street.xyz); vec3 look = normalize(p); float steep = -dot(look, up); if (steep < 0.) return vec4(0.);
  vec3 d = reflect(look, up); float far1 = .12 + z * .02; float t = far1; float was = 0.;
  for (int i = 0; i < 26; i++) {
    vec3 q = p + d * t; if (q.z > -near) break; vec2 to = q.xy / -q.z / wide * .5 + .5; if (to.x < .001 || to.x > .999 || to.y < .001 || to.y > .999) break;
    float gap = -q.z - 1. / max(w(to), 1e-5); if (gap > 0. && gap < .5 + (t - was) * 1.6) {
      float a = was, b = t; for (int j = 0; j < 4; j++) { float m = (a + b) * .5; vec3 h = p + d * m; vec2 e = h.xy / -h.z / wide * .5 + .5; if (-h.z > 1. / max(w(e), 1e-5)) { b = m; to = e; } else a = m; }
      vec3 k = vec3(0.); float long1 = .004 + .012 * min(1., t / 8.); for (int j = -2; j < 3; j++) k += texture2D(picture, to + vec2(0., float(j) * long1)).rgb; k *= .2;
      return vec4(k * 1.08, clamp(shine * street.w * mix(.88, .3, smoothstep(.12, .75, steep)) * (1. - smoothstep(18., 34., t)) * smoothstep(0., .04, min(min(to.x, 1. - to.x), 1. - to.y)), 0., 1.));
    }
    was = t; t *= 1.26;
  }
  return vec4(0.);
}
// BEAMS: the lamps of your car (car_lamps.js), out of the depth of the picture: what stands in the fan of one is lit.
uniform vec4 beamAt[2]; uniform vec3 beamWay, beamUp;
float ray(float a, float n) { float x = a * n; float i = floor(x); float f = fract(x); f = f * f * (3. - 2. * f); return mix(fract(sin(i * 12.99) * 437.5), fract(sin((i + 1.) * 12.99) * 437.5), f); }
float beam(vec3 p, float soft) { // how much light is at p
  vec3 right = cross(beamWay, beamUp); float all = 0.;
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1. : -1.; vec3 d = p - beamAt[i].xyz; float ahead = dot(d, beamWay); if (ahead < .04) continue;
    float a = atan(dot(d, right), ahead) - s * .07; float up = dot(d, beamUp) / ahead; float l = length(d);
    float fan = exp(-a * a * 7.5) * (1. - smoothstep(.62, .98, abs(a))); float rays = .62 + .5 * ray(a + 9. + s, 17.) + .26 * ray(a + 5. + s, 47.);
    all += fan * mix(1., rays, smoothstep(.1, .9, l)) * (1. - smoothstep(-.015, .05 + soft, up)) * smoothstep(-1.7, -.28, up) * smoothstep(.04, .5, ahead) / (1. + l * l * .018) * (1. - smoothstep(15., 25., l));
  }
  return all * beamAt[0].w;
}
vec3 lamps(vec3 k, vec2 at) {
  if (beamAt[0].w < .01) return k; vec3 look = vec3((at * 2. - 1.) * wide, -1.); float z = 1. / max(w(at), 1e-5); vec3 warm = vec3(1., .93, .78);
  if (z < 60.) { float b = beam(look * z, 0.); k += (1. - k) * (1. - exp(-1.25 * b * warm * (k + .1))); }
  // in the air: where the look comes closest to the light, a few steps to both sides
  vec3 d = normalize(look); vec3 c = (beamAt[0].xyz + beamAt[1].xyz) * .5 + beamWay * 2.6; float near0 = max(.1, dot(c, d)); if (length(c - d * near0) > 4.) return k; float end = min(z * length(look), near0 + 3.4); float from = max(.1, near0 - 3.4); if (end < from) return k;
  float air0 = 0.; float jump = fract(sin(dot(at, vec2(127.1, 311.7))) * 4375.5); for (int i = 0; i < 9; i++) air0 += beam(d * mix(from, end, (float(i) + jump) / 9.), .02); return k + warm * air0 / 9. * (end - from) * .02;
}
${window.Cast ? Cast.GLSL : 'vec3 castOn(vec3 k, vec2 at) { return k; }'}
${window.Shine ? Shine.GLSL : 'vec3 shine(vec3 k, vec2 at) { return k; }'}
${window.Mist ? Mist.GLSL : 'vec3 mist(vec3 k, vec2 at) { return k; }'}
void main() { // four looks at every spot, for smooth lines
  vec2 q = px * .25; gl_FragColor = vec4((press(at + vec2(q.x, q.y * 1.5)) + press(at + vec2(-q.x * 1.5, q.y)) + press(at - vec2(q.x, q.y * 1.5)) + press(at + vec2(q.x * 1.5, -q.y))) * .25, 1.); vec4 back = glance(at); gl_FragColor.rgb = mix(gl_FragColor.rgb, back.rgb, back.a); gl_FragColor.rgb = min(shine(mist(lamps(castOn(gl_FragColor.rgb, at), at), at), at), vec3(1.)); gl_FragColor.a = share;
}`
  const v3 = () => new THREE.Vector3(); I.beam = { much: 0, at: [v3(), v3()], way: v3(), up: v3() } // out in the world
  const beams = (eye) => { const b = I.beam; const m = eye.matrixWorldInverse; b.at.forEach((p, i) => { const q = ray.copy(p).applyMatrix4(m); U.beamAt.value[i].set(q.x, q.y, q.z, b.much) }); U.beamWay.value.copy(b.way).transformDirection(m); U.beamUp.value.copy(b.up).transformDirection(m) }; const ray = v3()
  I.street = new THREE.Vector4(0, 0, 0, 0); let target = null; let scene; let camera; let U; const size = new THREE.Vector2()
  function make (renderer) {
    I.air.value = new THREE.Vector4(I.air.value.x, I.air.value.y, I.air.value.z, I.air.value.w); U = { air: I.air, street: { value: I.street }, picture: { value: null }, deep: { value: null }, px: { value: new THREE.Vector2() }, share: { value: 1 }, near: { value: 1 }, far: { value: 1 }, wide: { value: new THREE.Vector2() }, beamAt: { value: [0, 1].map(() => new THREE.Vector4()) }, beamWay: { value: new THREE.Vector3() }, beamUp: { value: new THREE.Vector3() } }
    if (window.Shine) Object.assign(U, Shine.uniforms()); if (window.Mist) Object.assign(U, Mist.uniforms()); if (window.Cast) Object.assign(U, Cast.uniforms())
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
  I.dotOf = I.dot.value; I.uniforms = () => U; I.beams = (eye) => beams(eye) // for the other press, that of the headset (vr_ink.js)
  // From now on what `renderer` draws goes through the press first. resize: called before each picture.
  // after(draw, what, eye): once the picture is done, with the renderer's own way to draw.
  I.wrap = (renderer, resize, after = () => {}) => {
    if (renderer.inked) return
    renderer.inked = true; const draw = renderer.render.bind(renderer); make(renderer)
    renderer.render = (what, eye) => {
      if (I.elsewhere && I.elsewhere(draw, what, eye, after)) return // it goes to a headset (vr.js)
      resize(renderer); if (!I.on) return draw(what, eye) // (then without the mirror)
      fit(renderer); const page = scene.children[0].material; const v = I.veil; if (v) { // a city that fades: first without it (apart.js)
        const was = v.things.map((m) => m.visible); for (const m of v.things) m.visible = false; press(renderer, draw, what, eye); v.things.forEach((m, i) => { m.visible = was[i] })
        page.transparent = true; U.share.value = v.share; const clear = renderer.autoClear; press(renderer, draw, what, eye, () => { renderer.autoClear = false }); renderer.autoClear = clear; page.transparent = false; U.share.value = 1
      } else press(renderer, draw, what, eye)
      after(draw, what, eye)
    }
  }
  function press (renderer, draw, what, eye, last = () => {}) {
      renderer.setRenderTarget(target); const auto = what.autoUpdate; what.autoUpdate = false; try { draw(what, eye) } finally { what.autoUpdate = auto } U.near.value = eye.near; U.far.value = eye.far; U.wide.value.y = Math.tan(eye.fov * Math.PI / 360); U.wide.value.x = U.wide.value.y * eye.aspect; beams(eye)
      if (window.Cast) Cast.gather(renderer, draw, what, eye)
      if (window.Shine) Shine.gather(renderer, draw, target, U, eye)
      renderer.setRenderTarget(null); last(); draw(scene, camera)
  }
  return I
})()
window.Ink = Ink
