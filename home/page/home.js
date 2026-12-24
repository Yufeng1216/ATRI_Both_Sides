// The window onto her planet. prismarine-viewer (index.js) draws the animals; this
// puts everything together: our block pictures, the people, the camera, and you, when you come
// in yourself. planet.js wraps the world round a ball, sky.js is what is outside it, props.js
// her things, talk.js the talking.
/* global Sight, Signs, Dial, StreetSound, StreetGlow, WeatherShow, Doors, Lookout, THREE, Person, Doll, DollHer, Blocky, Planet, Steer, Worlds, Props, Eye, Sky, Stories, Whale, Fx, Talk, Globe, Sound, Crowd, Music, Station, HerEyes, io */
'use strict'
const $ = (id) => document.getElementById(id)
const me = { on: false, yaw: 0, pitch: -0.15 }
const cam = { yaw: 0.6, pitch: -0.32, far: 9, now: 66, at: new THREE.Vector3(), turn: new THREE.Quaternion(), ready: false, touched: -99 }
const her = new Person(); const you = new Person()
const NIGHTLY = new THREE.Color(0xcfc4ff); const BLUE_HOUR = new THREE.Color(0x8ea6e2); const LOW_SUN = new THREE.Color(0xffc48a)
let scene = null; let hour = 12; let frame = 0; let clear = 99; let youHere = false; let lamps = []; let picture = null

const socket = io({ query: { page: 1 } })
socket.on('her', (s) => her.set(s))
socket.on('you', (s) => { youHere = !!s; Steer.heard(s, me, socket.id); if (s && !me.on) you.set(s) })
socket.on('swing', (who) => { (who === 'you' ? you : her).swing = 1 })
socket.on('doors', Doors.set)
socket.on('hour', (h) => { hour = h; Dial.hour(h) }); Dial.start(socket)
socket.on('say', (text) => { if (!me.on || (her.pos.x < 5000 && Math.hypot(her.pos.x - you.pos.x, her.pos.z - you.pos.z) < 14)) Talk.say(text) }) // to herself: heard by whoever watches, or stands close by
socket.on('reply', (text) => { Stories.hush(); Talk.say(text, false) })
socket.on('fly', Whale.start)
socket.on('npc', Stories.said)
socket.on('mine', (text) => { if (me.on) Talk.mine(text) })
socket.on('talk', Talk.state)
socket.on('look', (id) => HerEyes.look(id, her, (d) => socket.emit('seen', d)))
socket.on('letter', Talk.letter)
socket.on('picture', (rows) => { picture = rows; Props.paint(rows) })
const head = new THREE.Vector3()
let hint = '' // what E does where you are: there as long as you are
const told = () => { const el = $('held'); el.t = 0; if (hint) el.textContent = hint; el.style.opacity = hint ? 1 : 0 }
socket.on('held', (name) => { const el = $('held'); el.textContent = name; el.style.opacity = 1; clearTimeout(el.t); el.t = setTimeout(told, 1500 + name.length * 80) })
socket.on('hint', (text) => { hint = text; if (!$('held').t) told() })
socket.on('play', (on) => { me.on = on; document.body.classList.toggle('you', on); cam.far = on ? 5 : 9; if (!on && document.pointerLockElement) document.exitPointerLock() })
socket.on('disconnect', () => { document.body.classList.remove('ready') })
Talk.emit = (kind, data) => socket.emit(kind, data)

function furnish (renderer) {
  renderer.setOpaqueSort(Sight.order); Sky.build(scene); Worlds.build(scene); Mirror.build(scene, renderer.outputEncoding); if (picture) Props.paint(picture)
  lamps = [[8, 67, -6, 12, 0xffd9a0], [8, 65.5, -1, 9, 0xffd9a0], [2.5, 65.5, 14, 11, 0xffe2b8], [2.5, 65.5, 21, 10, 0xffe2b8], [0.5, 66, -3, 10, 0xffcfd8], [25, 66, 4, 10, 0xffe2b8], [36.5, 66, 8, 10, 0xffe2b8], [-12.5, 78, -9.5, 24, 0xfff0c8]].map(([x, y, z, far, color]) => {
    const l = new THREE.PointLight(color, 0, far, 1.4); l.position.copy(Planet.bend(new THREE.Vector3(x, y, z))); scene.add(l); return l
  })
  scene.add(her.group, you.group); Doll.wear(her, DollHer); Blocky.wear(you)
}

