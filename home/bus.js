// The whale bus. There is one whale, with room for two: she, you, both of you, or one or two residents (residents_whale.js) are on it; whoever comes next waits until it is free.
// page/whale.js shows the flight, the times here are as long as it flies.
const { sleep } = require('./sleep')
const AIR = 24600 // ms from leaving the ground till everybody is down at the other stop

class Bus {
  constructor (view) { this.view = view; this.busy = false }
  // from, to: planets (page/planet.js); her, you, who (residents): who is on it; up(): they have left the ground
  async fly (from, to, { her = false, you = false, who = [] }, up) {
    if (this.busy) return false
    this.busy = true
    try { this.view.tell('fly', { from: from.key, to: to.key, her, you, who }); await sleep(3600); up(); await sleep(AIR) } finally { this.busy = false }
    return true
  }
}

module.exports = { Bus, AIR }
