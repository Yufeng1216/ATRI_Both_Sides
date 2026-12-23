// The drawn people of Tokyo (page/tokyo_people.js) have a word for you as well: who of them is close by, and what they say
// (folk.json). Where they stand comes from page/tokyo_sites.js; on the train it is whoever rides in your car.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Sites = require('./page/tokyo_sites')
const Map = require('./page/tokyo_map')
const Train = require('./page/train')
const TALK = require('./folk.json')

const o = Planet.get('tokyo')
const put = (place, x, z, who) => { const p = Walk.on(o, place, [x, 0, z]); return { who, x: p.x, z: p.z } }
const ALL = Map.WARDS.flatMap((w, i) => Sites.WARDS[w.key].people.flatMap(([who, x, z]) => who.map((k, j) => put(Map.put(i, [x, z]), (j - (who.length - 1) / 2) * 1.2, 0, k))))
Sites.PICNIC.forEach((mat, i) => { for (const [who, x, z] of mat) ALL.push(put(Sites.at('picnic', i), x, z, who)) })
for (const [name, [who, x, z]] of Object.entries(Sites.STAFF)) ALL.push(put(Sites.at(name), x, z, who))

const left = {}
const talk = (who) => { // one line after the other, in no order, none twice before all have been said
  const n = TALK[who]; if (!(left[who] || []).length) left[who] = n.lines.map((l) => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
  return { name: n.name, text: left[who].pop() }
}
// The nearest of them within reach, as [how far, who], or null.
const near = (p, far = 2.2) => ALL.map((q) => [Walk.apart(o, p, q), q]).filter((q) => q[0] < far && TALK[q[1].who]).sort((a, b) => a[0] - b[0]).map(([d, q]) => [d, q.who, TALK[q.who].name, q])[0] || null
const aboard = (i = 0) => { const all = Train.RIDERS[i].map((r) => r[0]).filter((k) => TALK[k]); return all[Math.floor(Math.random() * all.length)] }
module.exports = { ALL, TALK, near, talk, aboard }
