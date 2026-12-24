// Tokyo's streets by night: how much light falls where, as one picture wound round the ball. Pools under the lamps, and along the
// shopping streets what comes out of the shops and down from the boards. The paving (ground.js) and all that stands near the
// ground (shapes.js: body, small) take their light from it; higher up it fades. Only the page uses this, nothing is baked.
/* global THREE, Planet, Sites, TokyoMap */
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
  const heart = { value: new THREE.Vector4(0, 0, 0, 1e6) } // the middle of the ball, and how far from it the ground is

  function fill (things) {
    const o = Planet.get('tokyo'); const sum = new Float32Array(WIDE * TALL * 3); heart.value.set(...o.space, o.r + 1)
    const pool = (v, r, power, [red, green, blue]) => { // r: how far it reaches, in metres
      const a = r / (o.r + 1); const lat = asin(max(-1, min(1, v[1]))); const lon = atan2(v[2], v[0]); const least = cos(a)
      for (let j = max(0, floor(((lat - a) / PI + 0.5) * TALL)); j <= min(TALL - 1, ceil(((lat + a) / PI + 0.5) * TALL)); j++) {
        const h = ((j + 0.5) / TALL - 0.5) * PI; const y = sin(h); const c = cos(h); const half = c > sin(a) ? min(PI, 1.6 * a / c) : PI; const n = min(WIDE / 2, ceil(half / (2 * PI) * WIDE)); const mid = floor((lon / (2 * PI) + 0.5) * WIDE)
        for (let k = -n; k < n; k++) {
          const i = (mid + k + WIDE * 2) % WIDE; const w = ((i + 0.5) / WIDE - 0.5) * 2 * PI; const d = v[0] * c * cos(w) + v[1] * y + v[2] * c * sin(w); if (d <= least) continue
          const f = (d - least) / (1 - least); const s = power * f * f * (3 - 2 * f); const at = (j * WIDE + i) * 3; sum[at] += red * s; sum[at + 1] += green * s; sum[at + 2] += blue * s
        }
      }
    }
    for (const kind of ['lamp', 'street.gaslamp', 'street.lightposts']) for (const [, i, p] of things[kind] || []) pool(TokyoMap.way(i, p[0], p[1]), 5.2, WARDS[TokyoMap.WARDS[i].key][0], WARM)
    TokyoMap.WARDS.forEach((w, i) => {
      const t = Sites.WARDS[w.key]; const [, power, colours] = WARDS[w.key]; let n = 0
      for (const [l, , what] of [...t.streets, ...(t.avenue ? [[t.avenue, 0, 'avenue']] : [])]) {
        if (what === 'gravel') continue; const far = l.slice(1).reduce((s, p, k) => s + hypot(p[0] - l[k][0], p[1] - l[k][1]), 0)
        for (let s = 1; s < far; s += 2.6) { const [x, z] = Sites.beside(l, s, 0); pool(TokyoMap.way(i, x, z), 5.6, power * 0.5, colours[n++ % colours.length]) }
      }
      for (const [what, x, z, a, b] of t.squares) { // the great crossing and the squares: all over
        if (what !== 'scramble' && what !== 'slabs') continue
        for (let u = -a; u <= a; u += 3) for (let v = -b; v <= b; v += 3) if (hypot(u / a, v / b) < 0.95) pool(TokyoMap.way(i, x + u, z + v), 5.6, power * (what === 'scramble' ? 0.42 : 0.3), colours[n++ % colours.length])
      }
    })
    const to = map.image.data; for (let i = 0; i < WIDE * TALL; i++) { for (let k = 0; k < 3; k++) to[i * 4 + k] = 255 * (1 - Math.exp(-sum[i * 3 + k] * 1.9)); to[i * 4 + 3] = 255 } // never more than all of it, however many lamps
    map.needsUpdate = true
  }
  const GLSL = `
uniform sampler2D glowMap;
vec3 streetGlow(vec3 v) { return texture2D(glowMap, vec2(atan(v.z, v.x) * .15915494 + .5, asin(clamp(v.y, -1., 1.)) * .31830989 + .5)).rgb; }
`
  // a material of things laid on the ball already: lit from the street up to the second storey, and a little above
  function lit (m, night) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { night, glowMap: { value: map }, heart })
      s.vertexShader = 'uniform vec4 heart; varying vec3 fromHeart;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfromHeart = position - heart.xyz;')
      s.fragmentShader = `uniform float night; uniform vec4 heart; varying vec3 fromHeart;${GLSL}` + s.fragmentShader.replace('#include <emissivemap_fragment>', `
  float high = length(fromHeart) - heart.w; if (night > .01 && high < 14.) totalEmissiveRadiance += vColor * streetGlow(normalize(fromHeart)) * night * (.62 * exp(-max(high - 1.5, 0.) * .3));`)
    }
    m.customProgramCacheKey = () => 'streetglow'
  }
  return { fill, lit, GLSL, map, heart }
})()
window.StreetGlow = StreetGlow
