// What comes in through their eyes and ears, all the time: a person does things of their own accord because something keeps coming in.
// A model asked every few minutes sees nothing in between, so here, every second or so and at no cost, each of them takes in what is
// around: what they walk past, who is near, the light, the weather, their own body. What is always there is soon not noticed any more;
// what is new, or just what they were longing for, stands out. A little of that is a glance; more, and they stop at it on their way;
// a lot of it together, and they think about what to do next (the model is asked, within the limits of residents/settings.json).
// The last things noticed go along with every question to the model, whatever it is about.
const Walk = require('./page/walk')
const Planet = require('./page/planet')
const Clock = require('./world_clock')
const Home = require('./residents_home')
const { Feel } = require('./residents_feel')
const { places } = require('./places')
const { HER } = require('./meetings')

const EVERY = 1500; const SIGHT = 7; const MIN = 60000
const LIGHT = [[5.5, '天刚亮，街上还很空'], [11.8, '到中午了，到处是饭菜的香味'], [16.8, '太阳斜下来，影子拉得很长'], [18, '天暗下来，灯一盏一盏亮了'], [22, '夜深了，街上安静下来']]
const BODY = { hungry: [0.7, '肚子叫了一声'], tired: [0.7, '腿有点沉，想坐下'], strain: [0.65, '肩膀绷得紧紧的'], lonely: [0.75, '忽然觉得有点冷清'], bored: [0.75, '有点发闷，想看点不一样的'], loud: [0.7, '耳朵里嗡嗡的，有点吵'] }

class Senses {
  constructor (all) { this.all = all }
  of (p) { return p.senses || (p.senses = { seen: new Map(), last: [], stir: 0, next: 0, glanced: 0, lured: Date.now(), body: {} }) }

  // how new it is: 1 never seen, near 0 a moment ago; what one has seen many times comes back more and more slowly
  static fresh (had, now) { return had ? (1 - Math.exp(-(now - had.at) / (40 * MIN * (1 + had.n * 0.6)))) / (1 + had.n * 0.12) : 1 }

  tick (now) {
    for (const p of this.all.all) {
      const s = this.of(p); if (now < s.next) continue; s.next = now + EVERY * (0.8 + 0.4 * Math.random()); const near = this._people(p)
      this.all.feel.tick(p, now, near.filter((x) => x.known).length); if (p.state.kind === 'in' || Home.asleep(p)) { s.stir = 0; continue }
      s.stir *= 0.985; let best = null
      for (const x of [...near, ...this._things(p), ...this._air(p, s, now)]) {
        const had = s.seen.get(x.key); const fresh = Senses.fresh(had, now); if (!had || now - had.at > 20000) s.seen.set(x.key, { at: now, n: (had ? had.n : 0) + 1 }); else had.at = now // still in sight
        const strikes = x.pull * fresh; if (strikes < 0.22) continue; s.last = [...s.last.filter((y) => y.text !== x.text), { text: x.text, at: now }].slice(-6); s.stir += strikes * 0.35; if (!best || strikes > best.strikes) best = { ...x, strikes }
      }
      if (s.seen.size > 400) for (const [k, v] of s.seen) if (now - v.at > 12 * 60 * MIN) s.seen.delete(k)
      if (best) this._moves(p, s, best, now)
    }
  }

