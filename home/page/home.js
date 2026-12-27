// The window onto her planet. prismarine-viewer (index.js) draws the animals; this
// puts everything together: our block pictures, the people, the camera, and you, when you come
// in yourself. planet.js wraps the world round a ball, sky.js is what is outside it, props.js
// her things, talk.js the talking.
/* global Redress, Season, Thunder, Drowse, Gestures, Bullet, Shinkansen, KyotoAir, CameraEase, Carry, Measure, Sight, Signs, Dial, StreetSound, StreetGlow, WeatherShow, Doors, Lookout, THREE, Person, Doll, DollHer, Blocky, Planet, Steer, Worlds, Props, Eye, Sky, Stories, Whale, Fx, Talk, Globe, Sound, Crowd, Music, Station, HerEyes, CarMirrors, CarRear, Piecemeal, Guide, Pad, Manual, Residents, io */
'use strict'
const $ = (id) => document.getElementById(id)
const me = { on: false, yaw: 0, pitch: -0.15 }
const cam = { yaw: 0.6, pitch: -0.32, far: 9, now: 66, intro: true, at: new THREE.Vector3(), turn: new THREE.Quaternion(), ready: false, ease: null }
const her = new Person(); const you = new Person(); her.lively = () => (youHere ? you : null); you.eases = true; window.homePeople = [her, you]
const FIRE = new THREE.Color(); const NIGHTLY = new THREE.Color(0xcfc4ff); const BLUE_HOUR = new THREE.Color(0x8ea6e2); const LOW_SUN = new THREE.Color(0xffc48a)
let scene = null; let hour = 12; let youHere = false; let lamps = []; let picture = null

const socket = io({ query: { page: 1 } })
socket.on('her', (s) => her.set(s))
socket.on('you', (s) => { youHere = !!s; Steer.heard(s, me, socket.id); if (s && !me.on) you.set(s) })
socket.on('swing', (who) => { (who === 'you' ? you : her).swing = 1 })
socket.on('gesture', ({ who, name }) => Gestures.start(who === 'you' ? you : her, name))
let turns = null; socket.on('lift', (d) => { LiftRide.begin(d); if (Number.isFinite(d.turn)) turns = { yaw: d.turn, till: performance.now() + 1300 } }); // in the cabin one turns round to the doors
 LiftRide.who(() => [her, youHere ? you : null, ...Object.values(Residents.all).map((p) => p.who)])
