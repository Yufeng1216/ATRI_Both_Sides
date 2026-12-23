// The whale bus. There is one whale: she, you, or both of you are on it; whoever comes next waits until it is free.
// page/whale.js shows the flight, the times here are as long as it flies.
const { sleep } = require('./sleep')

class Bus {
  constructor (view) { this.view = view; this.busy = false }
  // from, to: planets (page/planet.js); her, you: who is on it; up(): they have left the ground
  async fly (from, to, { her = false, you = false }, up) {
    if (this.busy) return false
    this.busy = true
    try { this.view.tell('fly', { from: from.key, to: to.key, her, you }); await sleep(3600); up(); await sleep(14600) } finally { this.busy = false }
    return true
  }
}

module.exports = { Bus }
