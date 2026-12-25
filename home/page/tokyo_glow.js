// Tokyo's streets by night: how much light falls where, as one picture wound round the ball. Pools under the lamps, and along the
// shopping streets what comes out of the shops and down from the boards. The paving (ground.js) and all that stands near the
// ground (shapes.js: body, small) take their light from it; higher up it fades. Only the page uses this, nothing is baked.
/* global ShutoArt, Dome, THREE, Planet, Sites, TokyoMap */
'use strict'
const StreetGlow = (() => {
  const WIDE = 2048; const TALL = 1024; const { PI, sin, cos, min, max, floor, ceil, hypot, asin, atan2 } = Math
  // each ward: how strong its lamps are, how strong its shops, and the colours of the light out of them, one after the other
  const WARM = [1, 0.8, 0.52]; const WHITE = [1, 0.96, 0.9]; const PINK = [1, 0.62, 0.84]; const CYAN = [0.66, 0.92, 1]; const GOLD = [1, 0.84, 0.6]
  const WARDS = {
    akihabara: [0.62, 0.56, [WHITE, CYAN, PINK]], shinjuku: [0.62, 0.58, [GOLD, PINK, WHITE]], shibuya: [0.62, 0.6, [WHITE, PINK, CYAN]], ikebukuro: [0.6, 0.54, [WHITE, GOLD, PINK]], harajuku: [0.6, 0.5, [GOLD, PINK, WHITE]],
    ginza: [0.62, 0.52, [GOLD, WHITE]], roppongi: [0.6, 0.48, [WHITE, GOLD]], asakusa: [0.6, 0.46, [GOLD, WARM]], ueno: [0.58, 0.4, [GOLD, WHITE]], odaiba: [0.58, 0.36, [WHITE, CYAN]], ryogoku: [0.55, 0.3, [GOLD, WARM]], beika: [0.52, 0.24, [WARM, WHITE]]
  }
  const map = new THREE.DataTexture(new Uint8Array(WIDE * TALL * 4), WIDE, TALL, THREE.RGBAFormat); map.wrapS = THREE.RepeatWrapping; map.magFilter = map.minFilter = THREE.LinearFilter
  const roofs = { value: new THREE.DataTexture(new Uint8Array([255, 255, 0, 255]), 1, 1, THREE.RGBAFormat) }; const wet = { value: 0 }; const snow = { value: 0 }; const fall = { value: 0 }; const time = { value: 0 } // the weather's (weather_show.js): how high what stands over each spot is, how wet, how white, how hard it rains
  roofs.value.needsUpdate = true
  const heart = { value: new THREE.Vector4(0, 0, 0, 1e6) } // the middle of the ball, and how far from it the ground is

  let filled = false
  function * fill (things) {
    if (filled) return
    const o = Planet.get('tokyo'); const sum = new Float32Array(WIDE * TALL * 3); const above = new Float32Array(WIDE * TALL); // above: on the expressway, over all that
    heart.value.set(...o.space, o.r + 1)
    const cosLon = new Float64Array(WIDE); const sinLon = new Float64Array(WIDE)
    for (let i = 0; i < WIDE; i++) {
      const w = ((i + 0.5) / WIDE - 0.5) * 2 * PI
      cosLon[i] = cos(w); sinLon[i] = sin(w)
    }
    const pool = (v, r, power, [red, green, blue], over = false) => { // r: how far it reaches, in metres
      const a = r / (o.r + 1); const lat = asin(max(-1, min(1, v[1]))); const lon = atan2(v[2], v[0]); const least = cos(a)
      for (let j = max(0, floor(((lat - a) / PI + 0.5) * TALL)); j <= min(TALL - 1, ceil(((lat + a) / PI + 0.5) * TALL)); j++) {
        const h = ((j + 0.5) / TALL - 0.5) * PI; const y = sin(h); const c = cos(h); const half = c > sin(a) ? min(PI, 1.6 * a / c) : PI; const n = min(WIDE / 2, ceil(half / (2 * PI) * WIDE)); const mid = floor((lon / (2 * PI) + 0.5) * WIDE)
        for (let k = -n; k < n; k++) {
          const i = (mid + k + WIDE * 2) % WIDE; const d = v[0] * c * cosLon[i] + v[1] * y + v[2] * c * sinLon[i]; if (d <= least) continue
          const f = (d - least) / (1 - least); const s = power * f * f * (3 - 2 * f); if (over) { above[j * WIDE + i] += s; continue } const at = (j * WIDE + i) * 3; sum[at] += red * s; sum[at + 1] += green * s; sum[at + 2] += blue * s
        }
      }
    }
    for (const kind of ['lamp', 'street.gaslamp', 'street.lightposts']) for (const [, i, p] of things[kind] || []) { yield; pool(TokyoMap.way(i, p[0], p[1]), 5.2, WARDS[TokyoMap.WARDS[i].key][0], WARM) }
    for (const [, i, [x, z, ry]] of things.flat || []) for (const [a, b, power] of [[0, 3.4, 0.85], [0, 0, 0.75], [0, -3.4, 0.5]]) { yield; pool(TokyoMap.way(i, x + a * cos(ry) + b * sin(ry), z - a * sin(ry) + b * cos(ry)), 6.5, power, WARM) } // home: its lamps are on, in front, inside and behind
    for (const [, i, [x, z, ry]] of things.dome || []) for (const [a, b] of Dome.pools()) { yield; pool(TokyoMap.way(i, x + a * cos(ry) + b * sin(ry), z - a * sin(ry) + b * cos(ry)), 5, 0.95, [0.6, 0.3, 1]) } // violet, all round the dome
    for (const v of ShutoArt.lights()) { yield; pool(v, 7.5, 0.9, WARM, true) }
    for (const [i, w] of TokyoMap.WARDS.entries()) {
      const t = Sites.WARDS[w.key]; const [, power, colours] = WARDS[w.key]; let n = 0
      for (const [l, , what] of [...t.streets, ...(t.avenue ? [[t.avenue, 0, 'avenue']] : [])]) {
        if (what === 'gravel') continue; const far = l.slice(1).reduce((s, p, k) => s + hypot(p[0] - l[k][0], p[1] - l[k][1]), 0)
        for (let s = 1; s < far; s += 2.6) { yield; const [x, z] = Sites.beside(l, s, 0); pool(TokyoMap.way(i, x, z), 5.6, power * 0.5, colours[n++ % colours.length]) }
      }
      for (const [what, x, z, a, b] of t.squares) { // the great crossing and the squares: all over
        if (what !== 'scramble' && what !== 'slabs') continue
        for (let u = -a; u <= a; u += 3) for (let v = -b; v <= b; v += 3) if (hypot(u / a, v / b) < 0.95) {
          yield; pool(TokyoMap.way(i, x + u, z + v), 5.6, power * (what === 'scramble' ? 0.42 : 0.3), colours[n++ % colours.length])
        }
      }
    }
    const to = map.image.data; for (let i = 0; i < WIDE * TALL; i++) { if (!(i % 32768)) yield; for (let k = 0; k < 3; k++) to[i * 4 + k] = 255 * (1 - Math.exp(-sum[i * 3 + k] * 1.9)); to[i * 4 + 3] = 255 * (1 - Math.exp(-above[i] * 1.9)) } // never more than all of it, however many lamps
    map.needsUpdate = true; filled = true
  }
  const GLSL = `
uniform sampler2D glowMap;
vec4 streetGlows(vec3 v) { return texture2D(glowMap, vec2(atan(v.z, v.x) * .15915494 + .5, asin(clamp(v.y, -1., 1.)) * .31830989 + .5)); }
vec3 streetGlow(vec3 v) { return streetGlows(v).rgb; }
uniform sampler2D roofs; uniform float snow, wet, fall, clock;
// how far a spot, so high, lies open to the sky: 0 under a roof, soft at its edge
float openSky(vec3 v, float high) { const vec2 size = vec2(2048., 1024.); vec2 at = vec2(atan(v.z, v.x) * .15915494 + .5, asin(clamp(v.y, -1., 1.)) * .31830989 + .5) * size - .5; vec2 f = fract(at); vec2 i = floor(at) + .5; f = f * f * (3. - 2. * f); vec4 k;
  for (int n = 0; n < 4; n++) { vec2 r = texture2D(roofs, (i + vec2(n == 1 || n == 3 ? 1. : 0., n > 1 ? 1. : 0.)) / size).rg; float o = step((r.x + r.y / 255.) * 65. - 5., high); if (n == 0) k.x = o; else if (n == 1) k.y = o; else if (n == 2) k.z = o; else k.w = o; }
  return mix(mix(k.x, k.y, f.x), mix(k.z, k.w, f.x), f.y); }
float lumps(vec3 p) { return .5 + .25 * sin(p.x * 2.3 + 1.7 * sin(p.z * 1.9)) + .25 * sin(p.z * 2.9 + p.y * 2.1 + 1.3 * sin(p.x * 3.1)); }
`
  const UNIFORMS = () => ({ glowMap: { value: map }, roofs, snow, wet, fall, clock: time })
  // a material of things laid on the ball already: lit from the street up to the second storey, and a little above
  function lit (m, night) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { night, heart }, UNIFORMS())
      s.vertexShader = 'uniform vec4 heart; varying vec3 fromHeart; varying float upward;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfromHeart = position - heart.xyz; upward = normal.y;')
      s.fragmentShader = `uniform float night; uniform vec4 heart; varying vec3 fromHeart; varying float upward;${GLSL}` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  vec3 paint = vColor; float high = length(fromHeart) - heart.w; if (snow + wet > .01) { float open = openSky(normalize(fromHeart), high + .4); // snow lies on what looks up at the sky; rain makes it darker
    float white = open * smoothstep(.3, .62, upward) * smoothstep(0., .35, snow * 1.3 - .3 * lumps(fromHeart)); if (!gl_FrontFacing && upward > .9) white *= .0; paint = mix(paint * (1. - .22 * wet * open * smoothstep(-.2, .6, upward)), vec3(.86, .92, .99), white); diffuseColor.rgb = paint; }`).replace('#include <emissivemap_fragment>', `
  if (night > .01 && high < 14.) { vec4 light = streetGlows(normalize(fromHeart)); totalEmissiveRadiance += paint * night * .62 * (light.rgb * exp(-max(high - 1.5, 0.) * .3) + vec3(1., .82, .58) * light.a * smoothstep(2.6, 4.8, high) * (1. - smoothstep(8.6, 10.5, high))); }`)
    }
    m.customProgramCacheKey = () => 'streetglow'
  }
  return { fill, lit, GLSL, UNIFORMS, map, heart, roofs, wet, snow, fall, time }
})()
window.StreetGlow = StreetGlow