socket.on('doors', (d) => { Doors.set(d); if (me.on && document.body.classList.contains('ready')) Rumble.door() })
socket.on('hour', (h) => { hour = h; Dial.hour(h) }); Dial.start(socket); Guide.start(socket); Residents.start(socket)
socket.on('say', (text) => { if (!me.on || (her.pos.x < 5000 && Math.hypot(her.pos.x - you.pos.x, her.pos.z - you.pos.z) < 14)) Talk.say(text) }) // to herself: heard by whoever watches, or stands close by
socket.on('reply', (text) => { Stories.hush(); Talk.say(text, false) })
socket.on('fly', (d) => { Whale.start(d); if (me.on && d.you) Rumble.rise() })
socket.on('npc', Stories.said)
socket.on('mine', (text) => { if (me.on) Talk.mine(text) })
socket.on('talk', Talk.state); socket.on('settings', (all) => Manual.settings(all))
socket.on('look', (id, who) => HerEyes.look(id, who ? Residents.eyes(who) : her, (d) => socket.emit('seen', d), who))
socket.on('letter', Talk.letter); socket.on('map', () => Globe.open(true))
socket.on('picture', (rows) => { picture = rows; Props.paint(rows) })
const head = new THREE.Vector3()
let hint = '' // what E does where you are: there as long as you are
const told = () => { const el = $('held'); el.t = 0; const now = Computer.hint() || (hint && Pad.say(hint)); if (now) el.textContent = now; el.style.opacity = now ? 1 : 0 }
const word = (name) => { const el = $('held'); el.textContent = name; el.style.opacity = 1; clearTimeout(el.t); el.t = setTimeout(told, 1500 + name.length * 80) }; socket.on('held', word); Car.start(socket, word, her); Rumble.start(word)
socket.on('hint', (text) => { hint = text; if (!$('held').t) told() }); Pad.changed(() => { if (!$('held').t) told() })
socket.on('play', (on) => { if (me.on !== on) { cam.far = on ? 5 : 9; VrChoice.door(on) } me.on = on; if (on) me.been = true; document.body.classList.toggle('you', on); if (!on && document.pointerLockElement) document.exitPointerLock() })
let gone = 0; socket.on('disconnect', () => { document.body.classList.remove('ready'); clearTimeout(gone); gone = setTimeout(() => window.close(), 25000) }); socket.on('connect', () => clearTimeout(gone)) // her world has ended and does not come back: no white window stays behind
Sound.front = (on) => socket.emit('front', !!on); const dressed = () => socket.emit('scene', { month: Season.month, season: Season.pick.season || '', fest: Season.pick.fest || '', shows: Season.fest }); socket.on('connect', dressed); Redress.start(dressed, (text) => (Vr.on ? word(text) : Wait.say(text, () => Redress.busy))); socket.on('connect', () => socket.emit('front', !document.hidden && document.hasFocus()))
Talk.emit = Manual.say = (kind, data) => socket.emit(kind, data)

function furnish (renderer) {
  Worlds.feet = () => { const who = visit && !me.been ? you : me.on && you.placed ? you : her; return who.placed && who.pos.x < 5000 ? who.pos : null }
  Worlds.draw = renderer.render.bind(renderer); renderer.setOpaqueSort(Sight.order); Sky.build(scene); Worlds.build(scene); Mirror.build(scene, renderer.outputEncoding); if (picture) Props.paint(picture)
  lamps = [[8, 67, -6, 12, 0xffd9a0], [8, 65.5, -1, 9, 0xffd9a0], [2.5, 65.5, 14, 11, 0xffe2b8], [2.5, 65.5, 21, 10, 0xffe2b8], [0.5, 66, -3, 10, 0xffcfd8], [25, 66, 4, 10, 0xffe2b8], [36.5, 66, 8, 10, 0xffe2b8], [-12.5, 78, -9.5, 24, 0xfff0c8]].map(([x, y, z, far, color]) => {
    const l = new THREE.PointLight(color, 0, far, 1.4); l.position.copy(Planet.bend(new THREE.Vector3(x, y, z))); scene.add(l); return l
  })
  Computer.start(renderer, socket, word); scene.add(her.group, you.group); Doll.wear(her, DollHer); Blocky.wear(you)
}

