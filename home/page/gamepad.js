// An Xbox pad (or any other the browser calls "standard"). Left stick: walk, the further the faster; right stick: look round.
// A jump, X what E does, Y pat, B hug, RT and LT the mouse's two buttons, LB say something, RB call, left stick pressed: run,
// right stick pressed: your own eyes or not, View: the map, cross: louder, softer, earlier, later. Menu: this list, for a
// moment. While the pad is in your hands the hints name its buttons (Pad.say). Everything goes the way the keys go.
/* global Globe */
'use strict'
window.Pad = (() => {
  const P = { on: false }; const DEAD = 0.16
  const KEYS = { 2: 'KeyE', 3: 'KeyQ', 1: 'KeyF', 4: 'KeyV', 5: 'KeyC', 8: 'KeyM', 12: 'Equal', 13: 'Minus', 14: 'BracketLeft', 15: 'BracketRight' }
  const LIST = [['Ⓐ', '跳'], ['Ⓧ', '互动'], ['Ⓨ', '摸摸头'], ['Ⓑ', '抱抱 / 返回'], ['LB', '说一句'], ['RB', '语音聊天'], ['L3', '跑'], ['R3', '第一 / 第三人称'], ['View', '地图'], ['十字键', '音量 时间']]
  const card = document.createElement('div'); card.id = 'pad'; for (const [b, t] of LIST) { const e = document.createElement('div'); const k = document.createElement('b'); k.textContent = b; e.append(k, t); card.append(e) } document.body.append(card)
  const help = (long) => { card.classList.add('on'); clearTimeout(card.t); card.t = setTimeout(() => card.classList.remove('on'), long) }
  let was = []; let run = false; let shown = false; let turn = [0, 0]; let changed = () => {}
  // beyond the dead middle, softly from nought: [x, y, how far]
  const stick = (x, y) => { const l = Math.hypot(x, y); if (l < DEAD) return [0, 0, 0]; const k = Math.min(1, (l - DEAD) / (0.95 - DEAD)); return [x / l * k, y / l * k, k] }
  P.say = (text) => (P.on ? text.replace(/(^|\s)E(?=\s)/g, '$1Ⓧ').replace(/(^|\s)Q(?=\s)/g, '$1Ⓨ').replace(/(^|\s)F(?=\s)/g, '$1Ⓑ').replace(/右键/g, 'LT ').replace(/左键/g, 'RT ') : text)
  P.changed = (f) => { changed = f } // the hints have to be written again
  const hands = (on) => { if (P.on !== on) { P.on = on; changed() } }
  for (const e of ['keydown', 'pointerdown']) window.addEventListener(e, () => hands(false), true)
  P.rumble = (g, long, weak, strong) => { const v = g.vibrationActuator; if (v && v.playEffect) v.playEffect('dual-rumble', { duration: long, weakMagnitude: weak, strongMagnitude: strong }).catch(() => {}) }

  // Esc lets go of the pad as of the mouse: it is free for other programs then, till you click into the picture again
  let rest = false; let ours = false; const free = document.exitPointerLock.bind(document); document.exitPointerLock = () => { ours = true; free() } // (the map and the typing free the mouse too, but keep the pad)
  P.rest = (on = true) => { rest = on; if (on) hands(false) }
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) rest = false; else if (!ours) setTimeout(() => { if (document.hasFocus() && !document.pointerLockElement) P.rest() }, 150); ours = false })
  window.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'CANVAS') rest = false }, true)

  // keys: those of the keyboard; press(code): as if this one were struck; mouse(what); view(): eyes in or out
  P.tick = (dt, me, cam, keys, press, mouse, view) => {
    keys.stick = null; const g = !rest && document.hasFocus() && [...navigator.getGamepads()].find((q) => q && q.connected && q.mapping === 'standard'); if (!g) { if (was[0]) keys.jump = false; if (keys.ran) keys.sprint = keys.ran = run = false; was = []; return }
    const down = g.buttons.map((b, i) => (i === 6 || i === 7 ? b.value > 0.45 : b.pressed)); const struck = (i) => down[i] && !was[i]
    const [lx, ly, far] = stick(g.axes[0], g.axes[1]); const [rx, ry, round] = stick(g.axes[2], g.axes[3]); if (far || round || down.some(Boolean)) hands(true); if (P.on && !shown) { shown = true; help(6000) }
    if (struck(9)) help(5000)
    if (Globe.big()) { // the map: the left stick leads the ring, the right one rolls it, the triggers bring it nearer
      if (far) Globe.point(lx * far * 520 * dt, ly * far * 520 * dt); if (round) Globe.roll(rx * 460 * dt, -ry * 460 * dt); if (struck(7)) Globe.zoom(-1); if (struck(6)) Globe.zoom(1)
      if (struck(0) || struck(2)) Globe.take(); else if (struck(1) || struck(8)) Globe.open(false); keys.jump = keys.sprint = false; was = down; was[0] = false; return
    }
    if (far) keys.stick = [Math.atan2(-lx, -ly), 0.35 + 0.65 * far]; else run = false
    if (struck(10)) run = !run; if (run !== !!keys.ran) { keys.sprint = run; keys.ran = run }
    if (down[0] !== !!was[0]) keys.jump = down[0]
    const ease = 1 - Math.exp(-dt * 18); turn = [turn[0] + (rx * round - turn[0]) * ease, turn[1] + (ry * round - turn[1]) * ease] // gentle near the middle, no jerk
    if (Math.abs(turn[0]) + Math.abs(turn[1]) > 0.001) { const o = me.on ? me : cam; o.yaw -= turn[0] * 3 * dt; o.pitch = Math.max(-1.5, Math.min(me.on ? 1.5 : 0.6, o.pitch - turn[1] * 2 * dt)) }
    for (const i in KEYS) if (struck(i)) press(KEYS[i])
    if (struck(7)) mouse('hit'); if (struck(6)) mouse('use'); if (struck(11)) view()
    if (struck(1) && /抱抱/.test(document.getElementById('held').textContent)) P.rumble(g, 380, 0.35, 0.12); was = down
  }
  return P
})()
