// Keeps Tokyo ready made (city.js) and hands it to the window (page/built.js). What is missing is made by a program beside this one, on the
// spare time of the processor: first the city as it is dressed today, then, one after the other, every other season and festival, so that
// picking one takes no longer than reading a file.
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const { spawn } = require('child_process')
const City = require('./city')

class CityStore {
  constructor (dir, say = () => {}) { this.dir = dir; this.say = say; this.job = null; this.failed = new Set(); this.where = () => '' }
  file (look) { return City.file(this.dir, look) }
  has (look) { return fs.existsSync(this.file('base')) && fs.existsSync(this.file(look)) }

  // every look there is by itself, today's first: [[look, pick], ...]
  looks () {
    const box = { document: {}, localStorage: { getItem: () => null } }; box.window = box; vm.createContext(box); vm.runInContext(fs.readFileSync(path.join(__dirname, 'page', 'season.js'), 'utf8'), box)
    const picks = [{}, ...box.Season.FESTS.map((fest) => ({ fest })), ...box.Season.SEASONS.map((season) => ({ season }))]; const all = new Map()
    for (const p of picks) { box.Season.set(p); if (!all.has(box.Season.look())) all.set(box.Season.look(), p) } return [...all]
  }

  // one at a time; what somebody waits for goes before what is only made in advance
  make (look, pick, hurry = true) {
    if (this.has(look)) return Promise.resolve(true)
    if (this.job) { if (this.job.look === look) return this.job.done; if (hurry && !this.job.hurry) { this.job.proc.kill() } return this.job.done.then(() => this.make(look, pick, hurry)) }
    const proc = spawn(process.execPath, ['--max-old-space-size=8000', path.join(__dirname, 'city.js'), this.dir, look, JSON.stringify(pick)], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, CITY_HANDS: hurry ? '' : '2' } })
    let why = ''; proc.stderr.on('data', (d) => { why += d }); const job = this.job = { look, hurry, proc }
    return (job.done = new Promise((resolve) => proc.on('close', (code) => { this.job = null; if (code) { this.failed.add(look); this.say(`city ${look}: ${why.slice(0, 400)}`) } resolve(this.has(look)) })))
  }

  // In advance. calm(): whether nobody is just coming in, or looking at something new
  async ahead (calm = () => true) {
    fs.mkdirSync(this.dir, { recursive: true }); const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms).unref() })
    for (const [look, pick] of this.looks()) { if (this.has(look)) continue; while (!this.over && (this.job || !calm())) await wait(3000); if (this.over) return; await this.make(look, pick, !this.has('base')); await wait(10000) }
  }

  close () { this.over = true; if (this.job) this.job.proc.kill() }

  serve (app, port) {
    app.get('/city/:what', (req, res) => {
      const look = String(req.query.look || ''); if (req.headers.host !== `127.0.0.1:${port}` || !/^[a-z-]{4,60}$/.test(look)) return res.status(400).end()
      let pick = {}; try { const p = JSON.parse(req.query.pick || '{}'); for (const k of ['season', 'fest']) if (/^[a-z]{1,20}$/.test(p[k] || '')) pick[k] = p[k] } catch { pick = {} }
      const send = async () => { // the piece that is asked for, read in one go: much faster than Express does it
        const [, from, to] = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range || '') || []; if (!to || to - from > 6.4e7) return res.status(400).end(); let f = null
        try {
          f = await fs.promises.open(this.file(look), 'r'); const { size } = await f.stat(); const n = Math.min(size, +to + 1) - from; if (n < 1) return res.status(416).end()
          const r = await f.read(Buffer.allocUnsafe(n), 0, n, +from); if (r.bytesRead !== n) return res.status(500).end()
          res.status(206).set({ 'Content-Type': 'application/octet-stream', 'Content-Length': n, 'Content-Range': `bytes ${from}-${+from + n - 1}/${size}`, 'Cache-Control': 'no-store' }); res.end(r.buffer)
        } catch { if (!res.headersSent) res.status(204).end() } finally { if (f) f.close() }
      }
      if (req.params.what === 'have') res.json({ made: City.made(), ready: this.has(look), tokyo: this.where() === 'tokyo' }); else if (req.params.what === 'make' && look !== 'base') this.make(look, pick).then(send); else send()
    })
  }
}
module.exports = { CityStore }
