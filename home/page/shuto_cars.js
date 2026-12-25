// Who else drives on the expressway (shuto.js): a handful of cars, always round, on the left. They keep their distance, go over to
// the other lane to pass whoever is slower, your car as well, and come back. Drawn with those in the streets (tokyo_traffic.js).
/* global Shuto, Traffic */
'use strict'
const ShutoCars = (() => {
  const KINDS = ['kei', 'taxi', 'truck', 'family', 'post', 'limo', 'kei', 'taxi']; const { min, max, abs, sign, sqrt } = Math; const LANE = 0.95; const FAR = 9
  const S = Shuto; const long = S.loop.long; const mod = (x) => (x % long + long) % long; const smooth = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x) }
  let all = []; let last = 0
  const C = { list: () => (all = KINDS.map((kind, i) => ({ deck: true, route: {}, kind, s: long * i / KINDS.length + (i * 37 % 11), off: -LANE, lane: -1, own: 6.4 + (i * 29 % 13) * 0.17, pace: 6, v: [0, 1, 0], t: [0, 0, 1], up: [0, 1, 0], h: 0, fade: 1 }))) }
  // one moment later (behind you they stay further off: there is where you look from); mine: your car { v, t, h, speed }, or null
  C.move = (now, mine) => {
    const dt = min(0.1, max(0, (now - last) / 1000)); last = now; const you = mine && mine.h > 1 ? S.on(mine.v, 64 + mine.h) : null; const at = you && you.q.kind === 'loop' ? { s: you.s, off: you.off, pace: mine.speed || 0, half: 1.5 } : null
    const others = at ? all.concat(at) : all; const half = (c) => c.half || Traffic.half[c.kind]
    const room = (c, lane) => { let gap = 99; let who = null; for (const d of others) { if (d === c || abs(d.off - lane * LANE) > 1.05) continue; let g = mod(d.s - c.s) - half(c) - half(d); if (d === at) g -= 5; if (g < gap && mod(d.s - c.s) < long / 2) { gap = g; who = d } } return [gap, who] }
    const behind = (c, lane) => others.every((d) => { if (d === c || abs(d.off - lane * LANE) > 1.05) return true; const g = mod(c.s - d.s); return g > long / 2 || g > half(c) + half(d) + 1.5 + max(0, d.pace - c.pace) * 1.6 })
    for (const c of all) {
      const [gap, who] = room(c, c.lane); if (gap < FAR && who.pace < c.own - 0.4) { const [g] = room(c, -c.lane); if (g > FAR * 1.4 && behind(c, -c.lane)) c.lane = -c.lane } else if (c.lane > 0) { const [g] = room(c, -1); if (g > FAR * 1.8 && behind(c, -1)) c.lane = -1 }
      const want = min(c.own, max(0, (room(c, c.lane)[0] - 1.2) * 1.3)); c.pace += max(-dt * 9, min(dt * 2.4, want - c.pace)); c.s = mod(c.s + c.pace * dt); const to = c.lane * LANE - c.off; c.off += sign(to) * min(abs(to), dt * 0.9 * min(1, c.pace / 3))
      const p = S.spot(S.loop, c.s, c.off); const a = S.spot(S.loop, c.s + 0.8).h - S.spot(S.loop, c.s - 0.8).h; const k = a / 1.6; const l = sqrt(1 + k * k); c.v = p.v; c.h = p.h; c.t = p.t.map((q, i) => (q + p.v[i] * k) / l); c.up = p.v.map((q, i) => (q - p.t[i] * k) / l); c.stop = want < c.pace - 0.4; c.signal = abs(to) > 0.1 ? (to > 0 ? -1 : 1) : 0
      c.fade = 1; if (at) { const d = min(mod(c.s - at.s), mod(at.s - c.s)); if (abs(c.off - at.off) < 1.25) c.fade = smooth((d - half(c) - 1.38) / 0.5) } // it never drives through you: it fades
    }
    return all
  }
  C.about = () => all.filter((c) => c.fade > 0.4)
  return C
})()
if (typeof module !== 'undefined') module.exports = ShutoCars; else window.ShutoCars = ShutoCars
