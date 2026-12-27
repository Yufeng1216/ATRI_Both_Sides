// The computer on the desk of your flat in the tower: while you sit before it, a small program (../app/screen_feed.py) shows the window what is on
// this computer's own screen. It is started when you sit down and ended when you get up; the page (page/computer.js) speaks to it directly, on this
// computer only, with a word that is new each time. No picture and no key comes by here.
'use strict'
const path = require('path'); const crypto = require('crypto'); const { spawn } = require('child_process')

class Computer {
  constructor (view, port) { this.view = view; this.port = port; this.proc = null }

  start () {
    if (this.proc) return
    const word = crypto.randomBytes(18).toString('hex')
    const proc = this.proc = spawn(process.env.ATRI_PYTHON || 'python', ['-X', 'utf8', path.join(__dirname, '..', 'app', 'screen_feed.py'), word, `http://127.0.0.1:${this.port}`, 'Home'], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let text = ''; proc.stdout.on('data', (d) => { text += d; const m = /\{"port": (\d+)\}/.exec(text); if (m && proc === this.proc) { text = ''; this.view.tell('computer', { port: Number(m[1]), word }) } })
    proc.stderr.on('data', (d) => console.error('computer', String(d).trim()))
    const over = () => { if (this.proc === proc) { this.proc = null; this.view.tell('computer', null) } }; proc.on('error', over); proc.on('exit', over)
  }

  stop () { const proc = this.proc; this.proc = null; if (proc) { this.view.tell('computer', null); setTimeout(() => proc.kill(), 1500) } } // (it goes by itself once the page has let go)
}
module.exports = { Computer }
