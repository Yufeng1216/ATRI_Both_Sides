// Shadows, as a comic has them: what stands in the light darkens the ground behind it, close to its foot in one flat cool tone, further
// off looser and looser until only dots of ink are left; and where things meet there is a little dark all round, whatever the hour.
// Only round about where one is: from the lamp of the world (shine.js moves it with the hour) one looks down on that patch and keeps how
// deep it is. The houses are looked at again only when one has walked on or the sun has moved, whoever walks or drives in every picture.
// The rest is one more step over the finished drawing (ink.js), so no material knows of it and it lies on everything alike.
/* global THREE, Planet, Worlds */
'use strict'
const Cast = (() => {
  const C = { on: true, round: false, more: 0, every: 2, drawn: 0 }; const FINE = 2048; const QUICK = 1024; const DEEP = 150; C.DEEP = DEEP; const WIDE = [24, 36, 52, 70] // half the patch, in blocks: wider from high up
  C.GLSL = `
// CAST: shadows (cast.js)
uniform sampler2D castStill, castMoves; uniform mat4 castAt; uniform vec4 castHow; uniform vec3 castHue, castSun; // castHow: how dark, half the patch, how fast they grow loose, how dark the corners
float castOver(vec2 a, float z) { return smoothstep(0., .05, (z - min(texture2D(castStill, a).x, texture2D(castMoves, a).x)) * ${DEEP}.); }
vec3 castOn(vec3 k, vec2 at) {
  float w0 = w(at); float z = 1. / max(w0, 1e-5); float a0 = texture2D(picture, at).a; vec2 c = mat2(.707, .707, -.707, .707) * gl_FragCoord.xy / 5.; float spin = fract(sin(dot(floor(c), vec2(12.9898, 78.233))) * 43758.5453) * 6.2832; /* each dot looks round about it in a way of its own */
  if (castHow.y < 1. || z > castHow.y * 2.4) return k; if (a0 > .89 && a0 < .95 || a0 > .76 && a0 < .84) return k; // people and windows keep their own colours
  vec2 ex = vec2(px.x * 1.5, 0.), ey = vec2(0., px.y * 1.5); vec3 p = castSpot(at), r = castSpot(at + ex) - p, l = p - castSpot(at - ex), u = castSpot(at + ey) - p, d = p - castSpot(at - ey);
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d)); float s = 0.;
  float on = a0 > .965 && a0 < .993 ? 0. : smoothstep(.02, .25, dot(n, castSun)); /* .98: rooms, and what shines */ vec3 q = (castAt * vec4(p + n * (.035 + z * .002), 1.)).xyz; float out0 = max(abs(q.x - .5), abs(q.y - .5)) * 2.;
  if (on > 0. && out0 < 1. && castHow.x > .01) {
    float one = .5 / castHow.y; float gap = 0., had = 0.; q.z -= .02 / ${DEEP}.;
    for (int i = 0; i < 9; i++) { float f = float(i); float g = f * 2.39996 + spin; float d0 = q.z - min(texture2D(castStill, q.xy + vec2(cos(g), sin(g)) * sqrt((f + .2) / 9.) * one * .8).x, texture2D(castMoves, q.xy + vec2(cos(g), sin(g)) * sqrt((f + .2) / 9.) * one * .8).x); if (d0 > 0.) { gap += d0; had += 1.; } }
    if (had > 8.5) s = 1.; else if (had > 0.) { float loose = clamp(.05 + gap / had * ${DEEP}. * castHow.z, .05, 1.1) * one;
      for (int i = 0; i < 16; i++) { float f = float(i); float g = f * 2.39996 + spin; s += castOver(q.xy + vec2(cos(g), sin(g)) * sqrt((f + .5) / 16.) * loose, q.z); } s /= 16.; }
    s *= on * (1. - smoothstep(.72, .98, out0));
  }
  float dark = 0.; if (z < 40.) { // where things meet
    float reach = .34; vec3 t1 = normalize(cross(n, abs(n.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), t2 = cross(n, t1);
    for (int i = 0; i < 8; i++) { float f = float(i); float g = f * 2.39996; vec3 v = p + (n * (.25 + .09 * f) + (t1 * cos(g) + t2 * sin(g)) * (.45 + .07 * f)) * reach; vec2 e = v.xy / -v.z / wide * .5 + .5; float h = -v.z - 1. / max(w(e), 1e-5); dark += step(.015, h) * (1. - smoothstep(.35, .9, h)); }
    dark = smoothstep(.2, .85, dark / 8.) * (1. - smoothstep(22., 40., z)) * castHow.w;
  }
  float cell = length(fract(c) - .5); float far1 = smoothstep(18., 46., z);
  float dots = 1. - smoothstep(-.12, .12, cell - .76 * smoothstep(.03, .62, s)); float full = mix(max(dots * step(.02, s), smoothstep(.56, .7, s)), s, far1); // the middle in one tone, the edge gone to dots
  k *= mix(vec3(1.), castHue, full * castHow.x); return k * mix(vec3(1.), vec3(.66, .62, .8), dark * (1. - .55 * full));
}`.replace(/castSpot\(([^()]*)\)/g, '(vec3((($1) * 2. - 1.) * wide, -1.) / max(w($1), 1e-5))')

  const v3 = () => new THREE.Vector3(); const now = { much: 0, corner: 0, dir: null, here: '', half: 0 }; let still; let moves; let eye0; let scene; let plain; let was = null; let fresh = false; let turn2 = 0
  C.uniforms = () => { C.U = { castStill: { value: null }, castMoves: { value: null }, castAt: { value: new THREE.Matrix4() }, castHow: { value: new THREE.Vector4() }, castHue: { value: v3().set(1, 1, 1) }, castSun: { value: v3().set(0, 1, 0) } }; return C.U }
  // each picture (home.js): where one is, the lamp of the world, how much is seen of it
  C.tick = (dt, here, flying, lamp, turn, { night = 0, cover = 0, dusk = 0 } = {}) => {
    fresh = fresh || ++turn2 % C.every === 0 || (dt > 0.025 && !C.round); now.here = flying ? '' : here; if (!lamp || !C.U) return; now.flat = (now.flat || v3()).copy(lamp.position).normalize(); now.dir = (now.dir || v3()).copy(now.flat).applyQuaternion(turn); // (the lamp is meant for ground that lies flat)
    const k = now.set ? 1 - Math.exp(-dt * 2) : 1; now.set = true
    now.much += ((1 - 0.5 * night) * (1 - 0.45 * cover) - now.much) * k; now.loose = 0.11 + 0.16 * cover + 0.05 * night; const h = C.U.castHue.value; const mix = (a, b, c) => { const q = a + (b - a) * dusk; return q + (c - q) * night }; h.set(mix(0.58, 0.55, 0.5), mix(0.58, 0.47, 0.52), mix(0.82, 0.74, 0.76))
  }
  const depth = (n) => { const t = new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); return t }
  function make () {
    still = depth(FINE); moves = depth(QUICK); eye0 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.5, DEEP); scene = new THREE.Scene(); scene.onBeforeRender = () => {}; scene.autoUpdate = false
    plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, fog: false }); plain.defines = { STRAIGHT: '' }; C.U.castStill.value = still.depthTexture; C.U.castMoves.value = moves.depthTexture
  }
  const mid = v3(); const up = v3(); const to = v3(); const p = v3(); const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
  // is a ball round p (in the world) in the patch?
  const inside = (r) => { p.applyMatrix4(eye0.matrixWorldInverse); const h = now.half + r; return Math.abs(p.x) < h && Math.abs(p.y) < h }
  function shot (renderer, draw, target, list, material) {
    scene.overrideMaterial = material; scene.children = list; const auto = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(target); try { draw(scene, eye0) } finally { renderer.autoClear = auto; scene.children = [] }
  }
  // Whoever moves is drawn for this in something plain that no lamp shines on: with the materials they wear three.js would look into every one of them anew, twice a picture
  const worn = new WeakMap()
  const plainly = (mesh, carry) => {
    let two = worn.get(carry); if (!two) worn.set(carry, two = {}); const kind = (mesh.isSkinnedMesh ? 'skin' : '') + (mesh.morphTargetInfluences ? 'morph' : '')
    return two[kind] || (two[kind] = Planet.carried(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, fog: false, skinning: !!mesh.isSkinnedMesh, morphTargets: !!mesh.morphTargetInfluences }), carry))
  }
  // whoever moves: all that is carried whole (shapes.js: carry) or says so itself (userData.casts), and is not see-through
  const swapped = []
  function living (o, all, whose) {
    if (!o.visible || o === C.skip) return; const carry = o.userData.carry || whose
    if (o.userData.carry) { p.setFromMatrixPosition(o.matrixWorld); if (o.children[0] && !o.isMesh && p.lengthSq() < 1e-6) p.setFromMatrixPosition(o.children[0].matrixWorld); p.applyMatrix4(carry); if (!inside(4)) return }
    if (o.isMesh && !o.userData.what) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m.transparent && m.visible && (o.userData.casts || (m.defines && 'CARRIED' in m.defines))) { all.push(o); if (!m.isShaderMaterial && carry) { swapped.push(o, o.material); o.material = plainly(o, carry) } } }
    for (const c of o.children) living(c, all, carry)
  }
  // before the last step of a picture (ink.js)
  C.gather = (renderer, draw, main, eye) => {
    const U = C.U; const s = now.here && window.Worlds && Worlds.scene(now.here); if (!C.on || !s || !now.dir) { U.castHow.value.set(0, 0, 0, 0); return }
    if (!still) make(); const o = s.o; mid.set(...o.space); up.setFromMatrixPosition(eye.matrixWorld).sub(mid); const high = Math.max(0, up.length() - o.r - 1); up.normalize(); if (high > 90) { U.castHow.value.set(0, 0, 0, 0); return }
    const half = WIDE.find((q, i) => high < [9, 22, 40, 999][i] + (was && was.half === q ? 2 : 0)); to.set(0, 0, -1).transformDirection(eye.matrixWorld); to.addScaledVector(up, -to.dot(up)); to.multiplyScalar(C.round ? 0 : half * 0.5).addScaledVector(up, o.r + 1).setLength(o.r + 2).add(mid)
    const marks = s.root.children.length + s.small.children.length - C.more; const dir = now.dir
    if (!was || was.half !== half || was.key !== now.here || was.marks !== marks || was.at.distanceTo(to) > half * (C.round ? 0.16 : 0.05) || was.flat.angleTo(now.flat) > 0.004 || (C.round && was.dir.angleTo(dir) > was.at.distanceTo(to) / o.r + 0.02)) { // (the last: set down somewhere else, the lamp is told of it a picture later)
      was = { half, key: now.here, marks, at: to.clone(), dir: dir.clone(), flat: now.flat.clone() }; now.half = half
      eye0.left = eye0.bottom = -half; eye0.right = eye0.top = half; eye0.updateProjectionMatrix(); eye0.up.set(0, 1, 0); if (Math.abs(dir.y) > 0.95) eye0.up.set(1, 0, 0); eye0.position.copy(to).addScaledVector(dir, DEEP * 0.5); eye0.lookAt(to); eye0.updateMatrixWorld(true); eye0.matrixWorldInverse.copy(eye0.matrixWorld).invert()
      const list = []; const shown = []; for (const g of [s.root, s.small]) for (const m of g.children) if (m.userData.what === 'body' || m.userData.what === 'small') { const b = m.geometry.boundingSphere; if (!b) continue; p.copy(b.center); if (inside(b.radius)) { list.push(m); shown.push(m.visible); m.visible = true } }
      shot(renderer, draw, still, list, plain); list.forEach((m, i) => { m.visible = shown[i] }); C.drawn++; C.count = list.length; fresh = true
    }
    if (fresh) { fresh = false; const all = []; for (const c of main.children) living(c, all); C.living = all.length; try { shot(renderer, draw, moves, all, null) } finally { for (let i = 0; i < swapped.length; i += 2) swapped[i].material = swapped[i + 1]; swapped.length = 0 } }
    U.castAt.value.copy(bias).multiply(eye0.projectionMatrix).multiply(eye0.matrixWorldInverse).multiply(eye.matrixWorld); U.castSun.value.copy(was.dir).transformDirection(eye.matrixWorldInverse); U.castHow.value.set(now.much * Math.min(1, Math.max(0, (88 - high) / 25)), half, now.loose, 0.85)
  }
  C.again = () => { was = null }
  return C
})()
window.Cast = Cast
