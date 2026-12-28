// What hangs in ATRI's cupboard and what of it suits the season, the weather and what she is up to: the same way the residents dress
// (residents_wardrobe.js, residents_closet.js). The cupboard is that of the model she is (her_models.js).
'use strict'
const Closet = require('./residents_closet')
const Wardrobe = require('./residents_wardrobe')
const Weather = require('./page/weather')
const { named: called } = require('./page/her_clothes')
const { known: KNOWN, she } = require('./her_models')
const WHO = { ...she, model: she.id, folder: 'her', turns: true }
const HOLDS = 10 * 3600000 // what she chose herself holds for the day

const list = () => { const l = Closet.list(WHO); return l.map((o) => ({ ...o, looks: o.looks || o.name || o.id, when: o.when || ['日常'] })) }
const some = (l) => l[Math.floor(Math.random() * l.length)]

// → { id: what one sees }
const all = () => Object.fromEntries(list().map((o) => [o.id, o.looks]))
// the same for her to choose from: with what it is good for
const told = () => Object.fromEntries(list().map((o) => [o.id, `${o.looks}，适合${o.when.join('、')}`]))
// the same thing by the name it has in this cupboard; '' when there is no such thing
const named = (id) => called(id, WHO, KNOWN)

function suits ({ planet = 'home', bed = false, now = new Date(), but = '' } = {}) {
  const month = now.getMonth() + 1; const who = { ...WHO, wardrobe: WHO.wardrobe.filter((o) => !o.months || o.months.includes(month)) } // some things are for a season only
  const at = { hour: now.getHours(), month, date: `${now.getFullYear()}-${String(month).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`, weather: planet === 'tokyo' ? Weather.at(+now).kind : '', place: bed ? { bed: true } : {}, block: bed ? '睡觉' : '' }
  const one = Wardrobe.pick(who, at); if (one !== but) return one
  const have = list().filter((o) => who.wardrobe.some((w) => w.id === o.id)); const tags = have.find((o) => o.id === one).when; const like = have.filter((o) => o.id !== but && Closet.sleeps(o) === bed && o.when.some((t) => tags.includes(t) && (t !== '日常' || !tags.includes('保暖')))) // she looks for something else of the kind
  return (like.length ? some(like) : some(have.filter((o) => o.id !== but && Closet.sleeps(o) === bed)) || { id: one }).id
}
// what she would have on now if she thinks about it: her own choice of today, or what suits
const day = (body, planet) => (body.picked && Date.now() - body.picked.at < HOLDS && named(body.picked.id)) || suits({ planet })
module.exports = { all, told, named, suits, day, who: WHO.id }
