// What one sees through the glass of Tokyo's busy wards: behind every pane a room with walls, a floor, lamps under its ceiling, and
// what is in it (offices, shops with full shelves, places to eat, rooms with curtains). No room is built: the graphics card follows
// the look through the pane to the wall it would meet, so that things behind shift against the frame as one walks by, as they do.
// add() in shapes.js asks of() what a pane needs for it: how far along the wall and how high in its own window a corner lies, how
// high the window is (and 64 times a number of the storey), how far across the window that is, 0 to 1; a window without a height stays a flat one.
/* global THREE */
'use strict'
const Depths = (() => {
  const WARDS = new Set(['shibuya', 'shinjuku', 'akihabara', 'ikebukuro', 'ginza', 'roppongi']) // where the business is done
  const a = new THREE.Vector3(); const b = new THREE.Vector3(); const n = new THREE.Vector3(); const mix = (k) => { const s = Math.sin(k) * 43758.5453; return s - Math.floor(s) }
  // g: as it stands in its house; deep: the number of the house, 0 for none
  function of (g, deep) {
    const p = g.attributes.position; const out = new Float32Array(p.count * 4); if (!deep) return out
    g.computeBoundingBox(); const { min, max } = g.boundingBox; const high = max.y - min.y; if (high < 0.3) return out; const ends = {} // how far each side of it reaches: { side: [from, to] }
    const each = (fn) => { for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); n.fromBufferAttribute(p, i + 2).sub(a); n.crossVectors(b, n).normalize(); if (Math.abs(n.y) > 0.5) continue; const l = Math.hypot(n.x, n.z); const [x, z] = [n.z / l, -n.x / l]; const side = Math.round(n.x * 2) * 7 + Math.round(n.z * 2); for (let k = i; k < i + 3; k++) fn(k, side, p.getX(k) * x + p.getZ(k) * z) } }
    each((k, side, u) => { const e = ends[side] = ends[side] || [u, u]; e[0] = Math.min(e[0], u); e[1] = Math.max(e[1], u) })
    each((k, side, u) => { const [from, to] = ends[side]; const far = Math.round(from / 66) * 66; if (to - from > 0.12) out.set([u - far /* by forty rooms: the graphics card wants small numbers */, p.getY(k) - min.y, high + 64 * Math.floor(63 * mix(deep * 12.9898 + Math.round(min.y * 2) * 4.137 + side * 3.1)), (u - from) / (to - from)], k * 4) })
    return out
  }
  const VERTEX = `attribute vec4 pane; varying vec4 vPane; varying vec3 vSight; uniform vec4 heart;
`
  const FRAGMENT = `varying vec4 vPane; varying vec3 vSight;
vec4 dice(vec2 p) { vec4 q = fract(vec4(p.xyxy) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
vec3 ware(vec4 k, float shop) { return mix(vec3(.93, .9, .85), .62 + .3 * cos(6.283 * (shop + .13 * floor(k.x * 4.) + vec3(0., .33, .67))), step(.3, k.z)) * (.86 + .14 * k.w); } // each shop has its few colours
float inbox(vec2 p, vec2 m, vec2 s) { vec2 d = abs(p - m) - s; return step(max(d.x, d.y), 0.); }
vec3 behindGlass(vec3 day, float night) {
  float storey = floor(vPane.z / 64.), high = vPane.z - storey * 64., broad = 1.65; vec2 s = vPane.xy; vec3 look = normalize(vSight); float into = abs(look.z); // along the wall, up it, and in
  vec3 d = vec3(look.xy, max(into, .06)); float id = floor(s.x / broad); vec4 r = dice(vec2(id * 7.3 + 3.1, storey * 17.3)), q = dice(vec2(id * 3.7 + 51., storey * 31.7));
  float lo = high > 1.1 ? -.03 : -.42, hi = high + .1, tall = hi - lo, deep = 1.35 + r.x * .9; vec3 e = vec3(s.x - id * broad, s.y, 0.);
  vec3 way = vec3(((d.x > 0. ? broad : 0.) - e.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x), ((d.y > 0. ? hi : lo) - e.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y), deep / d.z); float t = min(abs(way.x), min(abs(way.y), way.z)); vec3 h = e + d * t; float up = (h.y - lo) / tall, in1 = h.z / deep;
  float kind = r.y < .36 ? 0. : r.y < .64 ? 1. : r.y < .88 ? 2. : 3.; // an office, a shop, a place to eat, a room
  vec3 lamp = kind < .5 ? vec3(.94, .99, 1.04) : kind < 1.5 ? vec3(1.04, 1., .95) : vec3(1.1, .87, .6); vec3 wall = kind < .5 ? vec3(.80, .85, .9) : kind < 1.5 ? vec3(.93, .91, .89) : kind < 2.5 ? mix(vec3(.74, .45, .3), vec3(.85, .68, .45), q.x) : mix(vec3(.86, .8, .72), vec3(.72, .76, .82), q.x);
  vec3 c;
  if (t == abs(way.y)) { if (d.y > 0.) { c = vec3(.86); float bar = kind < 1.5 ? inbox(vec2(fract(h.x / .55), h.z), vec2(.5, deep * .5), vec2(.17, deep * .4)) : step(length(vec2(fract(h.x / .41) - .5, (fract(h.z / .45) - .5) * 1.1)), .16); c = mix(c * .82, vec3(1.45), bar); } else c = (kind < .5 ? vec3(.42, .47, .55) : kind < 1.5 ? vec3(.7, .7, .72) : vec3(.5, .33, .24)) * (.9 + .1 * step(.5, fract(h.x * 2.4))); }
  else if (t == way.z) {
    c = wall; vec2 w = vec2(h.x, up);
    if (kind < .5) { c = mix(c, vec3(.5, .57, .66), inbox(w, vec2(.42, .28), vec2(.3, .28)) * step(.06, fract(w.x * 6.6))); c = mix(c, vec3(.3, .37, .47), inbox(w, vec2(1.25, .36), vec2(.17, .36))); c = mix(c, vec3(.97), inbox(w, vec2(.5, .74), vec2(.27, .1))); }
    else if (kind < 1.5) { vec2 g = vec2(h.x / .11, up * 5.); vec4 k = dice(floor(g) + id * 13. + storey * 5.3); vec2 f = fract(g); vec3 goods = ware(k, q.x); c = mix(vec3(.36, .33, .36), goods, step(.12, f.x) * step(.1, f.y) * step(f.y, .55 + .35 * k.y)); c = mix(c, vec3(1.2), step(.9, f.y)); }
    else if (kind < 2.5) { vec2 g = vec2(h.x / .1, (up - .42) * 7.); vec4 k = dice(floor(g) + id * 5.); float on = step(.42, up) * step(up, .84); c = mix(c, mix(vec3(.3, .16, .1), .4 + .5 * cos(6.283 * (k.x * .4 + vec3(0., .2, .45))), step(.2, fract(g.x)) * step(fract(g.y), .62)), on); c = mix(c, vec3(.3, .17, .12), step(up, .3)); }
    else { c = mix(c, vec3(.95, .93, .88), inbox(w, vec2(.5, .62), vec2(.21, .14))); c = mix(c, .5 + .4 * cos(6.283 * (q.z + vec3(0., .3, .6))), inbox(w, vec2(.5, .62), vec2(.17, .105))); c = mix(c, vec3(.45, .32, .26), inbox(w, vec2(1.2, .2), vec2(.3, .2))); }
  } else { c = wall * .84; c = mix(c, c * .72, step(up, .08)); if (kind > .5 && kind < 1.5) { vec2 g = vec2(h.z / .13, up * 5.); vec4 k = dice(floor(g) + id * 29.); vec2 f = fract(g); c = mix(vec3(.4, .37, .4), ware(k, q.x) * .88, step(.14, f.x) * step(.1, f.y) * step(f.y, .7)); } }
  float edge = min(min(abs(h.x), abs(broad - h.x)) + 9. * step(abs(way.x), t), min(abs(h.y - lo), abs(hi - h.y)) + 9. * step(abs(way.y), t)); edge = min(edge, abs(deep - h.z) + 9. * step(way.z, t)); c *= 1. - .55 * (1. - smoothstep(.006, .02, edge)); // the corners of the room, drawn like all other lines
  c *= mix(1.06, .74, in1) * (.8 + .26 * up);
  // in the middle of the room: desks, tables and lamps, and now and then somebody
  float z1 = deep * (.42 + .2 * q.y), t1 = z1 / d.z; if (t1 < t) {
    vec2 w = vec2(e.x + d.x * t1, (e.y + d.y * t1 - lo) / tall);
    if (kind < .5) { float m = fract(w.x / .55); c = mix(c, vec3(.33, .4, .5), step(w.y, .27)); c = mix(c, vec3(.9, .92, .95), inbox(w, vec2(w.x, .27), vec2(1., .014))); c = mix(c, vec3(.12, .16, .24), inbox(vec2(m, w.y), vec2(.5, .375), vec2(.23, .075))); c = mix(c, vec3(.5, .86, 1.15), inbox(vec2(m, w.y), vec2(.5, .375), vec2(.2, .057))); }
    else if (kind < 1.5) c = mix(c, mix(vec3(.95), .62 + .3 * cos(6.283 * (q.x + vec3(0., .33, .67))), step(.2, w.y)), step(w.y, .25) * step(.25, w.x) * step(w.x, 1.05));
    else if (kind < 2.5) { float m = fract(w.x / .55) - .5; c = mix(c, vec3(.36, .2, .13), step(w.y, .3) * step(abs(m), .3)); c = mix(c, vec3(.25, .16, .13), step(.8, w.y) * step(abs(m), .012)); vec2 l = vec2(m * .55, (w.y - .77) * tall); c = mix(c, vec3(1.7, 1.35, .75), step(length(l * vec2(1., 1.3)), .062)); c += vec3(.4, .24, .08) * exp(-dot(l, l) * 26.); }
    for (int i = 0; i < 2; i++) { float o = i == 0 ? q.z : r.w; if (fract(o * 7.) > .62) continue; vec2 m = vec2(w.x - .2 - o * 1.2, w.y * tall); float k = tall * .62; float body = step(length((m - vec2(0., k * .87)) * vec2(1.1, 1.)), k * .1) + step(abs(m.x) + .1 * k * smoothstep(.5, .77, m.y / k), k * .15) * step(m.y, k * .75); c = mix(c, vec3(.1, .11, .18), min(1., body)); }
  }
  // right behind the glass: blinds half down, curtains drawn aside
  if (kind < .5 && r.z < .34) { float down = .25 + .5 * q.w, v = 1. - s.y / high; if (v < down) c = mix(c, vec3(.92, .95, .97) * (.72 + .28 * step(.3, fract(s.y / .055))), .86); }
  if (kind > 2.5 || (kind > 1.5 && r.z < .25)) { float side = min(e.x, broad - e.x); if (side < .3) c = mix(c, (kind > 2.5 ? vec3(.9, .86, .8) : vec3(.62, .22, .2)) * (.78 + .22 * sin(e.x * 75.)), .92); }
  c *= lamp; float on = r.w * .5 + q.x * .5 > .24 ? 1. : 0.; float wide = max(fwidth(s.x), fwidth(s.y)); c = mix(c, wall * lamp * .82, smoothstep(.09, .3, wide)); // far off: just its light
  vec3 dark = c * vec3(.10, .13, .2) + vec3(.02, .035, .07); float slant = pow(1. - into, 3.);
  // the glass: a clear sheet with the sky in its upper part, two clean slanting gleams that wander as one passes, and a ground edge that catches the light
  float across = min(vPane.w, 1. - vPane.w) / max(fwidth(vPane.w), 1e-5) * fwidth(s.x); float rim = min(across, min(s.y, high - s.y));
  float g = fract((s.x + s.y * .75 + look.x * 1.4) * .42); float gleam = smoothstep(.40, .415, g) * smoothstep(.52, .505, g) + .6 * smoothstep(.55, .56, g) * smoothstep(.59, .58, g); gleam *= 1. - smoothstep(.06, .2, wide);
  float cut = (1. - smoothstep(.012, .03, rim)) * (1. - smoothstep(.02, .08, wide)); float top = smoothstep(.3, 1., s.y / high);
  vec3 light = c * 1.16; light = mix(light, light * light * 1.1, .3); vec3 late = on > .5 ? light + vec3(.05, .08, .12) * top + gleam * vec3(.13, .16, .2) : dark + vec3(.03, .06, .13) * top + gleam * vec3(.07, .11, .18); late = mix(late, vec3(.16, .26, .46), .55 * slant); late += cut * (on > .5 ? vec3(.34, .36, .38) : vec3(.12, .17, .25));
  vec3 sky = mix(vec3(.34, .52, .68), vec3(.72, .86, .95), top); vec3 early = mix(c * .6, sky, .46 + .44 * slant) + gleam * .16 + cut * .22;
  return mix(early, late, night);
}
`
  // goes round what shapes.js does to that material already
  function lit (m) {
    const before = m.onBeforeCompile
    m.onBeforeCompile = (s) => {
      before(s); s.uniforms.heart = window.StreetGlow.heart; s.vertexShader = VERTEX + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvPane = pane; { vec3 at = (modelMatrix * vec4(position, 1.)).xyz, out1 = at - heart.xyz; vec3 up = heart.w < 1e5 && length(out1) < heart.w + 60. ? normalize(out1) : vec3(0., 1., 0.); up = normalize(mat3(viewMatrix) * up); vec3 n = normalize(normalMatrix * normal), along = normalize(cross(up, n)), look = mvPosition.xyz; vSight = vec3(dot(look, along), dot(look, cross(n, along)), -dot(look, n)); }')
      s.fragmentShader = FRAGMENT + s.fragmentShader.replace('#include <specularmap_fragment>', 'if (vPane.z > .1) diffuseColor = vec4(behindGlass(diffuseColor.rgb, smoothstep(.1, .8, night)), .8);\n#include <specularmap_fragment>')
    }
    m.customProgramCacheKey = () => 'depths'; m.extensions = { derivatives: true }; return m
  }
  return { WARDS, of, lit }
})()
window.Depths = Depths
