// Where a sound is, so that one hears it with one's eyes shut (sound.js: Sound.at, Sound.move). From its side as two ears hear it, a little more so
// than in truth; duller the further off, duller still behind one's back; muffled when there is a house between; and the street
// answers: what is close by is dry, what is far away is mostly echo off the walls. Whoever makes a sound only says where, and how loud.
/* global Planet, THREE, Walk */
'use strict'
const SoundSpace = (() => {
  const A = {}; const { min, max, exp, pow } = Math; const DEAR = 26 // blocks after which hardly any brightness is left
  // the street: a few clear answers from left and right, then a tail. The same in a real context and one that is only reckoned out (tests)
  A.street = (ctx) => {
    const n = Math.floor(ctx.sampleRate * 1.5); const b = ctx.createBuffer(2, n, ctx.sampleRate); let seed = 23; const dice = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 1073741823 - 1 }
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += (dice() - low) * 0.5; const u = i / n; d[i] = i < ctx.sampleRate * 0.03 ? 0 : low * 0.5 * pow(1 - u, 4) } for (const [ms, k] of (c ? [[13, 0.5], [29, 0.62], [47, 0.34], [83, 0.3], [131, 0.18]] : [[19, 0.6], [37, 0.44], [61, 0.4], [97, 0.22], [149, 0.16]])) { const at = Math.floor(ms / 1000 * ctx.sampleRate); for (let i = 0; i < 40; i++) d[at + i] += dice() * k * (1 - i / 40) } }
    const hall = ctx.createConvolver(); hall.buffer = b; return hall
  }
  // ----- the field round you: four spots, a few steps off, that stay where they are when you turn your head. Out of them come the echoes, and
  // very quietly the air of the place itself: a town far off, wind, never quite the same on two sides -----
  const ROUND = [[-5, -5], [5, -5], [5, 5], [-5, 5]] // east, north from the ear
  function stage ({ ctx, out }) {
    const air = A.street(ctx); const sides = ctx.createChannelSplitter(2); air.connect(sides); const n = Math.floor(ctx.sampleRate * 9); const bed = ctx.createBuffer(1, n, ctx.sampleRate); const d = bed.getChannelData(0); let seed = 91; let a = 0; let b = 0
    for (let i = 0; i < n; i++) { seed = (seed * 16807 + 11) % 2147483647; const w = seed / 1073741823 - 1; a += (w - a) * 0.02; b += (w - b) * 0.15; d[i] = a * 2.6 + b * 0.35 } for (let i = 0; i < 9000; i++) { const k = i / 9000; d[i] = d[i] * k + d[n - 9000 + i] * (1 - k) } // (it closes on itself)
    const field = ROUND.map((_, k) => {
      const pan = ctx.createPanner(); pan.panningModel = 'HRTF'; pan.rolloffFactor = 0; pan.connect(out); const late = ctx.createDelay(0.1); late.delayTime.value = [0, 0.004, 0.017, 0.023][k]; const wet = ctx.createGain(); wet.gain.value = 1.35; sides.connect(late, k % 2); late.connect(wet); wet.connect(pan)
      const s = ctx.createBufferSource(); s.buffer = bed; s.loop = true; s.loopEnd = (n - 9000) / ctx.sampleRate; const veil = ctx.createBiquadFilter(); veil.type = 'lowpass'; veil.frequency.value = 480; const hum = ctx.createGain(); hum.gain.value = 0; s.connect(veil); veil.connect(hum); hum.connect(pan); s.start(0, k * 2.1); return { pan, hum, veil }
    }); return { air, field }
  }
  // how much of the air of a place there is: { much: 0..1, bright: how much of it is wind and tyres rather than a far rumble }
  A.place = { much: 0, bright: 0.4 }
  let live = []; let hall = null; const at = new THREE.Vector3(); const ear = new THREE.Vector3(9e9, 0, 0); const nose = new THREE.Vector3(0, 0, -1); const right = new THREE.Vector3(1, 0, 0); const spot = new THREE.Vector3()
  // p: { x, y, z } on the planets' map, or { world: [x, y, z] } where it is already known out there
  A.at = (S, p, to) => {
    const { ctx } = S; if (!hall || hall.ctx !== ctx) hall = { ctx, ...stage(S) }; const into = ctx.createGain(); const veil = ctx.createBiquadFilter(); veil.type = 'lowpass'; veil.frequency.value = 12000; veil.Q.value = 0.3; const pan = ctx.createPanner(); pan.panningModel = 'HRTF'; pan.distanceModel = 'linear'; pan.rolloffFactor = 0; const echo = ctx.createGain(); echo.gain.value = 0.1
    into.connect(veil); const side = ctx.createStereoPanner(); veil.connect(pan); pan.connect(side); side.connect(to); veil.connect(echo); echo.connect(hall.air); const o = into.place = { into: new WeakRef(into), veil, pan, side, echo, pos: new THREE.Vector3(), wall: 1, seen: 0 }; live.push(o); A.move(S, into, p); return into
  }
  const put = (o, names, v, t, soft) => names.forEach((n, i) => (soft ? o[n].setTargetAtTime(v[i], t, 0.03) : o[n].setValueAtTime(v[i], t)))
  // Somewhere else: it glides there (A.hears), however seldom its maker says where it is. Too far to have gone there: it fades and comes back there.
  A.move = (S, into, p) => {
    const o = into && into.place; if (!o) return; if (p.world) at.set(...p.world); else Planet.bend(at.set(p.x, p.y || 65.2, p.z)); o.open = !!p.world
    if (!o.goal) { o.goal = at.clone(); o.pos.copy(at); o.jump = 1; lay(S, o, false) } else if (o.pos.distanceTo(at) > 14) { o.next = (o.next || new THREE.Vector3()).copy(at); o.goal.copy(o.pos) } else { o.goal.copy(at); o.next = null }
  }
  const lay = (S, o, soft) => { put(o.pan, ['positionX', 'positionY', 'positionZ'], [o.pos.x, o.pos.y, o.pos.z], S.ctx.currentTime, soft); tune(S, o, soft) }
  const glide = (S, o, dt) => { // a little of the way every picture, without a corner where it starts or stops
    if (o.next) { o.jump = max(0, o.jump - dt * 9); if (!o.jump) { o.pos.copy(o.next); o.goal.copy(o.next); o.next = null; o.pace = null } } else o.jump = min(1, o.jump + dt * 7)
    const v = o.pace || (o.pace = new THREE.Vector3()); const k = 11; spot.copy(o.goal).sub(o.pos).multiplyScalar(k * k * dt).addScaledVector(v, -2 * k * dt); v.add(spot); o.pos.addScaledVector(v, dt); lay(S, o, true)
  }
  // is there a house between: how much of it comes through, 1: all
  function through (pos) {
    if (ear.x > 5000 || typeof Walk === 'undefined') return 1; const o = Planet.LIST.find((q) => at.set(...q.space).distanceTo(ear) < q.r + 60); if (!o || !Walk.data[o.key]) return 1; const mid = at.set(...o.space); let hits = 0
    for (let k = 1; k < 6; k++) { spot.copy(ear).lerp(pos, k / 6).sub(mid); const l = spot.length(); const h = Walk.at(o, [spot.x / l, spot.y / l, spot.z / l]); if (h === 255 && l < o.r + 7) hits++ } // (255: something one cannot climb)
    return hits > 1 ? 0.35 : hits ? 0.6 : 1
  }
  function tune (S, o, soft) {
    const t = S.ctx.currentTime; const far = o.pos.distanceTo(ear); if (far > 5000) return; const front = far > 0.5 ? spot.copy(o.pos).sub(ear).normalize().dot(nose) : 1; const aside = far > 0.5 ? spot.dot(right) : 0; if (!o.open && t - o.seen > 0.25) { o.seen = t; o.block = through(o.pos) } o.wall += ((o.block || 1) - o.wall) * (soft ? 0.08 : 1)
    const bright = max(700, 20000 * exp(-far / DEAR) * (front > 0 ? 1 : 1 + 0.62 * front) * (o.wall < 1 ? o.wall * 0.42 : 1)); const wet = min(0.75, 0.07 + far / 34) * (o.wall < 1 ? 1.25 : 1)
    const set = (param, v) => (soft ? param.setTargetAtTime(v, t, 0.08) : param.setValueAtTime(v, t)); set(o.veil.frequency, bright); set(o.side.pan, aside * 0.42); set(o.echo.gain, wet); const into = o.into.deref(); if (into) set(into.gain, (far < 2.5 ? 1.35 - far * 0.1 : 1.1) * (0.5 + 0.5 * o.wall) * (o.jump === undefined ? 1 : o.jump))
  }
  let was = 0; let turn = 0
  A.hears = (S, head, way, up) => {
    const now = performance.now(); const dt = min(0.05, max(0.001, (now - was) / 1000)); was = now; const leap = ear.distanceTo(head) > 30; if (leap) ear.copy(head); else ear.lerp(head, 1 - exp(-dt * 22)); nose.copy(way); right.crossVectors(way, up); if (++turn % 60 === 0) live = live.filter((o) => o.into.deref()); for (const o of live) glide(S, o, dt)
    if (!hall || hall.ctx !== S.ctx) { if (!S.out) return; hall = { ctx: S.ctx, ...stage(S) } } const o = Planet.LIST.find((q) => at.set(...q.space).distanceTo(ear) < q.r + 70); if (o) spot.copy(ear).sub(at.set(...o.space)).normalize(); else spot.set(0, 1, 0)
    east.set(1, 0, 0).addScaledVector(spot, -spot.x).normalize(); north.crossVectors(east, spot); const t = S.ctx.currentTime // (east and north of where one stands: they do not turn with the head)
    hall.field.forEach((f, k) => { const [a, b] = ROUND[k]; const breath = 0.8 + 0.2 * Math.sin(now / 1000 * (0.13 + 0.05 * k) + k * 1.9); put(f.pan, ['positionX', 'positionY', 'positionZ'], [ear.x + east.x * a + north.x * b + spot.x, ear.y + east.y * a + north.y * b + spot.y, ear.z + east.z * a + north.z * b + spot.z], t, true); f.hum.gain.setTargetAtTime(0.11 * A.place.much * breath, t, 0.6); f.veil.frequency.setTargetAtTime(220 + 900 * A.place.bright * breath, t, 0.8) })
  }
  const east = new THREE.Vector3(); const north = new THREE.Vector3()
  A.count = () => live.length
  return A
})()
window.SoundSpace = SoundSpace
