// The horn of your car: it sounds as long as you hold it (F, a mouse button, B on the pad), two notes as from two trumpets under the
// bonnet, with the street answering. Whoever is on the way over the street before the car then hurries.
/* global Drive, Pad, Planet, Rumble, Sound */
'use strict'
const CarHorn = (() => {
  const H = {}; const LEAST = 170; const MOST = 5000; let on = null; let began = 0; let last = -9e9; const held = { key: false, mouse: false }; let shape = null
  window.addEventListener('keyup', (e) => { if (e.code === 'KeyF') held.key = false }, true); window.addEventListener('pointerup', () => { held.mouse = false }, true); window.addEventListener('blur', () => { held.key = held.mouse = false; H.stop() })
  function make (ctx, out) { // a buzzing reed for each note, pressed through a trumpet
    const t = ctx.currentTime; const node = (kind, set) => { const q = ctx[kind](); for (const k in set) q[k].value = set[k]; return q }; const all = node('createGain', { gain: 0 }); const low = node('createBiquadFilter', { frequency: 3400, Q: 0.4 }); const body = node('createBiquadFilter', { frequency: 1250, Q: 0.9, gain: 7 }); body.type = 'peaking'; const thin = node('createBiquadFilter', { frequency: 260, Q: 0.5 }); thin.type = 'highpass'
    if (!shape) { shape = new Float32Array(257); for (let i = 0; i < 257; i++) shape[i] = Math.tanh((i / 128 - 1) * 2.6) } const press = ctx.createWaveShaper(); press.curve = shape
    press.connect(body); body.connect(thin); thin.connect(low); low.connect(all); all.connect(out); if (Sound.hall) { const w = node('createGain', { gain: 0.22 }); all.connect(w); w.connect(Sound.hall) }
    const reeds = [[415.3, 0.34], [416.6, 0.16], [523.3, 0.3], [525.1, 0.14]].map(([hz, loud]) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz * 0.965, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.05); const g = node('createGain', { gain: loud }); o.connect(g); g.connect(press); o.start(); return o })
    all.gain.setValueAtTime(0, t); all.gain.linearRampToValueAtTime(0.15, t + 0.018); all.gain.setTargetAtTime(0.115, t + 0.03, 0.09); return { all, reeds, ctx }
  }
  H.start = (by) => { if (by) held[by] = true; if (on || !Sound.ctx) { last = performance.now(); return } on = make(Sound.ctx, Sound.out); began = last = performance.now(); Rumble.feel(90, 0.18, 0, 1) }
  H.stop = () => { if (!on) return; const { all, reeds, ctx } = on; const t = ctx.currentTime; on = null; all.gain.cancelScheduledValues(t); all.gain.setValueAtTime(all.gain.value, t); all.gain.setTargetAtTime(0, t, 0.022); for (const o of reeds) o.stop(t + 0.2); reeds[0].onended = () => all.disconnect() }
  H.tick = (seated) => { if (!on) return; const now = performance.now(); last = now; const g = Pad.now(); const pad = !!(g && g.buttons[1] && g.buttons[1].pressed); if (!seated || (now - began > LEAST && !held.key && !held.mouse && !pad) || now - began > MOST) H.stop() }
  H.sounds = () => !!on
  // how much faster somebody at v gets out of the way; m: your car as tokyo_manners.js knows it
  H.hurry = (v, m) => { if (performance.now() - last > 1400 || !v || !m) return 1; const r = Planet.get('tokyo').r + 1; const d = [0, 1, 2].map((i) => (v[i] - m.v[i]) * r); const ahead = d[0] * m.t[0] + d[1] * m.t[1] + d[2] * m.t[2]; const side = Math.sqrt(Math.max(0, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - ahead * ahead)); return ahead > 0 && ahead < Drive.LONG + 9 && side < 3 ? 1.9 : 1 }
  return H
})()
window.CarHorn = CarHorn
