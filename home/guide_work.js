// The way to a place on foot, for you (guide.js asks, this runs beside the program so that nothing stands still
// meanwhile). The ball is cut into steps of 0.7; from the place itself the steps back are counted over the whole planet
// once, streets before short cuts between the houses, wide before narrow: from then on the next step is known wherever you are.
const { parentPort, workerData } = require('worker_threads')
const Walk = require('./page/walk')
const Planet = require('./page/planet')
const Sites = require('./page/tokyo_sites')
const TokyoMap = require('./page/tokyo_map')

const STEP = 0.7; const NARROW = 1.9; const WET = 6; const OFF = 2.2; const Q = Math.PI / 4
class Heap {
  constructor () { this.k = []; this.v = [] }
  push (k, v) { const { k: K, v: V } = this; let i = K.length; K.push(k); V.push(v); while (i) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p } K[i] = k; V[i] = v }
  pop () {
    const { k: K, v: V } = this; const top = V[0]; const k = K.pop(); const v = V.pop(); const n = K.length; if (!n) return top
    let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c } K[i] = k; V[i] = v; return top
  }
}

// Whether it is a street (or right beside one) of Tokyo there; the other planets have none.
const beside = (p, line, wide) => { for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1]; const [c, d] = line[i]; const l = (c - a) ** 2 + (d - b) ** 2; const k = l ? Math.max(0, Math.min(1, ((p[0] - a) * (c - a) + (p[1] - b) * (d - b)) / l)) : 0; if (Math.hypot(a + (c - a) * k - p[0], b + (d - b) * k - p[1]) < wide) return true } return false }
const avenue = TokyoMap.avenue.map((v) => [v, TokyoMap.ward(v)])
function street (o, v) {
  if (o.key !== 'tokyo') return true; const i = TokyoMap.ward(v); const W = Sites.WARDS[TokyoMap.WARDS[i].key]; const p = Sites.local(i, v)
  return W.streets.some(([line, half]) => beside(p, line, half + 0.9)) || W.squares.some(([what, x, z, a, b]) => what === 'scramble' && Math.hypot((p[0] - x) / a, (p[1] - z) / b) < 1) || avenue.some(([w]) => v[0] * w[0] + v[1] * w[1] + v[2] * w[2] > Math.cos((Sites.AVENUE + 0.9) / 61))
}

