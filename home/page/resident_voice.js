// The voice of the one who speaks to you (app/resident_voice.py makes it, piece by piece): from where they stand, softer further
// off, silent like everything else when Home is behind another window; the music steps back meanwhile (sound.js).
/* global Sound */
'use strict'
const ResidentVoice = (() => {
  const V = { who: null, began: () => {} }; let out = null; let side = null; let queue = Promise.resolve(); let n = -1; let ends = 0; let playing = []
  const bytes = (s) => { const b = atob(s); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer }
  V.stop = () => { for (const s of playing) try { s.stop() } catch {} playing = []; ends = 0; V.who = null }
  V.got = ({ id, n: of, wav }) => {
    const { ctx } = Sound; if (!ctx || of < n) return; if (Sound.resting) { V.began(id); return } if (of > n) { V.stop(); n = of }
    queue = queue.then(() => ctx.decodeAudioData(bytes(wav))).then((b) => {
      if (of !== n) return; if (!out) { out = ctx.createGain(); out.gain.value = 0; side = Sound.at({ x: 0, z: 0 }, ctx.destination); out.connect(side) }
      const s = ctx.createBufferSource(); s.buffer = b; s.connect(out); const at = Math.max(ctx.currentTime + 0.04, ends); s.start(at); if (!playing.length) setTimeout(() => { if (of === n) V.began(id) }, (at - ctx.currentTime) * 1000); ends = at + b.duration; playing.push(s); s.onended = () => { playing = playing.filter((q) => q !== s) }; V.who = id
    }).catch(() => {})
  }
  V.speaks = (id) => V.who === id && !!Sound.ctx && Sound.ctx.currentTime < ends
  V.on = () => !!V.who && V.speaks(V.who)
  V.tick = (far, at) => { if (!out) return; if (at) Sound.move(side, { x: at.x, y: at.y + 1.3, z: at.z }, true); if (V.who && !V.on()) V.who = null; const d = Math.max(0, far - 2); out.gain.setTargetAtTime(Sound.open() ? Math.min(1.6, (Sound.loud() / 60) ** 1.6) / (1 + (d / 3.5) ** 2) : 0, Sound.ctx.currentTime, 0.08) }
  return V
})()
window.ResidentVoice = ResidentVoice
