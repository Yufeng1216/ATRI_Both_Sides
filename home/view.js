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

const { LIST, of } = require('./page/planet')
const NPCS = require('./npcs.json')

// prismarine-viewer takes every block with "air" in its name for air, stairs included; and
// barriers, which stand where our own shapes are, must not throw the shade of a block.
let patched = null
function worker () {
  patched = patched || fs.readFileSync(path.join(viewer, 'public/worker.js'), 'utf8').replace(/\.name\.includes\("air"\)/g, '.name.match(/(^|_)air$/)')
    .replace('}(e.shapes),this.blockCache', '}(e.shapes)&&"barrier"!==e.name,this.blockCache')
  return patched
}

class View {
  constructor (port) {
    this.port = port
    this.hour = 12
    this.pages = new Set()
    this.ready = false // she is there
    this.onPage = () => {} // (event, data, which page) from the page
    this.onCount = () => {}
    const app = express()
    app.use(express.static(path.join(__dirname, 'page')))
    app.get('/land.js', (req, res) => res.type('js').send(`window.LAND = ${JSON.stringify(maps())}`))
    app.get('/ground', (req, res) => { res.type('bin').set('Cache-Control', 'no-cache').send(zlib.inflateSync(fs.readFileSync(path.join(__dirname, 'ground.bin')))) }) // page/walk.js
    app.get('/npcs.js', (req, res) => res.type('js').send(`const NPCS = ${JSON.stringify(Object.fromEntries(Object.entries(NPCS).map(([key, { planet, at }]) => [key, { planet, at }])))}`))
    app.get('/worker.js', (req, res) => { res.type('js').set('Cache-Control', 'no-cache').send(worker()) })
    app.use(express.static(path.join(viewer, 'public'), { maxAge: '7d' }))
    this.http = http.createServer(app)
    this.io = new Server(this.http, {
      maxHttpBufferSize: 1e5,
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
    this.pages.add(s); this.onCount(this.pages.size)
    s.emit('hour', this.hour)
    if (this.playing) s.emit('play', true)
    if (this.picture) s.emit('picture', this.picture)
    if (this.talking) s.emit('talk', this.talking)
    for (const kind of ['me', 'hit', 'use', 'act', 'chat', 'voice', 'call']) s.on(kind, (d) => this.onPage(kind, d, s.id))
    s.on('disconnect', () => { this.pages.delete(s); this.onCount(this.pages.size) })
  }

  tell (event, data) {
    for (const s of this.pages) s.emit(event, data)
  }
  setHour (h) { this.hour = h; this.tell('hour', h) }
  play (on) { this.playing = on; this.tell('play', on) }

  // ----- blocks and animals, in the form prismarine-viewer's own page expects -----
  show (bot) {
    this.bot = bot
    const near = (p) => p.z >= -48 && p.z <= 48 && LIST.some((o) => Math.abs(p.x - o.mid[0]) <= 64)
    const world = (e, d) => this.io.sockets.sockets.forEach((s) => { if (s.up) s.emit(e, d) })
    bot.on('chunkColumnLoad', (p) => { if (near(p)) this._chunk(p, world) })
    bot.on('blockUpdate', (before, now) => { if (now) world('blockUpdate', { pos: before ? before.position : now.position, stateId: now.stateId }) })
    const left = new Set() // animals at home, seen on where they were while she is on another planet
    bot.on('entitySpawn', (e) => { if (e.username === bot.username) return; for (const id of left) if (id !== e.id) world('entity', { id, delete: true }); left.clear(); world('entity', this._entity(e)) })
    bot.on('entityMoved', (e) => { if (e.username !== bot.username) world('entity', { id: e.id, pos: e.position, pitch: e.pitch, yaw: e.yaw }) })
    bot.on('entityGone', (e) => { if (bot.entity && of(bot.entity.position.x).key !== 'home' && of(e.position.x).key === 'home') left.add(e.id); else world('entity', { id: e.id, delete: true }) })
  }

  _entity (e) { return { id: e.id, name: e.name === 'item' ? undefined : e.name, pos: e.position, width: e.width || 0.25, height: e.height || 0.25 } }
  _chunk (p, emit) {
    const column = this.bot.world.getColumnAt(p)
    if (column) emit('loadChunk', { x: p.x, z: p.z, chunk: column.toJson() })
  }

  async _world (s) {
    while (!this.ready) { if (!s.connected) return; await new Promise((resolve) => setTimeout(resolve, 150)) } // the window opens before the world is up
    s.emit('version', this.bot.version); s.up = true
    const { Vec3 } = require('vec3')
    const all = []
    const mid = Math.round(of(this.bot.entity ? this.bot.entity.position.x : 0).mid[0] / 16) * 16
    for (let x = -48; x <= 48; x += 16) for (let z = -32; z <= 32; z += 16) all.push(new Vec3(mid + x, 0, z))
    all.sort((a, b) => Math.hypot(a.x - mid, a.z) - Math.hypot(b.x - mid, b.z))
    for (const p of all) { this._chunk(p, (e, d) => s.emit(e, d)); await new Promise((resolve) => setImmediate(resolve)) }
    for (const e of Object.values(this.bot.entities)) if (e !== this.bot.entity) s.emit('entity', this._entity(e))
  }
}

module.exports = { View }