// ----- mouse and keys -----
const canvas = () => document.querySelector('canvas')
const keys = {}
const MOVES = { KeyW: 'forward', KeyS: 'back', KeyA: 'left', KeyD: 'right', Space: 'jump', ShiftLeft: 'sprint', ShiftRight: 'sprint', ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right' }
window.addEventListener('pointerdown', (e) => {
  if (e.target !== canvas()) return
  if (Talk.typing()) $('words').blur()
  if (!me.on) return
  if (!document.pointerLockElement) { canvas().requestPointerLock(); return }
  socket.emit(e.button === 2 ? 'use' : 'hit')
}, true)
window.addEventListener('contextmenu', (e) => e.preventDefault())
window.addEventListener('pointermove', (e) => {
  const look = me.on ? !!document.pointerLockElement : e.buttons & 1 && e.target === canvas()
  if (!look) return
  const o = me.on ? me : cam; const k = me.on ? 0.0026 : 0.006
  o.yaw -= e.movementX * k; o.pitch = Math.max(-1.5, Math.min(me.on ? 1.5 : 0.6, o.pitch - e.movementY * k)); cam.touched = performance.now()
}, true)
window.addEventListener('wheel', (e) => { cam.far = Math.max(me.on ? 0 : 2.5, Math.min(75, cam.far + Math.sign(e.deltaY) * (cam.far < 6 ? 1 : cam.far * 0.18))); cam.touched = performance.now() }, { passive: true })
function key (e, down) {
  if (down && Talk.key(e)) { for (const k in keys) keys[k] = false; return }
  if (Talk.typing() || (down && (Sound.key(e.code) || Dial.key(e.code))) || !me.on) return
  const m = MOVES[e.code]
  if (down && !e.repeat && e.code === 'KeyM') { Globe.key(); return }
  if (down && !e.repeat && e.code === 'KeyE') { socket.emit('act'); return }
  if (down && !e.repeat && (e.code === 'KeyQ' || e.code === 'KeyF')) { socket.emit(e.code === 'KeyQ' ? 'pat' : 'hug'); return }
  if (m) { e.preventDefault(); keys[m] = down }
}
window.addEventListener('keydown', (e) => key(e, true)); window.addEventListener('keyup', (e) => key(e, false))
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false })

