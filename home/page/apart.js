// Tokyo and Kyoto never see one another, not even as a round disc. Only aboard the bullet train: the city you leave stays itself and
// fades behind you, bit by bit with every block of the way, the other one comes out of the dark as itself when you are nearly there. While one fades, the picture is made twice,
// without it and with it, and the second is laid over the first (ink.js: veil); so no colour stands in for it and nothing on
// the way, the rails least of all, is painted over.
/* global Bullet, Ink, Planet, Sky, Worlds */
'use strict'
const Apart = (() => {
  const A = {}; const PAIR = ['tokyo', 'kyoto']; const share = { tokyo: 0, kyoto: 0 }; const hidden = {}; const LEAVE = [30, 125]; const COME = [150, 60]; const LONG = 2.6 // how far above its ground it begins to go, and is gone; begins to come, and is all there; at least so many seconds for all of it
  const much = (d, [a, b]) => { const t = Math.max(0, Math.min(1, (d - a) / (b - a))); return t * t * (3 - 2 * t) }
  A.pair = (key) => PAIR.includes(key); A.share = share
  // rail: aboard; here: the planet one is on or nearest to; camera: where one looks from
  A.tick = (rail, here, camera, dt, whale) => {
    for (const key of PAIR) {
      const i = Planet.LIST.findIndex((o) => o.key === key); const other = PAIR.find((k) => k !== key)
      if (rail) { const d = Bullet.above(key, camera); const to = Worlds.ready(key) ? (Bullet.from === key ? 1 - much(d, LEAVE) : much(d, COME)) : 0; share[key] = Math.max(0, Math.min(1, share[key] + Math.sign(to - share[key]) * Math.min(dt / LONG, Math.abs(to - share[key])))) } else share[key] = here === key ? 1 : 0
      hidden[key] = rail ? share[key] <= 0 : here === other || whale === other; if (rail || hidden[key]) { Ink.seen[i] = hidden[key] ? 0 : 1; Ink.others[i].w = 0 }
      for (const m of Sky.about(key)) m.visible = rail ? share[key] > 0 : m.userData.key ? here === key : !hidden[key] && m.visible // (its ground from afar: worlds.js)
    }
    const half = rail && PAIR.find((key) => share[key] > 0 && share[key] < 1); Ink.veil = half ? { share: share[half], things: [...Sky.about(half), ...Worlds.things(half)] } : null
  }
  A.hidden = (key) => !!hidden[key]
  return A
})()
window.Apart = Apart
