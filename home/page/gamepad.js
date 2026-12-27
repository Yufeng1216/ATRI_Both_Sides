// An Xbox pad (or any other the browser calls "standard"). Left stick: walk, the further the faster; right stick: look round.
// A jump, X what E does, Y pat, B hug, RT and LT the mouse's two buttons, LB say something, RB call, left stick pressed: run,
// right stick pressed: your own eyes or not, View: the map, cross: louder, softer, earlier, later; with LT held:
// umbrella, scooter, quiet, the real hour; and Y calls your car, B turns the shaking off. Menu: the list of keys (manual.js), with LT held: into this world, or out of it. A pad is taken to be in your hands from the moment it is
// connected till you touch the keyboard. While the pad is in your hands the hints name its buttons (Pad.say). Everything goes the way the keys go.
/* global Globe, Manual */
'use strict'
window.Pad = (() => {
  const P = { on: false }; const DEAD = 0.16
  const KEYS = { 2: 'KeyE', 3: 'KeyQ', 1: 'KeyF', 4: 'KeyV', 5: 'KeyC', 8: 'KeyM', 12: 'Equal', 13: 'Minus', 14: 'BracketLeft', 15: 'BracketRight' }; const HELD = { 1: 'Digit0', 3: 'Digit3', 12: 'Digit1', 13: 'Digit2', 14: 'KeyN', 15: 'Backslash', 8: 'KeyH' } // the cross, and with LT held
  let was = []; let run = false; let used = false; let turn = [0, 0]; const told = []
  // beyond the dead middle, softly from nought: [x, y, how far]
  const stick = (x, y) => { const l = Math.hypot(x, y); if (l < DEAD) return [0, 0, 0]; const k = Math.min(1, (l - DEAD) / (0.95 - DEAD)); return [x / l * k, y / l * k, k] }
  P.say = (text) => (P.on ? text.replace(/(^|\s)E(?=\s)/g, '$1Ⓧ').replace(/(^|\s)Q(?=\s)/g, '$1Ⓨ').replace(/(^|\s)F(?=\s)/g, '$1Ⓑ').replace(/右键/g, 'LT ').replace(/左键/g, 'RT ') : text)
  P.changed = (f) => { told.push(f) } // the hints have to be written again
  const hands = (on) => { if (P.on !== on) { P.on = on; for (const f of told) f() } }
  window.addEventListener('gamepadconnected', (e) => { if (e.gamepad.mapping === 'standard' && !rest) hands(true) }); window.addEventListener('gamepaddisconnected', () => hands(false))
  for (const e of ['keydown', 'pointerdown']) window.addEventListener(e, () => hands(false), true)
  const find = () => (P.hold && P.hold()) ? null : (P.other && P.other()) || (((!rest && document.hasFocus()) || (window.Computer && Computer.held)) && [...navigator.getGamepads()].find((q) => q && q.connected && q.mapping === 'standard')) || null // other: a headset is on (vr_hands.js)
  P.now = () => (P.on && find()) || null
  P.wheel = 0; P.pull = [0, 0] // at the wheel of your car (car.js; 1: it stands, 2: it rolls) the triggers are its pedals
  // left, right: the little motors in the triggers, where a pad has them; where not, a trace of them goes to the grips
  P.rumble = (g, long, weak, strong, left = 0, right = 0) => {
    const v = g.vibrationActuator; if (!v || !v.playEffect) return; const has = (left || right) && v.effects && v.effects.includes('trigger-rumble'); const most = has ? 0 : Math.max(left, right)
    v.playEffect(has ? 'trigger-rumble' : 'dual-rumble', { duration: long, weakMagnitude: Math.min(1, weak + most * 0.3), strongMagnitude: strong, ...(has ? { leftTrigger: left, rightTrigger: right } : {}) }).catch(() => {})
  }

  // Esc lets go of the pad as of the mouse: it is free for other programs then, till you click into the picture again
  let rest = false; let ours = false; const free = document.exitPointerLock.bind(document); document.exitPointerLock = () => { ours = true; free() } // (the map and the typing free the mouse too, but keep the pad)
  P.rest = (on = true) => { rest = on; if (on) hands(false) }
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) rest = false; else if (!ours) setTimeout(() => { if (document.hasFocus() && !document.pointerLockElement) P.rest() }, 150); ours = false })
  window.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'CANVAS') rest = false }, true)

  // keys: those of the keyboard; press(code): as if this one were struck; mouse(what); view(): eyes in or out
  P.tick = (dt, me, cam, keys, press, mouse, view) => {
    keys.stick = null; const g = find(); if (!g) { if (was[0]) keys.jump = false; if (keys.ran) keys.sprint = keys.ran = run = false; was = []; return }
    if (Computer.on && !(P.other && P.other()) && VrDesk.flat(g, dt)) { was = g.buttons.map((b, i) => (i === 6 || i === 7 ? b.value > 0.45 : b.pressed)); keys.jump = false; return } // at the computer in the tower
    P.pull = [6, 7].map((i) => { const v = g.buttons[i].value; return v > 0.04 ? v : 0 })
    const down = g.buttons.map((b, i) => (i === 6 || i === 7 ? b.value > 0.45 : b.pressed)); const struck = (i) => down[i] && !was[i]
    const [lx, ly, far] = stick(g.axes[0], g.axes[1]); const [rx, ry, round] = stick(g.axes[2], g.axes[3]); if (far || round || down.some(Boolean)) hands(true);
    if (struck(9)) { if (down[6] && P.wheel < 2) { used = true; Manual.door() } else Manual.key('Slash') } if (struck(1) && Manual.shown()) { Manual.key('Slash'); was = down; return }
    if (Manual.shown() && struck(0) && Manual.enter()) { was = down; return }
    if (Manual.shown()) { Manual.stick(down[14] ? -1 : down[15] ? 1 : lx * far, down[12] ? -1 : down[13] ? 1 : ly * far, performance.now()); keys.jump = false; was = down; return }
    if (Globe.big()) { // the map: the left stick leads the ring, the right one rolls it, the triggers bring it nearer
      if (far) Globe.point(lx * far * 520 * dt, ly * far * 520 * dt); if (round) Globe.roll(rx * 460 * dt, -ry * 460 * dt); if (struck(7)) Globe.zoom(-1); if (struck(6)) Globe.zoom(1)
      if (struck(0) || struck(2)) Globe.take(); else if (struck(1) || struck(8)) Globe.open(false); keys.jump = keys.sprint = false; was = down; was[0] = false; return
    }
    if (far) keys.stick = [Math.atan2(-lx, -ly), 0.35 + 0.65 * far]; else run = false
    if (struck(10)) run = !run; if (run !== !!keys.ran) { keys.sprint = run; keys.ran = run }
    if (down[0] !== !!was[0]) keys.jump = down[0]
    const ease = 1 - Math.exp(-dt * 18); turn = [turn[0] + (rx * round - turn[0]) * ease, turn[1] + (ry * round - turn[1]) * ease] // gentle near the middle, no jerk
    if (down[6] && P.wheel < 2 && Math.abs(turn[1]) > 0.05) { used = true; cam.intro = false; cam.far = Math.max(me.on ? 0 : 2.5, Math.min(75, cam.far * (1 + turn[1] * 1.6 * dt) + turn[1] * dt)) } else if (Math.abs(turn[0]) + Math.abs(turn[1]) > 0.001) { const o = me.on ? me : cam; o.yaw -= turn[0] * 3 * dt; o.pitch = Math.max(-1.5, Math.min(1.5, o.pitch - turn[1] * 2 * dt)) }
    for (const i in KEYS) if (struck(i)) { if (down[6] && HELD[i] && !(P.wheel && i < 4)) { used = true; press(HELD[i]) } else press(KEYS[i]) }
    if (struck(7)) mouse('hit'); if (!down[6] && was[6]) { if (!used) mouse('use'); used = false } if (struck(11)) view()
    if (struck(1) && !down[6] && !P.wheel && /抱抱/.test(document.getElementById('held').textContent)) P.rumble(g, 380, 0.35, 0.12); was = down
  }
  return P
})()
