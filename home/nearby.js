// Where she is on the planet, in names one knows: the place closest to her (the marks of the little globe) and who is about.
global.Walk = global.Walk || require('./page/walk') // globe.js looks for it there
const Globe = require('./page/globe')
const Planet = require('./page/planet')
const NPCS = require('./npcs.json')

const BY = 6; const SEEN = 13; const WHO = 5 // blocks: at it, close to it, with somebody
// { place: '雷门旁边', who: ['铜豆'] }, '' where there is nothing one could name
function nearby (pos) {
  if (pos.y > 80 && Planet.of(pos.x).key === 'tokyo') return { place: '涩谷 SHIBUYA SKY 的天台上', who: [] }
  const o = Planet.of(pos.x); const up = Walk.way(o, pos.x, pos.z)
  const far = (v) => Math.acos(Math.max(-1, Math.min(1, up[0] * v[0] + up[1] * v[1] + up[2] * v[2]))) * (o.r + 1)
  const all = [...Globe.MARKS[o.key].map((m) => [m[0], far(Globe.spot(o, m))]), ['大肥鱼巴士站', far(Walk.way(o, o.stop[0], o.stop[2]))]].sort((a, b) => a[1] - b[1])
  const [name, d] = all[0]
  const who = Object.values(NPCS).filter((n) => n.planet === o.key && far(Walk.way(o, n.at[0] + 0.5, n.at[2] + 0.5)) < WHO).map((n) => n.name)
  const place = o.key === 'tokyo' && name === '我的家' ? '主人的公寓' : name // (the globe is yours)
  return { place: d < BY ? `${place}旁边` : d < SEEN ? `离${place}不远` : '', who: who.slice(0, 4) }
}
module.exports = { nearby }
