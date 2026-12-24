// Kyoto in words, for the residents and for ATRI: near what one is, and which of its four seasons it is there.
global.Walk = global.Walk || require('./page/walk') // globe.js looks for it there
const Globe = require('./page/globe')
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Land = require('./page/kyoto_land')

const o = () => Planet.get('kyoto'); const SEASON = ['春天，樱花瓣一直在落', '夏天，水声和蝉声', '秋天，红叶正红', '冬天，下着小雪']
const near = (x, z) => { const v = Walk.way(o(), x, z); const far = (w) => 1 - v.reduce((n, q, i) => n + q * w[i], 0); return Globe.MARKS.kyoto.map((m) => [far(Globe.spot(o(), m)), m[0]]).sort((a, b) => a[0] - b[0])[0][1] }
module.exports = { near, season: (x, z) => `京都的这一面是${SEASON[Land.season(Walk.way(o(), x, z))]}` }
