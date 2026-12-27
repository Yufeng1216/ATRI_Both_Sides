// Puts the planets' scenery together without a window and writes far.json: where what far.js
// strewed about stops her, ground.bin: what stops you, piece by piece, and sight.bin: what the camera
// does not look through (both bake.js). Run `npm run far` (or `node far.js tokyo home`: only these, the
// others as they were) after changing the scenery (page/*.js), then raise ISLAND in server.js when
// far.json has changed. scenes() is for the tests too.
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const { bake, pack, unpack } = require('./bake')
const { maps } = require('./island')
global.Walk = require('./page/walk')
const crypto = require('crypto')
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads')

const WORLDS = ['prince', 'sponge', 'wars', 'tokyo', 'bamboo', 'kyoto']
const ORDER = ['planet', 'walk', 'tokyo_map', 'shuto_line', 'shuto', 'shuto_walls', 'shinkansen', 'town', 'season', 'tokyo_rooms', 'tokyo_inside', 'tokyo_nooks', 'tokyo_sites', 'tokyo_mansion', 'tokyo_family', 'doors', 'solids', 'shapes', 'signs', 'near_first', 'crafts', 'home_house', 'garden', 'shore', 'ground', 'meadow', 'tabby', 'train', 'spots', 'wheel', 'lookout', 'tokyo_hotel_up', 'storeys', 'tokyo_cellarway', 'tokyo_livehouse', 'tokyo_cellarbar', 'tokyo_foodhall', 'cellars', 'tokyo_hanabi_time', 'tokyo_park', 'boatcar', 'bikini_city', 'kyoto_map', 'kyoto_land', 'kyoto_spots', 'kyoto_green', 'kyoto_kit', 'kyoto_houses', 'kyoto_sights', 'kyoto_maple', 'kyoto_gion', 'kyoto_market', 'kyoto_station', 'kyoto_inside', 'kyoto_ground', ...WORLDS, 'tokyo_people', 'tokyo_tone', 'tokyo_trim', 'tokyo_uppers', 'tokyo_ads', 'tokyo_street', 'tokyo_blocks_fine', 'tokyo_blocks_busy', 'tokyo_blocks_calm', 'tokyo_facades', 'tokyo_sights', 'tokyo_icons', 'tokyo_homes', 'tokyo_family_homes', 'tokyo_home_shibu', 'tokyo_home_vivi', 'tokyo_home_victoria', 'tokyo_home_chiffon', 'tokyo_home_maya', 'tokyo_extra', 'tokyo_old', 'tokyo_rail', 'akihabara', 'tokyo_modern', 'tokyo_hotel', 'tokyo_sky', 'tokyo_halls', 'tokyo_bigrooms', 'tokyo_palaces', 'tokyo_dome', 'tokyo_shops_play', 'tokyo_shops_food', 'tokyo_shops_town', 'tokyo_tanuki', 'tokyo_corners', 'tokyo_feast', 'tokyo_feast_town', 'gado', 'tokyo_stair', 'tokyo_yongen', 'tokyo_nooks_fine', 'tokyo_nooks_art', 'tokyo_wayfind', 'tokyo_todai', 'tokyo_ground', 'tokyo_boards', 'tokyo_blend', 'tokyo_dress', 'tokyo_flank', 'tokyo_luxe', 'tokyo_hanabi', 'tokyo_figures', 'tokyo_roads', 'tokyo_crowd', 'tokyo_traffic', 'tokyo_bustle', 'shinkansen_station', 'tokyo_shuto', 'tokyo_plan', 'noodles', 'bamboo_shops', 'bamboo_yard', 'bamboo_town', ...WORLDS.filter((w) => w !== 'tokyo').map((w) => w + '_far'), 'home_far', 'far', 'shelters', 'stories']

// What all this was made from: check.js says when it is out of date.
const made = () => { const h = crypto.createHash('sha1'); for (const n of ORDER) h.update(fs.readFileSync(path.join(__dirname, 'page', n + '.js'), 'utf8').replace(/\r/g, '')); h.update(JSON.stringify(maps()[0])); return h.digest('hex') }

