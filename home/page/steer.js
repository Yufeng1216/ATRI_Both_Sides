// You, moved by the keys: every frame a step over the ball (walk.js), told to ../guest.js, which
// tells the others. Only when the world puts you somewhere (a planet, the cat bus) or another
// window moves you does this one follow.
/* global Car, Doors, Planet, Train, Walk */
'use strict'
/* global Carry, Rumble */
const Steer = (() => {
  const S = { put: -1 }; const at = { x: 2.5, y: 64, z: 6.5, yaw: 0, fall: 0 }; const told = {}; let state = null; let sent = 0; let mine = -9e9; let rose = 0; let face = 0
  S.heard = (s, me, id) => {
    const leaving = state && /cab/.test(state.pose) && s && !/cab/.test(s.pose)
    state = s; if (!s) return
    const set = s.put !== S.put; if (!set && (!s.by || s.by === id || performance.now() - mine < 400)) return
    if (!me.on || S.put === -1 || (!leaving && s.by && s.by !== id)) { me.yaw = s.yaw; if (s.tilt !== undefined) me.pitch = s.tilt }
    S.put = s.put; at.x = s.pos.x; at.y = s.pos.y; at.z = s.pos.z; at.fall = 0; face = s.face === undefined ? s.yaw : s.face; Object.assign(told, { x: at.x, y: at.y, z: at.z, yaw: s.yaw, face, pitch: me.pitch })
  }
  // first: through your own eyes. Otherwise you turn to where you go: back is towards the camera.
  S.tick = (dt, me, keys, you, away, first, emit, cam) => {
    if (!me.on || !state || !Walk.data.home || !Planet.LIST[0]) return
    if (!away && Car.steer(dt, me, keys, you, state, first, cam)) { Carry.tick(dt, keys, at, true); return } // at the wheel of your car
    Rumble.ride(state.pose || '', dt)
    if (away || state.sat || /cab/.test(state.pose)) { Carry.tick(dt, keys, at, true); you.set(state); if (state.sat && (Walk.push(keys) || keys.jump) && performance.now() - rose > 500) { rose = performance.now(); emit('up') } if (!away && Math.abs(told.look - me.yaw) > 0.02) emit('me', { yaw: told.look = me.yaw, pitch: me.pitch }); told.look = told.look === undefined ? me.yaw : told.look; return } // carried
    Carry.tick(dt, keys, at, false); at.yaw = me.yaw; keys.free = !first; let pace = 0; for (let left = dt; left > 0; left -= 0.034) pace = Walk.step(Planet.of(at.x), at, keys, Math.min(left, 0.034)); if (at.y < 70 && at.y > 63 && Planet.of(at.x).key === 'tokyo') Train.aside(Date.now(), at); const turned = at.yaw - me.yaw; me.yaw = at.yaw
    Rumble.walk(dt, at, pace); const push = Walk.push(keys)
    if (first) face = me.yaw; else { face += turned; if (push) { const to = me.yaw + push[0] - face; face += Math.atan2(Math.sin(to), Math.cos(to)) * (1 - Math.exp(-dt * 12)) } }
    you.lead(at, face, pace, first ? me.pitch : 0, at.wet ? 'swim' : Carry.pose())
    const now = performance.now(); if (now - sent < 45) return
    const moved = Math.hypot(at.x - told.x, at.y - told.y, at.z - told.z) > 0.004 || Math.abs(at.yaw - told.yaw) > 0.004 || Math.abs(face - told.face) > 0.01 || Math.abs(me.pitch - told.pitch) > 0.01
    if (moved) { sent = mine = now; Object.assign(told, { x: at.x, y: at.y, z: at.z, yaw: at.yaw, face, pitch: me.pitch }); emit('me', { ...told, wet: !!at.wet, put: S.put }) }
  }
  fetch('ground').then((r) => r.arrayBuffer()).then((b) => { Walk.load(new Uint8Array(b)); Doors.fresh() }); fetch('sight').then((r) => r.arrayBuffer()).then((b) => Eye.load(new Uint8Array(b)))
  return S
})()
window.Steer = Steer
