// Which things of a planet stand inside one another: node overlap.js bamboo [how many lines].
// Every thing's footprint (what of it is lower than a person) is filled in; then the points of its
// neighbours are looked up in it. (A file and its line, or the number of an entry of its THINGS; live: it moves.) "in": how many tenths of a square metre of one lie in the other.
const { scenes } = require('./far')

const LOG = `{ const { lay, live, strew, put } = Shapes.Scene.prototype; const line = () => ((new Error().stack.split('\\n').slice(3).find((l) => !/shapes|overlap|far.js/.test(l)) || '').match(/(\\w+\\.js:\\d+)/) || ['put'])[0]
  Shapes.Scene.prototype.put = function (x, z, ry, fn, o) { const from = line(); return put.call(this, x, z, ry, (f) => { now = { name: from, i: log.length }; fn(f) }, o) }; const log = Meadow.log = []; let now = null; const { Matrix4, Vector3 } = THREE
  const soup = (g, m, pts) => { const a = g.attributes.position; const n = g.index ? g.index.count : a.count; const v = new Vector3(); for (let i = 0; i < n; i += 3) { const p = [0, 1, 2].map((k) => v.fromBufferAttribute(a, g.index ? g.index.getX(i + k) : i + k).applyMatrix4(m).toArray()); const mid = (u, w) => u.map((q, k) => (q + w[k]) / 2); pts.push(...p, mid(p[0], p[1]), mid(p[1], p[2]), mid(p[0], p[2])) } }
  const note = (x, z, ry, s, pts) => log.push({ name: now ? now.name : 'put', i: now ? now.i : log.length, x, z, ry, s, pts })
  Shapes.Scene.prototype.lay = function (dx, dz, ry, fn, o = {}) {
    return lay.call(this, dx, dz, ry, (f) => { const m = f.m.clone().invert(); const had = {}; for (const k in f.parts) had[k] = f.parts[k].length; fn(f); const pts = []; for (const k in f.parts) if (k !== 'shade' && k !== 'glass') for (const g of f.parts[k].slice(had[k])) soup(g, m, pts); const up = o.y && !Number.isInteger(o.y) ? o.y : 0; if (up) for (const q of pts) q[1] += up / (o.s || 1); note(dx, dz, ry, o.s || 1, pts); now = null }, o)
  }
  Shapes.Scene.prototype.live = function (make, inner) {
    live.call(this, make, inner); const { g, inner: q } = this.movers[this.movers.length - 1]; if (q.userData.walks) { now = null; return } const pts = []; const [x, z] = [q.position.x, q.position.z]; const back = new Matrix4().makeTranslation(-x, 0, -z)
    g.updateMatrixWorld(true); g.traverse((c) => { if (c.isMesh && c.geometry.attributes.position && !/shade|glass|glow/.test(c.userData.kind || '')) soup(c.geometry, back.clone().multiply(c.matrixWorld), pts) }); const was = now; now = { name: 'live ' + (was ? was.name : ''), i: was ? was.i : this.movers.length }; note(x, z, 0, 1, pts); now = null
  }
  Shapes.Scene.prototype.strew = function (things, o) { const mark = (fn, n) => fn && ((f, random, i) => { now = { name: n + ' ' + fn.name, i }; return fn(f, random, i) }); return strew.call(this, things.map((t, n) => ({ ...t, draw: mark(t.draw, n), move: mark(t.move, n) })), o) } }`
const CELL = 0.1
function footprint (t) { // cells taken between ankle and head, filled from edge to edge both ways
  const rows = new Map(); const cols = new Map(); t.wide = 0
  for (const [x, y, z] of t.pts) { if (y * t.s < 0.06 || y * t.s > 1.8) continue; const a = Math.round(x * t.s / CELL); const b = Math.round(z * t.s / CELL); t.wide = Math.max(t.wide, Math.hypot(x, z) * t.s); for (const [m, p, q] of [[rows, b, a], [cols, a, b]]) { const e = m.get(p); if (!e) m.set(p, [q, q]); else { e[0] = Math.min(e[0], q); e[1] = Math.max(e[1], q) } } }
  return (x, z) => { const a = Math.round(x / CELL); const b = Math.round(z / CELL); const r = rows.get(b); const c = cols.get(a); return !!(r && c && a >= r[0] && a <= r[1] && b >= c[0] && b <= c[1]) }
}
function overlaps (key) {
  const all = scenes(LOG, key); const s = all[key]; const log = all.tools.Meadow.log; const { THREE } = all.tools; const R = s.o.r + 1
  for (const t of log) { t.has = footprint(t); const v = s.way(t.x, t.z); t.v = v; t.m = new THREE.Matrix4(); all[key].frame(s.mid[0] + t.x, 64, s.mid[1] + t.z, t.m); t.m.multiply(new THREE.Matrix4().makeTranslation(s.mid[0] + t.x, 64, s.mid[1] + t.z)).multiply(new THREE.Matrix4().makeRotationY(t.ry)); t.back = t.m.clone().invert() }
  const found = []; const p = new THREE.Vector3()
  for (let i = 0; i < log.length; i++) for (let j = 0; j < log.length; j++) {
    const a = log[i]; const b = log[j]; if (i === j || a.v.angleTo(b.v) * R > a.wide + b.wide) continue
    const cells = new Set(); for (const [x, y, z] of a.pts) { if (y * a.s < 0.06 || y * a.s > 1.8) continue; p.set(x * a.s, y * a.s, z * a.s).applyMatrix4(a.m).applyMatrix4(b.back); if (b.has(p.x, p.z)) cells.add(Math.round(p.x / CELL) + ',' + Math.round(p.z / CELL)) }
    if (cells.size > 5) found.push({ a, b, n: cells.size })
  }
  return { log, found: found.sort((x, y) => y.n - x.n) }
}
if (require.main === module) {
  const { log, found } = overlaps(process.argv[2] || 'bamboo'); const say = (t) => `${t.name}#${t.i} (${t.x.toFixed(1)}, ${t.z.toFixed(1)})`
  const pairs = {}; for (const { a, b, n } of found) { const k = `${a.name} in ${b.name}`; (pairs[k] = pairs[k] || []).push(n) }
  console.log(`${log.length} things, ${found.length} pairs`); console.log(Object.entries(pairs).map(([k, l]) => `${k}: ${l.length}x, up to ${l[0]}`).join('\n')); for (const { a, b, n } of found.slice(0, Number(process.argv[3]) || 0)) console.log(n, say(a), 'in', say(b))
}
module.exports = { overlaps }
