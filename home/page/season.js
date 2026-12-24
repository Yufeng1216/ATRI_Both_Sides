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
  S.feast = (d) => { const n = day(d); return n >= 1201 && n <= 1225 ? 'christmas' : n >= 1226 || n <= 115 ? 'newyear' : n <= 317 ? 'plum' : n <= 531 ? 'sakura' : n <= 707 ? 'tanabata' : n <= 920 ? 'matsuri' : 'autumn' }
  S.NAME = { sakura: '春天，樱花开着', green: '树都绿着', summer: '夏天', autumn: '秋天，银杏黄了', winter: '冬天' }
  const live = typeof document !== 'undefined'; const today = new Date()
  S.now = live ? S.of(today) : 'sakura'; S.lit = live && S.lights(today); S.up = live ? S.feast(today) : 'sakura'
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
