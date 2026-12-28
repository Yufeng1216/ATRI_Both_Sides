// Words and pages inside the headset: what somebody says hangs over their head, hints and what you said stand low before you and come along when
// you look elsewhere, the book of keys and the map stand still before you while they are open. They are drawn straight onto the glass, after
// the ink, so that writing is as sharp as it can be. The pictures of them are made by vr_paint.js, only when something has changed.
/* global THREE, Vr, VrPaint, VrHands, VrDesk, Computer, Residents, Talk, Planet */
'use strict'
window.VrPanels = (() => {
  const P = {}; const $ = (id) => document.getElementById(id); const DOT = 0.00175 // how large one dot of the page is, for somebody one block away: 17 of them, a line of writing, are 1.7 degrees
  let scene = null; let group = null; let watch = null; const all = new Map(); let heads = new Map(); let note = ''; let follow = null; const lens = new THREE.Camera()
  const flat = () => new THREE.PlaneGeometry(1, 1)
  function panel (key, el, more = {}) {
    let p = all.get(key); if (p) return p; const canvas = document.createElement('canvas'); canvas.width = canvas.height = 2; const map = new THREE.CanvasTexture(canvas); map.generateMipmaps = false; map.minFilter = THREE.LinearFilter
    const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, opacity: 0 }); material.defines = { STRAIGHT: '' }; const mesh = new THREE.Mesh(flat(), material); mesh.frustumCulled = false; mesh.visible = false; mesh.matrixAutoUpdate = false; group.add(mesh)
    p = { key, el, canvas, map, mesh, material, dirty: true, changed: performance.now(), size: null, seen: 0, ...more }; all.set(key, p); if (el) watch.observe(el, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style'] }); return p
  }
  const paint = (p) => { p.dirty = false; p.drawn = performance.now(); p.size = p.words !== undefined ? VrPaint.words(p.canvas, p.words) : VrPaint.draw(p.canvas, p.el, p.fine || 2, p); if (p.map.image !== p.canvas || p.w !== p.canvas.width || p.h !== p.canvas.height) { p.map.dispose(); p.w = p.canvas.width; p.h = p.canvas.height } p.map.needsUpdate = true }

  P.start = () => {
    if (!scene) { scene = new THREE.Scene(); scene.onBeforeRender = () => {}; group = new THREE.Group(); scene.add(group) }
    watch = new MutationObserver((list) => { for (const m of list) for (const p of all.values()) if (p.el && (p.el === m.target ? !(m.attributeName === 'style' && p.head) : p.el.contains(m.target))) { p.dirty = true; p.changed = performance.now() } }); follow = null
  }
  P.stop = () => { plain(); VrDesk.stop(); if (watch) watch.disconnect(); for (const p of all.values()) { group.remove(p.mesh); p.mesh.geometry.dispose(); p.map.dispose(); p.material.dispose() } all.clear(); heads.clear() }
  P.at = (el, where) => { if (el.style.opacity !== '0' && el.style.opacity !== '') heads.set(el, where) } // home.js: over somebody's head
  P.note = (text) => { note = text || '' } // one line before you, while a world is being put up

  // the book of keys as it is in here: the right stick turns you, and Quest's own controllers have other names for some of the buttons
  const HERE = { 看四周: '转身', '第一 / 第三人称': '摆正' }; const GONE = ['视角 放大 / 缩小', '去用别的窗口', '回到这里']; const QUEST = { LB: '左握把', RB: '右握把', Menu: '右摇杆上推', View: '右摇杆下拉' }; let undo = []
  function plain () { for (const f of undo) f(); undo = [] }
  function words () { plain(); const say = (e, t) => { const was = e.textContent; e.textContent = t; undo.push(() => { e.textContent = was }) }; for (const row of document.querySelectorAll('#manual section.move .row')) { const b = row.querySelector('b'); if (HERE[b.textContent]) say(b, HERE[b.textContent]); else if (GONE.includes(b.textContent)) { row.style.display = 'none'; undo.push(() => { row.style.display = '' }) } } if (VrHands.kind === 'quest') for (const k of document.querySelectorAll('#manual .p kbd')) if (QUEST[k.textContent]) say(k, QUEST[k.textContent]) }

  const q = new THREE.Quaternion(); const v = new THREE.Vector3(); const eye = new THREE.Vector3(); const m = new THREE.Matrix4(); const up = new THREE.Vector3(); const s = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0)
  function put (p, where, turn, size) { p.want = 1; p.mesh.matrix.compose(where, turn, s.set(p.size[0] * size, p.size[1] * size, 1)); p.mesh.matrixWorldNeedsUpdate = true }
  // how the map lies just now, by some of its places and the ring round the one picked: while it is turned it is painted often, else four times a second (a painting takes 10 ms)
  const turned = (map) => { const all = map.getElementsByClassName('mark'); let s = map.style.width; for (let i = 0; i < all.length; i += 5) s += all[i].style.transform; const ring = map.getElementsByClassName('ring')[0]; return ring ? s + ring.style.cssText : s }
  // beside the map, turned towards you: who lives here, where they are and what they are at (globe.js). Painted only when a line of it changes. The two of them stand round your middle
  const ASIDE = 0.21
  function crew (before, yaw) {
    const list = document.querySelector('#globe .crew'); if (!list) return; stay('crew', yaw); const p = panel('crew', list, { slow: 250 }); const [w, h] = p.size || [1, 1]; const size = Math.min(DOT, 1 / h) // as large as it was painted: to ask the page at every picture is dear
    before(p, 0, 2.2, yaw - Math.atan(0.5) - 0.03 - Math.atan(w * size / 2), size)
  }
  function lay (dt, middle) {
    for (const p of all.values()) p.want = 0; eye.copy(middle.position); const ground = P.stand || q.identity(); up.copy(UP).applyQuaternion(ground)
    // over heads
    const afar = []; for (const [el, where] of heads) { const p = panel(el, el, { head: true, fine: 3 }); const far = v.copy(where).sub(eye).length(); if (far > 40) { afar.push(p); continue } if (p.dirty) paint(p); if (!p.size) continue; m.lookAt(eye, where, up); q.setFromRotationMatrix(m); put(p, v.copy(where).addScaledVector(up, p.size[1] * DOT * Math.min(9, Math.max(0.8, far)) / 2), q, DOT * Math.min(9, Math.max(0.8, far))); p.mesh.renderOrder = 100 - far } heads.clear()
    // before you: they come along once you have looked away from them
    const yaw = Vr.rig.yaw + Vr.head.yaw; if (follow === null) follow = yaw; const off = Math.atan2(Math.sin(yaw - follow), Math.cos(yaw - follow)); if (Math.abs(off) > 0.42) P.goes = true; if (P.goes) { follow += off * (1 - Math.exp(-dt * 5)); if (Math.abs(off) < 0.05) P.goes = false }
    const before = (p, high, far, yawAt, size = DOT) => { const now = performance.now(); if (p.slow && now - (p.changed || 0) < 900) p.dirty = true; /* things slide and fade in on the page */ if (p.dirty && now - (p.drawn || 0) > (p.slow || 0)) paint(p); if (!p.size) return; const turn = new THREE.Quaternion().setFromAxisAngle(UP, yawAt).premultiply(ground); const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), high); turn.multiply(tilt); put(p, new THREE.Vector3(0, 0, -far).applyQuaternion(turn).add(eye), turn, size * far) }
    const told = (key, text) => { const p = panel(key, null, { words: text }); if (p.words !== text) { p.words = text; p.dirty = true } return p }
    const shows = (e) => e && e.style.opacity !== '0' && e.style.opacity !== '' && !!e.textContent; const book = $('manual') && $('manual').classList.contains('on'); const map = document.body.classList.contains('map'); const page = book || map
    for (const p of afar) if (!page) before(p, 0.2, 2, follow) // from another planet
    if (!page && !Computer.held && shows($('held'))) before(panel('held', $('held'), { fine: 3 }), -0.4, 2, follow); if (!page && shows($('mine'))) before(panel('mine', $('mine'), { fine: 3 }), -0.32, 2, follow)
    const name = (k) => (VrHands.kind === 'quest' ? QUEST[k] : k); const withYou = !Computer.held && $('with') && $('with').classList.contains('on') ? $('with') : null; const box = withYou || $('talk'); const typed = box && box.querySelector('input') ? box.querySelector('input').value : ''
    const line = typed || (Talk.calling ? `通话中 · ${name('RB')} 挂断` : $('mic').classList.contains('on') ? '在听你说……' : withYou ? `${withYou.querySelector('span').textContent} · ${name('LB')} 说话${Residents.talk ? ' · B 离开' : ''}` /* (only by them: there is nothing to leave yet) */ : '')
    if (line && !page) before(told('talk', line), -0.5, 2, follow, DOT * 0.8)
    const letter = $('letter'); if (letter && letter.style.display === 'block') before(panel('letter', letter), -0.04, 2, stay('letter', yaw)); else stays.letter = undefined
    if (book) { if (stays.book === undefined) words(); const e = document.querySelector('#manual .whole') || $('manual'); before(panel('book', e, { plate: '#1d2350f2', room: 26, slow: 140 }), 0, 2.4, stay('book', yaw), Math.min(DOT, 1.3 / e.getBoundingClientRect().width)) } else stays.book = undefined
    if (map && $('globe')) { const p = panel('map', $('globe'), { room: 60, plate: '#1d2350b8', round: true, less: 'crew' }); const now = turned($('globe')); if (now !== p.lies) { p.lies = now; p.moved = performance.now() } p.slow = performance.now() - p.moved < 300 ? 45 : 250; p.changed = 0; p.dirty = true; const mid = stay('map', yaw); before(p, 0, 2.2, mid + ASIDE, 1 / Math.max(300, p.size ? p.size[0] - 120 : 0)); crew(before, mid + ASIDE) } else stays.map = stays.crew = undefined
    const desk = VrDesk.lay(group, eye, ground, yaw, dt); if (desk) before(told('desk', desk), -0.6, 1.9, follow, DOT * 0.62)
    if (note) before(told('note', note), -0.05, 2, follow)
    for (const p of all.values()) { p.material.opacity += ((p.want || 0) - p.material.opacity) * (1 - Math.exp(-dt * 12)); p.mesh.visible = p.material.opacity > 0.02 && !!p.size }
  }
  const stays = {}; const fresh = (key) => { const p = all.get(key); if (p) p.changed = performance.now() }; const stay = (key, yaw) => (stays[key] === undefined ? (fresh(key), stays[key] = yaw) : stays[key]) // where you looked when it was opened

  let last = 0
  P.draw = (renderer, draw, middle, eyes) => {
    const now = performance.now(); lay(Math.min(0.1, (now - last) / 1000), middle); last = now; if (!group.children.some((o) => o.visible)) return
    const out = Vr.glass(); const clear = renderer.autoClear; renderer.autoClear = false; group.updateMatrixWorld(true)
    eyes.forEach((e) => { lens.projectionMatrix.copy(e.look); lens.projectionMatrixInverse.copy(e.look).invert(); lens.matrixAutoUpdate = false; lens.matrix.multiplyMatrices(middle.matrixWorld, m.copy(e.view).invert()); lens.matrixWorld.copy(lens.matrix); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); out.viewport.set(e.port.x, e.port.y, e.port.width, e.port.height); out.scissor.copy(out.viewport); renderer.setRenderTarget(out); draw(scene, lens) }); renderer.setRenderTarget(null); renderer.autoClear = clear
  }
  P.all = all
  return P
})()
