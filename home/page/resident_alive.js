// What makes the residents look alive between one deed and the next: small acts of the body, and where the eyes go.
// Which acts, the model says for each thing they do (or `habits` in residents/<id>.json); here is only how they look, and when.
// The names are also what the model reads (app/home_residents.py), so there is one list: this one. residents.js (../) asks for it too.
'use strict'
const ResidentAlive = (() => {
  const Manner = typeof module !== 'undefined' ? require('./manner') : window.Manner
  const { sin } = Math
  const mix = (r, x, y, z, k) => { r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k }
  // [seconds, how it looks: who, seconds since, how much of it (0..1); 'hands': not while something is held; face; what is in the hand]
  // an arm: forward, outward, how far the elbow bends, how far the forearm comes in before the body
  const right = (w, x, z, bend, k, inward = 0) => { const o = inward ? off(w, x) : 0; if (o > 0) bend -= o; mix(w.rarm.rotation, x + o, 0, z, k); w.relbow.rotation.x += (bend - w.relbow.rotation.x) * k; w.relbow.rotation.z = -inward * k }
  const left = (w, x, z, bend, k, inward = 0) => { const o = inward ? off(w, x) : 0; if (o > 0) bend -= o; mix(w.larm.rotation, x + o, 0, z, k); w.lelbow.rotation.x += (bend - w.lelbow.rotation.x) * k; w.lelbow.rotation.z = inward * k }
  const head = (w, x, y, z, k) => { const r = w.head.rotation; r.x += x * k; r.y += y * k; r.z += z * k }
  // How much stouter than the thinnest clothes these are, before and behind, and the sleeves (metres): hands held to the body keep off by that.
  const SLIM = [0.115, 0.1, 0.04]
  const girth = (bone, meshes) => {
    const y0 = bone.spine.at[1]; const arm = bone.rightUpperArm.at; const el = bone.rightLowerArm.at; const wr = bone.rightHand.at; const y1 = arm[1] - 0.04; const wide = Math.abs(arm[0]) * 0.8; const ahead = Math.sign(bone.rightToes ? bone.rightToes.at[2] - bone.rightFoot.at[2] : 1) || 1
    const reach = Math.hypot(wr[0] - arm[0], wr[1] - arm[1]); const hand = arm[1] - reach; const side = [] // where a hanging hand is, and what is there already (a wide skirt)
    const front = []; const back = []; const sleeve = []; const mine = new Set(); for (const h of ['left', 'right']) if (bone[h + 'UpperArm']) bone[h + 'UpperArm'].traverse((b) => mine.add(b))
    const trunk = new Set([bone.hips, bone.spine, bone.chest, bone.upperChest])
    for (const { m } of meshes) {
      const p = m.geometry.attributes.position; const si = m.geometry.attributes.skinIndex; const sw = m.geometry.attributes.skinWeight; const bones = m.skeleton.bones; const used = m.geometry.index ? m.geometry.index.array : null; const n = used ? used.length : p.count
      for (let k = 0; k < n; k += 5) {
        const i = used ? used[k] : k; const x = p.getX(i); const y = p.getY(i); const z = p.getZ(i); let most = 0; let b = null; for (const g of ['getX', 'getY', 'getZ', 'getW']) if (sw[g](i) > most) { most = sw[g](i); b = bones[si[g](i)] }
        if (!mine.has(b) && Math.abs(y - hand) < 0.07 && Math.abs(z - arm[2]) < 0.06) side.push(Math.abs(x))
        if (trunk.has(b) && y > y0 && y < y1 && Math.abs(x) < wide) { const d = (z - arm[2]) * ahead; (d > 0 ? front : back).push(Math.abs(d)) } else if (b === bone.rightLowerArm && (x - el[0]) / (wr[0] - el[0]) > 0.3) sleeve.push(Math.hypot(y - el[1], z - el[2]))
      }
    }
    const nearly = (l, least) => { l.sort((a, b) => a - b); return Math.max(0, (l[Math.floor(l.length * 0.97)] || least) - least) } // but for a ribbon or a button
    return [nearly(front, SLIM[0]), nearly(back, SLIM[1]), nearly(sleeve, SLIM[2]), Math.min(0.5, Math.asin(Math.min(1, nearly(side, Math.abs(arm[0]) + 0.02) / reach)))]
  }
  const off = (w, x) => { const g = w.girth || [0, 0, 0]; return Math.min(0.7, ((x < 0 ? g[1] : g[0]) + g[2]) / 0.2) * (x < 0 ? -1 : 1) } // an upper arm is some 20 cm
  const ACTS = {
    看手机: { secs: 7, hands: 1, face: 'call', item: 'phone', still: 1, f: (w, t, k) => { right(w, 0.5, 0, 1.45, k, 0.45); head(w, -0.38, 0, 0, k) } },
    伸懒腰: { secs: 3.4, hands: 1, f: (w, t, k) => { right(w, 0.15, 2.8, 0.25, k); left(w, 0.15, -2.8, 0.25, k); head(w, 0.2, 0, 0, k) } },
    东张西望: { secs: 5, f: (w, t, k) => head(w, 0.04, 0.85 * sin(t * 1.5), 0, k) },
    抬头看天: { secs: 5, f: (w, t, k) => head(w, 0.46, 0.15 * sin(t * 0.7), 0, k) },
    想事情: { secs: 6, hands: 1, face: 'think', f: (w, t, k) => { right(w, 0.62, -0.05, 2.2, k, 0.42); left(w, 0.3, 0.05, 1.4, k, 1.15); head(w, 0.08, 0.18, 0.1, k) } },
    理头发: { secs: 3.2, hands: 1, f: (w, t, k) => { right(w, 1.05, 0.42, 2.05 + 0.12 * sin(t * 5), k); head(w, -0.06, 0, -0.12, k) } },
    看时间: { secs: 2.8, hands: 1, f: (w, t, k) => { left(w, 0.6, 0, 1.5, k, 0.75); head(w, -0.34, 0.28, 0, k) } },
    搓手: { secs: 4, hands: 1, f: (w, t, k) => { const s = 0.09 * sin(t * 13); right(w, 0.42 + s, 0, 1.5, k, 0.62); left(w, 0.42 - s, 0, 1.5, k, 0.62); head(w, -0.12, 0, 0, k) } },
    打哈欠: { secs: 3, hands: 1, face: 'shut', f: (w, t, k) => { right(w, 0.85, 0.05, 2.25, k, 0.5); head(w, 0.16, 0, 0.06, k) } },
    抱着胳膊: { secs: 10, hands: 1, still: 1, f: (w, t, k) => { right(w, 0.28, 0.04, 1.42, k, 1.2); left(w, 0.42, -0.04, 1.5, k, 1.25) } },
    背着手: { secs: 10, hands: 1, still: 1, f: (w, t, k) => { right(w, -0.5, 0.02, 0.1, k, 0.75); left(w, -0.5, -0.02, 0.1, k, 0.75); head(w, 0.05, 0, 0, k) } },
    轻轻哼歌: { secs: 9, face: 'glad', still: 1, f: (w, t, k) => { head(w, 0.03 * sin(t * 6), 0, 0.12 * sin(t * 3), k); w.lean = 0.035 * sin(t * 3) * k } },
    叹气: { secs: 3, face: 'sad', f: (w, t, k) => { head(w, -0.24, 0, 0, k); w.bow = 0.09 * k } },
    偷笑: { secs: 3, face: 'smug', f: (w, t, k) => head(w, -0.16, 0.22, 0.05 * sin(t * 9), k) },
    笑: { secs: 2.6, face: 'glad', f: (w, t, k) => { head(w, 0.08, 0, 0.05 * sin(t * 8), k); w.bow = 0.03 * sin(t * 11) * k } },
    点头: { secs: 1.3, f: (w, t, k) => head(w, -0.22 * Math.abs(sin(t * 5)), 0, 0, k) },
    摇头: { secs: 1.5, f: (w, t, k) => head(w, 0, 0.3 * sin(t * 8), 0, k) },
    低头: { secs: 3.5, f: (w, t, k) => head(w, -0.42, 0.12, 0, k) },
    歪头: { secs: 2.6, face: 'think', f: (w, t, k) => head(w, 0.03, 0, 0.26, k) },
    挥手: { secs: 2.2, hands: 1, face: 'glad', f: (w, t, k) => right(w, 0.25, 2.35 + 0.28 * sin(t * 9), 0.35, k) },
    鞠躬: { secs: 1.9, f: (w, t, k) => { w.bow = 0.42 * k; head(w, -0.12, 0, 0, k) } },
    // the more childlike ones; who has recorded motions (resident_moves.js) does all of these with the whole body
    拍手: { secs: 2.6, hands: 1, face: 'glad', f: (w, t, k) => { const s = 0.16 * Math.abs(sin(t * 9)); right(w, 0.75, 0, 1.3, k, 0.72 - s); left(w, 0.75, 0, 1.3, k, 0.72 - s) } },
    转圈: { secs: 2.4, hands: 1, face: 'dizzy', f: (w, t, k) => { w.root.rotation.y = Math.PI * 2 * Math.min(1, t / 2.4) ** 2 * (3 - 2 * Math.min(1, t / 2.4)); right(w, 0.1, 1.2, 0.2, k); left(w, 0.1, -1.2, 0.2, k) } },
    小跳: { secs: 1.8, face: 'glad', f: (w, t, k) => { w.root.position.y += 0.07 * Math.abs(sin(t * 7)) * k } },
    比心: { secs: 3, hands: 1, face: 'wink', f: (w, t, k) => { right(w, 0.9, 0.1, 1.9, k, 0.2); head(w, 0.04, 0, -0.16, k) } },
    捧脸: { secs: 3.5, hands: 1, face: 'love', f: (w, t, k) => { right(w, 0.95, 0, 2.2, k, 0.4); left(w, 0.95, 0, 2.2, k, 0.4); head(w, -0.06, 0, 0.1 * sin(t * 2), k) } },
    拉衣角: { secs: 4, hands: 1, face: 'shy', f: (w, t, k) => { right(w, 0.25, 0, 0.5, k, 0.5); left(w, 0.25, 0, 0.5, k, 0.5); head(w, -0.24, 0.12, 0, k) } },
    加油: { secs: 2.4, hands: 1, face: 'star', f: (w, t, k) => { const s = 0.18 * Math.max(0, sin(t * 6)); right(w, 0.8 + s, 0.1, 2, k); left(w, 0.8 + s, -0.1, 2, k) } },
    挠头: { secs: 2.8, hands: 1, face: 'shy', f: (w, t, k) => { right(w, 1.2, 0.5, 2.2 + 0.12 * sin(t * 12), k); head(w, -0.14, 0.1, 0, k) } },
    吃惊: { secs: 1.8, hands: 1, face: 'wow', f: (w, t, k) => { right(w, 0.85, 0, 2.2, k, 0.55); left(w, 0.85, 0, 2.2, k, 0.55); head(w, 0.14, 0, 0, k) } },
    招手: { secs: 2.4, hands: 1, face: 'glad', f: (w, t, k) => right(w, 1.3, 0.25, 0.5 + 0.35 * sin(t * 8), k) },
    双手挥: { secs: 2.4, hands: 1, face: 'glad', f: (w, t, k) => { const s = 0.28 * sin(t * 9); right(w, 0.25, 2.35 + s, 0.35, k); left(w, 0.25, -2.35 - s, 0.35, k) } },
    指一下: { secs: 2.4, hands: 1, f: (w, t, k) => { right(w, 1.45, 0.22, 0.12, k); head(w, 0.03, -0.2, 0, k) } }
  }
  // arms that hang keep off a wide skirt (in resident_body.js, for standing and for walking)
  const hang = (w) => (w.girth ? w.girth[3] : 0)
  const A = { hang, names: Object.keys(ACTS), ACTS, girth }
  const OPEN = /^(sit|floor|talk)?$/ // poses in which head and hands are free
  const STANDING = /转圈|小跳|鞠躬|背着手|拉衣角|双手挥/ // not from a chair
  const hash = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }
  // name: one of these; '#number': a recorded motion of their own; '|look' after it, or alone: with what face (motions.js)
  const own = { secs: 5, hands: 1, f: () => {} }; const act = (name) => (name[0] === '#' ? own : ACTS[name])
  const long = (w, name) => (typeof window !== 'undefined' && window.ResidentMoves && window.ResidentMoves.secs(w, name)) || act(name).secs
  A.play = (w, said) => { const [name, look] = String(said || '').split('|'); if (look) w.shows = { look, till: (w.now || 0) + 2.6 }; if (act(name) && (name[0] !== '#' || w.moves)) w.act = { name, t0: 0, secs: long(w, name) } }

  // Between two frames: what they are at, and [turn, lift] of the head. t: seconds; acts: what goes with what they do now;
  // you: [how far, how far to turn to you] or null; waits: they are thinking of an answer; busy: a talk, a nod
  // now: how they are and where, as manner.js wants it; habits: what they tend to do
  A.tick = (w, t, { acts, habits = [], you, busy, walking, now = {} }) => {
    w.now = t; const seed = w.seed || 0; if (w.act && !w.act.t0) w.act.t0 = t
    if (w.act && t - w.act.t0 > w.act.secs) w.act = null
    const free = OPEN.test(w.pose || '') && !w.riding
    const m = w.manner || (w.manner = { when: t + 1 + seed + 4 * Math.random() }); const sits = /sit|floor/.test(w.pose || ''); const can = (n) => !!act(n) && !(n[0] === '#' && !w.moves) && !(act(n).hands && w.item) && !(sits && STANDING.test(n))
    if (w.act || busy) m.when = Math.max(m.when, t + 1.2)
    if (!w.act && !busy && free && !walking && t > m.when) { const n = Manner.next(m, t, { ...now, sits }, { habits, chosen: (acts || []).map((a) => a.split('|')[0]), can }); m.when = t + Manner.pause({ ...now, sits }) + (n ? act(n).secs : 0); if (n) A.play(w, n) }
    if (busy || !free) return null
    if (you && you[0] < 4.5 && Math.abs(you[1]) < 2) { // somebody has come near: a look, and later another
      if (!w.saw && !w.act && !walking) { const n = Manner.greets(now); if (n && can(n)) A.play(w, n) }
      if (!w.saw || t - w.saw > 25) w.saw = t; const k = t - w.saw; if (k < 1.8 || (k > 7 + seed && k < 8.2 + seed) || (you[0] < 2.2 && k > 14 && k < 16)) return [Math.max(-1.05, Math.min(1.05, you[1])), 0]
    } else if (w.saw && t - w.saw > 25) w.saw = 0
    if (w.act) return [0, 0]
    const n = Math.floor(t / (2.7 + seed * 0.45) + seed * 3); const h = hash(n, seed + 1); if (h < (walking ? 0.72 : 0.45)) return [0, 0]
    return [(hash(n, 7) - 0.5) * (walking ? 0.9 : 1.5), (hash(n, 13) - 0.35) * 0.22]
  }
  // after people.js has set the pose, before the bones take it over (resident_body.js)
  A.show = (w, t) => {
    if (!w.pose || w.pose === 'talk') { const h = hang(w); const a = w.rarm.rotation; const b = w.larm.rotation; if (a.z < h && a.x < 0.6) a.z = h; if (-b.z < h && b.x < 0.6) b.z = -h }
    w.bow = w.lean = 0; if (w.relbow) w.relbow.rotation.z = w.lelbow.rotation.z = 0; w.mood = ''; w.head.rotation.x += w.lift || 0; const a = w.act && w.act.t0 && act(w.act.name); if (!a) return
    const s = t - w.act.t0; const ease = Math.max(0, Math.min(1, s / 0.45, (w.act.secs - s) / 0.45)); const k = ease * ease * (3 - 2 * ease); if (w.speed > 0.15 && a.hands && !a.item) return
    if (!(w.moves && window.ResidentMoves.does(w))) a.f(w, s, k); if (k > 0.5 && a.face) w.mood = a.face
  }
  A.item = (w) => { const a = w.act && act(w.act.name); return a && a.item ? a.item : '' }
  return A
})()
if (typeof module !== 'undefined') module.exports = ResidentAlive; else window.ResidentAlive = ResidentAlive
