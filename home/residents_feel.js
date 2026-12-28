// How they are: tired, hungry, bored, lonely, wound up, had enough of noise (0 to 1 each). It goes up and down with what they really
// do, hour by hour, and it pulls: after a week of work the day off is for whatever lets THEM breathe (`temper.unwind` in their file:
// for one the shops, for another a quiet garden). So the free hours differ from day to day and person to person without a model;
// with one, it is told how they are in plain words. Nothing here is kept: at the start the last days are lived through by their timetable.
const Clock = require('./world_clock')
const Walk = require('./page/walk')
const Planet = require('./page/planet')
const { places } = require('./places')
const Fish = require('./residents_whale')

const KINDS = { // what a place is good for, by what one does there
  eat: /吃|喝|饭|便当|拉面|荞麦|寿司|咖啡|拿铁|焙茶|抹茶|蛋糕|面包|可丽饼|芭菲|关东煮|冰淇淋|栗子|点心/,
  shop: /逛|买|挑|试(穿|衣|戴|香|和服)|淘|橱窗|杂志|古着|药妆|商店|大卖场|市集|手帐|文具店|用品店|闻香/,
  play: /游戏|娃娃|扭蛋|捞|打靶|太鼓|卡拉|唱歌|烟花|石阶上|相机|大头贴|拍贴|演出|四股|滑板|歌牌|摩天轮/,
  rest: /足汤|泡脚|泡汤|躺|长椅|歇|榻榻米|垫子|檐廊/,
  quiet: /神社|寺|神宫|石庭|旧书|翻书|池|竹|河|川|看水|美术馆|许愿|赏花|樱|红叶|银杏|看海|听黑胶|听唱片|展/
}
const WHY = { // in their own head; [while wound up or worn out, any other time]
  eat: ['累了一阵子，想吃点好的', '肚子有点饿了'], shop: ['忙了好多天，想逛逛街松口气', '想随便逛逛，看看有什么新鲜的'], play: ['绷了好几天，想痛快玩一下', '有点闷，想找点好玩的'],
  rest: ['这几天真的累了，想坐下来歇歇', '走累了，想歇一会儿'], quiet: ['这阵子太满了，想一个人静一静', '想找个安静的地方待一会儿']
}
const IN = { social: 0.5, novelty: 0.5, stamina: 0.5, tires: 1, quiet: 0.5, unwind: ['shop', 'eat'], off: [0, 6] }
const HOUR = 3600000; const pairs = (s) => { const t = String(s || '').replace(/[^\u4e00-\u9fff]/g, ' '); const out = new Set(); for (let i = 0; i + 1 < t.length; i++) if (!/ /.test(t.slice(i, i + 2))) out.add(t.slice(i, i + 2)); return out }

class Feel {
  constructor (all) { this.all = all }
  static kinds (place) { return place ? (place.kinds = place.kinds || Object.keys(KINDS).filter((k) => KINDS[k].test(place.does) || (k === 'rest' && place.spots.some((s) => /sit|floor/.test(s.pose || ''))))) : [] }
  temper (p) { return p.temper || (p.temper = { ...IN, ...(p.who.temper || {}) }) }
  off (p, day = new Date().getDay()) { return this.temper(p).off.includes(day) }
  // how much they like a place, 0 to 1, by the words of what they love and wish for
  fond (p, place) { const love = p.loves || (p.loves = pairs(String(p.who.likes || '').split(/不喜欢|讨厌|怕/)[0] + '，' + (p.who.wish || ''))); const m = p.fonds || (p.fonds = new Map()); if (!m.has(place)) { let n = 0; for (const w of pairs(place.does)) if (love.has(w)) n++; m.set(place, Math.min(1, n / 2)) } return m.get(place) }

  // ----- the hours go by -----
  start (p, now = Date.now()) { // the last five days, by the timetable alone
    p.feel = { tired: 0.3, hungry: 0.3, bored: 0.3, lonely: 0.3, loud: 0.1, strain: 0.2, at: now }; const meals = p.day.some((b) => /饭|早餐|吃|午休/.test(b.name)) // a timetable without them (hers): she has eaten and played all the same
    for (let h = 120; h > 0; h--) {
      const d = new Date(now - h * HOUR); const on = d.getHours() + d.getMinutes() / 60; const kind = [0, 6].includes(d.getDay()) ? 'weekend' : 'weekday'; const day = p.day.filter((b) => !b.on || b.on === kind); const b = day.filter((b) => b.from <= on).pop() || day[day.length - 1]
      const free = this.off(p, d.getDay()); this._drift(p, 1, { asleep: !b.go.length, work: !!b.work && !free, run: false, walk: !!b.go.length && h % 3 === 0, kinds: /饭|早餐|吃|午休/.test(b.name) || (!meals && b.go.length && [8, 12, 18, 21].includes(d.getHours())) ? ['eat', 'rest'] : !meals && b.go.length ? (h % 3 ? [] : this.temper(p).unwind) : free && b.go.length && h % 2 ? this.temper(p).unwind : [], company: h % 4 === 0 })
    }
  }
  _drift (p, dt, { asleep, work, run, walk, kinds, company }) {
    const f = p.feel; const t = this.temper(p); const add = (k, x) => { f[k] = Math.max(0, Math.min(1, f[k] + x * dt)) }; const has = (k) => kinds.includes(k); const eases = t.unwind.some((k) => k !== 'eat' && has(k)) ? 1 : t.unwind.includes('eat') && has('eat') ? 0.25 : 0 // a meal is only a meal
    if (asleep) { add('tired', -0.15); add('hungry', 0.05); add('strain', -0.006); add('loud', -0.3); add('bored', -0.05); return }
    add('tired', (0.04 + (work ? 0.015 : 0) + (run ? 0.3 : walk ? 0.08 : 0)) * (1.4 - 0.8 * t.stamina) * t.tires - (has('rest') && !walk ? 0.16 : 0)); add('hungry', has('eat') ? -3 : 0.15 + (run ? 0.15 : 0))
    add('strain', (work ? 0.035 : 0) - (eases ? 0.12 * eases : has('quiet') || has('rest') ? 0.03 : 0)); add('bored', eases ? -0.8 * eases : has('play') || has('shop') ? -0.5 : 0.05 + 0.12 * t.novelty)
    add('lonely', company ? -0.7 : 0.03 + 0.13 * t.social); add('loud', has('quiet') ? -0.6 : (has('play') || has('shop') || work ? 0.22 : 0) * t.quiet - 0.05)
  }
  tick (p, now, near = 0) {
    if (!p.feel) this.start(p, now); const f = p.feel; const dt = (now - f.at) / HOUR; if (dt < 0.004) return; f.at = now; if (dt > 1.5) { this.start(p, now); return } // the computer has slept
    const s = p.state; const b = p.block || {}; const free = this.off(p); this._drift(p, dt, { asleep: s.kind === 'in' || /sleep/.test(s.pose || ''), work: !!b.work && !free && !p.extra, run: s.kind === 'walk' && !!s.run, walk: s.kind === 'walk', kinds: s.kind === 'at' ? Feel.kinds(p.place) : s.kind === 'ride' ? ['rest'] : [], company: near > 0 })
  }
  met (p, much = 0.4) { if (p.feel) p.feel.lonely = Math.max(0, p.feel.lonely - much) } // they have talked with somebody

