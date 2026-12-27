// While the two of you talk, and for a while after the last word of either, she says nothing to herself: not what she had
// meant to say about the thing she is at, nor about the view. What she does goes on. app/features/home.py keeps to the same time.
// Nor does she think aloud all the time: some minutes lie between two such words, and while you lie asleep near her there are none.
const QUIET = 120000; const APART = [3 * 60000, 8 * 60000]

class Hush {
  constructor (line, asleep = () => false) { this.line = line; this.last = 0; this.next = 0; this.asleep = asleep } // line(): { mic, call }, whether a voice chat is open; asleep(): you sleep close by
  aloud (now = Date.now()) { if (this.on(now) || this.asleep() || now < this.next) return false; this.next = now + APART[0] + Math.random() * (APART[1] - APART[0]); return true } // whether she may say something to herself now
  talk (now = Date.now()) { this.last = now }
  on (now = Date.now()) { const l = this.line() || {}; if (l.call || l.mic) this.last = now; return now - this.last < QUIET }
}

module.exports = { Hush, QUIET }
