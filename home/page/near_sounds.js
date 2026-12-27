// What goes by in Tokyo, heard from where it is: the train on its rails, the cars in the street, the river. One voice each, which follows the
// closest of its kind; it comes nearer, passes you from one ear to the other, and dies away.
/* global Planet, Sound, StreetSound, Traffic, Train, Walk */
'use strict'
const NearSounds = (() => {
  const { max, min, hypot, exp } = Math; const N = {}; let voices = null; let steps = 0
  function make () {
    const { ctx, hall } = Sound; const noise = StreetSound.tools.noise(); const one = (type, hz, q) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); const at = Sound.at({ x: 0, z: 0 }); g.connect(at); const w = ctx.createGain(); w.gain.value = 0.18; g.connect(w); w.connect(hall); s.start(0, Math.random()); return { f, g, at, was: null, pace: 0 } }
    return { rail: one('lowpass', 260, 0.7), wheels: one('bandpass', 1500, 0.8), car: one('bandpass', 420, 0.5), car2: one('bandpass', 420, 0.5) }
  }
  const set = (v, loud, p, hz) => { const t = Sound.ctx.currentTime; v.g.gain.setTargetAtTime(loud, t, 0.15); if (hz) v.f.frequency.setTargetAtTime(hz, t, 0.15); if (p) { const far = v.p && hypot(p.x - v.p.x, p.z - v.p.z) > 6; Sound.move(v.at, p, !far); v.p = p } }
  // who: whose ears they are; here: '' in the air and on other planets
  N.tick = (dt, here, who) => {
    if (!Sound.ctx || !StreetSound.tools) return; const there = here === 'tokyo' && who.placed && who.pos.x < 5000; if (!there) { if (voices) for (const k in voices) set(voices[k], 0); return }
    steps += dt; if (steps < 0.06) return; const long = steps; steps = 0; voices = voices || make(); const o = Planet.get('tokyo'); const high = max(0, who.pos.y - 66); const now = Date.now(); const inside = Walk.roof(o, who.pos) ? 0.35 : 1
    { // the train: where the car nearest to you is, and how fast it goes
      let best = null; for (let k = 0; k < Train.TRAINS; k++) { const c = Train.at(now, k); const p = { x: o.mid[0] + c.x, z: o.mid[1] + c.z, y: 65 }; const d = Walk.apart(o, who.pos, p) + high; if (!best || d < best.d) best = { d, p, k, still: !!c.waits } }
      const v = voices.rail; const moved = v.was && v.was.k === best.k ? Walk.apart(o, v.was.p, best.p) / long : 0; v.was = best; v.pace += (min(9, moved) - v.pace) * (1 - exp(-long * 4)); const near = max(0, 1 - best.d / 20) ** 1.7 * min(1, v.pace / 5) * (/rail/.test(who.pose || '') ? 0.3 : 1) * inside
      set(v, 0.5 * near, best.p, 170 + 26 * v.pace); set(voices.wheels, 0.1 * near, best.p, 900 + 150 * v.pace)
    }
    const at = Walk.way(o, who.pos.x, who.pos.z); const cars = Traffic.about ? Traffic.about(at).map((c) => [hypot(...c.v.map((q, i) => q - at[i])) * (o.r + 1) + high, c]).filter(([d]) => d < 11).sort((a, b) => a[0] - b[0]).slice(0, 2) : []
    for (const [i, name] of ['car', 'car2'].entries()) { // tyres on the street, louder the faster
      const v = voices[name]; const hit = cars[i]; if (!hit) { set(v, 0); v.was = null; continue } const [d, c] = hit; const pace = v.was && v.was.c === c ? hypot(...c.v.map((q, j) => q - v.was.v[j])) * (o.r + 1) / long : 0; v.was = { c, v: [...c.v] }; v.pace += (min(8, pace) - v.pace) * (1 - exp(-long * 5)); const [x, z] = Walk.flat(o, c.v)
      set(v, 0.17 * max(0, 1 - d / 11) ** 1.6 * min(1, v.pace / 4) * inside, { x, z, y: 64.4 }, 260 + 70 * v.pace)
    }
  }
  return N
})()
window.NearSounds = NearSounds
