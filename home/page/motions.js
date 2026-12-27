// "踮着脚张望" → the motion that comes nearest. Whoever does something says it in their own words (../../app/resident_choice.py); here is found
// what their body can do of it: the small acts everybody has (resident_alive.js), and for whoever has recorded motions of their own all of
// those by their names. Nobody keeps a list for the model. Used by node (../residents.js), which reads what there is from the files themselves.
'use strict'
const Motions = (() => {
  const M = {}
  // other words for the acts; the longest that fits says most
  const ALSO = {
    看手机: /手机|打电话|接电话|讲电话|刷|回消息/, 伸懒腰: /伸.{0,2}懒腰|舒展|伸展/, 东张西望: /张望|东张西望|四处看|左看右看|看来看去|找来找去|环顾|探头/, 抬头看天: /抬头|仰头|看天|望天|看云|看星|看烟花|仰着/, 想事情: /想(事|了|着|一)|思考|琢磨|沉思|发呆|出神|托腮/, 理头发: /头发|刘海|发梢|撩|辫/,
    看时间: /看表|手表|看时间|几点/, 搓手: /搓手|哈气|暖手|呵手/, 打哈欠: /哈欠|犯困|揉眼/, 抱着胳膊: /抱.{0,2}(胳膊|手臂|臂)|叉手|双臂/, 背着手: /背.{0,2}手|手背在/, 轻轻哼歌: /哼|唱|打拍子|跟着节奏|摇晃|晃脑|轻轻晃/, 叹气: /叹|泄气|垮下|耷拉/, 偷笑: /偷笑|捂嘴笑|抿嘴|憋笑|窃笑/, 笑: /笑|弯起眼|咧嘴/,
    点头: /点.{0,3}头|颔首/, 摇头: /摇.{0,2}头|摆手/, 低头: /低.{0,3}头|垂下|看脚尖|埋头|缩/, 歪头: /歪.{0,3}头|歪着|侧头|偏头/, 挥手: /挥.{0,3}手|招呼|告别|再见|拜拜/, 鞠躬: /鞠|躬|行礼|弯腰/, 指一下: /指|示意|比划/,
    拍手: /拍.{0,2}手|鼓掌|拍掌/, 转圈: /转.{0,3}圈|旋转|打转|转身/, 小跳: /跳|蹦|蹬|雀跃/, 比心: /比.{0,3}心|爱心/, 捧脸: /捧.{0,3}(脸|腮)|托.{0,3}(脸|腮|下巴)|捂.{0,2}脸|脸颊/, 拉衣角: /衣角|裙角|袖口|袖子|扯|绞|捏着|揪/, 加油: /加油|握拳|拳头|打气|鼓劲/, 挠头: /挠|抓.{0,2}头|摸.{0,2}(头|后脑)/,
    吃惊: /惊|吓|瞪|睁大|捂.{0,2}嘴|愣/, 招手: /招.{0,2}手|过来|叫人/, 双手挥: /双手.{0,2}挥|使劲挥|用力挥/
  }
  const LOOK = [['shy', /害羞|不好意思|羞|怯|脸红|紧张/], ['sad', /难过|失落|委屈|沮丧|眼圈/], ['sulk', /生气|赌气|鼓.{0,2}(嘴|脸|腮)|哼了|不服/], ['wow', /惊|吓|瞪|睁大|愣/], ['smug', /得意|偷笑|坏笑|狡/], ['tongue', /吐.{0,2}舌/], ['wink', /眨.{0,2}眼/], ['star', /眼睛发亮|两眼放光|期待|兴奋/], ['think', /想|琢磨|疑惑|困惑/], ['sleepy', /困|哈欠|揉眼/], ['glad', /笑|开心|高兴|快乐|欢/]]
  const plain = (s) => String(s || '').replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, ''); const pairs = (s) => { const out = new Set(); for (let i = 0; i + 1 < s.length; i++) out.add(s.slice(i, i + 2)); return out }
  // text: what they said; acts: the names of what everybody can do; clips: { number: name } of their own. → 'act', '#number', either with '|look', or ''
  M.find = (text, acts, clips = {}) => {
    const s = plain(text); if (!s) return ''; let best = ['', 0]; const take = (n, much) => { if (much > best[1]) best = [n, much] }
    for (const n of acts) { const also = ALSO[n]; const hit = also && s.match(also); take(n, (s === n ? 9 : 0) + (s.includes(n) ? 2 + n.length : 0) + (hit ? 1.6 + 0.8 * hit[0].length : 0)) }
    const mine = pairs(s); for (const k in clips) { const c = pairs(plain(clips[k]).replace(/\d+$/, '')); let n = 0; for (const p of c) if (mine.has(p)) n++; if (n) take('#' + k, 2.2 * n + n / c.size) }
    const look = (LOOK.find(([, re]) => re.test(s)) || [''])[0]; return best[1] >= 2 ? best[0] + (look ? '|' + look : '') : look ? '|' + look : ''
  }
  M.split = (act) => { const [name, look = ''] = String(act || '').split('|'); return { name, look } }
  // the names of recorded motions, out of the head of their file; not those for getting about, which the feet choose themselves
  const kept = {}
  M.clips = (model) => {
    if (typeof module === 'undefined') return {}; const fs = require('fs'); const file = require('path').join(__dirname, 'residents', model + '.moves.bin'); let at; try { at = fs.statSync(file).mtimeMs } catch { return {} }
    if (!kept[model] || kept[model].at !== at) { const fd = fs.openSync(file, 'r'); try { const n = Buffer.alloc(4); fs.readSync(fd, n, 0, 4, 0); const b = Buffer.alloc(n.readUInt32LE(0)); fs.readSync(fd, b, 0, b.length, 4); const h = JSON.parse(b.toString('utf8')); const feet = new Set(Object.entries(h.moves).filter(([k]) => /^(walk|run|stand|sit|floor|talk|wake)/.test(k)).flatMap(([, l]) => l)); kept[model] = { at, names: Object.fromEntries(Object.entries(h.clips).filter(([i]) => !feet.has(+i)).map(([i, c]) => [i, c.n])) } } finally { fs.closeSync(fd) } }
    return kept[model].names
  }
  M.ALSO = ALSO; return M
})()
if (typeof module !== 'undefined') module.exports = Motions; else window.Motions = Motions