// ----- mouse and keys -----
const canvas = () => document.querySelector('body > canvas')
const keys = {}
const MOVES = { KeyW: 'forward', KeyS: 'back', KeyA: 'left', KeyD: 'right', Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right' }
window.addEventListener('pointerdown', (e) => {
  if (e.target !== canvas()) return
  if (Talk.typing()) $('words').blur()
  if (!me.on) return
  if (Computer.click(e.button)) return // (one click, whether the browser has given us the mouse or not)
  if (!document.pointerLockElement) { canvas().requestPointerLock(); return }
  if (Car.click()) return
  socket.emit(e.button === 2 ? 'use' : 'hit')
}, true)
window.addEventListener('contextmenu', (e) => e.preventDefault())
let locked = -Infinity
document.addEventListener('pointerlockchange', () => { locked = performance.now() })
window.addEventListener('pointermove', (e) => {
  const look = me.on ? !!document.pointerLockElement : e.buttons & 1 && e.target === canvas()
  if (!look || (me.on && performance.now() - locked < 180 && Math.max(Math.abs(e.movementX), Math.abs(e.movementY)) > 100)) return
  const o = me.on ? me : cam; const k = me.on ? 0.0026 : 0.006
  o.yaw -= e.movementX * k; o.pitch = Math.max(-1.5, Math.min(1.5, o.pitch - e.movementY * k))
}, true)
window.addEventListener('wheel', (e) => { if (Computer.wheel(Math.sign(e.deltaY))) return; cam.intro = false; cam.far = Math.max(me.on ? 0 : 2.5, Math.min(75, cam.far + Math.sign(e.deltaY) * (cam.far < 6 ? 1 : cam.far * 0.18))) }, { passive: true })
function key (e, down) {
  if (Computer.held) return // it is for the other screen
  if (down && Talk.key(e)) { for (const k in keys) keys[k] = false; return }
  if (Talk.typing() || (down && (Sound.key(e.code) || (!e.repeat && Manual.key(e.code)) || Dial.key(e.code) || (me.on && !e.repeat && (Rumble.key(e.code) || Car.key(e.code, you.placed && !you.riding ? you.pos : null) || Carry.key(e.code))))) || !me.on) return
  const m = MOVES[e.code]
  if (down && !e.repeat && Globe.key(e.code)) return
  if (down && !e.repeat && e.code === 'KeyE') { Rumble.acted(); socket.emit('act'); return }
  if (down && !e.repeat && (e.code === 'KeyQ' || e.code === 'KeyF')) { socket.emit(e.code === 'KeyQ' ? 'pat' : 'hug'); return }
  if (down && e.code === 'Escape') { Pad.rest(); return }
  if (m) { e.preventDefault(); keys[m] = down }
}
window.addEventListener('keydown', (e) => key(e, true)); window.addEventListener('keyup', (e) => key(e, false))
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false })

