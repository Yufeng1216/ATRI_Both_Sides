// What time of the year it is, by the computer's own calendar: when the cherries are out, when the ginkgo turns, when the trees of the
// avenues wear lights. The page draws by it (Season.now); what is baked (far.js) does not know the day and goes by spring. Used by node too.
'use strict'
const Season = (() => {
  const S = {}
  // [from month, day; what the trees do]: sakura, green, summer, autumn, winter
  const YEAR = [[1, 1, 'winter'], [3, 18, 'sakura'], [4, 15, 'green'], [6, 1, 'summer'], [9, 21, 'green'], [10, 25, 'autumn'], [12, 10, 'winter']]
  const day = (d) => (d.getMonth() + 1) * 100 + d.getDate()
  S.of = (d) => { const n = day(d); return YEAR.filter(([m, k]) => m * 100 + k <= n).pop()[2] }
  S.lights = (d) => day(d) >= 1112 || day(d) <= 228 // the avenues' trees are lit
  // what is put up in the squares: a cherry festival, tanabata bamboo, the summer dance, maple and moon, a tree for Christmas, pines for the new year
  S.feast = (d) => { const f = dayOf(d); const n = day(d); return f === 'christmas' || f === 'newyear' || f === 'tanabata' ? f : f === 'obon' ? 'matsuri' : n >= 1210 || n <= 317 ? 'plum' : n <= 531 ? 'sakura' : n <= 625 ? 'tanabata' : n <= 920 ? 'matsuri' : 'autumn' }
  // The festivals the streets are dressed for (tokyo_feast.js): [month, day], six days each, from three days before to two after
  const FESTS = { newyear: [1, 1], setsubun: [2, 3], valentine: [2, 14], hina: [3, 3], kodomo: [5, 5], tanabata: [7, 7], obon: [8, 15], tsukimi: [9, 25], halloween: [10, 31], shichigosan: [11, 15], christmas: [12, 25] }
  const MOON = { 2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12], 2031: [10, 1], 2032: [9, 19] } // the full moon of autumn wanders
  S.FESTS = Object.keys(FESTS); S.FEST = { newyear: '新年', setsubun: '节分', valentine: '情人节', hina: '女儿节', kodomo: '儿童节', tanabata: '七夕', obon: '盂兰盆节', tsukimi: '十五夜', halloween: '万圣节', shichigosan: '七五三', christmas: '圣诞节', hanabi: '花火大会' }; S.FESTS.unshift('hanabi')
  // Once a month, on its last Saturday, the great fireworks: that evening they go up over every ward (tokyo_hanabi.js), and the streets are dressed for it
  // the days round it as well, where no other festival is on
  S.last = (d) => { const e = new Date(d.getFullYear(), d.getMonth() + 1, 0); return new Date(e.getFullYear(), e.getMonth(), e.getDate() - (e.getDay() + 1) % 7) }
  const START = 18.5; S.hanabi = (d = new Date(), h = d.getHours() + d.getMinutes() / 60) => (S.pick && S.pick.fest ? S.pick.fest === 'hanabi' && (h >= START || h < 5.5) : !(S.pick && S.pick.season) && S.last(d).getDate() === d.getDate() && h >= START) // whether they go up now; h: the hour in the world
  S.festOf = (d) => { if (S.last(d).getDate() === d.getDate()) return 'hanabi'; const f = dayOf(d); if (f) return f; const e = new Date(d.getFullYear(), d.getMonth(), d.getDate()); const off = [0, -1].map((k) => Math.round((e - S.last(new Date(d.getFullYear(), d.getMonth() + k, 1))) / 864e5)); return off.some((x) => x >= -3 && x <= 2) ? 'hanabi' : '' }
  const dayOf = (d) => { const at = new Date(d.getFullYear(), d.getMonth(), d.getDate()); for (const k of Object.keys(FESTS)) for (const y of [d.getFullYear(), d.getFullYear() + 1]) { const [m, n] = k === 'tsukimi' && MOON[y] ? MOON[y] : FESTS[k]; const off = Math.round((at - new Date(y, m - 1, n)) / 864e5); if (off >= -3 && off <= 2) return k } return '' }
  S.NAME = { sakura: '春天，樱花开着', green: '树都绿着', summer: '夏天', autumn: '秋天，银杏黄了', winter: '冬天' }
  // You may look at another season or festival (the settings in the book of keys, manual.js); kept till you go back to what the calendar says.
  const live = typeof document !== 'undefined'; const AT = { winter: [1, 15], sakura: [4, 2], green: [6, 15], summer: [8, 1], autumn: [11, 21] } // a day that stands for each
  S.SEASONS = Object.keys(AT); S.TITLE = { winter: '冬', sakura: '春', green: '初夏', summer: '盛夏', autumn: '秋' }
  let pick = {}; const clean = () => { if (!AT[pick.season]) delete pick.season; if (pick.fest !== 'none' && !S.FEST[pick.fest]) delete pick.fest }; if (live) try { pick = JSON.parse(localStorage.getItem('scene') || '{}') || {} } catch {} clean()
  S.choose = (p) => { const q = {}; for (const k of ['season', 'fest']) if (p[k]) q[k] = p[k]; try { if (Object.keys(q).length) localStorage.setItem('scene', JSON.stringify(q)); else localStorage.removeItem('scene') } catch {} }
  // What it is now, worked out from the pick. S.asked counts how often somebody drawing the city wanted to know: what was drawn with an answer
  // is drawn again when another season is picked, everything else stays as it is (shapes.js, redress.js).
  const is = {}; S.asked = 0; for (const k of ['now', 'lit', 'up', 'fest']) Object.defineProperty(S, k, { get: () => { S.asked++; return is[k] }, enumerable: true })
  let rise; let set
  S.set = (p) => {
    pick = { ...p }; clean(); S.pick = pick; const today = new Date()
    const shown = pick.season ? new Date(today.getFullYear(), AT[pick.season][0] - 1, AT[pick.season][1]) : pick.fest && FESTS[pick.fest] ? new Date(today.getFullYear(), FESTS[pick.fest][0] - 1, FESTS[pick.fest][1]) : today // a festival brings its season along
    is.fest = !live ? '' : pick.fest === 'none' ? '' : pick.fest || (pick.season ? '' : S.festOf(today)); S.month = live && shown !== today ? shown.getMonth() : null // the month the weather goes by (weather.js), null: the real one
    is.now = live ? S.of(shown) : 'sakura'; is.lit = live && S.lights(shown); is.up = live ? (is.fest === 'obon' ? 'matsuri' : /christmas|newyear|tanabata/.test(is.fest) ? is.fest : S.feast(new Date(shown.getFullYear(), shown.getMonth(), shown.getDate() + (dayOf(shown) ? 7 : 0)))) : 'sakura'
    // The sun over Japan: up at 4:25 and down at 19:00 in June, up at 6:50 and down at 16:30 in December
    const doy = Math.floor((shown - new Date(shown.getFullYear(), 0, 0)) / 864e5); const turn = (k) => Math.cos(2 * Math.PI * (doy + k) / 365); [rise, set] = [5.63 + 1.2 * turn(-8), 17.75 - 1.26 * turn(10)]; S.day = [rise, set]
  }
  S.set(pick)
  S.look = () => [is.now, is.lit ? 'lit' : 'dark', is.up, is.fest || 'none'].join('-') // what the streets look like by it, in a word (built.js)
  // the hour whose light it is, for a sky that is made for spring
  S.sun = (h) => { const P = [[0, 0], [rise + 0.4, 6.5], [set, 17.7], [24, 24]]; const i = P.findIndex(([a]) => a > h); if (i < 1) return h; const [[a, b], [c, d]] = [P[i - 1], P[i]]; return b + (h - a) / (c - a) * (d - b) }
  // colours for the leaves of a tree, by what tree it is; null: it stands bare
  const LEAVES = {
    cherry: { sakura: [0xf7a8bd, 0xffe3ec], green: [0x5f9a4a, 0xb5d67a], summer: [0x3f7d46, 0x8fbf62], autumn: [0xb8482a, 0xf0a04a], winter: null },
    ginkgo: { sakura: [0x8ab85a, 0xd6e69a], green: [0x7aa83a, 0xc4d45a], summer: [0x5f9440, 0xa9c85a], autumn: [0xe8a820, 0xffe45c], winter: null },
    wood: { sakura: null, green: null, summer: null, autumn: [0xa84a2a, 0xe8a24a], winter: null }
  }
  S.leaves = (tree) => LEAVES[tree][S.now]
  return S
})()
if (typeof module !== 'undefined') module.exports = Season; else window.Season = Season