// The net over one planet: a point in every square of a cube round it; what is asked once is kept.
const nets = {}
function net (o) {
  if (nets[o.key]) return nets[o.key]
  const n = Math.ceil((o.r + 1) * Math.PI / 2 / STEP); const size = 6 * n * n; const way = new Float32Array(size * 3); const kind = new Uint8Array(size); const next = new Int32Array(size * 8).fill(-2); const off = new Uint8Array(size)
  const cell = (v) => {
    const [x, y, z] = v; const ax = Math.abs(x); const ay = Math.abs(y); const az = Math.abs(z); let f, m, a, b
    if (ay >= ax && ay >= az) { f = y > 0 ? 0 : 1; m = ay; a = x; b = z } else if (ax >= az) { f = x > 0 ? 2 : 3; m = ax; a = y; b = z } else { f = z > 0 ? 4 : 5; m = az; a = x; b = y }
    const at = (q) => Math.min(n - 1, Math.floor((Math.atan(q / m) / Q + 1) / 2 * n)); return (f * n + at(b)) * n + at(a)
  }
  const get = (k) => {
    if (!kind[k]) {
      const i = k % n; const j = Math.floor(k / n) % n; const f = Math.floor(k / n / n); const a = Math.tan(((i + 0.5) / n * 2 - 1) * Q); const b = Math.tan(((j + 0.5) / n * 2 - 1) * Q); const s = f % 2 ? -1 : 1
      const v = f < 2 ? [a, s, b] : f < 4 ? [s, a, b] : [a, b, s]; const l = Math.hypot(...v); for (let c = 0; c < 3; c++) way[k * 3 + c] = v[c] / l
      const w = [way[k * 3], way[k * 3 + 1], way[k * 3 + 2]]; const at = Walk.at(o, w); const wide = (r) => [0, 1, 2, 3, 4, 5, 6, 7].every((q) => { const u = Walk.along(w, Walk.turned(w, [Math.sin(q * Q), 0, Math.cos(q * Q)]), r / (o.r + 1))[0]; const h = Walk.at(o, u); return h !== 255 && Walk.high(h) - Walk.high(at) < 0.6 })
      kind[k] = at === 255 || Walk.shut(o, w, Walk.high(at), at === 0) ? 1 : at === 0 ? 4 : wide(1) ? 2 : 3 // 1 no, 2 roomy, 3 narrow, 4 water
      if (kind[k] === 2 || kind[k] === 3) off[k] = street(o, w) ? 0 : 1
    }
    return [way[k * 3], way[k * 3 + 1], way[k * 3 + 2]]
  }
  get(0)
  // the highest thing round each little piece of ground, within the width of somebody: 255 if one cannot stand there at all
  const tall = new Uint8Array(Walk.size(o)); const RING = [...Array(8).keys()].map((i) => [Math.sin(i * Q) * 0.27 / (o.r + 1), Math.cos(i * Q) * 0.27 / (o.r + 1)])
  const top = (p, c) => {
    if (!tall[c]) { let most = Math.max(1, Walk.at(o, p)); const l = Math.hypot(p[1], p[2]) || 1; const e = [0, p[2] / l, -p[1] / l]; const g = [p[1] * e[2] - p[2] * e[1], p[2] * e[0] - p[0] * e[2], p[0] * e[1] - p[1] * e[0]]; for (const [a, b] of RING) { const k = Walk.at(o, [p[0] + e[0] * a + g[0] * b, p[1] + e[1] * a + g[1] * b, p[2] + e[2] * a + g[2] * b]); if (k > most) most = k } tall[c] = most }
    return tall[c]
  }
  // can one walk from v to w, two steps apart at the most?
  const open = (v, w) => {
    const far = Math.acos(Math.min(1, v[0] * w[0] + v[1] * w[1] + v[2] * w[2])); if (far < 1e-6) return true; let y = Walk.high(Walk.at(o, v)); const t = w.map((q, i) => (q - v[i] * Math.cos(far)) / Math.sin(far))
    const m = Math.ceil(far * (o.r + 1) / 0.24); for (let i = 1; i <= m; i++) { const a = far * i / m; const c = Math.cos(a); const n = Math.sin(a); const p = [v[0] * c + t[0] * n, v[1] * c + t[1] * n, v[2] * c + t[2] * n]; const at = Walk.cell(o, p); const k = Walk.data[o.key][at]; const h = top(p, at); if (h === 255 || Walk.high(h) > y + 1.1) return false; y = Walk.high(k) }
    return true
  }
  const around = (k) => { // the squares next to it one can come from, on foot
    if (next[k * 8] === -2) { const v = get(k); for (let i = 0; i < 8; i++) { const q = cell(Walk.along(v, Walk.turned(v, [Math.sin(i * Q), 0, Math.cos(i * Q)]), STEP * (i % 2 ? 1.3 : 1) / (o.r + 1))[0]); const w = get(q); next[k * 8 + i] = q !== k && kind[q] > 1 && open(w, v) ? q : -1 } }
    return next.subarray(k * 8, k * 8 + 8)
  }
  return (nets[o.key] = { cell, get, around, open, kind, off, size })
}
const apart = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))

let field = null
let target

