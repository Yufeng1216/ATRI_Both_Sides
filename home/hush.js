// While the two of you talk, and for a while after the last word of either, she says nothing to herself: not what she had
// meant to say about the thing she is at, nor about the view. What she does goes on. app/features/home.py keeps to the same time.
const QUIET = 120000

class Hush {
  constructor (line) { this.line = line; this.last = 0 } // line(): { mic, call }, whether a voice chat is open
  talk (now = Date.now()) { this.last = now }
  on (now = Date.now()) { const l = this.line() || {}; if (l.call || l.mic) this.last = now; return now - this.last < QUIET }
}

module.exports = { Hush, QUIET }
