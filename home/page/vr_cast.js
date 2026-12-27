// Shadows with a headset on: those of the window (cast.js: its two pictures from the lamp of the world, its colours, its numbers), looked up in the
// one step over the sheet that both eyes get (vr_ink.js). Reckoned from the spot in the world, and the dots hang on the net round your head:
// so both eyes see the same edge on the same stone. The patch lies round you, not before you: a head turns all the time, and every turn would
// have the houses drawn anew. And no grain at the edge as in the window (each dot looking about in a way of its own): before a head that moves it would flicker.
/* global Cast, Vr */
'use strict'
const VrCast = (() => {
  const C = { on: true }; const DEEP = Cast.DEEP
  C.NAMES = ['castStill', 'castMoves', 'castAt', 'castHow', 'castHue', 'castSun']
  C.GLSL = `
uniform sampler2D castStill, castMoves; uniform mat4 castAt; uniform vec4 castHow; uniform vec3 castHue, castSun;
float castDeep(vec2 a) { return min(textureLod(castStill, a, 0.).x, textureLod(castMoves, a, 0.).x); }
// p: the spot, n: which way it faces, both from the middle eye; seat: where this eye is
vec3 castVr(vec3 k, vec3 p, vec3 n, vec3 seat, vec2 net, float z, float a0) {
  if (castHow.y < 1. || z > castHow.y * 1.6 || a0 > .76 && a0 < .84) return k; float s = 0.;
  float on = a0 > .965 && a0 < .993 ? 0. : smoothstep(.02, .25, dot(n, castSun)); vec3 q = (castAt * vec4(p + n * (.035 + z * .002), 1.)).xyz; float out0 = max(abs(q.x - .5), abs(q.y - .5)) * 2.;
  if (on > 0. && out0 < 1. && castHow.x > .01) {
    float one = .5 / castHow.y; float gap = 0., had = 0.; q.z -= .02 / ${DEEP}.;
    for (int i = 0; i < 8; i++) { float f = float(i); float g = f * 2.39996; float d = q.z - castDeep(q.xy + vec2(cos(g), sin(g)) * sqrt((f + .2) / 8.) * one * .8); if (d > 0.) { gap += d; had += 1.; } }
    if (had > 7.5) s = 1.; else if (had > 0.) { float loose = clamp(.05 + gap / had * ${DEEP}. * castHow.z, .05, 1.1) * one;
      for (int i = 0; i < 14; i++) { float f = float(i); float g = f * 2.39996; s += smoothstep(0., .05, (q.z - castDeep(q.xy + vec2(cos(g), sin(g)) * sqrt((f + .5) / 14.) * loose)) * ${DEEP}.); } s /= 14.; }
    s *= on * (1. - smoothstep(.72, .98, out0));
  }
  float dark = 0.; if (z < 24.) { // where things meet
    vec3 t1 = normalize(cross(n, abs(n.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), t2 = cross(n, t1); vec4 sp = eye < .5 ? span[0] : span[1];
    for (int i = 0; i < 6; i++) { float f = float(i); float g = f * 2.39996; vec3 v = p - seat + (n * (.25 + .12 * f) + (t1 * cos(g) + t2 * sin(g)) * (.45 + .09 * f)) * .34; vec2 e = (v.xy / -v.z - sp.xz) / (sp.yw - sp.xz); float h = -v.z - 1. / max(1. / near - textureLod(deep, to(e), 0.).x * (1. / near - 1. / far), 1e-5); dark += step(v.z, -.1) * step(max(abs(e.x - .5), abs(e.y - .5)), .5) * step(.015, h) * (1. - smoothstep(.35, .9, h)); }
    dark = smoothstep(.2, .85, dark / 6.) * (1. - smoothstep(12., 24., z)) * castHow.w;
  }
  float full = mix(max(ink(net, 6., smoothstep(.03, .62, s)) * step(.02, s), smoothstep(.56, .7, s)), s, smoothstep(18., 46., z)); // the middle in one tone, the edge gone to dots
  k *= mix(vec3(1.), castHue, full * castHow.x); return k * mix(vec3(1.), vec3(.66, .62, .8), dark * (1. - .55 * full));
}`
  // before the press: what the lamp of the world sees of the patch round you
  C.gather = (renderer, draw, scene, eye) => { if (!Vr.on) return /* (you went out in this very picture) */; const was = Cast.on; Cast.on = was && C.on; Cast.round = true; Cast.every = Vr.tight() ? 4 : 2; try { Cast.gather(renderer, draw, scene, eye) } finally { Cast.on = was } } // (every: how often whoever walks is looked at)
  C.stop = () => { Cast.round = false; Cast.every = 2; Cast.again() }
  return C
})()
window.VrCast = VrCast
