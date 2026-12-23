// The glass of her dressing table: what stands before it, seen from behind it. A second small
// picture, drawn only while somebody looks at it from close by; it is one frame late.
/* global THREE, Planet */
'use strict'
const Mirror = (() => {
  const AT = [10.5, 65.46, -7.8]; const R = 0.475; const CLOSE = 7; const DOTS = 640
  const M = { busy: false } // home.js leaves the scene alone while it is drawn for the mirror
  let glass = null; let target; const eye = new THREE.PerspectiveCamera(); const onto = new THREE.Matrix4(); const middle = new THREE.Vector3(); const out = new THREE.Vector3(); const up = new THREE.Vector3(); const to = new THREE.Vector3(); const plane = new THREE.Plane(); const clip = new THREE.Vector4(); const q = new THREE.Vector4()
  M.build = (scene, encoding) => {
    const at = (x, y, z) => Planet.bend(new THREE.Vector3(AT[0] + x, AT[1] + y, AT[2] + z)); middle.copy(at(0, 0, 0)); out.copy(at(0, 0, 1)).sub(middle).normalize(); up.copy(at(0, 1, 0)).sub(middle).normalize()
    target = new THREE.WebGLRenderTarget(DOTS, DOTS, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
    target.texture.encoding = encoding
    glass = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.ShaderMaterial({ uniforms: { picture: { value: target.texture }, onto: { value: onto }, on: { value: 0 } },
      vertexShader: 'uniform mat4 onto; varying vec4 at; varying vec2 p; void main(){ p = position.xy; vec4 w = modelMatrix * vec4(position, 1.); at = onto * w; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform sampler2D picture; uniform float on; varying vec4 at; varying vec2 p; void main(){ vec3 sheen = mix(vec3(.72, .86, .94), vec3(.93, .98, 1.), smoothstep(-.4, .4, p.x + p.y)); gl_FragColor = vec4(mix(sheen, texture2DProj(picture, at).rgb * 1.03 + .015, on), 1.); }' }))
    glass.matrixAutoUpdate = false; glass.matrix.makeBasis(up.clone().cross(out), up, out).setPosition(middle); scene.add(glass)
  }
  // draw: the renderer's own render; people: those the first person's view leaves out.
  // head: where your head is, when one looks at you from outside: then the glass shows you as soon as you stand before it,
  // though the camera behind you would only see the back of the room in it.
  const own = new THREE.Vector3(); const sideways = new THREE.Vector3()
  M.draw = (renderer, draw, scene, camera, here, people, head) => {
    if (!glass) return
    to.copy(camera.position).sub(middle); const off = to.dot(out); const seen = here && off > 0.05 && to.length() < CLOSE && to.dot(camera.getWorldDirection(eye.position)) < 0
    glass.material.uniforms.on.value = seen ? 1 : 0; if (!seen) return
    let from = camera.position; let deep = off
    if (head) { own.copy(head).sub(middle); const near = own.dot(out); sideways.copy(own).addScaledVector(out, -near); if (near > 0.2 && near < 2.6 && sideways.length() < 1.5) { from = own.addScaledVector(sideways, -1.75).add(middle); deep = near } }
    to.copy(from).sub(middle); eye.position.copy(from).addScaledVector(out, -2 * deep); eye.up.copy(up); eye.lookAt(middle)
    eye.fov = Math.min(150, 2 * Math.atan(R * 1.06 / Math.max(0.05, to.length() - R * 0.5)) * 180 / Math.PI); eye.aspect = 1; eye.near = 0.05; eye.far = camera.far; eye.updateProjectionMatrix(); eye.updateMatrixWorld(true); eye.matrixWorldInverse.copy(eye.matrixWorld).invert()
    onto.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
    // nothing behind the glass (the wall, the window) gets into it: the near plane lies on it (as in three's Reflector)
    plane.setFromNormalAndCoplanarPoint(out, middle).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const m = eye.projectionMatrix.elements
    q.set((Math.sign(clip.x) + m[8]) / m[0], (Math.sign(clip.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); clip.multiplyScalar(2 / clip.dot(q)); m[2] = clip.x; m[6] = clip.y; m[10] = clip.z + 1 - 0.003; m[14] = clip.w
    const were = people.map(([g, there]) => { const v = g.visible; g.visible = there; return v }); M.busy = true; glass.visible = false
    try { renderer.setRenderTarget(target); draw(scene, eye) } finally { renderer.setRenderTarget(null); M.busy = false; glass.visible = true; people.forEach(([g], i) => { g.visible = were[i] }) }
  }
  return M
})()
window.Mirror = Mirror
