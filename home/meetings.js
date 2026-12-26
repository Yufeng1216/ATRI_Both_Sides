// When two of those who live here come by each other, or one has gone to see the other, or ATRI is one of the two: they stop,
// turn to each other and say what the model wrote for them (app/home_residents.py), as bubbles, without a voice. What is reported
// at the end is what was really said and done; a talk that did not come about never happened. You can call either away at any time.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Weather = require('./page/weather')
const Home = require('./residents_home')

const HER = 'atri'; const NEAR = 4; const AGAIN = 40 * 60000; const REST = 12 * 60000 // the same two again; anybody at all again
const LATE = 25000; const WITH = 45000 // ms: for the model to answer; that they do something together

class Meetings {
  constructor (residents, her, view, tell) { Object.assign(this, { all: residents, her, view, tell }); this.now = null; this.pairs = new Map(); this.last = new Map() }

  // ----- one of the two, whoever it is -----
  _at (id) { return id === HER ? this.her.place() : this.all.where(this.all.get(id)) }
  _key (id) { if (id !== HER) return this.all.get(id).key; const p = this.her.place(); return p ? Planet.of(p.x).key : '' }
  _free (id) { return id === HER ? this.her.free() : this.all.free(this.all.get(id)) }
  _doing (id) { return id === HER ? { doing: this.her.doing() || '四处走走' } : { doing: this.all.doing(this.all.get(id)), mood: this.all.get(id).mood || '', feel: this.all.feel.words(this.all.get(id)) } }
  _hold (id, other) { const at = this._at(other); if (id === HER) this.her.hold(at); else this.all.hold(this.all.get(id), at) }
  _release (id) { if (id === HER) this.her.release(); else this.all.release(this.all.get(id)) }
  has (id) { return !!this.now && this.now.who.includes(id) }

  apart (a, b) {
    if (this._key(a) !== this._key(b)) return Infinity; const p = this._at(a); const q = this._at(b)
    return !p || !q || Math.abs(p.y - q.y) > 1.6 || !Home.together(p, q) ? Infinity : Walk.apart(Planet.get(this._key(a)), p, q)
  }

  tick (now = Date.now()) {
    if (this.now) { this._go(now); return }
    const ids = [...this.all.all.map((p) => p.id), HER]
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const [a, b] = [ids[i], ids[j]]; if (now - (this.pairs.get(`${a} ${b}`) || 0) < AGAIN || now - (this.last.get(a) || 0) < REST || now - (this.last.get(b) || 0) < REST) continue
      if (this._free(a) && this._free(b) && this.apart(a, b) < NEAR) { this.start(a, b, now); return }
    }
  }

  recent (a, b) { return Date.now() - (this.pairs.get(`${a} ${b}`) || 0) < 120000 }
  // done: hears { how, said } when it is over, or null when nothing came of it
  start (a, b, now = Date.now(), done = null) {
    if (this.now || !this._free(a) || !this._free(b) || this.apart(a, b) > NEAR) return false
    const place = [a, b].filter((id) => id !== HER).map((id) => this.all.get(id)).find((p) => p.state.kind === 'at' && !p.trip && p.place) // where one of them is at something, the other can lend a hand
    const together = place && this.apart(a, b) < 3 ? place.place.does : ''
    this._hold(a, b); this._hold(b, a); const some = this.all.get(a === HER ? b : a)
    this.now = { n: `met ${now} ${a} ${b}`, who: [a, b], since: now, place, done, said: 0, lines: null }
    this.pairs.set(`${a} ${b}`, now); this.pairs.set(`${b} ${a}`, now); for (const id of [a, b]) this.last.set(id, now)
    this.tell({ event: 'resident_meet', n: this.now.n, who: [a, b], at: { [a]: this._doing(a), [b]: this._doing(b) }, ward: this.all.ward(some), city: some.key, weather: Weather.told(), together }); return true
  }

  scene (c) { // the model's answer: { n, how, lines: [[id, text]] }
    const m = this.now; if (!m || c.n !== m.n || m.lines) return
    m.how = c.how || ''; m.lines = Array.isArray(c.lines) ? c.lines : []; m.next = Date.now() + 300; if (!m.how) this.stop()
  }

  _go (now) {
    const m = this.now; if (!m.lines) { if (now - m.since > LATE) this.stop(); return }
    if (m.who.includes(HER) && !this.her.held()) { this.stop(); return } // you patted her, or she was called away
    if (now < m.next) return
    if (m.said < m.lines.length) { const [id, text] = m.lines[m.said++]; this._say(id, text); m.next = now + 1500 + text.length * 170; return }
    if (/帮忙|一起/.test(m.how) && m.place && !m.with) {
      m.with = true; m.next = now + WITH; const s = m.place.state; const pose = /sit|floor|sleep/.test(s.pose || '') ? '' : s.pose || ''
      for (const id of m.who) if (id === HER) this.her.pose(pose, s.item || ''); else if (id !== m.place.id) this.all.pose(this.all.get(id), pose, s.item || '')
      return
    }
    m.whole = true; this.stop()
  }

  _say (id, text) { if (id === HER) this.her.say(text); else this.view.tell('resident_line', { id, text }) }

  // Over, or cut short: only what was heard counts.
  stop () {
    const m = this.now; if (!m) return; this.now = null; for (const id of m.who) this._release(id)
    const real = m.lines && m.how && (m.said || m.whole); if (real) for (const id of m.who || []) { const p = this.all.get(id); if (p) this.all.feel.met(p) } if (real) this.tell({ event: 'resident_met_done', n: m.n, said: m.said, done: !!m.whole })
    for (const id of m.who) if (id !== HER) this.all.found(this.all.get(id), m.who.find((x) => x !== id)) // whoever was on the way to the other need not go on
    if (m.done) m.done(real ? { how: m.how, said: m.said, whole: !!m.whole } : null)
  }
}
module.exports = { Meetings, HER }
