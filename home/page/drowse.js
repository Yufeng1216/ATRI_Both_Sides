// You leave Home open beside your work and touch nothing for a while: then it draws fewer pictures a second and saves current. Everybody
// goes on living as before (that is reckoned in node, not here), music and voices too, the picture is as fine as ever. The first touch of
// a key, the mouse or the pad brings all the pictures back at once, and so does anything worth looking at: she speaks, or moves close to you.
'use strict'
window.Drowse = (() => {
  const FULL = 30; const STEPS = [[4 * 60, 46], [15 * 60, 62]] // after so many seconds: at least so many milliseconds between two pictures (22 and 16 a second)
  const D = { FULL, STEPS, least: FULL, last: performance.now(), calls: () => false }
  D.after = (secs) => { let n = FULL; for (const [from, ms] of STEPS) if (secs >= from) n = ms; return n }
  D.touch = () => { D.last = performance.now(); D.least = FULL }
  for (const e of ['keydown', 'pointerdown', 'pointermove', 'wheel', 'focus']) window.addEventListener(e, D.touch, { capture: true, passive: true })
  let was = ''
  const pad = () => { const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((q) => q && q.connected); return g ? g.buttons.map((b) => (b.pressed ? 1 : 0)).join('') + g.axes.map((a) => Math.round(a * 4)).join() : '' }
  D.tick = (now = performance.now()) => { // twice a second
    const hands = pad(); if (hands !== was) { was = hands; D.touch(); return }
    D.least = D.calls() ? FULL : D.after((now - D.last) / 1000)
  }
  setInterval(() => D.tick(), 500)
  return D
})()
