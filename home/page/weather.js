// The weather over Tokyo. Nobody sends it round: it is reckoned out from the clock, three hours at a time, so that the window, the
// people in it and what ATRI says about it all agree. Rain leaves the streets wet for an hour, snow stays for some.
// at(ms) → { kind: clear | cloud | rain | snow, fall: how hard it comes down, cloud, wet, white: 0..1 }. Used by the window and by node.
'use strict'
const Weather = (() => {
  const W = {}
  const HOUR = 36e5; const LONG = 3 * HOUR; const { max, min } = Math
  const dice = (n, k) => { let h = Math.imul(n ^ (k * 0x9e3779b1), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296 }
  // of a hundred stretches of three hours, how many are wet, month by month (June and September most), and how many of those are white
  const WET = [18, 20, 26, 26, 25, 36, 28, 24, 36, 30, 22, 18]; const SNOW = [80, 80, 20, 0, 0, 0, 0, 0, 0, 0, 0, 75]
  const zone = (ms) => new Date(ms).getTimezoneOffset() * 6e4
  function block (n) { // the weather of one stretch
    const start = n * LONG; const d = new Date(start + zone(start)); const m = W.month === null ? d.getMonth() : W.month; const eve = d.getMonth() === 11 && m === 11 && d.getDate() === 24 && d.getHours() >= 18 // it always snows on the evening of the 24th
    // what comes, comes for a while: a stretch may take after the one before it
    const own = dice(dice(n, 3) < 0.35 ? n - 1 : n, 1) * 100; if (eve || own < WET[m]) return { kind: eve || dice(n >> 2, 2) * 100 < SNOW[m] ? 'snow' : 'rain', fall: eve ? 0.75 : 0.45 + 0.55 * dice(n, 4), cloud: 1 }
    return own < WET[m] + 22 ? { kind: 'cloud', fall: 0, cloud: 0.7 } : { kind: 'clear', fall: 0, cloud: 0 }
  }
  const soft = (k) => { k = max(0, min(1, k)); return k * k * (3 - 2 * k) }
  W.month = typeof window !== 'undefined' && window.Season ? window.Season.month : null // you look at another season: it brings its weather (season.js; node is told by the window, main.js)
  W.fixed = null // set by hand, for a picture
  W.at = (ms = Date.now()) => {
    if (W.fixed) return { kind: 'clear', fall: 0, cloud: 0, wet: 0, white: 0, ...W.fixed }
    const t = ms - zone(ms); const n = Math.floor(t / LONG); const into = t - n * LONG; const b = block(n); const was = block(n - 1); const next = block(n + 1); const EDGE = 12 * 6e4
    const come = was.kind === b.kind ? 1 : soft(into / EDGE); const go = next.kind === b.kind ? 1 : soft((LONG - into) / EDGE); const fall = b.fall * min(come, go)
    const cloud = into < EDGE ? was.cloud + (b.cloud - was.cloud) * soft(into / EDGE) : b.cloud
    const h = into / HOUR; const wet = b.kind === 'rain' ? soft(come * 1.5) : was.kind === 'rain' ? 1 - soft(h) : was.kind === 'snow' && b.kind !== 'snow' ? 0.5 * (1 - soft(h / 3)) : 0
    const white = b.kind === 'snow' ? (was.kind === 'snow' ? 1 : soft(0.25 + h / 1.2) * min(1, 0.2 + come)) : was.kind === 'snow' ? 1 - soft(h / (b.kind === 'rain' ? 0.7 : 3)) : 0
    return { kind: fall > 0.02 ? b.kind : b.cloud > 0.5 ? 'cloud' : 'clear', fall, cloud, wet, white }
  }
  // in words, for whoever cannot look out of the window
  W.told = (w = W.at()) => w.kind === 'rain' ? (w.fall > 0.7 ? '下着大雨' : '下着小雨') : w.kind === 'snow' ? (w.fall > 0.7 ? '下着大雪，地上积白了' : '下着雪') : w.white > 0.3 ? '雪停了，还积着雪' : w.wet > 0.3 ? '雨刚停，地还湿着' : w.kind === 'cloud' ? '多云' : '晴'
  return W
})()
if (typeof module !== 'undefined') module.exports = Weather; else window.Weather = Weather
