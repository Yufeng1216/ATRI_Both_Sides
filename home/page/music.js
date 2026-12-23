// The planets' tunes (songs.js), played on instruments made of plain waves (instruments.js): nothing is loaded. A song comes round with
// parts left out or changed, so that it does not wear thin.
/* global Instruments, Sound, Songs */
'use strict'
const Music = (() => {
  const pitch = (n) => 440 * 2 ** ((n - 69) / 12)
  const V = Instruments

  // What is played in the n-th round of a song from beat a to beat b: [[beat, instrument, pitch, how long, how loud]]
  function score (key, round, a, b) {
    const s = Songs.get(key); const all = []; const late = (t) => { const f = t % 1; return s.swing && Math.abs(f - 0.5) < 0.01 ? Math.floor(t) + s.swing : t }
    const plan = [[0, 0, 9], [0, 0, 9], [1, 1, 9], [null, 0, 9], [0, 1, 2], [1, 0, 9]][round % 6] // [which verse, played by the first or the second, how many of the others are there]
    if (plan[0] !== null) { const [first, loud, second] = s.lead; const v = s.tune[plan[0] % s.tune.length]; for (const [t, n, long] of v) if (t >= a && t < b) all.push([late(t), plan[1] && second ? second : first, n, long, loud * (0.9 + 0.1 * ((t * 7) % 2))]) }
    s.back.slice(0, plan[2]).forEach(([who, loud, fn]) => { for (let i = Math.floor(a / s.beats); i * s.beats < b && i < s.chords.length; i++) for (const [t, n, long] of fn(s.chords[i], i)) { const at = i * s.beats + t; if (at >= a && at < b) all.push([late(at), who, n, long, loud * (t ? 0.88 : 1)]) } })
    return all
  }

  // ----- playing -----
  const M = { VOICES: V, pitch, score, playing: '' }
  let part = null // { key, gain, from: when its round began, round, beat: up to where it has been put down }
  function stage ({ ctx, out, hall }, s, at) { const gain = ctx.createGain(); gain.gain.setValueAtTime(0, at); gain.connect(out); const wet = ctx.createGain(); wet.gain.value = s.wet; gain.connect(wet); wet.connect(hall); return gain }
  // key: the planet, "" in the air; near: you are in there yourself, not looking on
  M.tick = (planet, hour, near) => {
    const { ctx } = Sound; const now = ctx.currentTime; const key = planet && Songs.at(planet, hour)
    if (part && part.key !== key) { const g = part.gain; g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, 0.8); setTimeout(() => g.disconnect(), 6000); part = null; M.playing = '' }
    if (!key) return
    const s = Songs.get(key); const one = 60 / s.bpm
    if (!part) { part = { key, gain: stage(Sound, s, now), from: now + 1.2, round: 0, beat: 0 }; M.playing = key }
    part.gain.gain.setTargetAtTime(s.loud * (near ? 0.42 : 0.26), now, 1.5)
    const total = s.chords.length * s.beats; if (part.from + part.beat * one < now - 1) part.from = now + 0.2 - part.beat * one // it was asleep
    while (part.from + part.beat * one < now + 1.2) { // a little ahead, two beats at a time
      const to = Math.min(total, part.beat + 2); for (const [t, who, n, long, loud] of score(key, part.round, part.beat, to)) V[who](ctx, part.gain, part.from + t * one, pitch(n), long * one, loud)
      part.beat = to; if (to >= total) { part.from += total * one; part.beat = 0; part.round++ }
    }
  }
  // the same into a context that is only reckoned out, to look at how it sounds
  M.draft = (wired, key, seconds, round = 0) => { const s = Songs.get(key); const g = stage(wired, s, 0); g.gain.setValueAtTime(s.loud * 0.42, 0); const one = 60 / s.bpm; for (const [t, who, n, long, loud] of score(key, round, 0, Math.min(seconds / one, s.chords.length * s.beats))) V[who](wired.ctx, g, 0.05 + t * one, pitch(n), long * one, loud) }
  return M
})()
if (typeof module !== 'undefined') module.exports = Music; else window.Music = Music
