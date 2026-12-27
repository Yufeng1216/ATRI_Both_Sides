// Lets her do everything in life.js once, on the real ground but with a clock of its own and
// without the server, and tells wherever she got anywhere otherwise than on foot (tests/test_home.py;
// `node rehearse.js [what ...]`).
const path = require('path')
let clock = 1.7e12; Date.now = () => clock
let each = () => {}
require.cache[require.resolve('./sleep')] = { id: 'sleep', filename: path.join(__dirname, 'sleep.js'), loaded: true, exports: { sleep: async (ms) => { clock += ms; each(ms) } } }
const { Vec3 } = require('vec3')
const { Body } = require('./body'); const { DO, WHERE } = require('./life'); const { load } = require('./bake'); const Planet = require('./page/planet'); const Walk = require('./page/walk'); const Doors = require('./page/doors')

const MOST = 6.4 * 0.1 + 0.05 // running, in the longest step there is
async function rehearse (list = Object.keys(DO)) {
  load(path.join(__dirname, 'ground.bin')); const wrong = []; const view = { tell () {} }
  const b = new Body(0, view, { run (...lines) { for (const l of lines) { const m = /^tp \S+ (\S+) (\S+) (\S+)$/.exec(l); if (m) b.bot.entity.position = new Vec3(+m[1], +m[2], +m[3]) } } })
  const cat = { name: 'cat', position: new Vec3(6, 64, 5) }
  b.bot = { entity: { position: new Vec3(2.5, 64, 6.5), yaw: 0 }, entities: { cat, rabbit: { name: 'rabbit', position: new Vec3(-12, 64, -2) } }, inventory: { items: () => [], slots: [] }, heldItem: null,
    blockAt: (p) => (p.y < 64 ? { name: 'grass_block', boundingBox: 'block' } : { name: 'air', boundingBox: 'empty' }), lookAt: async () => {}, look: async () => {}, equip: async () => {}, setQuickBarSlot () {}, swingArm () {}, activateItem () {}, fish: async () => {}, unequip: async () => {} }
  b.has = () => null; b.bus = { busy: false, fly: async (from, o, who, down) => { clock += 9000; down() } }
  Doors.set({ hers: false, yours: false }); b._set(2.5, 6.5, 0); let was = b.place(); let what = ''
  each = (ms) => {
    b._behind(); const p = b.place(); const o = Planet.of(p.x)
    if (Planet.of(was.x) === o) { // (in the bullet train it is the train that goes fast)
      const far = Math.hypot(Walk.apart(o, was, p), Math.max(0, Math.abs(p.y - was.y) - 1.2)); if (far > MOST * Math.max(1, ms / 100) && !/shin\d/.test(b.pose)) wrong.push(`${what}: ${far.toFixed(2)} (${ms} ms) from ${was.x.toFixed(1)} ${was.z.toFixed(1)} to ${p.x.toFixed(1)} ${p.z.toFixed(1)}`) }
    was = p
  }
  for (what of list) {
    const since = clock; b.lost = 0; const more = what === 'ride' ? { to: 'bamboo' } : {}
    if (/greet|follow|hug/.test(what)) { const o = b.planet(); const p = Walk.open(o, { x: o.mid[0] + 9, z: o.mid[1] + 12 }); b.master = () => new Vec3(p.x, 64, p.z) } else b.master = () => null
    const r = await b.do(what, more); if (!r.ok) wrong.push(`${what}: ${r.text || 'did not work'}`); if (b.lost) wrong.push(`${what}: no way there, ended at ${b.place()}`)
    if (WHERE[what] && b.planet().key !== WHERE[what]) wrong.push(`${what}: on ${b.planet().key}`)
    if (process.env.TELL) console.log(what, ((clock - since) / 1000).toFixed(0) + 's', b.place().toString(), b.slips || 0)
  }
  return wrong
}
module.exports = { rehearse }
if (require.main === module) rehearse(process.argv.length > 2 ? process.argv.slice(2) : undefined).then((w) => { console.log(w.length ? w.join('\n') : 'on foot everywhere'); process.exit(w.length ? 1 : 0) })
