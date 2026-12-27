// Local recordings with FreePD fallback. The original score remains available for missing files and tests.
/* global Instruments, Sound, Songs, Planet, Lookout, Walk, Sites, HanabiTime */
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
  function fallback (planet, hour, near, always = '') {
    const { ctx } = Sound; const now = ctx.currentTime; const key = always || (planet && Songs.at(planet, hour))
    if (part && part.key !== key) { const g = part.gain; g.gain.cancelScheduledValues(now); g.gain.setTargetAtTime(0, now, 1.8); setTimeout(() => g.disconnect(), 12000); part = null; M.playing = '' }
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
  // Stream the current local recording through the same mix as speech ducking and mute.
  // Gain trims target -27 LUFS before the master volume. See bgm/SOURCES.txt.
  const trims = {
    'home.am': 0.3428,
    'home.day': 0.5248,
    'home.pm': 0.1429,
    'prince': 0.5129,
    'sponge.am': 0.2917,
    'sponge.day': 0.2483,
    'sponge.pm': 0.1202,
    'wars.am': 0.1622,
    'wars.day': 0.1303,
    'wars.pm': 0.2985,
    'tokyo.am': 0.1995,
    'tokyo.day': 0.3350,
    'tokyo.pm': 0.1928,
    'tokyo.am.2': 0.3589,
    'tokyo.am.3': 0.3020,
    'tokyo.day.2': 0.1059,
    'tokyo.day.3': 0.1334,
    'tokyo.dusk.2': 0.2786,
    'tokyo.late.2': 0.5433,
    'tokyo.late.3': 0.3090,
    'tokyo.pm.2': 0.4266,
    'tokyo.pm.3': 0.2138,
    'tokyo.pm.4': 0.1334,
    'tokyo.rain.2': 0.2042,
    'tokyo.rain.3': 0.2427,
    'tokyo.live': 0.2723,
    'tokyo.bar': 0.3162,
    'tokyo.food': 0.3589,
    'bamboo.am': 0.2786,
    'bamboo.day': 0.2399,
    'bamboo.pm': 0.2600
  }
  // Private recordings are optional. Values are integrated LUFS measured over each file.
  const levels = {
    'tokyo.am': -31.7,
    'tokyo.day': -27.5,
    'tokyo.pm': -23.2,
    'tokyo.late': -32.7,
    'tokyo.rain': -27.5,
    'tokyo.dusk': -32.9,
    'tokyo.bar': -32.9,
    'tokyo.live': -27.8,
    'tokyo.food': -26.7,
    'tokyo.fireworks': -26.4,
    'tokyo.wheel': -27.8,
    'tokyo.roof': -25.9,
    'tokyo.flat': -23.2,
    'tokyo.rail': -29.3,
    // the ones that are always there
    'home.base': -35.4,
    'prince.base': -26.4,
    'sponge.base': -28.7,
    'wars.base': -26.7,
    'bamboo.base': -28.3,
  }
  const FILES = { 'home.base': 'home.room', 'prince.base': 'prince.sky', 'sponge.base': 'sponge.beach', 'wars.base': 'wars.wild', 'bamboo.base': 'bamboo.grove' } // under which name they lie there
  const unavailable = new Set()
  const positions = new Map()
  // What there is for one moment, one after the other: the private recording, tokyo.day.mp3, tokyo.day.2.mp3 …
  const turns = new Map()
  M.shelf = key => [
    ...(levels[key] === undefined ? [] : [{ id: (FILES[key] || key) + '.local.m4a', trim: 10 ** ((-27 - levels[key]) / 20) }]),
    ...[key, key + '.2', key + '.3', key + '.4'].filter(k => trims[k] !== undefined).map(k => ({ id: k + '.mp3', trim: trims[k] }))
  ].filter(q => !unavailable.has(q.id))
  const fadeSeconds = 8
  let current = null
  let pending = ''
  let since = 0
  // It is never quite silent. One piece of the time of day, then for a few minutes the soft one that every planet has at all hours (its
  // `base`), then another one; one goes over into the other. Not where the music belongs to what is going on, nor on the way.
  const ALWAYS = /^(space|tokyo\.(live|bar|food|fireworks|wheel|rail))$/
  const LONG = 240 // seconds: whoever goes from one place to the next hears no more than this without a rest
  const rest = { till: 0, on: null, from: 0, over: true }
  M.rests = () => rest.till
  const pause = (now, planet) => { rest.till = now + 180 + Math.random() * 180; rest.on = planet; rest.over = true; M.playing = '' }
  const SOFT = 0.72 // the one that is always there, beside the others

  // Resolve special locations before the normal planet/time schedule.
  M.scene = (planet, hour, state) => {
    const base = planet && Songs.at(planet, hour)
    if (state && state.space) return 'space'
    if (!state || planet !== 'tokyo' || !state.who || !state.who.placed) return base
    const { who, rain } = state
    const p = who.pos
    const pose = who.pose || ''
    const o = Planet.get(planet)
    {
      if (/rail/.test(pose)) return 'tokyo.rail'
      if (/wheel/.test(pose)) return 'tokyo.wheel'
      if (Lookout.up(p) && Lookout.over(Walk.way(o, p.x, p.z))) return 'tokyo.roof'
      const close = (name, r) => {
        const site = Sites.at(name)
        return Walk.apart(o, p, { x: site[0] + o.mid[0], z: site[1] + o.mid[1] }) < r
      }
      if (p.y < 66 && close('flat', 3.2)) return 'tokyo.flat'
      if (HanabiTime.at() >= 0 && close('hanabi', 35)) return 'tokyo.fireworks'
      if (rain) return 'tokyo.rain'
      if (hour >= 23 || hour < 5) return 'tokyo.late'
      if (hour >= 17 && hour < 18) return 'tokyo.dusk'
    }
    return base
  }

  const fading = new Set()
  function ramp (gain, level, seconds) {
    const now = Sound.ctx.currentTime
    const g = gain.gain
    const start = g.value
    g.cancelScheduledValues(now)
    g.setValueAtTime(start, now)
    for (let i = 1; i <= 32; i++) {
      const t = i / 32
      g.linearRampToValueAtTime(start + (level - start) * t * t * (3 - 2 * t), now + seconds * t)
    }
  }
  function retire (track, seconds = 8) {
    const { audio, source, gain, id } = track
    if (track.finished) positions.delete(id)
    else if (!track.failed) positions.set(id, audio.currentTime)
    const release = () => {
      fading.delete(gain)
      audio.onerror = null
      audio.pause()
      source.disconnect()
      gain.disconnect()
      audio.removeAttribute('src')
      audio.load()
    }
    if (audio.paused) return release()
    fading.add(gain)
    ramp(gain, 0, seconds)
    setTimeout(release, seconds * 1000 + 100)
  }

  function open (key, { id, trim }, alone) {
    const audio = new Audio('bgm/' + id)
    audio.loop = alone
    if (positions.has(id)) audio.currentTime = positions.get(id)
    const source = Sound.ctx.createMediaElementSource(audio)
    const gain = Sound.ctx.createGain()
    gain.gain.value = 0
    source.connect(gain)
    gain.connect(Sound.out)
    const track = { key, id, audio, source, gain, trim, near: null, failed: false }
    const play = () => audio.play().catch(err => {
      if (current !== track) return
      if (err.name === 'NotAllowedError') {
        window.addEventListener('pointerdown', () => { if (current === track) play() }, { once: true })
      } else track.failed = true
    })
    audio.onerror = () => { track.failed = true }
    play()
    return track
  }

  if (typeof Sound !== 'undefined' && Sound.onRest) Sound.onRest((on) => { if (current) { if (on) current.audio.pause(); else current.audio.play().catch(() => {}) } })

  M.tick = (planet, hour, near, state) => {
    const space = !!(state && state.space)
    if (space) planet = 'space' // on the way: never silent, never cut off
    const now = Sound.ctx.currentTime
    const base = planet && Songs.at(planet, hour)
    const scene = M.scene(planet, hour, state)
    const key = M.shelf(scene).length ? scene : base
    const shelf = key ? M.shelf(key) : []
    const always = ALWAYS.test(key || '')
    if (key && !turns.has(key)) turns.set(key, Math.floor(Math.random() * Math.max(1, shelf.length))) // not always the same one first
    const advance = (shelf.length > 1 || !always) && current && current.key === key && !current.failed &&
      (current.audio.ended || current.audio.duration - current.audio.currentTime <= fadeSeconds)
    if (advance) {
      current.finished = true
      turns.set(key, (shelf.findIndex(q => q.id === current.id) + 1) % shelf.length)
      if (!always) { retire(current); current = null; pause(now, planet); return }
    }
    const resting = now < rest.till && rest.on === planet && !always; const base0 = resting ? Songs.base(planet) : ''
    if (!shelf.length && key && !always && !resting && rest.on !== planet + ' ') { rest.on = planet + ' '; rest.from = now } // nothing but the score: it takes turns with the soft one too
    if (!shelf.length && key && !always && !resting && now - rest.from > LONG * 0.8) pause(now, planet)
    const soft = base0 ? M.shelf(base0)[0] : null
    if (base0 && !soft) { if (current) { retire(current); current = null } fallback(planet, hour, near, base0); M.playing = base0; return }
    const next = soft || shelf[(turns.get(key) || 0) % Math.max(1, shelf.length)]
    const id = next ? next.id : ''
    if (current && current.failed) {
      unavailable.add(current.id)
      retire(current)
      current = null
      M.playing = ''
      return
    }
    if (pending !== id) { pending = id; since = now }
    if (current && current.id !== id) {
      if (key && !advance && !space && now - since < 2) return
      const enough = !always && !current.soft && current.on === planet && now - rest.from > LONG
      retire(current, space ? 5 : fadeSeconds)
      current = null
      M.playing = ''
      if (enough) return pause(now, planet)
    }
    if (!id) return fallback(planet, hour, near)
    const landed = !!part && part.key === 'space'
    if (part) fallback('', hour, near)
    if (!current) { if (rest.over) { rest.over = false; rest.from = now } current = open(key, soft ? { ...next, trim: next.trim * SOFT } : next, !!soft || (always && shelf.length < 2)); current.on = planet; current.soft = !!soft }
    M.playing = soft ? base0 : key
    if (near !== current.near) {
      current.near = near
      ramp(current.gain, current.trim * (near ? 1 : 0.62), landed ? 4 : fadeSeconds)
    }
  }
  return M
})()
if (typeof module !== 'undefined') module.exports = Music; else window.Music = Music
