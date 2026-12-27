// The stations of Tokyo's wards call out: on the platform that a train is coming, where one is, a little tune before the
// doors close; inside, which station is next and on which side one gets off, when the timetable (train.js) says so. Heard
// only close to a station. Every word is ATRI's (voice/*.ogg). The melody before the doors close is cut from a recording of
// the Yamanote line, if it is there (voice/real/, see voice/CREDITS.md), else a tune of our own.
/* global Music, Planet, Sound, Train, Walk */
'use strict'
const Station = (() => {
  const NEAR = 9 // blocks from the platform to where nothing is heard any more
  const clips = {}; let asked = false; let last = null
  const W = Train.WAIT
  // [seconds from when a train stops, what, where it is heard: on the platform or in the car]; next_ and here_: with the name of the station
  const PLAN = [[-11.5, 'chime', 'platform'], [-9.6, 'soon', 'platform'], [0.5, 'here_', 'both'], [7.2, 'tune', 'platform'], [W - 3.9, 'close', 'both'], [W + 0.8, 'next_', 'car']]
  const load = (from, words) => Promise.all(words.map((w) => fetch(`voice/${from}${w}.ogg`).then((r) => { if (!r.ok) throw Error(w); return r.arrayBuffer() }).then((b) => Sound.ctx.decodeAudioData(b)).then((b) => { clips[w] = b })))
  const TUNE = [[0, 76], [0.17, 79], [0.34, 83], [0.51, 86], [0.85, 83], [1.02, 79], [1.36, 81], [1.53, 84], [1.7, 88], [2.04, 86], [2.38, 83], [2.72, 79], [2.89, 83], [3.06, 91]]
  const CHIME = [[0, 83], [0.32, 79], [0.64, 74], [0.96, 79]]
  function speaker (loud, off, at) { // a loudspeaker under a roof, duller from further off
    const { ctx, out, hall } = Sound; const g = ctx.createGain(); g.gain.value = loud; const low = ctx.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 320; const high = ctx.createBiquadFilter(); high.type = 'lowpass'; high.frequency.value = 7500 - 5500 * off
    low.connect(high); high.connect(g); g.connect(at ? Sound.at(at, out) : out); const wet = ctx.createGain(); wet.gain.value = 0.5; g.connect(wet); wet.connect(hall); return low
  }
  function call (what, loud, off, at) {
    const to = speaker(loud, off, at); const { ctx } = Sound
    if (what === 'chime' || (what === 'tune' && !clips.tune)) { for (const [t, n] of what === 'tune' ? TUNE : CHIME) Music.VOICES.box(ctx, to, ctx.currentTime + 0.05 + t * 1.25, Music.pitch(n), 1.2, 0.5); return }
    if (!clips[what]) return
    const s = ctx.createBufferSource(); s.buffer = clips[what]; s.connect(to); s.start()
  }
  return {
    PLAN,
    // who: the one whose ears these are
    tick (here, who) {
      if (here !== 'tokyo' || !Sound.ctx || !who.placed || who.pos.x > 5000) { last = null; return }
      if (!asked) { asked = true; const names = Train.STOPS.flatMap((s) => ['next_' + s.key, 'here_' + s.key]); load('', [...names, 'soon', 'close']).catch(() => {}); load('real/', ['tune']).catch(() => {}) }
      const now = Date.now(); const was = last; last = now; if (was === null || now - was > 1000) return
      const o = Planet.get('tokyo'); const at = (p) => Walk.apart(o, who.pos, p); const rides = who.pose.match(/rail(\d)/); const N = Train.STOPS.length
      Train.STOPS.forEach((s, i) => { // rides: hears what is said in that train, and a little of the platform it stands at
        const d = Math.min(...[-2.6, 0, 2.6].map((a) => at(Train.platform(i, a)))); if (!rides && d > NEAR) return
        for (let k = 0; k < Train.TRAINS; k++) {
          const inside = rides && +rides[1] === k; if (rides && !inside) continue
          for (const [sec, what, where] of PLAN) {
            const since = (t) => (Train.time(t, k) - s.from - sec + 2 * Train.ROUND) % Train.ROUND; if (since(now) >= since(was)) continue // not just now
            const loud = inside ? (where === 'platform' ? (sec < 0 ? 0 : 0.25) : 0.8) : where === 'car' ? 0 : 0.8 * Math.max(0, 1 - d / NEAR) ** 1.3
            if (loud > 0.02) call(what + (what === 'here_' ? s.key : what === 'next_' ? Train.STOPS[(i + 1) % N].key : ''), loud, inside ? 0.3 : Math.min(1, d / NEAR), inside ? null : { ...Train.platform(i, 0), y: 67.4 }) // from the loudspeaker under the roof
          }
        }
      })
    }
  }
})()
window.Station = Station
