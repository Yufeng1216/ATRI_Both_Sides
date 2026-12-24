// What a resident has agreed on with you: a place and a moment of the real clock (app/home_residents.py keeps them). They set out in
// time, wait there, and it is kept when you two are really there; nobody comes: they go on with their day.
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const { places } = require('./places')
const EARLY = 10 * 60000; const WAIT = 25 * 60000; const THERE = 6

class Dates {
  constructor (residents, tell) { this.all = residents; this.tell = tell }
  set (c) { const p = this.all.get(c.id); if (p) p.dates = (Array.isArray(c.all) ? c.all : []).filter((d) => places(p.who.home.city).some((q) => q.id === d.place)) }

  // true: they are at it now, nothing else is thought of
  live (p, now) {
    const d = p.date || (p.dates || []).find((d) => now > d.due - EARLY && now < d.due + WAIT); if (!d) return false
    if (!p.date) { p.date = d; const place = places(p.who.home.city).find((q) => q.id === d.place); p.extra = null; this.all.leave(p); this.all.go(p, place, 60, false); return true }
    const g = this.all.guest; const near = !p.trip && g.pos && g.planet() === Planet.get(p.key) && Walk.apart(g.planet(), g.pos, this.all.where(p)) < THERE
    if (near && now > d.due - EARLY) { this._over(p, d, true); return true }
    if (now > d.due + WAIT) { this._over(p, d, false); return false }
    return true
  }

  _over (p, d, kept) {
    p.date = null; p.dates = p.dates.filter((x) => x !== d); if (!p.trip) p.until = Date.now() + (kept ? 10 * 60000 : 0)
    if (kept) this.all.greet(p); this.tell({ event: 'resident_date', id: p.id, n: d.n, kept })
  }
}
module.exports = { Dates }
