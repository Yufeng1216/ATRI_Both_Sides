// Kyoto underfoot: slabs of stone laid across the lanes, moss, raked gravel, the river and the ponds, and over all of it
// the season of that side: petals, grass, fallen leaves, snow. Drawn from the same heights everybody walks on.
/* global THREE, KyotoLand */
'use strict'
const KyotoGround = (() => {
  const G = { glow: null }
  // where lanterns light the ground, and where something has fallen from a tree: [way, how far, how much] each
  G.pools = (lamps, trees) => {
    const long = 512; const rows = 256; const data = new Uint8Array(long * rows * 4); const { PI, sin, cos, acos, atan2, floor, ceil, max, min, exp } = Math
    const lay = (list, k) => { for (const [v, wide, much] of list) {
      const b = acos(max(-1, min(1, v[1]))); const a = (atan2(v[0], v[2]) + 2 * PI) % (2 * PI); const e = wide * 1.7 / 33; const j0 = max(0, floor((b - e) / PI * rows)); const j1 = min(rows - 1, floor((b + e) / PI * rows))
      for (let j = j0; j <= j1; j++) { const t = (j + 0.5) * PI / rows; const s = sin(t); const n = min(long / 2, ceil(e / max(0.03, s) / (2 * PI) * long)); const m = floor(a / (2 * PI) * long)
        for (let i = -n; i < n; i++) { const x = (m + i + long) % long; const p = (x + 0.5) * 2 * PI / long; const d = v[0] * s * sin(p) + v[1] * cos(t) + v[2] * s * cos(p); const q = acos(min(1, d)) * 33 / wide; const at = (j * long + x) * 4 + k; data[at] = min(255, data[at] + 255 * much * exp(-q * q * 2.2)) } }
    } }
    lay(lamps, 0); lay(trees, 1); const t = new THREE.DataTexture(data, long, rows, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t
  }
  function mesh () {
    const [nx, nz] = KyotoLand.NET; const net = KyotoLand.net(); const R = KyotoLand.R1 || 33.008; const at = new Float32Array((nx + 1) * (nz + 1) * 3); const index = []; let k = 0
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const v = KyotoLand.corner(i, j); const r = R + net[j * nx + i % nx]; at[k++] = v[0] * r; at[k++] = v[1] * r; at[k++] = v[2] * r }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; const b = a + nx + 1; if (j) index.push(a, b, a + 1); if (j < nz - 1) index.push(a + 1, b, b + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals()
    const n = g.attributes.normal; for (let j = 0; j <= nz; j++) { const a = j * (nx + 1); const b = a + nx; const v = new THREE.Vector3().fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) }
    return g
  }
  const LOOK = `
uniform sampler2D plan, pools; varying vec3 vO;
vec4 seasons(vec3 v){ // as in kyoto_land.js
  float a = atan(v.x, v.z) / 1.5707963 + .8 * (.055 * sin(v.y * 9. + v.x * 3.) + .04 * sin(v.y * 23. + 1.7) + .02 * sin(v.x * 31. + v.z * 27.));
  vec4 d = abs(mod(a - vec4(0., 1., 2., 3.) + 6., 4.) - 2.); d = min(d, 4. - d); return 1. - smoothstep(.37, .63, d);
}
float wobble(vec2 p){ return noise(p) - .5; }
vec3 slabs(vec2 at, float lat, vec3 tint){ // rows across the lane, every row with its own joints
  float row = floor(lat / .42); float many = floor(207. * max(.05, sin((row + .5) * .42 / 33.)) / .74); float u = at.x * many + step(.5, fract(row * .5)) * .5 + hash(vec2(row, 3.)) * .2; float id = hash(vec2(floor(u), row));
  vec2 f = vec2(fract(u) * .74, fract(lat / .42) * .42); float gap = min(min(f.x, .74 - f.x), min(f.y, .42 - f.y)); vec3 k = tint * (.86 + .2 * id) * (.95 + .08 * noise(vec2(u * 9., lat * 14.)));
  return mix(k * .55, k, smoothstep(.006, .026, gap));
}
void main(){
  vec3 n = normalize(vP); float a = acos(clamp(n.y, -1., 1.)); float turn = atan(n.x, n.z) / 6.2831853; turn -= floor(turn); float lat = a * 33.; float side = sin(a);
  // a flat piece of paper for noise: from above on the caps, wound round the middle
  vec2 p = abs(n.y) > .72 ? n.xz * 33. : vec2(turn * 207. * .84, lat); vec4 d = texture2D(plan, vec2(turn, a / 3.14159265)); vec4 pool = texture2D(pools, vec2(turn, a / 3.14159265)); vec4 s = seasons(n); s /= dot(s, vec4(1.));
  float stone = (d.r * 2. - 1.) * 1.6, wet = (d.g * 2. - 1.) * 4., earth = (d.b * 2. - 1.) * 1.6, sand = (d.a * 2. - 1.) * 1.6; float fine = noise(p * 9.), f = fbm(p * .5), g = fbm(p * 1.7 + 9.);
  float steep = 1. - clamp(dot(normalize(vO), n), 0., 1.); vec3 k;
  { // moss and grass
    vec3 spring = mix(c(0x8fbf6a), c(0xc6df92), f), summer = mix(c(0x2f7a45), c(0x74b04e), f), autumn = mix(c(0x8a8a45), c(0xc9ae5c), f); summer = mix(summer, c(0x1f5f48), smoothstep(.5, .75, g) * .6);
    k = (spring * s.x + summer * s.y + autumn * s.z + mix(c(0x7a8a72), c(0xa9b49a), f) * s.w) * (.9 + .16 * fine); k = mix(k, c(0x6f6250) * (.8 + .4 * g), smoothstep(.06, .2, steep) * .55); // bare soil where it is steep
    k = mix(k, k * .72, pool.g * .5);
  }
  vec3 way = mix(c(0xb89a72), c(0xd4bb92), g) * (.92 + .12 * fine); k = mix(k, way, on(earth + wobble(p * 1.6) * .5, .12));
  if (sand < 1.) { // pale gravel, combed; before the abbot's house in long rows, with rings round the stones
    vec3 w = c(0xe9e6dc) * (.93 + .1 * noise(p * 22.)); vec2 q = vec2(turn, lat); float rows1 = sin(lat * 24.); w *= .93 + .07 * (sand < -.05 ? rows1 : 0.); k = mix(k, c(0x9b988e), on(sand - .12, .02)); k = mix(k, w, on(sand, .02));
  }
  vec3 tint = mix(mix(c(0xb7b2a8), c(0xa9aba6), f), c(0xc2b7a4), s.x * .5); float edge = on(stone, .02); vec3 laid = slabs(vec2(turn, a), lat, tint); k = mix(k, c(0x77746c), on(stone - .09, .02)); k = mix(k, laid, edge);
  float dry = smoothstep(-.02, .05, wet); float open = dry * (1. - .75 * edge * on(stone + .55, .25));
  // what falls there
  { vec2 t1 = dots(p, .15, .02, .7), t2 = dots(p + 5., .19, .024, .65); float much = clamp(.16 + pool.g * 1.25, 0., 1.);
    k = mix(k, mix(c(0xffd3df), c(0xfff4f6), t1.y), max(t1.x * step(t1.y * .9, much), t2.x * step(t2.y, much * .8)) * s.x * dry); k = mix(k, c(0xf7ccd8), smoothstep(.55, 1., pool.g) * smoothstep(.35, .6, g) * .6 * s.x * open);
    vec3 leaf = t1.y < .4 ? c(0xd8452c) : t1.y < .75 ? c(0xf08a34) : c(0xf6c64a); k = mix(k, leaf, max(t1.x, t2.x) * step(t1.y * .8, much) * s.z * dry); k = mix(k, mix(c(0xc64a2c), c(0xec9a3c), fine), smoothstep(.5, .95, pool.g) * smoothstep(.36, .56, g) * .7 * s.z * open);
    vec2 t3 = dots(p + 11., .9, .05, .5); k = mix(k, t3.y < .5 ? c(0xffffff) : c(0x9f8fe0), t3.x * s.y * open * on(-stone + .1, .05) * on(-earth + .1, .05)); }
  { float white = s.w * open * smoothstep(-.1, .32, s.w * 1.15 - .28 * g - smoothstep(.12, .3, steep) * .5); white *= 1. - .9 * on(earth + .3, .2); white *= 1. - .82 * on(sand, .04) * step(.5, sin(lat * 24.) * .5 + .5); k = mix(k, mix(c(0xdfe8f5), c(0xffffff), .5 + .5 * g) * (.96 + .05 * fine), white); }
  float shine = 0.;
  if (wet < .06) { // the river runs, the ponds lie still
    float river = smoothstep(-.8, -1.0, length(vP) - 33.); float deep = -wet; vec2 q = p; float run = sin(deep * 3. - t * .7 + noise(p * .9) * 5.); float id;
    vec3 bed = mix(c(0x6fa58c), c(0x2c6a72), smoothstep(0., 3., deep)); bed = mix(bed, c(0x8f9a80), (1. - smoothstep(.05, .3, cells(p * 1.5, id))) * .25 * river); float net = 1. - smoothstep(.02, .12, cells(p * 1.1 + vec2(sin(t * .5 + p.y), t * .5 * river + cos(t * .4 + p.x)) * .2, id));
    vec3 still = mix(c(0x5f8f6a), c(0x24493f), smoothstep(0., 2.4, deep)); vec3 w = mix(still, bed + net * .11, river); w = mix(w, vec3(.93, .98, 1.), river * smoothstep(.93, 1., run) * .35 + on(deep - .06, .04) * .5); w = mix(w, mix(c(0xe8a070), c(0xf0c0a0), g), .12 * s.z);
    vec2 t1 = dots(p + vec2(sin(t * .05), t * .12 * river), .6, .05, .4); w = mix(w, c(0xffdfe8), t1.x * s.x); w = mix(w, t1.y < .2 ? c(0xe0542c) : c(0xf09a3c), t1.x * s.z); k = mix(k, w, on(wet, .03)); shine = on(wet + .05, .04) * mix(1., .72, river) * (.86 + .14 * net);
  }
  float rim = pow(1. - clamp(dot(normalize(vN), normalize(vE)), 0., 1.), 3.2); float slope = clamp(dot(normalize(vO), normalize(n + vec3(.25, .3, .2))), 0., 1.); k *= mix(1., .62 + .42 * slope, smoothstep(.01, .08, steep)); k = mix(k, vec3(1., .96, .93), rim * .25);
  vec3 lamp = vec3(1., .62, .28) * pool.r * (1. - light); gl_FragColor = vec4(k * (mix(vec3(.27, .31, .47), vec3(1.), light) + lamp * 1.25) + lamp * .1, .27 + .06 * shine); // the last: how much of a mirror it is (ink.js)
}`
  G.build = function * (scene, o, U, tools, make) {
    const { data, long, rows } = yield * KyotoLand.sheeting(); const lists = make(); yield; const plan = new THREE.DataTexture(data, long, rows, THREE.RGBAFormat); plan.wrapS = THREE.RepeatWrapping; plan.magFilter = plan.minFilter = THREE.LinearFilter; plan.needsUpdate = true
    U.plan = { value: plan }; U.pools = { value: G.pools(lists.lamps, lists.trees) }; yield
    const m = new THREE.Mesh(mesh(), new THREE.ShaderMaterial({ uniforms: U, fragmentShader: tools + LOOK, vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vE; varying vec3 vO; void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position, 1.); vO = normal; vN = normalize(normalMatrix * normal); vE = -m.xyz; gl_Position = projectionMatrix * m; }' }))
    m.position.set(...o.space); m.renderOrder = 0.5; scene.add(m); return m
  }
  return G
})()
window.KyotoGround = KyotoGround