let used = false
function scenes (before = '', only = '') { // before: a line of the window's language run first (check scripts); only: just this planet
  const box = { console, Math, performance: { now: () => 0 }, THREE: require(require.resolve('three', { paths: [require.resolve('prismarine-viewer/package.json')] })) }
  // The first time in this very world, a second time in one of its own: there everything takes ten times as long.
  const own = used; used = true; if (own) { box.window = box; vm.createContext(box) } else { Object.defineProperty(globalThis, 'performance', { value: box.performance, configurable: true, writable: true }); globalThis.THREE = box.THREE; globalThis.window = globalThis }
  const run = (code, options) => own ? vm.runInContext(code, box, options) : vm.runInThisContext(code, options)
  for (const name of ORDER) run(fs.readFileSync(path.join(__dirname, 'page', name + '.js'), 'utf8'), { filename: name + '.js' })
  return run(`Planet.install({ ...THREE, ShaderChunk: { ...THREE.ShaderChunk } }); Meadow.land = ${JSON.stringify(maps()[0])}; ${before}; (() => {
    const all = {}
    for (const key in Stories.WORLDS) if ('${only}' in { '': 1, [key]: 1 }) { all[key] = Stories.scenery(key); if (key === 'tokyo') all[key].order = NearFirst.record(); all[key].work(); if (key === 'tokyo') TokyoPlan.plan.deals = all[key].order.deals }
    if ('${only}' && '${only}' !== 'home') return finish()
    const s = all.home = new Shapes.Scene('home', [0, 0]); s.ground = Meadow.floor; House.build(s); Garden.build(s); Shore.build(s); Stories.stop('home', s); Far.fill('home', s, HomeFar.THINGS); s.work()
    return finish()
    function finish () {
      for (const key in all) all[key].frame = Planet.frame
      if (all.bamboo) all.bamboo.rise = Bamboo.rise // its mountain
      if (all.kyoto) all.kyoto.rise = Kyoto.rise // its hills, its river, its stage
      all.tools = { THREE, Bend: Planet.bend, Meadow }; return all
    }
  })()`)
}

function one (key) { // one planet: [its ground, what stops her there, how much it is]
  const { tools, ...all } = scenes('', key); const s = all[key]; let n = 0; for (const list of [...Object.values(s.list), ...Object.values(s.fine)]) for (const g of list) n += g.attributes.position.count / 3
  let m = 0; s.root.traverse((o) => { if (o.geometry) m += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 })
  if (key === 'tokyo' && s.movers.filter((m) => m.inner.userData.walks).length !== 9) throw new Error('the tabby bus or the train is missing')
  const note = `${key} ${Math.round(n)} still + ${Math.round(m)} moving triangles, ${s.taken.length} things, ${s.solids.length} solid; ${s.movers.length} movers`
  const [ground, sight] = bake(key, s, { ...tools, skin: key === 'home' ? tools.Meadow.skin : null, rise: s.rise })
  return [ground, s.solids, note, sight, key === 'tokyo' ? pavements() : null, key === 'tokyo' ? written() : null]
}

// Where the things one can do something with stand on Tokyo's pavements (tokyo_street.js), for uses.js: one of each kind a ward.
function pavements () {
  const { things } = globalThis.TokyoPlan.plan; const list = []
  for (const key of Object.keys(globalThis.Street.USES)) { const had = new Set(); for (const [p, i] of things['street.' + key] || []) if (!had.has(i)) { had.add(i); list.push([key, globalThis.TokyoMap.WARDS[i].key, ...p.slice(0, 3).map((v) => Math.round(v * 100) / 100)]) } }
  return list
}

// The setting out of Tokyo, for the window (tokyo_plan.js).
function written () { const { things, lines, all, deals } = globalThis.TokyoPlan.plan; return JSON.stringify({ deals, things, lines, all: all.map((q) => [q.houses, q.boxes]), ways: globalThis.Bustle.short() }, (k, v) => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v) }

if (!isMainThread) { if (typeof workerData === 'string') parentPort.postMessage(one(workerData)) } else if (require.main === module) { // each planet on a thread of its own
  const only = process.argv.slice(2); const all = [...WORLDS, 'home']; const wrong = only.find((key) => !all.includes(key)); if (wrong) throw new Error('no such planet: ' + wrong)
  const laid = require('./laid'); if (laid.due()) laid.write()
  const old = only.length ? { ground: unpack('ground.bin'), far: require('./far.json'), sight: unpack('sight.bin') } : null
  Promise.all(all.map((key) => old && !only.includes(key) ? [key, [old.ground[key], old.far[key], '', old.sight[key]]] : new Promise((resolve, reject) => { const w = new Worker(__filename, { workerData: key }); w.on('message', (r) => { console.log(r[2]); resolve([key, r]) }); w.on('error', reject) }))).then((all) => {
    for (const [name, n] of [['ground', 0], ['sight', 3]]) fs.writeFileSync(path.join(__dirname, name + '.bin'), pack(Object.fromEntries(all.map(([key, r]) => [key, r[n]]))))
    const [, , , , streets, plan] = all.find(([key]) => key === 'tokyo')[1]; if (streets) { fs.writeFileSync(path.join(__dirname, 'street.json'), JSON.stringify(streets) + '\n'); fs.writeFileSync(path.join(__dirname, 'page', 'tokyo_plan.json'), plan + '\n') }
    fs.writeFileSync(path.join(__dirname, 'far.json'), JSON.stringify({ made: made(), ...Object.fromEntries(all.map(([key, r]) => [key, r[1]])) }) + '\n')
  })
}

module.exports = { scenes, made, ORDER }
