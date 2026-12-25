// The planets never see one another, not even as round discs: each has its sky to itself. Only on the way from one to another, aboard the
// bullet train or the whale bus: the one you leave stays itself and fades behind you, bit by bit with every block of the way, the other
// one comes out of the dark as itself when you are nearly there. While one fades, the picture is made twice, without it and with it, and
// the second is laid over the first (ink.js: veil); so no colour stands in for it and nothing on the way, the rails least of all, is painted over.
/* global Bullet, Ink, Planet, Sky, Worlds */
'use strict'
const Apart = (() => {
  const A = { way: null, dark: 0 }; const PAIR = ['tokyo', 'kyoto']; const share = {}; const hidden = {}; const LEAVE = [30, 125]; const COME = [150, 60]; const LONG = 2.6 // how far above its ground it begins to go, and is gone; begins to come, and is all there; at least so many seconds for all of it
  const much = (d, [a, b]) => { const t = Math.max(0, Math.min(1, (d - a) / (b - a))); return t * t * (3 - 2 * t) }
  let been = '' // which way it was; the furthest from the one, the nearest to the other so far: a way that winds does not make them come and go
  const far = { from: 0, to: 0 }
  A.pair = (key) => PAIR.includes(key); A.share = share
  // here: the planet one is on or nearest to; way: { from, to } while one is in the air between two of them; camera: where one looks from
  A.tick = (way, here, camera, dt) => {
    let half = null; A.way = way && way.from ? way : null
    const now = way ? way.from + '>' + way.to : ''; if (now !== been) { been = now; far.from = 0; far.to = Infinity } if (A.way) { far.from = Math.max(far.from, Bullet.above(way.from, camera)); far.to = Math.min(far.to, Bullet.above(way.to, camera)) } else if (way) far.to = Bullet.above(way.to, camera)
    A.dark = A.way && way.a ? much(Math.min(far.from, far.to), [45, 135]) : 0 // a: the whale (whale.js). Out there it is night, whatever the hour; the train has its own
    Planet.LIST.forEach(({ key }) => {
      const mine = way && (way.from === key || way.to === key); const was = share[key] ?? 0
      if (mine) { const to = Worlds.ready(key) ? (way.from === key ? 1 - much(far.from, LEAVE) : much(far.to, COME)) : 0; share[key] = Math.max(0, Math.min(1, was + Math.sign(to - was) * Math.min(dt / LONG, Math.abs(to - was)))) } else share[key] = !way && here === key ? 1 : 0
      hidden[key] = share[key] <= 0
      for (const m of Sky.about(key)) m.visible = mine ? share[key] > 0 : m.userData.key ? here === key && !way : !hidden[key] && m.visible // (its ground: worlds.js)
      if (way && share[key] > 0 && share[key] < 1) half = key
    })
    Ink.veil = half ? { share: share[half], things: [...Sky.about(half), ...Worlds.things(half)] } : null
  }
  A.hidden = (key) => !!hidden[key]
  return A
})()
window.Apart = Apart