// ----- every frame, just before the picture is drawn -----
const UP = new THREE.Vector3(0, 1, 0); let last = performance.now()
function over (el, p, lift = 0) { // an element over a spot in the world; at the edge when that is out of sight
  const q = p.x > Planet.SKY / 2 && Whale.up ? Planet.bend(p.clone()).addScaledVector(Whale.up, lift) : Planet.bend(p.clone().setY(p.y + lift)); if (Vr.on) { VrPanels.at(el, q); return } q.project(over.camera)
  const behind = q.z >= 1; const w = el.offsetWidth / 2 + 8
  el.style.left = Math.max(w, Math.min(innerWidth - w, behind ? innerWidth / 2 : (q.x + 1) / 2 * innerWidth)) + 'px'
  el.style.top = Math.max(el.offsetHeight + 8, Math.min(innerHeight - 76, behind ? innerHeight : (1 - q.y) / 2 * innerHeight)) + 'px'
}
Stories.over = over
const WIDE = 76 * Math.PI / 180 // the most one sees from left to right
const size = new THREE.Vector2(); const middle = new THREE.Vector3()
function fit (renderer) { // the picture always has the window's own proportions
  renderer.getSize(size)
  if (size.x !== innerWidth || size.y !== innerHeight) renderer.setSize(innerWidth, innerHeight)
}
const visit = /[?&]visit/.test(location.search); let here = visit ? 'tokyo' : 'home' // visit: the window was opened for you to come in, so nothing is shown till you stand there (app/features/home.py)
const eyes = () => (me.on || (visit && !me.been) ? you : her)
function before (renderer, camera) {
  const now = performance.now(); const t = now / 1000; const dt = Math.min(0.1, (now - last) / 1000); last = now
  if (!lamps.length) furnish(renderer)
  her.group.visible = her.placed && (me.on || cam.now > 0.9); you.here = youHere; you.group.visible = youHere && !(me.on && cam.now < 1.3) // so near she or you would fill the window, all out of shape
  Whale.tick(scene, t, dt, her, you); Bullet.hold([her, you]); const flying = !!(me.on ? you : her).riding; const rail = flying && (me.on ? you : her).riding.rail || 0 // the one the camera is with; rail: in the bullet train
  Pad.tick(dt, me, cam, keys, (code) => { const e = { code, preventDefault () {} }; key(e, true); key(e, false) }, (what) => { if (me.on && !Car.on && !Computer.click(what === 'use' ? 2 : 0)) socket.emit(what) }, () => { cam.intro = false; cam.far = cam.far < 1.3 ? 5 : 0 })
  Steer.tick(dt, me, keys, you, !!you.riding, cam.far < 1.3, (kind, d) => socket.emit(kind, d), cam)
  Measure.fit(you, her)
  Car.carry(her); her.update(dt, t); you.update(dt, t); Embrace.tick(her, you, t); Carry.show(dt, you); Car.show(scene, dt, here, me.on && cam.far < 1.3, Sky.night || 0, me.on && you.placed && !you.riding ? you.pos : null, (me.on ? you : her).pos)
  over.camera = camera
  for (const who of [her, you]) if (who.pose.includes('swing')) { // whoever sits on it goes with it
    const a = Math.sin(t * 2) * 0.5; who.group.position.set(-3.5, 67.45 - Math.cos(a) * 2.72 - 0.24, -5.6 - Math.sin(a) * 2.72); who.group.rotation.x = -a; who.group.updateMatrixWorld(true)
  }
  const seatTurn = Tabby.hold(her); if (!me.on && seatTurn) cam.yaw += seatTurn
  if (turns && Vr.on) { Vr.face(turns.yaw); turns = null } if (turns) { me.yaw += Math.atan2(Math.sin(turns.yaw - me.yaw), Math.cos(turns.yaw - me.yaw)) * (1 - Math.exp(-dt * 4.5)); me.pitch *= Math.exp(-dt * 3); if (performance.now() > turns.till) turns = null }
  me.yaw = Tabby.hold(you, me.yaw); her.talking = Talk.speaking(); her.settle(); you.settle(); Ink.wrap(renderer, fit, (draw, what, eye) => { Mirror.draw(renderer, draw, what, eye, here === 'home' && !flying, [[her.group, her.placed], [you.group, youHere]], youHere && me.on && cam.now > 1.3 && you.pos.x < 5000 ? Planet.bend(head.set(you.pos.x, you.pos.y + (/sit/.test(you.pose) ? 1.05 : 1.45) * (you.size || 1), you.pos.z)) : null); HerEyes.draw(renderer, draw, what, eye, her, you, youHere); const seated = me.on && cam.now < 1.3 && Car.on; CarRear.draw(renderer, what, Car, seated, you); CarMirrors.draw(renderer, what, eye, Car, seated, you); Piecemeal.run(renderer, draw) })
  Props.tick(t, dt, Sky.night, her, here, youHere ? you.pose : ''); Fx.tick(scene, her, t, dt)
  for (const o of scene.children) { if (o.isAmbientLight) { const F = HanabiGrand.flash; o.intensity = Sky.light * 0.66 + Thunder.flash * 0.9 + F.much * 0.2; o.color.setHex(0xfff1f4).lerp(here === 'tokyo' ? BLUE_HOUR : NIGHTLY, Sky.night); if (F.much > 0.01) o.color.lerp(FIRE.setRGB(F.r, F.g, F.b), Math.min(0.55, F.much * 0.5)) } if (o.isDirectionalLight) { o.intensity = Sky.light * 0.51; o.color.setHex(0xffffff).lerp(LOW_SUN, Sky.glow * 0.7) } }
  for (const l of lamps) l.intensity = Sky.night * 1.25
  const light = /tokyo|kyoto/.test(here) ? Season.sun(hour) : hour // long days in summer, short ones in winter
  Thunder.tick(dt, flying ? '' : here, me.on ? you : her)
  Shine.tick(t, dt, light, here, Sky.turn || cam.turn, scene.children.find((o) => o.isDirectionalLight), { night: Sky.night, cover: (WeatherShow.cover || 0), air: Sky.air, flying })
  Cast.tick(dt, here, flying, scene.children.find((o) => o.isDirectionalLight), Sky.turn || cam.turn, { night: Sky.night || 0, cover: WeatherShow.cover || 0, dusk: Math.min(1, Sky.glow || 0) })

  const who = eyes()
  if (who.placed) {
    const was = here; if (who.pos.x < 5000) here = Planet.of(who.pos.x).key; else if (rail) here = Planet.of(Shinkansen.seat(Date.now(), 0, +/shin(\d+)/.exec(who.pose)[1]).pos.x).key; else if (Whale.ride && Whale.ride.gone) here = Whale.ride.to
    if (here !== was && !flying && !Worlds.ready(here)) { document.body.classList.remove('ready'); cam.intro = true; cam.now = 66 } // set down where nothing is yet: the white cover, till it is there
    const look = me.on ? me : cam; const pitch = look.pitch
    const eye = who.pos.clone(); const cab = /cab/.test(who.pose); eye.y += (who.size || 1) * (cab ? (/wheel/.test(who.pose) ? 0.95 : /lift/.test(who.pose) ? 1.55 : 1.2) : me.on ? (/drive/.test(who.pose) ? 1.29 : /sleep/.test(who.pose) ? 0.6 : /sit|floor|swing/.test(who.pose) ? 1.1 : 1.55) : (/sleep/.test(who.pose) ? 0.6 : 1.15 * (who.tall || 1)))
    const reset = !cam.ready || cam.at.distanceTo(eye) > 60 || cam.who !== who
    const third = !cab && !flying && cam.far >= 1.3
    if (reset || flying) { cam.at.copy(flying ? who.pos : eye); if (rail) cam.at.addScaledVector(who.riding.up, (who.size || 1) * 1.12) }
    else if (!me.on) cam.at.lerp(eye, 1 - Math.exp(-dt * 5))
    else { // into a lift and out of it one glides; between two storeys nothing is seen (lift_ride.js)
      const far = Math.hypot(eye.x - (cam.stood || eye).x, eye.z - (cam.stood || eye).z); if (far > 0.3 && far < 2.4 && LiftRide.near(who)) cam.slip = new THREE.Vector3(cam.at.x - eye.x, 0, cam.at.z - eye.z); cam.stood = eye.clone()
      if (cam.slip) { cam.slip.multiplyScalar(Math.exp(-dt * 6)); if (cam.slip.lengthSq() < 1e-4) cam.slip = null } cam.at.set(eye.x + (cam.slip ? cam.slip.x : 0), (third ? CameraEase.height(cam.at.y, eye.y, dt) : eye.y) + (Vr.on ? 0 : LiftRide.sway(who)), eye.z + (cam.slip ? cam.slip.z : 0)) }
    const at = Planet.bend(cam.at.clone()); const up = rail ? who.riding.up : flying ? Whale.up : Planet.bend(cam.at.clone().add(UP)).sub(at).normalize()
    cam.turn.setFromUnitVectors(UP, up)
    Sky.follow(cam.turn, dt, flying)
    if (flying) {
      const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(who.riding.turn).applyQuaternion(cam.turn.clone().invert())
      const bearing = Math.atan2(nose.x, nose.z)
      if (cam.bearing !== null && cam.bearing !== undefined && (!reset || rail)) look.yaw += CameraEase.bearing(cam.bearing, bearing); else if (rail || Vr.on) { look.yaw = Math.atan2(-nose.x, -nose.z) + Math.PI; look.pitch = 0 }
      cam.bearing = bearing
    } else cam.bearing = null
    const yaw = look.yaw
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).applyQuaternion(cam.turn)
    let hit
    if (third && !cam.intro && cam.far <= 16) {
      const o = Planet.get(here); const roof = Walk.roof(o, who.pos); hit = Eye.clear(here, at, dir, cam.far, (way) => { if (roof && roof.over(way)) return roof.high ? roof.high(way) : roof.y; const k = Walk.at(o, way); return k === 255 ? 62.87 : Math.max(62.87, Walk.high(k)) }, roof && roof.ceiling && ((way) => roof.over(way) ? roof.ceiling(way) : 99)); if (/tokyo|kyoto/.test(here)) hit.limit = Math.min(hit.limit, Math.max(0.6, Shinkansen.bars(here, at, dir, Date.now()) - 0.25))
    }
    if (cam.intro) {
      if (document.body.classList.contains('ready')) {
        cam.now += (cam.far - cam.now) * (1 - Math.exp(-dt * (cam.now > 14 ? 1.6 : 9)))
        cam.intro = Math.abs(cam.now - cam.far) > 0.01
      }
    } else {
      cam.ease = CameraEase.follow(cam.ease, cam.far, third, cab, flying && !(rail && me.on && cam.far < 6), me.on, hit, dt) // near: from your seat in the bullet train; far: beside it
      cam.now = cam.ease.now
    }
    cam.ready = true; cam.who = who
    camera.position.copy(at).addScaledVector(dir, cam.now)
    camera.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).premultiply(cam.turn); Computer.view(camera, dt); Computer.tick()
  }
  camera.near = 0.08; camera.far = 3200; camera.aspect = innerWidth / innerHeight
  camera.fov = Math.min(56, 2 * Math.atan(Math.tan(WIDE / 2) / camera.aspect) * 180 / Math.PI) + Car.rush // a wide window must not pull things at its sides apart
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); if (Vr.on && cam.ready) { cam.far = cam.now = 0; cam.intro = false; Vr.view(camera, me, cam, flying || Car.on, who) } // your own head (vr.js)
  WeatherShow.hour = hour; WeatherShow.tick(scene, t, dt, here, flying, camera, [her, youHere ? you : null].filter(Boolean)); KyotoAir.tick(scene, t, dt, here, flying, camera, me.on ? you : her); HanabiGrand.tick(scene, dt, here, flying, camera); LiftRide.tick(dt); Bullet.tick(scene, t, camera.position, rail, Sky.night || 0); Sky.tick(t, dt, light, here, camera.position); Shapes.night.value = Sky.night; Worlds.tick(t, dt, Sky.night, here, [her, youHere ? you : her].filter((p) => p.placed && p.pos.x < 5000).map((p) => Planet.of(p.pos.x).key), camera, renderer); Stories.tick(t, dt, her, you, me.on ? you : her, here, camera)
  Apart.tick(!flying ? null : rail ? Bullet.way : Whale.ride, here, camera.position, dt) // no planet sees another
  middle.set(...Planet.get(here === 'kyoto' ? here : 'tokyo').space).applyMatrix4(camera.matrixWorldInverse); Ink.street.set(middle.x, middle.y, middle.z, here === 'kyoto' ? 1 : StreetGlow.wet.value) // wet streets, still ponds
  Mist.tick(dt, here, flying, camera, cam.turn, { night: Sky.night || 0, dusk: Math.min(1, Sky.glow || 0), fall: here === 'tokyo' ? WeatherShow.now.fall || 0 : 0 }) // coloured haze, further off (mist.js)
  if (Sky.air) { const a = Ink.air.value; a.w += ((here === 'tokyo' && !flying ? ((Mist.on ? 0.12 : 0.55) + 0.25 * WeatherShow.now.fall) * (Mist.on ? Mist.low : 1) : 0) - a.w) * (1 - Math.exp(-dt * 1.5)); a.x = Sky.air.r; a.y = Sky.air.g; a.z = Sky.air.b } // a big city fades into the distance
  GlobeLand.tick(renderer, scene, flying ? '' : here, dt)
  Residents.tick(scene, t, dt, here, flying ? null : who, me.on && youHere ? you : null, camera)
  for (const o of scene.children) if (o === Worlds.root()) Worlds.place(); else o.updateMatrixWorld(true)
  if (!Vr.skip('ears')) Sound.hears(flying || !who.placed ? camera.position : Planet.bend(head.set(who.pos.x, who.pos.y + 1.1, who.pos.z)), camera)
  { const p = SoundSpace.place; const roof = !flying && who.placed && who.pos.x < 5000 && Walk.roof(Planet.of(who.pos.x), who.pos); const town = { tokyo: 0.85, sponge: 0.5, bamboo: 0.35, kyoto: 0.3 }[here] || 0.22; p.much = (flying ? 0.5 : town * (0.62 + 0.38 * (1 - Sky.night))) * (roof ? 0.3 : 1); p.bright = flying ? 0.7 : roof ? 0.05 : 0.3 + 0.5 * (here === 'tokyo' ? 1 - Sky.night * 0.5 : 0.3) } // the air of the place (sound_space.js)
  if (Sound.tick(dt)) { NearSounds.tick(dt, flying ? '' : here, me.on ? you : her); Music.tick((here === 'tokyo' && who.placed && Cellars.song(who.pos)) || here, hour, me.on, { space: flying, who, pitch: me.on ? me.pitch : cam.pitch, rain: WeatherShow.now.kind === 'rain' }); Station.tick(flying ? '' : here, me.on ? you : her); StreetSound.tick(dt, flying ? '' : here, me.on ? you : her, hour); KyotoAir.hear(dt, flying ? '' : here, me.on ? you : her, hour) }

  // her words, over her head; at the edge when she is out of sight
  over($('bubble'), her.group.position, (/sleep|floor/.test(her.pose) ? 1.2 : /sit|swing/.test(her.pose) ? 1.45 : 1.95) * (her.tall || 1) * (her.size || 1))
  Crowd.follow(youHere && /tokyo|kyoto/.test(here) && you.placed && !you.riding ? you.pos : null) // passers-by fade where you stand
  const mine = me.on && youHere && you.placed && !you.riding && you.pos.x < 5000 ? Planet.of(you.pos.x) : null
  if (!Vr.skip('map')) Globe.tick(mine, you.pos.x, you.pos.z, me.yaw, mine && her.placed && !her.riding && her.pos.x < 5000 && Planet.of(her.pos.x) === mine ? her.pos : null)
  Guide.tick(scene, t, dt, mine, mine && you)
  if (!document.body.classList.contains('ready') && Worlds.ready(here) && !Signs.busy && who.placed && cam.ready) document.body.classList.add('ready')
}
// what is worth all the pictures though nobody touches anything: a ride, words, somebody moving close by
Drowse.moves = () => me.on && (!!you.riding || Car.on || /cab|sail/.test(you.pose)) // all goes past the window
Drowse.calls = () => !document.body.classList.contains('ready') || Computer.held || !!(me.on ? you : her).riding || Car.on || /cab|sail/.test((me.on ? you : her).pose) || Talk.speaking() || (me.on && her.placed && her.speed > 0.05 && her.pos.x < 5000 && Math.hypot(her.pos.x - you.pos.x, her.pos.z - you.pos.z) < 12)
let drawer = null; Vr.renderer = () => drawer; Vr.me = me; Vr.here = () => here; Vr.still = () => !!you.riding || Car.on || /sit|sleep|cab|floor|swing/.test(you.pose || '')
const plain = THREE.Object3D.prototype.onBeforeRender
THREE.Object3D.prototype.onBeforeRender = function (renderer, s, camera) {
  if (this.isScene) { if (Mirror.busy || HerEyes.busy || Piecemeal.busy || GlobeLand.busy || Stereo.on) return; scene = this; drawer = renderer; before(renderer, camera) } else plain.apply(this, arguments)
}
