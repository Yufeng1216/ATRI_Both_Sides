// What she sees just now, when she wants to look (app/home_eyes.py asks), or one of the residents (Residents.eyes): one picture from
// where the eyes are, the way they face, wherever you are looking yourself, and for her who and what of note is in it.
/* global THREE, Globe, Planet, Residents, Sky, Stories, Whale, Worlds */
'use strict'
const HerEyes = (() => {
  const UP = new THREE.Vector3(0, 1, 0)
  const E = {}; let target = null; const asked = []; let again = null; const eye = new THREE.PerspectiveCamera(74, 1.6, 0.08, 3200)
  function stand (her) { // the camera to where her eyes are; returns how the ground lies there
    const p = her.pos.clone(); p.y += (her.size || 1) * (/sleep/.test(her.pose) ? 0.5 : /sit|floor|swing/.test(her.pose) ? 1.1 : 1.5)
    const at = Planet.bend(p.clone()); const up = p.x > Planet.SKY / 2 ? Whale.up.clone() : Planet.bend(p.clone().add(UP)).sub(at).normalize(); const turn = new THREE.Quaternion().setFromUnitVectors(UP, up)
    eye.position.copy(at); eye.quaternion.setFromEuler(new THREE.Euler(-0.08, her.yaw, 0, 'YXZ')).premultiply(turn); eye.updateMatrixWorld(true); eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); return turn
  }
  function names (o, her, you, youHere) { // [who or what, how far], from left to right
    const all = []; const v = new THREE.Vector3(); const seen = (name, x, y, z, far) => { v.set(x, y, z); Planet.bend(v); const d = v.distanceTo(eye.position); v.project(eye); if (d < far && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 1 && v.z < 1) all.push([name, Math.round(d), v.x]) }
    if (youHere && you.placed && you.pos.x < 5000 && Planet.of(you.pos.x) === o) seen('主人', you.pos.x, you.pos.y + 1, you.pos.z, 24)
    for (const [key, f] of Object.entries(Stories.friends)) if (f.planet === o.key) seen(Stories.name(key), f.x, f.y + 1, f.z, 13)
    const mid = o.key === 'home' ? [0, 0] : o.mid; for (const [name, x, z, far] of Globe.MARKS[o.key] || []) { const k = far ? (Math.PI * o.r - Math.hypot(x, z)) / Math.hypot(x, z) : 1; seen(name, mid[0] + x * k, 66, mid[1] + z * k, 17) }
    return all.sort((a, b) => a[2] - b[2]).map(([name, d]) => [name, d])
  }
  function hidden (o) { // those left out of the picture though they are in sight: [id, how far, 'left' | 'middle' | 'right']
    const all = []; const v = new THREE.Vector3(); if (!o) return all; for (const [id, p] of Residents.kept()) { if (Planet.of(p.x) !== o) continue; v.set(p.x, p.y + 1, p.z); Planet.bend(v); const d = v.distanceTo(eye.position); v.project(eye); if (d < 14 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 1 && v.z < 1) all.push([id, Math.max(1, Math.round(d)), v.x < -0.33 ? 'left' : v.x > 0.33 ? 'right' : 'middle']) } return all
  }
  // told: where the answer goes. With the window hidden nothing is drawn by itself, so a picture is asked for.
  E.look = (id, her, told, who = null) => { if (!her) { told({ id }); return } if (who) { Residents.call(who, her.pos).then(() => ask(id, her, told)); return } ask(id, her, told) } // who: one of the residents; those round them come first (residents.js)
  const ask = (id, her, told) => { asked.push({ id, told, her }); if (document.hidden && again) { if (!her.lives) { her.pos.copy(her.to); her.yaw = her.toYaw } again() } }
  // After each picture, with the renderer's own way to draw (ink.js).
  E.draw = (renderer, draw, scene, camera, _, you, youHere) => {
    again = () => renderer.render(scene, camera); if (!asked.length) return
    const { id, told, her } = asked[0]; if (!her.placed) { asked.shift(); told({ id }); return }
    const o = her.pos.x < Planet.SKY / 2 ? Planet.of(her.pos.x) : null; if (o && !Worlds.whole(o.key)) { if (her.lives) { asked.shift(); told({ id }) } return } // still being put up; a resident goes by what they know
    asked.shift(); const [WIDE, HIGH] = her.lives ? [512, 320] : [768, 480]; const turn = stand(her); if (!target) { target = new THREE.WebGLRenderTarget(WIDE, HIGH, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); target.texture.encoding = renderer.outputEncoding } else if (target.width !== WIDE) target.setSize(WIDE, HIGH)
    const dots = new Uint8Array(WIDE * HIGH * 4); const [mine, yours] = [her.group.visible, you.group.visible]; her.group.visible = false; you.group.visible = youHere; const shown = Residents.unseen(); const light = Computer.dark(); E.busy = true // (home.js leaves this camera where it is)
    try { Sky.from(o && o.key, turn, eye.position, () => { if (o) Worlds.seen(o.key, eye); renderer.setRenderTarget(target); draw(scene, eye); renderer.readRenderTargetPixels(target, 0, 0, WIDE, HIGH, dots) }) } finally { E.busy = false; renderer.setRenderTarget(null); her.group.visible = mine; you.group.visible = yours; shown(); light() }
    const c = document.createElement('canvas'); c.width = WIDE; c.height = HIGH; const g = c.getContext('2d'); const page = g.createImageData(WIDE, HIGH)
    for (let y = 0; y < HIGH; y++) page.data.set(dots.subarray((HIGH - 1 - y) * WIDE * 4, (HIGH - y) * WIDE * 4), y * WIDE * 4)
    for (let i = 3; i < page.data.length; i += 4) page.data[i] = 255
    g.putImageData(page, 0, 0); told({ id, picture: c.toDataURL('image/jpeg', 0.78).split(',')[1], names: o && !her.lives ? names(o, her, you, youHere) : [], hidden: hidden(o) })
  }
  return E
})()
window.HerEyes = HerEyes
