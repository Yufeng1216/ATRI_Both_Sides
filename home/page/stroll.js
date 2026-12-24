// Somebody who lives on a planet on the way somewhere: the corners of the way, when it was begun and how fast. Where they are
// then follows from the clock, so that the world (../residents.js) and the window (residents.js) agree about it without a word.
'use strict'
const Stroll = (() => {
  const node = typeof module !== 'undefined'; const P = node ? require('./planet') : window.Planet; const W = node ? require('./walk') : window.Walk
  const S = {}
  // A storey waypoint also carries height, and on the far side of a lift ride, seconds and cabin facing.
  // Convert seconds to equivalent walking distance once, so the clock runs identically on both sides.
  // leg: { key, out: [[x, z], ...], t0: ms, pace: blocks a second }
  S.ready = (leg) => {
    if (leg.ways) return leg; const o = P.get(leg.key); const ways = leg.out.map(([x, z]) => W.way(o, x, z)); const upto = [0]
    for (let i = 1; i < ways.length; i++) {
      const [, , y, seconds] = leg.out[i]
      const distance = Math.acos(Math.max(-1, Math.min(1, ways[i - 1].reduce((n, v, k) => n + v * ways[i][k], 0)))) * (o.r + 1)
      if (seconds && leg.out[i - 1][2] === undefined && i === 1) leg.out[0][2] = leg.out[i][4]
      upto.push(upto[i - 1] + (seconds ? seconds * (leg.pace || 1.9) : Math.hypot(distance, y === undefined ? 0 : y - (leg.out[i - 1][2] ?? y))))
    }
    for (const [k, v] of Object.entries({ ways, upto, o })) Object.defineProperty(leg, k, { value: v, enumerable: false }) // not to be sent
    return leg
  }
  S.long = (leg) => S.ready(leg).upto[leg.upto.length - 1]
  S.at = (leg, now) => {
    const { ways, upto, o } = S.ready(leg); const end = upto[upto.length - 1]; const s = Math.max(0, Math.min(end, (now - leg.t0) / 1000 * leg.pace)); let i = 1; while (i < upto.length - 1 && upto[i] < s) i++
    const a = ways[i - 1]; const b = ways[i] || a; const d = (upto[i] || 0) - upto[i - 1]; let v = a
    if (d > 1e-6) { const k = (s - upto[i - 1]) / d; const w = leg.out[i][2] === undefined ? d / (o.r + 1) : Math.acos(Math.min(1, a.reduce((sum, c, j) => sum + c * b[j], 0))); if (w < 1e-7) v = b; else { const p = Math.sin((1 - k) * w) / Math.sin(w); const q = Math.sin(k * w) / Math.sin(w); v = a.map((x, n) => x * p + b[n] * q) } }
    const [x, z] = W.flat(o, v); const h = W.at(o, v); const [bx, bz] = W.flat(o, b)
    const ground = h === 255 ? 64 : W.high(h)
    const next = leg.out[i] || []; const y0 = leg.out[i - 1][2] ?? next[2] ?? ground
    const y = y0 + ((next[2] ?? ground) - y0) * (d ? (s - upto[i - 1]) / d : 1)
    return { x, y, z, yaw: next[3] ? next[5] : d > 1e-6 && s < end ? W.toward(o, { x, z }, { x: bx, z: bz }) : null, there: s >= end }
  }
  return S
})()
if (typeof module !== 'undefined') module.exports = Stroll; else window.Stroll = Stroll
