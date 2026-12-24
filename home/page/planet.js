// The little planets. The Minecraft world itself stays flat; everything the window draws is
// wrapped round balls: each planet has its own piece of the flat world (round `mid`, 256 blocks
// apart, the big ones reaching further: edges), and how far a spot is from there becomes how far round the ball it lies. `space` is
// where the ball's centre is in the sky. Buildings stand straight instead of being bent
// (upright). `tint` is the one colour it has seen from the others. Bending corner by corner squeezes a thing the further it is from `mid`, so people
// and scenery are laid on the ball whole: scenery by its `anchor` (the spot it stands on, given
// to every corner), what moves by a `carry` matrix (frame, carried). What is at x > 5000 is out in the sky, on no planet (the whale).
// bend(p) is the same sum for the camera, the lamps and her bubble as the graphics card does
// for the ground's corners (install). Also used by the island builders.
'use strict'
const Planet = (() => {
  let T = null // three, in the window
  const LEVEL = 63 // the height that lies on the ball
  const SKY = 10000 // added to x out in the sky
  const SOFT = 2.5 // blocks over which the ground eases from bent to straight
  const LIST = [
    { key: 'home', tint: 0x8fc7ea, name: '萝卜星', mid: [2, 3], r: 20, space: [2, 43, 3], spawn: [2, 64, 6], stop: [36, 64, 7], berth: [36, 65.3, 5, 0], upright: [[3, -10, 14, -1], [-15, -12, -10, -7]] },
    // the others stand round her home, as far from one another as can be; no sea on them (dry)
    { key: 'prince', tint: 0x7f8fd0, name: 'B-612', mid: [256, 0], r: 10, space: [-16, 103, -405], spawn: [256, 64, 5], stop: [252, 64, 8], berth: [254.5, 65.3, 10, 0], upright: [], dry: true },
    { key: 'sponge', tint: 0xf0c77e, name: '比奇堡', mid: [512, 0], r: 17, space: [26, 451, 63], spawn: [512, 64, 7], stop: [508, 64, 10], berth: [511, 65.3, 11.5, 0], upright: [], dry: true },
    { key: 'wars', tint: 0xe0986a, name: '双日星', mid: [768, 0], r: 17, space: [347, -179, -45], spawn: [768, 64, 7], stop: [764, 64, 10], berth: [767, 65.3, 11.5, 0], upright: [], dry: true },
    { key: 'tokyo', tint: 0x9aabc2, name: '东京', mid: [1024, 0], r: 60, space: [-1702, -816, -53], spawn: [1017, 64, -113], stop: [1002, 64, -127], berth: [1012.22, 65.3, -122.735, -0.489], upright: [], dry: true },
    { key: 'bamboo', tint: 0x9ccbab, name: '和平谷', mid: [1280, 0], r: 17, space: [20, -17, 411], spawn: [1280, 64, 7], stop: [1276, 64, 10], berth: [1279, 65.3, 11.5, 0], upright: [], dry: true },
    { key: 'kyoto', tint: 0xd8b4b0, name: '京都', mid: [1536, 0], r: 32, space: [-1442, -752, -316], spawn: [1536, 64, 7.4], stop: [1544.6, 64, 9.4], berth: [1547.9, 65.3, 10.6, 0], upright: [], dry: true, hills: true } // Tokyo's neighbour, the bullet train goes there; hills: one stands as high as ../ground.bin says
  ]
  const n = (v) => Number(v).toFixed(4)
  const edges = LIST.slice(1).map((o, i) => (LIST[i].mid[0] + Math.PI * LIST[i].r + o.mid[0] - Math.PI * o.r) / 2) // where one's piece ends and the next one's begins
  const of = (x) => { const i = edges.findIndex((e) => x < e); return LIST[i < 0 ? LIST.length - 1 : i] }

  // where p goes when the ground is laid flat against the ball at (ax, az)
  function lay (o, p, ax, az) {
    const x = ax - o.mid[0]; const z = az - o.mid[1]; const far = Math.hypot(x, z); const a = far / o.r
    const kx = far > 1e-6 ? z / far : 0; const kz = far > 1e-6 ? -x / far : 0
    const s = Math.sin(a); const c = Math.cos(a)
    const v = [p.x - ax, p.y - LEVEL + o.r, p.z - az]; const d = (kx * v[0] + kz * v[2]) * (1 - c)
    p.x = v[0] * c - kz * v[1] * s + kx * d + o.space[0]
    p.y = v[1] * c + (kz * v[0] - kx * v[2]) * s + o.space[1]
    p.z = v[2] * c + kx * v[1] * s + kz * d + o.space[2]
    return p
  }
  const ease = (t) => t * t * (3 - 2 * t)
  function bend (p) {
    if (p.x > SKY / 2) { p.x -= SKY; return p }
    const { x, z } = p; const o = of(x); let out = null
    for (const [x0, z0, x1, z1] of o.upright) {
      const off = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))
      if (off < SOFT) out = [lay(o, p.clone(), (x0 + x1) / 2, (z0 + z1) / 2), ease(1 - off / SOFT)]
    }
    lay(o, p, x, z)
    return out ? p.lerp(out[0], out[1]) : p
  }

  const v2 = (a) => `vec2(${n(a[0])}, ${n(a[1])})`; const v3 = (a) => `vec3(${a.map(n).join(', ')})`
  const GLSL = `
vec3 planetLay(vec3 p, vec2 at, vec2 mid, float r, vec3 space) {
  vec2 d = at - mid; float far = length(d); float a = far / r;
  vec3 k = far > 1e-5 ? vec3(d.y, 0., -d.x) / far : vec3(0.); float s = sin(a); float c = cos(a);
  vec3 v = vec3(p.x - at.x, p.y - ${n(LEVEL)} + r, p.z - at.y);
  return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c) + space;
}
vec3 planetUp(vec3 q, vec3 p, vec4 box, vec2 mid, float r, vec3 space) {
  vec2 o = max(max(box.xy - p.xz, p.xz - box.zw), 0.);
  return mix(q, planetLay(p, (box.xy + box.zw) * .5, mid, r, space), 1. - smoothstep(0., ${n(SOFT)}, length(o)));
}
vec3 planetBend(vec3 p) {
  if (p.x > ${n(SKY / 2)}) return p - vec3(${n(SKY)}, 0., 0.);
  vec3 q;
  ${LIST.map((o, i) => `${i < LIST.length - 1 ? `if (p.x < ${n(edges[i])}) ` : ''}{ q = planetLay(p, p.xz, ${v2(o.mid)}, ${n(o.r)}, ${v3(o.space)});
${o.upright.map((b) => `    q = planetUp(q, p, vec4(${b.map(n).join(', ')}), ${v2(o.mid)}, ${n(o.r)}, ${v3(o.space)});`).join('\n')} }`).join(' else ')}
  return q;
}
vec3 planetPlace(vec3 p, vec3 anchor) { // anchor.z = 1: all of the thing as at that spot
  if (anchor.z < .5) return planetBend(p);
  ${LIST.map((o, i) => `${i < LIST.length - 1 ? `if (anchor.x < ${n(edges[i])}) ` : ''}return planetLay(p, anchor.xy, ${v2(o.mid)}, ${n(o.r)}, ${v3(o.space)});`).join(' else ')}
}
#if defined( CARRIED )
uniform mat4 carry;
#elif !defined( STRAIGHT )
attribute vec3 anchor;
#endif
`
  // From here on every material bends, except those with defines.STRAIGHT (sky, sea).
  function install (THREE) {
    T = THREE
    THREE.ShaderChunk.common += `\n#ifdef PLANET_VERTEX\n${GLSL}\n#endif\n`
    THREE.ShaderChunk.project_vertex = `
#if defined( STRAIGHT )
vec4 mvPosition = modelViewMatrix * vec4( transformed, 1.0 );
#elif defined( CARRIED )
vec4 mvPosition = viewMatrix * carry * modelMatrix * vec4( transformed, 1.0 );
#else
vec4 mvPosition = viewMatrix * vec4( planetPlace( ( modelMatrix * vec4( transformed, 1.0 ) ).xyz, anchor ), 1.0 );
#endif
gl_Position = projectionMatrix * mvPosition;`
    for (const lib of Object.values(THREE.ShaderLib)) if (lib.vertexShader.includes('#include <project_vertex>')) lib.vertexShader = '#define PLANET_VERTEX\n' + lib.vertexShader
    THREE.Frustum.prototype.intersectsObject = () => true // it goes by where things were before
  }
  // Where a thing standing at x, y, z goes as a whole: a matrix from the flat world to the ball.
  function frame (x, y, z, out) {
    const at = bend(new T.Vector3(x, y, z)); const up = bend(new T.Vector3(x, y + 1, z)).sub(at).normalize()
    out.makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), up)).setPosition(at)
    return out.multiply(new T.Matrix4().makeTranslation(-x, -y, -z))
  }
  function carried (material, matrix) { // that material, for something moved by `matrix` (a frame)
    const m = material.clone(); m.defines = { ...material.defines, CARRIED: '' }
    const lamps = material.userData.lamplit && material.onBeforeCompile // its own lamps go along (shapes.js)
    m.onBeforeCompile = (shader) => { shader.uniforms.carry = { value: matrix }; if (lamps) lamps(shader) }; if (lamps) m.customProgramCacheKey = () => 'lamplit'
    return m
  }
  const get = (key) => LIST.find((o) => o.key === key)
  return { LIST, LEVEL, SKY, of, get, bend, frame, carried, install }
})()
if (typeof module !== 'undefined') module.exports = Planet; else window.Planet = Planet
