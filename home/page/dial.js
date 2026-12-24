// The little sun (at night a moon) under the note in the corner: slide it and the world has another hour; a click, or \, and it has the
// real one again. [ and ] turn it by half an hour while the mouse looks round. The hour itself is kept outside: home/world_clock.js.
/* global HanabiTime */
'use strict'
const Dial = (() => {
  const D = {}; const box = document.getElementById('dial'); const slider = box.querySelector('input'); const icon = box.querySelector('svg'); const told = box.querySelector('b')
  let send = () => {}; let hour = 12; let hot = 0; let held = false
  const flash = () => { box.classList.add('hot'); clearTimeout(hot); hot = setTimeout(() => box.classList.remove('hot'), 1600) }
  const show = () => { if (!held) slider.value = hour; const m = Math.floor(hour * 60 + 0.01); told.textContent = `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; box.classList.toggle('night', hour < 6 || hour >= 18.5) }
  D.turn = (h) => { send((h % 24 + 24) % 24) } // null: the real hour
  D.hour = (h) => { hour = h; show() }
  D.shift = (h) => { box.classList.toggle('turned', !!h); HanabiTime.shift = (h || 0) * 36e5 }
  D.start = (socket) => { send = (h) => socket.emit('clock', h); socket.on('shift', D.shift) }
  D.key = (code) => { if (code === 'BracketLeft') D.turn(hour - 0.5); else if (code === 'BracketRight') D.turn(hour + 0.5); else if (code === 'Backslash') send(null); else return false; flash(); return true }
  slider.addEventListener('pointerdown', () => { held = true }); slider.addEventListener('input', () => D.turn(Number(slider.value))); slider.addEventListener('change', () => { held = false; slider.blur() })
  icon.addEventListener('click', (e) => { e.preventDefault(); send(null) }); show()
  return D
})()
window.Dial = Dial
