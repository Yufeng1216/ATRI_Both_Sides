// She on the floors of Tokyo that are not the street: down the stairs to a room under it (page/cellars.js), up in the lift to a storey
// of the tower of flats (page/storeys.js), and the roof over Shibuya (roof.js). of(p): which of them somebody is on, '' for the
// street; go(body, turn, level, spot): there, on her own feet, by the stairs or the lift; way(from, to): round what stands in a room.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Cellars = require('./page/cellars')
const Storeys = require('./page/storeys')
const Roof = require('./roof')
const Doors = require('./page/doors')
const { sleep } = require('./sleep')

const tokyo = () => Planet.get('tokyo'); const G = 0.16
const cellar = (key) => Cellars.list.find((c) => c.key === key)
const storey = (key) => key.startsWith('mansion') ? Number(key.slice(7)) : 0

function of (p) { // 'sky', 'live', 'bar', 'mansion1', 'mansion2', 'hotel1', 'hotel2'
  if (Planet.of(p.x) !== tokyo()) return ''
  if (Roof.aloft(p)) return 'sky'; const c = Cellars.of(p); if (c) return c.key
  const on = p.y > 66 && Storeys.of(p); return on && on[1] ? on[0].name + on[1] : ''
}
// the floor of one of them: { local(p): [x, z], at(x, z): where that is, free(x, z), door: where one comes in }
function room (key) {
  const c = cellar(key); const y = (n) => (p) => ({ x: p.x, y: n === undefined ? p.y : n, z: p.z })
  if (c) return { local: c.local, at: (x, z) => y()(c.at([x, z])), free: c.free, door: [0, c.room.long - 0.3] }
  const tower = key === 'tower1'; const n = tower ? 1 : storey(key); if (!n) return null; const h = tower ? Storeys.tower : Storeys.mansion; return { local: (p) => h.local(p, n), at: (x, z) => y()(h.at(n, [x, z])), free: (x, z) => h.free(n, x, z), door: h.exit }
}
// from one spot of a floor to another: the corners of the way, in the world's numbers; the last is as near as one gets
const way = (key, from, to) => Doors.through(() => find(key, from, to)) // what is shut one opens
function find (key, from, to) {
  const r = room(key); if (!r) return []; const cell = ([x, z]) => [Math.round(x / G), Math.round(z / G)]; const near = (p) => { const [i, j] = cell(p); for (let k = 0; k < 14; k++) { let best = null; for (let a = -k; a <= k; a++) for (let b = -k; b <= k; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== k || !r.free((i + a) * G, (j + b) * G)) continue; const far = Math.hypot((i + a) * G - p[0], (j + b) * G - p[1]); if (!best || far < best[0]) best = [far, i + a, j + b] } if (best) return [best[1], best[2]] } return [i, j] }
  const a = near(r.local(from)); const b = near(r.local(to)); const id = (p) => p[0] + ',' + p[1]; const came = new Map([[id(a), null]]); let edge = [a]; let last = a; let least = 1e9
  while (edge.length) { const next = []; for (const p of edge) { const far = Math.hypot(p[0] - b[0], p[1] - b[1]); if (far < least) { least = far; last = p } for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const q = [p[0] + u, p[1] + v]; if (came.has(id(q)) || !r.free(q[0] * G, q[1] * G) || (u && v && !(r.free(p[0] * G, q[1] * G) && r.free(q[0] * G, p[1] * G)))) continue; came.set(id(q), p); next.push(q) } } if (!least) break; edge = next }
  const line = []; for (let p = last; p; p = came.get(id(p))) line.unshift(p)
  const clear = (p, q) => { const n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) * 3); for (let k = 0; k <= n; k++) if (!r.free((p[0] + (q[0] - p[0]) * k / n) * G, (p[1] + (q[1] - p[1]) * k / n) * G)) return false; return true }
  const all = []; for (let i = 0; i < line.length - 1;) { let j = line.length - 1; while (j > i + 1 && !clear(line[i], line[j])) j--; all.push(line[j]); i = j } if (!all.length) all.push(last)
  return all.map(([x, z]) => r.at(x * G, z * G))
}
const steps = async (body, turn, list, pace = 1.9) => { for (const p of list) await body.glide(turn, p.x, p.y, p.z, pace) }

// the door of the flat over the bay: she opens it on her way through, and shuts it again unless you had it open
function pass (body, n, on) { if (n !== 2) return; if (on) { body.found = !!Doors.open.bay; if (body.found) return } else if (body.found) return; Doors.set({ bay: on }); body.view.tell('doors', Doors.open) }

// shut in the cabin from one storey to another; no getting out on the way
async function lift (body, turn, from, to) {
  const h = Storeys.mansion; const a = h.cabin(from); const b = h.cabin(to); const d = h.door(to); await body.emptyHand(); await body.glide(turn, a.x, a.y, a.z, 1.6); body.at.yaw = a.yaw; body.view.tell('lift', { house: h.name, from, to, secs: Storeys.SECS })
  body.lifting = (async () => {
    await sleep(Storeys.SECS * 500); Object.assign(body.at.pos, { x: b.x, y: b.y, z: b.z, fall: 0 }); await sleep(Storeys.SECS * 500)
    const me = body.at.pos; const s = { ...me }; body.walks = true; body.at.yaw = me.yaw = Math.atan2(-(d.x - me.x), -(d.z - me.z)); for (let k = 0; k < 1;) { k = Math.min(1, k + 0.07); Object.assign(me, { x: s.x + (d.x - s.x) * k, y: s.y + (d.y - s.y) * k, z: s.z + (d.z - s.z) * k, fall: 0 }); await sleep(45) } body.walks = false
  })()
  try { await body.lifting } finally { body.lifting = null }
  body.check(turn)
}
async function leave (body, turn) { // to the street, from wherever she is
  const key = of(body.at.pos); if (!key) return; if (key === 'sky') return Roof.down(body, turn)
  const c = cellar(key); if (c) { const me = body.at.pos; if (!c.above(me)) { await steps(body, turn, way(key, me, room(key).at(0, c.room.long - 0.3))); await steps(body, turn, [c.stair(-2.6)]) } return steps(body, turn, [c.stair(1.3), c.door()], 1.6) }
  const n = storey(key); if (n) { pass(body, n, true); try { await steps(body, turn, way(key, body.at.pos, Storeys.mansion.door(n))) } finally { pass(body, n, false) } await lift(body, turn, n, 0) }
}
async function enter (body, turn, key) { // from the street
  if (key === 'sky') return Roof.up(body, turn); const c = cellar(key); const o = tokyo()
  if (c) { await body.walk(turn, Walk.open(o, c.door())); return steps(body, turn, [c.door(), c.stair(1.3), c.stair(-2.6), c.at([0, c.room.long - 0.3])], 1.6) }
  const n = storey(key); if (n) { await body.walk(turn, Walk.open(o, Storeys.mansion.door(0))); await lift(body, turn, 0, n) }
}
async function go (body, turn, key, spot = null) {
  await body._rise(turn); const was = of(body.at.pos); if (was !== key) { await leave(body, turn); if (key) await enter(body, turn, key) }
  if (spot && key && key !== 'sky') { const n = storey(key); if (n) pass(body, n, true); try { await steps(body, turn, way(key, body.at.pos, spot)) } finally { if (n) pass(body, n, false) } }
}
// where she can stand up from a seat there: [x, y, z]
const stand = (key, p) => { const [q] = way(key, p, p).slice(-1); return q }
module.exports = { of, way, go, leave, stand, hers: (key) => !/^(hotel|tower|bar|mansion3)/.test(key) } // hers: whether she goes there
