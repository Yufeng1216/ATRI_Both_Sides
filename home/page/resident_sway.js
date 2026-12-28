// Hair, ribbons, the hem of a jacket of the residents (resident_body.js): they hang on, lag behind, are held up by the legs and fall
// back, by the rules of the VRM format for "spring bones" and with what each model's maker set for them (stiff, drag, the
// balls round legs, arms and head they cannot go through). Skirts: resident_cloth.js.
/* global THREE */
'use strict'
window.ResidentSway = (who, all, file, SIZE, whole = false) => { // whole: chains nobody set anything for (../pack_chiffon.js)
  const V = () => new THREE.Vector3()
  const balls = file.balls.map(([b, at, r]) => ({ on: all[b], at: V().fromArray(at).multiplyScalar(SIZE), r: r * SIZE, now: V() }))
  const ALONG = whole ? 0.9 : 0.75; const MOST = 0.26; const FAST = 1.2 // a chain of eight links is a whip: each goes no further than this from where it belongs (radians), turns no faster (radians a second), and calms down soon
  const list = []; const SETTLE = 0.7 // seconds after she is set down somewhere: she only just takes up her pose, and what hangs on her does not fly after it
  for (const g of file.sway) {
    if (/Bust|^Skirt/.test(g.name)) continue
    const calm = whole ? { ...g, drag: Math.max(g.drag, 0.7) } : g; const down = (j) => {
      const many = whole && j.children.filter((c) => c.isBone).length > 2; if (many) { for (const c of j.children) if (c.isBone) down(c); return } // what a whole head of hair hangs on is no lock of it
      const kid = j.children.find((c) => c.isBone); const tip = kid ? kid.position.clone() : j.position.clone().setLength(0.07 * SIZE); const long = tip.length()
      if (long > 1e-4) list.push({ j, axis: tip.normalize(), long, g: calm, balls: g.balls.map((i) => balls[i]), now: V(), was: V() })
      for (const c of j.children) if (c.isBone) down(c)
    }
    for (const b of g.bones) down(all[b])
  }
  const at = V(); const next = V(); const dir = V(); const d = V(); const turn = new THREE.Quaternion(); const q = new THREE.Quaternion(); const q2 = new THREE.Quaternion(); const s = V(); const here = V(); const last = V(); let then = -1; let put = 0; const was0 = new THREE.Matrix4(); const move = new THREE.Matrix4(); const with_ = V()
  // sitting: hair and hems lie on the seat and before its back, not in them
  const U = V(); const B = V()
  const kept = (seat, g, p) => { d.subVectors(p, g.position); const high = d.dot(U); if (high < seat.top) p.addScaledVector(U, seat.top - high); const far = d.dot(B); if (seat.back && high < 0.72 && far > seat.back) p.addScaledVector(B, seat.back - far) }
  const tick = (t) => {
    const g = who.group; g.updateMatrixWorld(true); here.copy(g.position); const dt = Math.min(0.05, t - then); if (then < 0 || t < then || t - then > 0.5 || here.distanceTo(last) > 1.2) put = t; const anew = t - put < SETTLE; const first = put === t; then = t; last.copy(here) // set down elsewhere: as they hang there
    move.copy(was0).invert().premultiply(g.matrixWorld); was0.copy(g.matrixWorld) // most of a turn or a step they simply go along with, else a quick turn lets them fly like a carousel
    if (!anew) for (const { now, was } of list) { now.lerp(with_.copy(now).applyMatrix4(move), ALONG); was.lerp(with_.copy(was).applyMatrix4(move), ALONG) }
    U.set(0, 1, 0).applyQuaternion(g.quaternion); B.set(0, 0, 1).applyQuaternion(g.quaternion); const seat = who.seat
    for (const b of balls) { b.now.copy(b.at).applyMatrix4(b.on.matrixWorld); b.big = b.on.matrixWorld.getMaxScaleOnAxis() }
    const rounds = first ? 20 : anew ? 6 : Math.max(1, Math.min(4, Math.round(dt / 0.0167))) // a slow picture is several small steps
    for (let round = rounds; round > 0; round--) for (const { j, axis, long: own, g, balls, now, was } of list) {
      j.parent.matrixWorld.decompose(d, turn, s); at.copy(j.position).applyMatrix4(j.parent.matrixWorld); dir.copy(axis).applyQuaternion(turn); const long = own * s.x; const step = Math.min(anew ? 0.033 : dt / rounds, 0.3 * long / (g.stiff * SIZE || 1e-6)) // (a head may be larger: measure.js). Never pulled further back than a third of its own length at once: a short one would shoot past, and back, for good
      if (first && round === 20) { now.copy(at).addScaledVector(dir, long); was.copy(now) }
      next.copy(now).addScaledVector(d.subVectors(now, was), anew ? 0.3 : 1 - g.drag).addScaledVector(dir, g.stiff * step * SIZE); next.addScaledVector(U, -g.pull * step * SIZE)
      next.sub(at).setLength(long).add(at)
      for (const b of balls) { let r = b.r * b.big + g.thick * SIZE * s.x; if (whole) r = Math.min(r, at.distanceTo(b.now)); if (next.distanceToSquared(b.now) < r * r) next.sub(b.now).setLength(r).add(b.now).sub(at).setLength(long).add(at) }
      if (whole) { d.subVectors(next, at).normalize(); const a = d.angleTo(dir); if (a > MOST) next.copy(at).addScaledVector(d.lerp(dir, 1 - MOST / a).normalize(), long) }
      if (seat) for (let k = 0; k < 2; k++) { kept(seat, who.group, next); next.sub(at).setLength(long).add(at) }
      q2.copy(turn).invert().multiply(q.setFromUnitVectors(dir, d.subVectors(next, at).normalize())).multiply(turn)
      if (whole && !anew && !seat) { j.quaternion.rotateTowards(q2, FAST * dt / rounds); next.copy(axis).applyQuaternion(j.quaternion).applyQuaternion(turn).multiplyScalar(long).add(at) } else j.quaternion.copy(q2)
      was.copy(now); now.copy(next)
      j.updateMatrix(); j.matrixWorld.multiplyMatrices(j.parent.matrixWorld, j.matrix)
    }
  }
  tick.list = list; return tick
}
