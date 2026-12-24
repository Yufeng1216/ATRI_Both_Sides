// What you take along: 1 an umbrella, whatever the weather (in rain and snow it opens by itself, 1 shuts it then), 2 a kick scooter.
// Both are made to the measure of the block figure and hang on it, so they shrink with it (measure.js). Indoors, in the water, on a
// seat or in a cab the scooter is folded away and comes back by itself.
/* global THREE, Shapes, POSES, Walk */
'use strict'
const Carry = (() => {
  const C = { scooter: false }; const FLOOR = 0.13; const BAR = 1.06; const AHEAD = 0.4 // blocks of the figure: the deck, the grips, the post before it
  const night = 0x2f4084; const cream = 0xf6ecd2; const gold = 0xffd766; const dark = 0x23262e; const steel = 0xc9d2d8
  let thing = null; let wheels = []; let pace = 0; let lean = 0; let was = null; let away = 0; let kick = 0; let you = null

  function build () {
    const g = new THREE.Group(); g.add(Shapes.form((f) => {
      f.box(0.24, 0.035, 0.72, night, 0, FLOOR - 0.018, 0.08); f.box(0.18, 0.006, 0.58, dark, 0, FLOOR + 0.002, 0.1); f.box(0.05, 0.007, 0.05, gold, 0, FLOOR + 0.006, 0.1); f.box(0.12, 0.03, 0.18, night, 0, FLOOR + 0.02, 0.45)
      f.tube([[0, FLOOR - 0.01, -0.26], [0, FLOOR + 0.02, -0.38], [0, 0.24, -0.47]], 0.03, steel); f.tube([[0, 0.09, -0.52], [0, 0.24, -0.47], [0, BAR, -AHEAD]], 0.022, steel); f.tube([[0, 0.42, -0.455], [0, 0.6, -0.437]], 0.032, cream)
      f.tube([[-0.29, BAR, -AHEAD], [0.29, BAR, -AHEAD]], 0.018, steel); for (const k of [-1, 1]) f.tube([[k * 0.17, BAR, -AHEAD], [k * 0.31, BAR, -AHEAD]], 0.03, dark); f.ball(0.035, gold, 0.1, BAR + 0.035, -AHEAD)
    }))
    wheels = [-0.52, 0.47].map((z) => { const w = Shapes.form((f) => { f.add(new THREE.TorusGeometry(0.066, 0.024, 8, 18).rotateY(Math.PI / 2), dark, 0, 0, 0); for (const a of [0, 1, 2]) f.box(0.02, 0.12, 0.018, cream, 0, 0, 0, a * Math.PI / 3) }); w.position.set(0, 0.09, z); g.add(w); return w })
    g.position.y = -FLOOR; return g
  }

  // one foot stays on the deck; the other pushes off now and then, and holds you up when you stand
  POSES.scoot = (h, t) => {
    const go = Math.min(1, pace / 3); const push = go * Math.max(0, Math.sin(kick * Math.PI * 2)); const swing = Math.cos(kick * Math.PI * 2)
    h.root.position.y = FLOOR; h.root.rotation.z = lean; h.root.rotation.x = -0.05 * go
    h.rleg.rotation.set(0.1 + 0.16 * push, 0, -0.03); h.rknee.rotation.x = -0.2 * push - 0.06
    h.lleg.rotation.set(go ? -0.12 + push * swing * 0.75 : 0.02, 0, go ? -0.02 : -0.2); h.lknee.rotation.x = -0.12 - go * (1 - push) * 0.35
    h.rarm.rotation.set(1.12, 0, -0.06); h.larm.rotation.set(1.12, 0, 0.06); h.head.rotation.y = Math.max(-0.3, Math.min(0.3, lean * 2))
  }

  // before the step: how fast you go now; it takes a moment to get going, and rolls on a little into the next push
  C.tick = (dt, keys, me, seated) => {
    const on = C.scooter && !seated && !me.wet; keys.pace = 0; if (!on) { pace = 0; away = 0; return }
    const push = Walk.push(keys); const to = push ? (keys.sprint ? 9 : 6.8) * push[1] : 0; pace += (to - pace) * (1 - Math.exp(-dt * (push ? 2.2 : 6))); keys.pace = push ? Math.max(1.5, pace / push[1]) : 0; away = 1
    kick = (kick + dt * (keys.sprint ? 0.95 : 0.7) * (pace > 0.6 ? 1 : 0)) % 1
  }
  C.pose = () => (away ? 'scoot' : '')
  // after the figure has been put where it is
  C.show = (dt, who) => {
    you = who; const on = who.placed && /scoot/.test(who.pose || ''); if (!on) { if (thing) thing.visible = false; was = null; return }
    if (!thing) { thing = build(); who.root.add(thing); Shapes.carry(who.group) } thing.visible = true
    const yaw = who.yaw; const off = was === null ? 0 : Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)) / Math.max(dt, 0.004); was = yaw; lean += (Math.max(-0.16, Math.min(0.16, off * 0.05 * Math.min(1, pace / 4))) - lean) * (1 - Math.exp(-dt * 7))
    for (const w of wheels) w.rotation.x -= pace * dt / 0.09 / (who.size || 1)
  }

  // ----- the corner and the keys -----
  const icon = (id, key, title, path) => { const l = document.createElement('label'); l.id = id; l.className = 'tool'; l.title = title; l.innerHTML = `<svg viewBox="0 0 24 24">${path}</svg>`; document.getElementById('corner').append(l); l.addEventListener('click', (e) => { e.preventDefault(); C.key(key) }); return l }
  const brolly = icon('brolly', 'Digit1', '伞（1）', '<path d="M12 3.500v1M3.500 12.500a8.500 8 0 0 1 17 0zM12 12.500v6a2 2 0 0 0 4 0"/>'); const scoot = icon('scoot', 'Digit2', '滑板车（2）', '<path d="M14.500 4h3l2.500 13M4.500 17.500h11"/><circle cx="4.500" cy="18.500" r="1.800"/><circle cx="19.500" cy="18.500" r="1.800"/>')
  const lit = () => { brolly.classList.toggle('used', !!you && !!you.wants); scoot.classList.toggle('used', C.scooter) }
  C.key = (code) => {
    if (code === 'Digit2') { C.scooter = !C.scooter; if (C.scooter && you && you.wants) you.wants = undefined } else if (code === 'Digit1' && you) { const up = you.wants === undefined ? !((you.brolly || 0) > 0.5) : !you.wants; you.wants = up; if (up) C.scooter = false } else return false
    lit(); return true
  }
  return C
})()
window.Carry = Carry
