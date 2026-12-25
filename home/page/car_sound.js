// How your car sounds: no motor to be heard, so it sings. A warm chord far down that climbs with the speed and opens with your foot, a
// little breath of glass above it while it pulls, a falling one while it gives the power back; under it the tyres on whatever lies
// there, and the wind when it is fast. Also its two notes when you get in, the blinker, the horn, a kerb, a knock.
/* global Sound, WeatherShow */
'use strict'
const CarSound = (() => {
  const S = {}; const { abs, min, max } = Math; let e = null; let load = 0; let tick = false; let thud = 0
  const VOICES = [['triangle', 1, 0.5, 0], ['triangle', 1.004, 0.36, -0.5], ['sine', 1.5, 0.42, 0.45], ['sine', 2, 0.34, -0.3], ['sine', 3.004, 0.15, 0.5], ['triangle', 0.5, 0.42, 0]] // how it swings, how high over the lowest, how loud, from which side
  function make (ctx, out) {
    const node = (kind, set) => { const q = ctx[kind](); for (const k in set) q[k].value = set[k]; return q }; const gain = (v) => node('createGain', { gain: v })
    const all = gain(0); all.connect(out); const wet = gain(0.16); all.connect(wet); if (Sound.hall) wet.connect(Sound.hall)
    const soft = node('createBiquadFilter', { frequency: 300, Q: 0.6 }); soft.connect(all); const song = VOICES.map(([type, k, loud, side]) => { const o = ctx.createOscillator(); o.type = type; const g = gain(loud * 0.22); const p = ctx.createStereoPanner(); p.pan.value = side; o.connect(g); g.connect(p); p.connect(soft); o.start(); return { o, k } })
    const glass = gain(0); glass.connect(all); const high = [6, 9.01].map((k) => { const o = ctx.createOscillator(); o.type = 'sine'; o.connect(glass); o.start(); return { o, k } }) // the breath above
    const slow = ctx.createOscillator(); slow.frequency.value = 0.23; const deep = gain(5); slow.connect(deep); for (const { o } of song) deep.connect(o.detune); slow.start()
    const n = ctx.sampleRate * 3; const buf = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let a = 0; let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = a * 0.985 + w * 0.05; b = b * 0.86 + w * 0.12; d[i] = a + b * 0.45 } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k) } }
    const noise = (type, hz, q) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = (n - 4000) / ctx.sampleRate; const f = node('createBiquadFilter', { frequency: hz, Q: q }); f.type = type; const g = gain(0); s.connect(f); f.connect(g); g.connect(out); s.start(0, Math.random() * 2); return { f, g, s } }
    return { all, soft, song, glass, high, tyres: noise('lowpass', 300, 0.4), wind: noise('bandpass', 700, 0.5), spray: noise('highpass', 2600, 0.3) }
  }
  // near: 0…1 how close you are (1: in it); v: how fast; pull: how hard it is pushed on (+) or held back (-)
  S.tick = (near, v, pull, inside, dt) => {
    const { ctx, out } = Sound; if (!ctx) return; if (!e) { if (!near) return; e = make(ctx, out) }
    const t = ctx.currentTime; const s = abs(v); load += (max(-1, min(1, pull)) - load) * (1 - Math.exp(-dt * 5)); const push = max(0, load); const back = max(0, -load); const set = (p, x, k = 0.09) => p.setTargetAtTime(x, t, k)
    const base = 55 * 2 ** (min(s, 27) ** 0.75 / 27 ** 0.75 * 2 + push * 0.05 - back * 0.07); for (const { o, k } of e.song) set(o.frequency, base * k); for (const { o, k } of e.high) set(o.frequency, base * k)
    const live = min(1, s / 2.2); set(e.all.gain, near * (0.05 * live + 0.085 * live * min(1, s / 11) + 0.1 * push * min(1, 0.3 + s) + 0.035 * back * live), 0.12); set(e.soft.frequency, 210 + 60 * min(s, 14) + 26 * max(0, s - 14) + 900 * push + 260 * back, 0.14); set(e.glass.gain, 0.012 * push * live + 0.009 * back * live, 0.16)
    const { fall = 0, snow = 0, wet = 0 } = S.weather(); const calm = 1 - 0.6 * snow // snow swallows it
    set(e.tyres.g.gain, near * min(0.34, 0.034 * s) * calm); set(e.tyres.f.frequency, 180 + 42 * min(s, 14) + 14 * max(0, s - 14) + 380 * snow); set(e.wind.g.gain, near * min(0.17, 0.00042 * s * s) * (inside ? 0.6 : 1)); set(e.wind.f.frequency, 420 + 46 * s); set(e.spray.g.gain, near * min(0.05, 0.007 * s) * max(wet * (1 - snow), fall * 0.3, snow * 0.35)); set(e.spray.f.frequency, snow ? 1500 : 2600)
  }
  S.weather = () => { const w = window.WeatherShow && WeatherShow.now; return w ? { fall: w.kind === 'rain' ? w.fall : 0, snow: w.white || 0, wet: w.wet || 0 } : {} }
  S.quiet = () => { if (e && Sound.ctx) for (const g of [e.all, e.tyres.g, e.wind.g, e.spray.g]) g.gain.setTargetAtTime(0, Sound.ctx.currentTime, 0.15) }

  S.note = (hz, long, peak, type = 'triangle', wait = 0) => { const { ctx, out } = Sound; if (!ctx) return; const t = ctx.currentTime + wait; const q = ctx.createOscillator(); const g = ctx.createGain(); q.type = type; q.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + long); q.connect(g); g.connect(out); if (Sound.hall && long > 0.3) { const w = ctx.createGain(); w.gain.value = 0.3; g.connect(w); w.connect(Sound.hall) } q.start(t); q.stop(t + long + 0.03) }
  S.awake = () => { for (const [i, hz] of [392, 587, 784].entries()) S.note(hz, 1.1, 0.045, 'sine', 0.12 + i * 0.11) } // you sat down, it wakes
  S.asleep = () => { for (const [i, hz] of [587, 392].entries()) S.note(hz, 0.8, 0.035, 'sine', i * 0.12) }
  S.wink = (on) => { if (on === tick) return; tick = on; S.note(on ? 1150 : 860, 0.03, 0.03, 'triangle') }
  S.horn = () => { for (const hz of [415, 523]) { S.note(hz, 0.34, 0.075, 'sawtooth'); S.note(hz, 0.34, 0.06, 'square') } }
  S.kerb = (k) => { S.note(62, 0.16, min(0.3, 0.1 + k), 'sine'); S.note(118, 0.07, min(0.1, 0.04 + k * 0.2), 'triangle') }
  S.crash = (v) => { const t = performance.now(); if (t - thud < 260) return; thud = t; S.note(58, 0.26, min(0.5, 0.14 + v * 0.05), 'sine'); S.note(143, 0.1, min(0.2, v * 0.03), 'triangle'); S.note(690, 0.05, min(0.06, v * 0.01), 'square') }
  return S
})()
window.CarSound = CarSound
