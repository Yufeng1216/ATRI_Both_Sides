// Home with a headset on. The same world, the same people, the same pad: only the looking is another. This file holds what goes on while you are in it:
// the session, where your head is, your hands on the pad (vr_hands.js), the pictures (vr_stereo.js, vr_ink.js) and what keeps you well in there:
// nobody but your own head moves the picture, one turns by steps, it grows dark round the edge while you walk and altogether when you are set
// down somewhere else. As long as no headset is on, nothing in here is ever called.
/* global Globe, Worlds, THREE, Ink, Stereo, VrInk, VrCast, VrRound, VrHands, VrPanels, VrSafe, VrEyes, Measure, Planet, Car, Drowse, before */
'use strict'
window.Vr = (() => {
  const LATER = { map: 9, town: 2, ears: 3 }; let count = 0; let tight = false // what need not be reckoned anew for every picture: the little map (nobody sees it in here), the crowd and the cars when the processor is short of time
  const METRE = 1.08 // blocks (measure.js)
  const STEP = Math.PI / 6 // one turn of the right stick
  const V = { on: false, can: false, scale: 1, looks: 4, stats: { late: 0, all: 0, hz: 72, work: 0 } }
  const set = V.set = Object.assign({ edge: true, steps: true }, (() => { try { return JSON.parse(localStorage.getItem('vr')) } catch { return null } })()) // the dark edge, turning by steps
  V.keep = () => { try { localStorage.setItem('vr', JSON.stringify(set)) } catch {} }
  let session = null; let space = null; let layer = null; let renderer = null; let scene = null; let camera = null; let busy = false; let told = []
  V.changed = (f) => { told.push(f) }; const tell = () => { for (const f of told) f(V.can, V.on) }

  // ----- is there a headset? -----
  V.tight = () => tight
  V.skip = (what) => V.on && count % LATER[what] !== 0 && (what === 'map' ? !Globe.big() : tight)
  V.rests = (pos) => V.on && tight && count % 2 === 0 && !!rig.who && Math.hypot(pos.x - rig.who.x, pos.z - rig.who.z) > 6 // the clothes of somebody further off move with every other picture then
  V.look = async () => { const xr = navigator.xr; let yes = false; try { yes = !!xr && await xr.isSessionSupported('immersive-vr') } catch {} if (yes !== V.can) { V.can = yes; tell() } return yes }
  if (navigator.xr) { navigator.xr.addEventListener('devicechange', V.look); V.look() }

  // ----- where you are and where you look -----
  const q = new THREE.Quaternion(); const turn = new THREE.Quaternion(); const v = new THREE.Vector3(); const at = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0); const m = new THREE.Matrix4(); const one = new THREE.Vector3(1, 1, 1)
  const head = { at: new THREE.Vector3(), turn: new THREE.Quaternion(), yaw: 0, pitch: 0, zero: null, there: false }
  const rig = { yaw: 0, seen: null, last: new THREE.Vector3(), eye: new THREE.Vector3(), ground: new THREE.Quaternion(), lean: false, who: null, swung: 0 } // yaw: which way the room you really sit in lies in the world; seen: me.yaw as this file left it
  const eyes = [0, 1].map(() => ({ view: new THREE.Matrix4(), look: new THREE.Matrix4(), span: [-1, 1, -1, 1], seat: new THREE.Vector3(), port: null }))
  V.head = head; V.rig = rig; V.eyes = eyes; V.centre = () => { head.zero = null; if (Car.on && Car.at) V.face(Car.at.yaw) } // where you look now is ahead; at the wheel: ahead is where the car goes
  function pose (p) {
    const t = p.transform; head.turn.set(t.orientation.x, t.orientation.y, t.orientation.z, t.orientation.w); head.at.set(t.position.x, t.position.y, t.position.z)
    v.set(0, 0, -1).applyQuaternion(head.turn); if (Math.abs(v.y) < 0.985) head.yaw = Math.atan2(-v.x, -v.z); head.pitch = Math.asin(Math.max(-1, Math.min(1, v.y)))
    if (!head.zero) { head.zero = head.at.clone(); if (rig.seen !== null) rig.yaw += head.was - head.yaw; head.there = true } head.was = head.yaw
    m.compose(head.at, head.turn, one).invert()
    for (const view of p.views) {
      const e = eyes[view.eye === 'right' ? 1 : 0]; const k = view.projectionMatrix; e.span = [(k[8] - 1) / k[0], (k[8] + 1) / k[0], (k[9] - 1) / k[5], (k[9] + 1) / k[5]]; e.port = layer.getViewport(view)
      e.view.multiplyMatrices(m, e.view.fromArray(view.transform.matrix)); e.seat.setFromMatrixPosition(e.view).multiplyScalar(METRE); e.view.setPosition(e.seat).invert()
      const [l, r, b, t1] = e.span; const n = NEAR; e.look.makePerspective(l * n, r * n, t1 * n, b * n, n, FAR)
    }
  }
  const NEAR = 0.05; const FAR = 3200; const ROOM = 0.09 // a little more than both eyes see is reckoned with, for what is close by
  // Once a frame, when home.js has said where your eyes are (cam.at) and how the ground lies there (cam.turn): from here on it is your head that counts.
  // Your block body is a doll with a large head and has its eyes low in it; in here you are somebody of 1.45 m, whose eyes are at 1.34 m
  const POSE = { stand: 1.34 * METRE - 1.55 * Measure.YOU, sit: 0.2, lie: 0, fly: 1 }; let posture = ''; let grown = POSE.stand; V.taller = () => 1 + grown / (1.55 * Measure.YOU)
  V.view = (c, me, cam, moves, who) => {
    const is = moves && !/shin/.test(who.pose) ? 'fly' : moves || /cab|drive|sail/.test(who.pose) && !/lift/.test(who.pose) || /sleep/.test(who.pose) ? 'lie' : /sit|floor|swing/.test(who.pose) ? 'sit' : 'stand'; if (is !== posture) { if (posture) V.dark(1); posture = is; grown = POSE[is] } // sitting down, getting up: in the dark, never a swoop
    if (rig.seen !== null) { const by = Math.atan2(Math.sin(me.yaw - rig.seen), Math.cos(me.yaw - rig.seen)); rig.yaw += by; if (Math.abs(by) < 0.4) rig.swung += by } // the world turned you: the car, the ground, a step of the stick
    else rig.yaw = me.yaw - head.yaw
    me.yaw = rig.yaw + head.yaw; me.pitch = head.pitch; rig.seen = me.yaw
    at.copy(Planet.bend(cam.at.clone())); at.addScaledVector(v.copy(UP).applyQuaternion(cam.turn), grown); if (!moves && at.distanceTo(rig.last) > 0.45) V.dark(1) // set down somewhere: not seen
    rig.last.copy(at); VrPanels.stand = cam.turn; turn.setFromAxisAngle(UP, rig.yaw).premultiply(cam.turn); v.copy(head.at).sub(head.zero || head.at).multiplyScalar(METRE).applyQuaternion(turn); c.position.copy(at).add(v); c.quaternion.copy(turn).multiply(head.turn); rig.lean = !moves && posture === 'stand' && Math.hypot(head.at.x - (head.zero || head.at).x, head.at.z - (head.zero || head.at).z) > 0.1; rig.eye.copy(c.position); rig.ground.copy(cam.turn); rig.who = who.pos; rig.rides = !!moves
    const s = [0, 1, 2, 3].map((i) => (i % 2 ? Math.max : Math.min)(eyes[0].span[i], eyes[1].span[i]) + (i % 2 ? ROOM : -ROOM)); c.near = NEAR; c.far = FAR; c.projectionMatrix.makePerspective(s[0] * NEAR, s[1] * NEAR, s[3] * NEAR, s[2] * NEAR, NEAR, FAR); c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    c.updateMatrixWorld(true); c.matrixWorldInverse.copy(c.matrixWorld).invert()
  }
  V.turn = (way) => { rig.yaw -= way * STEP; rig.seen = rig.seen === null ? null : rig.seen - way * STEP; if (V.me) V.me.yaw -= way * STEP; V.dark(0.55) }
  V.face = (yaw) => { const d = yaw - head.yaw - rig.yaw; rig.yaw += d; if (rig.seen !== null) rig.seen += d; if (V.me) V.me.yaw += d; V.dark(1) } // the world wants you to look there (out of the lift)

  // ----- the dark that keeps you well -----
  V.dark = (much) => { VrInk.shut = Math.max(VrInk.shut, much); rest = Math.max(rest, much > 0.9 ? 0.12 : 0) }; let rest = 0
  let swing = 0
  function calm (dt, me, moving) {
    if (rest > 0) rest -= dt; else VrInk.shut = Math.max(V.hold ? 1 : 0, VrInk.shut - dt / 0.28); if (V.hold) VrInk.shut = 1; else VrInk.shut = Math.max(VrInk.shut, rig.lean ? VrSafe.wall(dt, V.here(), rig.eye, rig.last, rig.who) : VrSafe.clear())
    swing += (Math.abs(rig.swung) / Math.max(dt, 0.004) - swing) * (1 - Math.exp(-dt * 6)); rig.swung = 0; const want = set.edge && (moving || swing > 0.3) ? 0.85 : 0; /* (what carries you turns you with it) */ VrInk.calm += (want - VrInk.calm) * (1 - Math.exp(-dt * (want ? 7 : 4)))
  }

  // ----- the pictures -----
  // Ink asks here first (ink.js). true: nothing goes to the window.
  Ink.elsewhere = (draw, what, eye, after) => {
    scene = what; camera = eye; if (!V.on) return false; if (!busy) return true // (kept from the window's own pictures: once you are in, the window may be covered and draw no more)
    before(renderer, eye); if (!V.hold) VrEyes.tick(performance.now(), V.here(), head, rig.eye, eye.quaternion, VrHands.walks, rig.rides); if (!V.hold) { Stereo.draw(draw, what, eye, eyes, points()); VrCast.gather(renderer, draw, what, eye) } VrInk.draw(renderer, draw, eye, eyes); VrPanels.draw(renderer, draw, eye, eyes, layer)
    after(draw, what, eye); return true
  }
  const points = () => Stereo.high / Math.max(1, renderer.domElement.height) * Math.tan(28 * Math.PI / 180) * 2 / (eyes[0].span[3] - eyes[0].span[2]) // snow and stars: as large as in the window
  let glass = null; let last = 0; let greet = 0; let first = true
  // Every material is made for both eyes before it is seen: those of the star you are on all at one go while it is still dark, the others (the
  // ground of another star, a shop just opened) beside the pictures, a few at a time. The driver works at them on threads of its own.
  const known = new Set(); let drill = null; let own = null; let spot = null; let stack = []; let jobs = []; let idle = 0
  const names = (o) => (o.geometry && o.material && !o.isLight ? [].concat(o.material).filter((k) => !(k.map && k.map.pending)).map((k) => [k, k.uuid + (o.isInstancedMesh ? 'i' : '') + (o.isSkinnedMesh ? 's' : '')]) : [])
  function apart (list, f, plain) { // plain: as the window draws it, for what is still drawn so in here: the big map takes a picture of the ground (globe_land.js)
    if (!own) { own = new THREE.Scene(); own.onBeforeRender = () => {}; own.autoUpdate = false; spot = new THREE.WebGLRenderTarget(1, 1); spot.texture.encoding = renderer.outputEncoding }
    own.fog = scene.fog; own.environment = scene.environment; own.children = list; const flat = plain ? () => {} : Stereo.alike(spot); renderer.setRenderTarget(spot); try { return f() } catch (e) { console.warn('VR: ' + e.message); return null } finally { renderer.setRenderTarget(null); flat(); own.children = [] }
  }
  const lamps = () => { const all = []; scene.traverseVisible((o) => { if (o.isLight) all.push(o) }); return all }
  const begin = (lights, o, k, plain) => apart([...lights, Object.create(o, { material: { value: k }, children: { value: [] } })], () => { const p = Stereo.early(() => renderer.compile(own, camera)); if (p) renderer.properties.get(k).outputEncoding = null; /* else three would take it for done, and go on with the window's */ return p }, plain) // → what is still being made, or null
  function touch (lights, o, plain) { // three corners of it, on a sheet of one dot
    const range = o.geometry.drawRange; const count = range.count; const seen = o.visible; const cull = o.frustumCulled; o.visible = true; o.frustumCulled = false; range.count = Math.min(count, 3); apart([...lights, o], () => Worlds.draw(own, camera), plain); range.count = count; o.visible = seen; o.frustumCulled = cull
  }
  function * everything () { // → true: nothing to do but wait
    const lights = lamps(); const list = new Map(); known.clear(); stack = []; jobs = []; const mine = Worlds.scene(V.here()); const stars = Worlds.root(); const take = (o) => { for (const [k, name] of names(o)) if (!known.has(name)) { known.add(name); if (!list.has(o)) list.set(o, []); list.get(o).push(k) } }
    for (const o of scene.children) if (o !== stars) o.traverseVisible(take); if (mine) mine.root.traverse(take)
    let all = []; for (const [o, ks] of list) { all.push({ o, of: ks.map((k) => begin(lights, o, k)) }); yield }
    while (all.length) { const left = []; for (const j of all) if (j.of.every((p) => !p || Stereo.made(p))) { touch(lights, j.o); yield } else left.push(j); const same = left.length === all.length; all = left; if (same) yield true }
  }
  V.making = () => V.on && jobs.length > 0
  function later (dt) {
    for (const j of jobs) if (Stereo.made(j.p)) { jobs.splice(jobs.indexOf(j), 1); touch(lamps(), j.o, j.plain); if (!j.plain && j.k.uniforms && j.k.uniforms.land) { const p = begin(lamps(), j.o, j.k, true); if (p) jobs.push({ ...j, p, plain: true }) } return }
    if (jobs.length > 3) return; if (!stack.length) { if ((idle += dt) < 1) return; idle = 0; stack = [scene] }
    for (let i = 0, n = 0; i < 300 && stack.length && n < 2; i++) { const o = stack.pop(); for (const c of o.children) stack.push(c); for (const [k, name] of names(o)) if (!known.has(name)) { known.add(name); n++; const p = begin(lamps(), o, k); if (p) jobs.push({ o, k, p }) } }
  }
  function sheet () { const k = V.scale; const w = Math.round(layer.framebufferWidth * k / 16) * 16; const h = Math.round(layer.framebufferHeight * k / 8) * 8; Stereo.size(w, h, V.looks); glass = VrInk.glass(renderer, layer.framebuffer, layer.framebufferWidth, layer.framebufferHeight) }
  V.glass = () => glass
  function frame (time, f) {
    if (!V.on) return; session.requestAnimationFrame(frame); const p = f.getViewerPose(space); if (!p || !p.views.length || session.visibilityState === 'hidden') return
    count++; const there = document.body.classList.contains('ready') && !!scene; if (first && there && (Worlds.whole(V.here()) || drill)) { if (!drill) drill = everything(); const till = performance.now() + 120; while (first && performance.now() < till) { const step = drill.next(); if (step.done) { first = false; drill = null } else if (step.value) break } } else if (!first && there) later(Math.min(0.1, (time - last) / 1000)); V.hold = first || !there; VrPanels.note(V.hold ? '正在铺开世界…' : time < greet ? (VrHands.kind === 'quest' ? '右摇杆转身 · 按下右摇杆摆正 · 左扳机 + 右摇杆上推 回到平面' : '右摇杆转身 · 按下右摇杆摆正 · LT + Menu 回到平面') : ''); if (V.hold) greet = time + 9000
    const t0 = performance.now(); const dt = Math.min(0.1, (time - last) / 1000); const gap = time - last; last = time; pose(p); sheet(); VrHands.tick(dt, session, f, space); calm(dt, V.me, VrHands.walks && !(V.still && V.still()))
    busy = true; try { if (scene) renderer.render(scene, camera) } finally { busy = false } if (V.on && !V.hold && scene) VrRound.tick(rig.rides ? '' : V.here(), rig.eye, tight); keep(gap, performance.now() - t0)
  }
  // Smooth comes first: when pictures come late again and again the sheet gets a little coarser, and finer again when there is time for it.
  const SCALES = [1, 0.9, 0.8, 0.7]; let step = 0; let seen = { n: 0, late: 0, t: 0, work: 0 }; let good = 0; let need = 6
  function keep (gap, work) {
    const S = V.stats; const due = 1000 / ((session && session.frameRate) || 72); seen.n++; seen.t += gap; seen.work += work; if (gap > due * 1.5) seen.late++; if (seen.t < 2000) return
    S.hz = seen.n / seen.t * 1000; S.late = seen.late / seen.n; S.work = seen.work / seen.n; S.scale = V.scale; seen = { n: 0, late: 0, t: 0, work: 0 }; tight = tight ? S.work > due * 0.5 : S.work > due * 0.68; if (V.fixed) return
    if (S.late > 0.12 && S.work < due * 0.9 && step < SCALES.length - 1) { step++; good = 0; need = Math.min(60, need * 2) } else if (S.late < 0.02) { if (++good > need && step > 0) { step--; good = 0 } } else good = 0; V.scale = SCALES[step] // (when it is the processor that is late a coarser sheet does not help)
  }

  // ----- in and out -----
  V.start = async () => { // to be called from a click or a button
    if (V.on || session) return; const r = V.renderer && V.renderer(); if (!r) throw new Error('no picture yet'); if (!Stereo.can(r)) throw new Error('this card cannot do it'); renderer = r; const gl = r.getContext()
    session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor'] })
    try { if (gl.makeXRCompatible) await gl.makeXRCompatible(); layer = new XRWebGLLayer(session, gl, { antialias: false, depth: false, stencil: false, alpha: false }); await session.updateRenderState({ baseLayer: layer, depthNear: NEAR, depthFar: FAR }); space = await session.requestReferenceSpace('local') } catch (e) { const s = session; session = null; await s.end().catch(() => {}); throw e }
    space.addEventListener('reset', V.centre); session.addEventListener('end', over); if (session.supportedFrameRates && session.updateTargetFrameRate) { const all = [...session.supportedFrameRates]; const f = all.includes(72) ? 72 : Math.min(...all); session.updateTargetFrameRate(f).catch(() => {}) } // 72 that never stumble are better than 90 that do
    head.zero = null; rig.seen = null; V.was = { dot: Ink.dotOf.x, pitch: V.me ? V.me.pitch : 0 }; Ink.dotOf.x = Ink.dotOf.y = 8.5; Stereo.begin(r); V.dark(1); VrPanels.start(r); first = true; drill = null; V.hold = true; V.on = true; document.body.classList.add('vr'); last = performance.now(); session.requestAnimationFrame(frame); greet = performance.now() + 9000; tell()
  }
  V.changed(() => { if (window.Manual && Manual.fresh) Manual.fresh() })
  function over () { V.on = V.hold = false; session = layer = space = null; Stereo.end(); VrInk.drop(); VrCast.stop(); VrPanels.stop(); VrEyes.stop(); Ink.dotOf.x = Ink.dotOf.y = V.was.dot; if (V.me) V.me.pitch = 0; VrInk.shut = VrInk.calm = 0; document.body.classList.remove('vr'); Drowse.touch(); tell() }
  V.stop = () => { if (session) session.end().catch(() => {}) }
  V.session = () => session; V.tight = () => tight
  return V
})()
