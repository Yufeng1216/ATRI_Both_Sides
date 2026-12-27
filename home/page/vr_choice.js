// The way in: a white page with two cut-out pictures, 平面 (the window as ever) and VR (with the headset on). VR has its colours only while a headset
// and a pad are there, else it is grey. Mouse, arrow keys and Enter, or the pad's stick and A. The world is being put up behind it all the time.
// Whoever opens Home and goes away gets the window after a while; a page that begins anew by itself (another festival) does not ask again.
/* global Vr, Pad */
'use strict'
window.VrChoice = (() => {
  const C = { open: false }; const make = (tag, name, into, text = '') => { const e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; into.append(e); return e }
  const again = (() => { try { return sessionStorage.getItem('chosen') } catch { return null } })(); const ready = () => document.body.classList.contains('ready')
  if (again) { Pad.hold = null; return C }
  const page = make('div', '', document.body); page.id = 'choice'; const row = make('div', 'row', page); const cards = ['平面', 'VR'].map((t, i) => { const c = make('button', i ? 'vr' : 'flat', row); c.type = 'button'; make('b', '', c, t); return c }); const word = make('div', 'word', page)
  let now = 0; let picked = null; let touched = performance.now(); let was = null; let pad = false; let busy = false; C.open = true; Pad.hold = () => C.open
  const can = () => Vr.can && pad
  const draw = () => { cards.forEach((c, i) => c.classList.toggle('lit', i === now)); cards[1].classList.toggle('off', !can()); page.classList.toggle('going', picked !== null); word.textContent = busy ? '' : now === 1 && !Vr.can ? '还没连上头显' : now === 1 && !pad ? '按一下手柄' : '' }
  const shut = () => { if (!C.open) return; C.open = false; clearInterval(watch); window.removeEventListener('keydown', key, true); try { sessionStorage.setItem('chosen', '1') } catch {} page.classList.add('gone'); setTimeout(() => page.remove(), 900) }
  async function pick (i, hand) {
    if (busy || picked !== null) return; now = i; touched = performance.now(); if (i === 0) { picked = 0; draw(); return }
    if (!Vr.can || (!pad && hand !== 'mouse')) { draw(); return } // (a click with the headset there and no pad: the headset's own controllers will do, they only show themselves inside)
    busy = true; draw(); try { await Vr.start(); picked = 1 } catch (e) { console.warn('VR: ' + (e && e.message)); word.textContent = e && e.name === 'SecurityError' ? '用鼠标点一下 VR' : '头显没有回应，再试一次' } busy = false; if (picked !== null) draw()
  }
  cards.forEach((c, i) => { c.addEventListener('pointerenter', () => { if (picked === null) { now = i; draw() } }); c.addEventListener('click', () => pick(i, 'mouse')) }); for (const e of ['pointermove', 'pointerdown']) page.addEventListener(e, () => { touched = performance.now() })
  const move = (d) => { if (picked === null && !busy) { now = Math.max(0, Math.min(1, now + d)); touched = performance.now(); draw() } }
  function key (e) { e.stopImmediatePropagation(); if (e.repeat) return; if (/ArrowLeft|KeyA/.test(e.code)) move(-1); else if (/ArrowRight|KeyD/.test(e.code)) move(1); else if (/Enter|Space/.test(e.code)) { e.preventDefault(); pick(now, 'mouse') } }
  window.addEventListener('keydown', key, true); Vr.changed(draw)
  const watch = setInterval(() => {
    const g = [...navigator.getGamepads()].find((q) => q && q.connected && q.mapping === 'standard'); if (!!g !== pad) { pad = !!g; draw() }
    if (g) { const d = [g.buttons[0].pressed, g.buttons[14].pressed || g.axes[0] < -0.5, g.buttons[15].pressed || g.axes[0] > 0.5]; if (was) { if (d[1] && !was[1]) move(-1); if (d[2] && !was[2]) move(1); if (d[0] && !was[0]) pick(now, 'pad') } was = d }
    if (picked === null && ready() && performance.now() - touched > (Vr.can ? 60000 : 12000)) { now = picked = 0; draw() } if (picked !== null && ready()) shut()
  }, 50); draw(); return C
})()
