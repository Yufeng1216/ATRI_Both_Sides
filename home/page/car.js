// Your car in the window: driving it (car_drive.js), letting it drive, calling it, and all one sees and hears of it. The window
// is what drives; ../car.js keeps where it stands and tells the others. Keys at the wheel: as on foot, and Q lets it drive by itself
// to the spot chosen on the map, F or a click is the horn, 3 on foot calls it to you. On a pad: the triggers are the pedals.
/* global CarModel, Drive, Globe, Guide, Measure, Pad, Planet, Residents, Rumble, Shapes, Sound, THREE, Traffic, Train, Walk, WeatherCars */
'use strict'
const Car = (() => {
  const C = { at: null, on: false, self: false }; const { abs, min, max, sin, cos, exp, sign, hypot } = Math; const key = 'tokyo'
  let parts = null; let to = null; let pilot = null; let think = null; let goal = null; let chosen = false; let anew = 0; let sent = 0; let kept = 5; let look = [0, 0]; let touched = -9e9; let brakes = 0; let leave = false; let spin = 0; let beat = 0; let say = () => {}; let emit = () => {}; let her = null; let blink = 0; let drew = 0; let held = 0; let saved = 0
  const o = () => Planet.get(key); const spot = (p) => Walk.way(o(), p.x, p.z); const nose = (c) => Walk.turned(spot(c), [-sin(c.yaw), 0, -cos(c.yaw)])

  C.start = (socket, tell, atri) => { WeatherCars.yours = () => { if (!C.at) return null; const m = C.mark(); return [m.x, m.z, C.at.yaw] }; say = tell; her = atri; emit = (kind, d) => socket.emit(kind, d); socket.on('car', (d) => { if (!d) return; const mine = d.by === socket.id && performance.now() - sent < 600; if (mine && C.at) return; to = d; if (!C.at || Walk.apart(o(), C.at, d) > 4) C.at = { ...d }; if (!C.on) C.self = false; block() }) }
  const block = () => { Walk.block = C.at && !C.on ? Drive.block(o(), C.at) : null }

  // ----- by itself -----
  const quiet = () => { pilot = think = goal = null; C.self = chosen = false }
  // on: rather a long way than turning round
  function go (p, on = false) { goal = p; pilot = null; Drive.net(Traffic.graph); think = Drive.way(spot(C.at), nose(C.at), spot(p), on); C.self = true; anew = on ? anew + 1 : 0 }
  C.auto = () => {
    if (C.self) { quiet(); say('自动驾驶 关'); return }
    if (Guide.goal) { go({ x: Guide.goal.x, z: Guide.goal.z, name: Guide.goal.name }); say(`自动驾驶 → ${goal.name || '地图上的点'}`) } else { chosen = true; say('在地图上点一个地方，它自己开过去'); Globe.open(true) }
  }
  C.call = (you) => {
    if (!C.at || !you || C.on) return; if (Planet.of(you.x).key !== key || you.y > 70 || you.y < 63) { say('车在东京，它开不过来'); return }
    if (C.self) { quiet(); send(true); say('车停下了'); return } if (Walk.apart(o(), C.at, you) < 5) { say('车就在旁边'); return } go({ x: you.x, z: you.z, you: true }); say('车正在开过来')
  }
  const people = () => { const all = []; for (const id in Residents.all) { const p = Residents.all[id]; if (p.who && p.who.placed && p.who.group.visible && p.who.pos.y < 66 && !p.who.riding) all.push(spot(p.who.pos)) } if (her && her.placed && !her.riding && her.pos.x < 5000 && Planet.of(her.pos.x).key === key) all.push(spot(her.pos)); return all }
  let gates = null
  function pedals (dt, you) { // what the car itself does this moment
    const c = C.at; if (think) { const end = performance.now() + 5; do { const q = think.next(); if (q.done) { think = null; if (q.value) pilot = new Drive.Pilot(q.value); else { quiet(); say('那里开不过去'); return null } break } } while (performance.now() < end); return { hold: true } }
    if (!pilot) return { hold: true }
    if (!gates && Traffic.gates) gates = Traffic.gates(); const now = Date.now(); const near = spot(c); const close = (v, k) => v[0] * near[0] + v[1] * near[1] + v[2] * near[2] > k
    const list = people(); if (!C.on && you) list.push(spot(you))
    const ctl = pilot.tick(o(), c, { gates: (gates || []).filter((g) => close(g.v, 0.98)).map((g) => ({ v: g.v, shut: Train.soon(now, g.v) })), people: list, cars: Traffic.about(near) }, dt)
    if (goal.you && you && pilot.says === '前面有人' && abs(c.v) < 0.12 && Walk.apart(o(), c, you) < 5) { quiet(); send(true); say('车到了'); Rumble.feel(160, 0.25, 0, 4); return { hold: true } } // it is you it waits for
    if (ctl === null) { const { name, you: mine } = goal; quiet(); send(true); say(mine ? '车到了' : `到了${name ? ' ' + name : ''}`); Rumble.feel(160, 0.25, 0, 4); return { hold: true } }
    if (ctl === false) { if (anew < 2) { go(goal, true); return { hold: true } } quiet(); say('它自己过不去，换你来开'); return { hold: true } }
    return ctl
  }

  // ----- at the wheel; true while you are in it (steer.js) -----
  C.steer = (dt, me, keys, you, state, first, cam) => {
    const on = /drive/.test(state.pose || '') && !!C.at
    if (on !== C.on) { C.on = on; Pad.wheel = 0; if (on) { kept = cam.far; if (cam.far >= 1.3) cam.far = max(6, cam.far); quiet(); me.yaw = C.at.yaw; me.pitch = first ? -0.06 : -0.2; hum(true); Rumble.feel(110, 0.3, 0.1, 3); setTimeout(() => { if (C.on) Rumble.feel(140, 0.2, 0, 3) }, 190) } else { if (cam.far >= 1.3) cam.far = max(1.3, kept); C.at.v = 0; quiet(); leave = false; hum(false); keys.jump = false; you.group.scale.setScalar(Measure.YOU) } block() }
    if (!on) return false
    const c = C.at; const stick = keys.stick ? [-sin(keys.stick[0]), cos(keys.stick[0])].map((q) => q * max(0, (keys.stick[1] - 0.35) / 0.65)) : [0, 0]; const [lt, rt] = Pad.pull || [0, 0]
    let turn = -stick[0] + (keys.left ? 1 : 0) - (keys.right ? 1 : 0); let gas = rt - lt + (keys.forward ? (keys.sprint ? 1 : 0.55) : 0) - (keys.back ? 1 : 0); turn = max(-1, min(1, turn)); gas = max(-1, min(1, gas))
    if (chosen && Guide.goal) { chosen = false; C.auto() } else if (chosen && !Globe.big()) chosen = false
    if (C.self && (abs(gas) > 0.2 || abs(turn) > 0.35 || keys.jump)) { quiet(); say('换你来开') }
    if (gas > 0.2 || abs(turn) > 0.6) leave = false
    let ctl = C.self ? pedals(dt) || { hold: true } : { gas, turn, hold: !!keys.jump }; if (leave) { ctl = { hold: true, turn: 0 }; if (abs(c.v) < 0.12) { leave = false; send(true); emit('act') } }
    if (!C.self && Drive.saves(o(), c, people())) { ctl = { hold: true, turn }; if (performance.now() - saved > 2500) { say('前面有人，它自己刹住了'); Rumble.feel(150, 0.5, 0.2, 4) } saved = performance.now() } // it brakes for people, whoever drives
    const was = c.yaw; const v0 = c.v; move(c, ctl, dt); feel(c, v0, dt); held = abs(c.v) > 0.3 ? 2 : 1; Pad.wheel = held

    // the camera goes round with it; left alone for a moment it settles behind
    const now = performance.now(); if (abs(me.yaw - look[0]) > 1e-4 || abs(me.pitch - look[1]) > 1e-4) touched = now; me.yaw += Drive.wrap(c.yaw - was)
    if (now - touched > 1300 && abs(c.v) > 0.6 && !Globe.big()) { const k = 1 - exp(-dt * 2.2); me.yaw += Drive.wrap(c.yaw - me.yaw) * k; me.pitch += ((first ? -0.05 : -0.2) - me.pitch) * k } look = [me.yaw, me.pitch]
    const p = Drive.beside(o(), c, 1, CarModel.SEAT[0] * CarModel.SIZE, -CarModel.SEAT[2] * CarModel.SIZE); you.lead({ x: p.x, y: c.y + CarModel.SEAT[1] * CarModel.SIZE, z: p.z }, c.yaw, 0, first ? me.pitch : 0, 'sit+drive'); you.group.scale.setScalar(Measure.YOU * CarModel.YOU)
    send(); if (abs(Drive.wrap((C.told || 0) - me.yaw)) > 0.03) emit('me', { yaw: C.told = me.yaw, pitch: me.pitch }); return true
  }
  function move (c, ctl, dt) {
    for (let left = dt; left > 0; left -= 0.034) { const d = min(left, 0.034); const r = Drive.step(o(), c, ctl, d); if (r.hit > 0.9) { crash(r.hit); if (C.on) Rumble.knock(min(1, r.hit / 9)) } else if (r.scrape > 1.5 && C.on) Rumble.feel(60, 0.3, 0.1, 2); if (r.bump && C.on && abs(c.v) > 1) Rumble.bump(min(1, r.bump * 2.2 * abs(c.v) / 6)) }
    const y = c.y; Train.aside(Date.now(), c, 2.1); c.y = y; brakes = ctl.hold || (ctl.gas || 0) < -0.1 && c.v > 0.1 ? 1 : 0; blink = abs(c.steer) > 0.3 && abs(c.v) < 5 && (C.self || abs(ctl.turn || 0) > 0.6) ? sign(c.steer) : 0
  }
  // an engine that pulls is felt as soft beats, one that rolls hardly at all
  function feel (c, v0, dt) { const pull = (abs(c.v) - abs(v0)) / max(dt, 0.004); beat -= dt; if (beat < 0 && pull > 0.8 && abs(c.v) > 0.2) { beat = 0.26; Rumble.feel(70, 0.05 + min(0.12, pull * 0.018), 0, 1) } else if (beat < 0 && abs(c.v) > 0.6) Rumble.road(abs(c.v), dt, 'tar', 1) }
  const send = (now = false) => { const t = performance.now(); const c = C.at; if (!now && (t - sent < 48 || (abs(c.v) < 0.004 && C.still && t - sent < 1500))) return; C.still = abs(c.v) < 0.004; sent = t; to = { ...c }; emit('car', { x: c.x, y: c.y, z: c.z, yaw: c.yaw, v: c.v, steer: c.steer || 0, tilt: c.tilt || 0, self: C.self }) }

  C.why = () => (think ? '想路' : pilot ? pilot.think ? '想掉头' : pilot.says || (pilot.turns ? '掉头' : '开') : '') // what it is about just now

  C.key = (code, you) => {
    if (code === 'Digit3') { C.call(you); return true } if (!C.on) return false
    if (code === 'KeyQ') C.auto(); else if (code === 'KeyF') horn(); else if (code === 'KeyE' && abs(C.at.v) > 0.5) leave = true; else if (code === 'Digit1' || code === 'Digit2') return true; else return false; return true
  }
  C.click = () => { if (!C.on) return false; horn(); return true }

  // ----- what one sees -----
  C.show = (scene, dt, here, first, night, you, viewer) => {
    if (!C.at || !Walk.data.home) return; const c = C.at
    if (!C.on) { // left standing, called, or driven in another window
      if (C.self) { const ctl = you && Planet.of(you.x).key === key ? pedals(dt, you) : (quiet(), null); move(c, ctl || { hold: true }, dt); block(); if (C.self) send(); else send(true) } else if (to) { const k = 1 - exp(-dt * 12); c.x += (to.x - c.x) * k; c.z += (to.z - c.z) * k; c.y += (to.y - c.y) * k; c.yaw += Drive.wrap(to.yaw - c.yaw) * k; c.v = to.v; c.steer = to.steer; c.tilt = to.tilt }
    }
    if (here !== key) { if (parts) parts.group.visible = false; hum(false); return }
    if (!parts) { parts = CarModel.build(); scene.add(parts.group) } const g = parts.group; g.visible = true; Shapes.move(g, c.x, c.y, c.z); g.position.set(c.x, c.y, c.z); g.rotation.y = c.yaw; g.rotation.x = c.tilt || 0
    spin -= c.v * dt / (0.232 * CarModel.SIZE); for (const w of parts.wheels) w.rotation.x = spin; for (const f of parts.fronts) f.rotation.y = c.steer || 0; parts.wheel.rotation.z = (c.steer || 0) * 2.4; CarModel.turned = (c.steer || 0) * 2
    const awake = C.on || C.self || abs(c.v) > 0.1; const dark = night > 0.35; parts.head.material.color.setHex(awake ? 0xffffff : 0x8d97a6); parts.beam.visible = awake && dark; parts.beam.material.opacity = min(1, night); parts.tail.material.color.setHex(awake && brakes ? 0xff2a35 : awake && dark ? 0xb8141f : 0x6a0d15)
    const wink = blink && performance.now() % 760 < 390; parts.left.material.color.setHex(wink && blink > 0 ? 0xffb03a : 0x5a3a12); parts.right.material.color.setHex(wink && blink < 0 ? 0xffb03a : 0x5a3a12)
    Traffic.yours({ v: spot(c), t: nose(c), long: Drive.LONG, wide: Drive.WIDE }); C.away = viewer ? Walk.apart(o(), c, viewer) : 99; CarModel.inside(parts, C.on && first); if (C.on && first) screen(night); hum(awake)
  }
  C.mark = () => (C.at ? { x: C.at.x - o().mid[0], z: C.at.z - o().mid[1] } : { x: 0, z: 0 }) // for the map
  // the large screen: the streets about it, the way it takes, how fast
  function screen (night) {
    const t = performance.now(); if (t - drew < 200) return; drew = t; const c = C.at; const v = spot(c); const n = nose(c); const r = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]]; const R = o().r + 1; const see = (q) => { const d = [q[0] - v[0], q[1] - v[1], q[2] - v[2]]; return [330 + (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) * R * 11, 200 - (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) * R * 11] }
    parts.screen.redraw((x, W, H) => {
      const pale = night < 0.35; x.fillStyle = pale ? '#e9edf2' : '#161b24'; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = pale ? '#ffffff' : '#3a4454'
      for (const e of Drive.net().edges) { const m = e.a.v; if (m[0] * v[0] + m[1] * v[1] + m[2] * v[2] < 0.78) continue; const [a, b] = [see(e.a.v), see(e.b.v)]; x.lineWidth = e.s.avenue ? 30 : 20; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke() }
      if (pilot) { x.strokeStyle = '#3f7fd6'; x.lineWidth = 9; x.beginPath(); for (let i = pilot.i; i < min(pilot.line.length, pilot.i + 90); i += 2) { const [a, b] = see(pilot.line[i].v); if (i === pilot.i) x.moveTo(a, b); else x.lineTo(a, b) } x.stroke() }
      x.fillStyle = '#d23b3b'; x.beginPath(); x.moveTo(330, 180); x.lineTo(343, 214); x.lineTo(330, 206); x.lineTo(317, 214); x.fill()
      x.fillStyle = pale ? '#f7f9fb' : '#0e1218'; x.fillRect(0, 0, 150, H); x.fillStyle = pale ? '#1c232e' : '#e8edf4'; x.textAlign = 'center'; x.font = '600 76px Arial'; x.fillText(String(Math.round(abs(c.v) * 5.5)), 75, 104); x.font = '22px Arial'; x.fillText('km/h', 75, 134); x.font = '600 26px Arial'; for (const [i, g] of ['P', 'R', 'D'].entries()) { x.globalAlpha = (abs(c.v) < 0.1 ? 0 : c.v < 0 ? 1 : 2) === i ? 1 : 0.28; x.fillText(g, 41 + i * 34, 42) } x.globalAlpha = 1
      if (C.self) { x.fillStyle = '#3f7fd6'; x.beginPath(); x.arc(75, 200, 25, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(75, 200, 14, 0, 7); x.moveTo(61, 200); x.lineTo(89, 200); x.moveTo(75, 200); x.lineTo(75, 214); x.stroke() }
    })
  }

  // ----- what one hears: a soft hum that climbs, the tyres, a horn, a thud -----
  let engine = null
  function hum (on) {
    const { ctx, out } = Sound; if (!ctx) return; const t = ctx.currentTime
    if (!engine) { if (!on) return; const all = ctx.createGain(); all.gain.value = 0; all.connect(out); const [a, b] = ['sine', 'triangle'].map((type) => { const q = ctx.createOscillator(); q.type = type; q.start(); return q }); const soft = ctx.createGain(); soft.gain.value = 0.35; a.connect(all); b.connect(soft); soft.connect(all)
      const n = ctx.sampleRate * 2; const buf = ctx.createBuffer(1, n, ctx.sampleRate); const d = buf.getChannelData(0); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * 0.12; d[i] = low } const tyre = ctx.createBufferSource(); tyre.buffer = buf; tyre.loop = true; tyre.start(); const roll = ctx.createGain(); roll.gain.value = 0; tyre.connect(roll); roll.connect(out); engine = { all, a, b, roll } }
    const v = abs(C.at.v); const far = C.on ? 1 : max(0, 1 - C.away / 12) * 0.7; const loud = on ? far : 0
    engine.a.frequency.setTargetAtTime(150 + v * 46, t, 0.08); engine.b.frequency.setTargetAtTime(302 + v * 93, t, 0.08); engine.all.gain.setTargetAtTime(loud * min(0.03, v * 0.006), t, 0.12); engine.roll.gain.setTargetAtTime(loud * min(0.3, v * 0.028), t, 0.15)
  }
  C.away = 99
  function note (hz, long, peak, type = 'triangle') { const { ctx, out } = Sound; if (!ctx) return; const t = ctx.currentTime; const q = ctx.createOscillator(); const g = ctx.createGain(); q.type = type; q.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.012); g.gain.setValueAtTime(peak, t + long * 0.7); g.gain.exponentialRampToValueAtTime(0.0006, t + long); q.connect(g); g.connect(out); q.start(t); q.stop(t + long + 0.03) }
  function horn () { note(466, 0.24, 0.07, 'square'); note(587, 0.24, 0.06, 'square'); Rumble.feel(80, 0.15, 0, 1) }
  let thud = 0; function crash (v) { const t = performance.now(); if (t - thud < 260) return; thud = t; note(74, 0.2, min(0.5, 0.12 + v * 0.05), 'sine'); note(181, 0.07, min(0.14, v * 0.02), 'square') }
  return C
})()
window.Car = Car
