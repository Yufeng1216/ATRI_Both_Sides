// Checks the planets without starting anything: every place she goes to is free and on the
// ground, everybody has room round them, nothing is missing for a planet, you can walk all the
// way round each. node home/check.js
const fs = require('fs')
const path = require('path')
const { LIST, of } = require('./page/planet')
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
    const her = new Proxy({ wait, check () { throw enough }, go: note, settle: note, stand: note, seat: note, name: 'ATRI', item: '', pose: '', bot: { lookAt: nothing }, server: { run () {} }, view: { tell () {} }, master: () => null }, { get: (o, k) => (k in o ? o[k] : nothing) })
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
  for (let k = 0; k < size; k++) if (ok[k] && !seen[k]) { const n = flood(k); if (n > 300) all += n } // the hollow of a house (up to 12 m²) is nothing one misses
  return { share: been / all, stop }
}

async function check () {
  const wrong = []; const full = world(); const free = ([x, y, z]) => !full.has(`${x} ${y} ${z}`) && !full.has(`${x} ${y + 1} ${z}`)
  const reach = {} // everywhere one can walk to from where one arrives
  for (const o of LIST) {
    const seen = reach[o.key] = new Set([o.spawn.join(' ')]); const todo = [o.spawn]
    while (todo.length) { const [x, y, z] = todo.pop(); for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = [x + i, y, z + k]; const id = q.join(' '); if (seen.has(id) || Math.hypot(q[0] - o.mid[0], q[2] - o.mid[1]) > o.r * 2.2 || !free(q) || !full.has(`${q[0]} 63 ${q[2]}`)) continue; seen.add(id); todo.push(q) } }
  }
  const beside = ([x, y, z], key) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, k]) => reach[key].has(`${x + i} ${y} ${z + k}`))
  for (const o of LIST) {
    if (!free(o.spawn)) wrong.push(`${o.key}: one arrives inside something`)
    if (!beside(o.stop, o.key)) wrong.push(`${o.key}: no way to the whale stop`)
    if (o.key !== 'home') for (const f of [`${o.key}.js`, `${o.key}_far.js`]) if (!fs.existsSync(path.join(__dirname, 'page', f))) wrong.push(`${o.key}: no page/${f}`)
    if (o.key !== 'home' && !Object.values(NPCS).some((n) => n.planet === o.key)) wrong.push(`${o.key}: nobody lives there`)
    if (!Object.values(WHERE).includes(o.key)) wrong.push(`${o.key}: nothing to do there`)
  }
  if (require('./far.json').made !== require('./far').made()) wrong.push('the scenery has changed: npm run far')
  require('./bake').load(path.join(__dirname, 'ground.bin'))
  for (const o of LIST) {
    if (Math.abs(o.mid[0] - BORDER.x) + Math.PI * o.r > BORDER.wide / 2) wrong.push(`${o.key}: outside the world's border`)
    const { share, stop } = round(o); if (share < 0.95) wrong.push(`${o.key}: you can only walk to ${Math.round(share * 100)} % of it`); if (!stop) wrong.push(`${o.key}: you cannot walk to the whale stop`)
  }
  for (const [what, p] of await places()) { const o = of(p[0]); if (o.key !== WHERE[what]) wrong.push(`${what}: not on ${WHERE[what]}`); if (!reach[o.key].has(p.join(' '))) wrong.push(`${what}: ${p} cannot be reached`) }
  return wrong
}

module.exports = { check }
if (require.main === module) check().then((wrong) => { console.log(wrong.length ? wrong.join('\n') : 'ok'); process.exit(wrong.length ? 1 : 0) })
