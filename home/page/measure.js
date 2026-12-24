// How large people are on each planet. The first planets were built round the block figure (1.6 m = 1.88 blocks); Tokyo is
// built smaller, doors of two blocks and storeys of one and a half, so everybody is smaller there: she, you, the passers-by and
// the drawn people. All that has to do with a person's size (eyes, steps, a hug) asks here. Used by the window and in node.
'use strict'
const Measure = (() => {
  const SIZE = { tokyo: 0.78 }
  const of = (key) => SIZE[key] || 1
  // one person's size, eased over while the whale carries them there
  function grow (who, key, dt) {
    const want = of(key); const was = who.size || want; const now = who.riding ? was + Math.max(-dt * 0.12, Math.min(dt * 0.12, want - was)) : want
    if (now !== who.size) who.group.scale.setScalar(who.size = now)
  }
  return { of, grow }
})()
if (typeof module !== 'undefined') module.exports = Measure; else window.Measure = Measure
