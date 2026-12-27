// The heavy showers of a Tokyo summer: now and then the sky lights up, and the thunder rolls after it from where it was.
/* global Season, Sound, StreetSound, WeatherShow */
'use strict'
const Thunder = (() => {
  const T = { flash: 0 }; let next = 25; let due = null
  T.tick = (dt, here, who) => {
    T.flash = Math.max(0, T.flash - dt * (T.flash > 0.6 ? 7 : 2.2)); const w = WeatherShow.now; const on = here === 'tokyo' && Season.now === 'summer' && w.kind === 'rain' && w.fall > 0.55
    if (due && (due.in -= dt) < 0) { if (Sound.ctx && StreetSound.tools && on) roll(due.off, who); due = null } if (!on) return
    if ((next -= dt) < 0) { next = 18 + 45 * Math.random(); T.flash = 0.7 + 0.3 * Math.random(); const off = Math.random(); due = { in: 0.7 + 3.4 * off, off } }
  }
  function roll (off, who) {
    const { from, puff, slide } = StreetSound.tools; const a = Math.random() * 6.28; const t = Sound.ctx.currentTime + 0.05; const to = from(0.7 - 0.35 * off, 0.45 + 0.5 * off, 0.7, { x: who.pos.x + 30 * Math.cos(a), z: who.pos.z + 30 * Math.sin(a), y: 95 })
    if (off < 0.35) puff(to, t, 0.5, 0.5, 900, 0.4); for (let k = 0; k < 6; k++) { puff(to, t + 0.1 + k * (0.3 + 0.3 * Math.random()), 1.6, 0.6 - 0.07 * k, 90 + 60 * Math.random(), 0.5); slide(to, t + k * 0.4, 'sine', [58, 34], 1.1, 0.22) }
  }
  return T
})()
window.Thunder = Thunder
