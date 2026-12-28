// What ATRI looks like: the model that ../her_models.js has found (her/<id>.<clothes>.bin and .webp; her/说明.md
// says how to put in another), or one that doll.js draws (`drawn`). people.js, her_motion.js, gestures.js and embrace.js turn the same joints
// as ever, only that these now lie where the model has its own, and at the end of every picture (settle) they are handed on to its bones.
/* global THREE, Doll, DollHer, Embrace, Gestures, HerClothes, Manner, Person, ResidentAlive, ResidentBody, ResidentGait, ResidentSway, Shapes */
'use strict'
window.HerBody = (() => {
  const { max, min, sin, PI, abs, acos, cos } = Math; const soft = (a, b, x) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
  const TALL = 1.17; const CROWN = 1.563 // as the doll was: how much larger than its patterns, and where the top of the head is in them (measure.js)
  const SEAT = 0.2 // how high a seat is over the spot one sits on (../seats.js)
  const all = window.HER || []; let info = null // the models there are (../her_models.js); the one seen in this window
  const LOOKS = { happy: ['笑', '微笑', 'glad'], shut: [], wow: ['惊讶'] }
  const q = new THREE.Quaternion(); const e = new THREE.Quaternion(); const NONE = new THREE.Quaternion(); const u = new THREE.Euler()
  const drop = {}; const lift = {}; for (const [n, k] of [['r', -1], ['l', 1]]) { drop[n] = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), k * PI / 2); lift[n] = drop[n].clone().conjugate() } // from arms held out, as the model comes, to arms hanging
  const SIDES = [['r', 'right'], ['l', 'left']]

  // ----- one set of clothes, with all of her in it -----
  async function dress (id, tall, name, faces) {
    const file = await ResidentBody.read(`her/${id}.${name}`); const looks = await faces; const scale = CROWN / (tall ? tall * ResidentBody.SIZE : file.tall) // barefoot she is as tall as the doll was, 1.4 m; shoes add to that
    const bone = {}; const all = file.bones.map((b) => { const j = new THREE.Bone(); j.name = b.name; j.at = b.at; if (b.human) bone[b.human] = j; return j }); const top = new THREE.Group(); top.scale.setScalar(scale)
    file.bones.forEach(({ up, at }, i) => { const on = all[up]; all[i].position.set(...at.map((v, k) => v - (on ? on.at[k] : 0))); (on || top).add(all[i]) })
    for (const [side, k] of [['right', -1], ['left', 1]]) for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const [part, much] of [['Proximal', 0.34], ['Intermediate', 0.42], ['Distal', 0.3]]) { const j = bone[side + f + part]; if (j) j.rotation.z = k * much } // a hand at rest
    const bones = new THREE.Skeleton(all, all.map((j) => new THREE.Matrix4().makeTranslation(-j.at[0], -j.at[1], -j.at[2])))
    const meshes = file.parts.map((p) => { const m = new THREE.SkinnedMesh(p.g, p.m); m.frustumCulled = false; top.add(m); m.bind(bones, new THREE.Matrix4()); if (p.name === 'face' && looks && looks.points * 3 === p.still.length) Object.assign(p.moods, looks.out); return { m, p, g: p.g } })
    return { name, file, top, bone, all, bones, meshes, scale, at: (n) => bone[n].at.map((v) => v * scale), close () { bones.dispose(); for (const { p, g, m } of meshes) { g.dispose(); p.m.map.dispose(); p.m.dispose(); if (m.material !== p.m) m.material.dispose() } if (top.parent) top.parent.remove(top) } }
  }
  const read = (b) => { const n = new DataView(b).getUint32(0, true); const h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); const out = {}; for (const k in h.looks) { const [[i, c], [f, d]] = h.looks[k]; out[k] = [new Uint16Array(b, 4 + n + i, c), new Float32Array(b, 4 + n + f, d)] } return { points: h.points, out } }

  // some of the points moved: { look: how much }
  function shape ({ p, g }, now) { if (!p.still) return
    const a = g.attributes.position; a.array.set(p.still); for (const look in now) { const much = now[look] * ResidentBody.SIZE; const mood = p.moods[look]; if (!mood || abs(much) < 1e-4) continue; const [at, by] = mood; for (let i = 0; i < at.length; i++) { const k = at[i] * 3; a.array[k] += by[i * 3] * much; a.array[k + 1] += by[i * 3 + 1] * much; a.array[k + 2] += by[i * 3 + 2] * much } } a.needsUpdate = true
  }

  // ----- where her hands go when they go to herself: [the palm, where the elbow points] by the measures of her trunk (S: the shoulders over
  // the hips, H: the joint of the head, F: how far before her the cloth is). A doll has no elbows to speak of, so the poses let its arms go through it. -----
  const HANDS = {
    clasp: ({ F, t }) => ({ r: [[0.025, 0.05, -F], [1, -0.2, 0.25]], l: [[-0.025, 0.045, -F - 0.01], [-1, -0.2, 0.25]] }),
    chest: ({ S, F, t }) => ({ r: [[0.022, S * 0.62 + 0.006 * sin(t * 5), -F - 0.02], [1, -0.6, 0.1]], l: [[-0.022, S * 0.62 + 0.006 * sin(t * 5), -F - 0.02], [-1, -0.6, 0.1]] }),
    folded: ({ S, F }) => ({ r: [[-0.085, S * 0.52, -F - 0.01], [1, -0.7, 0]], l: [[0.085, S * 0.42, -F - 0.035], [-1, -0.7, 0]] }),
    mouth: ({ H, t }) => ({ r: [[0.025, H + 0.012 + 0.004 * sin(t * 9), -0.17], [0.8, -1, 0]] }),
    chin: ({ H, S, F }) => ({ r: [[0.03, H - 0.02, -0.15], [0.5, -1, -0.1]], l: [[0.06, S * 0.42, -F - 0.02], [-1, -0.6, 0]] }),
    comb: ({ H, t }) => { const s = 0.5 - 0.5 * cos(t * 2.4); return { r: [[0.15, H + 0.17 - 0.24 * s, 0.02 - 0.05 * s], [1, -0.35, -0.5]] } },
    tuck: ({ H }) => ({ r: [[0.125, H + 0.09, -0.03], [1, -0.7, -0.2]] }),
    tuckl: ({ H }) => ({ l: [[-0.125, H + 0.09, -0.03], [-1, -0.7, -0.2]] }),
    back: ({ B }) => ({ r: [[0.02, 0.03, B], [1, -0.1, 0.5]], l: [[-0.02, 0.02, B + 0.015], [-1, -0.1, 0.5]] }),
    lap: ({ F }) => ({ r: [[0.05, 0.075, -0.2], [1, -0.1, 0.35]], l: [[-0.05, 0.075, -0.2], [-1, -0.1, 0.35]] }),
    cheeks: ({ H }) => ({ r: [[0.075, H + 0.02, -0.13], [0.7, -1, -0.2]], l: [[-0.075, H + 0.02, -0.13], [-0.7, -1, -0.2]] })
  }
  const GOES = { heart: 'chest', shy: 'clasp', bow: 'clasp', shiver: 'folded', yawn: 'mouth', laugh: 'mouth', think: 'chin' } // gestures.js
  const IDLES = { behind: 'back', heels: 'back', feet: 'back', tuck: 'tuck', lap: 'lap' } // her_motion.js
  const POSES = { think: 'chin', pray: 'chest', comb: 'comb' } // people.js
  const palm = new THREE.Vector3(); const elbow = new THREE.Vector3()
  function hands (who, t) { // after everything else has had its say
    let what = ''; let k = 0; const g = who.gesture; const i = who.idles; const pose = who.pose.split('+').find((p) => POSES[p]); if (pose !== who.posed) { who.posed = pose; who.posing = t }
    if (/hug|patted|swim|drive|car|kungfu|saber/.test(who.pose) || who.speed > 0.15) return
    if (pose) { what = POSES[pose]; k = soft(0, 0.45, t - who.posing) } else if (g && GOES[g.name] && !who.item) { what = GOES[g.name]; const s = performance.now() / 1000 - g.at; const long = Gestures.long(g.name); k = soft(0, 0.35, s) * (1 - soft(long - 0.45, long, s)) } else if (i && i.now && IDLES[i.now]) { what = IDLES[i.now]; if (what === 'tuck' && i.side < 0) what = 'tuckl'; k = soft(0, 0.6, t - i.at) * soft(0, 0.55, i.end - t) }
    if (!k) return; const sits = /sit|floor/.test(who.pose); if (sits && what === 'back') return; const m = who.measures; const to = HANDS[what]({ ...m, t })
    who.group.updateMatrixWorld(true); for (const n in to) { const [at, out] = to[n]; Embrace.reach(who, n, who.body.localToWorld(palm.set(...at)), elbow.set(...out), k) }
  }

  // The joints are there at once; the picture comes when it has been read. → ready
  function model (who) {
    const joint = (on) => { const j = new THREE.Group(); on.add(j); return j }; who.root.clear(); who.root.scale.setScalar(TALL); who.tall = TALL; who.hip = 0.789 * TALL
    who.body = joint(who.root); who.head = joint(who.body); for (const [n] of SIDES) { who[n + 'arm'] = joint(who.body); who[n + 'elbow'] = joint(who[n + 'arm']); who[n + 'leg'] = joint(who.root); who[n + 'knee'] = joint(who[n + 'leg']) }
    const items = [...who.hand.children]; who.hand = joint(who.relbow); who.hand.scale.setScalar(0.8); for (const c of items) who.hand.add(c)
    const shade = Shapes.form((f) => f.shade(0.36)); who.group.add(shade); const { id, tall, wardrobe } = info; const FIRST = wardrobe[0].id; const LIPS = ['v_aa', 'v_ih', 'v_ou', 'v_E', 'v_oh']; const faces = fetch(`her/${id}.faces.bin`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }).then(read).catch(() => null)
    let on = null; let asked = ''; let last = null; let gone = false; let mood = '{}'; let laps = ''; let time = 0; const lids = {}; const looks = {}

    const put = (d) => { // these clothes, now
      if (on) on.close(); on = d; who.root.add(d.top); const at = d.at; const [hip, shoulder, elbow, hand, leg, knee, foot, skull] = ['hips', 'rightUpperArm', 'rightLowerArm', 'rightHand', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot', 'head'].map(at); const high = leg[1]
      who.body.position.set(0, high, 0); who.head.position.set(0, skull[1] - high, skull[2]); for (const [n, k] of [['r', 1], ['l', -1]]) {
        who[n + 'arm'].position.set(k * abs(shoulder[0]), shoulder[1] - high, shoulder[2]); who[n + 'elbow'].position.set(0, -abs(elbow[0] - shoulder[0]), 0); who[n + 'leg'].position.set(k * abs(leg[0]), high, leg[2]); who[n + 'knee'].position.set(0, knee[1] - high, 0) }
      who.hand.position.set(0, -abs(hand[0] - elbow[0]) - 0.07, 0); who.palm = who.hand.position.clone(); who.shin = knee[1] - foot[1]; who.hip = high * TALL; who.thigh = high - knee[1]; who.sole = foot[1]
      who.girth = ResidentAlive.girth(d.bone, d.meshes); who.thick = 0.062 * d.scale * ResidentBody.SIZE * TALL; who.crown = { line: [-0.12, -0.06, 0, 0.06, 0.12].map((z) => [z, (CROWN - skull[1]) - z * z * 2.2]) } // (for a hand on her head: embrace.js)
      who.measures = { S: shoulder[1] - high, H: skull[1] - high, F: 0.135 + who.girth[0] * d.scale, B: 0.13 + who.girth[1] * d.scale }
      d.rest = d.bone.hips.position.clone(); d.sway = ResidentSway(who, d.all, d.file, ResidentBody.SIZE, true); mood = laps = '{}'; who.bones = d.bone; who.here = true; Shapes.carry(who.group)
    }
    who.wear = (outfit) => { // what is asked for before the cupboard is known waits for it; of several asked for at once the last counts
      who.outfit = outfit; if (!who.closet) return; const name = HerClothes.named(outfit, info, all) || FIRST; if (name === asked) return; asked = name
      last = dress(id, tall, name, faces).then((d) => { if (asked === name && !gone) put(d); else d.close() }, (err) => { if (asked !== name) return; console.warn('her clothes', name, String(err)); asked = on ? on.name : ''; if (!on && name !== FIRST) who.wear(FIRST) })
    }
    const dressed = () => { const now = last; return now.then(() => (now === last ? on : dressed())) }

    // sitting: the thighs lie on the seat (called by people.js once the pose is set, before one goes over into the next)
    who.fit = () => {
      if (/^(sit|swing)/.test(who.pose) && !/car|drive/.test(who.pose)) who.root.position.y += SEAT / (who.size || 1) + who.thick * 0.85 - 0.235
    }
    who.finish = (t) => {
      time = t; const pose = who.pose; { const both = who.item === 'whale' && /hug/.test(pose); const on = both ? who.body : who.relbow; if (who.hand.parent !== on) { on.add(who.hand); if (both) who.hand.position.set(0.17, 0.2, -0.05); else who.hand.position.copy(who.palm) } } // what takes both arms lies before her, not in one hand
      const sits = /sit|floor|swing/.test(pose); shade.visible = !(sits || who.riding || /sleep|swim/.test(pose))
      if (!/dance|wave|swing|sleep|hug|stretch|listen/.test(pose)) for (const [n, k] of [['r', 1], ['l', -1]]) { const a = who[n + 'arm'].rotation; a.z += k * max(0, 1 - abs(a.x)) * max(0.1, who.girth ? who.girth[3] * 0.9 : 0) * soft(0.9, 0.2, k * a.z) } // sleeves clear of the skirt
      if (!pose) who.body.scale.y = 1 + 0.006 * sin(t * 1.6)
    }

    // joints → bones, then what hangs on her, then her face
    const follow = (t) => {
      const b = on.bone; const pose = who.pose; const sits = /sit|floor|swing|car|drive/.test(pose); const lies = /sleep/.test(pose); const size = who.size || 1
      b.spine.quaternion.copy(NONE).slerp(who.body.quaternion, 0.5); b.chest.quaternion.copy(b.spine.quaternion).conjugate().multiply(who.body.quaternion)
      b.neck.quaternion.copy(NONE).slerp(who.head.quaternion, 0.35); b.head.quaternion.copy(b.neck.quaternion).conjugate().multiply(who.head.quaternion)
      for (const [n, side] of SIDES) {
        const arm = who[n + 'arm']; const high = arm.quaternion; const up = soft(1.5, 2.9, acos(max(-1, min(1, cos(arm.rotation.x) * cos(arm.rotation.z))))); const k = n === 'r' ? 1 : -1
        if (b[side + 'Shoulder']) b[side + 'Shoulder'].rotation.z = k * 0.42 * up // an arm held high takes the shoulder along
        q.copy(high).multiply(drop[n]); if (up && b[side + 'Shoulder']) q.premultiply(e.copy(b[side + 'Shoulder'].quaternion).conjugate()); b[side + 'UpperArm'].quaternion.copy(q)
        b[side + 'LowerArm'].quaternion.copy(lift[n]).multiply(who[n + 'elbow'].quaternion).multiply(drop[n])
        const l = who[n + 'leg'].rotation; const kn = who[n + 'knee'].rotation; b[side + 'UpperLeg'].quaternion.copy(who[n + 'leg'].quaternion); b[side + 'LowerLeg'].quaternion.copy(who[n + 'knee'].quaternion)
        const g = who.gait; const v = who.speed * 4.3 * size; const walks = !pose ? soft(0.08, 0.7, v) : 0; const flat = -(l.x + kn.x) - (lies ? 0 : who.root.rotation.x); const step = g && walks ? ResidentGait.sole(g.p + (n === 'r' ? 0 : 0.5)) * min(1.2, 0.55 + 0.24 * v) : 0
        b[side + 'Foot'].rotation.x = lies ? -0.5 : /swim/.test(pose) ? -1 : max(-0.7, min(0.55, sits && !/car|drive/.test(pose) ? flat * 0.75 : flat + step))
      }
      b.hips.position.copy(on.rest); who.seat = sits && !/car|drive/.test(pose) ? { top: /floor/.test(pose) ? 0.02 : SEAT + 0.01, back: 0.17 } : lies ? { top: 0.06 } : null
      { const lean = who.body.rotation.x * 0.6; const now = { lapL: soft(0.3, 1.35, who.lleg.rotation.x - lean), lapR: soft(0.3, 1.35, who.rleg.rotation.x - lean) }; const key = JSON.stringify(now, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)); if (key !== laps) { laps = key; for (const m of on.meshes) if (m.p.name === 'lap') shape(m, now) } }
      on.sway(t); face(t, pose)
    }

    // the face: looks come and go softly, the lids close by themselves, the lips go with the words
    const face = (t, pose) => {
      const glad = /patted|hugged/.test(pose); const asleep = /sleep/.test(pose); const shut = asleep || (!glad && /hug/.test(pose)) || (who.look === 'shut' && !who.talking); const want = {}; const has = (l) => on.meshes.some(({ p }) => p.moods[l])
      const wish = shut ? '' : glad || who.look === 'happy' || /dance|wave|tea/.test(pose) ? 'happy' : LOOKS[who.look] ? who.look : ''; const look = wish && [...(info.looks || {})[wish] || [], ...LOOKS[wish], wish].find(has); if (look) want[look] = 1
      if (who.talking) { const s = t * 7.3; const beat = sin(s) + sin(s * 0.61 + 1); const lip = LIPS[Math.floor(abs(sin(Math.floor(t * 6.5) * 12.9898) * 43758.5) % 1 * 5)]; if (beat > -0.5) want[has(lip) ? lip : 'talk'] = 0.75 } if (shut) want.shut = 1
      Manner.face(looks, want, min(0.1, max(0, t - (who.faced || t)))); who.faced = t; const close = max(looks.shut || 0, glad ? 0 : Manner.lids(lids, t, { talks: who.talking, tired: who.tired })); let talks = 0; for (const k in looks) if (/^v_|^talk$/.test(k)) talks = max(talks, looks[k])
      const now = { shut: close }; for (const k in looks) if (k !== 'shut' && looks[k] > 0) { const x = looks[k]; now[k] = x * x * (3 - 2 * x) * (/^v_|^talk$/.test(k) ? 1 : (1 - close) * (1 - 0.5 * talks)) }
      const key = JSON.stringify(now, (_, v) => (typeof v === 'number' ? Math.round(v * 50) / 50 : v)); if (key !== mood) { mood = key; for (const m of on.meshes) if (m.p.name === 'face') shape(m, now) }
    }
    who.leave = () => { gone = true; if (on) on.close(); on = null }
    who.settle = () => { if (on) { hands(who, time); who.group.updateMatrixWorld(true); follow(time) } Person.prototype.settle.call(who) }
    const first = who.outfit || FIRST; who.outfit = ''
    who.closet = true; who.wear(first); return dressed().then((d) => { if (!d) throw new Error('no clothes') }).catch((err) => { // no model here: the doll
      if (gone) return; console.warn('her body', String(err)); doll(who) })
  }
  function clear (who) { if (who.leave) who.leave(); for (const o of [...who.group.children]) if (o !== who.root) who.group.remove(o); for (const k of ['leave', 'settle', 'fit', 'crown', 'closet', 'girth', 'seat', 'here', 'bones', 'turns', 'shown']) delete who[k] }
  function doll (who) { clear(who); const own = (outfit) => HerClothes.named(outfit, { wardrobe: Object.keys(DollHer.dresses).map((i) => ({ id: i })) }, all) || outfit; const was = who.outfit; who.outfit = own(was); Doll.wear(who, DollHer); const plain = who.wear; who.wear = (outfit) => { plain(own(outfit)); who.outfit = outfit }; who.outfit = was }

  // ----- which model: the first in her/which.json, or the one chosen for this window in the book of settings (manual.js) -----
  let her = null
  const H = { all: all.filter((m) => m.here || m.drawn), now: () => (info ? info.id : '') }
  { let pick = ''; try { pick = localStorage.getItem('her') } catch {} info = H.all.find((m) => m.id === pick) || H.all[0] }
  const put = (who) => (info && !info.drawn ? model(who) : Promise.resolve(doll(who)))
  H.wear = (who) => { her = who; return put(who) }
  H.pick = (id) => { if (!info || id === info.id) return; info = H.all.find((m) => m.id === id) || H.all[0]; try { localStorage.setItem('her', info.id) } catch {} if (her) { clear(her); put(her) } }
  return H
})()
