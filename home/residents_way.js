// Ways for the residents (residents.js), found beside the program by guide_work.js, one after the other.
const path = require('path')
const { Worker } = require('worker_threads')

class Ways {
  constructor () { this.queue = []; this.busy = null; this.id = 0; this.worker = null }
  // from, to: { x, z } on planet key → the corners of the way ([[x, z], ...]), or null
  find (key, from, to) { return new Promise((resolve) => { this.queue.push({ key, from, to, resolve }); this._next() }) }
  _next () {
    if (this.busy || !this.queue.length) return
    if (!this.worker) {
      this.worker = new Worker(path.join(__dirname, 'guide_work.js')); this.worker.unref()
      this.worker.on('message', (r) => this._told(r)); this.worker.on('error', (e) => { console.log('residents_way', e); this.worker = null; this._done(null) })
    }
    const q = this.busy = this.queue.shift(); this.worker.postMessage({ id: ++this.id, aim: { key: q.key, x: q.to.x, z: q.to.z } })
  }
  _told (r) {
    if (r.id !== this.id || !this.busy) return
    if (r.ready) { this.worker.postMessage({ id: ++this.id, from: { ...this.busy.from, whole: true } }); return }
    this._done(r.way && r.way.out.length ? [[this.busy.from.x, this.busy.from.z], ...r.way.out] : null)
  }
  _done (out) { const q = this.busy; this.busy = null; if (q) q.resolve(out); this._next() }
  close () { if (this.worker) this.worker.terminate(); this.worker = null }
}
module.exports = { Ways }
