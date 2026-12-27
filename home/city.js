// Tokyo ready made. To put up four thousand houses, trees and lamps takes the window the better part of a minute, every time one comes in;
// so it is done once, here, in a program of its own beside the window, and kept in a file the window only has to hand on to the graphics
// card (page/built.js). The city itself is one file (base), what the season and the festival put on it another, one for each look.
//   node city.js <folder> <look> <pick>   look: Season's (look() in page/season.js), or base; pick: {season, fest} as in season.js
// What has been made for older houses is thrown away. The files end in .tmp: they need no backup.
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const crypto = require('crypto')
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads')
const PAGE = path.join(__dirname, 'page'); const HANDS = Number(process.env.CITY_HANDS) || Math.max(2, Math.min(6, Math.floor(require('os').cpus().length / 2) - 1))
const { ORDER } = require('./far')
const FILES = ['laid', ...ORDER, 'tokyo_depths', 'tokyo_boards', 'tokyo_blend', 'tokyo_dress', 'tokyo_flank', 'tokyo_luxe'].filter((n, i, a) => a.indexOf(n) === i && fs.existsSync(path.join(PAGE, n + '.js')))

// what the city is made from: another file, another city
let known = null
const made = () => { if (known) return known; const h = crypto.createHash('sha1'); for (const n of [...FILES.map((n) => path.join(PAGE, n + '.js')), path.join(PAGE, 'tokyo_plan.json'), __filename]) h.update(fs.readFileSync(n, 'utf8').replace(/\r/g, '')); return (known = h.digest('hex').slice(0, 12)) }
const file = (dir, look) => path.join(dir, `${made()}.${look.replace(/[^\w-]/g, '')}.tmp`)

function open (pick) { // the page's own scripts, as if there were a window, but without its pictures
  const nothing = () => new Proxy(function () {}, { get: (o, k) => k === Symbol.toPrimitive ? () => 0 : nothing(), apply: () => nothing(), set: () => true })
  globalThis.THREE = require(require.resolve('three', { paths: [require.resolve('prismarine-viewer/package.json')] })); globalThis.window = globalThis
  globalThis.document = { createElement: () => ({ getContext: nothing, style: {} }) }; globalThis.localStorage = { getItem: () => null }
  const plan = fs.readFileSync(path.join(PAGE, 'tokyo_plan.json'), 'utf8'); globalThis.fetch = () => ({ then: (f) => { f({ ok: true, json: () => JSON.parse(plan) }); const q = { then: (g) => { if (g) g(JSON.parse(plan)); return { catch: () => {} } } }; return q } })
  for (const n of FILES) { vm.runInThisContext(fs.readFileSync(path.join(PAGE, n + '.js'), 'utf8'), { filename: n + '.js' }) }
  return vm.runInThisContext(`Planet.install({ ...THREE, ShaderChunk: { ...THREE.ShaderChunk } }); Season.set(${JSON.stringify(pick)}); ({ Shapes, Stories, Shelters, Far, TokyoPlan, Ads, Season })`)
}

// One pair of hands: every n-th thing. → { kinds of corners of the city, of its dress, boards, which things only the window can make }
function lay ({ pick, k, n, only, fits }) {
  const { Shapes, Stories, Shelters, TokyoPlan, Ads, Season } = open(pick); const s = new Shapes.Scene('tokyo'); s.layered(); const deals = TokyoPlan.deals; const own = []; const kept = {}
  if (!k && !only) { Stories.stop('tokyo', s); Shelters.build('tokyo', s); s.live = () => {}; s.work() }
  const t0 = Date.now(); let i = 0
  TokyoPlan.things().forEach((thing, t) => { if (thing.move) return; (thing.front || []).forEach((q, j) => {
    const key = t + '.' + j; if (only && !thing.apart && !only[key]) return; if (i++ % n !== k) return
    const all = [s, s.dress].flatMap((q) => [q.signs, ...Object.values(q.list), ...Object.values(q.fine)]); const had = all.map((l) => l.length); Ads.state((deals && deals[key]) || {}); s.key = key; let fit = null
    s.onLaid = (whole, extra, f) => { if (!thing.apart && (whole || extra)) kept[key] = whole ? 1 : f.fitted || 1; fit = f }
    s.lay(q[0], q[1], q[2] || 0, (f) => { if (only && Array.isArray(only[key])) f.fit = only[key]; thing.draw(f, null, j) }, { s: q[3] || 1, apart: !!thing.apart })
    const odd = [s.signs, s.dress.signs].some((l) => l.slice(had[all.indexOf(l)]).some(([b]) => ('pic' in b && !b.art) || Object.values(Object.getOwnPropertyDescriptors(b)).some((d) => typeof d.value === 'function')))
    if (odd) { own.push(key); all.forEach((l, m) => { l.length = had[m] }) } // a board with a picture of its own: the window does all of this one
  }) })
  return { s, own, kept, ms: Date.now() - t0, things: i, look: Season.look() }
}
// The meshes of one scene, one after the other in one long row of bytes: [what is where, the bytes]
function pack (s, signs) { // what one sees from the doorstep comes first
  const meshes = []; const rows = []; let at = 0; const put = (a) => { if (!a) return null; const from = at; const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); rows.push(b); at += b.length; const gap = (4 - at % 4) % 4; if (gap) { rows.push(Buffer.alloc(gap)); at += gap } return [from, a.length] }
  const parts = s.merge(0); while (!parts.next().done) {}
  const door = require('./page/doors').before('yours', 1.7); const from = s.way(door.x - s.mid[0], door.z - s.mid[1]); const off = (v, far) => from.angleTo(v) - far; const [x0, y0, z0] = s.o.space; const R = s.o.r
  const boards = signs.map(([b, p, n]) => { const v = from.clone().set(p[0] - x0, p[1] - y0, p[2] - z0); const l = v.length(); v.normalize(); return [b, put(p), put(n), [v.x, v.y, v.z, Math.acos(Math.min(1, R / l))].map((q) => +q.toFixed(4))] }); const boardsEnd = at
  const all = [[0, s.root], [1, s.small]].flatMap(([small, g]) => g.children.filter((m) => m.geometry).map((m) => [small, m, off(...m.userData.lies)])).sort((a, b) => a[2] - b[2])
  for (const [small, m] of all) {
    const { attributes: a, index, boundingSphere: b } = m.geometry; const [v, far] = m.userData.lies
    meshes.push({ small, kind: m.userData.what, lies: [v.x, v.y, v.z, far], ball: [b.center.x, b.center.y, b.center.z, b.radius], position: put(a.position.array), normal: put(a.normal.array), color: put(a.color.array), pane: put(a.pane && a.pane.array), index: put(index && index.array), wide: !!index && index.array instanceof Uint32Array, end: at })
  }
  return [{ meshes, signs: boards, boards: boardsEnd }, rows]
}
const plain = (all) => all.map(([b, g]) => { const c = {}; for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(b))) if ('value' in d) c[k] = d.value; return [c, g.attributes.position.array, g.attributes.normal.array] }) // (a picture painted on demand comes back in the window)
const GROUPS = ['list', 'fine']; const bare = (g) => [Object.entries(g.attributes).map(([k, a]) => [k, a.array, a.itemSize, a.normalized]), g.index && g.index.array]
const give = (s) => ({ signs: plain(s.signs), ...Object.fromEntries(GROUPS.map((q) => [q, Object.fromEntries(Object.entries(s[q]).map(([k, l]) => [k, l.map(bare)]))])) })

