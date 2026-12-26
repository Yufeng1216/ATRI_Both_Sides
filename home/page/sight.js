// What of a planet the camera can really see. The world is bent, so three's own way to leave out what is outside the picture is
// off (planet.js); here it is done where things truly are. Nothing one can see is ever left out: each thing gets some room to spare.
/* global THREE */
'use strict'
const Sight = (() => {
  const S = { all: true, eye: new THREE.Vector3() }; const { acos, cos, min } = Math
  const mid = new THREE.Vector3(); const up = new THREE.Vector3(); const both = new THREE.Matrix4(); const frustum = new THREE.Frustum(); const ball = new THREE.Sphere(); const v = new THREE.Vector3(); let own = 0; let R = 1
  // all: only the horizon counts, for a planet with a mirror, which shows what is behind the camera
  S.take = (camera, o, all) => {
    S.all = all; mid.set(...o.space); R = o.r + 1; S.eye.setFromMatrixPosition(camera.matrixWorld); up.copy(S.eye).sub(mid); own = acos(min(1, o.r / up.length())); up.normalize()
    frustum.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  }
  S.ball = (at, r) => { if (S.all) return true; ball.center.copy(at); ball.radius = r; return frustum.intersectsSphere(ball) }
  S.high = (h) => cos(min(Math.PI, own + acos(R / (R + h)) + 0.03)) // how near over the horizon something so high still shows
  S.level = (x, y, z) => x * up.x + y * up.y + z * up.z // against high(): less is behind the horizon
  S.gap = (x, y, z) => (R + 1) * acos(min(1, x * up.x + y * up.y + z * up.z)) // how far off over the ground
  S.stands = (x, y, z, r, least) => { if (x * up.x + y * up.y + z * up.z < least) return false; return S.ball(v.set(mid.x + x * R, mid.y + y * R, mid.z + z * R), r) } // x, y, z: which way from the middle

  // How far a moving thing reaches round its own place `p`; Infinity: nobody knows, so it is always drawn
  const c = new THREE.Vector3()
  S.reach = (g, p) => {
    let far = 0
    g.traverse((m) => {
      if (m.isLight || m.isInstancedMesh || m.isSprite) far = Infinity; if (!m.geometry || far === Infinity) return
      if (m.userData.wide) { far = Math.max(far, c.setFromMatrixPosition(m.matrixWorld).distanceTo(p) + m.userData.wide); return }
      if (!m.frustumCulled) { far = Infinity; return }
      const q = m.geometry; if (!q.boundingSphere) q.computeBoundingSphere(); const s = q.boundingSphere; far = Math.max(far, c.copy(s.center).applyMatrix4(m.matrixWorld).distanceTo(p) + s.radius * m.matrixWorld.getMaxScaleOnAxis())
    })
    return far >= 0 ? far : Infinity
  }

  // The order things are drawn in: as three has it, but among those of one material the nearest first, so that what is behind them costs nothing
  const near = (o) => o.object.userData.near || 0
  S.order = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || (a.program !== b.program ? a.program.id - b.program.id : 0) || a.material.id - b.material.id || near(a) - near(b) || a.z - b.z || a.id - b.id
  return S
})()
window.Sight = Sight
