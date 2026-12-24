// What the story planets are made of underfoot, painted by the graphics card: for every spot of
// the ball (p: how far from the planet's middle, in blocks) its colour. No blocks are seen there;
// the flat world below only carries whoever walks (../planets.js).
/* global THREE, Planet, Stories */
'use strict'
const Ground = (() => {
  const TOOLS = `
varying vec3 vP; varying vec3 vN; varying vec3 vE; uniform float light, t;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 hash2(vec2 p){ return vec2(hash(p), hash(p + 37.7)); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .55 + noise(p * 2.1 + 7.) * .28 + noise(p * 4.3 + 3.) * .17; }
float blob(vec2 p, vec2 c, float r, float wild){ vec2 d = p - c; return length(d) - r * (1. + wild * (noise(d * .35 + c) - .5)); } // < 0 inside
float line(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
float on(float d, float soft){ return 1. - smoothstep(-soft, soft, d); } // 1 inside, 0 outside
vec3 c(int h){ return vec3(float((h / 65536) % 256), float((h / 256) % 256), float(h % 256)) / 255.; }
// little things strewn about: x = 1 on a dot of size r, y = which one it is
vec2 dots(vec2 p, float every, float r, float chance){ vec2 i = floor(p / every); vec2 o = (.2 + .6 * hash2(i)) * every; float k = hash(i + 9.1); return vec2(k < chance ? on(length(p - i * every - o) - r * (.6 + .8 * hash(i + 4.)), .015) : 0., hash(i + 2.)); }
float cells(vec2 p, out float id){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y); float d = length(g + .15 + .7 * hash2(i + g) - f); if (d < a) { b = a; a = d; id = hash(i + g + 5.); } else if (d < b) b = d; } return b - a; }
vec3 water(vec2 p, float d, vec3 shallow, vec3 deep){ // d: how far inside the shore, below 0
  float id; float net = 1. - smoothstep(.02, .14, cells(p * .9 + vec2(sin(t * .4 + p.y), cos(t * .35 + p.x)) * .18, id));
  vec3 k = mix(shallow, deep, smoothstep(0., 4., -d)) + net * .09;
  float wave = sin(d * 3.4 + t * 1.1 + noise(p) * 3.); return mix(k, vec3(1.), max(smoothstep(.75, .95, wave) * smoothstep(-2.6, -.2, d) * .6, smoothstep(-.28, -.05, d) * .9)); }
`
  // (tokyo.js and bamboo.js bring their own)
  // each: vec3 ground(vec2 p), and vec3 back(vec2 q) for the far side, q from the point furthest away
  const LAND = {
    prince: `
vec3 ground(vec2 p){
  float n = fbm(p * .45); float fine = noise(p * 9.);
  vec3 k = mix(c(0x5fa08a), c(0x8cc79a), n); k = mix(k, c(0x4b8a86), smoothstep(.55, .8, fbm(p * .3 + 20.)) * .7); // meadow in the evening
  k *= .94 + .1 * fine;
  float ash = blob(p, vec2(-7., -6.5), 5.2, .7); k = mix(k, mix(c(0x6d5a68), c(0x9a7f80), fbm(p * 1.3)), on(ash, .5)); float id; float crack = cells(p * .8, id); k = mix(k, c(0xff9a52), on(ash + 1.4, .4) * (1. - smoothstep(.0, .05, crack)) * (.5 + .3 * sin(t + p.x)));
  float wheat = blob(p, vec2(10.5, -7.5), 5.6, .5); k = mix(k, mix(c(0xd8a640), c(0xf4d272), .5 + .5 * sin(p.x * 5. + noise(p) * 3.)), on(wheat, .35));
  float sand = blob(p, vec2(12., 11.5), 6., .7); float rip = sin(p.y * 4. + fbm(p * .5) * 9.); k = mix(k, mix(c(0xecc98c), c(0xf8e2b4), .5 + .4 * rip), on(sand, .7));
  float pond = blob(p, vec2(-11., 7.5), 3.6, .45); k = mix(k, c(0xe8d9ae), on(pond - .55, .12)); if (pond < 0.) k = water(p, pond, c(0x78c8d6), c(0x2b5f9c));
  float way = min(line(p, vec2(-4., 9.), vec2(-1.6, 4.4)), min(line(p, vec2(-1.6, 4.4), vec2(.2, .8)), min(line(p, vec2(.2, .8), vec2(-5., -4.5)), min(line(p, vec2(.6, 1.4), vec2(6.5, -4.)), line(p, vec2(-.6, 3.), vec2(8., 7.5)))))) + noise(p * 1.4) * .25;
  float gap = cells(p * 1.9, id); vec3 stone = mix(c(0xd9c7b4), c(0xb7a6b0), id) * (.9 + .15 * fine); k = mix(k, mix(c(0x9db48c), stone, smoothstep(.06, .13, gap)), on(way - .72, .1) * on(sand * -1., .3));
  float bed = length(p - vec2(0., -.6)); k = mix(k, c(0x7a5648) * (.85 + .3 * fine), on(bed - 1.35, .05));
  vec2 f = dots(p, .9, .07, .4); k = mix(k, f.y < .4 ? c(0xffffff) : f.y < .75 ? c(0xffe07a) : c(0xf3a9c8), f.x * on(-ash, .3) * on(-wheat, .3) * on(-sand, .3) * on(.9 - way, .1) * on(-pond + .6, .1) * step(1.5, bed));
  return k;
}
vec3 back(vec2 q){ // night meadows: moss, lavender, a rose field, gold wheat, a pond
  float n = fbm(q * .5 + 3.); float fine = noise(q * 9.); vec3 k = mix(c(0x4f8f8a), c(0x86bf9a), n) * (.94 + .1 * fine); k = mix(k, c(0x9a8fc8), smoothstep(.52, .7, fbm(q * .33 + 13.)) * .75);
  float rose = blob(q, vec2(-5., -4.), 3.6, .6); k = mix(k, mix(c(0xc98a98), c(0xe9b7b8), fbm(q * 1.2)), on(rose, .5)); float wheat = blob(q, vec2(6., 5.), 3.4, .6); k = mix(k, mix(c(0xd8a640), c(0xf4d272), .5 + .5 * sin(q.x * 5. + noise(q) * 3.)), on(wheat, .4));
  float pond = blob(q, vec2(5.5, -5.), 2.2, .5); k = mix(k, c(0xe8d9ae), on(pond - .4, .1)); if (pond < 0.) k = water(q, pond, c(0x78c8d6), c(0x2b5f9c));
  float id; float way = abs(length(q - vec2(.5, 0.)) - 5. - noise(q * .6) * 1.6); float gap = cells(q * 1.9, id); k = mix(k, mix(c(0x9db48c), mix(c(0xd9c7b4), c(0xb7a6b0), id), smoothstep(.06, .13, gap)), on(way - .5, .1) * on(-pond + .5, .1));
  vec2 f = dots(q, .9, .07, .5); return mix(k, f.y < .4 ? c(0xffffff) : f.y < .75 ? c(0xffe07a) : c(0xf3a9c8), f.x * on(.6 - way, .1) * on(-pond + .6, .1));
}`,
    sponge: `
float road(vec2 p){ return p.y - 2.2 - sin(p.x * .16) * 1.6; }
vec3 ground(vec2 p){
  float n = fbm(p * .3); float fine = noise(p * 11.); float id;
  vec3 k = mix(c(0xe9d49a), c(0xf7ebc0), n); k = mix(k, c(0xcfc48a), smoothstep(.52, .75, fbm(p * .22 + 11.)) * .6); // the sea bed
  k = mix(k, c(0x9fcf9c), smoothstep(.62, .78, fbm(p * .26 + 40.)) * .75);
  k += .035 * sin(p.y * 5. + fbm(p * .6) * 8.) * on(-abs(road(p)) + 2.4, .4);
  float field = -(p.y + 13.5 + sin(p.x * .3) * 1.4 + noise(p * .6) * 1.5); vec3 grass = mix(c(0x58b58b), c(0x9ada8f), fbm(p * .5)); grass = mix(grass, c(0x3f9d8f), smoothstep(.55, .75, fbm(p * .35 + 5.)) * .6); grass *= .95 + .08 * fine; // jellyfish fields
  vec2 f = dots(p, 1.3, .12, .5); grass = mix(grass, f.y < .5 ? c(0xffb3d6) : c(0xfff3a8), f.x); k = mix(k, grass, on(-field, .35));
  float goo = blob(p, vec2(4., 25.), 8.5, .55); float beach = goo - 5.2 - noise(p * .5) * 1.2; // the lagoon and its beach
  vec3 sand = mix(c(0xfff0c4), c(0xffe3a2), .5 + .5 * sin(p.y * 3. + p.x + fbm(p * .7) * 9.)) * (.97 + .05 * fine); sand = mix(sand, c(0xe6c98c), on(goo - .9, .25)); f = dots(p + 5., 1.1, .06, .45); sand = mix(sand, f.y < .5 ? c(0xf59ab0) : c(0xffffff), f.x);
  k = mix(k, sand, on(beach, .25)); if (goo < 0.) k = water(p, goo, c(0x9fe8dc), c(0x2f9fc6));
  float tree = length(p - vec2(-20., -8.)); k = mix(k, c(0x8a9a80), on(tree - 4.4, .06)); k = mix(k, mix(c(0x5fae4e), c(0x93d267), fbm(p)), on(tree - 4., .06));
  float r = road(p); float street = abs(r) - 1.55; vec3 tar = mix(c(0x6f7f8c), c(0x83939d), fbm(p * 1.7)) * (.96 + .07 * fine); // the road, its edge and its stripes
  k = mix(k, c(0xd8d2b8), on(street - .28, .05)); k = mix(k, tar, on(street, .05)); k = mix(k, c(0xf6e58e), on(abs(r) - .07, .02) * step(.45, fract(p.x * .4)));
  float yard = min(max(abs(p.x - 11.) - 5.2, abs(p.y - 8.6) - 3.6), max(abs(p.x + 11.5) - 3.6, abs(p.y - 8.) - 3.4)); k = mix(k, c(0xb9b6a2) * (.95 + .08 * fine), on(yard, .08)); k = mix(k, c(0xf4f1e2), on(yard, .02) * on(abs(p.y - 5.9) - .75, .02) * on(abs(fract(p.x / 1.7) - .5) - .03, .01));
  float path = min(line(p, vec2(9., -3.), vec2(9., .6)), min(line(p, vec2(0., -4.4), vec2(0., .8)), line(p, vec2(-9.5, -3.), vec2(-9.5, .8)))); float gap = cells(p * 1.7, id); k = mix(k, mix(c(0xcdbb8c), mix(c(0xf4ead0), c(0xd9e2dc), id), smoothstep(.05, .12, gap)), on(path - .6, .06) * on(-street + .3, .05));
  return k;
}
vec3 back(vec2 q){ // the open sea bed: sand waves, a violet trench, coral gardens, kelp, and the road going on
  float n = fbm(q * .3 + 5.); float fine = noise(q * 11.); float id; vec3 k = mix(c(0xe9d49a), c(0xf7ebc0), n); k += .035 * sin(q.y * 5. + fbm(q * .6) * 8.);
  float kelp = blob(q, vec2(-9., -10.), 8., .7); k = mix(k, mix(c(0x4fae8c), c(0x8fd59a), fbm(q * .6)) * (.94 + .1 * fine), on(kelp, .5));
  float reef = blob(q, vec2(10., -9.), 7.5, .7); k = mix(k, mix(c(0xf2a7b4), c(0xffd3bd), fbm(q * .7)), on(reef, .6)); vec2 f = dots(q, .8, .1, .5); k = mix(k, f.y < .5 ? c(0xff8fb0) : c(0x8fe0d6), f.x * on(reef, .3));
  float deep = blob(q, vec2(-9., 13.), 6.5, .7); k = mix(k, mix(c(0x4b4a8c), c(0x7f78bd), fbm(q * .8)), on(deep, .7)); f = dots(q + 3., .9, .06, .5); k = mix(k, c(0x9ff0e6), f.x * on(deep, .3));
  float u = q.x / 23.6; float r = q.y - 1.75 + 1.27 * u - sin(q.x * .4) * 1.5 * max(0., 1. - u * u); float street = abs(r) - 1.45; vec3 tar = mix(c(0x6f7f8c), c(0x83939d), fbm(q * 1.7)) * (.96 + .07 * fine);
  float town = max(abs(q.x) - 18. - noise(q * .7) * 1.5, abs(q.y - 1.6) - 6.4 - noise(q * .7 + 9.) * 1.5); vec2 slab = q * vec2(1.05, 1.05) + vec2(step(.5, fract(q.y * .525)) * .5, 0.); vec2 e = abs(fract(slab) - .5); // the pavement of Bikini Bottom city
  vec3 pave = mix(c(0xcfd3c0), c(0xe6e2c8), noise(floor(slab) * 3.7)) * (.95 + .07 * fine); pave = mix(pave, c(0xa9b3a8), smoothstep(.455, .485, max(e.x, e.y))); k = mix(k, pave, on(town, .35));
  float ring = length(q - vec2(0., 5.)); vec3 tile = mix(c(0x7fc4c4), c(0xf2ead0), step(.5, fract(atan(q.x, q.y - 5.) * 2.546))); tile = mix(tile, c(0xf0a48c), on(abs(ring - 2.55) - .16, .02)); k = mix(k, tile, on(ring - 2.7, .03)); // its square
  k = mix(k, c(0xd8d2b8), on(street - .28, .05)); k = mix(k, tar, on(street, .05)); k = mix(k, c(0xf6e58e), on(abs(r) - .07, .02) * step(.45, fract(q.x * .4)));
  f = dots(q + 9., 1.4, .07, .4); return mix(k, f.y < .5 ? c(0xf59ab0) : c(0xffffff), f.x * on(-street, .1));
}`,
    wars: `
vec3 ground(vec2 p){
  float n = fbm(p * .3); float fine = noise(p * 11.); float id;
  float rip = sin(p.y * 2.6 + p.x * .7 + fbm(p * .35) * 10.); vec3 k = mix(c(0xdfb377), c(0xf6d9a4), .5 + .32 * rip + .3 * (n - .5)); // dunes, to the south
  float wood = p.y + 10.5 + noise(p * .4) * 3.; vec3 moss = mix(c(0x4f7f45), c(0x86ad58), fbm(p * .6)); moss = mix(moss, c(0x6b5a3c), smoothstep(.58, .72, fbm(p * .5 + 9.))); moss *= .88 + .2 * fine; vec2 f = dots(p, .8, .08, .4); moss = mix(moss, f.y < .5 ? c(0xd9c07a) : c(0xa7d6a0), f.x);
  float ice = -(p.x - 13.5 - noise(p * .35 + 4.) * 3.); vec3 snow = mix(c(0xdfeaf6), c(0xffffff), n); snow = mix(snow, c(0xa9cfe8), smoothstep(.5, .62, fbm(p * .28 + 31.)) * .8); float crack = cells(p * .45, id); snow = mix(snow, c(0x7fb2d8), (1. - smoothstep(0., .03, crack)) * .6);
  float red = p.x + 13.5 + noise(p * .35 + 8.) * 3.; float band = sin(length(p + vec2(30., 0.)) * 1.7 + fbm(p * .5) * 5.); vec3 rock = mix(c(0xa8503a), c(0xd98457), .5 + .5 * band); rock = mix(rock, c(0x7a3a34), (1. - smoothstep(0., .04, cells(p * .5, id))) * .7); rock *= .93 + .12 * fine;
  k = mix(k, moss, on(wood, .5)); k = mix(k, rock, on(red, .6)); k = mix(k, snow, on(ice, .5));
  float town = blob(p, vec2(-1., -1.5), 8.6, .35); float gap = cells(p * 1.15, id); vec3 pave = mix(c(0xcbb596), c(0xe8d8ba), id) * (.93 + .1 * fine); k = mix(k, mix(c(0xb39a78), pave, smoothstep(.04, .1, gap)), on(town, .5)); // the square of the town
  float pad = length(p - vec2(9., 4.5)); vec3 metal = mix(c(0x7f868f), c(0x969da5), step(.5, fract(p.x * .5) ) * .5 + step(.5, fract(p.y * .5)) * .5) * (.95 + .08 * fine); k = mix(k, metal, on(pad - 4., .04)); k = mix(k, c(0xf2b84a), on(abs(pad - 3.55) - .1, .02)); k = mix(k, c(0xf4efe2), on(abs(pad - 2.2) - .05, .02) * step(.3, fract(atan(p.y - 4.5, p.x - 9.) * 2.)));
  float farm = max(abs(p.x + 9.5) - 3., abs(p.y - 9.) - 2.4); k = mix(k, c(0x8b6a48), on(farm, .06)); k = mix(k, mix(c(0x6fae5a), c(0x9fd077), noise(p * 5.)), on(farm + .15, .05) * step(.5, fract(p.y * .62)));
  float track = abs(p.y - 15. - sin(p.x * .3) * 1.2); k = mix(k, k * .86, on(abs(track - .7) - .13, .05) * (1. - on(ice, .1)));
  return k;
}
vec3 back(vec2 q){ // black rock with lava in its cracks, ash, and a lake of it
  float n = fbm(q * .35 + 2.); float fine = noise(q * 9.); float id; vec3 k = mix(c(0x3a3440), c(0x6a5c62), n) * (.86 + .24 * fine); k = mix(k, c(0x8d7f7c), smoothstep(.55, .75, fbm(q * .28 + 17.)) * .7);
  float gap = cells(q * .42 + fbm(q * .5) * .7, id); float hot = (1. - smoothstep(.0, .07, gap)) * smoothstep(.36, .56, fbm(q * .22 + 8.)); float glow = .75 + .25 * sin(t * 1.3 + q.x + q.y * .7); k = mix(k, c(0xc23a1c), (1. - smoothstep(0., .16, gap)) * smoothstep(.36, .56, fbm(q * .22 + 8.)) * .8); k = mix(k, c(0xffb13d), hot * glow);
  float lake = min(blob(q, vec2(6., 3.), 4., .8), blob(q, vec2(-8., -7.), 2.8, .8)); vec3 lava = mix(c(0xe8461c), c(0xffc24a), fbm(q * .9 + vec2(t * .06, t * .04))); lava = mix(lava, c(0x5a2a26), smoothstep(.62, .7, fbm(q * 1.4 - t * .03)) * .8); k = mix(k, c(0x2a2228), on(lake - .5, .2)); return mix(k, lava, on(lake, .12));
}`
  }

  const VERTEX = 'varying vec3 vP; varying vec3 vN; varying vec3 vE; void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vE = -m.xyz; gl_Position = projectionMatrix * m; }'
  function build (scene, o, U) { // U: { t, light }
    if (o.key === 'kyoto') return window.Kyoto.ground(scene, o, U, TOOLS) // it has hills (kyoto_ground.js)
    const glow = o.key === 'tokyo' && window.StreetGlow; if (glow) Object.assign(U, glow.UNIFORMS()) // its street lamps, and the weather over it (tokyo_glow.js)
    const holes = o.key === 'tokyo' && window.Cellars ? window.Cellars.holes() : []; const vec = (a) => `vec3(${a.map((q) => q.toFixed(6)).join()})` // where a stair goes down
    const whole = o.key === 'tokyo' // one map all round; each function is called once only, since every call is compiled anew
    if (whole) { const { data, long, rows } = window.TokyoGround.sheet(); const plan = new THREE.DataTexture(data, long, rows, THREE.RGBAFormat, THREE.FloatType); plan.needsUpdate = true; U.plan = { value: plan } }
    const m = new THREE.Mesh(new THREE.SphereGeometry(o.r + 1.008, 128, 96), new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERTEX, fragmentShader: `${TOOLS}${glow ? glow.GLSL : ''}${LAND[o.key] || Stories.WORLDS[o.key][0]().LAND}
void main(){
${holes.map((h) => `  { vec3 w = normalize(vP); float d = dot(w, ${vec(h.up)}); if (d > .99 && abs(dot(w, ${vec(h.right)})) / d < ${(h.size[0] / (o.r + 1)).toFixed(6)} && abs(dot(w, ${vec(h.front)})) / d < ${(h.size[1] / (o.r + 1)).toFixed(6)}) discard; }\n`).join('')}  vec3 n = normalize(vP); float a = acos(clamp(n.y, -1., 1.)); vec2 p = length(n.xz) > 1e-5 ? normalize(n.xz) * a * ${o.r.toFixed(1)} : vec2(0.);
  vec2 q = length(n.xz) > 1e-5 ? normalize(n.xz) * (3.14159 - a) * ${o.r.toFixed(1)} : vec2(0.); float edge = a + (noise(n.xz * 5. + n.y * 3.) + noise(n.xz * 11.) * .5 - .75) * .34; // where the far side begins
  ${whole ? 'vec3 k = ground(p);' : 'vec3 k = vec3(0.), far1 = vec3(0.); if (edge < 1.8) k = ground(p); if (edge > 1.68) far1 = back(q); k = mix(k, far1, smoothstep(1.68, 1.8, edge));'} float rim = pow(1. - clamp(dot(normalize(vN), normalize(vE)), 0., 1.), 3.2); k = mix(k, vec3(1., .95, .92), rim * .3);
  float mirror = 0.; ${glow ? `if (snow + wet > .01) { // under the open sky it gets wet, with puddles, or white; less white where people and wheels go
    float open = openSky(n, .5); float low = smoothstep(.42, .7, fbm(p * .55 + 40.)); float dark = 1. - smoothstep(.3, .62, dot(k, vec3(.35, .5, .15)));
    if (wet > .01) { mirror = open * wet * mix(mix(.34, .5, dark), 1., low * smoothstep(.2, .9, wet)); k *= 1. - open * wet * mix(.3, .46, low); if (fall > .02) { vec2 u = p * 2.6; vec2 i = floor(u); float born = hash(i); float age = fract(clock * 1.4 + born * 7.); vec2 o = .25 + .5 * hash2(i + floor(clock * 1.4 + born * 7.)); float ring = abs(length(u - i - o) - age * .24); k += open * step(born, fall) * (1. - smoothstep(.0, .035, ring)) * (1. - age) * .3; } }
    if (snow > .01) { float white = open * smoothstep(0., .4, snow * mix(1.35, .78, dark) - .42 * fbm(p * .9 + 11.) - .12 * noise(p * 6.)); k = mix(k, vec3(.84, .9, .98) * (.93 + .09 * noise(p * 3.)), white * mix(1., .8, dark)); mirror *= 1. - white; } }
  ` : ''}gl_FragColor = vec4(k * mix(vec3(${o.key === 'tokyo' ? '.22, .28, .42' : '.46, .47, .72'}), vec3(1.), light)${glow ? ' + k * streetGlow(n) * (1. - light)' : ''}, .27 + .06 * mirror); // the last: how much of a mirror it is (ink.js)
}` }))
    if (whole) m.renderOrder = 0.5; m.position.set(...o.space); scene.add(m); return m // (Tokyo's after its houses: what they hide need not be painted)
  }
  return { build, TOOLS, home: { t: { value: 0 }, light: { value: 1 } } } // home: for meadow.js, kept by sky.js
})()
window.Ground = Ground
