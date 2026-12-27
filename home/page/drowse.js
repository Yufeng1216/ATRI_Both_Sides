// You leave Home open beside your work and touch nothing for a while: then it draws fewer pictures a second and saves current. Everybody
// goes on living as before (that is reckoned in node, not here), music and voices too, the picture is as fine as ever. The first touch of
// a key, the mouse or the pad brings all the pictures back at once, and so does anything worth looking at: she speaks, or moves close to you.
'use strict'
window.Drowse = (() => {
  const FULL = 30; const BRISK = 13; const HANDS = 20; const STEPS = [[4 * 60, 46], [15 * 60, 62]] // after so many seconds: at least so many milliseconds between two pictures (22 and 16 a second); BRISK: sixty of them, while your hands are on it (HANDS seconds after) and on a ride
  const D = { FULL, BRISK, STEPS, least: BRISK, last: performance.now(), calls: () => false, moves: () => false }
  D.after = (secs) => { let n = secs < HANDS ? BRISK : FULL; for (const [from, ms] of STEPS) if (secs >= from) n = ms; return n }
  D.touch = () => { D.last = performance.now(); D.least = BRISK }
  for (const e of ['keydown', 'pointerdown', 'pointermove', 'wheel', 'focus']) window.addEventListener(e, D.touch, { capture: true, passive: true })
  let was = ''
  const pad = () => { const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((q) => q && q.connected); return g ? g.buttons.map((b) => (b.pressed ? 1 : 0)).join('') + g.axes.map((a) => Math.round(a * 4)).join() : '' }
  let tidied = performance.now(); const AWAY = 3; const TIDY = 6 * 60000 // working in another window, the steps come three times as soon; how often what nobody needs any more is cleared away, while your hands are off it
  D.tick = (now = performance.now()) => { // twice a second
    const hands = pad(); if (hands !== was) { was = hands; D.touch(); return }
    let secs = (now - D.last) / 1000; if (secs > HANDS && now - tidied > TIDY && window.gc && !(window.Vr && Vr.on)) { tidied = now; window.gc({ type: 'major', execution: 'async' }) }
    if (secs > HANDS && !document.hasFocus()) secs *= AWAY; D.least = D.moves() ? BRISK : D.calls() ? Math.min(FULL, D.after(secs)) : D.after(secs)
  }
  setInterval(() => D.tick(), 500)
  return D
})()
