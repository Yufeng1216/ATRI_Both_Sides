// Your car in the window: driving it (car_drive.js), letting it drive, calling it, and all one sees and hears of it. The window
// is what drives; ../car.js keeps where it stands and tells the others. Keys at the wheel: as on foot, and Q lets it drive by itself
// to the spot chosen on the map, F or a click is the horn (car_horn.js), 3 on foot calls it to you. On a pad: the triggers are the pedals.
/* global CarCharm, CarFeel, CarHorn, CarLamps, CarModel, CarPaint, CarSound, Drive, Shuto, ShutoCars, Globe, Guide, Manners, Measure, Pad, Planet, Residents, Rumble, Shapes, THREE, Traffic, Train, Walk, WeatherCars */
'use strict'
const Car = (() => {
  const C = { at: null, on: false, self: false, gear: 'P', rush: 0 }; // rush: how much wider one sees, the faster
  const { abs, min, max, sin, cos, exp, sign, hypot } = Math; const key = 'tokyo'
  let parts = null; let to = null; let pilot = null; let think = null; let goal = null; let chosen = false; let last = null; let toe = 0; let anew = 0; let sent = 0; let kept = 5; let look = [0, 0]; let touched = -9e9; let brakes = 0; let leave = false; let spin = 0; let push = 0; let jolt = 0; let say = () => {}; let emit = () => {}; let her = null; let blink = 0; let drew = 0; let held = 0; let saved = 0
  const o = () => Planet.get(key); const spot = (p) => Walk.way(o(), p.x, p.z); const nose = (c) => Walk.turned(spot(c), [-sin(c.yaw), 0, -cos(c.yaw)])

  C.start = (socket, tell, atri) => { WeatherCars.yours = () => { if (!C.at || high()) return null; const m = C.mark(); return [m.x, m.z, C.at.yaw] }; say = tell; her = atri; emit = (kind, d) => socket.emit(kind, d); socket.on('car', (d) => { if (!d) return; const mine = d.by === socket.id && performance.now() - sent < 600; if (mine && C.at) return; to = d; if (!C.at || Walk.apart(o(), C.at, d) > 4) C.at = { ...d }; if (!C.on) C.self = false; block() }) }
  const block = () => { Walk.block = C.at && !C.on ? Drive.block(o(), C.at) : null }

  // ----- by itself -----
  const quiet = () => { pilot = think = goal = null; C.self = chosen = false }
  // on: rather a long way than turning round
  function go (p, on = false) { goal = p; pilot = null; Drive.net(Traffic.graph); think = Shuto.way(Drive, spot(C.at), nose(C.at), spot(p), on, C.at.y); C.self = true; anew = on ? anew + 1 : 0 }
  // on the expressway: where of it. There no one crosses, and nobody gets out: E leads down at the next exit, Q without a goal goes round and round
  C.up = () => (C.at ? Shuto.on(spot(C.at), C.at.y) : null); const high = () => { const q = C.up(); return !!q && q.h > 1 }
  const down = () => { const r = Shuto.exit(C.up()); const [x, z] = Walk.flat(o(), r.v[r.foot]); go({ x, z, name: r.name }); say(`从${r.name}下去`) }
  const round = () => { const line = Shuto.cruise(C.up()); if (!line) { down(); return } goal = { name: '' }; think = null; pilot = new Drive.Pilot(line); C.self = true; anew = 0; say('首都高 自动巡航') }
  const near = (p) => { const s = Drive.nearest(spot(p)); const v = s.e.a.v.map((q, i) => q + (s.e.b.v[i] - q) * s.k); const w = spot(C.at); return Math.hypot(...v.map((q, i) => q - w[i])) * (o().r + 1) < 3.4 } // it stands there already: then it is for the next trip
  C.auto = () => {
    Drive.net(Traffic.graph)
    if (C.self) { quiet(); say('自动驾驶 关'); return }
    if (Guide.goal && !near(Guide.goal)) { go({ x: Guide.goal.x, z: Guide.goal.z, name: Guide.goal.name }); say(`自动驾驶 → ${goal.name || '地图上的点'}`) } else if (C.up()) round(); else { chosen = true; last = Guide.goal; say('在地图上点一个地方，它自己开过去'); Globe.open(true) }
  }
  C.call = (you) => {
    if (!C.at || !you || C.on) return; if (Planet.of(you.x).key !== key || you.y > 70 || you.y < 63) { say('车在东京，它开不过来'); return }
    if (C.self) { quiet(); send(true); say('车停下了'); return } if (Walk.apart(o(), C.at, you) < 5) { say('车就在旁边'); return } go({ x: you.x, z: you.z, you: true }); say('车正在开过来')
  }
  const people = () => { const all = []; for (const id in Residents.all) { const p = Residents.all[id]; if (p.who && p.who.placed && p.who.group.visible && p.who.pos.y < 66 && !p.who.riding) all.push(spot(p.who.pos)) } if (her && her.placed && !her.riding && !C.has(her) && her.pos.x < 5000 && Planet.of(her.pos.x).key === key) all.push(spot(her.pos)); return all }
  let gates = null
  function pedals (dt, you) { // what the car itself does this moment
    const c = C.at; if (think) { const end = performance.now() + 5; do { const q = think.next(); if (q.done) { think = null; if (q.value) pilot = new Drive.Pilot(q.value); else { quiet(); say('那里开不过去'); return null } break } } while (performance.now() < end); return { hold: true } }
    if (!pilot) return { hold: true }
    if (!gates && Traffic.gates) gates = Traffic.gates(); const now = Date.now(); const near = spot(c); const close = (v, k) => v[0] * near[0] + v[1] * near[1] + v[2] * near[2] > k
    const above = high(); const list = above ? [] : people(); if (!above && !C.on && you) list.push(spot(you))
    const ctl = pilot.tick(o(), c, { gates: (above ? [] : gates || []).filter((g) => close(g.v, 0.98)).map((g) => ({ v: g.v, shut: Train.soon(now, g.v) })), stays: !!goal.you, people: above ? list : list.concat(Manners.crossing(near)), meets: above ? null : Manners.meets, cars: above ? ShutoCars.about() : Traffic.about(near) }, dt)
    if (goal.you && you && pilot.says === '前面有人' && abs(c.v) < 0.12 && Walk.apart(o(), c, you) < 5) { quiet(); send(true); say('车到了'); Rumble.feel(160, 0.25, 0, 4); return { hold: true } } // it is you it waits for
    if (ctl === null) { const { name, you: mine } = goal; quiet(); send(true); say(mine ? '车到了' : `到了${name ? ' ' + name : ''}`); Rumble.feel(160, 0.25, 0, 4); return { hold: true } }
    if (ctl === false) { if (anew < 2) { go(goal, true); return { hold: true } } if (free(C.at)) { anew = 0; return { hold: true } } quiet(); say('它自己过不去，换你来开'); return { hold: true } }
    return ctl
  }

  Manners.mine = () => (C.at && Planet.get(key) && !high() ? { v: spot(C.at), t: nose(C.at), long: Drive.LONG, wide: Drive.WIDE, speed: C.at.v } : null); let onFoot = null; Manners.folk = () => (onFoot ? people().concat([spot(onFoot)]) : people())

  // ----- at the wheel; true while you are in it (steer.js) -----
  C.steer = (dt, me, keys, you, state, first, cam) => {
    const on = /drive/.test(state.pose || '') && !!C.at
    if (on !== C.on) { C.on = on; Pad.wheel = 0; if (on) { C.gear = 'P'; kept = cam.far; if (cam.far >= 1.3) cam.far = max(6, cam.far); quiet(); me.yaw = C.at.yaw; me.pitch = first ? -0.06 : -0.2; CarSound.awake(); CarFeel.enter() } else { if (cam.far >= 1.3) cam.far = max(1.3, kept); C.at.v = 0; quiet(); leave = false; CarSound.asleep(); keys.jump = false; you.group.scale.setScalar(Measure.YOU) } block() }
    if (!on) { CarHorn.tick(false); return false }
    CarHorn.tick(true); const c = C.at; const stick = keys.stick ? [-sin(keys.stick[0]), cos(keys.stick[0])].map((q) => q * max(0, (keys.stick[1] - 0.35) / 0.65)) : [0, 0]; const [lt, rt] = Pad.pull || [0, 0]
    let turn = -stick[0] + (keys.left ? 1 : 0) - (keys.right ? 1 : 0); const foot = (keys.forward ? (keys.sprint ? 1 : 0.6) : 0) - (keys.back ? 1 : 0); toe = foot ? toe * foot < 0 ? 0 : toe + max(-dt * 2.6, min(dt * 2.6, foot - toe)) : 0; let gas = rt - lt + toe; turn = max(-1, min(1, turn)); gas = max(-1, min(1, gas))
    if (chosen && Guide.goal && Guide.goal !== last) { chosen = false; C.auto() } else if (chosen && !Globe.big()) chosen = false
    if (C.self && (abs(gas) > 0.2 || abs(turn) > 0.35 || keys.jump)) { quiet(); say('换你来开') }
    if (gas > 0.2 || abs(turn) > 0.6) leave = false
    let ctl = C.self ? pedals(dt) || { hold: true } : { gas, turn, hold: !!keys.jump }; if (leave) { ctl = { hold: true, turn: 0 }; if (abs(c.v) < 0.12) { leave = false; send(true); emit('act') } }
    if (!C.self && !high() && Drive.saves(o(), c, people())) { ctl = { hold: true, turn }; if (performance.now() - saved > 2500) { say('前面有人，它自己刹住了'); Rumble.feel(150, 0.5, 0.2, 4) } saved = performance.now() } // it brakes for people, whoever drives
    const was = c.yaw; const v0 = c.v; move(c, ctl, dt); C.gear = shift(c, C.self || ctl.hold ? 0 : ctl.gas || 0); push = ctl.pose ? 0 : ctl.hold ? (abs(c.v) > 0.3 ? -0.6 : 0) : ctl.gas || 0; const w = CarSound.weather(); CarFeel.tick(c, ctl.hold && abs(c.v) > 0.5 ? -0.8 : push, v0, dt, seam(c) ? 'tar' : Rumble.under(c), max(w.snow || 0, 0.5 * (w.wet || 0))); held = abs(c.v) > 0.3 ? 2 : 1; Pad.wheel = held

    // the camera goes round with it; left alone for a moment it settles behind
    const now = performance.now(); if (abs(me.yaw - look[0]) > 1e-4 || abs(me.pitch - look[1]) > 1e-4) touched = now; me.yaw += Drive.wrap(c.yaw - was)
    if (now - touched > 1300 && abs(c.v) > 0.6 && !Globe.big() && !(window.Vr && Vr.on)) { /* with a headset on only your own head looks elsewhere */ const k = 1 - exp(-dt * 2.2); me.yaw += Drive.wrap(c.yaw - me.yaw) * k; me.pitch += ((first ? -0.05 : -0.2) - me.pitch) * k } look = [me.yaw, me.pitch]
    const p = Drive.beside(o(), c, 1, CarModel.SEAT[0] * CarModel.SIZE, -CarModel.SEAT[2] * CarModel.SIZE); you.lead({ x: p.x, y: c.y + (CarModel.SEAT[1] + CarModel.LIFT) * CarModel.SIZE, z: p.z }, c.yaw, 0, first ? me.pitch : 0, 'sit+drive'); you.group.scale.setScalar(Measure.YOU * CarModel.YOU)
    send(); if (abs(Drive.wrap((C.told || 0) - me.yaw)) > 0.03) emit('me', { yaw: C.told = me.yaw, pitch: me.pitch }); return true
  }
  // P, R or D as in a real one: R from the moment you want to go back, D likewise; it keeps the gear while it waits, and only when nobody has touched anything for a while is it parked
  let seams = 0; const seam = (c) => { const q = C.up(); if (!q || q.h < 1) return false; const n = Math.floor(q.s / 9); if (n !== seams && abs(c.v) > 3) { CarFeel.kerb(0.05); CarSound.kerb(0.05) } seams = n; return true } // the gaps in the deck: two soft beats, front and back
  let rolled = -9e9
  function shift (c, foot) {
    const now = performance.now(); const least = C.self ? 0.08 : 1; const go = c.v > least || (foot > 0.1 && c.v > -0.1); const back = c.v < -least || (foot < -0.1 && c.v < 0.1); if (go || back || abs(c.v) > 0.08 || (C.self && (pilot || think))) rolled = now
    return back ? 'R' : go ? 'D' : now - rolled > 3500 ? 'P' : C.gear === 'P' && C.self ? 'D' : C.gear
  }
  // Caught at the roadside: the pedal is down and it does not come away. Then it is set free, softly, onto the nearest spot where it stands clear.
  let tried = 0; let since = null; let lift = null
  function free (c) { const q = Drive.freed(o(), c); if (!q) return false; lift = { from: { ...c }, to: q, k: 0 }; c.v = 0; tried = 0; since = null; return true }
  function caught (c, ctl, dt) {
    if (lift) { lift.k = min(1, lift.k + dt / 0.8); const s = lift.k * lift.k * (3 - 2 * lift.k); const { from, to: q } = lift; for (const a of ['x', 'y', 'z']) c[a] = from[a] + (q[a] - from[a]) * s; c.yaw = Drive.wrap(from.yaw + Drive.wrap(q.yaw - from.yaw) * s); c.v = 0; c.steer = 0; if (lift.k === 1) { lift = null; if (C.self && goal) go(goal, true) } return true }
    const push = !ctl.hold && !ctl.pose && (abs(ctl.gas || 0) > 0.25 || (ctl.want || 0) > 0.5); if (!push) { tried = max(0, tried - dt * 0.5); since = null; return false }
    if (!since || Walk.apart(o(), c, since) > 0.35) { since = { x: c.x, z: c.z }; tried = 0; return false }
    tried += dt; if (tried > 1.3 && free(c)) { if (C.on) say('车卡住了，挪出来了'); return true } return false
  }
  function move (c, ctl, dt) {
    if (caught(c, ctl, dt)) return
    for (let left = dt; left > 1e-5;) { const d = min(left, 0.034, 0.32 / max(1, abs(c.v))); left -= d; const r = Drive.step(o(), c, ctl, d); if (r.hit > 0.9) { crash(r.hit); if (C.on) CarFeel.crash(min(1, r.hit / 9)) } else if (r.scrape > 1.5 && C.on) CarFeel.scrape(min(1, r.scrape / 8), (c.steer || 0) > 0); if (r.bump && C.on && abs(c.v) > 1 && performance.now() - jolt > 240) { jolt = performance.now(); const k = min(1, r.bump * 2.2 * abs(c.v) / 6); CarFeel.kerb(k); CarCharm.knock(k); CarSound.kerb(k * 0.3) } }
    if (!high()) { const y = c.y; Train.aside(Date.now(), c, 2.1); c.y = y } brakes = ctl.hold || (ctl.gas || 0) < -0.1 && c.v > 0.1 ? 1 : 0; blink = abs(c.steer) > 0.3 && abs(c.v) < 5 && (C.self || abs(ctl.turn || 0) > 0.6) ? sign(c.steer) : 0
  }
  const send = (now = false) => { const t = performance.now(); const c = C.at; if (!now && (t - sent < 48 || (abs(c.v) < 0.004 && C.still && t - sent < 1500))) return; C.still = abs(c.v) < 0.004; sent = t; to = { ...c }; emit('car', { x: c.x, y: c.y, z: c.z, yaw: c.yaw, v: c.v, steer: c.steer || 0, tilt: c.tilt || 0, self: C.self }) }

  C.why = () => (think ? '想路' : pilot ? pilot.think ? '想掉头' : pilot.says || (pilot.turns ? '掉头' : '开') : '') // what it is about just now

  C.key = (code, you) => {
    if (code === 'Digit3') { C.call(you); return true } if (!C.on) return false
    if (code === 'KeyQ') C.auto(); else if (code === 'KeyF') CarHorn.start(Pad.on ? '' : 'key'); else if (code === 'KeyE' && C.up()) down(); else if (code === 'KeyE' && abs(C.at.v) > 0.5) leave = true; else if (code === 'Digit1' || code === 'Digit2') return true; else return false; return true
  }
  C.click = () => { if (!C.on) return false; CarHorn.start('mouse'); return true }

  // ----- what one sees -----
  C.show = (scene, dt, here, first, night, you, viewer) => {
    onFoot = !C.on && you && Planet.of(you.x).key === key && you.y > 63 && you.y < 66 ? you : null; if (!C.at || !Walk.data.home) return; const c = C.at
    if (!C.on) { // left standing, called, or driven in another window
      if (C.self) { const ctl = you && Planet.of(you.x).key === key ? pedals(dt, you) : (quiet(), null); move(c, ctl || { hold: true }, dt); block(); if (C.self) send(); else send(true) } else if (to) { const k = 1 - exp(-dt * 12); c.x += (to.x - c.x) * k; c.z += (to.z - c.z) * k; c.y += (to.y - c.y) * k; c.yaw += Drive.wrap(to.yaw - c.yaw) * k; c.v = to.v; c.steer = to.steer; c.tilt = to.tilt }
    }
    C.rush += ((C.on ? 11 * min(1, max(0, abs(c.v) - 7) / 19) : 0) - C.rush) * (1 - exp(-dt * 3)); if (C.rush < 0.02) C.rush = 0
    if (here !== key) { if (parts) { parts.group.visible = false; CarLamps.off() } CarSound.tick(0, 0, 0, false, dt); return }
    if (!parts) { parts = CarModel.build(); scene.add(parts.group) } const g = parts.group; g.visible = true; Shapes.move(g, c.x, c.y, c.z); g.position.set(c.x, c.y, c.z); g.rotation.y = c.yaw; g.rotation.x = c.tilt || 0
    spin -= c.v * dt / (0.232 * CarModel.SIZE); for (const w of parts.wheels) w.rotation.x = spin; for (const f of parts.fronts) f.rotation.y = c.steer || 0; parts.wheel.rotation.z = (c.steer || 0) * 2.4; if (C.on && first) CarCharm.tick(c, dt); CarModel.turned = (c.steer || 0) * 2
    const awake = C.on || C.self || abs(c.v) > 0.1; const dark = night > 0.35; parts.head.material.color.setHex(awake ? 0xffffff : 0x8d97a6); CarLamps.tick(parts, awake, night > 0.3 ? night : 0, dt); parts.tail.material.color.setHex(awake && brakes ? 0xff2a35 : awake && dark ? 0xb8141f : 0x6a0d15)
    const wink = blink && performance.now() % 760 < 390; parts.left.material.color.setHex(wink && blink > 0 ? 0xffb03a : 0x5a3a12); parts.right.material.color.setHex(wink && blink < 0 ? 0xffb03a : 0x5a3a12)
    Traffic.yours({ v: spot(c), t: nose(c), long: Drive.LONG, wide: Drive.WIDE, h: high() ? c.y - 64 : 0, speed: c.v }); C.away = viewer ? Walk.apart(o(), c, viewer) : 99; CarModel.inside(parts, C.on && first, night); CarPaint.way.value = (CarPaint.way.value + c.v * dt) % 1e4; CarPaint.yaw.value = c.yaw; if (C.on && first) screen(night); CarSound.tick(awake ? (C.on ? 1 : max(0, 1 - C.away / 12) * 0.7) : 0, c.v, C.on ? push : 0, C.on && first, dt); if (C.on) CarSound.wink(!!wink)
  }
  C.mark = () => (C.at ? { x: C.at.x - o().mid[0], z: C.at.z - o().mid[1] } : { x: 0, z: 0 }) // for the map
  // the large screen: the streets about it, the way it takes, how fast
  function screen (night) {
    const t = performance.now(); if (t - drew < 200) return; drew = t; const c = C.at; const v = spot(c); const n = nose(c); const r = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]]; const R = o().r + 1; const see = (q) => { const d = [q[0] - v[0], q[1] - v[1], q[2] - v[2]]; return [330 + (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) * R * 11, 200 - (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]) * R * 11] }
    parts.screen.redraw((x, W, H) => {
      const pale = night < 0.35; x.fillStyle = pale ? '#e9edf2' : '#161b24'; x.fillRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = pale ? '#ffffff' : '#3a4454'
      for (const e of Drive.net().edges) { const m = e.a.v; if (m[0] * v[0] + m[1] * v[1] + m[2] * v[2] < 0.78) continue; const [a, b] = [see(e.a.v), see(e.b.v)]; x.lineWidth = e.s.avenue ? 30 : 20; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke() }
      if (C.up()) { x.strokeStyle = pale ? '#9fcfbd' : '#2f6f5c'; x.lineWidth = 34; for (const q of Shuto.strips) { x.beginPath(); let pen = false; for (let i = 0; i <= q.n; i += 2) { const p = q.v[q.at(i)]; if (p[0] * v[0] + p[1] * v[1] + p[2] * v[2] < 0.86) { pen = false; continue } const a = see(p); if (pen) x.lineTo(...a); else x.moveTo(...a); pen = true } x.stroke() } }
      if (pilot) { x.strokeStyle = '#3f7fd6'; x.lineWidth = 9; x.beginPath(); for (let i = pilot.i; i < min(pilot.line.length, pilot.i + 90); i += 2) { const [a, b] = see(pilot.line[i].v); if (i === pilot.i) x.moveTo(a, b); else x.lineTo(a, b) } x.stroke() }
      x.fillStyle = '#d23b3b'; x.beginPath(); x.moveTo(330, 180); x.lineTo(343, 214); x.lineTo(330, 206); x.lineTo(317, 214); x.fill()
      x.fillStyle = pale ? '#f7f9fb' : '#0e1218'; x.fillRect(0, 0, 150, H); x.fillStyle = pale ? '#1c232e' : '#e8edf4'; x.textAlign = 'center'; x.font = '600 76px Arial'; x.fillText(String(Math.round(abs(c.v) * 5.5)), 75, 104); x.font = '22px Arial'; x.fillText('km/h', 75, 134); x.font = '600 24px Arial'; for (const [i, g] of ['P', 'R', 'D'].entries()) { const lit = C.gear === g; const at = 41 + i * 34; if (lit) { x.fillStyle = '#3f7fd6'; x.beginPath(); x.moveTo(at, 17); x.arc(at, 33, 16, -Math.PI / 2, Math.PI * 1.5); x.fill() } x.fillStyle = lit ? '#ffffff' : pale ? '#1c232e' : '#e8edf4'; x.globalAlpha = lit ? 1 : 0.3; x.fillText(g, at, 42); x.globalAlpha = 1 } x.fillStyle = pale ? '#1c232e' : '#e8edf4'
      if (C.self) { x.fillStyle = '#3f7fd6'; x.beginPath(); x.arc(75, 200, 25, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(75, 200, 14, 0, 7); x.moveTo(61, 200); x.lineTo(89, 200); x.moveTo(75, 200); x.lineTo(75, 214); x.stroke() }
    })
  }

  // ATRI in the seat beside yours: she goes where the car is drawn, not where word of it came from
  C.has = (who) => /\bcar\b/.test(who.pose || '')
  C.carry = (who) => { if (!C.at || !C.has(who)) return; const p = Drive.beside(o(), C.at, -1, CarModel.SEAT[0] * CarModel.SIZE, -CarModel.SEAT[2] * CarModel.SIZE); who.lead({ x: p.x, y: C.at.y + (CarModel.SEAT[1] + (who.meshes ? 0 : CarModel.LIFT)) * CarModel.SIZE, z: p.z }, C.at.yaw, 0, who.pitch, who.pose) }

  C.away = 99; const crash = CarSound.crash
  return C
})()
window.Car = Car
