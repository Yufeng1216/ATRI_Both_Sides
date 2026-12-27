// The way in: 平面 (the window as ever) or VR (with the headset on). The picture is choice.html, in a frame that counts as another site
// (localhost) and so has a process of its own: it is there at once and never waits for the world, which is put up behind it at full speed.
// It is asked once for every time you go in. The window was opened for you (?visit): at once, before the world is there. She went in by herself and you
// come after her: nothing is asked while she is alone; when you come in (C.door, home.js) it slides over the world, but only with a headset
// there, for without one there is nothing to choose. VR has its colours only while a headset and a pad are there. Nobody answers: the window.
// While the gutter slides or a hand is on it the world makes way (hold; index.html), for some seconds at most: the card does one thing at a time.
// A page that begins anew by itself (the graphics card was lost) does not ask again. First of all scripts, so Vr and Pad come later.
/* global Vr, Pad */
'use strict'
window.VrChoice = (() => {
  const C = { open: false, hold: () => false }; const ready = () => document.body.classList.contains('ready'); let shut = () => {}
  const answered = (v) => { try { if (v === undefined) return !!sessionStorage.getItem('chosen'); if (v) sessionStorage.setItem('chosen', '1'); else sessionStorage.removeItem('chosen') } catch {} return false }
  function ask () {
    if (C.open) return; const over = ready(); C.open = true; if (document.pointerLockElement) document.exitPointerLock()
    const frame = document.createElement('iframe'); frame.id = 'choice'; frame.allow = 'gamepad *'; frame.src = `http://localhost:${location.port}/choice.html${over ? '?over' : ''}`; document.body.append(frame) // over: the world is there and shows till the two halves meet
    const began = performance.now(); let touched = began; let picked = -1; let busy = false; let there = false; let joined = false
    let still = 0; let left = 3500; let asked = 0; const quiet = (ms) => { still = Math.max(still, performance.now() + ms) }
    C.hold = () => { const t = performance.now(); if (!C.open || ready() || t > still || left <= 0) { asked = 0; return false } if (asked) left -= t - asked; asked = t; return true }
    const tell = (m) => { if (frame.contentWindow) frame.contentWindow.postMessage(m, '*') }
    const fresh = () => tell({ can: !!(window.Vr && Vr.can), chosen: picked })
    shut = (once) => { if (!C.open) return; C.open = false; clearInterval(watch); window.removeEventListener('keydown', key, true); window.removeEventListener('message', heard); answered(true); frame.style.pointerEvents = 'none'; tell({ chosen: Math.max(0, picked), gone: 1, once }); window.focus(); setTimeout(() => frame.remove(), 850) }
    async function pick (i) {
      if (busy || picked >= 0) return; touched = performance.now(); if (i === 0) { picked = 0; return ready() ? shut(true) : fresh() } if (!joined || !Vr.can) return fresh()
      busy = true; try { await Vr.start(); picked = 1 } catch (e) { console.warn('VR: ' + (e && e.message)); tell({ said: e && e.name === 'SecurityError' ? '用鼠标点一下 VR' : '头显没有回应，再试一次' }) } busy = false; if (picked >= 0) { if (ready()) shut(true); else fresh() }
    }
    function heard (e) { if (e.source !== frame.contentWindow) return; const m = e.data || {}; touched = performance.now(); quiet(m.hello ? 850 : 'pick' in m ? 650 : 400); if (m.hello) { there = true; frame.focus(); fresh() } if ('pick' in m) pick(m.pick) }
    function key (e) { e.stopImmediatePropagation(); if (!e.repeat) tell({ key: e.code }) } // the frame has the keys; these came before it did
    window.addEventListener('message', heard); window.addEventListener('keydown', key, true)
    const watch = setInterval(() => {
      if (!joined && window.Vr && window.Pad && Vr.changed) { joined = true; Vr.changed(() => { if (C.open) fresh() }); fresh() }
      const t = performance.now(); if (picked < 0 && !there && t - began > 9000) picked = 0 // no picture came: nobody is kept out for that
      if (picked < 0 && !busy && ready() && t - touched > (joined && Vr.can ? 60000 : 12000)) { picked = 0; shut(true) } if (picked >= 0 && ready()) shut()
    }, 50)
  }
  document.addEventListener('DOMContentLoaded', () => { if (window.Pad) Pad.hold = () => C.open })
  // you went in, or came out (home.js). Coming out ends the question too, and the next time it is asked again
  C.door = (inside) => { if (!inside) { shut(true); answered(false) } else if (!C.open && !answered() && window.Vr && Vr.can && !Vr.on) ask() }
  if (/[?&]visit/.test(location.search) && !answered()) ask()
  return C
})()