  // ----- what it makes them want -----
  wants (p) {
    const f = p.feel; const t = this.temper(p); const u = (k) => (t.unwind.includes(k) ? 1 : 0); const w = { eat: f.hungry ** 2 * 1.3, rest: f.tired ** 2, shop: 0.3 * f.bored, play: 0.35 * f.bored * (1 - f.tired), quiet: 0.8 * f.loud * t.quiet }
    for (const k in w) w[k] += u(k) * (0.8 * f.strain + 0.4 * f.bored + (this.off(p) ? 0.25 : 0)); return w
  }
  pull (p, place, wants = this.wants(p)) { if (Feel.kinds(place).includes('eat') && p.feel.hungry < 0.35 && !/站|咖啡|茶/.test(place.does)) return -0.5 // they have only just eaten
    const ks = Feel.kinds(place).map((k) => wants[k]).sort((a, b) => b - a); return (ks[0] || 0) + 0.15 * (ks[1] || 0) + 0.35 * this.fond(p, place) - (p.did.includes(place.does) ? 0.9 : 0) - (/站的小卖部/.test(place.does) ? 0.4 : 0) }
  // the places that would do them good now, the best first
  fits (p, most = 8) {
    const { all } = this; const h = Clock.real(); const o = Planet.get(p.key); const at = all.where(p); const w = this.wants(p)
    return places(p.key).filter((q) => !q.bed && !q.home && !q.travel && all._open(q, h, p)).map((q) => [this.pull(p, q, w) - 0.004 * Math.min(...q.spots.map((s) => Walk.apart(o, at, s))) + 0.5 * Math.random(), q]).sort((a, b) => b[0] - a[0]).slice(0, most).map((x) => x[1])
  }
  // In free hours: what they feel like, instead of the next thing on the list; null: as the day has it
  next (p, b, h = Clock.real()) {
    if (!p.feel || b.run || !b.go.length || h < 7 || h > 21.5 || p.key !== p.who.home.city || b.go.every((q) => q.home)) return null
    const f = p.feel; const works = b.work && !this.off(p); if (works || (/饭|早餐|午休|约好/.test(b.name) && !b.work)) return null
    if (!b.work && Math.random() > 0.25 + 0.55 * Math.max(f.strain, f.bored, f.loud, f.tired * 0.8)) return null
    const away = Math.max(f.strain, f.bored) > 0.6 && Math.random() < 0.3 && !p.did.some((d) => /大肥鱼/.test(d)) && Fish.suits(p, places).filter((q) => this.all._open(q, h, p)); if (away && away.length) { const place = away[Math.floor(Math.random() * away.length)]; return { place, why: p.who.getaway[place.travel] } }
    const place = this.fits(p, 1)[0]; if (!place) return null; const w = this.wants(p); const k = Feel.kinds(place).sort((a, b) => w[b] - w[a])[0]; const worn = Math.max(f.strain, f.tired) > 0.55
    return { place, why: k ? WHY[k][worn ? 0 : 1] : '忽然想去那里看看' }
  }

  // ----- in words, for the model -----
  words (p) {
    const f = p.feel; if (!f) return ''; const out = []; if (this.off(p)) out.push('今天休息')
    if (f.tired > 0.75) out.push('很累，腿都沉了'); else if (f.tired > 0.5) out.push('有点累'); else if (f.tired < 0.2) out.push('精神很好')
    if (f.strain > 0.55) out.push('连着忙了好多天，心里绷着，很想松口气'); if (f.hungry > 0.65) out.push('饿了'); if (f.lonely > 0.7) out.push('有点想找人说说话'); if (f.bored > 0.7) out.push('有点闷，想看点新鲜的'); if (f.loud > 0.65) out.push('被吵得有点乏，想安静一会儿')
    return out.slice(0, 4).join('；')
  }
}
module.exports = { Feel, KINDS }
