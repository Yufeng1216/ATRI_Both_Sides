// What is in your hands while the headset is on: the same Xbox pad as ever, or the two controllers that came with the headset, which then answer as if
// they were one (gamepad.js never knows). Only the right stick is another: a push to the side turns you by a step, and you look with your head.
//   Quest: sticks, A B X Y, both triggers and both sticks pressed as on the pad; left grip LB (say something), right grip RB (call);
//   right stick held up: Menu, held down: the map. Right stick pressed, on either: where you look now is straight ahead.
/* global Vr, VrSafe, VrDesk, Pad, Globe, Manual */
'use strict'
window.VrHands = (() => {
  const H = { walks: false, pad: null, kind: '' }; const no = () => ({ pressed: false, value: 0 }); let turned = false; let held = 0; let pressed = false; let shown = null
  const real = () => [...navigator.getGamepads()].find((g) => g && g.connected && g.mapping === 'standard') || null
  const busy = (g) => g.buttons.some((b) => b.pressed || b.value > 0.3) || g.axes.some((a) => Math.abs(a) > 0.3)
  function both (session) { // the two controllers as one pad
    let l = null; let r = null; for (const s of session.inputSources) if (s.gamepad && s.gamepad.buttons.length > 1) { if (s.handedness === 'left') l = s.gamepad; else if (s.handedness === 'right') r = s.gamepad } if (!l && !r) return null
    const b = Array.from({ length: 17 }, no); const from = (g, i, to) => { if (g && g.buttons[i]) b[to] = { pressed: g.buttons[i].pressed, value: g.buttons[i].value } }
    from(l, 0, 6); from(r, 0, 7); from(l, 1, 4); from(r, 1, 5); from(l, 3, 10); from(r, 3, 11); from(r, 4, 0); from(r, 5, 1); from(l, 4, 2); from(l, 5, 3); const a = (g) => (g ? (g.axes.length > 2 ? [g.axes[2], g.axes[3]] : [g.axes[0] || 0, g.axes[1] || 0]) : [0, 0])
    const shake = { effects: [], playEffect: async (kind, { duration = 100, weakMagnitude = 0, strongMagnitude = 0 } = {}) => { for (const g of [l, r]) { const h = g && g.hapticActuators && g.hapticActuators[0]; if (h && h.pulse) h.pulse(Math.min(1, Math.max(weakMagnitude, strongMagnitude)), duration) } } }
    return { connected: true, mapping: 'standard', axes: [...a(l), ...a(r)], buttons: b, vibrationActuator: shake }
  }
  // before the picture: which of the two it is, and what the right stick wants
  H.tick = (dt, session) => {
    const xbox = real(); const quest = both(session); if (quest && busy(quest)) H.kind = 'quest'; else if (xbox && busy(xbox)) H.kind = 'xbox'; const g = H.kind === 'quest' ? quest : H.kind === 'xbox' ? xbox : xbox || quest; H.walks = false; if (!g) { shown = null; VrDesk.leave(); return }
    if (VrDesk.takes(g, dt)) { shown = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, no), vibrationActuator: g.vibrationActuator }; return }
    const buttons = [...g.buttons].map((b) => ({ pressed: b.pressed, value: b.value })); const [lx, ly, rx, ry] = g.axes; const reading = Globe.big() || Manual.shown(); const [sx, sy] = VrSafe.step(lx, ly, Vr.rig.eye, Vr.rig.ground, Vr.rig.yaw + Vr.head.yaw); const mine = [sx, sy, reading ? rx : 0, reading ? ry : 0]
    if (!reading) {
      if (Math.abs(rx) > 0.65 && Math.abs(rx) > Math.abs(ry)) { if (!turned) { turned = true; Vr.turn(Math.sign(rx)) } } else if (Math.abs(rx) < 0.35) turned = false
      if (buttons[11].pressed && !pressed) Vr.centre(); pressed = buttons[11].pressed; buttons[11] = no()
      H.walks = Math.hypot(lx, ly) > 0.2
    } if (g === quest) { if (Math.abs(ry) > 0.85 && Math.abs(rx) < 0.35) { held += dt; if (held > 0.25 && held < 0.4) buttons[ry < 0 ? 9 : 8] = { pressed: true, value: 1 } } else held = 0 }
    shown = { connected: true, mapping: 'standard', axes: mine, buttons, vibrationActuator: g.vibrationActuator }
  }
  Pad.other = () => (Vr.on ? shown : null) // gamepad.js asks here first
  return H
})()
