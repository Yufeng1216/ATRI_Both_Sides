// The doors of the homes: hers on her own planet, yours in Tokyo, and those of the four who live there (tokyo_family.js). Open or shut is the same for everybody: guest.js and
// body.js turn them (you with E, she as she goes through), the window only shows it. A shut one is in the way on the ground
// itself (walk.js), just where its leaf is.
'use strict'
const Doors = (() => {
  const node = typeof module !== 'undefined'; const Walk = node ? require('./walk') : window.Walk; const Planet = node ? require('./planet') : window.Planet; const Sites = node ? require('./tokyo_sites') : window.Sites; const Family = node ? require('./tokyo_family') : window.Family
  // of the house [x, z, turned]; its hinge there; how wide the leaf is (from the hinge to -x when shut, its outside to +z); how far it turns to be open, or slides
  const Mansion = node ? require('./tokyo_mansion') : window.Mansion
  const ALL = {
    bay: { key: 'tokyo', get house () { return Sites.at('mansion') }, ...Mansion.DOOR, y: Mansion.HIGH[2] }, // your flat over the bay (tokyo_mansion.js)
    hers: { key: 'home', house: [8.5, -2.2, 0], hinge: [0.48, 0], wide: 0.96, turn: -Math.PI / 2 },
    yours: { key: 'tokyo', get house () { return Sites.at('flat') }, hinge: [2.18, 2.02], wide: 0.86, turn: Math.PI / 2 }
  }
  const Kyoto = () => (node ? require('./kyoto_spots') : window.KyotoSpots); for (const id of ['shino', 'a']) ALL[id] = { key: 'kyoto', get house () { return Kyoto().house(id) }, get hinge () { return Kyoto().HOMES[id].door.hinge }, get wide () { return Kyoto().HOMES[id].door.wide }, get slide () { return Kyoto().HOMES[id].door.slide }, turn: 0 } // the two homes in Kyoto
  for (const [key, door] of Object.entries(Family.DOORS)) ALL[key] = { key: 'tokyo', get house () { return Family.place(door.home) }, turn: 0, slide: 0, ...door }
  const D = { ALL, open: {} }; const kept = {}
  const spot = (d, x, z = 0) => { const [hx, hz] = d.hinge; const a = d.face || 0; if (d.key === 'home') return { x: d.house[0] + hx + x, z: d.house[1] + hz + z }; return Walk.on(Planet.get(d.key), d.house, [hx + x * Math.cos(a) + z * Math.sin(a), d.y || 0, hz - x * Math.sin(a) + z * Math.cos(a)]) } // (hers stands on straight ground)
  D.middle = (name) => { const d = ALL[name]; return d.middle || (d.middle = spot(d, -d.wide / 2)) }
  D.before = (name, far, side = 0) => spot(ALL[name], side - ALL[name].wide / 2, far)
  let planning = false
  D.shut = (name) => !planning && !D.open[name]
  const cells = (d) => { if (!d.cells) { const o = Planet.get(d.key); const all = new Set(); for (let x = 0; x <= d.wide; x += 0.05) { const p = spot(d, -x); all.add(Walk.cell(o, Walk.way(o, p.x, p.z))) } d.cells = [...all] } return d.cells }
  function lay (name, shut) { // onto the ground, or off it again
    const d = ALL[name]; const ground = Walk.data[d.key]; if (d.y || !ground || !!kept[name] === shut) return
    if (shut) { kept[name] = cells(d).map((k) => ground[k]); for (const k of d.cells) ground[k] = 255 } else { cells(d).forEach((k, i) => { ground[k] = kept[name][i] }); kept[name] = null }
  }
  D.set = (open) => { Object.assign(D.open, open); for (const name in ALL) lay(name, !D.open[name]) }
  D.fresh = () => { for (const name in kept) kept[name] = null; D.set({}) } // the ground has only now been loaded
  // The ground as it is with all doors open: for finding a way, she opens what is shut.
  D.through = (fn) => { const shut = Object.keys(ALL).filter((n) => kept[n]); shut.forEach((n) => lay(n, false)); const was = planning; planning = true; try { return fn() } finally { planning = was; shut.forEach((n) => lay(n, true)) } }
  D.near = (o, p, far) => Object.keys(ALL).filter((n) => ALL[n].key === o.key && Math.abs((p.y ?? 64) - 64 - (ALL[n].y || 0)) < 2.5).map((n) => [Walk.apart(o, p, D.middle(n)), n]).filter((q) => q[0] < far).sort((a, b) => a[0] - b[0])[0]
  // the shut door between me and `to`, close by
  D.ahead = (o, me, to) => {
    const n = D.near(o, me, 1.2); if (!n || !kept[n[1]]) return ''; const long = Walk.apart(o, me, to); const own = new Set(cells(ALL[n[1]]))
    for (let s = 0; s < Math.min(long, 1.5); s += 0.08) { const k = s / long; if (own.has(Walk.cell(o, Walk.way(o, me.x + (to.x - me.x) * k, me.z + (to.z - me.z) * k)))) return n[1] } return ''
  }
  // in the window: hangs the leaf into something that stands where the house does; draw(form): from 0 to -wide, outside to +z
  D.leaf = (name, draw) => (g) => {
    const d = ALL[name]; const S = window.Shapes; const leaf = S.form(draw); leaf.position.set(d.hinge[0], d.y || 0, d.hinge[1]); g.userData.passes = true; g.add(leaf)
    let k = D.open[name] ? 1 : 0; return (t, dt) => { const to = D.open[name] ? 1 : 0; k += Math.sign(to - k) * Math.min(Math.abs(to - k), dt * 2.4); const s = k * k * (3 - 2 * k); leaf.rotation.y = (d.face || 0) + d.turn * s; if (d.slide) leaf.position.x = d.hinge[0] + d.slide * s }
  }
  D.hang = (scene, name, draw) => { const [x, z, a, size] = ALL[name].house; scene.mover((g) => { g.position.set(x, 0, z); g.rotation.y = a || 0; g.scale.setScalar(size || 1); return D.leaf(name, draw)(g) }) }
  return D
})()
if (typeof module !== 'undefined') module.exports = Doors; else window.Doors = Doors
