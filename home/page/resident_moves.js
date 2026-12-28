// Recorded motions for a resident who has them (page/residents/<model>.moves.bin, ../pack_chiffon.js): how she stands, walks, sits, talks, and
// the small acts of resident_alive.js. Laid over the pose of people.js after it is set; where a hand holds something, or for a pose without a
// motion, that pose stays. From one to the next she goes over within a third of a second.
/* global THREE */
'use strict'
window.ResidentMoves = (() => {
  const M = {}; const files = new Map(); const HAVE = new Set(['chiffon', 'eku']); const ARM = /Arm|Hand/; const LEG = /Leg|Foot|hips/; const LONGEST = 7
  const read = (name) => { if (!files.has(name)) files.set(name, fetch(`residents/${name}.moves.bin`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }).then((b) => { const n = new DataView(b).getUint32(0, true); return { ...JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), q: new Int16Array(b, 4 + n) } }).catch((e) => { files.delete(name); console.warn('moves', name, String(e)); return null })); return files.get(name) }
  const a = new THREE.Quaternion(); const b = new THREE.Quaternion(); const c = new THREE.Quaternion(); const e = new THREE.Euler()
  // her other looks, by the names of the closet: for the face mesh of whatever she wears
  const looks = new Map(); const faces = (name) => { if (!looks.has(name)) looks.set(name, fetch(`residents/${name}.faces.bin`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }).then((b) => { const n = new DataView(b).getUint32(0, true); const h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); const out = {}; for (const k in h.looks) { const [[i, c], [f, d]] = h.looks[k]; out[k] = [new Uint16Array(b, 4 + n + i, c), new Float32Array(b, 4 + n + f, d)] } return { points: h.points, out } }).catch((e) => { looks.delete(name); console.warn('looks', name, String(e)); return null })); return looks.get(name) }
  M.on = (who, name) => { if (!HAVE.has(name)) return; faces(name).then((l) => { if (l && !who.gone) for (const { p } of who.meshes || []) if (p.still && p.still.length === l.points * 3) Object.assign(p.moods, l.out) })
    read(name).then((d) => { if (d && !who.gone) who.moves = { d, now: '', id: -1, at: 0, k: 1, nth: 0, was: d.bones.map(() => new THREE.Quaternion()), high: 0, turn: d.bones.map(() => new THREE.Quaternion()) } }) }
  // how long she is at an act, if she has a motion for it
  const of = (d, name) => (name[0] === '#' ? (d.clips[+name.slice(1)] ? [+name.slice(1)] : null) : d.moves[name]) // '#number': just that one
  M.secs = (who, act) => { const m = who.moves; const l = m && of(m.d, act); if (!l) return 0; return Math.min(LONGEST, ...l.map((n) => (m.d.clips[n].k - 1) / m.d.clips[n].f)) }
  // which motion now: [name, 'all' | 'top' (sitting: the seat says how the legs lie) | '' none]
  const POSE = { floor: 'floor', dance: 'dance', wave: '挥手', pour: 'water', pick: 'take', plant: 'plant', mend: 'mend', lean: 'lean', call: 'phone' }
  const which = (who, pace) => {
    const p = who.pose || ''; if (/sleep/.test(p)) who.moves.was0 = 'bed'; if (who.riding || /sleep|cab/.test(p)) return ['', '']; const act = who.act && who.act.t0 && of(who.moves.d, who.act.name) ? who.act.name : ''; const says = who.talking || p === 'talk'; const how = who.resting || ''
    { // between standing, a seat and the bed: down and up again, whatever the seat's height
      const m = who.moves; const is = /sleep/.test(p) ? 'bed' : /^sit|^floor/.test(p) ? 'seat' : 'up'; if (m.was0 && m.was0 !== is && is !== 'bed') { const n = m.was0 === 'bed' ? 'wake' : is === 'seat' ? 'sitdown' : 'standup'; const l = m.d.moves[n]; if (l) m.pass = { n, till: performance.now() + (m.d.clips[l[0]].k - 1) / m.d.clips[l[0]].f * 1000 } } m.was0 = is
      if (m.pass) { if (performance.now() < m.pass.till && pace <= 0.12 && is !== 'bed') return [m.pass.n, 'all']; m.pass = null } }
    if (pace > 0.12) { // how one goes says how one is; a child also goes on tiptoe, like a cat, like a penguin
      if (pace > 2.1) return [pace > 3.2 ? 'runfast' : 'run', 'all']; if (who.item) return ['walkcarry', 'all']; if (who.strides && who.strides[1] > performance.now()) return [who.strides[0], 'all']
      const dice = Math.random(); const name = who.tired > 0.72 ? 'walktired' : how === 'sad' ? 'walksad' : how === 'shy' ? 'walkshy' : pace > 1.75 ? 'walkfast' : how === 'glad' && dice < 0.6 ? 'walkglad' : dice > 0.82 ? 'walkplay' : 'walk'; who.strides = [name, performance.now() + 6000 + 9000 * Math.random()]; return [name, 'all'] }
    if (/^sit$/.test(p)) return [act && !/转圈|小跳|鞠躬|背着手|拉衣角|双手挥/.test(act) ? act : says ? 'sittalk' : 'sit', 'top']
    if (p === 'floor') return [who.mood === 'wow' ? 'floorwow' : how === 'glad' || who.mood === 'glad' ? 'floorglad' : 'floor', 'all']; if (POSE[p]) return [POSE[p], 'all']
    if (!p || p === 'talk') return [act || (says ? 'talk' : 'stand'), 'all']
    return ['', '']
  }
  M.does = (who) => { const m = who.moves; return !!(m && who.act && m.now === who.act.name) }
  // after the pose and before hair and cloth: who, their bones, seconds
  M.show = (who, bone, t) => {
    const m = who.moves; if (!m) return; const d = m.d; const N = d.bones.length; const dt = Math.min(0.1, Math.max(0, t - (m.t || t))); m.t = t; const pace = who.speed * 4.3 * (who.size || 1); const [name, part] = which(who, pace); const hips = bone.hips; const rest = who.rest.y
    const start = () => { m.nth++; const l = of(d, name); m.now = name; m.part = part; m.k = 0; m.at = 0; const all = l && l.length > 1 ? l.filter((n) => n !== (m.had || {})[name]) : l; m.id = name ? all[Math.floor(Math.random() * all.length)] : -1; (m.had = m.had || {})[name] = m.id; m.was.forEach((q, i) => q.copy(m.turn[i])); m.from = m.high }
    if (!m.begun) { m.begun = true; m.turn.forEach((q, i) => q.copy(bone[d.bones[i]].quaternion)); m.high = hips.position.y }
    if (name !== m.now || part !== m.part) start()
    let clip = d.clips[m.id]; if (clip) { const loop = !/^(sitdown|standup|wake)$/.test(name) && (of(d, name).length > 1 || clip.k > 60); const go = /^(walk|run)/.test(name) ? Math.max(0.6, Math.min(1.9, pace / Math.max(0.2, clip.goes * rest))) : 1; m.at += dt * clip.f * go; if (m.at >= clip.k - 1) { if (loop) { start(); clip = d.clips[m.id] } else m.at = clip.k - 1.001 } }
    m.k = Math.min(1, m.k + dt / 0.33); const k = m.k * m.k * (3 - 2 * m.k); let high = hips.position.y
    if (clip) {
      const i = Math.floor(m.at); const j = Math.min(clip.k - 1, i + 1); const f = m.at - i; const all = []
      for (let n = 0; n < N; n++) { const g = (z, q) => q.fromArray(d.q, clip.at + (z * N + n) * 4).normalize(); all.push(g(i, a).slerp(g(j, b), f).clone()) }
      if (part === 'top') { c.copy(all[0]).invert(); for (let n = 1; n < N; n++) all[n].premultiply(c); all[0].identity() } // (as she sits on the seat, not as the one who was recorded sat)
      d.bones.forEach((nm, n) => {
        if (part === 'top' && LEG.test(nm)) return; if (who.item && nm.startsWith('right') && ARM.test(nm)) return
        const to = bone[nm].quaternion; const up = d.up[n]; if (up < 0) to.copy(all[n]); else to.copy(all[up]).invert().multiply(all[n])
        if (nm === 'head') to.multiply(b.setFromEuler(e.set(who.lift || 0, who.glance || 0, 0))) // the eyes still go where they want
      })
      if (part !== 'top') { who.root.position.set(0, 0, 0); who.root.rotation.set(0, 0, 0); high = (clip.h[i] + (clip.h[j] - clip.h[i]) * f) * rest; for (const s of ['left', 'right']) if (bone[s + 'Toes']) bone[s + 'Toes'].quaternion.identity() }
      if (bone.upperChest) bone.upperChest.quaternion.identity(); for (const s of ['left', 'right']) if (bone[s + 'Shoulder']) bone[s + 'Shoulder'].quaternion.identity()
    }
    d.bones.forEach((nm, n) => { const q = bone[nm].quaternion; if (k < 1) q.copy(a.copy(m.was[n]).slerp(q, k)); m.turn[n].copy(q) }); hips.position.y = m.high = k < 1 ? m.from + (high - m.from) * k : high
  }
  return M
})()