// ----- every frame, just before the picture is drawn -----
const UP = new THREE.Vector3(0, 1, 0); let last = performance.now()
function over (el, p, lift = 0) { // an element over a spot in the world; at the edge when that is out of sight
  const q = p.x > Planet.SKY / 2 && Whale.up ? Planet.bend(p.clone()).addScaledVector(Whale.up, lift) : Planet.bend(p.clone().setY(p.y + lift)); q.project(over.camera)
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
let here = 'home'; let flew = 0
function before (renderer, camera) {
  const now = performance.now(); const t = now / 1000; const dt = Math.min(0.1, (now - last) / 1000); last = now; frame++
  if (!lamps.length) furnish(renderer)
  her.group.visible = her.placed && (me.on || cam.now > 0.9); you.group.visible = youHere && !(me.on && cam.now < 1.3) // so near she or you would fill the window, all out of shape
  Whale.tick(scene, t, dt, her, you); const flying = !!(me.on ? you : her).riding // the one the camera is with
  if (flying) flew = now; Steer.tick(dt, me, keys, you, !!you.riding, cam.now < 1.3, (kind, d) => socket.emit(kind, d))
  her.update(dt, t); you.update(dt, t)
  over.camera = camera
  for (const who of [her, you]) if (who.pose.includes('swing')) { // whoever sits on it goes with it
    const a = Math.sin(t * 2) * 0.5; who.group.position.set(-3.5, 67.45 - Math.cos(a) * 2.72 - 0.24, -5.6 - Math.sin(a) * 2.72); who.group.rotation.x = -a; who.group.updateMatrixWorld(true)
  }
  Tabby.hold(her); me.yaw = Tabby.hold(you, me.yaw); her.talking = Talk.speaking(); her.settle(); you.settle(); Ink.wrap(renderer, fit, (draw, what, eye) => { Mirror.draw(renderer, draw, what, eye, here === 'home' && !flying, [[her.group, her.placed], [you.group, youHere]], youHere && me.on && cam.now > 1.3 && you.pos.x < 5000 ? Planet.bend(head.set(you.pos.x, you.pos.y + (/sit/.test(you.pose) ? 1.05 : 1.45), you.pos.z)) : null); HerEyes.draw(renderer, draw, what, eye, her, you, youHere); WeatherShow.after(renderer, draw) })
  Props.tick(t, dt, Sky.night, her, here, youHere ? you.pose : ''); Fx.tick(scene, her, t, dt)
  for (const o of scene.children) { if (o.isAmbientLight) { o.intensity = Sky.light * 0.66; o.color.setHex(0xfff1f4).lerp(here === 'tokyo' ? BLUE_HOUR : NIGHTLY, Sky.night) } if (o.isDirectionalLight) { o.intensity = Sky.light * 0.51; o.color.setHex(0xffffff).lerp(LOW_SUN, Sky.glow * 0.7) } }
  for (const l of lamps) l.intensity = Sky.night * 1.25

  // the camera: behind you when you play, slowly round her when you watch; the ball turns under it
  const who = me.on ? you : her
  if (who.placed) {
    if (!me.on && now - cam.touched > 20000) cam.yaw += dt * 0.025
    if (who.pos.x < 5000) here = Planet.of(who.pos.x).key; else if (Whale.ride && Whale.ride.gone) here = Whale.ride.to
    const yaw = me.on ? me.yaw : cam.yaw; const pitch = me.on ? me.pitch : cam.pitch
    const eye = who.pos.clone(); const cab = /cab/.test(who.pose); eye.y += cab ? (/wheel/.test(who.pose) ? 0.95 : /lift/.test(who.pose) ? 1.55 : 1.2) : me.on ? (/sleep/.test(who.pose) ? 0.6 : /sit|floor|swing/.test(who.pose) ? 1.1 : 1.55) : (/sleep/.test(who.pose) ? 0.6 : 1.15 * (who.tall || 1))
    if (!cam.ready) cam.at.copy(eye)
    if (flying || cam.at.distanceTo(eye) > 60) { cam.at.copy(who.pos); if (!flying) cam.at.copy(eye) } else cam.at.lerp(eye, me.on ? 1 : 1 - Math.exp(-dt * 5))
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    if (cab) clear = me.on && cam.far < 6 ? 0.1 : 99 // in the belly one looks out of its windows; from further off, at it from outside
    if (document.body.classList.contains('ready')) cam.now += (Math.min(flying ? Math.max(cam.far, 13) : cam.far, cam.far > 16 ? 99 : clear) - cam.now) * (1 - Math.exp(-dt * (cam.now > 14 ? 1.6 : 9)))
    const at = Planet.bend(cam.at.clone()); const up = flying ? Whale.up.clone() : Planet.bend(cam.at.clone().add(UP)).sub(at).normalize()
    const turn = new THREE.Quaternion().setFromUnitVectors(UP, up); if (cam.ready && (!me.on || now - flew < 1500)) cam.turn.slerp(turn, 1 - Math.exp(-dt * 8)); else cam.turn.copy(turn)
    const by = Sky.follow(cam.turn, dt, flying); if (!me.on) cam.yaw += by; else if (you.riding) me.yaw += by // your own steps see to it themselves (walk.js)
    cam.ready = true
    dir.applyQuaternion(cam.turn); if (flying) clear = 99; else if (frame % 3 === 0) { // do not look through walls
      const o = Planet.get(here); const roof = Walk.roof(o, who.pos); clear = Eye.clear(here, at, dir, Math.min(cam.far, 14) + 1, (way) => { if (roof && roof.over(way)) return roof.high ? roof.high(way) : roof.y; const k = Walk.at(o, way); return k === 255 ? 62.87 : Math.max(62.87, Walk.high(k)) }, roof && roof.ceiling && ((way) => roof.over(way) ? roof.ceiling(way) : 99))
    }
    camera.position.copy(at).add(dir.multiplyScalar(cam.now))
    camera.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).premultiply(cam.turn)
  }
  camera.near = 0.08; camera.far = 3200; camera.aspect = innerWidth / innerHeight
  camera.fov = Math.min(56, 2 * Math.atan(Math.tan(WIDE / 2) / camera.aspect) * 180 / Math.PI) // a wide window must not pull things at its sides apart
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
  WeatherShow.hour = hour; WeatherShow.tick(scene, t, dt, here, flying, camera, [her, youHere ? you : null].filter(Boolean)); Sky.tick(t, dt, hour, here, camera.position); Shapes.night.value = Sky.night; Worlds.tick(t, dt, Sky.night, here, [her, youHere ? you : her].filter((p) => p.placed && p.pos.x < 5000).map((p) => Planet.of(p.pos.x).key), camera); Stories.tick(t, dt, her, you, me.on ? you : her, here, camera)
  Planet.LIST.forEach((o, i) => { const q = Ink.others[i]; const [x, y, z] = o.space; middle.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); q.set(middle.x, middle.y, middle.z, q.w + ((o.key === here && Worlds.ready(here) ? 0 : 1) - q.w) * (1 - Math.exp(-dt * 2.5))); Ink.rounds[i] = o.r + 1; Ink.tints[i].setHex(o.tint).lerp(Sky.air, 0.08 + 0.12 * Sky.night) }) // the planet one is on is itself, the others are discs
  { const i = Planet.LIST.findIndex((o) => o.key === 'tokyo'); const q = Ink.others[i]; Ink.street.set(q.x, q.y, q.z, StreetGlow.wet.value) }
  if (Sky.air) { const a = Ink.air.value; a.w += ((here === 'tokyo' && !flying ? 0.55 + 0.25 * WeatherShow.now.fall : 0) - a.w) * (1 - Math.exp(-dt * 1.5)); a.x = Sky.air.r; a.y = Sky.air.g; a.z = Sky.air.b } // a big city fades into the distance
  for (const o of scene.children) o.updateMatrixWorld(true)
  if (Sound.tick(dt)) { Music.tick(flying ? '' : (here === 'tokyo' && who.placed && Cellars.song(who.pos)) || here, hour, me.on); Station.tick(flying ? '' : here, me.on ? you : her); StreetSound.tick(dt, flying ? '' : here, me.on ? you : her, hour) }

  // her words, over her head; at the edge when she is out of sight
  over($('bubble'), her.group.position, (/sleep|floor/.test(her.pose) ? 1.2 : /sit|swing/.test(her.pose) ? 1.45 : 1.95) * (her.tall || 1))
  Crowd.follow(youHere && here === 'tokyo' && you.placed && !you.riding ? you.pos : null) // passers-by fade where you stand
  const mine = me.on && youHere && you.placed && !you.riding && you.pos.x < 5000 ? Planet.of(you.pos.x) : null
  Globe.tick(mine, you.pos.x, you.pos.z, me.yaw, mine && her.placed && !her.riding && her.pos.x < 5000 && Planet.of(her.pos.x) === mine ? her.pos : null)
  if (!document.body.classList.contains('ready') && Worlds.ready(here) && !Signs.busy && who.placed && cam.ready) document.body.classList.add('ready')
}
const plain = THREE.Object3D.prototype.onBeforeRender
THREE.Object3D.prototype.onBeforeRender = function (renderer, s, camera) {
  if (this.isScene) { if (Mirror.busy) return; scene = this; before(renderer, camera) } else plain.apply(this, arguments)
}
