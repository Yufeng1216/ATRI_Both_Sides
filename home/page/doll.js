// The people as dolls: big heads, soft round limbs, elbows and knees, drawn with the kit of
// shapes.js. people.js moves them (its joints are kept, its boxes are not); doll_her.js
// says what she looks like. A doll looks towards −z; +x is its right-hand side.
//
// A doll file: { size, dresses: { name: parts }, face(ctx, mood) }
//   tall: the whole doll this many times bigger (1)
//   size: heights and widths of the joints in blocks: hip, knee, shoulder, elbow, neck, side (shoulders apart, half), legs (hips apart, half)
//   parts: drawings (f, k) round their own joint; k = 1 right, −1 left:
//     body (joint: middle, hip height)   skirt (same joint; standing)   lap (same joint; instead of skirt when sitting)
//     head (joint: neck)   arm (shoulder → elbow)   fore (elbow → hand; the hand's middle is `size.hand` below the elbow)
//     leg (hip → knee)   shin (knee → ground)
//     swing: [{ at: [x, y, z], on: 'head' | 'body', draw }]  hair, ribbons, coat tails: hang from `at` and sway
//   skin: its colour; the head itself is made here (size.face: [width, height of the painted front, middle y above the neck, radius x, radius y, radius z of the head])
//   skull(): optional, a geometry of its own for the head round the neck joint; uv: 0..1 on the front's canvas, (0, 0) = plain skin
//   face: paints a 512 x 512 canvas for its front; mood: 'open' | 'shut' | 'talk' | 'happy'
//   picture: { from, put(ctx, img) }: pictures to use instead when they are there (from + mood + '.png'), put on a 1024 x 1024 canvas
//   spread: how far the arms stand off when they hang
/* global THREE, Shapes, Planet */
'use strict'
const Doll = (() => {
  const skin = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 0 }); skin.defines = { ...skin.defines, DOLL: '' }
  const MOODS = ['open', 'shut', 'talk', 'happy']
  // The head without hair, from the size: round above, a small chin below. The front carries the face.
  function skull (size, skin) {
    const [w, h, y, rx, ry, rz] = size.face; const g = new THREE.SphereGeometry(1, 56, 44); const p = g.attributes.position; const uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const v = p.getY(i); const ring = Math.sqrt(Math.max(1e-6, 1 - v * v)); let sx = p.getX(i) / ring; let sz = p.getZ(i) / ring; const t = Math.max(0, -v)
      const wide = v < 0 ? Math.pow(1 - Math.pow(t, 1.75), 0.8) : ring; const deep = v < 0 && sz < 0 ? Math.pow(1 - Math.pow(t, 3.4), 0.5) : ring
      sx *= rx * wide; sz *= rz * deep * (sz < 0 ? 0.94 : 1); p.setXYZ(i, sx, y + v * ry, sz)
      uv.setXY(i, sz < 0 ? 0.5 - sx / w : 0, sz < 0 ? 0.5 + v * ry / h : 0)
    }
    g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshPhongMaterial({ shininess: 0 }))
  }
  // The face for each mood: painted by the look, or, once they are there, the pictures it names.
  function faces (look) {
    const colour = '#' + look.skin.toString(16).padStart(6, '0'); const out = {}; const head = look.skull ? new THREE.Mesh(look.skull(), new THREE.MeshPhongMaterial({ shininess: 0 })) : skull(look.size); head.material.defines = { FACE: '', DOLL: '' }
    for (const mood of MOODS) {
      const c = document.createElement('canvas'); c.width = c.height = 1024; const ctx = c.getContext('2d'); ctx.lineCap = ctx.lineJoin = 'round'
      const clean = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = colour; ctx.fillRect(0, 0, 1024, 1024) }
      clean(); ctx.scale(2, 2); look.face(ctx, mood); const map = out[mood] = new THREE.CanvasTexture(c); map.anisotropy = 8
      if (look.picture) { const img = new Image(); img.onload = () => { clean(); look.picture.put(ctx, img); map.needsUpdate = true }; img.src = look.picture.from + mood + '.png' }
    }
    head.material.map = out.open; return { head, show (mood) { head.material.map = out[mood] } }
  }

  function build (who, look, dress) { // everything of one dress, on the person's joints
    const parts = look.dresses[dress]; const all = []; const s = look.size
    const put = (on, draw, k = 1, at = null) => { if (!draw) return null; const m = Shapes.form((f) => draw(f, k)); for (const c of m.children) if (c.userData.kind === 'body') c.material = skin; if (at) m.position.set(...at); on.add(m); all.push(m); return m }
    put(who.body, parts.body); const skirt = put(who.body, parts.skirt); const lap = put(who.body, parts.lap); put(who.head, parts.head)
    for (const k of [1, -1]) { const n = k > 0 ? 'r' : 'l'; put(who[n + 'arm'], parts.arm, k); put(who[n + 'elbow'], parts.fore, k); put(who[n + 'leg'], parts.leg, k); put(who[n + 'knee'], parts.shin, k) }
    const sway = (parts.swing || []).map((q) => put(q.on === 'body' ? who.body : who.head, q.draw, 1, q.at))
    for (const m of all) m.visible = false
    return { all, skirt, lap, sway, size: s }
  }

  const D = { MOODS }
  D.wear = (who, look) => {
    const s = look.size; const joint = (on, x, y, z = 0) => { const j = new THREE.Group(); j.position.set(x, y, z); on.add(j); return j }
    who.shin = s.knee; const tall = look.tall || 1; who.root.clear(); who.root.scale.setScalar(tall); who.tall = tall; who.hip = s.hip * tall
    who.body = joint(who.root, 0, s.hip); who.head = joint(who.body, 0, s.neck - s.hip)
    for (const [n, k] of [['r', 1], ['l', -1]]) {
      who[n + 'arm'] = joint(who.body, k * s.side, s.shoulder - s.hip); who[n + 'elbow'] = joint(who[n + 'arm'], 0, s.elbow - s.shoulder)
      who[n + 'leg'] = joint(who.root, k * s.legs, s.hip); who[n + 'knee'] = joint(who[n + 'leg'], 0, s.knee - s.hip)
    }
    const hand = who.hand; who.hand = joint(who.relbow, 0, -s.hand); who.hand.scale.setScalar(0.8); if (hand) for (const c of [...hand.children]) who.hand.add(c)
    const face = faces(look); who.head.add(face.head)
    const shade = Shapes.form((f) => f.shade(0.36)); who.group.add(shade)
    const made = {}; let on = null; const names = Object.keys(look.dresses)
    who.wear = (dress) => {
      const name = look.dresses[dress] ? dress : names[0]; who.outfit = dress; if (on && on.name === name) return
      if (!made[name]) { made[name] = build(who, look, name); made[name].name = name; Shapes.carry(who.group) }
      if (on) for (const m of on.all) m.visible = false
      on = made[name]; for (const m of on.all) m.visible = true
    }
    const was = who.outfit || names[0]; who.outfit = ''; who.wear(was); Shapes.carry(who.group)
    // after people.js has set the pose: what only a doll has
    who.finish = (t) => {
      const pose = who.pose; const sits = /sit|floor|swing/.test(pose); const lies = /sleep/.test(pose); if (on.skirt) on.skirt.visible = !sits || !on.lap; if (on.lap) on.lap.visible = sits
      const glad = /patted|hugged/.test(pose); const shut = !glad && (/sleep|hug/.test(pose) || t % 4.3 < 0.13 || (who.look === 'shut' && !who.talking)); const talks = who.talking && Math.sin(t * 9) + Math.sin(t * 5.7) > 0; const mood = shut ? 'shut' : talks ? 'talk' : glad || who.look === 'happy' || /dance|wave|tea/.test(pose) ? 'happy' : 'open'
      face.show(mood)
      const wide = look.spread || 0; if (!/dance|wave|swing|sleep/.test(pose)) { const down = Math.max(0, 1 - Math.abs(who.rarm.rotation.x)); who.rarm.rotation.z += wide * down; who.larm.rotation.z -= wide * Math.max(0, 1 - Math.abs(who.larm.rotation.x)) } // sleeves clear of the skirt
      const step = who.speed; const air = Math.sin(t * 1.6)
      on.sway.forEach((m, i) => { m.rotation.x = lies ? 0 : 0.03 * Math.sin(t * 1.6 + i) + step * 0.3 - who.head.rotation.x * 0.6; m.rotation.z = 0.035 * Math.sin(t * 1.15 + i * 2.1) })
      if (!pose) who.body.scale.y = 1 + 0.008 * air; shade.visible = !(sits || lies || who.riding || /swim/.test(pose))
    }
  }
  return D
})()
window.Doll = Doll
