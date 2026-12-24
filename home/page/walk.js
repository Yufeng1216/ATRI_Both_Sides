// Walking round a planet: how you move over the ball itself, all the way round, and what stops
// you. The flat world is only a map of the ball (planet.js), pulled apart more and more towards
// the far side, so a step is taken on the ball and written down on the map again.
//
// ../ground.bin, made from the very shapes that are drawn (`npm run far`), says for every little
// piece of each ball how high one stands there: 0 = water, 255 = something is in the way.
// Used by the window (you) and by body.js (she, when she walks with you).
'use strict'
const Walk = (() => {
  const P = typeof module !== 'undefined' ? require('./planet') : window.Planet
  const CELL = 0.2; const LOW = 60; const FINE = 22; const SWIM = 62.1; const WIDE = 0.27; const UP = 1.1; const OUT = 3.1; const Q = Math.PI / 4
  const W = { SWIM, data: {}, roofs: [], stairs: [] } // roofs: high above the ground one can walk on too: { key, y, over(way, y), shut(way, y), high(way)? } (lookout.js, storeys.js), the higher ones first; and below it: under (cellars.js)
  const edge = (o) => Math.ceil((o.r + 1) * Math.PI / 2 / CELL) // little pieces along a side of the cube round the ball
  W.size = (o) => 6 * edge(o) ** 2
  W.level = (y) => Math.max(1, Math.min(254, Math.round((y - LOW) * FINE)))
  W.high = (n) => (n ? n / FINE + LOW : SWIM)
  W.load = (bytes) => { let i = 0; for (const o of P.LIST) { W.data[o.key] = bytes.subarray(i, i + W.size(o)); i += W.size(o) } }

  // map → ball (as seen from its middle) and back
  W.way = (o, x, z) => { const dx = x - o.mid[0]; const dz = z - o.mid[1]; const far = Math.hypot(dx, dz); const a = far / o.r; const k = far > 1e-9 ? Math.sin(a) / far : 0; return [dx * k, Math.cos(a), dz * k] }
  W.flat = (o, v) => { const side = Math.hypot(v[0], v[2]); const a = Math.atan2(side, v[1]); if (side < 1e-9) return [o.mid[0], o.mid[1] + a * o.r]; const k = a * o.r / side; return [o.mid[0] + v[0] * k, o.mid[1] + v[2] * k] }
  W.apart = (o, a, b) => { const p = W.way(o, a.x, a.z); const q = W.way(o, b.x, b.z); return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) * (o.r + 1) }

  W.cell = (o, v) => {
    const n = edge(o); const [x, y, z] = v; const ax = Math.abs(x); const ay = Math.abs(y); const az = Math.abs(z); let f, m, a, b
    if (ay >= ax && ay >= az) { f = y > 0 ? 0 : 1; m = ay; a = x; b = z } else if (ax >= az) { f = x > 0 ? 2 : 3; m = ax; a = y; b = z } else { f = z > 0 ? 4 : 5; m = az; a = x; b = y }
    const i = Math.min(n - 1, Math.floor((Math.atan(a / m) / Q + 1) / 2 * n)); const j = Math.min(n - 1, Math.floor((Math.atan(b / m) / Q + 1) / 2 * n)); return (f * n + j) * n + i
  }
  W.middle = (o, k) => { // which way the piece k lies
    const n = edge(o); const i = k % n; const j = Math.floor(k / n) % n; const f = Math.floor(k / n / n); const a = Math.tan(((i + 0.5) / n * 2 - 1) * Q); const b = Math.tan(((j + 0.5) / n * 2 - 1) * Q); const s = f % 2 ? -1 : 1
    const v = f < 2 ? [a, s, b] : f < 4 ? [s, a, b] : [a, b, s]; const l = Math.hypot(...v); return v.map((q) => q / l)
  }
  W.at = (o, v) => { const d = W.data[o.key]; return d ? d[W.cell(o, v)] : W.level(64) }

  // a direction on the map at v (as one faces there) ↔ along the ball
  const turned = (v, d, back) => { const s = Math.hypot(v[0], v[2]); if (s < 1e-9) return v[1] > 0 ? d : [d[0], -d[1], -d[2]]; const k = [v[2] / s, 0, -v[0] / s]; const sn = back ? -s : s; const dot = (k[0] * d[0] + k[2] * d[2]) * (1 - v[1]); const c = v[1]
    return [d[0] * c - k[2] * d[1] * sn + k[0] * dot, d[1] * c + (k[2] * d[0] - k[0] * d[2]) * sn, d[2] * c + k[0] * d[1] * sn + k[2] * dot] }
  W.turned = turned
  // A spot of a thing that stands at [x, z, turned, how large] on the planet: l = [x, y, z] in its own measure, yaw: which way one looks
  // there, in its own measure too. Where that is on the map, and how one looks there.
  W.on = (o, [x, z, ry = 0, size = 1], l0, yaw = 0) => {
    const [lx, y, lz] = l0.map((q) => q * size)
    const v = W.way(o, o.mid[0] + x, o.mid[1] + z); const c = Math.cos(ry); const s = Math.sin(ry); const t = turned(v, [lx * c + lz * s, 0, lz * c - lx * s]); const p = [0, 1, 2].map((i) => v[i] * (o.r + 1 + y) + t[i]); const l = Math.hypot(...p); const q = p.map((a) => a / l)
    const f = turned(v, [-Math.sin(yaw + ry), 0, -Math.cos(yaw + ry)]); const d = f[0] * q[0] + f[1] * q[1] + f[2] * q[2]; const g = turned(q, f.map((a, i) => a - q[i] * d), true); const [mx, mz] = W.flat(o, q); return { x: mx, y: l - o.r + 63, z: mz, yaw: Math.atan2(-g[0], -g[2]) }
  }
  W.far = (o, [x, z, a = 0]) => { const d = Math.hypot(x, z) || 1e-9; const k = (Math.PI * o.r - d) / d; return [x * k, z * k, 2 * Math.atan2(x, z) + Math.PI - a] } // of a thing told from the point furthest away
  W.toward = (o, a, b) => { const p = W.way(o, a.x, a.z); const q = W.way(o, b.x, b.z); const d = p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; const g = turned(p, q.map((c, i) => c - p[i] * d), true); return Math.atan2(-g[0], -g[2]) } // how one at a looks to b
  // How much one turns on the map in going straight from v to w: the map is flat, the ball is not.
  W.veer = (v, w) => 2 * Math.atan2(v[2] * w[0] - v[0] * w[2], 1 + v[1] + w[1] + v[0] * w[0] + v[1] * w[1] + v[2] * w[2])
  const along = (v, t, s) => { const c = Math.cos(s); const n = Math.sin(s); const q = [0, 1, 2].map((i) => v[i] * c + t[i] * n); const l = Math.hypot(...q); return [q.map((x) => x / l), [0, 1, 2].map((i) => t[i] * c - v[i] * n)] }

  W.along = along

  const RING = Array.from({ length: 10 }, (_, i) => i * Math.PI / 5)
  function shut (o, v, y, swims) { // how much is in the way of somebody standing there
    let n = 0; const high = y + (swims ? OUT : UP)
    const bad = (q) => { const k = W.at(o, q); return k === 255 || W.high(k) > high }
    if (bad(v)) n += 4; if (W.block && W.block(o, v, y)) n += 20 // your car, wherever it stands (car_drive.js)
    for (const a of RING) if (bad(along(v, turned(v, [Math.sin(a), 0, Math.cos(a)]), WIDE / (o.r + 1))[0])) n++
    return n
  }
  W.shut = shut
  W.free = (o, x, z) => { const v = W.way(o, x, z); const k = W.at(o, v); return k !== 255 && !shut(o, v, W.high(k), k === 0) }

  W.roof = (o, p, v = W.way(o, p.x, p.z)) => (o.key === 'tokyo' && p.y < 68 && W.stairs.find((d) => d.over(v))) || (o.key === 'tokyo' && (p.y > 66 || p.y < 65.2) ? W.roofs.find((d) => d.under ? p.y < 65.2 && d.over(v, p.y) : p.y > 66 && p.y > d.y - 1 && d.over(v)) : undefined) // the one somebody is on; stairs: in the open, from the street up (tokyo_stair.js)

  // Where the keys, or the stick of a pad, send you: [turned from ahead, how hard: 0...1], or null.
  W.push = (keys) => { if (keys.stick) return keys.stick; const f = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0); const s = (keys.right ? 1 : 0) - (keys.left ? 1 : 0); return f || s ? [Math.atan2(-s, f), 1] : null }

  // One step of `me` ({ x, y, z, yaw, fall }) on planet o. keys as in the game; returns how fast it goes.
  // Going straight on round the ball turns one on the map: yaw follows.
  W.step = (o, me, keys, dt) => {
    let v = W.way(o, me.x, me.z); const roof = W.roof(o, me, v); const shut = roof ? (o, q, y) => roof.shut(q, y) : W.shut; const swims = me.y < SWIM + 0.4 && W.at(o, v) === 0; me.wet = swims
    const push = W.push(keys); let went = 0
    if (push) {
      const pace = (swims ? 3 : keys.pace ? keys.pace : keys.sneak ? 1.5 : keys.sprint && (Math.cos(push[0]) > 0.1 || keys.free) ? 6.4 : 4.4) * push[1]; const face = me.yaw + push[0]; const now = shut(o, v, me.y, swims); const far = pace * dt / (roof ? o.r + roof.y - 63 : o.r + 1)
      const go = (from, a, s) => along(from, turned(from, [-Math.sin(face + a), 0, -Math.cos(face + a)]), s); const side = me.side || 1
      for (const a of [0, 0.35, 0.7, 1.05, 1.4, 1.75].flatMap((a) => (a ? [a * side, -a * side] : [0]))) { // along what is in the way
        const [q, t] = go(v, a, far * Math.max(0.35, Math.cos(a))); const is = shut(o, q, me.y, swims); if (is && (!now || is > now || (is === now && a))) continue
        if (Math.abs(a) > 1.1 && !now && ![0.5, 1, 1.5].some((r) => { const w = go(v, Math.sign(a) * Math.PI / 2, r / (o.r + 1))[0]; return !shut(o, w, me.y, swims) && !shut(o, go(w, 0, 0.6 / (o.r + 1))[0], me.y, swims) })) continue // round a tree, but not along a whole wall
        const d = turned(q, t, true); const by = Math.atan2(-d[0], -d[2]) - face - a; me.yaw += Math.atan2(Math.sin(by), Math.cos(by)); [me.x, me.z] = W.flat(o, q); v = q; went = pace * Math.max(0.35, Math.cos(a)); if (a) me.side = Math.sign(a); break
      }
    }
    const k = W.at(o, v); const floor = roof ? (roof.high ? roof.high(v) : roof.y) : k === 255 ? me.y : W.high(k); me.fall = me.fall || 0
    if (keys.jump && me.y <= floor + 0.02 && !swims) me.fall = 7.6
    if (me.fall > 0 || me.y > floor + 0.35) { me.fall -= 24 * dt; me.y = Math.max(floor, me.y + me.fall * dt); if (me.y === floor) me.fall = 0 } else { me.fall = 0; me.y += (floor - me.y) * (1 - Math.exp(-dt * 16)) }
    return went
  }

  W.towards = (o, a, b) => { // the yaw that leads from a to b, the short way
    const v = W.way(o, a.x, a.z); const w = W.way(o, b.x, b.z); const c = v[0] * w[0] + v[1] * w[1] + v[2] * w[2]; const d = turned(v, [0, 1, 2].map((i) => w[i] - v[i] * c), true); return Math.atan2(-d[0], -d[2])
  }
  W.open = (o, p, range = 6) => { // the nearest free spot
    if (W.free(o, p.x, p.z)) return { x: p.x, z: p.z }
    const v = W.way(o, p.x, p.z)
    for (let r = 0.3; r < range; r += 0.3) for (let i = 0; i < 16; i++) { const [x, z] = W.flat(o, along(v, turned(v, [Math.sin(i * Q / 2), 0, Math.cos(i * Q / 2)]), r / (o.r + 1))[0]); if (W.free(o, x, z)) return { x, z } }
    return { x: o.spawn[0], z: o.spawn[2] }
  }
  return W
})()
if (typeof module !== 'undefined') module.exports = Walk; else window.Walk = Walk
