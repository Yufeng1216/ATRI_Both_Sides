// What one hears in Tokyo's streets, each only close to where it comes from: the birds of the crossings, the din of the pachinko hall, a
// store's door, crows at dawn and dusk, the temple's bell on the hour, a level crossing, cicadas and drums in summer, rain on the
// roofs. All of it is reckoned out here, nothing is a recording. sound.js makes it quieter while she talks.
/* global Cellars, Music, Planet, Season, Sites, Sound, TokyoGround, TokyoMap, TokyoPlan, Train, Walk, WeatherShow */
'use strict'
const StreetSound = (() => {
  const S = {}; const { sin, max, min, random } = Math
  let spots = null; let shops = null; let crossings = null; let rain = null; let inside = null; let gate = null; let gates = null; let bell = -1; let steps = 0
  const between = (h, a, b) => h >= a && h < b

  // a place a sound comes from: duller and softer from further off
  // and with more of the street's echo in it; at: where that is ({ x, z, y }), nothing for what is all round
  function from (loud, off, wet = 0.15, at = null) {
    const { ctx, out, hall } = Sound; const g = ctx.createGain(); g.gain.value = loud * (at ? 1.25 : 1); const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 9000 - 7000 * off; low.connect(g); const side = at ? Sound.at(at, out) : out; g.connect(side)
    const w = ctx.createGain(); w.gain.value = wet * (0.6 + 1.6 * off); g.connect(w); w.connect(hall); setTimeout(() => { low.disconnect(); g.disconnect(); w.disconnect(); if (side !== out) side.disconnect() }, 12000); return low
  }
  function slide (to, at, type, pitches, long, peak) { // one note that glides through these pitches
    const { ctx } = Sound; const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(pitches[0], at); pitches.slice(1).forEach((p, i) => o.frequency.linearRampToValueAtTime(p, at + long * (i + 1) / (pitches.length - 1)))
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + Math.min(0.03, long / 4)); g.gain.exponentialRampToValueAtTime(0.0008, at + long); o.connect(g); g.connect(to); o.start(at); o.stop(at + long + 0.05)
  }
  let hiss = null; const noise = () => { if (hiss) return hiss; const { ctx } = Sound; const n = ctx.sampleRate * 2; hiss = ctx.createBuffer(1, n, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < n; i++) d[i] = random() * 2 - 1; return hiss }
  function puff (to, at, long, peak, hz, q = 1) { const { ctx } = Sound; const s = ctx.createBufferSource(); s.buffer = noise(); s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = q; const g = ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, at + long); s.connect(f); f.connect(g); g.connect(to); s.start(at, random()); s.stop(at + long + 0.05) }

  // each: what one gust of it sounds like, and how many seconds till the next
  const PLAY = {
    cuckoo: (to, t) => { slide(to, t, 'sine', [988, 975], 0.16, 0.3); slide(to, t + 0.24, 'sine', [784, 770], 0.3, 0.3); return 1.5 },
    chick: (to, t) => { for (const k of [0, 0.17]) slide(to, t + k, 'sine', [2350, 3050, 2500], 0.12, 0.2); return 1.1 },
    pachinko: (to, t) => { for (let i = 0; i < 14; i++) { const p = 2200 + random() * 4200; slide(to, t + random() * 0.9, 'sine', [p, p * 0.99], 0.07, 0.06) } puff(to, t, 0.95, 0.09, 3800, 0.6); if (random() < 0.3) [72, 76, 79, 84, 88].forEach((n, i) => slide(to, t + 0.1 + i * 0.09, 'square', [Music.pitch(n), Music.pitch(n)], 0.12, 0.05)); return 0.85 },
    arcade: (to, t) => { const n = [60, 64, 67, 71, 74][Math.floor(random() * 5)] + 12; for (let i = 0; i < 4; i++) slide(to, t + i * 0.1, 'square', [Music.pitch(n + [0, 4, 7, 12][i]), Music.pitch(n + [0, 4, 7, 12][i])], 0.1, 0.05); return 0.7 + random() * 1.6 },
    crow: (to, t) => { const n = 2 + Math.floor(random() * 2); for (let i = 0; i < n; i++) { slide(to, t + i * 0.52, 'sawtooth', [560, 640, 430], 0.34, 0.1); puff(to, t + i * 0.52, 0.32, 0.13, 1500, 1.4) } return 5 + random() * 9 },
    cicada: (to, t) => { const { ctx } = Sound; const o = ctx.createOscillator(); const am = ctx.createGain(); const g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 62; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 4700; f.Q.value = 5; g.gain.setValueAtTime(0, t); for (let i = 0; i < 7; i++) { g.gain.linearRampToValueAtTime(0.9, t + i * 0.8 + 0.5); g.gain.linearRampToValueAtTime(0.35, t + i * 0.8 + 0.8) } g.gain.linearRampToValueAtTime(0, t + 6.6); am.gain.value = 0.8; o.connect(am); am.connect(f); f.connect(g); g.connect(to); o.start(t); o.stop(t + 6.7); return 7.5 + random() * 3 },
    taiko: (to, t) => { for (const [k, v] of [[0, 1], [0.5, 0.6], [0.75, 0.6], [1, 1], [1.5, 0.8], [1.75, 0.35], [2, 1]]) { slide(to, t + k, 'sine', [150, 62], 0.42, 0.65 * v); puff(to, t + k, 0.05, 0.2 * v, 900) } return 3 },
    clang: (to, t) => { for (const p of [700, 750]) slide(to, t, 'triangle', [p, p], 0.4, 0.16); return 0.46 },
    chimes: (to, t) => { const n = 1 + Math.floor(random() * 3); for (let i = 0; i < n; i++) { const p = 2100 + random() * 1300; slide(to, t + i * 0.23, 'sine', [p, p], 1.3, 0.09); slide(to, t + i * 0.23, 'sine', [p * 2.7, p * 2.7], 0.5, 0.03) } return 2 + random() * 4 }
  }
  function strike (to, t) { for (const [k, v, long] of [[1, 0.5, 7], [2.01, 0.28, 5], [2.74, 0.16, 3.5], [4.1, 0.08, 2]]) slide(to, t, 'sine', [104 * k * 1.01, 104 * k], long, v); puff(to, t, 0.12, 0.2, 420) }
  // Our own four notes, for whoever steps in.
  const door = (to, t) => [[0, 79], [0.17, 83], [0.34, 86], [0.62, 81]].forEach(([k, n]) => Music.VOICES.box(Sound.ctx, to, t + k, Music.pitch(n), 0.9, 0.34))

  const HIGH = { crow: 71, cicada: 68, cuckoo: 66.8, chick: 66.8, taiko: 65, chimes: 66.2 }; const world = (p, y = 65.2) => { const o = Planet.get('tokyo'); return { x: o.mid[0] + p[0], z: o.mid[1] + p[1], y } }
  function find () { // where all of it comes from: [what, [x, z] on the planet, how far it reaches, when]
    spots = []; const put = (what, p, reach, loud, when = () => true) => spots.push({ what, at: p, reach, loud, when, next: 0 })
    for (const key of ['shibuya', 'ginza', 'shinjuku', 'ikebukuro']) { const list = key === 'shibuya' ? [[-7, 7], [7, 7], [0, -11]] : TokyoGround.zebras(Sites.WARDS[key]).slice(0, 2); list.forEach(([x, z], i) => put(i % 2 ? 'chick' : 'cuckoo', Sites.spot(key, x, z), 9, 0.32, (h, now) => between(h, 7, 23) && Math.floor(now / 14000) % 2 === i % 2)) }
    for (const p of Sites.all('pachinko')) put('pachinko', p, 7.5, 0.5, (h) => between(h, 9, 23.5)); for (const p of [...Sites.all('games'), ...Sites.all('arcade')]) put('arcade', p, 6.5, 0.4, (h) => between(h, 9, 24))
    for (const p of [Sites.at('hall', 0, 'asakusa'), Sites.at('shrine'), Sites.at('inari'), Sites.at('zoo')]) { put('crow', p, 17, 0.45, (h) => between(h, 4.5, 8.5) || between(h, 16, 18.6)); put('cicada', p, 13, 0.16, (h, now, w) => Season.now === 'summer' && between(h, 6, 18.5) && w.kind !== 'rain') }
    put('taiko', Sites.at('hall', 0, 'asakusa'), 17, 0.5, (h) => Season.up === 'matsuri' && between(h, 18, 21)); for (const p of Sites.all('stall').slice(0, 2)) put('chimes', p, 7, 0.4, () => Season.now === 'summer')
    crossings = TokyoPlan.crossings().map((s) => { const p = TokyoMap.rail.at(s); return { at: [p.x, p.z], v: p.v, next: 0 } }); shops = ['konbini', 'tanuki', 'bakery', 'drugstore'].flatMap((n) => Sites.all(n))
  }
  function patter (dt, p) { // rain all round, dull under a roof; wind when it snows
    const w = WeatherShow.now; const { ctx } = Sound; const falls = p ? w.fall : 0
    if (!rain) { if (falls < 0.02) return; const s = ctx.createBufferSource(); s.buffer = noise(); s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(Sound.out); s.start(); rain = { s, f, g } }
    const dry = p && WeatherShow.dry(Planet.bend(p.clone())); const snow = w.kind === 'snow'; const to = falls * (snow ? 0.035 + 0.02 * sin(ctx.currentTime * 0.5) : 0.11) * (dry ? 0.5 : 1); rain.g.gain.setTargetAtTime(to, ctx.currentTime, 0.7); rain.f.frequency.setTargetAtTime(snow ? 420 + 160 * sin(ctx.currentTime * 0.37) : dry ? 900 : 5200, ctx.currentTime, 0.4)
    if (falls < 0.01 && rain.g.gain.value < 0.001) { rain.s.stop(); rain = null }
  }
  // who: the one whose ears these are; '' where nothing of it is heard
  S.tick = (dt, here, who, hour) => {
    if (!Sound.ctx) return; const there = here === 'tokyo' && who.placed && who.pos.x < 5000; const under = there && Cellars.of(who.pos); patter(dt, there && !under ? who.pos : null); steps += dt; if (!there || under || steps < 0.12) { if (!there) inside = null; return } steps = 0
    if (!spots) find(); const o = Planet.get('tokyo'); const t = Sound.ctx.currentTime; const now = Date.now(); const far = (p) => Walk.apart(o, who.pos, { x: o.mid[0] + p[0], z: o.mid[1] + p[1] }); const high = max(0, who.pos.y - 66) // up on a roof the street is far below
    for (const s of spots) { if (t < s.next || !s.when(hour, now, WeatherShow.now)) continue; const d = far(s.at) + high; if (d > s.reach) { s.next = t + 0.4; continue } const off = d / s.reach; s.next = t + PLAY[s.what](from(s.loud * (1 - off) ** 1.4, off, 0.15, world(s.at, HIGH[s.what])), t + 0.03) }
    for (const c of crossings) { if (t < c.next) continue; const d = far(c.at) + high; if (d > 11 || !Train.soon(now, c.v)) continue; const off = d / 11; c.next = t + PLAY.clang(from(0.4 * (1 - off) ** 1.4, off, 0.15, world(c.at, 66.5)), t + 0.03) }
    const into = shops.find((p) => far(p) < 2.1); if (into && into !== inside && inside !== null) door(from(0.4, 0.1, 0.15, world(into, 66)), t + 0.05); inside = into || false
    gates = gates || TokyoMap.WARDS.map((_, i) => Sites.station(i)); const through = gates.find((p) => far(p) < 0.85); if (through && through !== gate) S.beep(); gate = through
    const h = Math.floor(hour); if (h !== bell) { const d = far(Sites.at('hall', 0, 'asakusa')); if (bell >= 0 && between(h, 6, 19) && hour - h < 0.05 && d < 24) strike(from(0.6 * (1 - d / 24) ** 1.2, d / 30, 0.5, world(Sites.at('hall', 0, 'asakusa'), 67)), t + 0.05); bell = h }
  }
  S.tools = { from, slide, puff, noise } // for the sounds of other planets
  S.beep = () => { if (Sound.ctx) slide(from(0.3, 0), Sound.ctx.currentTime + 0.02, 'sine', [2000, 2000], 0.13, 0.4) } // a ticket gate
  return S
})()
window.StreetSound = StreetSound
