// The little Minecraft server her island lives in: only on this computer (127.0.0.1), its own
// folder (data/home/server), nothing to do with your own saves.
const fs = require('fs')
const net = require('net')
const path = require('path')
const { spawn } = require('child_process')
const { commands } = require('./island')
const { LIST } = require('./page/planet')
const { ANIMALS } = require('./planets')

const PORT = Number(process.env.HOME_PORT) || 25599
const ISLAND = 29 // raise it to have the island built again over the old one

const PROPERTIES = {
  'server-ip': '127.0.0.1', 'server-port': PORT, 'online-mode': false, 'enforce-secure-profile': false,
  'level-type': 'minecraft:flat', 'generate-structures': false,
  'generator-settings': '{"layers":[],"biome":"minecraft:lukewarm_ocean","structure_overrides":[]}',
  'view-distance': 6, 'simulation-distance': 5, 'spawn-monsters': false, 'spawn-animals': true, 'spawn-npcs': false,
  difficulty: 'peaceful', gamemode: 'survival', 'spawn-protection': 0, 'max-players': 4, motd: 'ATRI', 'sync-chunk-writes': false
}
const BORDER = { x: 896, wide: 4000 } // round all the planets (page/planet.js)
const RULES = { doDaylightCycle: false, doWeatherCycle: false, playersSleepingPercentage: 101, randomTickSpeed: 12,
  doMobSpawning: false, keepInventory: true, mobGriefing: false, doFireTick: false, commandBlockOutput: false,
  spawnRadius: 0, announceAdvancements: false, sendCommandFeedback: false, maxCommandChainLength: 65536, disableElytraMovementCheck: true }

class Server {
  constructor (dir, java, log) {
    this.dir = dir; this.java = java; this.log = log
    this.pidFile = path.join(dir, 'server.pid')
    this.doneFile = path.join(dir, 'island.txt')
    this.waiting = []
  }

  // A server left over from a crash holds the world: end it. Only the one we started ourselves.
  async clearLeftover () {
    const busy = await new Promise((resolve) => {
      const s = net.connect(PORT, '127.0.0.1', () => { s.destroy(); resolve(true) })
      s.on('error', () => resolve(false))
    })
    if (!busy) return
    if (!fs.existsSync(this.pidFile)) throw new Error(`port ${PORT} is used by another program`)
    try { process.kill(Number(fs.readFileSync(this.pidFile, 'utf8'))) } catch (e) {}
    await new Promise((resolve) => setTimeout(resolve, 1500))
  }

  async start () {
    await this.clearLeftover()
    const esc = (v) => String(v).replace(/([:=])/g, '\\$1')
    fs.writeFileSync(path.join(this.dir, 'server.properties'), Object.entries(PROPERTIES).map(([k, v]) => `${k}=${esc(v)}`).join('\n') + '\n')
    this.proc = spawn(this.java, ['-Xms256M', '-Xmx1G', '-XX:+UseSerialGC', '-XX:TieredStopAtLevel=1', '-Dlog4j2.formatMsgNoLookups=true',
      '-jar', 'server.jar', 'nogui'], { cwd: this.dir, windowsHide: true })
    this.proc.stderr.on('data', () => {})
    this.proc.stdin.on('error', () => {})
    let rest = ''
    this.proc.stdout.on('data', (d) => {
      const lines = (rest + d).split(/\r?\n/); rest = lines.pop()
      for (const line of lines) this.waiting = this.waiting.filter(([re, ok]) => !(re.test(line) && (ok(line), true)))
    })
    const failed = new Promise((resolve, reject) => {
      this.proc.on('error', reject)
      this.proc.on('exit', (code) => { this.gone = true; reject(new Error(`server ended (${code})`)) })
    })
    failed.catch(() => {})
    if (this.proc.pid) fs.writeFileSync(this.pidFile, String(this.proc.pid))
    await Promise.race([this.line(/Done \(/), failed])
    this.run(`worldborder center ${BORDER.x} 0`, `worldborder set ${BORDER.wide}`) // round all the planets: outside it one is choked and wakes up at home
    await this.build()
  }

  line (re) { return new Promise((resolve) => this.waiting.push([re, resolve])) }
  run (...cmds) { if (!this.gone) this.proc.stdin.write(cmds.join('\n') + '\n') }

  async build () {
    const done = fs.existsSync(this.doneFile) && Number(fs.readFileSync(this.doneFile, 'utf8')) === ISLAND
    if (done) return
    this.log('building the island')
    this.run(...Object.entries(RULES).map(([k, v]) => `gamerule ${k} ${v}`), 'setworldspawn 2 64 6', 'weather clear', 'time set 6000')
    await this.load()
    const built = this.line(/\[Server\] island built|island built/)
    this.run(...commands(), 'kill @e[type=item]',
      ...[[-12, -2], [-11, -2], [-13, -2]].map(([x, z], i) => `summon rabbit ${x} 64 ${z} {PersistenceRequired:1b,RabbitType:${[1, 0, 5][i]}}`),
      'summon cat 6 64 0 {PersistenceRequired:1b,variant:"minecraft:white"}', ...ANIMALS,
      'forceload remove all', 'save-all', 'say island built')
    await built
    fs.writeFileSync(this.doneFile, String(ISLAND))
  }

  // All the ground the planets lie on, piece by piece (one command takes 256 chunks at most), and wait until it is really there.
  async load () {
    const pieces = LIST.flatMap(({ mid, r }) => {
      const f = Math.ceil(r * Math.PI) + 5; const cut = (m) => { const out = []; for (let a = m - f; a <= m + f; a += 128) out.push([a, Math.min(a + 127, m + f)]); return out }
      return cut(mid[0]).flatMap(([x, x2]) => cut(mid[1]).map(([z, z2]) => [x, z, x2, z2]))
    })
    this.run(...pieces.map((p) => 'forceload add ' + p.join(' ')))
    const there = pieces.flatMap(([x, z, x2, z2]) => [[x, z], [x2, z], [x, z2], [x2, z2], [(x + x2) >> 1, (z + z2) >> 1]])
    for (let tries = 0; ; tries++) { // a command about a piece that is not there yet says nothing
      let n = 0; const all = new Promise((resolve) => { const count = () => this.line(/ground there/).then(() => { if (++n === there.length) resolve(true); else count() }); count() })
      this.run(...there.map(([x, z]) => `execute unless block ${x} 200 ${z} minecraft:bedrock run say ground there`)); this.run('say asked')
      if (await Promise.race([all, new Promise((resolve) => setTimeout(resolve, 2000))])) return
      if (tries > 40) throw new Error('the ground does not load')
    }
  }

  async stop () {
    if (!this.proc || this.gone) return
    const ended = new Promise((resolve) => this.proc.on('exit', resolve))
    this.run('stop')
    await Promise.race([ended, new Promise((resolve) => setTimeout(resolve, 12000))])
    if (!this.gone) this.proc.kill()
    try { fs.unlinkSync(this.pidFile) } catch (e) {}
  }
}

module.exports = { Server, PORT, BORDER }
