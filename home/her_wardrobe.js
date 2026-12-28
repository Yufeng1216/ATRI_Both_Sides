// What hangs in ATRI's cupboard and what of it suits the season, the weather and what she is up to: the same way the residents dress
// (residents_wardrobe.js, residents_closet.js), with a cupboard of her own (her_closet.json; packed by pack_chiffon.js --atri). While the
// files of her model are not there it is the doll's clothes (life.js), as before.
'use strict'
const Closet = require('./residents_closet')
const Wardrobe = require('./residents_wardrobe')
const Weather = require('./page/weather')
const { OLD, BACK } = require('./page/her_clothes')
const WHO = { id: 'atri', model: 'atri', turns: true, wardrobe: require('./her_closet.json') }
const DOLL = { sailor: '水手服', sundress: '蓝色连衣裙和草帽', yukata: '牵牛花浴衣', swimsuit: '水手领连体泳装', pajamas: '星星睡衣',
  spring: '春天的樱花野餐裙', summer: '夏天的海风裙裤和船锚帽', autumn: '秋天的橡果斗篷', winter: '冬天的牛角扣大衣和红围巾' }
const PLAIN = ['sailor', 'sundress', 'yukata'] // the doll's: what she picks from by herself, and what the season asks for
const HOLDS = 10 * 3600000 // what she chose herself holds for the day

const hangs = () => Closet.list(WHO).filter((o) => o.looks) // (without the files the list has names only: nothing of it is there to put on)
const season = (d) => ['winter', 'spring', 'summer', 'autumn'][Math.floor((d.getMonth() + 1) % 12 / 3)]
const some = (list) => list[Math.floor(Math.random() * list.length)]

// → { id: what one sees }
const all = () => { const l = hangs(); return l.length ? Object.fromEntries(l.map((o) => [o.id, o.looks])) : DOLL }
// the same for her to choose from: with what it is good for
const told = () => { const l = hangs(); return l.length ? Object.fromEntries(l.map((o) => [o.id, `${o.looks}，适合${o.when.join('、')}`])) : DOLL }
// the same thing by the name it has in this cupboard; '' when there is no such thing
const named = (id) => { const have = all(); return have[id] ? id : have[OLD[id]] ? OLD[id] : have[BACK[id]] ? BACK[id] : '' }

function suits ({ planet = 'home', bed = false, now = new Date(), but = '' } = {}) {
  const list = hangs()
  if (!list.length) return bed ? 'pajamas' : some([...PLAIN, season(now), season(now)].filter((id) => id !== but))
  const at = { hour: now.getHours(), month: now.getMonth() + 1, date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`, weather: planet === 'tokyo' ? Weather.at(+now).kind : '', place: bed ? { bed: true } : {}, block: bed ? '睡觉' : '' }
  const one = Wardrobe.pick(WHO, at); if (one !== but) return one
  const tags = list.find((o) => o.id === one).when; const like = list.filter((o) => o.id !== but && Closet.sleeps(o) === bed && o.when.some((t) => tags.includes(t) && (t !== '日常' || !tags.includes('保暖')))) // she looks for something else of the kind
  return (like.length ? some(like) : some(list.filter((o) => o.id !== but && Closet.sleeps(o) === bed)) || { id: one }).id
}
// what she would have on now if she thinks about it: her own choice of today, or what suits
const day = (body, planet) => (body.picked && Date.now() - body.picked.at < HOLDS && named(body.picked.id)) || suits({ planet })
module.exports = { all, told, named, suits, day, DOLL }
