// Talking with her in the window: her words over her head, and, while you are in there yourself, your
// keyboard and the two voice buttons at the bottom; when you only watch, she talks to herself. What you say goes to ATRI, who answers as it does on the desktop.
'use strict'
const Talk = (() => {
  const $ = (id) => document.getElementById(id)
  const T = { emit: () => {}, typing: () => document.activeElement === $('words') || window.Residents.typing(), calling: false }
  let hush = 0; let mine = 0
  T.say = (text, thought = false) => {
    const b = $('bubble'); const s = String(text || '')
    if (s === '…') Wait.think(b); else b.textContent = s.length > 170 ? '…' + s.slice(-165) : s; b.classList.toggle('thought', thought); b.style.opacity = s ? 1 : 0
    clearTimeout(hush); hush = setTimeout(() => { b.style.opacity = 0 }, s === '…' ? 60000 : 4500 + s.length * 170)
  }
  T.mine = (text) => { // what you said, by voice or keyboard, as a line under the picture
    const b = $('mine'); b.textContent = text; b.style.opacity = text ? 1 : 0; clearTimeout(mine); mine = setTimeout(() => { b.style.opacity = 0 }, 3500 + text.length * 160)
  }
  T.speaking = () => { const b = $('bubble'); return b.style.opacity === '1' && !b.classList.contains('thought') && b.textContent !== '…' }
  T.state = ({ mic, call }) => { $('mic').classList.toggle('on', !!mic); $('call').classList.toggle('on', !!call); T.calling = !!call; T.listening = !!(mic || call); $('talk').classList.toggle('hot', !!(mic || call)); Residents.listening(!!mic) }
  T.letter = (text) => { $('letter').textContent = text; $('letter').style.display = text ? 'block' : 'none' }
  T.key = (e) => { // true: the key was for talking
    if (!document.body.classList.contains('you')) return false
    if (T.typing()) { if (e.code === 'Escape') { $('words').blur(); e.preventDefault() } return true }
    if ($('letter').style.display === 'block' && /Escape|KeyE|KeyF|Enter/.test(e.code)) { T.letter(''); return true }
    if (e.ctrlKey || e.altKey || e.repeat) return false
    if (Residents.key(e.code)) { e.preventDefault(); return true }
    if (e.code === 'Enter' || e.code === 'KeyT') { if (document.pointerLockElement) document.exitPointerLock(); $('words').focus(); e.preventDefault(); return true }
    if (e.code === 'KeyV') { T.emit('voice'); return true }
    if (e.code === 'KeyC') { T.emit('call'); return true }
    return false
  }
  $('talk').addEventListener('submit', (e) => {
    e.preventDefault(); const text = $('words').value.trim(); $('words').value = ''
    if (text) T.emit('chat', text); else $('words').blur()
  })
  $('mic').addEventListener('click', () => { T.emit('voice'); $('mic').blur() }); $('call').addEventListener('click', () => { T.emit('call'); $('call').blur() })
  $('letter').addEventListener('click', () => T.letter(''))
  return T
})()
window.Talk = Talk