  // ----- what there is -----
  _people (p) {
    const { all } = this; const o = Planet.get(p.key); const at = all.where(p); const t = all.feel.temper(p); const out = []; const by = (q, far) => q && Planet.of(q.x) === o && Walk.apart(o, at, q) < far && Home.together(at, q)
    for (const q of all.all) if (q !== p && Home.about(q) && by(all.where(q), 9)) { const known = !!(p.who.knows || {})[q.id]; out.push({ key: 'who ' + q.id, known, pull: 0.35 + 0.4 * t.social + (known ? 0.3 : 0), text: `看见${known ? q.who.nick || q.who.name : q.who.looks}${q.state.kind === 'walk' ? '走过去' : '在附近'}` }) }
    if (by(all.her.place(), 9)) out.push({ key: HER, known: false, pull: 0.4 + 0.3 * t.social, text: '看见一个长头发的女孩' })
    const g = all.guest; if (g.pos && by(g.pos, 10)) { const car = g.car && g.inCab === g.car; out.push({ key: car ? 'car' : 'you', known: p.bond.stage > 1, pull: car ? 0.6 : 0.35 + 0.1 * Math.min(4, p.bond.stage), text: car ? '一辆黑色的小车从旁边开过去' : p.bond.stage > 1 ? '看见他就在附近' : p.bond.stage ? '又看见那个戴圆框眼镜的人' : '看见一个戴圆框眼镜的人' }) }
    return out
  }
  _things (p) { // what there is to do close by; how much it calls them depends on what they are after just now
    const { all } = this; if (p.state.kind === 'ride' || Home.inside(p.at)) return []; const o = Planet.get(p.key); const at = all.where(p); const h = Clock.real(); const w = all.feel.wants(p)
    return places(p.key).filter((q) => !q.home && !/新干线/.test(q.does) && !q.adult && q.spots.some((s) => Math.abs(s.x - at.x) + Math.abs(s.z - at.z) < SIGHT * 3 && Walk.apart(o, at, s) < SIGHT) && q !== p.place && all._open(q, h, p))
      .map((q) => ({ key: 'place ' + q.id, place: q, pull: Math.min(1.2, 0.12 + 0.6 * all.feel.pull(p, q, w)), text: `路过一个地方，可以${q.does.slice(0, 26)}` }))
  }
  _air (p, s, now) {
    const out = []; const h = Clock.real(); const l = LIGHT.filter(([from]) => h >= from && h < from + 0.6).pop(); if (l) out.push({ key: 'light ' + l[0], pull: 0.5, text: l[1] })
    for (const k in BODY) { const over = p.feel[k] > BODY[k][0]; if (over && !s.body[k]) out.push({ key: 'body ' + k, body: k, pull: 0.9, text: BODY[k][1] }); s.body[k] = over || (s.body[k] && p.feel[k] > BODY[k][0] - 0.15) }
    return out
  }

  // ----- what comes of it -----
  _moves (p, s, x, now) {
    const { all } = this; const here = all._here(p); const busy = (p.block || {}).work && !all.feel.off(p)
    if (here && x.strikes > 0.4 && now - s.glanced > 25000 && all.free(p) && p.state.kind === 'at' && !p.held) { s.glanced = now; all.view.tell('resident_act', { id: p.id, act: x.body === 'tired' ? '叹气' : '东张西望' }) }
    const free = all.free(p) && !p.wait && !p.extra && !all.meets.has(p.id) && !(p.trip && (p.trip.over || p.trip.place && p.trip.place.who))
    if (x.place && free && !busy && p.trip && p.trip.step === 'walk' && x.strikes > 0.62 && now - s.lured > 12 * MIN && p.key === p.who.home.city) { // on their way they stop at it, and go on later
      s.lured = now; s.stir = 0; p.why = '路过看见，没忍住'; p.extra = { place: x.place, until: now + 15 * MIN, stay: 3 + Math.round(4 * Math.random()), run: false, begun: true }; all.go(p, x.place, p.extra.stay, false); return
    }
    if (s.stir > 1.6 && p.state.kind === 'at' && !p.trip && !p.extra && all.free(p) && !p.wait && !all.meets.has(p.id) && now - p.asked > (here ? all.set.think_every_minutes * 0.6 : all.set.think_every_minutes_alone) * MIN && now - (p.since || 0) > 2 * MIN) { s.stir = 0; all._think(p, x.text, true) }
  }

  // in words: the last minutes, the newest last
  words (p, now = Date.now()) { return this.of(p).last.filter((x) => now - x.at < 12 * MIN).map((x) => x.text).join('；') }
}
module.exports = { Senses, LIGHT, BODY }
