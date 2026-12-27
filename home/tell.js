// What the world tells the desktop, one line of JSON each. On Windows whoever writes into a pipe stands still as long as the other
// side does not read; were that the world's own thread, nothing in Home would move any more. So a thread of its own writes, and it alone waits.
const { Worker, isMainThread, parentPort } = require('worker_threads')

if (isMainThread) {
  const writer = new Worker(__filename); writer.unref(); writer.on('error', () => {}) // ATRI is gone already
  module.exports = { tell: (o) => writer.postMessage(JSON.stringify(o) + '\n') }
} else {
  const fs = require('fs')
  parentPort.on('message', (line) => { // whole lines, whatever the pipe takes at a time
    const all = Buffer.from(line); let from = 0
    while (from < all.length) { try { from += fs.writeSync(1, all, from) } catch (e) { if (e.code !== 'EAGAIN') process.exit(0) } }
  })
}
