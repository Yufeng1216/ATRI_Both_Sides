// Serves the window (page/) and tells it what happens on the island. Only 127.0.0.1 is served,
// and only our own page may connect.
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')
const express = require('express')
const http = require('http')
const { Server } = require('socket.io')
const { maps } = require('./island')
const viewer = path.dirname(require.resolve('prismarine-viewer/package.json'))

const { of } = require('./page/planet')
const NPCS = require('./npcs.json')

const Doors = require('./page/doors')
const Models = require('./her_models')

class View {
  constructor (port, city = null) { // city: Tokyo ready made (city_store.js)
    this.port = port
    this.hour = 12; this.shift = 0
    this.pages = new Set()
    this.ready = false // she is there
    this.onPage = () => {} // (event, data, which page) from the page
    this.onCount = () => {}
    this.onBye = () => {} // a page goes of itself: closed, or beginning again
    const app = express()
    app.use(express.static(path.join(__dirname, 'page')))
    if (city) city.serve(app, port)
    app.post('/trouble', express.text({ type: '*/*', limit: '8kb' }), (req, res) => { if (req.headers.host === `127.0.0.1:${port}` && (req.headers.origin || `http://127.0.0.1:${port}`) === `http://127.0.0.1:${port}` && typeof req.body === 'string') process.stderr.write(`[page] ${new Date().toLocaleTimeString()} ${req.body.slice(0, 1500)}\n`); res.status(204).end() }) // page/revive.js
    app.post('/bye', (req, res) => { if (req.headers.host === `127.0.0.1:${port}` && (req.headers.origin || `http://127.0.0.1:${port}`) === `http://127.0.0.1:${port}`) this.onBye(); res.status(204).end() }) // page/revive.js
    app.get('/land.js', (req, res) => res.type('js').send(`window.LAND = ${JSON.stringify(maps())}`))
    for (const name of ['ground', 'sight']) { const file = path.join(__dirname, name + '.bin'); let since = 0; let all = null; app.get('/' + name, (req, res) => { const now = fs.statSync(file).mtimeMs; if (now !== since) { all = zlib.inflateSync(fs.readFileSync(file)); since = now } res.type('bin').set('Cache-Control', 'no-cache').send(all) }) } // page/walk.js, page/worlds.js
    app.get('/her.js', (req, res) => res.type('js').send(`window.HER = ${JSON.stringify(Models.told())}`)) // page/her_body.js
    app.get('/npcs.js', (req, res) => res.type('js').send(`const NPCS = ${JSON.stringify(Object.fromEntries(Object.entries(NPCS).map(([key, { planet, at, yaw, up }]) => [key, { planet, at, yaw, up }])))}`))
    app.use(express.static(path.join(viewer, 'public'), { maxAge: '7d' }))
    this.http = http.createServer(app)
    this.io = new Server(this.http, {
      maxHttpBufferSize: 4e5,
      allowRequest: (req, ok) => ok(null, req.headers.host === `127.0.0.1:${port}` &&
        (!req.headers.origin || req.headers.origin === `http://127.0.0.1:${port}`))
    })
    this.io.on('connection', (s) => (s.handshake.query.page ? this._page(s) : this._world(s)))
  }

  listen () {
    return new Promise((resolve, reject) => { this.http.on('error', reject); this.http.listen(this.port, '127.0.0.1', resolve) })
  }

  close () { this.io.close(); this.http.close() }

  _page (s) {
    this.paged = Date.now(); this.pages.add(s); this.onCount(this.pages.size)
    s.emit('hour', this.hour); s.emit('shift', this.shift); s.emit('doors', Doors.open); if (this.car && this.car()) s.emit('car', this.car())
    if (this.playing) s.emit('play', true)
    if (this.settings) s.emit('settings', this.settings)
    if (this.picture) s.emit('picture', this.picture)
    if (this.talking) s.emit('talk', this.talking)
    if (this.residents && this.residents()) s.emit('residents', this.residents())
    for (const kind of ['me', 'car', 'hit', 'use', 'act', 'pat', 'hug', 'chat', 'voice', 'call', 'seen', 'clock', 'guide', 'resident_begin', 'resident_said', 'resident_types', 'resident_bye', 'door', 'front', 'scene', 'setting']) s.on(kind, (d) => this.onPage(kind, d, s.id))
    s.on('disconnect', () => { this.pages.delete(s); this.onCount(this.pages.size) })
  }

  tell (event, data) {
    for (const s of this.pages) s.emit(event, data)
  }
  look (id, who = '') { for (const s of this.pages) { s.emit('look', id, who); return } } // one window is enough
  setHour (h) { this.hour = h; this.tell('hour', h) }
  play (on) { this.playing = on; this.tell('play', on) }

  // ----- the animals, in the form prismarine-viewer's own page expects. The blocks are never drawn (the ground and all on it are ours), so they are not sent -----
  show (bot) {
    this.bot = bot
    const world = (e, d) => this.io.sockets.sockets.forEach((s) => { if (s.up) s.emit(e, d) })
    const left = new Set() // animals at home, seen on where they were while she is on another planet
    bot.on('entitySpawn', (e) => { if (e.username === bot.username) return; for (const id of left) if (id !== e.id) world('entity', { id, delete: true }); left.clear(); world('entity', this._entity(e)) })
    bot.on('entityMoved', (e) => { if (e.username !== bot.username) world('entity', { id: e.id, pos: e.position, pitch: e.pitch, yaw: e.yaw }) })
    bot.on('entityGone', (e) => { if (bot.entity && of(bot.entity.position.x).key !== 'home' && of(e.position.x).key === 'home') left.add(e.id); else world('entity', { id: e.id, delete: true }) })
  }

  _entity (e) { return { id: e.id, name: e.name === 'item' ? undefined : e.name, pos: e.position, width: e.width || 0.25, height: e.height || 0.25 } }

  async _world (s) {
    while (!this.ready) { if (!s.connected) return; await new Promise((resolve) => setTimeout(resolve, 150)) } // the window opens before the world is up
    s.emit('version', this.bot.version); s.up = true
    for (const e of Object.values(this.bot.entities)) if (e !== this.bot.entity) s.emit('entity', this._entity(e))
  }
}

module.exports = { View }
