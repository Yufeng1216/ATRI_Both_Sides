// The instruments of the planets' songs (songs.js), all made of plain waves and noise: each planet has its own.
// Every one: (context, where to, when, pitch in hertz, how long, how loud). music.js plays them.
'use strict'
const Instruments = (() => {
  function tone (ctx, to, t, type, hz, long, peak, up = 0.005, fade = 0.08) { // one wave with an even swell and fall
    const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + up); g.gain.setValueAtTime(peak, Math.max(t + up, t + long - fade)); g.gain.linearRampToValueAtTime(0, t + Math.max(long, up) + fade)
    o.connect(g); g.connect(to); o.start(t); o.stop(t + Math.max(long, up) + fade + 0.05); return [o, g]
  }
  function ping (ctx, to, t, type, hz, dies, peak) { // struck: loud at once, then dying away
    const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dies); o.connect(g); g.connect(to); o.start(t); o.stop(t + dies + 0.02); return [o, g]
  }
  let hiss = null
  function noise (ctx, to, t, dies, peak, kind, hz) {
    if (!hiss || hiss.sampleRate !== ctx.sampleRate) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); let s = 5; for (let i = 0; i < d.length; i++) { s = (s * 16807 + 11) % 2147483647; d[i] = s / 1073741823 - 1 } }
    const o = ctx.createBufferSource(); o.buffer = hiss; const f = ctx.createBiquadFilter(); f.type = kind; f.frequency.value = hz; const g = ctx.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dies); o.connect(f); f.connect(g); g.connect(to); o.start(t); o.stop(t + dies + 0.02)
  }
  const through = (ctx, to, type, hz) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.connect(to); return f }
  function steady (ctx, to, t, long, peak) { noise(ctx, to, t, long * 3, peak, 'lowpass', 2500) } // a piece of the sea
  // a tremble that grows once the note is there
  function sway (ctx, waves, hz, t, long, fast, deep, after) { const l = ctx.createOscillator(); const g = ctx.createGain(); l.frequency.value = fast; g.gain.setValueAtTime(0, t + after * 0.6); g.gain.linearRampToValueAtTime(hz * deep, t + after + 0.25); l.connect(g); for (const w of waves) g.connect(w.frequency); l.start(t); l.stop(t + long + 0.6) }
  // more breath than tone at first; it comes up from below
  function blow (ctx, to, t, hz, long, v, from, fast, deep, breath) {
    const [o] = tone(ctx, to, t, 'sine', hz, long, v * 0.38, 0.1, 0.18); const [p] = tone(ctx, to, t, 'triangle', hz * 2, long, v * 0.045, 0.14, 0.15); for (const [w, k] of [[o, 1], [p, 2]]) { w.frequency.setValueAtTime(hz * k * from, t); w.frequency.exponentialRampToValueAtTime(hz * k, t + Math.min(0.2, long * 0.4)) }
    sway(ctx, [o, p], hz, t, long, fast, deep, 0.35); noise(ctx, to, t, Math.min(1.4, long + 0.2), v * breath, 'bandpass', hz * 1.5)
  }
  const V = {
    box (ctx, to, t, hz, long, v) { ping(ctx, to, t, 'sine', hz, 1.7, v * 0.5); ping(ctx, to, t, 'sine', hz * 3.01, 0.5, v * 0.13); ping(ctx, to, t, 'sine', hz * 6.2, 0.12, v * 0.06) },
    piano (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', Math.min(5000, hz * 5)); const d = Math.max(0.9, long * 1.6) * (hz < 300 ? 1.5 : 1); ping(ctx, f, t, 'triangle', hz, d, v * 0.5); ping(ctx, f, t, 'triangle', hz * 1.003, d * 0.8, v * 0.22); ping(ctx, f, t, 'sine', hz * 2, d * 0.5, v * 0.14) },
    electric (ctx, to, t, hz, long, v) { // two waves, one shaking the other: an electric piano
      const d = Math.max(0.8, long * 1.5); const [car] = ping(ctx, to, t, 'sine', hz, d, v * 0.5); const m = ctx.createOscillator(); const g = ctx.createGain(); m.frequency.value = hz; g.gain.setValueAtTime(hz * 1.1 * v, t); g.gain.exponentialRampToValueAtTime(hz * 0.05, t + d * 0.6); m.connect(g); g.connect(car.frequency); m.start(t); m.stop(t + d); ping(ctx, to, t, 'sine', hz * 7, 0.09, v * 0.04)
    },
    pad (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', Math.min(1500, hz * 3)); for (const k of [0.996, 1.004]) tone(ctx, f, t, 'sawtooth', hz * k, long, v * 0.11, Math.min(0.9, long * 0.4), 0.7) },
    strings (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', Math.min(2600, hz * 4)); for (const k of [0.997, 1, 1.004]) tone(ctx, f, t, 'sawtooth', hz * k, long, v * 0.1, 0.28, 0.3) },
    horn (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', hz * 1.4); f.frequency.setValueAtTime(hz * 1.2, t); f.frequency.linearRampToValueAtTime(hz * 3.2, t + Math.min(0.4, long * 0.5)); f.frequency.linearRampToValueAtTime(hz * 1.6, t + long); tone(ctx, f, t, 'sawtooth', hz, long, v * 0.34, 0.09, 0.16) },
    flute (ctx, to, t, hz, long, v) { // bamboo: a breath, then a note that slides up into place and trembles
      const [o] = tone(ctx, to, t, 'sine', hz, long, v * 0.42, 0.07, 0.12); o.frequency.setValueAtTime(hz * 0.975, t); o.frequency.linearRampToValueAtTime(hz, t + 0.09); const [p] = tone(ctx, to, t, 'triangle', hz * 2, long, v * 0.05, 0.09, 0.1)
      const l = ctx.createOscillator(); const g = ctx.createGain(); l.frequency.value = 5.1; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(hz * 0.008, t + Math.min(0.7, long)); l.connect(g); g.connect(o.frequency); g.connect(p.frequency); l.start(t); l.stop(t + long + 0.3); noise(ctx, to, t, 0.12, v * 0.03, 'bandpass', hz * 2)
    },
    zither (ctx, to, t, hz, long, v) { // a plucked string, bent a little as it starts
      const f = through(ctx, to, 'lowpass', 1); f.frequency.setValueAtTime(Math.min(7000, hz * 9), t); f.frequency.exponentialRampToValueAtTime(hz * 1.6, t + 0.7); const [o] = ping(ctx, f, t, 'sawtooth', hz, 1.5, v * 0.3); o.frequency.setValueAtTime(hz * 1.012, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.07); ping(ctx, to, t, 'triangle', hz, 1.2, v * 0.16)
    },
    uke (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', 1); f.frequency.setValueAtTime(Math.min(5200, hz * 7), t); f.frequency.exponentialRampToValueAtTime(hz * 1.5, t + 0.25); ping(ctx, f, t, 'triangle', hz, 0.55, v * 0.55); ping(ctx, f, t, 'square', hz, 0.18, v * 0.1) },
    steel (ctx, to, t, hz, long, v) { const [o] = tone(ctx, to, t, 'triangle', hz, long, v * 0.3, 0.03, 0.18); o.frequency.setValueAtTime(hz * 0.92, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.13); const l = ctx.createOscillator(); const g = ctx.createGain(); l.frequency.value = 6; g.gain.value = hz * 0.007; l.connect(g); g.connect(o.frequency); l.start(t + 0.15); l.stop(t + long + 0.25) }, // slides into its notes
    whistle (ctx, to, t, hz, long, v) { const [o] = tone(ctx, to, t, 'sine', hz, long, v * 0.3, 0.05, 0.09); const l = ctx.createOscillator(); const g = ctx.createGain(); l.frequency.value = 5.8; g.gain.value = hz * 0.006; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + long + 0.2) },
    bass (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', 520); tone(ctx, f, t, 'triangle', hz, long * 0.9, v * 0.6, 0.01, 0.06); tone(ctx, f, t, 'sine', hz, long * 0.9, v * 0.25, 0.01, 0.06) },
    drone (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', 300); for (const k of [1, 1.5, 2.004]) tone(ctx, f, t, 'sawtooth', hz * k, long, v * 0.13 / k, 1.6, 1.4) },
    kick (ctx, to, t, hz, long, v) { const [o] = ping(ctx, to, t, 'sine', 110, 0.26, v * 0.8); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.1) },
    snare (ctx, to, t, hz, long, v) { noise(ctx, to, t, 0.15, v * 0.3, 'bandpass', 1900); ping(ctx, to, t, 'triangle', 190, 0.09, v * 0.2) },
    hat (ctx, to, t, hz, long, v) { noise(ctx, to, t, 0.045, v * 0.16, 'highpass', 7500) },
    wood (ctx, to, t, hz, long, v) { ping(ctx, to, t, 'sine', 920, 0.07, v * 0.35); ping(ctx, to, t, 'triangle', 1430, 0.035, v * 0.12) },
    drum (ctx, to, t, hz, long, v) { const [o] = ping(ctx, to, t, 'sine', 92, 0.7, v * 0.7); o.frequency.setValueAtTime(104, t); o.frequency.exponentialRampToValueAtTime(74, t + 0.2); noise(ctx, to, t, 0.05, v * 0.1, 'lowpass', 900) },
    // ----- the valley: bamboo flute, two-stringed fiddle, lute, long zither, gongs -----
    dizi (ctx, to, t, hz, long, v) { // bright, with a paper skin that buzzes; a quick note from above leads in
      const [o] = tone(ctx, to, t, 'sine', hz, long, v * 0.32, 0.03, 0.07); const [p] = tone(ctx, to, t, 'triangle', hz * 2, long, v * 0.09, 0.04, 0.06); const f = through(ctx, to, 'bandpass', Math.min(6000, hz * 4)); f.Q.value = 2; tone(ctx, f, t, 'sawtooth', hz, long, v * 0.12, 0.04, 0.05)
      if (long > 0.3) { o.frequency.setValueAtTime(hz * 1.122, t); o.frequency.setValueAtTime(hz, t + 0.055); } sway(ctx, [o, p], hz, t, long, 6.4, 0.009, 0.2); noise(ctx, to, t, 0.07, v * 0.05, 'bandpass', hz * 3)
    },
    erhu (ctx, to, t, hz, long, v) { // it slides into every note and sings on it
      const f = through(ctx, to, 'lowpass', Math.min(3400, hz * 5)); const b = through(ctx, f, 'peaking', 950); b.gain.value = 7; b.Q.value = 1.4; const [o] = tone(ctx, b, t, 'sawtooth', hz, long, v * 0.17, 0.09, 0.14); const [p] = tone(ctx, b, t, 'triangle', hz, long, v * 0.16, 0.1, 0.14)
      for (const w of [o, p]) { w.frequency.setValueAtTime(hz * 0.93, t); w.frequency.exponentialRampToValueAtTime(hz, t + Math.min(0.16, long * 0.4)) } sway(ctx, [o, p], hz, t, long, 5.6, 0.013, 0.25)
    },
    pipa (ctx, to, t, hz, long, v) { const n = long > 0.8 ? Math.min(24, Math.floor(long / 0.082)) : 1; for (let i = 0; i < n; i++) { const at = t + i * 0.082; const k = v * (n > 1 ? 0.55 + 0.35 * Math.sin(i / n * Math.PI) : 1); const f = through(ctx, to, 'lowpass', Math.min(6500, hz * 8)); ping(ctx, f, at, 'sawtooth', hz, n > 1 ? 0.2 : 0.55, k * 0.24); ping(ctx, to, at, 'triangle', hz * 2, 0.12, k * 0.08) } }, // long notes are rolled
    guzheng (ctx, to, t, hz, long, v) { // rings long; the left hand bends it
      const f = through(ctx, to, 'lowpass', 1); f.frequency.setValueAtTime(Math.min(8000, hz * 10), t); f.frequency.exponentialRampToValueAtTime(hz * 1.8, t + 1.1); const [o] = ping(ctx, f, t, 'sawtooth', hz, 2.4, v * 0.26); const [p] = ping(ctx, to, t, 'triangle', hz, 2, v * 0.17); ping(ctx, to, t, 'sine', hz * 3, 0.3, v * 0.05); if (long > 0.45) sway(ctx, [o, p], hz, t, 1.5, 5, 0.011, 0.12)
    },
    gong (ctx, to, t, hz, long, v) { for (const [k, d, a] of [[1, 5, 0.3], [1.48, 4, 0.16], [2.09, 3, 0.14], [2.9, 1.8, 0.09], [4.2, 1, 0.06]]) { const [o] = ping(ctx, to, t, 'sine', 98 * k, d, v * a); o.frequency.setValueAtTime(98 * k * 1.03, t); o.frequency.exponentialRampToValueAtTime(98 * k, t + 0.5) } noise(ctx, to, t, 0.9, v * 0.05, 'bandpass', 1400) },
    cymbal (ctx, to, t, hz, long, v) { noise(ctx, to, t, 0.28, v * 0.16, 'bandpass', 4200); for (const k of [1180, 1760, 2650]) ping(ctx, to, t, 'triangle', k, 0.16, v * 0.05) },
    // ----- Tokyo: the long bamboo flute, koto, three strings, the festival's drums; and the little machines -----
    shaku (ctx, to, t, hz, long, v) { blow(ctx, to, t, hz, long, v, 0.944, 4.6, 0.016, 0.1) },
    bue (ctx, to, t, hz, long, v) { const [o] = tone(ctx, to, t, 'sine', hz, long, v * 0.34, 0.02, 0.05); tone(ctx, to, t, 'triangle', hz * 2, long, v * 0.05, 0.03, 0.05); o.frequency.setValueAtTime(hz * 1.06, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.05); sway(ctx, [o], hz, t, long, 7, 0.008, 0.22); noise(ctx, to, t, 0.09, v * 0.07, 'bandpass', hz * 2) },
    koto (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', 1); f.frequency.setValueAtTime(Math.min(9000, hz * 12), t); f.frequency.exponentialRampToValueAtTime(hz * 1.4, t + 0.6); const [o] = ping(ctx, f, t, 'sawtooth', hz, 1.7, v * 0.24); const [p] = ping(ctx, to, t, 'sine', hz, 1.6, v * 0.24); noise(ctx, to, t, 0.02, v * 0.12, 'highpass', 3000); if (long > 1.4) for (const w of [o, p]) { w.frequency.setValueAtTime(hz, t + 0.22); w.frequency.linearRampToValueAtTime(hz * 1.045, t + 0.34); w.frequency.linearRampToValueAtTime(hz, t + 0.55) } }, // a long one is pressed and let go
    shamisen (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'bandpass', Math.min(2600, hz * 3)); f.Q.value = 0.7; ping(ctx, f, t, 'sawtooth', hz, 0.5, v * 0.55); ping(ctx, f, t, 'square', hz * 2.01, 0.22, v * 0.12); noise(ctx, to, t, 0.03, v * 0.3, 'bandpass', 2100); ping(ctx, to, t, 'triangle', 240, 0.05, v * 0.16) },
    taiko (ctx, to, t, hz, long, v) { const [o] = ping(ctx, to, t, 'sine', 70, 0.8, v * 0.9); o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.16); noise(ctx, to, t, 0.07, v * 0.22, 'lowpass', 700) },
    kane (ctx, to, t, hz, long, v) { for (const [k, d, a] of [[2350, 0.22, 0.12], [3720, 0.14, 0.08], [5900, 0.06, 0.04]]) ping(ctx, to, t, 'triangle', k, long > 0.3 ? d * 2 : d, v * a) },
    chip (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', 5200); const [o] = tone(ctx, f, t, 'square', hz, long * 0.85, v * 0.13, 0.004, 0.02); if (long > 0.5) sway(ctx, [o], hz, t, long, 6.5, 0.007, 0.18); tone(ctx, f, t + 0.09, 'square', hz, long * 0.8, v * 0.04, 0.004, 0.02) },
    bell (ctx, to, t, hz, long, v) { for (const [k, d, a] of [[1, 6, 0.32], [2.02, 4, 0.14], [2.74, 2.6, 0.1], [5.4, 0.8, 0.04]]) ping(ctx, to, t, 'sine', 131 * k, d, v * a) },
    // ----- the city at night: bass, damped guitar, brass, saxophone -----
    slap (ctx, to, t, hz, long, v) { // the thumb on the low string; the high ones are pulled and snap back
      const pop = hz > 95; const f = through(ctx, to, 'lowpass', 1); f.Q.value = 4; f.frequency.setValueAtTime(pop ? 4200 : 2300, t); f.frequency.exponentialRampToValueAtTime(pop ? 700 : 380, t + 0.16)
      tone(ctx, f, t, 'sawtooth', hz, long, v * 0.34, 0.004, 0.05); tone(ctx, to, t, 'sine', hz, long, v * 0.4, 0.006, 0.05); noise(ctx, to, t, pop ? 0.03 : 0.018, v * (pop ? 0.2 : 0.1), 'bandpass', pop ? 3200 : 1700)
    },
    cut (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'bandpass', 2300); f.Q.value = 0.8; ping(ctx, f, t, 'sawtooth', hz, Math.max(0.05, long), v * 0.42); ping(ctx, f, t, 'square', hz * 2.003, Math.max(0.04, long * 0.7), v * 0.12); noise(ctx, to, t, 0.02, v * 0.08, 'bandpass', 4200) }, // a guitar, damped at once
    shush (ctx, to, t, hz, long, v) { noise(ctx, to, t, 0.2, v * 0.15, 'highpass', 6800) },
    brass (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', 1); f.frequency.setValueAtTime(hz * 1.5, t); f.frequency.linearRampToValueAtTime(Math.min(6500, hz * 7), t + 0.045); f.frequency.linearRampToValueAtTime(hz * 2.5, t + 0.045 + long); for (const k of [0.996, 1.005]) tone(ctx, f, t, 'sawtooth', hz * k, long, v * 0.17, 0.018, 0.06) },
    sax (ctx, to, t, hz, long, v) { // a reed: leans into the note from below, trembles once it is held
      const f = through(ctx, to, 'lowpass', Math.min(4600, hz * 5)); const b = through(ctx, f, 'peaking', 1150); b.gain.value = 8; b.Q.value = 1.1; const [o] = tone(ctx, b, t, 'sawtooth', hz, long, v * 0.16, 0.03, 0.09); const [p] = tone(ctx, b, t, 'square', hz, long, v * 0.05, 0.05, 0.08)
      for (const w of [o, p]) { w.frequency.setValueAtTime(hz * 0.955, t); w.frequency.exponentialRampToValueAtTime(hz, t + 0.07) } if (long > 0.45) sway(ctx, [o, p], hz, t, long, 5.4, 0.009, 0.25); noise(ctx, to, t, Math.min(0.25, long), v * 0.025, 'bandpass', hz * 3)
    },
    vibes (ctx, to, t, hz, long, v) { ping(ctx, to, t, 'sine', hz, 1.3, v * 0.5); ping(ctx, to, t, 'sine', hz * 4, 0.35, v * 0.12); ping(ctx, to, t, 'triangle', hz * 1.003, 0.8, v * 0.1) },
    // ----- under the sea: a squeeze box, a marimba, the surf -----
    squeeze (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', Math.min(4200, hz * 6)); for (const k of [0.995, 1, 1.006]) tone(ctx, f, t, 'sawtooth', hz * k, long * 0.92, v * 0.075, 0.025, 0.05); tone(ctx, f, t, 'square', hz, long * 0.92, v * 0.04, 0.03, 0.05) },
    marimba (ctx, to, t, hz, long, v) { ping(ctx, to, t, 'sine', hz, 0.6, v * 0.55); ping(ctx, to, t, 'sine', hz * 3.93, 0.11, v * 0.16); noise(ctx, to, t, 0.015, v * 0.1, 'bandpass', 1500) },
    surf (ctx, to, t, hz, long, v) { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + long * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + long); const f = through(ctx, g, 'lowpass', 500); f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1500, t + long * 0.45); f.frequency.linearRampToValueAtTime(350, t + long); g.connect(to); for (let s = 0; s < long; s += 0.9) steady(ctx, f, t + s, Math.min(0.9, long - s), v * 0.09) },
    // ----- the desert: a short-necked lute, a reed flute, the goblet drum; the band in the bar -----
    oud (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', 1); f.frequency.setValueAtTime(Math.min(3800, hz * 7), t); f.frequency.exponentialRampToValueAtTime(hz * 1.3, t + 0.4); const [o] = ping(ctx, f, t, 'sawtooth', hz, 0.95, v * 0.36); ping(ctx, to, t, 'triangle', hz, 0.8, v * 0.24); noise(ctx, to, t, 0.02, v * 0.14, 'bandpass', 1300); if (long > 0.45) { o.frequency.setValueAtTime(hz * 0.944, t); o.frequency.setValueAtTime(hz, t + 0.07) } if (long > 1.2) for (let i = 1; i < 5; i++) ping(ctx, f, t + 0.3 + i * 0.11, 'triangle', hz, 0.3, v * 0.16) },
    ney (ctx, to, t, hz, long, v) { blow(ctx, to, t, hz, long, v, 0.965, 5.2, 0.011, 0.16) },
    doum (ctx, to, t, hz, long, v) { const [o] = ping(ctx, to, t, 'sine', 100, 0.42, v * 0.8); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(82, t + 0.07) },
    tek (ctx, to, t, hz, long, v) { noise(ctx, to, t, 0.055, v * 0.34, 'bandpass', 3300); ping(ctx, to, t, 'triangle', 620, 0.05, v * 0.2) },
    clar (ctx, to, t, hz, long, v) { const f = through(ctx, to, 'lowpass', Math.min(3600, hz * 4)); const [o] = tone(ctx, f, t, 'square', hz, long * 0.9, v * 0.2, 0.018, 0.04); o.frequency.setValueAtTime(hz * 0.96, t); o.frequency.exponentialRampToValueAtTime(hz, t + 0.05); if (long > 0.4) sway(ctx, [o], hz, t, long, 5.5, 0.006, 0.15) },
    // ----- the little star: glasses touched with a wet finger -----
    glass (ctx, to, t, hz, long, v) { const [o] = tone(ctx, to, t, 'sine', hz, long, v * 0.34, 0.14, 0.5); tone(ctx, to, t, 'sine', hz * 2.003, long, v * 0.07, 0.2, 0.4); sway(ctx, [o], hz, t, long, 4, 0.003, 0.3) }
  }
  return V
})()
if (typeof module !== 'undefined') module.exports = Instruments; else window.Instruments = Instruments
