// Which of the clothes in their own file (residents/<id>.json, wardrobe) a resident wears, and that in words.
// They choose for themselves when a model answers (residents_closet.js); this is for when none does. No clock or random source. Supply a local date (YYYY-MM-DD), month 1..12,
// hour 0..23, weather.kind or a string, and optional warmth in C or cold/warm/hot.
// when is an editable list of occasion and temperature tags.
'use strict'
const Closet = require('./residents_closet')
const profile = (who) => { const list = Closet.list(who); return { id: who.id, list, turns: who.turns || list.length > 12 } }

function pick (who, { hour = 12, month, date = '', weather = '', warmth, place = '', block = '' } = {}) {
  const { id, list, turns } = profile(who)
  const day = date instanceof Date ? date.toISOString().slice(0, 10) : String(date).split('T')[0]
  const m = Number(month || day.split('-')[1])
  const has = (o, tag) => o.when?.includes(tag)
  const part = hour < 12 ? 0 : hour < 18 ? 1 : 2
  // Somebody with a cupboard full goes through all of it, a day or half of one each; the others keep to the one thing they have for it.
  const days = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000) || 0
  const turn = all => all[(days + part * 7) % all.length]?.id
  const first = tag => { const all = list.filter(o => has(o, tag)); return turns ? turn(all) : all[0]?.id }
  const where = typeof place === 'string' ? place : [place?.name, place?.does, place?.kind].join(' ')
  const what = typeof block === 'string' ? block : block?.name || ''
  const home = place?.bed || place?.home === true || /^(home|bed|家|家里|在家|卧室)$/.test(where)
  const sky = weather?.kind || weather
  const cold = /snow|雪/i.test(sky) || [12, 1, 2].includes(m) || /cold|寒|冷/i.test(warmth) ||
    (typeof warmth === 'number' && warmth < 13)
  const hot = /hot|warm|热|暖/i.test(warmth) || (typeof warmth === 'number' ? warmth >= 23 : m >= 6 && m <= 9)
  const activity = what + ' ' + where
  const tags = []
  const d = Number(day.split('-')[2]) || 0
  if (home && (hour >= 22 || hour < 6 || /睡|就寝|起床|sleep/i.test(what))) tags.push('睡觉')
  if (/面包店|烤炉|揉面|烘焙|料理台|烤箱|bakery/i.test(where)) tags.push('烘焙')
  if (/茶室|茶道|泡茶|点茶/.test(where)) tags.push('茶室')
  if (home && /跳舞/.test(where)) tags.push('跳舞')
  if (home && hour >= 19) tags.push('居家')
  if (m === 12 && d >= 18 && d <= 25) tags.push('圣诞')
  if (m === 10 && d >= 25) tags.push('万圣节')
  if (!home && /rain|雨/i.test(sky)) tags.push('雨天')
  if (!home && cold) tags.push('保暖') // at work indoors one takes the coat off
  if (/烟花|花火|祭典|夏祭|庙会|festival|fireworks/i.test(activity)) tags.push('祭典')
  if (block?.run || /跑|田径|run/i.test(activity)) tags.push('跑步')
  if (/上学|上课|学校|自习|下午的课|school/i.test(what)) tags.push('上学')
  if (/跳舞|练舞|唱片|dance/i.test(activity)) tags.push('跳舞')
  if (block?.on === 'weekend' || /周末|weekend/i.test(what)) tags.push('周末')
  for (const tag of tags) {
    const match = first(tag)
    if (match) return match
  }
  let hash = 0
  for (const c of [id, day, m, hour < 12 ? 0 : hour < 18 ? 1 : 2].join('/')) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0
  const pool = list.filter(o => has(o, '日常') || (hot && has(o, '轻装')))
  if (hot) pool.push(...list.filter(o => has(o, '轻装')))
  if (turns && pool.length) return turn(pool)
  return pool[hash % pool.length]?.id || list[0]?.id || 'original'
}

function words (who, id) {
  const item = profile(who).list.find(o => o.id === id)
  return item ? '今天穿着' + (item.looks || item.name) : ''
}
module.exports = { pick, words }
