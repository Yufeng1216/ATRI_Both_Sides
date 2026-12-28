// ほしわたり, the bullet train between Tokyo and Kyoto: one line there and back, two trains that leave both ends at the same
// moment and pass each other half way among the stars. Before it leaves for the other planet the line goes once round the one it is on,
// over the roofs and round what is higher, and before it comes down it goes once round the other. Where they are depends on the clock alone, so the world (node) and the
// window agree. A train never turns round: it goes back the other way, its seats turn over instead. Out in the open there are two
// tracks (each train keeps left); before the stations they run together, for only one train is ever in a station.
// How it looks: shinkansen_car.js; its platform in Tokyo: shinkansen_station.js, in Kyoto: kyoto_station.js.
'use strict'
const Shinkansen = (() => {
  const node = typeof module !== 'undefined'; const W = node ? require('./walk') : window.Walk; const P = node ? require('./planet') : window.Planet; const Line = (node ? require('./tokyo_map') : window.TokyoMap).rail
  const { sqrt, max, min, hypot, floor } = Math; const S = {}
  const WAIT = 56; const RIDE = 64; const ROUND = 2 * (WAIT + RIDE); const TURN = [6, 10] // seconds at a station, on the way; when the seats turn over
  const STEP = 5.7; const CARS = 3; const FLOOR = 0.86; const APART = 1.75
  Object.assign(S, { NAME: 'ほしわたり', WAIT, RIDE, ROUND, STEP, CARS, FLOOR, TRAINS: 2, CITIES: ['tokyo', 'kyoto'], TOKYO: { s: 39.17, off: -3.2 }, KYOTO: { z: -7.2 } })
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
  const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

  // ----- the line: points every half block from behind the platform in Tokyo to behind the one in Kyoto -----
  let way = null
  const T = P.get('tokyo'); const K = P.get('kyoto'); const rise = (d) => (d > 0 ? 0.02 * d * d : 0); const [FREE, OUT] = [9.5, 18] // how far from the middle of the platform it begins to climb, and leaves the ground
  // Once round: `end` degrees from where it has left the ground, straight on; `high`: every 15 degrees, how high over the ground it has to be there
  // to be clear of the roofs with room to spare (worked out from all that is built; test_home_kyoto.py holds it against sight.bin)
  const LAP = {
    tokyo: { end: 357, high: [10.6, 15.6, 20.8, 19.3, 16.2, 15.7, 16.9, 17.5, 15.4, 16.1, 18.9, 16.9, 15.8, 19.1, 21.3, 19.1, 16.2, 15.4, 15.6, 14.4, 13.2, 14.7, 19.5, 22.1, 21.3, 21.4] },
    kyoto: { end: 357, high: [16, 15.5, 13, 10.2, 10.5, 11, 11.5, 11.6, 11.2, 10.6, 9.6, 8.7, 9.2, 11.1, 11.8, 10.7, 8, 6.1, 6.5, 7.3, 8.5, 10.8, 11.8, 11.8, 11, 10.9] }
  }
  // the lap of planet o that begins at `pos` in the direction `dir`: points every half block
  function lap (o, pos, dir, { end, high }) {
    const R = o.r + 1; const p = add(pos, o.space, -1); const v = unit(p); const h0 = hypot(...p) - R; const m = dot(dir, v); const e = unit(add(dir, v, -m)); const steep = m / sqrt(1 - m * m) * (R + h0) / R; const more = max(0, 0.92 - steep) / 0.04; const list = []
    const climb = (x) => h0 + steep * x + (x < more ? 0.02 * x * x : 0.02 * more * more + 0.04 * more * (x - more)); const need = (deg) => { const i = min(high.length - 2, floor(deg / 15)); const q = (n) => high[max(0, min(high.length - 1, n))]; const t = deg / 15 - i; const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))) }
    const step = 0.5 / R; const all = end * Math.PI / 180; for (let a = 0; a <= all; a += step * R / (R + 12)) { const x = climb(a * R); const y = need(a * 180 / Math.PI); const h = min(x, y) - 2.6 * smooth(0, 9, a * R) * Math.log(1 + Math.exp(-Math.abs(x - y) / 2.6)); list.push(add(o.space, add(v.map((q) => q * Math.cos(a)), e, Math.sin(a)), R + h)) } return list
  }
  function line () {
    if (way) return way
    const raw = []; const ground = (d) => { const { v } = Line.at(S.TOKYO.s + d, S.TOKYO.off); return add(T.space, v, T.r + 1 + rise(d - FREE)) }; const level = (x) => [K.space[0] + x, K.space[1] + K.r + 1 + rise(-x - FREE), K.space[2] + S.KYOTO.z]
    for (let d = -12; d < OUT; d += 0.5) raw.push(ground(d))
    const leaves = ground(OUT); const comes = level(-OUT); const first = lap(T, leaves, unit(add(leaves, ground(OUT - 0.2), -1)), LAP.tokyo); const last = lap(K, comes, unit(add(comes, level(-OUT + 0.2), -1)), LAP.kyoto).reverse(); raw.push(...first.slice(0, -1)); const mid0 = raw.length
    const a = first[first.length - 1]; const b = last[0]; const ta = unit(add(a, first[first.length - 2], -1)); const tb = unit(add(last[1], b, -1)); const far = hypot(...add(b, a, -1)); const c = add(a, ta, far * 0.36); const d = add(b, tb, -far * 0.36); const n = floor(far * 2.1)
    for (let i = 0; i < n; i++) { const u = i / n; const w = 1 - u; raw.push([0, 1, 2].map((j) => w * w * w * a[j] + 3 * w * w * u * c[j] + 3 * w * u * u * d[j] + u * u * u * b[j])) }
    const mid1 = raw.length; raw.push(...last.slice(0, -1)); for (let x = -OUT; x <= 12; x += 0.5) raw.push(level(x))
    const s = [0]; for (let i = 1; i < raw.length; i++) s.push(s[i - 1] + hypot(...add(raw[i], raw[i - 1], -1)))
    const nearest = (q) => { let best = 0; let least = 1e9; raw.forEach((p, i) => { const l = hypot(...add(p, q, -1)); if (l < least) { least = l; best = i } }); return s[best] }
    const from = nearest(ground(0)); const to = nearest(level(0)); const u0 = unit(add(a, T.space, -1)); const u1 = unit(add(b, K.space, -1)); const off = s[mid0]; const on = s[mid1]
    // off, on: where it leaves the one for good, and reaches the other
    way = { p: raw, s, from, to, off, on, long: s[s.length - 1], up: raw.map((p, i) => { if (i < mid0) return unit(add(p, T.space, -1)); if (i < mid1) { const w = smooth(off, on, s[i]); return unit(add(u0.map((q) => q * (1 - w)), u1, w)) } const w = smooth(to - OUT - 30, to - OUT, s[i]); return unit(add(unit(add(p, K.space, -1)).map((q) => q * (1 - w)), [0, 1, 0], w)) }) }
    return way
  }
  S.line = line
  // at `s` along it, `side` blocks to the right of the way to Kyoto → { pos, dir, up, right } out in the world
  S.on = (s, side = 0) => {
    const l = line(); s = max(0.01, min(l.long - 0.01, s)); let i = 0; let j = l.s.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (l.s[m] > s) j = m; else i = m }
    const u = (s - l.s[i]) / (l.s[j] - l.s[i]); const mix = (a, b) => a.map((q, k) => q + (b[k] - q) * u); const tan = (n) => unit(add(l.p[min(l.p.length - 1, n + 1)], l.p[max(0, n - 1)], -1)); const dir = unit(mix(tan(i), tan(j))); const right = unit(cross(dir, mix(l.up[i], l.up[j]))); const up = cross(right, dir)
    return { pos: add(mix(l.p[i], l.p[j]), right, side), dir, up, right }
  }
  S.aside = (s) => { const { from, to } = line(); return APART * smooth(from + 24, from + 62, s) * (1 - smooth(to - 62, to - 24, s)) } // how far the two tracks are from the middle

  // ----- the clock -----
  // now: milliseconds; train: 0 (at the full round in Tokyo) or 1 (in Kyoto) → where it stands (city, '' under way), where it goes (to) and
  // comes from, for how long it still waits, seconds until it is there (left), how far of the way it has gone (k), how far the
  // doors are open, how far the seats are turned over (1: for the way to Kyoto), which way it goes (heads 1: to Kyoto)
  S.at = (now, train = 0) => {
    const t = (now / 1000 + train * ROUND / 2) % ROUND; const half = WAIT + RIDE; const back = t >= half; const on = back ? t - half : t; const from = back ? 'kyoto' : 'tokyo'; const waits = max(0, WAIT - on); const u = max(0, (on - WAIT) / RIDE); const k = u * u * u * (u * (6 * u - 15) + 10)
    const l = line(); const over = smooth(TURN[0], TURN[1], on)
    return { train, city: waits ? from : '', from, to: back ? 'tokyo' : 'kyoto', waits, left: waits ? 0 : half - on, k, s: back ? l.to + (l.from - l.to) * k : l.from + (l.to - l.from) * k, heads: back ? -1 : 1, open: waits ? max(0, min(1, on - 0.4, waits - 1.6)) : 0, seats: back ? 1 - over : over, free: waits > 3 && on > TURN[1] } // free: one may sit down
  }
  // one car: 0 is the one nearest to Kyoto
  S.car = (now, train, car) => { const t = S.at(now, train); const s = t.s + (1 - car) * STEP; return { ...S.on(s, -t.heads * S.aside(s)), s, t } }
  // two seats, the aisle, one seat; four rows. [along the car, across it], as the car lies on the way to Kyoto
  S.ROWS = [-1.62, -0.54, 0.54, 1.62]; S.ACROSS = [0.72, 0.24, -0.7]; S.SEATS = S.ROWS.flatMap((a) => S.ACROSS.map((c) => [a, c])); S.DOOR = 2.36
  S.YOU = [1, 3]; S.HER = [1, 4] // [car, seat]: side by side, kept free for the two of them
  S.code = (train, car, n) => train * 36 + car * 12 + n; S.seat = (now, _, code) => S.sits(now, floor(code / 36), floor(code / 12) % 3, code % 12) // one number for all of it, in a pose: sit+cab1+shin15
  const quat = (x, y, z) => { // of the turn whose three sides these are
    const [a, b, c] = [x[0], y[1], z[2]]; const t = a + b + c; if (t > 0) { const s = 0.5 / sqrt(t + 1); return [(y[2] - z[1]) * s, (z[0] - x[2]) * s, (x[1] - y[0]) * s, 0.25 / s] }
    if (a > b && a > c) { const s = 2 * sqrt(1 + a - b - c); return [0.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s] } if (b > c) { const s = 2 * sqrt(1 + b - a - c); return [(y[0] + x[1]) / s, 0.25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s] }
    const s = 2 * sqrt(1 + c - a - b); return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, 0.25 * s, (x[1] - y[0]) / s]
  }
  S.quat = quat
  // a spot out in the world, on the map of the planet it is closer to: what everybody else is told by (planet.js bends it back)
  S.map = (p, look) => { const o = [T, K].map((o) => [hypot(...add(p, o.space, -1)) - o.r, o]).sort((a, b) => a[0] - b[0])[0][1]; const d = add(p, o.space, -1); const l = hypot(...d); const v = d.map((q) => q / l); const [x, z] = W.flat(o, v); const g = W.turned(v, add(look, v, -dot(look, v)), true); return { planet: o.key, pos: { x, y: l - o.r + 63, z }, yaw: Math.atan2(-g[0], -g[2]) } }
  // Who sits in seat n (0 to 11) of car 0 to 2: { planet, pos, yaw } on the map as Train.sits has it; world, turn (x, y, z, w), up: exactly, for
  // the window. One looks the way the train goes; while the seats turn over nobody should sit down (at().free).
  S.sits = (now, train, car, n) => {
    const c = S.car(now, train, car); const [along, across] = S.SEATS[n]; const a = Math.PI * (1 - c.t.seats); const [ca, sa] = [Math.cos(a), Math.sin(a)]; const pos = add(add(add(c.pos, c.dir, along), c.right, across), c.up, FLOOR + 0.265); const dir = c.dir.map((q, i) => q * ca + c.right[i] * sa); const right = c.right.map((q, i) => q * ca - c.dir[i] * sa) // whoever sits there turns with the seat
    return { ...S.map(pos, dir), world: pos, dir, up: c.up, turn: quat(right, c.up, dir.map((q) => -q)) }
  }

  S.space = (s) => { const { off, on } = line(); return smooth(off - 10, off + 60, s) * (1 - smooth(on - 60, on + 10, s)) } // how much there is of the dark between the two, 0 to 1
  // What is said aboard, by the clock: in Japanese, for the board over the door.
  S.says = (now, train) => {
    const t = S.at(now, train); const to = t.to === 'kyoto' ? '京都' : '東京'; if (t.waits) return t.waits > WAIT - TURN[1] ? 'この列車は折り返し運転です。座席が回ります。' : `ほしわたり号　${to}ゆき　あと${Math.ceil(t.waits)}秒で発車します。`
    const on = RIDE - t.left; const here = t.from === 'kyoto' ? '京都' : '東京'; return on < 10 ? `ほしわたり号　${to}ゆきです。ご乗車ありがとうございます。` : on < 24 ? `ただいま${here}の上空を一周しております。` : on < 30 ? 'まもなく、右手の窓に反対の列車が見えます。' : on < 37 ? '窓の外は、星の海です。' : on < 50 ? `${to}の上空を一周して、到着いたします。` : `まもなく、終点　${to}です。お忘れ物のないようご注意ください。`
  }

  // ----- the platforms -----
  // where one waits, `along` it from its middle (-8 to 8); rails: what one looks at
  const flat = (city, along, off) => { if (city === 'tokyo') { const p = Line.at(S.TOKYO.s + along, S.TOKYO.off - off); return { x: T.mid[0] + p.x, z: T.mid[1] + p.z } } const [x, z] = W.flat(K, unit([along, K.r + 1, S.KYOTO.z + off])); return { x, z } }
  S.platform = (city, along = S.DOOR) => flat(city, along, 2.5); S.rails = (city, along = 0) => flat(city, along, 0)
  // How far one sees from `at` (out in the world, beside the train) along `dir` before the side of a train is in the way: the camera stays out of it
  S.bars = (city, at, dir, now) => {
    const n = S.here(city, now); let least = 99; if (n === undefined) return least; const from = [at.x, at.y, at.z]; const way = [dir.x, dir.y, dir.z]
    for (let i = 0; i < CARS; i++) {
      const c = S.car(now, n, i); const d = add(from, c.pos, -1); let a = -1e9; let b = 1e9
      for (const [axis, low, high] of [[c.dir, -STEP / 2, STEP / 2], [c.right, -1.32, 1.32], [c.up, -0.3, 3.4]]) { const p = dot(d, axis); const v = dot(way, axis); if (Math.abs(v) < 1e-6) { if (p < low || p > high) a = 1e9; continue } const [s, t] = [(low - p) / v, (high - p) / v]; a = Math.max(a, Math.min(s, t)); b = Math.min(b, Math.max(s, t)) }
      if (a > 0 && a < b) least = Math.min(least, a)
    }
    return least
  }
  S.here = (city, now) => [0, 1].find((n) => S.at(now, n).city === city) // the train that stands there, or undefined
  S.next = (city, now) => { const n = S.here(city, now); if (n !== undefined) return { train: n, stands: true, leaves: S.at(now, n).waits }; const m = [0, 1].find((q) => S.at(now, q).to === city); return { train: m, stands: false, comes: S.at(now, m).left, leaves: S.at(now, m).left + WAIT } }
  return S
})()
if (typeof module !== 'undefined') module.exports = Shinkansen; else window.Shinkansen = Shinkansen
