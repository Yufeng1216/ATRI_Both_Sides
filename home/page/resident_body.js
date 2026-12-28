// What the people who live in Tokyo and Kyoto look like (residents.js): models from outside, made small by ../pack_resident.py
// into residents/<name>.bin and .webp. They stand, walk, sit and hold things with the same joints as she and you do
// (people.js); here those are handed on to the bones of the model.
/* global THREE, Shapes */
'use strict'
window.ResidentBody = (() => {
  const TOP = 0.2 // how high a seat is over the spot one sits on (../seats.js)
  const SIZE = 1.08 // of the models' own metres (measure.js)
  const KINDS = { pos: Uint16Array, nor: Int8Array, uv: Uint16Array, bone: Uint8Array, much: Uint8Array }
  const files = new Map(); const WHOLE = new Set(['chiffon', 'eku']) // whose clothes come each with all of her (../pack_chiffon.js)
  const at = (name) => (name.includes('/') ? name : 'residents/' + name) // hers are in a folder of their own (her_body.js)
  const load = (name) => fetch(`${at(name)}.bin`).then((r) => { if (!r.ok) throw new Error(name); return r.arrayBuffer() }).then(async (raw) => {
    const long = new DataView(raw).getUint32(0, true); const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long))); const from = 4 + long; const get = (Kind, [at, n]) => new Kind(raw, from + at, n); const k = head.span / 65535 * SIZE
    const map = await new THREE.TextureLoader().loadAsync(`${at(name)}.webp`); map.encoding = THREE.sRGBEncoding; map.flipY = false; map.anisotropy = 8
    if (head.only === 'picture') return { map, parts: [] } // the model as it is, in other cloths (../dye_resident.py)
    const parts = head.parts.map((p) => {
      const g = new THREE.BufferGeometry(); const raw3 = get(KINDS.pos, p.pos); const pos = new Float32Array(raw3.length); for (let i = 0; i < pos.length; i++) pos[i] = raw3[i] * k + head.low[i % 3] * SIZE
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(get(KINDS.nor, p.nor), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(get(KINDS.uv, p.uv), 2, true))
      g.setAttribute('skinIndex', new THREE.BufferAttribute(get(head.keep || head.many ? Uint16Array : KINDS.bone, p.bone), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(get(KINDS.much, p.much), 4, true))
      if (p.col) g.setAttribute('color', new THREE.BufferAttribute(get(Uint8Array, p.col), 3, true)); const Index = p.wide === 2 ? Uint16Array : Uint32Array; g.setIndex(new THREE.BufferAttribute(get(Index, p.tri), 1))
      const m = new THREE.MeshPhongMaterial({ map, shininess: 0, alphaTest: 0.5, skinning: true, side: THREE.DoubleSide, vertexColors: !!p.col }); m.defines = { ...m.defines, DOLL: '', MILD: '' }; if (p.name === 'face') m.defines.FACE = ''; if (!name.includes('.') && !WHOLE.has(name)) ResidentSkin.on(m, name) // (her own skin is left as her maker painted it)
      const moods = Object.fromEntries(Object.entries(p.moods).map(([mood, [at, by]]) => [mood, [get(Index, at), get(Float32Array, by)]])); return { name: p.name, g, m, moods, still: Object.keys(moods).length ? pos.slice() : null }
    })
    if (head.keep) return { parts, keep: head.keep, cloth: head.cloth }
    return { bones: head.bones.map(([name, up, at, human]) => ({ name, up, at: at.map((v) => v * SIZE), human })), parts, sway: head.sway, balls: head.balls, cloth: head.cloth, tall: head.tall * SIZE }
  })
  function acquire (key) {
    if (!files.has(key)) files.set(key, { users: 0, ready: load(key) })
    const slot = files.get(key)
    slot.users++
    return slot.ready
  }
  function release (key) {
    const slot = files.get(key)
    if (--slot.users) return
    files.delete(key)
    slot.ready.then(({ parts, map }) => {
      (map || parts[0].m.map).dispose()
      for (const { g, m } of parts) { g.dispose(); m.dispose() }
    }, () => {})
  }

  // the measures of the legs: how high the hip joint is, how thick a thigh, how long both parts are, how far the sole is under the ankle
  const frame = (bone, meshes, cloth) => {
    let low = 9; for (const { m } of meshes) { const p = m.geometry.attributes.position; const used = m.geometry.index; for (let k = 0, n = used ? used.count : p.count; k < n; k++) low = Math.min(low, p.getY(used ? used.getX(k) : k)) }
    const [hip, knee, foot] = ['UpperLeg', 'LowerLeg', 'Foot'].map((n) => bone['left' + n].at); const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); return { joint: hip[1], thick: cloth ? cloth.thigh[0] * SIZE : 0.08, thigh: far(hip, knee), shin: far(knee, foot), sole: foot[1] - low }
  }

  const DOWN = 1.42 // from arms held out, as the models come, to arms hanging
  const q = new THREE.Quaternion(); const e = new THREE.Quaternion(); const drop = {}; const lift = {}
  for (const [side, k] of [['r', -1], ['l', 1]]) { drop[side] = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), k * DOWN); lift[side] = drop[side].clone().conjugate() }

  // On a seat: the thighs lie on it, and the legs are bent just so that the soles stand on the floor, whoever's they are and
  // whatever the shoes. who.floor: how deep that is under the spot, who.tuck: feet drawn back, where somebody sits opposite.
  // Returns whether the feet hang free (undefined: does not sit on a seat).
  const { acos, cos, max, min } = Math
  function seated (who, b) {
    if (!/^sit/.test(who.pose)) { who.seat = null; return }
    const f = who.frame; const joint = TOP + f.thick * 0.8; who.seat = { top: TOP, back: who.behind }; who.root.position.y = joint - f.joint; const high = joint + (who.floor || 0.3) - f.sole; let hangs = false
    for (const [n, a] of [['r', 1.4], ['l', 1.44]]) {
      if (high - f.thigh * cos(a) > f.shin) { hangs = true; continue } // too high for these legs
      const up = max(a, min(1.85, acos(max(-1, min(1, (high - f.shin * cos(0.7)) / f.thigh))))); const out = acos(max(0, min(1, (high - f.thigh * cos(up)) / f.shin))) // a low seat: the knees come up as well
      who[n + 'leg'].rotation.x = up; who[n + 'knee'].rotation.x = (who.tuck ? -out : out) - up
    }
    return hangs
  }

  // The joints people.js turns are there at once; the picture comes when it has been read.
  function wear (who, name, outfit = 'original') {
    if (name === 'maya') name = 'b'
    const keys = [name]
    if (outfit && outfit !== 'original') { if (WHOLE.has(name)) keys[0] = name + '.' + outfit; else keys.push(name + '.' + outfit) }
    const pending = Promise.all(keys.map(acquire))
    if (who.undress) who.undress()
    const added = []
    const joint = (on, x = 0, y = 0) => { const j = new THREE.Group(); j.position.set(x, y, 0); on.add(j); added.push(j); return j }
    who.hip = 0.9 * SIZE; who.body = joint(who.root); who.head = joint(who.body); for (const n of ['r', 'l']) { who[n + 'arm'] = joint(who.body); who[n + 'elbow'] = joint(who[n + 'arm']); who[n + 'leg'] = joint(who.root); who[n + 'knee'] = joint(who[n + 'leg']) }
    const shade = Shapes.form((f) => f.shade(0.36)); who.group.add(shade); who.here = false
    let closed = false
    let skeleton
    who.outfit = outfit
    who.wear = (id) => wear(who, name, id)
    const clear = who.undress = () => {
      if (closed) return
      closed = true
      for (const { g, p, m } of who.meshes || []) {
        if (g !== p.g) g.dispose()
        // Shapes.carry clones materials for the resident's planet transform.
        if (m.material !== p.m) m.material.dispose()
      }
      shade.traverse(c => {
        if (c.geometry) c.geometry.dispose()
        if (c.material?.defines?.CARRIED !== undefined) c.material.dispose()
      })
      if (skeleton) skeleton.dispose()
      skeleton = null
      for (const j of [...added, shade, who.hand]) if (j.parent) j.parent.remove(j)
      added.length = 0
      keys.forEach(release)
      who.here = false
      who.meshes = who.cloth = who.bones = who.sway = who.face = null
    }
    const ready = pending.then(([base, dress]) => {
      if (closed || who.gone) return clear()
      const dyed = dress && dress.map; const file = dress && !dyed ? { ...base, cloth: dress.cloth, parts: [...base.parts, ...dress.parts] } : base
      const bone = {}; const all = file.bones.map(({ name, up, at, human }) => { const j = new THREE.Bone(); j.name = name; j.at = at; if (human) bone[human] = j; return j })
      const inverse = all.map((j) => new THREE.Matrix4().makeTranslation(-j.at[0], -j.at[1], -j.at[2]))
      file.bones.forEach(({ up, at }, i) => { const on = all[up]; all[i].position.set(...at.map((v, k) => v - (on ? on.at[k] : 0))); if (on) on.add(all[i]) })
      for (const [side, k] of [['right', -1], ['left', 1]]) for (const f of ['Index', 'Middle', 'Ring', 'Little']) for (const [part, much] of [['Proximal', 0.34], ['Intermediate', 0.42], ['Distal', 0.3]]) { const j = bone[side + f + part]; if (j) j.rotation.z = k * much } // a hand at rest
      const hips = bone.hips; who.hip = hips.at[1]; all.forEach((j, i) => { if (file.bones[i].up < 0) who.root.add(j) }); const cloth = file.cloth && window.ResidentCloth(who, bone, file.cloth, SIZE); const bones = new THREE.Skeleton(cloth ? [...all, ...cloth.bones] : all, cloth ? [...inverse, ...cloth.inverse] : inverse)
      skeleton = bones
      added.push(...all.filter((j) => j.parent === who.root), ...(cloth ? cloth.bones : []))
      const meshes = file.parts.map((p, i) => {
        const filter = dress && !dyed && i === 1
        const g = p.still || filter ? p.g.clone() : p.g
        if (filter) {
          const indices = p.g.index.array
          g.setIndex(dress.keep.flatMap(([start, count]) => Array.from(indices.subarray(start, start + count))))
        }
        let paint = p.m; if (dyed) { paint = p.m.clone(); paint.map = dyed; paint.defines = { ...p.m.defines }; if (!WHOLE.has(name)) ResidentSkin.on(paint, name) }
        const m = new THREE.SkinnedMesh(g, paint); m.frustumCulled = false; who.root.add(m); m.bind(bones, new THREE.Matrix4()); return { m, p, g }
      })
      added.push(...meshes.map(({ m }) => m))
      const hand = who.hand; const k = SIZE / 1; hand.position.set(0.075 * k, -0.02, 0); hand.quaternion.copy(lift.r); hand.scale.setScalar(0.72); bone.rightHand.add(hand)
      const big = Measure.HEAD[keys[0].split('.')[0]] || 1; bone.head.scale.setScalar(big); who.tallness = file.tall + (big - 1) * 0.24; who.rest = hips.position.clone(); let mood = '{}'
      who.has = (look) => meshes.some(({ p }) => p.moods[look])
      who.face = (now) => { // { look: how much } what the face does: only when it changes are its points moved
        const key = JSON.stringify(now, (_, v) => (typeof v === 'number' ? Math.round(v * 50) / 50 : v)); if (key === mood) return; mood = key
        for (const { p, g } of meshes) { if (!p.still) continue; const a = g.attributes.position; a.array.set(p.still); for (const look in now) { const much = now[look] * SIZE; if (much <= 0 || !p.moods[look]) continue; const [at, by] = p.moods[look]; for (let i = 0; i < at.length; i++) for (let c = 0; c < 3; c++) a.array[at[i] * 3 + c] += by[i * 3 + c] * much } a.needsUpdate = true }
      }
      who.sway = window.ResidentSway(who, all, file, SIZE, WHOLE.has(name.split('.')[0])); who.cloth = cloth; who.bones = bone; who.meshes = meshes; who.girth = ResidentAlive.girth(bone, meshes); who.frame = frame(bone, meshes, file.cloth); who.here = true; ResidentMoves.on(who, name); Shapes.carry(who.group)
    }).catch((err) => {
      if (closed) return
      console.warn('resident', keys, String(err))
      clear()
      if (keys.length > 1 && !who.gone) return wear(who, name)
    })
    who.finish = (t) => { // after people.js has set the pose
      shade.visible = !/sit|floor|sleep/.test(who.pose); if (!who.here) return; who.head.rotation.y += who.glance || 0; ResidentAlive.show(who, t)
      const b = who.bones; const set = (j, from) => j.quaternion.setFromEuler(from.rotation); const sits = /sit|floor/.test(who.pose); const swings = seated(who, b)
      set(b.head, who.head); b.head.quaternion.slerp(q.identity(), 0.35); b.neck.quaternion.setFromEuler(who.head.rotation).slerp(q.identity(), 0.65) // the neck does its part
      for (const [n, side] of [['r', 'right'], ['l', 'left']]) {
        b[side + 'UpperArm'].quaternion.setFromEuler(who[n + 'arm'].rotation).multiply(drop[n])
        b[side + 'LowerArm'].quaternion.copy(lift[n]).multiply(e.setFromEuler(who[n + 'elbow'].rotation)).multiply(drop[n])
        set(b[side + 'UpperLeg'], who[n + 'leg']); set(b[side + 'LowerLeg'], who[n + 'knee']); b[side + 'Foot'].rotation.x = swings === false ? -who[n + 'leg'].rotation.x - who[n + 'knee'].rotation.x : sits ? 0.1 : -0.35 * Math.min(0, who[n + 'leg'].rotation.x) * who.speed
      }
      b.hips.position.y = who.rest.y - (sits ? 0 : 0.03 * who.speed * Math.abs(Math.sin(who.walk))); b.spine.rotation.set((sits ? 0 : -0.05 * who.speed) - (who.bow || 0), 0.1 * who.speed * Math.sin(who.walk), who.lean || 0); b.chest.rotation.x = 0.012 * Math.sin(t * 1.7 + who.seed)
      b.hips.rotation.set(0, 0, 0); const steps = window.ResidentGait(who, b, t) // walking: people.js's plain swings give way
      if (steps && !who.item) for (const [n, side, k] of [['r', 'right', 1], ['l', 'left', -1]]) { b[side + 'UpperArm'].quaternion.setFromEuler(who[n + 'arm'].rotation.set(-0.3 * k * steps.s * (1 + steps.run) + 0.04, 0, Math.max(0.05, ResidentAlive.hang(who)) * k)).multiply(drop[n]); who[n + 'elbow'].rotation.x = 0.24 - 0.14 * k * steps.s + 1.1 * steps.run; b[side + 'LowerArm'].quaternion.copy(lift[n]).multiply(e.setFromEuler(who[n + 'elbow'].rotation)).multiply(drop[n]) }
      // the face: looks come and go softly (manner.js), the lids close by themselves, the lips go with the words
      const talks = who.talking && Math.sin(t * 9) + Math.sin(t * 5.7) > 0.2; const asleep = /sleep/.test(who.pose); const want = {}; const wish = asleep ? '' : who.mood && who.mood !== 'shut' ? who.mood : who.shows && t < who.shows.till ? who.shows.look : /wave|dance|tea|hug/.test(who.pose) || who.glad ? 'glad' : ''
      if (!wish) who.wished = ''; const shown = wish && Manner.look(who, wish, who.has); if (wish) want[who.has(shown) ? shown : /glad|wink|star|smug|love|cat|tongue|dizzy/.test(wish) ? 'glad' : 'none'] = 1; else if (!asleep && who.resting && who.has('sad')) want[who.resting] = 0.4 // (who has a face for it wears their mood lightly)
      if (talks) want.talk = 1; if (asleep || who.mood === 'shut') want.shut = 1; const f = who.looks || (who.looks = {}); Manner.face(f, want, Math.min(0.1, Math.max(0, t - (who.faced || t)))); who.faced = t
      const lids = Math.max(f.shut || 0, Manner.lids(who.lids || (who.lids = {}), t, { talks: who.talking, tired: who.tired })); const now = { shut: lids }; for (const k in f) if (k !== 'shut' && k !== 'none' && f[k] > 0) { const x = f[k]; now[k] = x * x * (3 - 2 * x) * (1 - lids) * (k === 'talk' ? 1 : 1 - 0.6 * (f.talk || 0)) } who.face(now)
      if (who.moves) ResidentMoves.show(who, b, t)
      who.sway(t); if (who.cloth && !(window.Vr && Vr.rests(who.pos))) who.cloth.tick(t, sits)
    }
    who.seed = [...name].reduce((n, c) => n * 7 % 97 + c.charCodeAt(0), 0) % 40 / 10
    who.close = () => { who.gone = true; clear() }
    return ready
  }
  return { wear, SIZE, read: load, WARDROBE: true }
})()