function aim ({ key, x, z }) { // count the steps back from the place
  target = { x, z }
  const o = Planet.get(key); const N = net(o); const to = Walk.way(o, x, z); const far = new Float32Array(N.size).fill(Infinity); const on = new Int32Array(N.size).fill(-1); const done = new Uint8Array(N.size); const R = o.r + 1
  const spots = []; const c = new Set(); for (let r = 0; r < 12; r += 0.5) { for (let i = 0; i < 24; i++) { const k = N.cell(Walk.along(to, Walk.turned(to, [Math.sin(i * Math.PI / 12), 0, Math.cos(i * Math.PI / 12)]), r / R)[0]); if (c.has(k)) continue; c.add(k); N.get(k); if (N.kind[k] > 1 && N.kind[k] < 4) spots.push([apart(N.get(k), to) * R, k]) } }
  spots.sort((a, b) => a[0] - b[0])
  for (const [, start] of spots) { // the nearest spot from which one gets anywhere at all, not a corner behind a counter
    far.fill(Infinity); on.fill(-1); done.fill(0); const heap = new Heap(); far[start] = 0; heap.push(0, start); let count = 0
    while (heap.k.length) {
      const k = heap.pop(); if (done[k]) continue; done[k] = 1; count++; const v = N.get(k)
      for (const q of N.around(k)) { if (q < 0 || done[q]) continue; const d = far[k] + apart(v, N.get(q)) * R * (N.kind[q] === 2 ? 1 : N.kind[q] === 3 ? NARROW : WET) * (N.off[q] ? OFF : 1); if (d < far[q]) { far[q] = d; on[q] = k; heap.push(d, q) } }
    }
    if (count > 2500) { field = { o, N, far, on, end: N.get(start) }; return }
  }
  field = null
}
// Only residents request a whole route. The public guide never gets private destinations.
function way (from) {
  if (from.whole && field && field.o.key === 'kyoto') return small(from)
  if (!from.whole || !field || field.o.key !== 'tokyo') return streetWay(from)
  const Homes = require('./homes'); const over = Object.keys(Homes.UP).find((id) => { const [h, n] = Homes.UP[id]; return h.of(from) === n }); const up = !!over // on whose storey up in a tower
  // The worker receives only x,z for destinations. Match the actual activity coordinates,
  // never a point in the street or lobby that happens to project under a higher floor.
  const home = Homes.at(target.x, target.z)
  const inside = home && require('./places').places('tokyo').some((p) => p.home === home && p.spots.some((s) => s.x === target.x && s.z === target.z))
  const toFlat = inside && Homes.UP[home] ? home : ''
  const origin = up ? '' : Homes.at(from.x, from.z); const tall = !!Homes.UP[origin] // (under one of the towers: in its lobby)
  if (!up && !inside && (!origin || tall)) return streetWay(from)
  const { route } = require('./route')
  const ground = (start, end) => route(field.o, { ...start, y: start.y || Walk.high(Walk.at(field.o, Walk.way(field.o, start.x, start.z))) }, end)
  const out = []
  // The street grid is coarser than an inner door. Find the last few steps on the
  // baked walking surface, including the place to stand up from a chair or a bed.
  let start = from
  if (!up && origin && !tall && !Walk.free(field.o, from.x, from.z)) {
    start = ground(Homes.of(origin).step, from).at(-1)
    if (!start) return null
    out.push([start.x, start.z])
  }
  const point = (p) => [p.x, p.z, p.y]
  const flat = (id) => { // the way about somebody's storey, and up and down
    const [h, n] = Homes.UP[id]; const { foot, top, secs } = Homes.lift(id); const a = h.cabin(0); const b = h.cabin(n); const ride = (p, q) => [point(p), [...point(q), secs, p.y, q.yaw]]
    return { foot, top, floor: (p, q) => Homes.path(id, p, q).map(([x, z]) => point(h.at(n, h.local({ x, z }, n)))), down: [...ride(b, a), point(h.door(0))], rise: [point(h.door(0)), ...ride(a, b), point(h.door(n))] }
  }
  const stays = up && toFlat === over
  if (up) { const f = flat(over); out.push(point(from), ...f.floor(from, stays ? target : f.top)); if (!stays) { out.push(...f.down); start = f.foot } }
  if (!stays) {
    const f = toFlat ? flat(toFlat) : null; const end = f ? f.foot : target
    // from far off by the net of the streets, and only the last of it step by step: step by step over half the city takes seconds
    const near = () => { const w = !up && Walk.apart(field.o, start, end) > 20 && streetWay({ x: start.x, z: start.z, whole: true }); const n = w ? w.out.findIndex(([x, z]) => Walk.apart(field.o, { x, z }, end) < 16) : -1; if (n < 0) return null; const last = { x: w.out[n][0], z: w.out[n][1] }; const tail = ground(last, end); return tail.length && Walk.apart(field.o, tail.at(-1), end) < 0.6 ? [...w.out.slice(0, n + 1).map(([x, z]) => ({ x, z })), ...tail] : null }
    const road = near() || ground(start, end)
    if (!road.length && Walk.apart(field.o, start, end) > 0.6) return null
    out.push(...road.map(({ x, z }) => [x, z]))
    if (f) out.push(...f.rise, ...f.floor(f.top, target))
  }
  if (!out.length) out.push([start.x, start.z])
  return { out, long: require('./page/stroll').long({ key: 'tokyo', out: [[from.x, from.z], ...out] }) }
}
// Kyoto is small and its rooms are narrow: the whole way by the fine steps she takes herself (route.js).
function small (from) {
  const { o } = field; const { route } = require('./route'); const Homes = require('./kyoto_homes'); const high = (p) => Walk.high(Walk.at(o, Walk.way(o, p.x, p.z)))
  const out = []; let start = from; const home = Homes.at(from.x, from.z)
  if (!Walk.free(o, from.x, from.z)) { // up from a chair or a bed: to where one comes to from the door
    start = home ? route(o, { ...Homes.of(home).step, y: high(Homes.of(home).step) }, from).at(-1) : Walk.open(o, from); if (!start) return null; out.push([start.x, start.z])
  }
  const road = route(o, { ...start, y: high(start) }, target); if (!road.length && Walk.apart(o, start, target) > 0.6) return null
  out.push(...road.map(({ x, z }) => [x, z])); if (!out.length) out.push([start.x, start.z])
  return { out, long: require('./page/stroll').long({ key: 'kyoto', out: [[from.x, from.z], ...out] }) }
}
function streetWay ({ x, z, whole }) { // from where you are: the corners of the way, and how far it is in all; whole: exactly to its end (residents.js)
  if (!field) return null; const { o, N, far, on } = field; const R = o.r + 1; const me = Walk.way(o, x, z); let k = N.cell(me)
  if (far[k] === Infinity || !N.open(me, N.get(k))) { let least = Infinity; const from = k; for (let r = 0.5; r < 3.2 && least === Infinity; r += 0.5) for (let i = 0; i < 16; i++) { const q = N.cell(Walk.along(me, Walk.turned(me, [Math.sin(i * Math.PI / 8), 0, Math.cos(i * Math.PI / 8)]), r / R)[0]); if (q !== from && far[q] < least && (r > 2 || N.open(me, N.get(q)))) { least = far[q]; k = q } } if (least === Infinity) return null }
  const list = [me]; const rest = []; let long = 0; let last = me; for (let i = k; i >= 0; i = on[i]) { const v = N.get(i); long += apart(last, v) * R; last = v; if (long < 45 || whole) list.push(v); else rest.push(v) }
  const out = []; for (let i = 0; i < list.length - 1;) { let j = i + 1; for (let m = i + 2; m < Math.min(list.length, i + 12); m++) if (N.open(list[i], list[m])) j = m; const [a, b] = Walk.flat(o, list[j]); out.push([a, b]); i = j }
  for (let i = 4; i < rest.length + 4; i += 5) out.push(Walk.flat(o, rest[Math.min(i, rest.length - 1)])) // beyond that only roughly, for the map
  return { long, out }
}

const zlib = require('zlib'); const fs = require('fs'); const path = require('path')
Walk.load(new Uint8Array(zlib.inflateSync(fs.readFileSync(path.join(__dirname, 'ground.bin')))))
if (parentPort) parentPort.on('message', (m) => { try { if (m.aim) { aim(m.aim); parentPort.postMessage({ id: m.id, ready: !!field }) } else parentPort.postMessage({ id: m.id, way: way(m.from) }) } catch (e) { parentPort.postMessage({ id: m.id, why: String(e) }) } })
module.exports = { aim, way }; void workerData
