// What the great fireworks sound like (hanabi_grand.js says what goes up where): a whistle on the way, and the burst when it has come all the way
// to you, as light is quicker than sound: a blow one feels, the crack in it, its echo off the houses, and for the golden ones a long crackle.
/* global HanabiGrand, Sound, THREE */
'use strict'
;(() => {
  const { min, max, random, exp } = Math; const PACE = 78 // blocks a second: sound, on this small planet
  let kit = null; let busy = 0; const ear = new THREE.Vector3(); HanabiGrand.ears = (v) => ear.copy(v)
  function make (ctx) { const n = ctx.sampleRate * 2; const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); let low = 0; for (let i = 0; i < n; i++) { const w = random() * 2 - 1; low += (w - low) * 0.12; d[i] = w * 0.5 + low * 1.6 } return { ctx, noise: b } }
  const noise = (ctx, t, long, type, hz, q, loud, to, fall = 1) => { const s = ctx.createBufferSource(); s.buffer = kit.noise; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(hz, t); f.frequency.exponentialRampToValueAtTime(max(30, hz * fall), t + long); const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(f); f.connect(g); g.connect(to); s.start(t, random() * 0.3, long + 0.05); return s }
  HanabiGrand.sound = (what, w, e) => {
    const { ctx } = Sound; if (!ctx || Sound.resting || !Sound.open()) return; if (!kit || kit.ctx !== ctx) kit = make(ctx); const far = ear.distanceTo(new THREE.Vector3(...w)); if (far > 95 || busy > 22 || (busy > 12 && far > 55) || (what === 'rise' && busy > 8)) return
    const t = ctx.currentTime + 0.02 + (what === 'burst' ? far / PACE : 0); const near = min(1, 26 / max(12, far)); const at = Sound.at({ world: w }); let last; const done = (long) => { busy++; setTimeout(() => { busy--; at.disconnect() }, (t - ctx.currentTime + long + 0.4) * 1000) }
    if (what === 'rise') { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(1500 + 500 * random(), t + 1.7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * near, t + 0.3); g.gain.linearRampToValueAtTime(0, t + 1.8); o.connect(g); g.connect(at); o.start(t); o.stop(t + 1.85); noise(ctx, t, 1.6, 'bandpass', 1500, 3, 0.06 * near, at); return done(1.9) }
    if (what === 'fan') { for (let k = 0; k < 5; k++) noise(ctx, t + k * 0.07, 0.3, 'bandpass', 700 + 300 * random(), 1, 0.22 * near, at, 0.4); return done(0.8) }
    const big = min(2.2, e.R / 17); const loud = 1.15 * near * (0.7 + 0.4 * big)
    const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.setValueAtTime(82 / big ** 0.4, t); o.frequency.exponentialRampToValueAtTime(27, t + 0.5 * big + 0.2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7 + 0.8 * big); o.connect(g); g.connect(at); g.connect(Sound.out); o.start(t); o.stop(t + 1 + big) // the blow, felt from all sides
    last = noise(ctx, t, 0.9 + 0.9 * big, 'lowpass', 420, 0.7, loud * 0.9, at, 0.14); noise(ctx, t, 0.07, 'highpass', 1800, 0.6, loud * 0.5 * exp(-far / 45), at); noise(ctx, t + 0.27 + 0.1 * random(), 1.3 * big, 'lowpass', 210, 0.6, loud * 0.4, at, 0.3) // body, crack, and the city's answer
    const gold = e.kind === HanabiGrand.KIND.willow; if (gold || e.more > 0) for (let k = 0; k < (gold ? 26 : 12); k++) noise(ctx, t + (gold ? 1.1 : 0.9) + k * (gold ? 0.13 : 0.06) + random() * 0.08, 0.05, 'highpass', 2600 + 2500 * random(), 1, 0.1 * near * random(), at)
    void last; done(gold ? 5 : 2.6)
  }
})()
