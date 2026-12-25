// The two mirrors of your car, for whoever drives it: one soft picture of what is behind, taken a few times a second while a mirror is in
// sight, and each glass shows the piece of it that its slightly round face throws to your eyes, with a little of the car's own side. From outside they stay plain glass.
/* global CarModel, CarRear, Drive, Sky, THREE, Worlds */
'use strict'
const CarMirrors = (() => {
  const C = { dark: { value: 0 }, SIZE: [0.142, 0.078] }; const EACH = 90; const eye = new THREE.PerspectiveCamera(38, 3, 0.05, 3200); const onto = new THREE.Matrix4(); const v = new THREE.Vector3(); let target = null; let all = []; let drew = 0
  // where, which way round, how large, which way it throws the look (out, up), how round
  const GLASS = [[[0.715, 0.848, -0.545], [0, 0.1], [0.138, 0.074], [0.09, -0.1], 2.1], [[-0.715, 0.848, -0.545], [0, -0.1], [0.138, 0.074], [-0.09, -0.1], 2.1]]
  // what holds the glass: a ring that stands up all round it
  C.frame = () => { const ring = (w, h, r, path) => { const [a, b] = [w / 2, h / 2]; path.moveTo(-a + r, -b); path.lineTo(a - r, -b); path.quadraticCurveTo(a, -b, a, -b + r); path.lineTo(a, b - r); path.quadraticCurveTo(a, b, a - r, b); path.lineTo(-a + r, b); path.quadraticCurveTo(-a, b, -a, b - r); path.lineTo(-a, -b + r); path.quadraticCurveTo(-a, -b, -a + r, -b); return path }; const s = ring(0.156, 0.09, 0.03, new THREE.Shape()); s.holes.push(ring(0.136, 0.072, 0.022, new THREE.Path())); return new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 6 }) }
  const VERTEX = `uniform mat4 carry; uniform mat4 modelMatrixOwn; uniform vec3 lean; uniform float bow; varying vec3 at; varying vec3 n; varying vec2 p; varying vec3 mine;
void main() { p = uv; mine = (modelMatrixOwn * vec4(position, 1.)).xyz; vec4 w = carry * modelMatrix * vec4(position, 1.); at = w.xyz; n = mat3(carry) * (lean + mat3(modelMatrix) * vec3(position.xy * bow, 0.)); gl_Position = projectionMatrix * viewMatrix * w; }`
  const FRAGMENT = `uniform sampler2D picture; uniform mat4 onto; uniform mat3 back; uniform float dark; varying vec3 at; varying vec3 n; varying vec2 p; varying vec3 mine;
// your own car's side, along the inner edge of the glass: how much of it, and its colour (the picture is taken without the car)
vec4 flank(vec3 from, vec3 way) {
  float s = sign(from.x); vec2 f = vec2(from.x * s, way.x * s); vec4 k = vec4(0.); if (way.z < .05) return k;
  float t = (.612 - f.x) / min(f.y, -1e-4); vec3 q = from + way * t; float there = step(f.y, 0.) * smoothstep(1.5, 1.36, q.z) * smoothstep(.16, .2, q.y) * smoothstep(.8, .785, q.y); // the doors
  float shine = smoothstep(.09, 0., abs(q.y - .73)) * .34 + smoothstep(.2, .75, q.y) * .08; k = vec4(vec3(.04, .046, .058) + shine * vec3(.8, .9, 1.), there);
  float lean = f.y + .52 * way.y; t = (.612 - f.x - .52 * (from.y - .79)) / min(lean, -1e-4); q = from + way * t; there = step(lean, 0.) * step(0., t) * smoothstep(1.4, 1.2, q.z + (q.y - .79) * .9) * smoothstep(.78, .795, q.y) * smoothstep(1.17, 1.13, q.y); // and the windows over them
  return there > k.a ? vec4(mix(vec3(.1, .125, .16), vec3(.24, .29, .35), smoothstep(.8, 1.15, q.y)), there) : k;
}
void main() {
  vec3 way = reflect(normalize(at - cameraPosition), normalize(n)); vec4 q = onto * vec4(at + way * 9., 1.); vec2 u = clamp(q.xy / max(q.w, .01), .002, .998);
  vec3 k = texture2D(picture, u).rgb * .2; for (float i = 0.; i < 8.; i++) k += texture2D(picture, u + vec2(cos(i * .785), sin(i * .785) * 3.) * (mod(i, 2.) < .5 ? .0042 : .0022)).rgb * .1; vec4 side = flank(mine, normalize(back * way)); k = mix(k * (1. - .22 * dark), side.rgb * (1. - .6 * dark), side.a); vec2 e = min(p, 1. - p); float rim = smoothstep(0., .1, min(e.x * 2.4, e.y)); // darker towards its edge
  gl_FragColor = vec4(mix(k * .55, k * vec3(.95, .98, 1.), rim), .92);
}`
  C.build = (g) => { // before the car is taken round the ball (car_model.js)
    g.userData.carry = g.userData.carry || new THREE.Matrix4(); target = new THREE.WebGLRenderTarget(640, 213, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
    all = GLASS.map(([at, turn, [w, h], [out, high], bow]) => {
      const look = new THREE.Vector3(...at).sub(new THREE.Vector3(...CarModel.EYE)).normalize(); const lean = new THREE.Vector3(out, high, 1).normalize().sub(look).normalize() // set for the driver's eyes, as one does
      const m = new THREE.Mesh(CarRear.card(w, h, h * 0.26), new THREE.ShaderMaterial({ uniforms: { carry: { value: g.userData.carry }, picture: { value: target.texture }, onto: { value: onto }, lean: { value: lean.clone() }, bow: { value: bow }, back: { value: back }, dark: C.dark, modelMatrixOwn: { value: new THREE.Matrix4() } }, defines: { CARRIED: '' }, vertexShader: VERTEX, fragmentShader: FRAGMENT }))
      m.geometry.translate(0, 0, 0.0142); m.position.set(...at); m.rotation.set(turn[0], turn[1], 0); m.updateMatrix(); m.material.uniforms.modelMatrixOwn.value = m.matrix; m.visible = false; m.userData.lean = lean; g.add(m); return m
    })
  }
  const turned = new THREE.Matrix4(); const back = new THREE.Matrix3(); const whole = new THREE.Matrix4()
  // busy: this moment already took another picture (car_rear.js)
  C.draw = (renderer, draw, scene, camera, car, seated, you, busy) => {
    if (!all.length) return; const on = !!car.at && seated && Worlds.ready('tokyo'); if (!on) { for (const m of all) m.visible = false; return }
    turned.extractRotation(CarModel.group.matrixWorld); back.setFromMatrix4(whole.multiplyMatrices(CarModel.group.userData.carry, turned)).transpose(); let seen = false; const near = 1.12; for (const m of all) { m.material.uniforms.lean.value.copy(m.userData.lean).applyMatrix4(turned); v.setFromMatrixPosition(m.matrixWorld).applyMatrix4(CarModel.group.userData.carry).project(camera); if (v.z < 1 && Math.abs(v.x) < near && Math.abs(v.y) < near) seen = true }
    C.dark.value = Sky.night || 0; const now = performance.now(); if (busy || !seen || now - drew < EACH) return; drew = now
    CarRear.car = car.at; CarRear.shoot(renderer, draw, scene, eye, [0, Drive.LONG * 0.9, 0.98], [0, Drive.LONG + 12, 0.35], target, you)
    onto.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse); for (const m of all) m.visible = true
  }
  return C
})()
window.CarMirrors = CarMirrors
