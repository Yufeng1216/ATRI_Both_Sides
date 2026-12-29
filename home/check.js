// Checks the planets without starting anything: every place she goes to is free and on the
// ground, everybody has room round them, nothing is missing for a planet, you can walk all the
// way round each. node home/check.js
const fs = require('fs')
const path = require('path')
const { LIST, get, of } = require('./page/planet')
const { commands } = require('./island')
const { DO, WHERE } = require('./life')
const NPCS = require('./npcs.json')
const Walk = require('./page/walk')
const { BORDER } = require('./server')

// the world as the commands make it, as far as barriers go: 'x y z' of what cannot be entered
function world () {
  const full = new Set()
  for (const c of commands()) {
    const f = c.match(/^fill (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+) (-?\d+) (\w+)/); const s = c.match(/^setblock (-?\d+) (-?\d+) (-?\d+) (\w+)/)
    const [x, y, z, x2, y2, z2] = f ? f.slice(1, 7).map(Number) : s ? [...s.slice(1, 4), ...s.slice(1, 4)].map(Number) : [1, 1, 1, 0, 0, 0]; const what = (f && f[7]) || (s && s[4])
    if (y2 < 63 || y > 66) continue
    for (let i = x; i <= x2; i++) for (let k = z; k <= z2; k++) for (let j = Math.max(63, y); j <= Math.min(66, y2); j++) { const at = `${i} ${j} ${k}`; if (/^(air|water|short_grass|seagrass)$/.test(what)) full.delete(at); else full.add(at) }
  }
  return full
}

async function places () { // where each outing sends her, without walking there
  const all = []
  for (const what of Object.keys(DO)) {
    if (WHERE[what] === 'home' || !WHERE[what]) continue
    const note = (turn, p) => { all.push([what, Array.isArray(p) ? p : [p.x, p.y, p.z]]) }; const nothing = async () => {}; const enough = {}; let waits = 0; const wait = async () => { if (++waits > 200) throw enough } // it stands waiting for a bus: that is where it goes
    const her = new Proxy({ residents: { all: [], meets: { last: new Map() } }, wait, check () { throw enough }, onto () { throw enough }, planet: () => get(WHERE[what]), walk: (turn, p) => { all.push([what, [p.x - 0.5, 64, p.z - 0.5], 1.7]) }, go: note, settle: note, stand: note, seat: note, name: 'ATRI', item: '', pose: '', at: { pos: {}, yaw: 0 }, bot: { lookAt: nothing }, server: { run () {} }, view: { tell () {} }, master: () => null }, { get: (o, k) => (k in o ? o[k] : nothing) })
    try { await DO[what].call(her, 0, {}) } catch (e) { if (e !== enough) throw e }
  }
  return all
}

// How much of the free ground of planet o you can walk to from where you arrive (page/walk.js).
function round (o) {
  const size = Walk.size(o); const d = Walk.data[o.key]; const ok = new Uint8Array(size); const seen = new Uint8Array(size); const middle = []
  for (let k = 0; k < size; k++) { middle.push(Walk.middle(o, k)); if (d[k] !== 255) { const [x, z] = Walk.flat(o, middle[k]); ok[k] = Walk.free(o, x, z) ? 1 : 0 } }
  const at = ([x, , z]) => Walk.cell(o, Walk.way(o, x + 0.5, z + 0.5)); const e = 0.2 / (o.r + 1); let all = 0; let been = 0
  const flood = (from) => { const todo = [from]; seen[from] = 1; let n = 1; while (todo.length) {
    const k = todo.pop(); const v = middle[k]; const u = Math.abs(v[1]) < 0.9 ? [v[2], 0, -v[0]] : [0, -v[2], v[1]]; const l = Math.hypot(...u); const p = u.map((q) => q / l); const w = [v[1] * p[2] - v[2] * p[1], v[2] * p[0] - v[0] * p[2], v[0] * p[1] - v[1] * p[0]]
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const q = Walk.cell(o, [0, 1, 2].map((j) => v[j] + e * (p[j] * Math.cos(a) + w[j] * Math.sin(a)))); if (!seen[q] && ok[q] && Walk.high(d[q]) <= Walk.high(d[k]) + (d[k] ? 1.1 : 3.1)) { seen[q] = 1; n++; todo.push(q) } }
  } return n }
  been = all = flood(at(o.spawn)); const stop = !!seen[at(o.stop)]
  for (let k = 0; k < size; k++) if (ok[k] && !seen[k]) { const n = flood(k); if (n > 1100) all += n } // the hollow of a house (up to 44 m²) is nothing one misses
  return { share: been / all, stop, seen }
}

async function check () {
  const wrong = []; const full = world(); const free = ([x, y, z]) => !full.has(`${x} ${y} ${z}`) && !full.has(`${x} ${y + 1} ${z}`)
  for (const o of LIST) {
    if (!free(o.spawn)) wrong.push(`${o.key}: one arrives inside something`)
    if (o.key !== 'home') for (const f of [`${o.key}.js`, o.key === 'tokyo' ? 'tokyo_plan.js' : `${o.key}_far.js`]) if (!fs.existsSync(path.join(__dirname, 'page', f))) wrong.push(`${o.key}: no page/${f}`)
    if (o.key !== 'home' && !Object.values(NPCS).some((n) => n.planet === o.key)) wrong.push(`${o.key}: nobody lives there`)
    if (!Object.values(WHERE).includes(o.key)) wrong.push(`${o.key}: nothing to do there`)
  }
  const Resident = path.join(__dirname, 'residents'); wrong.push(...require('./residents_years').wrong(Object.fromEntries(fs.readdirSync(Resident).filter((f) => f.endsWith('.json') && f !== 'settings.json').map((f) => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(Resident, f), 'utf8'))]))))
  if (require('./laid').due()) wrong.push('the setting out has changed: node laid.js')
  if (require('./far.json').made !== require('./far').made()) wrong.push('the scenery has changed: npm run far')
  require('./bake').load(path.join(__dirname, 'ground.bin'))
  const reach = {} // what one can walk to from where one arrives
  for (const o of LIST) {
    if (Math.abs(o.mid[0] - BORDER.x) + Math.PI * o.r > BORDER.wide / 2) wrong.push(`${o.key}: outside the world's border`)
    const { share, stop, seen } = round(o); reach[o.key] = seen; if (share < 0.95) wrong.push(`${o.key}: you can only walk to ${Math.round(share * 100)} % of it`); if (!stop) wrong.push(`${o.key}: you cannot walk to the whale stop`)
  }
  const near = (o, [x, , z]) => [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([a, b]) => reach[o.key][Walk.cell(o, Walk.way(o, x + 0.5 + a, z + 0.5 + b))])
  const by = (o, [x, , z], far) => { const v = Walk.way(o, x + 0.5, z + 0.5); for (let r = 0; r < far; r += 0.15) for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; if (reach[o.key][Walk.cell(o, Walk.along(v, Walk.turned(v, [Math.sin(a), 0, Math.cos(a)]), r / (o.r + 1))[0])]) return true } return false } // a seat or the like: as far as she steps over to it
  for (const [what, p, far] of await places()) { const o = of(p[0]); if (o.key !== WHERE[what]) wrong.push(`${what}: not on ${WHERE[what]}`); if (!(far ? by(o, p, far) : near(o, p))) wrong.push(`${what}: ${p} cannot be reached`) }
  return wrong
}

module.exports = { check }
if (require.main === module) check().then((wrong) => { console.log(wrong.length ? wrong.join('\n') : 'ok'); process.exit(wrong.length ? 1 : 0) })
