// The skirt of a resident (resident_body.js) as cloth: a net of points round her, held at the waist. Each one falls, is slowed by
// the air and cannot get far from its neighbours; cloth folds easily but does not stretch. The legs, the lap and what she sits
// on are in its way. What one sees, the model's own skirt, hangs on the net (../pack_resident.py).
/* global THREE */
'use strict'
window.ResidentCloth = (who, bone, { cols, rows, rest, thigh, shin, long }, SIZE) => {
  const n = cols * rows; const V = (x, y, z) => new THREE.Vector3(x, y, z); const FALL = 9.8; const AIR = 0.975; const GAP = 0.012 * SIZE; const STEPS = 3; const FOLD = 0.12
  const home = Array.from({ length: n }, (_, i) => V(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]).multiplyScalar(SIZE)); const now = home.map((p) => p.clone()); const was = home.map((p) => p.clone())
  const at = (r, c) => r * cols + (c + cols) % cols
  // the frame at each point: along the hem, down the cloth, out of it
  const a = V(); const b = V(); const c3 = V()
  const frame = (list, i, m) => {
    const r = Math.floor(i / cols); const c = i % cols; a.subVectors(list[at(r, c + 1)], list[at(r, c - 1)]).normalize(); b.subVectors(list[at(Math.min(rows - 1, r + 1), c)], list[at(Math.max(0, r - 1), c)])
    c3.crossVectors(a, b).normalize(); b.crossVectors(c3, a); return m.makeBasis(a, b, c3).setPosition(list[i])
  }
  const bones = home.map(() => { const j = new THREE.Bone(); j.matrixAutoUpdate = false; who.root.add(j); return j }); const inverse = home.map((_, i) => frame(home, i, new THREE.Matrix4()).invert())
  const ties = []; const tie = (i, j, fold) => ties.push([i, j, home[i].distanceTo(home[j]), fold])
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { if (r) { tie(at(r, c), at(r, c + 1), FOLD); tie(at(r - 1, c), at(r, c), 0.9); tie(at(r - 1, c), at(r, c + 1), FOLD); tie(at(r - 1, c), at(r, c - 1), FOLD) } if (r > 1) tie(at(r - 2, c), at(r, c), 0.6) } // (the last: it bends, but not sharply)
  // what is in the way: [from, to, how thick at both ends]
  const legs = ['right', 'left'].flatMap((s) => [[bone[s + 'UpperLeg'], bone[s + 'LowerLeg'], thigh], [bone[s + 'LowerLeg'], bone[s + 'Foot'], shin]]).map(([p, q, k]) => ({ p, q, from: V(), to: V(), end: V(), k: k.map((v) => v * SIZE + GAP) }))
  const d = V(); const spot = V(); const back = new THREE.Matrix4(); const m = new THREE.Matrix4(); const root = new THREE.Matrix4(); const last = V(); const was0 = new THREE.Matrix4(); const move = new THREE.Matrix4(); const along = V(); let then = -1; let sat = false
  const pins = home.slice(0, cols).map(() => V())
  // sitting down: the legs come up under the cloth bit by bit (f: 0 standing, 1 as they are), else it would end up beneath them
  const DOWN = V(0, -1, 0); const bend = new THREE.Quaternion(); const STILL = new THREE.Quaternion()
  const raise = (f) => legs.forEach((l, i) => { if (i % 2) l.from.copy(legs[i - 1].to); d.subVectors(l.end, i % 2 ? legs[i - 1].end : l.from); const long = d.length(); bend.setFromUnitVectors(DOWN, d.divideScalar(long)); bend.slerpQuaternions ? bend.slerpQuaternions(STILL, bend.clone(), f) : bend.copy(STILL.clone().slerp(bend, f)); l.to.copy(DOWN).applyQuaternion(bend).multiplyScalar(long).add(l.from) })
  const lap = [0.25, 0.5, 0.75].map((w) => ({ w, from: V(), to: V(), k: legs[0].k })); const calves = long ? Array.from({ length: 7 }, (_, i) => ({ w: (i + 1) / 8, from: V(), to: V(), k: legs[1].k })) : []
  const all = [...legs, ...lap, ...calves] // cloth goes over from one knee to the other, not down between them
  const span = () => {
    for (const l of calves) {
      l.from.lerpVectors(legs[1].from, legs[3].from, l.w)
      l.to.lerpVectors(legs[1].to, legs[3].to, l.w)
    }
    for (const l of lap) { l.from.lerpVectors(legs[0].from, legs[2].from, l.w); l.to.lerpVectors(legs[0].to, legs[2].to, l.w) } }
  // her belly, an oval as wide as the waist
  const front = home[cols / 2]; const behind = home[0]; const side = home[cols / 4]; const belly = { z: (front.z + behind.z) / 2, a: Math.abs(side.x) * 0.95, b: Math.abs(front.z - behind.z) / 2 * 0.95, low: bone.rightUpperLeg.at[1] - 0.03 }; const into = new THREE.Matrix4()
  // A fast stride can carry a shin through a coarse cell before the
  // nearest-point collision sees it. Keep each panel on its own side.
  const local = legs.map(() => ({ from: V(), to: V() }))
  const facing = home.map((_, i) => Math.cos(2 * Math.PI * (i % cols) / cols))
  const guard = (p, i) => {
    spot.copy(p).applyMatrix4(into)
    const sign = Math.sign(facing[i])
    let limit = sign * spot.z
    for (let j = 0; j < local.length; j++) {
      const { from, to } = local[j]
      const t = Math.max(0, Math.min(1, (spot.y - from.y) / (to.y - from.y || 1e-6)))
      const x = from.x + (to.x - from.x) * t
      const y = from.y + (to.y - from.y) * t
      const z = from.z + (to.z - from.z) * t
      const low = j % 2 ? 1 : Math.min(1, Math.max(0, (t - 0.12) / 0.4)) // over the hips the cloth lies close: there it needs no guard
      const radius = (legs[j].k[0] * (1 - t) + legs[j].k[1] * t + (j % 2 ? 0.028 : 0.016) * SIZE) * low
      const off = radius ** 2 - (spot.x - x) ** 2 - (spot.y - y) ** 2
      if (off > 0) limit = Math.max(limit, sign * z + Math.sqrt(off))
    }
    if (limit <= sign * spot.z) return false
    spot.z = sign * limit
    p.copy(spot).applyMatrix4(root)
    return true
  }
  const aside = (p, seat, i) => { // out of the way; whether it lies on something
    let on = false
    spot.copy(p).applyMatrix4(into); if (spot.y > belly.low) { const x = spot.x / belly.a; const z = (spot.z - belly.z) / belly.b; const l = Math.sqrt(x * x + z * z); if (l < 1) { spot.x /= Math.max(l, 1e-3); spot.z = belly.z + (spot.z - belly.z) / Math.max(l, 1e-3); p.copy(spot).applyMatrix4(root) } }
    for (const { from, to, k } of all) { d.subVectors(to, from); const t = Math.max(0, Math.min(1, spot.subVectors(p, from).dot(d) / d.lengthSq())); spot.copy(from).addScaledVector(d, t).sub(p); const thick = k[0] + (k[1] - k[0]) * t; const l = spot.length(); if (l < thick) { p.addScaledVector(spot, -(thick - l) / Math.max(l, 1e-5)); on = true } }
    // A long hem can fall past the front of the chair.
    if (p.y < seat && !(long && sat && spot.copy(p).applyMatrix4(into).z < -0.18 * SIZE)) { p.y = seat; on = true }
    if (long && !sat && Math.abs(facing[i]) > 0.1 && guard(p, i)) on = true
    return on
  }
  const tick = (t, sits) => {
    const g = who.group; g.updateMatrixWorld(true); const dt = Math.min(0.05, Math.max(0.001, t - then)); const anew = then < 0 || t - then > 0.5 || g.position.distanceTo(last) > 1.2 || sits !== sat; then = t; sat = sits; last.copy(g.position)
    // most of a step or a turn the cloth simply goes along with (as the hair does, resident_sway.js), else it streams behind like a flag
    move.copy(was0).invert().premultiply(g.matrixWorld); was0.copy(g.matrixWorld)
    if (!anew) for (let i = cols; i < n; i++) { now[i].lerp(along.copy(now[i]).applyMatrix4(move), 0.7); was[i].lerp(along.copy(was[i]).applyMatrix4(move), 0.7) }
    for (const l of legs) { l.from.setFromMatrixPosition(l.p.matrixWorld); l.to.setFromMatrixPosition(l.q.matrixWorld); l.end.copy(l.to) }
    // it hangs from the waist, which goes with the hips
    root.copy(bone.hips.matrixWorld).multiply(m.makeTranslation(-bone.hips.at[0], -bone.hips.at[1], -bone.hips.at[2])); into.copy(root).invert(); pins.forEach((p, i) => p.copy(home[i]).applyMatrix4(root))
    if (anew) { now.forEach((p, i) => { p.copy(home[i]).applyMatrix4(root); was[i].copy(p) }) }
    const seat = sits ? Math.min(legs[0].from.y, legs[2].from.y) - thigh[0] * SIZE - 0.02 : g.position.y + 0.02
    const steps = anew ? 90 : STEPS; const h = anew ? 0.011 : dt / STEPS
    for (let s = 0; s < steps; s++) {
      if (anew) raise(Math.min(1, s / 60)); if (anew || !s) {
        span()
        if (long && !sat) local.forEach((l, i) => {
          l.from.copy(legs[i].from).applyMatrix4(into)
          l.to.copy(legs[i].to).applyMatrix4(into)
        })
      }
      for (let i = cols; i < n; i++) { const p = now[i]; const w = was[i]; const k = (anew ? 0.8 : AIR) * Math.min(1, 0.03 / Math.max(1e-6, p.distanceTo(w))); const x = (p.x - w.x) * k; const y = (p.y - w.y) * k; const z = (p.z - w.z) * k; w.copy(p); p.x += x; p.y += y - FALL * h * h; p.z += z }
      for (let i = 0; i < cols; i++) { was[i].copy(now[i]); if (s === steps - 1 || anew) now[i].copy(pins[i]); else now[i].lerp(pins[i], 1 / (steps - s)) }
      for (let k = 0; k < 4; k++) {
        for (let o = 0; o < ties.length; o++) { // there and back in turn, else it creeps round her
          const [i, j, long, fold] = ties[k % 2 ? ties.length - 1 - o : o]
          const p = now[i]; const q = now[j]; const x = q.x - p.x; const y = q.y - p.y; const z = q.z - p.z; const l = Math.sqrt(x * x + y * y + z * z) || 1e-6; let f = (l - long) / l * (l > long ? 1 : fold)
          if (i < cols) { q.x -= x * f; q.y -= y * f; q.z -= z * f } else { f *= 0.5; p.x += x * f; p.y += y * f; p.z += z * f; q.x -= x * f; q.y -= y * f; q.z -= z * f }
        }
        for (let i = cols; i < n; i++) if (aside(now[i], seat - (anew ? Math.max(0, 1 - s / 70) * 0.5 : 0), i)) was[i].lerp(now[i], 0.35) // what lies on something does not slide about
      }
    }
    back.copy(who.root.matrixWorld).invert(); for (let i = 0; i < n; i++) { frame(now, i, m); bones[i].matrix.multiplyMatrices(back, m) }
  }
  return { bones, inverse, tick, now }
}
