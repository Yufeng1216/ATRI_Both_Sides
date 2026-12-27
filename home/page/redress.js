// Another season or festival while you stand in the street: nobody leaves, nothing begins again. The city keeps its houses; only what goes
// by the time of the year (shapes.js: layered) comes from the disk (built.js), and is on the card already before it is shown, while the old
// one still hangs. Then the picture fades for a moment, and it is the other season. The old one is given back to the card at once.
/* global Built, Season, Shapes, Sky, Weather, WeatherShow, Worlds */
'use strict'
const Redress = (() => {
  const R = { busy: false, count: 0 }; let now = null; let tell = () => {}; let cover = null; let word = () => {}
  R.start = (say, show) => { tell = say; word = show } // tell(): what is picked, to the world outside the window; show(text): a word on the screen (home.js)
  const city = () => { const s = Worlds.there('tokyo'); return s && s.dress ? s : null }
  // pick: { season, fest } as in season.js
  R.pick = (pick) => {
    Season.choose(pick); Season.set(pick); Weather.month = Season.month; tell(); if (now) drop(now); now = null; R.busy = false
    const s = city(); if (!s) return; if (!Worlds.whole('tokyo')) s.mixed = true; if (Season.look() === shown(s) && !s.mixed) { WeatherShow.fresh(); return }
    s.layered(); const next = new Shapes.Scene('tokyo'); next.mark = s.dress.mark; const mine = now = { s, next, warm: null, there: false, t: performance.now() }; R.busy = true // what is still being put up goes into the new layer from here on
    word('正在换上' + (Season.FEST[Season.fest] || Season.TITLE[Season.now]) + '的样子…')
    Built.look(next, Season.look(), next.mark).then((ok) => { if (now !== mine) return drop(mine); if (ok) mine.there = true; else location.reload() })
  }
  const first = Season.look(); const shown = (s) => s.hung || first
  const free = (m) => { if (m.geometry) m.geometry.dispose(); for (const q of [].concat(m.material || [])) if (q.map) { q.map.dispose(); q.dispose() } }
  const drop = ({ next, warm }) => { if (warm) warm.close(); for (const g of [next.root, next.small]) for (const m of g.children.slice()) if (m !== next.small) { g.remove(m); free(m) } }
  function hang ({ s, next }) { // the old things down, the new ones up
    for (const [to, from] of [[s.root, next.root], [s.small, next.small]]) {
      for (const m of to.children.slice()) if (m.userData.wear && m.userData.wear !== next.mark) { to.remove(m); free(m) }
      for (const m of from.children.slice()) if (m !== next.small) { m.userData.laid = false; to.add(m) }
    }
    s.mixed = false; s.hung = Season.look(); WeatherShow.fresh(); R.count++; R.took = (performance.now() - now.t) / 1000
  }
  const veil = () => { if (cover) return cover; cover = document.createElement('div'); cover.style.cssText = 'position:fixed;inset:0;opacity:0;transition:opacity .32s ease;pointer-events:none;z-index:4'; document.body.appendChild(cover); return cover }
  // every frame, from worlds.js; a few milliseconds of it, the rest between the frames
  R.tick = (camera, renderer) => {
    if (!now || now.fades) return; const { s, next } = now; if (city() !== s) { drop(now); now = null; R.busy = false; return } // the city is gone, and comes back in the new dress
    if (!now.there) return; if (!now.warm) { now.warm = Worlds.prepare(next, renderer, camera) }
    if (!now.warm.work(window.Vr && Vr.on ? 2.5 : 9, false, !(window.Vr && Vr.on))) return
    now.warm.close(); now.warm = null; const mine = now; mine.fades = true; const el = veil(); el.style.background = Sky.night > 0.5 ? '#0d1024' : '#fff'; void el.offsetWidth; el.style.opacity = 1
    setTimeout(() => { if (now === mine) { if (window.Vr && Vr.on) Vr.dark(1); hang(mine); now = null; R.busy = false } requestAnimationFrame(() => { el.style.opacity = 0 }) }, 360)
  }
  return R
})()
window.Redress = Redress
