// The years go by for the residents: residents/<id>.json says when they were born and, under "years", what changes from which day on.
// Written by people, read here and nowhere else: what goes out is the person as of today, without the days to come, so no model can
// change it or know it beforehand. It is worked out anew from the file each time and never written down: a computer that was off for a
// year, or a clock set back, comes out right by itself.
//   "years": [{ "from": "2027-04-01", "about": "…", "knows": { "eku": "…" }, "day": { "old name": "new name" }, "past": [{…}] }]
// In every text: {age} is their own age, {age:eku} that of another; {school} and {school:chiffon} the class of a pupil (Japan: from April on),
// {until:2027-10-01} how long it is till then: models are bad at reckoning with dates.
'use strict'
const MAY = ['about', 'lives', 'worry', 'wish', 'looks'] // who they are (born, why, character, speech, likes) stays
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const day = (t = new Date()) => [t.getFullYear(), t.getMonth() + 1, t.getDate()].map((n) => String(n).padStart(2, '0')).join('-')

function age (birth, today) { const [y, m, d] = birth.split('-').map(Number); const [a, b, c] = today.split('-').map(Number); return Math.max(0, a - y - (b < m || (b === m && c < d) ? 1 : 0)) }

function school (birth, today) {
  const from = (s) => { const [y, m, d] = s.split('-').map(Number); return [y, m, d] }; const [y, m, d] = from(birth); const [a, b] = from(today)
  const n = (b < 4 ? a - 1 : a) - (m < 4 || (m === 4 && d < 2) ? y - 1 : y) - 12; return n < 1 ? '小学生' : n < 4 ? `初中${'一二三'[n - 1]}年级` : n < 7 ? `高中${'一二三'[n - 4]}年级` : '高中已经毕业'
}

function until (then, today) { const [a, b] = [then, today].map((s) => s.split('-').map(Number)); const n = (a[0] - b[0]) * 12 + a[1] - b[1] - (a[2] < b[2] ? 1 : 0); const year = { 1: '明年，', 2: '后年，' }[a[0] - b[0]] || ''; return year + (n >= 24 ? `还有${n % 12 ? '两年多' : '两年'}`.replace('两', Math.floor(n / 12) === 2 ? '两' : ` ${Math.floor(n / 12)} `) : n > 12 ? '还有一年多' : n === 12 ? '还有一年' : n > 0 ? `还有 ${n} 个月` : then > today ? '没几天了' : '已经到了') }

// The person on that day. births: { id: '2002-11-03' } of everybody, for the ages of others.
function on (file, today = day(), births = {}) {
  const { years = [], ...who } = JSON.parse(JSON.stringify(file)); who.past = who.past || []
  for (const y of years.filter((y) => y.from <= today).sort((a, b) => (a.from < b.from ? -1 : 1))) {
    for (const k of MAY) if (y[k]) who[k] = y[k]
    if (y.knows) who.knows = { ...who.knows, ...y.knows }
    for (const b of who.day || []) if (y.day && y.day[b.name]) b.name = y.day[b.name]
    who.past.push(...(y.past || []))
  }
  const own = who.birth ? age(who.birth, today) : who.age
  const told = (v) => typeof v === 'string' ? v.replace(/\{until:([\d-]+)\}/g, (all, then) => until(then, today)).replace(/\{(age|school)(?::(\w+))?\}/g, (all, what, id) => { const b = id ? births[id] : who.birth; return b ? (what === 'age' ? age : school)(b, today) : '' }) : Array.isArray(v) ? v.map(told) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, told(x)])) : v
  return { ...told(who), age: own }
}

// What is wrong in the files, in words (check.js). all: { id: file }
function wrong (all) {
  const out = []
  for (const [id, w] of Object.entries(all)) {
    const say = (s) => out.push(`${id}: ${s}`); const { years = [], ...rest } = w; const names = new Set((w.day || []).map((b) => b.name))
    if (!DAY.test(w.birth || '')) { say('no "birth": "2007-07-07"'); continue }
    if (w.age !== undefined) say('an age written down stands still: only "birth"')
    const [y, m, d] = w.birth.split('-').map(Number); if (!(w.born || '').startsWith(`${y} 年 ${m} 月 ${d} 日`)) say('"born" tells another day than "birth"')
    const text = JSON.stringify(rest) + JSON.stringify(years); for (const [, of] of text.matchAll(/\{(?:age|school):(\w+)\}/g)) if (!all[of]) say(`{…:${of}}: nobody`)
    for (const s of [w.about, w.lives, w.worry, w.wish, ...Object.values(w.knows || {}), ...years.flatMap((q) => [...MAY.map((k) => q[k]), ...Object.values(q.knows || {}), ...(q.past || []).map((p) => p.when)])]) if (/去年|今年|明年|前年|年前/.test(s || '')) say(`goes out of date: ${s.slice(0, 40)}`)
    years.forEach((q, i) => {
      if (!DAY.test(q.from || '')) say(`years ${i}: no day`); if (i && q.from <= years[i - 1].from) say(`years ${q.from}: not in order`)
      for (const k of Object.keys(q)) if (!['from', 'knows', 'day', 'past', ...MAY].includes(k)) say(`years ${q.from}: "${k}" does not change`)
      for (const [a, b] of Object.entries(q.day || {})) { if (!names.has(a)) say(`years ${q.from}: no part of the day called ${a}`); names.add(b) }
      for (const p of q.past || []) if (!p.when || !p.what || !p.felt || !p.weight || !p.trust) say(`years ${q.from}: past not complete`)
    })
  }
  return out
}

module.exports = { on, age, school, until, day, wrong, MAY }
