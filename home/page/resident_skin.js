// The residents' skin: each model was painted by somebody else, one yellowish, one orange, and their pictures come out darker
// here than ATRI's own colours. Here every skin is led to the same light and shadow as hers (Maya's stays brown), while the
// blush, the lips and the small lines stay as they were painted. The models' files are not changed: it is done as they are drawn.
/* global THREE */
'use strict'
window.ResidentSkin = (() => {
  const LIGHT = [0.965, 0.83, 0.735]; const SHADE = [0.9, 0.68, 0.575]; const low = (k) => k.map((v) => ((v / 255 + 0.055) / 1.055) ** 2.4)
  // where in the picture the body's and the face's skin are (of 512), and how light and shadow were painted there
  const WHO = {
    a: { body: [[210, 0, 424, 212], [251, 231, 210], [249, 201, 171]], face: [[0, 212, 192, 404], [255, 246, 229], [249, 212, 186]] },
    b: { body: [[0, 0, 204, 204], [207, 163, 144], [177, 120, 98]], face: [[0, 204, 184, 388], [199, 142, 113], [172, 112, 88]], light: [0.77, 0.555, 0.44], shade: [0.63, 0.41, 0.31] },
    vivi: { body: [[0, 0, 239, 240], [244, 208, 185], [231, 165, 141]], face: [[240, 0, 456, 218], [249, 220, 202], [236, 178, 154]] },
    shibu: { body: [[203, 0, 426, 221], [244, 207, 185], [231, 165, 141]], face: [[0, 221, 200, 421], [249, 218, 200], [236, 178, 154]] },
    victoria: { body: [[0, 0, 240, 240], [255, 230, 212], [249, 195, 171]], face: [[240, 0, 456, 218], [255, 231, 213], [249, 200, 178]] }
  }
  WHO.shino = WHO.shibu
  const vec = (k) => `vec3(${k.map((v) => v.toFixed(4)).join(', ')})`
  const lead = ([[x0, y0, x1, y1], light, shade], { light: l = LIGHT, shade: s = SHADE }) => `if (vUv.x > ${(x0 / 512).toFixed(4)} && vUv.x < ${(x1 / 512).toFixed(4)} && vUv.y > ${(y0 / 512).toFixed(4)} && vUv.y < ${(y1 / 512).toFixed(4)}) diffuseColor.rgb = skin(diffuseColor.rgb, ${vec(low(light))}, ${vec(low(shade))}, ${vec(l)}, ${vec(s)});`
  const SKIN = `
vec3 skin(vec3 k, vec3 light, vec3 shade, vec3 light1, vec3 shade1) {
  vec3 way = light - shade; float t = clamp(dot(k - shade, way) / dot(way, way), -.35, 1.12); vec3 off = k - mix(shade, light, t);
  return mix(k, clamp(mix(shade1, light1, t) + off * .85, 0., 1.), 1. - smoothstep(.2, .36, length(off))); // cloth and hair that lie there are left alone
}
void main() {`
  // for a material of the model `name` that shows its own picture (or another in the same places)
  function on (m, name) {
    const who = WHO[name]; if (!who) return m
    m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('void main() {', SKIN).replace('#include <map_fragment>', '#include <map_fragment>\n\t' + lead(who.body, who) + '\n\t' + lead(who.face, who)) }
    m.defines = { ...m.defines, ['SKIN_' + name.toUpperCase()]: '' }; m.userData.lamplit = true; return m // (so marked, planet.js keeps this when it takes them round the ball; the word in the defines keeps the programs apart)
  }
  return { on }
})()