if (!isMainThread) try {
  const { s, own, kept, look } = lay(workerData); const r = { own, kept, look, city: give(s), dress: give(s.dress) }; const seen = new Set()
  for (const q of [r.city, r.dress]) { for (const g of GROUPS) for (const l of Object.values(q[g])) for (const [a, i] of l) { for (const [, x] of a) seen.add(x.buffer); if (i) seen.add(i.buffer) } for (const [, p, n] of q.signs) { seen.add(p.buffer); seen.add(n.buffer) } }
  parentPort.postMessage(r, [...seen])
} catch (e) { parentPort.postMessage({ wrong: String(e && e.stack || e) }) }

// → which files were written. base: the city as well
async function build (dir, look, pick, say = () => {}) {
  const t = Date.now(); fs.mkdirSync(dir, { recursive: true }); for (const f of fs.readdirSync(dir)) if (f.endsWith('.tmp') && !f.startsWith(made() + '.')) fs.rmSync(path.join(dir, f), { force: true })
  const base = file(dir, 'base'); const had = fs.existsSync(base) ? head(base) : null; const only = had ? had.kept : null
  const all = await Promise.all(Array.from({ length: HANDS }, (_, k) => new Promise((resolve, reject) => { const w = new Worker(__filename, { workerData: { pick, k, n: HANDS, only } }); w.on('message', (r) => r.wrong ? reject(new Error(r.wrong)) : resolve(r)); w.on('error', reject); w.on('exit', (c) => c && reject(new Error('a pair of hands stopped: ' + c))) })))
  if (all[0].look !== look) throw new Error(`asked for ${look}, made ${all[0].look}`) // the day has changed meanwhile
  open(pick); const { THREE, Shapes } = globalThis; const { Scene } = Shapes; const files = []
  const join = (what) => { const s = new Scene('tokyo'); if (what === 'dress') s.mark = {}; for (const r of all) for (const q of GROUPS) for (const k in r[what][q]) for (const [a, i] of r[what][q][k]) { const g = new THREE.BufferGeometry(); for (const [n, x, size, norm] of a) g.setAttribute(n, new THREE.BufferAttribute(x, size, norm)); if (i) g.setIndex(new THREE.BufferAttribute(i, 1)); s[q][k].push(g) } return pack(s, all.flatMap((r) => r[what].signs)) }
  const write = (name, [info, rows]) => { const h = Buffer.from(JSON.stringify(info)); const pad = Buffer.alloc((4 - h.length % 4) % 4, 32); const n = Buffer.alloc(4); n.writeUInt32LE(h.length + pad.length); const f = file(dir, name); const fd = fs.openSync(f + '.part', 'w'); for (const b of [n, h, pad, ...rows]) for (let o = 0; o < b.length;) o += fs.writeSync(fd, b, o); fs.closeSync(fd); fs.renameSync(f + '.part', f); files.push([name, Math.round(fs.statSync(f).size / 1e6) + ' MB']) }
  if (!had) { const p = join('city'); p[0].own = all.flatMap((r) => r.own); p[0].kept = Object.assign({}, ...all.map((r) => r.kept)); write('base', p) }
  write(look, join('dress')); say(`${look} in ${((Date.now() - t) / 1000).toFixed(1)} s: ${files.map((f) => f.join(' ')).join(', ')}`); return files
}
function head (f) { const fd = fs.openSync(f, 'r'); try { const n = Buffer.alloc(4); fs.readSync(fd, n, 0, 4, 0); const h = Buffer.alloc(n.readUInt32LE(0)); fs.readSync(fd, h, 0, h.length, 4); return JSON.parse(h.toString()) } finally { fs.closeSync(fd) } }
module.exports = { made, file, build, HANDS }

if (isMainThread && require.main === module) { try { require('os').setPriority(10) } catch {} build(process.argv[2], process.argv[3], JSON.parse(process.argv[4] || '{}'), console.log).then(() => process.exit(0), (e) => { console.error(e && e.stack || e); process.exit(1) }) }
