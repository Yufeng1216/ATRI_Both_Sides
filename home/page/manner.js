// How a body behaves between and beneath the words, for ATRI and the residents alike (her_motion.js, resident_alive.js, resident_body.js).
// Which small act comes next is drawn afresh every time: from what somebody tends to do, how they feel, how well they know you, where they
// are and what they did last. Nothing here asks a model; what a model chose (acts, mood) weighs in. The times are those of people:
//   eyes: Andrist, Mutlu, Gleicher, "Conversational Gaze Aversion for Virtual Agents" (IVA 2013), table 1
//   smiles come on within half a second and last 0.7 to 4: Schmidt, Cohn (2001); Schmidt, Ambadar, Cohn, Reed (2006)
//   what one does the other does a second or three later, friends more than strangers: Bailenson, Yee (2005); Fujiwara and others (2020)
// Used by the window and by node.
'use strict'
const Manner = (() => {
  const M = {}; const { max, min, log, sin, abs, exp } = Math; const some = (a, b) => a + (b - a) * Math.random()
  const about = ([mean, sd], least = 0.3) => max(least, mean + sd * Math.sqrt(-2 * log(1 - Math.random())) * sin(6.2832 * Math.random()))

  // ----- the eyes: g is kept by who asks. phase: 'think' (before an answer), 'speak', 'listen'; close: 0 a stranger … 1 a friend; shy: 0 … 1 -----
  const EYES = { think: [[3.54, 1.26], [1.2, 0.4]], speak: [[1.96, 0.32], [4.75, 1.39]], listen: [[1.14, 0.27], [7.21, 1.88]] }; const START = [0.731, [2.3, 1.1], [1.27, 0.51]] // how often one looks away as one begins, for how long in all, and how much of that is after the first word
  // → [turn, lift] of the head away from the other, or null: the eyes are on them
  M.eyes = (g, t, phase, { close = 0.5, shy = 0.3 } = {}) => {
    const aside = (long) => { g.till = t + long; const deep = Math.random(); g.way = [some(0.22, 0.5) * (Math.random() < 0.5 ? -1 : 1), phase === 'think' ? some(0.06, 0.2) : deep < 0.25 + 0.4 * shy ? -some(0.12, 0.26) : some(-0.05, 0.06)] } // thinking one looks up, shy ones look down
    if (g.phase !== phase) { const was = g.phase; g.phase = phase; g.till = 0; if (phase === 'think') { aside(about(EYES.think[0], 1.2)); g.next = g.till } else { if (phase === 'speak' && Math.random() < START[0]) aside(was === 'think' ? about(START[2]) : about(START[1])); g.next = max(t, g.till) + about(EYES[phase][1], 1) } }
    if (t < g.till) return g.way
    if (t >= g.next) { aside(about(EYES[phase][0]) * (1.25 - 0.4 * close + 0.4 * shy)); g.next = g.till + about(EYES[phase][1], 1) * (0.7 + 0.5 * close - 0.25 * shy); return g.way } return null
  }

  // ----- the lids: now and then, sometimes twice, more often while one talks, slowly when tired -----
  M.lids = (b, t, { talks = false, tired = 0 } = {}) => {
    if (b.next === undefined) b.next = t + some(0.5, 4); if (t < b.next) return 0
    const long = 0.16 + 0.22 * max(0, tired - 0.5); const s = t - b.next; if (s < long) return min(1, 2.4 * sin(s / long * Math.PI)); b.next = t + (Math.random() < 0.14 ? 0.12 : max(0.7, -log(1 - Math.random()) * (talks ? 2.4 : 3.8))); return 0
  }

  // ----- the face: every look has a weight that comes and goes. f: kept; want: { look: how much } → whether something has changed -----
  M.face = (f, want, dt) => { let moved = false; for (const k in want) if (!(k in f)) f[k] = 0; for (const k in f) { const to = want[k] || 0; if (f[k] === to) continue; const step = dt / (k === 'talk' ? 0.09 : k === 'shut' ? 0.07 : to > f[k] ? 0.5 : 0.8); f[k] = abs(to - f[k]) <= step ? to : f[k] + Math.sign(to - f[k]) * step; moved = true } return moved }

  // ----- what goes with what. now: { glad, sad, shy, cross } from the mood; tired, bored, strain, lonely; friend, near (you), home, out, cold, night: 0 … 1 -----
  const FITS = {
    看手机: { bored: 1, lonely: 0.5 }, 伸懒腰: { tired: 0.9, home: 0.4, bored: 0.3 }, 东张西望: { bored: 0.6, out: 0.6 }, 抬头看天: { out: 0.7, night: 0.3, sad: 0.2 }, 想事情: { strain: 0.7, sad: 0.4 }, 理头发: { near: 0.5, shy: 0.4 }, 看时间: { strain: 0.5, bored: 0.3 }, 搓手: { cold: 2 },
    打哈欠: { tired: 1.8, night: 0.4 }, 抱着胳膊: { cross: 1.2, strain: 0.4, cold: 0.5 }, 背着手: { calm: 0.7, out: 0.3 }, 轻轻哼歌: { glad: 1, home: 0.3 }, 叹气: { sad: 1.3, tired: 0.5, strain: 0.7 }, 偷笑: { glad: 0.8, near: 0.2 }, 笑: { glad: 0.8, friend: 0.3 }, 低头: { sad: 1, shy: 0.6 }, 歪头: { near: 0.5 },
    拍手: { glad: 0.9 }, 转圈: { glad: 0.9, home: 0.6, near: -0.4, friend: 0.4 }, 小跳: { glad: 1.1 }, 比心: { friend: 0.9, near: 0.5, shy: -1, only: 'friend' }, 捧脸: { glad: 0.6, bored: 0.4, home: 0.2 }, 拉衣角: { shy: 1.5, lonely: 0.4 }, 加油: { glad: 0.4, strain: 0.4 }, 挠头: { shy: 0.9 }, 招手: { friend: 0.6, near: 0.4, only: 'friend' }
  }
  const BIG = /拍手|转圈|小跳|加油|招手/; const MERRY = /拍手|转圈|小跳|加油|比心|捧脸|偷笑|轻轻哼歌|^笑$/; const NEVER = /^(挥手|鞠躬|点头|摇头|指一下|吃惊|双手挥)$/ // big ones want strength; these answer something and are not done by oneself
  const THEN = { 打哈欠: ['伸懒腰'], 转圈: ['偷笑', '理头发'], 小跳: ['笑', '拍手'], 叹气: ['抬头看天', '低头'], 看时间: ['东张西望'], 想事情: ['点头', '歪头'], 看手机: ['偷笑', '叹气'], 拉衣角: ['低头'], 挠头: ['偷笑'], 抬头看天: ['指一下'], 吃惊: ['捧脸'] } // one thing leads to another
  const MOODS = { glad: /开心|高兴|快乐|兴奋|期待|满足|愉快|雀跃|得意|喜/, sad: /难过|失落|伤心|沮丧|委屈|孤单|想家|寂寞|低落/, shy: /害羞|不好意思|紧张|忐忑|怯|难为情|慌/, cross: /生气|不服|烦|恼|赌气|不耐/, calm: /平静|安静|放松|安心|悠闲|舒服|惬意/ }
  M.mood = (word) => { const out = {}; for (const k in MOODS) if (MOODS[k].test(String(word || ''))) out[k] = 1; return out }

  // The next small act, or ''. m: kept (what was done when); habits: theirs; chosen: what the model picked for this place; can: which there are
  M.next = (m, t, now, { habits = [], chosen = [], can }) => {
    const done = m.done || (m.done = {}); const follow = m.last && THEN[m.last]; if (follow && Math.random() < 0.35) { const n = follow[Math.floor(Math.random() * follow.length)]; if (can(n) && !(t - done[n] < 40)) { m.last = ''; done[n] = t; return n } } // (only once on)
    const list = []; let sum = 0; const tired = now.tired || 0; const lively = max(0.05, 1 - 1.1 * tired * tired); const held = (1 - 0.85 * (now.sad || 0)) * (1 - 0.75 * (now.cross || 0)) * (1 - 0.8 * (now.shy || 0) * (now.near || 0)) // nobody skips about when sad, nor before a stranger
    for (const n of new Set([...habits, ...chosen, ...Object.keys(FITS)])) {
      if (NEVER.test(n) && !chosen.includes(n) || !can(n)) continue; const fit = FITS[n] || {}; if (fit.only && !now[fit.only]) continue
      let w = 0.02 + (habits.includes(n) ? 0.3 : 0) + (chosen.includes(n) ? 0.9 : 0); for (const k in fit) if (k !== 'only') w += (now[k] || 0) * fit[k] * (habits.includes(n) ? 1 : 0.55); if (BIG.test(n)) w *= lively; if (MERRY.test(n)) w *= held * (1 - 0.6 * tired * tired); if (n in done) w *= 1 - exp(-(t - done[n]) / 160); if (w > 0) { sum += w; list.push([n, w]) }
    }
    let r = Math.random() * sum; for (const [n, w] of list) if ((r -= w) <= 0) { done[n] = t; m.last = n; return n } return ''
  }
  // one of these, rather not what was done a moment ago
  M.fresh = (done, t, names) => { const w = names.map((n) => (n in done ? 1.02 - exp(-(t - done[n]) / 60) : 1)); let r = Math.random() * w.reduce((a, b) => a + b, 0); const n = names[Math.max(0, w.findIndex((x) => (r -= x) <= 0))]; done[n] = t; return n }
  // how long till then: never by the clock; restless ones sooner, tired ones later
  M.pause = (now) => min(40, 3 + -log(1 - Math.random()) * 10 * (1 + 0.8 * (now.tired || 0) + 0.4 * (now.sad || 0) - 0.35 * (now.glad || 0) - 0.25 * (now.bored || 0)) * (now.sits ? 1.4 : 1))

  // ----- with the words: what hands, head and face do at which part of a line. → [{ at: 0 … 1, act, face }] -----
  const SAYS = [
    [/拜拜|再见|回头见|明天见|晚安/, '挥手', 'glad'], [/对不起|抱歉|不好意思/, '鞠躬', 'shy'], [/谢谢|多谢|感谢/, '鞠躬', 'glad'], [/诶|咦|哇|真的(吗|假的)|什么[？?]/, '吃惊', 'wow'], [/哈哈|嘻嘻|噗/, '笑', 'glad'], [/嘿嘿|秘密|偷偷/, '偷笑', 'smug'], [/加油|一起努力|我要做|一定(会|要)/, '加油', 'star'],
    [/太好了|好耶|成功了|长高了|好厉害|最喜欢/, '拍手', 'star'], [/你看|那边|那里|这个是/, '指一下', ''], [/过来|来嘛|跟我来|快来/, '招手', 'glad'], [/糟了|完了|怎么办|好可怕/, '低头', 'pale'], [/不知道|忘了|怎么说|那个…|嗯…|呃/, '挠头', 'shy'], [/不是|不要|不行|才没有|没有啦/, '摇头', ''], [/没错|好呀|好啊|可以呀|嗯[，。！]|对呀/, '点头', 'glad'],
    [/害羞|别(看|说)了|脸红/, '拉衣角', 'shy'], [/好吃|好甜|好香|想吃/, '捧脸', 'love'], [/可爱|喵|猫/, '捧脸', 'cat'], [/想家|难过|塌掉|失败|可惜/, '低头', 'sad'], [/哼|讨厌|气死/, '抱着胳膊', 'sulk'], [/略略略|才不告诉你|骗你的/, '偷笑', 'tongue'], [/好困|困了/, '打哈欠', 'sleepy'], [/为什么|是不是|[吗呢][？?]/, '歪头', 'think']
  ]
  M.words = (text, can = () => true) => {
    const s = String(text || ''); const out = []; const used = new Set(); let from = 0
    for (const part of s.split(/(?<=[。！？!?…~～])/)) { const hit = SAYS.find(([re, act]) => re.test(part) && !used.has(act) && can(act)); if (hit && out.length < 3) { used.add(hit[1]); out.push({ at: (from + max(0, part.search(hit[0])) * 0.6) / max(1, s.length), act: hit[1], face: hit[2] }) } from += part.length } return out // (the hand sets out a little before the word)
  }

  // ----- you do something before them: → [what they do, after how many seconds] or null -----
  M.back = (did, { close = 0, shy = 0.3, tired = 0 }) => {
    const act = { nod: '点头', shake: '歪头', jump: tired < 0.6 && close > 0.3 ? '小跳' : '笑', spin: tired < 0.6 && close > 0.6 ? '转圈' : '偷笑' }[did]; if (!act || Math.random() > 0.3 + 0.6 * close - 0.2 * shy) return null; return [act, some(1, 3)]
  }
  // they see you come: a stranger gets a glance or a small bow, a friend a wave from afar
  M.greets = ({ close = 0, shy = 0.3, tired = 0 }) => { const r = Math.random(); if (close < 0.2) return r < 0.5 * shy ? '拉衣角' : r < 0.4 ? '点头' : ''; if (close < 0.55) return r < 0.5 ? '点头' : r < 0.8 - 0.4 * shy ? '挥手' : ''; return r < 0.35 ? '挥手' : r < 0.55 ? '双手挥' : r < 0.8 && tired < 0.6 ? '小跳' : '招手' }
  // One look has many faces: which of them, for those who have them (resident_moves.js); each time another one
  const LOOKS = {
    glad: ['微笑1', '微笑2', '开心1', '开心2', '呵呵', '好耶', '欸嘿'], sad: ['哭哭', '呃'], shy: ['害羞', '冒汗1', '略略略脸红', '着急'], smug: ['得意1', '得意2', '得意', '嘿嘿', '坏笑'], wow: ['吃惊', '大吃一惊', '哇', '白眼圆圆'], sulk: ['鼓嘴', '气鼓鼓', '黑脸'],
    star: ['星星眼1', '星星眼2', '爱心1'], wink: ['单眼眨', '眨眼'], think: ['嗯？', '怎么了', '认真脸', '呆呆'], tongue: ['吐舌头', '略略略'], dizzy: ['晕圈圈1', '晕圈圈2'], sleepy: ['半眯眼', '睡着了'], cat: ['咪', '喵', '喵流口水'], love: ['爱心1', '爱心2', '爱心3'], pale: ['脸发青', '冒汗2'], call: ['喂']
  }
  M.look = (w, look, has) => { if (w.wished !== look) { w.wished = look; const l = (LOOKS[look] || []).filter((n) => has(n) && n !== (w.worn || {})[look]); const n = l.length ? l[Math.floor(Math.random() * l.length)] : look; w.wishes = n; (w.worn = w.worn || {})[look] = n } return w.wishes }
  M.LOOKS = LOOKS; M.FITS = FITS; M.THEN = THEN; M.SAYS = SAYS; return M
})()
if (typeof module !== 'undefined') module.exports = Manner; else window.Manner = Manner
