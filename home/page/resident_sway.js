// Hair, ribbons, the hem of a jacket of the residents (resident_body.js): they hang on, lag behind, are held up by the legs and fall
// back, by the rules of the VRM format for "spring bones" and with what each model's maker set for them (stiff, drag, the
// balls round legs, arms and head they cannot go through). Skirts: resident_cloth.js.
/* global THREE */
'use strict'
window.ResidentSway = (who, all, file, SIZE) => {
  const V = () => new THREE.Vector3()
  const balls = file.balls.map(([b, at, r]) => ({ on: all[b], at: V().fromArray(at).multiplyScalar(SIZE), r: r * SIZE, now: V() }))
  const list = []
  for (const g of file.sway) {
    if (/Bust|^Skirt/.test(g.name)) continue
    const down = (j) => {
      const kid = j.children.find((c) => c.isBone); const tip = kid ? kid.position.clone() : j.position.clone().setLength(0.07 * SIZE); const long = tip.length()
      if (long > 1e-4) list.push({ j, axis: tip.normalize(), long, g, balls: g.balls.map((i) => balls[i]), now: V(), was: V() })
      for (const c of j.children) if (c.isBone) down(c)
    }
    for (const b of g.bones) down(all[b])
  }
  const at = V(); const next = V(); const dir = V(); const d = V(); const turn = new THREE.Quaternion(); const q = new THREE.Quaternion(); const s = V(); const here = V(); const last = V(); let then = -1; const was0 = new THREE.Matrix4(); const move = new THREE.Matrix4(); const with_ = V()
  // sitting: hair and hems lie on the seat and before its back, not in them
  const U = V(); const B = V()
  const kept = (seat, g, p) => { d.subVectors(p, g.position); const high = d.dot(U); if (high < seat.top) p.addScaledVector(U, seat.top - high); const far = d.dot(B); if (seat.back && high < 0.72 && far > seat.back) p.addScaledVector(B, seat.back - far) }
  return (t) => {
    const g = who.group; g.updateMatrixWorld(true); here.copy(g.position); const dt = Math.min(0.05, t - then); const anew = then < 0 || t - then > 0.5 || here.distanceTo(last) > 1.2; then = t; last.copy(here) // set down elsewhere: as they hang there
    move.copy(was0).invert().premultiply(g.matrixWorld); was0.copy(g.matrixWorld) // most of a turn or a step they simply go along with, else a quick turn lets them fly like a carousel
    if (!anew) for (const { now, was } of list) { now.lerp(with_.copy(now).applyMatrix4(move), 0.75); was.lerp(with_.copy(was).applyMatrix4(move), 0.75) }
    U.set(0, 1, 0).applyQuaternion(g.quaternion); B.set(0, 0, 1).applyQuaternion(g.quaternion); const seat = who.seat
    for (const b of balls) { b.now.copy(b.at).applyMatrix4(b.on.matrixWorld); b.big = b.on.matrixWorld.getMaxScaleOnAxis() }
    for (let round = anew ? 20 : 1; round > 0; round--) for (const { j, axis, long: own, g, balls, now, was } of list) {
      j.parent.matrixWorld.decompose(d, turn, s); at.copy(j.position).applyMatrix4(j.parent.matrixWorld); dir.copy(axis).applyQuaternion(turn); const step = anew ? 0.033 : dt; const long = own * s.x // (a head may be larger: measure.js)
      if (anew && round === 20) { now.copy(at).addScaledVector(dir, long); was.copy(now) }
      next.copy(now).addScaledVector(d.subVectors(now, was), 1 - g.drag).addScaledVector(dir, g.stiff * step * SIZE); next.addScaledVector(U, -g.pull * step * SIZE)
      next.sub(at).setLength(long).add(at)
      for (const b of balls) { const r = b.r * b.big + g.thick * SIZE * s.x; if (next.distanceToSquared(b.now) < r * r) next.sub(b.now).setLength(r).add(b.now).sub(at).setLength(long).add(at) }
      if (seat) for (let k = 0; k < 2; k++) { kept(seat, who.group, next); next.sub(at).setLength(long).add(at) }
      was.copy(now); now.copy(next)
      j.quaternion.copy(turn).invert().multiply(q.setFromUnitVectors(dir, d.subVectors(next, at).normalize())).multiply(turn)
      j.updateMatrix(); j.matrixWorld.multiplyMatrices(j.parent.matrixWorld, j.matrix)
    }
  }
}
