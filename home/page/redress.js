// Another season or festival while you stand in the street: nobody leaves, nothing begins again. The city keeps its houses; only what goes
// by the time of the year (shapes.js: layered) comes from the disk (built.js), and is on the card already before it is shown, while the old
// one still hangs. It goes in two parts: first all one can see from where you stand, then the rest of the city, which nobody sees change.
// The last picture of the old season lies over the new one and melts away. Nothing is ever covered up, so nothing can stay covered: if a
// change goes wrong, the page says so (revive.js) and begins again. The old things are given back to the card at once.
/* global Built, Revive, Season, Shapes, Sky, Weather, WeatherShow, Worlds */
'use strict'
const Redress = (() => {
  const R = { busy: false, count: 0 }; let now = null; let tell = () => {}; let cover = null; let word = () => {}
  R.start = (say, show) => { tell = say; word = show } // tell(): what is picked, to the world outside the window; show(text): a word on the screen (home.js)
  const city = () => { const s = Worlds.there('tokyo'); return s && s.dress ? s : null }
  // pick: { season, fest } as in season.js
  R.pick = (pick) => {
    Season.choose(pick); Season.set(pick); Weather.month = Season.month; tell(); if (now) drop(now); now = null; R.busy = false
    const s = city(); if (!s) return; if (!Worlds.whole('tokyo')) { s.mixed = true; for (const [f, mark] of s.files || []) if (mark) f.meshes = f.signs = [] } // what is still to come of the old one need not
    if (Season.look() === shown(s) && !s.mixed) { WeatherShow.fresh(); return }
    s.layered(); const mark = s.dress.mark; const scene = () => { const next = new Shapes.Scene('tokyo'); next.mark = mark; return next } // what is still being put up goes into the new layer from here on
    const mine = now = { s, mark, parts: [scene(), scene()], close: null, warm: null, there: false, t: performance.now() }; R.busy = true
    thin(mine, Built.close(s)); word('正在换上' + (Season.FEST[Season.fest] || Season.TITLE[Season.now]) + '的样子')
    Built.look(mine.parts, Season.look(), mark, () => (mine.close = Built.close(s))).then((ok) => { if (now !== mine) return drop(mine); if (ok) mine.there = true; else again('nothing to put on') })
  }
  const again = (why) => { Revive.tell('festival: ' + why); location.reload() }
  const first = Season.look(); const shown = (s) => s.hung || first
  const free = (m) => { if (m.geometry) m.geometry.dispose(); for (const q of [].concat(m.material || [])) if (q.map) { q.map.dispose(); q.dispose() } }
  const drop = ({ parts, warm }) => { if (warm) warm.close(); for (const next of parts) for (const g of [next.root, next.small]) for (const m of g.children.slice()) if (m !== next.small) { g.remove(m); free(m) } }
  // What hangs where nobody sees it goes before anything new comes: a festival is up to a quarter of a gigabyte, and both of them at once were
  // too much for a computer with little memory left (the window died)
  const thin = ({ s, mark }, close) => { for (const to of [s.root, s.small]) for (const m of to.children.slice()) if (m.userData.wear && m.userData.wear !== mark && m.userData.lies && !close([...m.userData.lies[0].toArray(), m.userData.lies[1]])) { to.remove(m); free(m) } }
  // The old things down, the new ones up: with the first part only what is close by; boards hang all over the city on the same sheets, they go at once
  function hang ({ s, mark, parts, close }) {
    const next = parts.shift(); const last = !parts.length
    for (const [to, from] of [[s.root, next.root], [s.small, next.small]]) {
      for (const m of to.children.slice()) if (m.userData.wear && m.userData.wear !== mark && (last || !m.userData.lies || close([...m.userData.lies[0].toArray(), m.userData.lies[1]]))) { to.remove(m); free(m) }
      for (const m of from.children.slice()) if (m !== next.small) { m.userData.laid = false; to.add(m) }
    }
    if (last) { s.mixed = false; s.hung = Season.look() } else WeatherShow.fresh()
  }
  // The picture as it is, laid over the window, melts away. It has to be taken before the browser shows it: the card keeps none
  function melt (from) {
    if (!cover) { cover = document.createElement('canvas'); cover.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;z-index:4'; document.body.appendChild(cover) }
    cover.width = from.width; cover.height = from.height; cover.getContext('2d').drawImage(from, 0, 0); const gone = cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-in-out' }); gone.onfinish = gone.oncancel = () => { cover.width = cover.height = 1 }
  }
  // every frame, from worlds.js; a few milliseconds of it, the rest between the frames
  R.tick = (camera, renderer) => {
    if (!now || now.fades) return; const { s, parts } = now; if (city() !== s) { drop(now); now = null; R.busy = false; return } // the city is gone, and comes back in the new dress
    if (!now.there) return; if (!now.warm) { now.warm = Worlds.prepare(parts[0], renderer, camera) }
    if (!now.warm.work(window.Vr && Vr.on ? 2.5 : parts.length > 1 ? 9 : 5, false, !(window.Vr && Vr.on))) return
    now.warm.close(); now.warm = null; const mine = now; mine.fades = true; const near = parts.length > 1
    queueMicrotask(() => { // this picture has been drawn, and is not shown yet
      if (now !== mine) return
      try {
        if (near) { if (window.Vr && Vr.on) Vr.dark(1); else melt(renderer.domElement) } hang(mine); mine.fades = false
        if (near) R.near = (performance.now() - mine.t) / 1000; else { now = null; R.busy = false; R.count++; R.took = (performance.now() - mine.t) / 1000 }
      } catch (e) { now = null; R.busy = false; again(e.stack || e) }
    })
  }
  return R
})()
window.Redress = Redress
