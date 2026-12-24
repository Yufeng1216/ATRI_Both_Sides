// The people who live in Tokyo and Kyoto, in the window: where each is (../residents.js says what they are at, stroll.js and
// train.js where that has them by now), and talking with one of them. Their words are over their head, yours are typed below;
// who walks away, or presses Esc, has ended it. Bodies: resident_body.js, fetched when one comes near.
/* global Pad, THREE, Person, Planet, Walk, Stroll, Train, Stories, Talk, ResidentBody */
'use strict'
const Residents = (() => {
  const R = { all: {}, talk: null }; const SEE = 46; const DONE = 58; let send = () => {}
  const $ = (tag, cls) => { const e = document.createElement(tag); e.className = cls; return e }
  const form = $('form', ''); form.id = 'with'; const name = $('span', ''); const words = $('input', ''); words.maxLength = 300; form.append(name, words); document.body.appendChild(form)

  R.start = (socket) => {
    send = (kind, d) => socket.emit(kind, d)
    socket.on('residents', (list) => { const now = {}; for (const s of list) now[s.id] = true; for (const id in R.all) if (!now[id]) drop(R.all[id]); for (const s of list) state(s) })
    socket.on('resident', state)
    socket.on('resident_talk', (d) => { if (!d) { end(); return } const anew = !R.talk; R.talk = d.id; name.textContent = d.name; if (!anew) return; form.classList.add('on'); document.body.classList.add('with'); words.value = ''; words.placeholder = Pad.on ? 'LB 说话，B 离开' : ''; if (!Pad.on) { if (document.pointerLockElement) document.exitPointerLock(); words.focus() } wait(d.id) })
    socket.on('resident_heard', ({ text }) => say(text)) // what you said aloud
    socket.on('resident_line', ({ id, text }) => speak(id, text, 0)) // to one another
    socket.on('resident_say', ({ id, text, end: last }) => { if (!text) { const p = R.all[id]; if (p) { p.waits = false; p.until = 0 } return } speak(id, text, last ? 0 : Infinity); if (last) { form.classList.remove('on'); words.blur() } })
    socket.on('resident_nod', ({ id, stage, text }) => { const p = R.all[id]; if (!p) return; p.nod = performance.now() + 2600; p.waves = stage > 1; if (text) speak(id, text, 0) })
  }
  const end = () => { const p = R.all[R.talk]; R.talk = null; form.classList.remove('on'); document.body.classList.remove('with'); words.blur(); if (p && p.until === Infinity) p.until = performance.now() + 1500 }
  const speak = (id, text, keep) => { const p = R.all[id]; if (!p) return; p.b.textContent = text; p.says = performance.now() + 700 + text.length * 95; p.until = keep || performance.now() + 3200 + text.length * 170; p.waits = false }
  const wait = (id) => { const p = R.all[id]; if (p) { p.b.textContent = '…'; p.until = Infinity; p.says = 0; p.waits = true } }
  const say = (text) => { const p = R.all[R.talk]; if (!text || !p || p.waits) return false; Talk.mine(text); send('resident_said', { text }); wait(R.talk); return true }
  form.addEventListener('submit', (e) => { e.preventDefault(); if (say(words.value.trim())) words.value = '' })
  const bye = () => { send('resident_bye'); end() }
  // without a keyboard: spoken instead of typed (the pet writes it down: app/features/home.py), and a button to leave
  R.key = (code) => { if (!R.talk) return false; if (code === 'KeyV') Talk.emit('voice', { text: 'resident' }); else if (code === 'KeyF' || code === 'Escape') bye(); else return false; return true }
  R.listening = (on) => form.classList.toggle('hot', on)
  for (const kind of ['keydown', 'keyup', 'keypress']) words.addEventListener(kind, (e) => { e.stopPropagation(); if (kind === 'keydown' && e.code === 'Escape') { e.preventDefault(); bye() } })
  R.typing = () => document.activeElement === words

  function state (s) { const p = R.all[s.id] = R.all[s.id] || { id: s.id, b: document.body.appendChild($('div', 'soft bubble')), until: 0, says: 0 }; p.model = s.model; if (p.s && p.s.outfit !== s.outfit) leave(p); p.was = p.s; p.s = s; p.since = performance.now(); if (R.talk === s.id) name.textContent = s.name }
  function drop (p) { leave(p); p.b.remove(); delete R.all[p.id] }
  function leave (p) { if (!p.who) return; if (p.who.group.parent) p.who.group.parent.remove(p.who.group); if (p.who.close) p.who.close(); p.who = null }

  const at = (p, now) => {
    const s = p.s; if (s.kind === 'walk') { const q = Stroll.at(s.leg, now); return { x: q.x, y: q.y, z: q.z, yaw: q.yaw, pace: q.there ? 0 : s.leg.pace } }
    if (s.kind === 'ride') { const q = Train.sits(now, s.train, s.car, s.seat); return { ...q.pos, yaw: q.yaw, pace: 0, pose: 'sit' } }
    const on = !s.secs || ((now - s.t0) / 1000) % (s.secs + 7) < s.secs // what takes a moment is done now and then, with a pause
    return { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pace: 0, pose: on ? s.pose : '', item: on ? s.item : '' }
  }
  // for her_eyes.js: from where, and which way, one of them looks now; null while at home
  R.eyes = (id) => { const p = R.all[id]; if (!p || p.s.kind === 'in' || /sleep/.test(p.s.pose || '')) return null; const q = at(p, Date.now()); return { lives: true, placed: true, pos: new THREE.Vector3(q.x, q.y, q.z), yaw: q.yaw || 0, pose: q.pose || '', size: 1, group: p.who ? p.who.group : {} } }
  const spot = new THREE.Vector3()
  // a camera that has got into somebody sees through them, as with the passers-by
  const line = new THREE.Line3(); const close = new THREE.Vector3()
  const inside = (camera, q) => { Planet.bend(line.start.set(q.x, q.y, q.z)); Planet.bend(line.end.set(q.x, q.y + 1.6, q.z)); return line.closestPointToPoint(camera.position, true, close).distanceTo(camera.position) < 0.55 }
  R.tick = (scene, t, dt, here, viewer, you, camera) => {
    const now = Date.now(); const clock = performance.now(); const o = Planet.get(here)
    for (const p of Object.values(R.all)) {
      const q = p.s.kind === 'in' ? null : at(p, now); const far = q && viewer && viewer.pos.x < 5000 && Planet.of(q.x).key === here ? Walk.apart(o, viewer.pos, q) : Infinity
      if (far > DONE) { leave(p); p.b.style.opacity = 0; continue }
      if (!p.who) { if (far > SEE) continue; p.who = new Person(); p.who.size = 0.74; ResidentBody.wear(p.who, p.model, p.s.outfit); scene.add(p.who.group); p.who.yaw = q.yaw || 0 } // (size: how their steps go with their pace)
      const w = p.who; w.group.visible = far < SEE && !(camera && inside(camera, q)); if (!w.group.visible) continue
      // sitting down and getting up: over there within half a second
      const k = Math.min(1, (clock - p.since) / 450); if (k < 1 && p.was && w.placed && p.s.kind !== 'ride' && w.pos.distanceTo(spot.set(q.x, q.y, q.z)) < 3) w.pos.lerp(spot, 1 - Math.exp(-dt * 9)); else w.pos.set(q.x, q.y, q.z)
      w.to.copy(w.pos); w.placed = true; w.pace = q.pace; w.pose = q.pose || ''; w.hold(q.item || ''); w.pitch = 0
      const eye = you && (R.talk === p.id || clock < (p.nod || 0)); const to = eye ? Walk.toward(o, q, you.pos) : 0; const off = eye ? Math.atan2(Math.sin(to - w.yaw), Math.cos(to - w.yaw)) : 0
      if (R.talk === p.id && !/sit|floor/.test(w.pose)) { w.toYaw = to; w.pose = clock < p.says ? 'talk' : ''; w.hold('') } else { if (q.yaw !== null) w.toYaw = q.yaw; if (clock < p.says && !w.pose && !q.pace) w.pose = 'talk' }
      if (clock < (p.nod || 0) && p.waves && !w.pose && !q.pace) w.pose = 'wave'
      w.glance = (w.glance || 0) + (Math.max(-1, Math.min(1, off)) - (w.glance || 0)) * (1 - Math.exp(-dt * 5)); w.talking = clock < p.says; w.glad = clock < (p.nod || 0) && p.waves
      w.update(dt, t); w.settle()
      const hears = clock < p.until && far < 11; p.b.style.opacity = hears ? 1 : 0; if (hears) Stories.over(p.b, spot.set(w.pos.x, w.pos.y + (/sit/.test(w.pose) ? 1.42 : /floor/.test(w.pose) ? 1.2 : 1.98), w.pos.z))
    }
  }
  return R
})()
window.Residents = Residents
