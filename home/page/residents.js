// The people who live in Tokyo and Kyoto, in the window: where each is (../residents.js says what they are at, stroll.js and
// train.js where that has them by now), and talking with one of them. Their words are over their head, yours are typed below;
// you need only stand by somebody and look at them: the line below is theirs then, and your voice goes to them. Who walks away has ended it. Bodies: resident_body.js, fetched when one comes near.
/* global Manner, Pad, THREE, Person, Planet, Walk, Stroll, Train, Shinkansen, Bullet, Stories, Talk, ResidentBody */
'use strict'
const Residents = (() => {
  const R = { all: {}, talk: null, beside: null }; let send = () => {}
  const $ = (tag, cls) => { const e = document.createElement(tag); e.className = cls; return e }
  const form = $('form', ''); form.id = 'with'; const name = $('span', ''); const words = $('input', ''); words.maxLength = 300; form.append(name, words); document.body.appendChild(form)
  let typed = 0; words.addEventListener('input', () => { const p = R.all[R.talk]; if (p && p.who && !p.who.act && performance.now() - (p.nods || 0) > 5000) { p.nods = performance.now(); if (Math.random() < 0.4) ResidentAlive.play(p.who, Math.random() < 0.8 ? '点头' : '歪头') } // they listen
    if (performance.now() - typed > 2000) { typed = performance.now(); send('resident_types') } }) // they do not go on talking while you write

  R.start = (socket) => {
    send = (kind, d) => socket.emit(kind, d)
    socket.on('residents', (list) => { const now = {}; for (const s of list) now[s.id] = true; for (const id in R.all) if (!now[id]) drop(R.all[id]); for (const s of list) state(s) })
    socket.on('resident', state)
    socket.on('resident_beside', (d) => { R.beside = d; bar() })
    socket.on('resident_talk', (d) => { if (!d) { end(); return } R.talk = d.id; R.beside = null; bar(d.name) })
    socket.on('resident_heard', ({ text }) => say(text)) // what you said aloud
    socket.on('resident_line', ({ id, text, you: at }) => { speak(id, text, 0); if (at && R.all[id]) R.all[id].look = performance.now() + 3200 + text.length * 170 }) // to one another
    socket.on('resident_voice', (d) => ResidentVoice.got(d)); Sound.aside = ResidentVoice.on
    socket.on('resident_act', ({ id, act, you: at }) => { const p = R.all[id]; if (!p || !p.who) return; ResidentAlive.play(p.who, act); if (at) p.look = performance.now() + 2600 })
    socket.on('resident_say', ({ id, text, act, end: last, voiced }) => { if (act && R.all[id] && R.all[id].who) { ResidentAlive.play(R.all[id].who, act); R.all[id].told = performance.now() } if (!text) { const p = R.all[id]; if (p) { p.waits = false; p.until = 0 } return } aloud(id, voiced, () => speak(id, text, last ? 0 : Infinity)); if (last) words.blur() })
    socket.on('resident_nod', ({ id, stage, text }) => { const p = R.all[id]; if (!p) return; p.nod = performance.now() + 2600; p.waves = stage > 1; if (text) speak(id, text, 0) })
  }
  const end = () => { const p = R.all[R.talk]; R.talk = null; bar(); if (p && p.until === Infinity) p.until = performance.now() + 1500 }
  const speak = (id, text, keep) => { const p = R.all[id]; if (!p) return; p.b.textContent = text; const clock = performance.now(); p.says = clock + 700 + text.length * 95; p.plan = Manner.words(text, (n) => !!ResidentAlive.ACTS[n]).map((q) => ({ ...q, due: clock + 150 + q.at * text.length * 95 })); if (p.told && clock - p.told < 9000) p.plan = p.plan.slice(1); p.told = 0; p.until = keep || performance.now() + 3200 + text.length * 170; p.waits = false }
  // Words that are spoken appear when the voice begins, or after a while without it
  let held = null; const release = () => { if (!held) return; const { show, timer } = held; held = null; clearTimeout(timer); show() }
  const aloud = (id, voiced, show) => { if (held) clearTimeout(held.timer); held = null; if (!voiced || !Sound.ctx) return show(); const p = R.all[id]; if (p && !p.waits) wait(id); held = { id, show, timer: setTimeout(release, 8000) } }
  ResidentVoice.began = (id) => { if (held && held.id === id) release() }
  const wait = (id) => { const p = R.all[id]; if (p) { Wait.think(p.b); p.until = Infinity; p.says = 0; p.waits = true } }
  const say = (text) => { const p = R.all[R.talk]; if (!text || !p || p.waits) return false; Talk.mine(text); send('resident_said', { text }); wait(R.talk); return true }; R.say = say
  form.addEventListener('submit', (e) => { e.preventDefault(); const text = words.value.trim(); if (!text) words.blur(); else if (say(text)) words.value = '' })
  const bye = () => { send('resident_bye'); end() }
  const bar = (called) => { // whose line it is: with nobody by you it is ATRI's (#talk)
    const on = !!(R.talk || R.beside); if (called || (R.beside && !R.talk)) name.textContent = called || R.beside.name; form.classList.toggle('on', on); document.body.classList.toggle('with', on); if (!on) { words.value = ''; words.blur() }
    words.placeholder = Pad.on ? 'LB 说话' : 'T 打字   V 说话'
  }
  const begin = () => { if (R.talk || !R.beside) return; R.talk = R.beside.id; R.beside = null; send('resident_begin', { id: R.talk }) }
  words.addEventListener('focus', begin)
  // without a keyboard: spoken instead of typed (ATRI writes it down: app/features/home.py), and a button to leave
  R.key = (code) => {
    if (!R.talk && (!R.beside || Talk.listening)) return false // she is listening already: that goes on to her
    if (code === 'KeyV') { begin(); Talk.emit('voice', { text: 'resident' }) } else if (code === 'KeyT' || code === 'Enter') { if (document.pointerLockElement) document.exitPointerLock(); words.focus() } else if (R.talk && (code === 'KeyF' || code === 'Escape')) bye(); else return false
    return true
  }
  R.listening = (on) => form.classList.toggle('hot', on)
  for (const kind of ['keydown', 'keyup', 'keypress']) words.addEventListener(kind, (e) => { e.stopPropagation(); if (kind === 'keydown' && e.code === 'Escape') { e.preventDefault(); words.blur() } })
  R.typing = () => document.activeElement === words

  function state (s) { const p = R.all[s.id] = R.all[s.id] || { id: s.id, b: document.body.appendChild($('div', 'soft bubble')), until: 0, says: 0 }; p.model = s.model; if (p.s && p.s.outfit !== s.outfit) leave(p); p.was = p.s; p.s = s; p.deep = undefined; p.since = performance.now(); if (R.talk === s.id) name.textContent = s.name }
  function drop (p) { leave(p); p.b.remove(); delete R.all[p.id] }
  function leave (p) { if (!p.who) return; if (p.who.group.parent) p.who.group.parent.remove(p.who.group); if (p.who.close) p.who.close(); p.who = null }

  // how deep the floor is under the spot somebody sits on: before the seat, else somewhere round it (../bake.js)
  const deep = (s) => {
    const o = Planet.of(s.x); if (!Walk.data[o.key]) return 0; const f = (x, z) => { const q = Walk.on(o, [s.x - o.mid[0], s.z - o.mid[1], s.yaw || 0], [x, 0, z]); return s.y - Walk.high(Walk.at(o, Walk.way(o, q.x, q.z))) }; const fits = (d) => d > 0.14 && d < 0.8
    const front = [-0.3, -0.45, -0.6].map((z) => f(0, z)).filter(fits); if (front.length) return Math.min(...front)
    for (const r of [0.6, 0.9, 1.2, 1.5]) for (let i = 0; i < 12; i++) { const d = f(Math.sin(i * Math.PI / 6) * r, -Math.cos(i * Math.PI / 6) * r); if (fits(d)) return d } return 0
  }
  // [floor, back, feet drawn back] of the seat: in the trains it is known
  const under = (p) => { const s = p.s; if (s.kind === 'ride') return s.line === 'bullet' ? [0.24, 0.15] : s.line === 'whale' ? [Whale.floor, 0.2] : [0.27, 0.21, true]; if (!/^sit/.test(s.pose || '')) return []; if (p.deep === undefined) p.deep = deep(s); return [p.deep] }

  const at = (p, now) => {
    const s = p.s; if (s.kind === 'walk') { const q = Stroll.at(s.leg, now); return { x: q.x, y: q.y, z: q.z, yaw: q.yaw, pace: q.there ? 0 : s.leg.pace } }
    if (s.line === 'bullet') { const q = Shinkansen.sits(now, s.train, s.car, s.seat); return { ...q.pos, yaw: q.yaw, pace: 0, pose: `sit+cab0+shin${Shinkansen.code(s.train, s.car, s.seat)}`, world: q.world } }
    if (s.line === 'whale') { const q = Whale.rider(s.seat, s.of); return q && { ...q, yaw: 0, pace: 0, pose: 'sit', sky: true } } // null: it is not in the air here
    if (s.kind === 'ride') { const q = Train.sits(now, s.train, s.car, s.seat); return { ...q.pos, yaw: q.yaw, pace: 0, pose: 'sit' } }
    const on = !s.secs || ((now - s.t0) / 1000) % (s.secs + 7) < s.secs // what takes a moment is done now and then, with a pause
    return { x: s.x, y: s.y, z: s.z, yaw: s.yaw, pace: 0, pose: on ? s.pose : '', item: on ? s.item : '' }
  }
  // for the map (globe.js): everybody on this planet, wherever they are, at home too (the user wants to find them at any time), and what they are at
  const told = (p) => { const s = p.s; const o = Planet.get(s.star); return `${s.line === 'whale' ? '天上' : o ? o.name : ''} · ${s.doing || ''}` }
  R.about = (o, now = Date.now()) => Object.values(R.all).flatMap((p) => {
    const s = p.s; if (!s) return []; const q = s.kind === 'in' ? s.door : at(p, now); if (!q || q.world || q.sky || !(q.x < 5000) || Planet.of(q.x) !== o) return []
    return [{ id: p.id, name: s.named ? s.name : '', told: told(p), x: q.x, z: q.z, does: p.waits || performance.now() < p.says || R.talk === p.id ? 'talks' : s.kind === 'ride' ? 'rides' : q.pace ? 'walks' : 'stays' }]
  })
  R.crew = () => Object.values(R.all).filter((p) => p.s).map((p) => ({ id: p.id, name: p.s.named ? p.s.name : '', told: told(p) })) // all of them, on whatever planet
  // for her_eyes.js: from where, and which way, one of them looks now; null while at home
  R.eyes = (id) => { const p = R.all[id]; if (!p || p.s.kind === 'in' || /sleep/.test(p.s.pose || '')) return null; const q = at(p, Date.now()); if (!q || q.sky) return null; return { lives: true, placed: true, pos: new THREE.Vector3(q.x, q.y, q.z), yaw: q.yaw || 0, pose: q.pose || '', size: 1, group: p.who ? p.who.group : {} } }
  // These pictures go to a model on the net: whose maker has not said that this is allowed (`needs`: a bought body) is not in them. → puts them back
  R.unseen = () => { const l = Object.values(R.all).filter((p) => p.who && p.s.private && p.who.group.visible).map((p) => p.who.group); for (const g of l) g.visible = false; return () => { for (const g of l) g.visible = true } }
  // … and who that is, with where they stand, to be said in words instead
  R.kept = () => Object.values(R.all).filter((p) => p.who && p.s.private && p.who.group.visible && p.who.placed).map((p) => [p.id, p.who.pos])
  const spot = new THREE.Vector3()
  // a camera that has got into somebody sees through them, as with the passers-by
  const line = new THREE.Line3(); const close = new THREE.Vector3()
  const inside = (camera, q) => { Planet.bend(line.start.set(q.x, q.y, q.z)); Planet.bend(line.end.set(q.x, q.y + 1.6, q.z)); return line.closestPointToPoint(camera.position, true, close).distanceTo(camera.position) < 0.55 }
  // in the bullet train: seen from the seats of the same train, and from outside through its windows
  const bullet = (q, p, viewer, camera) => { const m = /shin(\d+)/.exec((viewer && viewer.pose) || ''); if (m) return Math.floor(m[1] / 36) === p.s.train ? 0 : Infinity; return camera ? spot.set(...q.world).add(seat.set(Planet.SKY, 0, 0)).distanceTo(camera.position) : Infinity }
  const seat = new THREE.Vector3()
  // Somebody has a body only while one can see them: over the horizon of this small ball they are nothing but where they are and what they do
  // (../residents.js goes on with that). From the street that is some two dozen blocks, from a roof or the expressway more.
  const R0 = 62; const sight = (camera, o) => { const v = spot.set(...o.space); const high = camera ? Math.max(0, camera.position.distanceTo(v) - o.r - 1) : 0; return Math.min(46, 13.5 + R0 * Math.acos(R0 / (R0 + high))) }
  const body = (p, yaw) => { p.who = new Person(); p.who.size = 0.72; const w = p.who; p.here = ResidentBody.wear(w, p.model, p.s.outfit); if (stage) stage.add(w.group); w.yaw = yaw } // (size: how their steps go with their pace)
  // One of them takes a picture far away from you: whoever is near them there has a body for as long as that takes. → when all of them are there
  let stage = null; let guest = null; R.call = (id, pos) => { if (!stage) return Promise.resolve(); const o = Planet.of(pos.x); guest = { id, pos, until: performance.now() + 4000 }; const all = []; for (const p of Object.values(R.all)) { if (p.id === id || p.s.kind === 'in') continue; const q = at(p, Date.now()); if (!q || q.sky || q.world || Planet.of(q.x) !== o || Walk.apart(o, pos, q) > 14) continue; if (!p.who) body(p, q.yaw || 0); if (p.here && p.here.then) all.push(p.here) } return Promise.race([Promise.all(all), new Promise((resolve) => setTimeout(resolve, 2500))]).catch(() => {}) }
  R.tick = (scene, t, dt, here, viewer, you, camera) => {
    const d = new Date(); const hour = d.getHours() + d.getMinutes() / 60
    stage = scene; const now = Date.now(); const clock = performance.now(); const o = Planet.get(here); const SEE = sight(camera, o); const DONE = SEE + 6; if (guest && clock > guest.until) guest = null
    for (const p of Object.values(R.all)) {
      const q = p.s.kind === 'in' ? null : at(p, now); let far = q && q.sky ? camera ? spot.set(q.x - Planet.SKY, q.y, q.z).distanceTo(camera.position) * 0.35 : Infinity : q && q.world ? bullet(q, p, viewer, camera) : q && viewer && viewer.pos.x < 5000 && Planet.of(q.x).key === here ? Walk.apart(o, viewer.pos, q) : Infinity
      if (guest && guest.id !== p.id && q && !q.world && !q.sky && Planet.of(q.x) === Planet.of(guest.pos.x) && Walk.apart(Planet.of(q.x), guest.pos, q) < 14) far = Math.min(far, SEE - 1)
      if (far > DONE) { leave(p); p.b.style.opacity = 0; continue }
      if (!p.who) { if (far > SEE) continue; body(p, q.yaw || 0) }
      if (ResidentVoice.who === p.id) { ResidentVoice.tick(far, p.who && p.who.placed ? p.who.pos : null); if (ResidentVoice.speaks(p.id)) { p.says = Math.max(p.says || 0, clock + 150); if (p.until !== Infinity) p.until = Math.max(p.until || 0, clock + 1200) } else if (p.says > clock + 200) p.says = clock }
      const w = p.who; w.group.visible = far < SEE && !(camera && inside(camera, q)); if (!w.group.visible) continue
      // sitting down and getting up: over there within half a second
      const k = Math.min(1, (clock - p.since) / 450); if (k < 1 && p.was && w.placed && p.s.kind !== 'ride' && w.pos.distanceTo(spot.set(q.x, q.y, q.z)) < 3) w.pos.lerp(spot, 1 - Math.exp(-dt * 9)); else w.pos.set(q.x, q.y, q.z)
      if (q.sky) w.riding = { pos: w.pos.clone(), turn: q.turn }; else if (!q.world && w.riding) w.riding = null; w.to.copy(w.pos); w.placed = true; w.pace = q.pace; w.pose = q.pose || ''; w.hold(q.item || ResidentAlive.item(w)); w.pitch = 0
      const eye = you && (R.talk === p.id || (R.beside && R.beside.id === p.id) || clock < (p.nod || 0) || clock < (p.look || 0)); const real = window.VrEyes && VrEyes.place; const to = eye ? Walk.toward(o, q, real || you.pos) : 0; const off = eye ? Math.atan2(Math.sin(to - w.yaw), Math.cos(to - w.yaw)) : 0
      if (R.talk === p.id && !/sit|floor/.test(w.pose)) { w.toYaw = to; w.pose = clock < p.says ? 'talk' : ''; w.hold('') } else { if (q.yaw !== null) w.toYaw = q.yaw; if (clock < p.says && !w.pose && !q.pace) w.pose = 'talk' }
      if (clock < (p.nod || 0) && p.waves && !w.pose && !q.pace) w.pose = 'wave'
      const by = !eye && you && Planet.of(you.pos.x).key === here && Math.abs(you.pos.y - q.y) < 2 && !q.world && !q.sky ? Walk.apart(o, you.pos, q) : Infinity; const turn = by < 6 ? Walk.toward(o, q, you.pos) - w.yaw : 0
      // how they are just now (manner.js), and what goes with the words they are saying
      const f = p.s.feel || {}; const close = Math.min(1, (p.s.stage || 0) / 3); const shy = Math.max(0, 1 - (f.social === undefined ? 0.5 : f.social)) * (1 - 0.6 * close); const mood = Manner.mood(p.s.mood); const night = hour < 6 || hour > 19 ? 1 : 0
      const how = { ...mood, ...f, close, shy: Math.min(1, shy + (mood.shy || 0)), friend: close > 0.5 ? close : 0, near: by < 5 || eye ? 1 : 0, out: f.home ? 0 : 1, home: f.home ? 1 : 0, night, cold: !f.home && /snow|rain/.test(Weather.at(Date.now()).kind) ? 1 : 0 }; w.tired = f.tired || 0; w.resting = mood.sad ? 'sad' : mood.cross ? 'sulk' : mood.shy ? 'shy' : mood.glad ? 'glad' : ''
      while (p.plan && p.plan.length && clock >= p.plan[0].due) { const q = p.plan.shift(); if (clock - q.due > 1500) continue; if (!w.act && !q.pace && !((ResidentAlive.ACTS[q.act] || {}).hands && w.item)) ResidentAlive.play(w, q.act); if (q.face) w.shows = { look: q.face, till: t + 1 + 2 * Math.random() } }
      const aside = eye ? Manner.eyes(w.eyes || (w.eyes = {}), t, p.waits ? 'think' : clock < p.says ? 'speak' : 'listen', how) : null
      const alive = ResidentAlive.tick(w, t, { acts: p.s.acts, habits: p.s.habits, now: how, you: by < 6 ? [by, Math.atan2(Math.sin(turn), Math.cos(turn))] : null, busy: !!eye || clock < p.says, walking: q.pace > 0 })
      const ease = 1 - Math.exp(-dt * 5); w.lift = (w.lift || 0) + ((alive ? alive[1] : (aside ? aside[1] : 0) + (real && eye ? VrEyes.up(w, Walk.apart(o, q, you.pos)) : 0)) - (w.lift || 0)) * ease; w.glance = (w.glance || 0) + (Math.max(-1.1, Math.min(1.1, alive ? alive[0] : off + (aside ? aside[0] : 0))) - (w.glance || 0)) * ease; w.talking = clock < p.says; w.glad = clock < (p.nod || 0) && p.waves
      if (q.world) Bullet.hold([w]); [w.floor, w.behind, w.tuck] = under(p); w.update(dt, t); w.settle()
      const hears = clock < p.until && far < 11; p.b.style.opacity = hears ? 1 : 0; if (hears) Stories.over(p.b, spot.set(w.pos.x, w.pos.y + (/sit/.test(w.pose) ? 1.42 : /floor/.test(w.pose) ? 1.2 : 1.98), w.pos.z))
    }
  }
  return R
})()
window.Residents = Residents
