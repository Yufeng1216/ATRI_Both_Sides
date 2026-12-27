// Everything that sounds in the window goes through here: quieter while she talks, and while the microphone is open
// (it learns the hum of the room, see app/ears.py). The note in the corner: a click or N puts it away, its slider or - and = make it softer and louder.
// music.js plays on it, station.js calls out the train.
/* global Planet, Talk, THREE, AudioContext */
'use strict'
const Sound = (() => {
  const S = { ctx: null, out: null, hall: null }
  const box = document.getElementById('sound'); const [slider, note] = [box.querySelector('input'), box.querySelector('svg')]
  let off = false; let loud = 60; let level = 0; let hot = 0; try { off = localStorage.getItem('quiet') === '1'; loud = Number(localStorage.getItem('loud') || 60) } catch {}
  const show = () => { slider.value = loud; box.classList.toggle('quiet', off || !loud); try { localStorage.setItem('quiet', off ? '1' : ''); localStorage.setItem('loud', loud) } catch {} }
  const flash = () => { box.classList.add('hot'); clearTimeout(hot); hot = setTimeout(() => box.classList.remove('hot'), 1600) }
  S.set = (n) => { loud = Math.max(0, Math.min(100, Math.round(n))); off = false; show() }
  show(); slider.addEventListener('input', () => S.set(Number(slider.value))); slider.addEventListener('change', () => slider.blur()); note.addEventListener('click', (e) => { e.preventDefault(); off = !off; show() })
  // A hall made of noise that dies away; the same for a real context and one that is only reckoned out (tests).
  S.wire = (ctx) => {
    const out = ctx.createGain(); const squeeze = ctx.createDynamicsCompressor(); squeeze.threshold.value = -14; squeeze.ratio.value = 5; out.connect(squeeze); squeeze.connect(ctx.destination)
    const hall = ctx.createConvolver(); const n = Math.floor(ctx.sampleRate * 2.4); const b = ctx.createBuffer(2, n, ctx.sampleRate); let seed = 7
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { seed = (seed * 16807 + 11) % 2147483647; low += (seed / 1073741823 - 1 - low) * 0.35; d[i] = low * Math.pow(1 - i / n, 3.2) } }
    hall.buffer = b; const wet = ctx.createGain(); wet.gain.value = 0.55; hall.connect(wet); wet.connect(out); return { ctx, out, hall }
  }
  S.start = () => {
    if (S.ctx || typeof AudioContext === 'undefined') return
    if (away()) return; Object.assign(S, S.wire(new AudioContext({ latencyHint: 'playback' }))); S.out.gain.value = 0 // a longer store of sound: a busy picture must not make it stutter
  }
  S.key = (code) => { // whether it was one of its keys
    if (code === 'KeyN') { off = !off; show() } else if (code === 'Minus' || code === 'NumpadSubtract') S.set(loud - 10); else if (code === 'Equal' || code === 'NumpadAdd') S.set(loud + 10); else return false
    flash(); return true
  }
  // another window in front of the world: silence, at once and by itself, for no more pictures may be drawn then, while a recording plays on
  const away = () => document.hidden || !document.hasFocus()
  // and a moment later the loudspeaker itself is given back (a Bluetooth headset can then serve another device), till you are here again
  // Where a sound comes from: S.at({ x, z, y }) is a place on the planet the sound goes into instead of S.out, heard from its side, before or
  // behind you, as two ears hear it. How far off it is, is in how loud and how dull it is made by whoever makes it. S.hears: your ears, every frame.
  S.at = (p, to = S.out) => {
    const { ctx } = S; if (!ctx.createPanner) return to; const n = ctx.createPanner(); n.panningModel = 'HRTF'; n.distanceModel = 'linear'; n.rolloffFactor = 0; S.move(n, p); n.connect(to); return n
  }
  const [spot, nose, crown] = window.THREE ? [0, 0, 0].map(() => new THREE.Vector3()) : []
  const put = (o, names, v, soft) => names.forEach((n, i) => (soft ? o[n].setTargetAtTime(v[i], S.ctx.currentTime, 0.03) : o[n].setValueAtTime(v[i], S.ctx.currentTime)))
  S.move = (n, p, soft = false) => { if (!n || !n.positionX) return; spot.set(p.x, p.y || 65.2, p.z); Planet.bend(spot); put(n, ['positionX', 'positionY', 'positionZ'], [spot.x, spot.y, spot.z], soft) }
  S.hears = (at, camera) => { // at: where your head is (the camera may hang behind you), camera: which way you look
    if (!S.ctx || S.resting) return; const l = S.ctx.listener; if (!l.positionX) return; nose.set(0, 0, -1).applyQuaternion(camera.quaternion); crown.set(0, 1, 0).applyQuaternion(camera.quaternion)
    put(l, ['positionX', 'positionY', 'positionZ'], [at.x, at.y, at.z], true); put(l, ['forwardX', 'forwardY', 'forwardZ'], [nose.x, nose.y, nose.z], true); put(l, ['upX', 'upY', 'upZ'], [crown.x, crown.y, crown.z], true)
  }
  let going = 0; const rests = []; S.onRest = (f) => { rests.push(f) }; S.resting = false
  const rest = (on) => { if (!S.ctx || S.resting === on) return; S.resting = on; for (const f of rests) f(on); (on ? S.ctx.suspend() : S.ctx.resume()).catch(() => {}) }
  const leave = () => { clearTimeout(going); if (S.ctx && away()) { level = 0; S.out.gain.cancelScheduledValues(0); S.out.gain.setTargetAtTime(0, S.ctx.currentTime, 0.12); going = setTimeout(() => { if (away()) rest(true) }, 900) } S.front(!away()) }
  const back = () => { clearTimeout(going); if (!away()) rest(false); S.front(!away()) }
  S.front = () => {} // told whether this window is the one in use (home.js)
  window.addEventListener('blur', leave); window.addEventListener('focus', back); document.addEventListener('visibilitychange', () => (away() ? leave() : back()))
  S.open = () => !off && !away(); S.loud = () => loud; S.aside = () => false // aside: somebody else speaks (resident_voice.js)
  S.tick = (dt) => {
    if (!S.ctx) { if (document.body.classList.contains('ready')) S.start(); return false }
    if (S.resting && !away()) back(); if (S.ctx.state === 'suspended' && !S.resting) S.ctx.resume().catch(() => {}) // till the first click, where the browser wants one
    const want = off || away() ? 0 : Talk.speaking() || Talk.listening ? 0.35 : S.aside() ? 0.45 : 1
    level += (want - level) * (1 - Math.exp(-dt * (want < level ? 7 : 1.2))); S.out.gain.setTargetAtTime(level * (loud / 60) ** 1.6, S.ctx.currentTime, 0.04); return level > 0.01
  }
  window.addEventListener('pointerdown', () => { if (S.ctx && !S.resting) S.ctx.resume().catch(() => {}) })
  return S
})()
window.Sound = Sound
