// Puts the planets' scenery together without a window and writes far.json: where what far.js
// strewed about stops her, and ground.bin: what stops you, piece by piece (bake.js). Run
// `npm run far` after changing the scenery (page/*.js), then raise ISLAND in server.js when
// far.json has changed. scenes() is for the tests too.
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const { bake, pack } = require('./bake')
const { maps } = require('./island')
const crypto = require('crypto')
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads')

const WORLDS = ['prince', 'sponge', 'wars', 'tokyo', 'bamboo']
const ORDER = ['planet', 'solids', 'shapes', 'home_house', 'garden', 'shore', 'ground', 'meadow', 'tabby', 'town', ...WORLDS, 'tokyo_sights', 'tokyo_plan', 'bamboo_town', ...WORLDS.map((w) => w + '_far'), 'home_far', 'far', 'stories']

// What all this was made from: check.js says when it is out of date.
const made = () => { const h = crypto.createHash('sha1'); for (const n of [...ORDER, 'walk']) h.update(fs.readFileSync(path.join(__dirname, 'page', n + '.js'), 'utf8').replace(/\r/g, '')); h.update(JSON.stringify(maps()[0])); return h.digest('hex') }

function scenes (before = '', only = '') { // before: a line of the window's language run first (check scripts); only: just this planet
  const box = { console, Math, performance: { now: () => 0 }, THREE: require(require.resolve('three', { paths: [require.resolve('prismarine-viewer/package.json')] })) }
  box.window = box; vm.createContext(box)
  for (const name of ORDER) vm.runInContext(fs.readFileSync(path.join(__dirname, 'page', name + '.js'), 'utf8'), box, { filename: name + '.js' })
  return vm.runInContext(`Planet.install({ ...THREE, ShaderChunk: { ...THREE.ShaderChunk } }); Meadow.land = ${JSON.stringify(maps()[0])}; ${before}; (() => {
    const all = {}
    for (const key in Stories.WORLDS) if ('${only}' in { '': 1, [key]: 1 }) all[key] = Stories.scenery(key)
    if ('${only}' && '${only}' !== 'home') return finish()
    const s = all.home = new Shapes.Scene('home', [0, 0]); s.ground = Meadow.floor; House.build(s); Garden.build(s); Shore.build(s); Stories.stop('home', s); Far.fill('home', s, HomeFar.THINGS)
    return finish()
    function finish () {
      for (const key in all) all[key].frame = Planet.frame
      if (all.bamboo) all.bamboo.rise = Bamboo.rise // its mountain
      all.tools = { THREE, Bend: Planet.bend, Meadow }; return all
    }
  })()`, box)
}

function one (key) { // one planet: [its ground, what stops her there, how much it is]
  const { tools, ...all } = scenes('', key); const s = all[key]; let n = 0; for (const list of [...Object.values(s.list), ...Object.values(s.fine)]) for (const g of list) n += g.attributes.position.count / 3
  let m = 0; s.root.traverse((o) => { if (o.geometry) m += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 })
  const note = `${key} ${Math.round(n)} still + ${Math.round(m)} moving triangles, ${s.taken.length} things, ${s.solids.length} solid; ${s.movers.length} movers`
  return [bake(key, s, { ...tools, skin: key === 'home' ? tools.Meadow.skin : null, rise: s.rise }), s.solids, note]
}

if (!isMainThread) parentPort.postMessage(one(workerData)); else if (require.main === module) { // each planet on a thread of its own
  Promise.all([...WORLDS, 'home'].map((key) => new Promise((resolve, reject) => { const w = new Worker(__filename, { workerData: key }); w.on('message', (r) => { console.log(r[2]); resolve([key, r]) }); w.on('error', reject) }))).then((all) => {
    fs.writeFileSync(path.join(__dirname, 'ground.bin'), pack(Object.fromEntries(all.map(([key, r]) => [key, r[0]]))))
    fs.writeFileSync(path.join(__dirname, 'far.json'), JSON.stringify({ made: made(), ...Object.fromEntries(all.map(([key, r]) => [key, r[1]])) }) + '\n')
  })
}

module.exports = { scenes, made }
