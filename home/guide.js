// Shows you the way to a place picked on the map: asks guide_work.js, which runs beside the program, and tells the
// window the next stretch as you walk (page/guide.js draws it on the ground). It is over when you are there.
const path = require('path')
const { Worker } = require('worker_threads')
const Planet = require('./page/planet')
const Walk = require('./page/walk')

const THERE = 2.6 // blocks: as good as arrived
const OFTEN = 250 // ms between two looks at where you are

class Guide {
  constructor (view, guest) { this.view = view; this.guest = guest; this.goal = null; this.id = 0; this.worker = null }

  // what the page asks for: { name, x, z } on the planet you are on, or null for never mind
  pick (d) {
    clearInterval(this.timer); this.goal = null; this.ready = this.busy = false; this.last = null
    const p = this.guest.pos; if (!d || !p || !Number.isFinite(d.x) || !Number.isFinite(d.z)) { this.view.tell('guide', null); return }
    const o = Planet.of(p.x); this.goal = { key: o.key, x: d.x, z: d.z, name: String(d.name || '').slice(0, 30) }
    if (Planet.of(d.x).key !== o.key) { this.pick(null); return }
    this.ask({ aim: this.goal }); this.timer = setInterval(() => this.look(), OFTEN); this.timer.unref()
  }

  ask (m) {
    if (!this.worker) {
      this.worker = new Worker(path.join(__dirname, 'guide_work.js')); this.worker.unref()
      this.worker.on('message', (r) => this.told(r)); this.worker.on('error', (e) => { console.log('guide', e); this.worker = null; this.pick(null) })
    }
    this.busy = true; this.worker.postMessage({ ...m, id: ++this.id })
  }

  look () {
    const p = this.guest.pos; if (!p || Planet.of(p.x).key !== this.goal.key) { this.pick(null); return }
    if (this.busy || !this.ready || (this.last && Walk.apart(Planet.get(this.goal.key), this.last, p) < 0.5)) return
    this.last = { x: p.x, z: p.z }; this.ask({ from: this.last })
  }

  told (r) {
    if (r.id !== this.id || !this.goal) return; this.busy = false
    if ('ready' in r) { this.ready = r.ready; if (!r.ready) this.pick(null); return }
    if (!r.way) return // on a roof, in a cabin: the last stretch stays
    if (r.way.long < THERE) { this.view.tell('guide', { there: this.goal.name }); clearInterval(this.timer); this.goal = null; return }
    this.view.tell('guide', { ...this.goal, long: Math.round(r.way.long), out: r.way.out.map((q) => q.map((v) => +v.toFixed(2))) })
  }

  close () { clearInterval(this.timer); if (this.worker) this.worker.terminate() }
}

module.exports = { Guide }
