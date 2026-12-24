// Somebody stands beside one of them for a moment without a word: do they mind, nod, make room, or speak first? They are asked once
// in a while (app/home_residents.py: _notice), for one act and perhaps a few words; the look up itself needs no asking (page/resident_alive.js).
const Walk = require('./page/walk')
const Planet = require('./page/planet')

const NEAR = 3; const STAYS = 3500; const AGAIN = 5 * 60000
class Notice {
  constructor (all) { this.all = all; this.with = null }
  tick (now) {
    const { all } = this; const g = all.guest; if (!g.pos || g.inCab || all.talking) { this.with = null; return }
    const o = g.planet(); const by = all.all.filter((p) => p.key === o.key && p.state.kind === 'at' && all.free(p) && !all.meets.has(p.id)).map((p) => [Walk.apart(o, g.pos, all.where(p)), p]).filter(([d, p]) => d < NEAR && Math.abs(p.at.y - g.pos.y) < 1.8 && all.about(p, g.pos)).sort((a, b) => a[0] - b[0])[0]
    if (!by) { this.with = null; return } const p = by[1]; if (!this.with || this.with.p !== p) { this.with = { p, since: now, asked: false }; return }
    if (this.with.asked || now - this.with.since < STAYS || now - (p.noticed || 0) < AGAIN) return
    this.with.asked = true; p.noticed = now; all.ask(p, 'notice')
  }
  answer (p, c) { // { act, text }
    const { all } = this; const g = all.guest; if (!g.pos || g.planet().key !== p.key || all.talking || Walk.apart(Planet.get(p.key), g.pos, all.where(p)) > 6) return
    if (c.act) all.view.tell('resident_act', { id: p.id, act: c.act, you: true }); if (c.text) all.view.tell('resident_line', { id: p.id, text: String(c.text).slice(0, 80), you: true })
  }
}
module.exports = { Notice }
