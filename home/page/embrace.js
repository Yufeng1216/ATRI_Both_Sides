// You and she touching (../touch.js): a hand on her head, a hug; standing, or bent down to her while she sits or lies. Nothing here
// is a fixed pose: how low you go and how far you lean follows from where she is, and the hands go to a spot on the other one's
// head or back, the elbows bending as they must. After people.js has set the poses, before anything is drawn.
/* global THREE */
'use strict'
window.Embrace = (() => {
  const { PI, sin, cos, acos, abs, hypot, max, min } = Math; const LAST = { stroke: 3.4, embrace: 4.2 } // seconds, as in ../touch.js
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); const clamp = (x, a, b) => max(a, min(b, x)); const soft = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k) }
  const inv = new THREE.Matrix4(); const base = new THREE.Matrix4(); const q = new THREE.Quaternion()
  let kind = ''; let since = 0

  // The hand of an arm (n: r or l) to a point in the world, the elbow on the side `out` (in the measure of the trunk); k: how far on the way there
  function reach (who, n, goal, out, k) {
    const arm = who[n + 'arm']; const fore = who[n + 'elbow']; const a = fore.position.length(); const b = who.hand.position.length()
    who.body.updateWorldMatrix(true, false); const to = goal.clone().applyMatrix4(inv.copy(who.body.matrixWorld).invert()).sub(arm.position)
    const d = clamp(to.length(), abs(a - b) + 0.02, (a + b) * 0.998); to.normalize(); const pole = out.clone().addScaledVector(to, -out.dot(to)).normalize()
    const u = (a * a + d * d - b * b) / (2 * d); const elbow = to.clone().multiplyScalar(u).addScaledVector(pole, Math.sqrt(max(0, a * a - u * u))); const upper = elbow.clone().normalize(); const lower = to.multiplyScalar(d).sub(elbow).normalize()
    const bend = acos(clamp(upper.dot(lower), -1, 1)); const y = upper.clone().negate(); const z = lower.addScaledVector(upper, -lower.dot(upper)); if (z.length() < 1e-3) z.copy(pole); z.normalize().negate()
    arm.quaternion.slerp(q.setFromRotationMatrix(base.makeBasis(V().crossVectors(y, z), y, z)), k); fore.rotation.set(fore.rotation.x + (bend - fore.rotation.x) * k, 0, 0)
  }
  // down on bent knees, by so much (in blocks), the feet where they were
  const crouch = (who, low, k) => { const size = who.group.scale.x; const long = who.rknee.position.length(); const drop = min(low / size, long * 1.75) * k; const f = acos(clamp(1 - drop / (2 * long), -1, 1)); who.root.position.y -= drop; for (const n of ['r', 'l']) { who[n + 'leg'].rotation.x += f; who[n + 'knee'].rotation.x -= 2 * f } }
  const lean = (who, by, k) => { who.body.rotation.x -= by * k; who.head.rotation.x += by * 0.75 * k }
  const joint = (o, x = 0, y = 0, z = 0) => { o.updateWorldMatrix(true, false); return V(x, y, z).applyMatrix4(o.matrixWorld) }
  // the top of a head along its middle: [z, y] from before to behind
  const heads = new WeakMap()
  const crown = (who) => {
    if (who.crown) return who.crown // (her_body.js)
    const had = heads.get(who); if (had && had.of === who.outfit) return had; const line = [-0.12, -0.06, 0, 0.06, 0.12].map((z) => [z, 0.2]); const v = V(); who.head.updateWorldMatrix(true, true); const back = who.head.matrixWorld.clone().invert()
    who.head.traverse((m) => { if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(back); if (abs(v.x) < 0.05) for (const l of line) if (abs(v.z - l[0]) < 0.04) l[1] = max(l[1], v.y) } })
    const one = { of: who.outfit, line }; heads.set(who, one); return one
  }

  function tick (her, you, t) {
    const now = you.placed && her.placed && /hugged|patted/.test(her.pose) ? (/embrace|stroke/.exec(you.pose) || [''])[0] : ''
    if (now !== kind) { for (const w of [her, you]) w.body.rotation.set(0, 0, 0); kind = now; since = t } if (!kind) return
    const s = t - since; const k = soft(0.1, 0.75, s) * (1 - soft(LAST[kind] - 0.65, LAST[kind] - 0.1, s)); const hug = kind === 'embrace'; const lies = /sleep/.test(her.pose); const sits = !lies && /sit|floor|swing/.test(her.pose); const breath = sin(t * 1.7); const size = you.group.scale.x
    for (const w of [her, you]) w.body.rotation.set(0, 0, 0)
    // she turns to you as far as her seat lets her, and comes a little towards you
    if (lies) { const side = joint(you.body).applyMatrix4(inv.copy(her.group.matrixWorld).invert()).x < 0 ? -1 : 1; her.head.rotation.y -= side * 0.3 * k } else {
      if (sits) { const at = joint(you.body).applyMatrix4(inv.copy(her.group.matrixWorld).invert()); const turn = Math.atan2(-at.x, -at.z); her.body.rotation.y = clamp(turn, -0.75, 0.75) * k; her.head.rotation.y += clamp(turn - her.body.rotation.y, -0.6, 0.6) * k }
      if (hug) lean(her, sits ? 0.22 : 0.05, k); else { if (!sits) crouch(her, 0.12, k); lean(her, 0.16, k); her.head.rotation.x = -0.34 * k }
    }
    if (hug && !lies) for (const w of sits ? [you] : [her, you]) { w.root.position.x -= (sits ? 0.2 : 0.15) / w.group.scale.x * k; w.root.rotation.z = 0.018 * sin(t * 1.5) * (w === her ? -1 : 1) * k } // each a little to the left: the heads side by side

    // where your hands go: [arm, spot, elbow], in the measure of her trunk or head
    const top = crown(her).line; const w = t * 3.1; const f = (0.5 - 0.5 * cos(w)) * (lies ? 0.6 : 0.75); const back = sin(w) < 0; const at = f * 4; const i = min(3, Math.floor(at)); const along = [top[i][0] + (top[i + 1][0] - top[i][0]) * (at - i), top[i][1] + (top[i + 1][1] - top[i][1]) * (at - i)]
    const stroke = () => joint(her.head, 0.012 * sin(t * 2.3), along[1] + 0.025 + (back ? 0.035 * -sin(w) : 0), along[0] - (lies ? 0.04 : 0)) // from before to behind, and lifted a little on the way back
    const taps = max(0, sin(t * 5.4)) * (sin(t * 1.35) > 0 ? 0.035 : 0); const high = her.rarm.position.y
    const crest = joint(her.head); const near = (n) => joint(you[n + 'arm']).distanceTo(crest); const a = (lies || sits) && near('l') < near('r') ? 'l' : 'r'; const b = a === 'l' ? 'r' : 'l'; const c = a === 'l' ? -1 : 1 // the hand that is nearer
    const to = () => !hug ? [[a, stroke(), V(c, -0.5, 0.2)]]
      : lies ? [[a, stroke(), V(c, 0.1, 0.4)], [b, joint(her.body, joint(you.body).applyMatrix4(inv.copy(her.group.matrixWorld).invert()).x < 0 ? -0.15 : 0.15, high - 0.06, -0.07 - taps), V(-c, 0.2, 0.3)]]
        : [['l', joint(her.body, 0.01, high - 0.04, 0.13 + taps), V(-1, 0.45, 0.2)], ['r', joint(her.body, -0.02, high * 0.5, 0.14), V(1, -0.6, 0.2)]]
    // how low for that, and how far over
    const goal = to()[0][1]; const shoulder = joint(you[to()[0][0] + 'arm']); const low = clamp(shoulder.y - goal.y - (hug && !lies ? 0.02 : lies ? 0.3 : 0.2), 0, lies || sits ? 0.45 : 0.1); if (low > 0.02) crouch(you, low, k); else if (!hug) you.root.position.y += clamp(goal.y - shoulder.y - 0.05, 0, 0.13) / size * k // on tiptoe
    const far = hypot(goal.x - shoulder.x, goal.z - shoulder.z) - (hug && !lies ? 0.24 : 0.34); lean(you, clamp(far / 0.42, hug ? 0.06 : 0.02, lies ? 0.5 : sits ? 0.7 : 0.2), k)
    if (hug) { you.head.rotation.z += (lies ? 0 : 0.24) * k; if (!lies) her.head.rotation.z += 0.24 * k; you.head.rotation.x -= 0.06 * k } else her.head.rotation.z += 0.06 * sin(w) * k
    you.body.scale.y = her.body.scale.y = 1 + 0.006 * breath
    for (const [n, spot, out] of to()) reach(you, n, spot, out, k)
    // her arms: round you, or her hands together before her
    if (hug && !lies) { const y = you.rarm.position.y; const m = soft(0.25, 1.1, s) * k; reach(her, 'l', joint(you.body, 0.03, y - 0.06, 0.17), V(-1, 0.35, 0.2), m); reach(her, 'r', joint(you.body, -0.03, y * 0.55, 0.17), V(1, -0.6, 0.2), m) } else if (!hug && !lies) for (const [n, x] of [['r', 0.02], ['l', -0.02]]) reach(her, n, joint(her.body, x, sits ? 0.1 : 0.03, -0.19), V(x * 40, -0.4, 0.5), k)
    her.group.updateMatrixWorld(true); you.group.updateMatrixWorld(true)
  }
  return { reach, tick, reach }
})()
