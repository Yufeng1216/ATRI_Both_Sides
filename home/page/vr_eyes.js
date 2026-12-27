// Looking at one another, with a headset on. Whoever you look in the face looks back at you, at your real eyes, wherever your head is; and a nod or a
// shake of your head is an answer when somebody has just asked you something. One way for ATRI and everybody who lives here; what differs between
// them (how long one holds a look, how shy) is said where it always was (manner.js). Nobody is asked anything for it: a nod before a question counts
// as the reply you would have typed, and one that answers nothing is only nodded back.
/* global THREE, Planet, Walk, Residents, Talk, Gestures, ResidentAlive, Vr */
'use strict'
window.VrEyes = (() => {
  const E = { place: null, met: '' } // place: where your eyes are, on the map; met: whom you look at ('her' or a resident)
  const v = new THREE.Vector3(); const to = new THREE.Vector3(); const way = new THREE.Vector3(); const SEES = 6.5; const RIGHT = Math.cos(13 * Math.PI / 180)
  const ASKS = /[?？][」』”"）)\s…~～]*$|(吗|呢|好不好|要不要|对不对|是不是|可以么)[。！!…~～]*$/

  // how high they have to look to meet your eyes (more: up). high: of their own eyes
  E.up = (who, far) => { who.head.getWorldPosition(v); return Math.max(-0.45, Math.min(0.45, Math.atan2(E.place.y - v.y - 0.12, Math.max(0.5, far)))) }

  // ----- whom you look at -----
  const all = () => { const l = []; const her = window.homePeople && window.homePeople[0]; if (her && her.placed && !her.riding && !/sleep|hug|patted/.test(her.pose)) l.push(['her', her]); for (const p of Object.values(Residents.all)) if (p.who && p.who.placed && p.who.group.visible && !/sleep/.test(p.who.pose || '')) l.push([p.id, p.who]); return l }
  let since = 0
  function look (now, eye, turn) {
    way.set(0, 0, -1).applyQuaternion(turn); let best = ''; let most = RIGHT
    for (const [id, who] of all()) { if (!who.head) continue; who.head.getWorldPosition(to); to.y += 0.1; Planet.bend(to).sub(eye); const far = to.length(); if (far > SEES || far < 0.2) continue; const k = to.dot(way) / far; const near = Math.min(0.06, 0.05 / far); if (k + near > most) { most = k + near; best = id } }
    if (best !== E.met) { E.met = best; since = now } const long = now - since > 280; const her = window.homePeople && window.homePeople[0]; if (her && her.sees) her.sees.met = long && best === 'her'
    if (long && best && best !== 'her') { const p = Residents.all[best]; p.look = Math.max(p.look || 0, performance.now() + 400) }
  }

  // ----- nodding, shaking your head -----
  // The way there and back again, twice, within a second or so, and hardly anything the other way: `trace` holds the turns of the head.
  E.swings = (list, least) => { // how often it really went to and fro
    let n = 0; let low = list[0]; let high = low; let sign = 0
    for (const x of list) { low = Math.min(low, x); high = Math.max(high, x); if (sign >= 0 && high - x > least) { n++; sign = -1; low = x; high = x } else if (sign <= 0 && x - low > least) { n++; sign = 1; low = x; high = x } } return n
  }
  E.read = (trace, waited = false) => { // [[ms, yaw, pitch]...] → 'nod', 'shake' or ''; waited: somebody waits for an answer, then one deep nod is enough
    if (trace.length < 8) return ''; const yaw = trace.map((q) => q[1]); const pitch = trace.map((q) => q[2]); const span = (l) => Math.max(...l) - Math.min(...l); const y = span(yaw); const p = span(pitch)
    if (p > 0.11 && p > 1.7 * y && E.swings(pitch, 0.07) >= (waited && p > 0.17 ? 2 : 3)) return 'nod'; if (y > 0.16 && y > 1.7 * p && E.swings(yaw, 0.1) >= 3) return 'shake'; return ''
  }
  let trace = []; let done = 0; let turned = 0; let due = null; let back = 0
  function asked () { // who waits for a yes or no from you: 'her', a resident, or ''
    if (Residents.talk) { const p = Residents.all[Residents.talk]; return p && !p.waits && ASKS.test(p.b.textContent.trim()) && E.answered !== p.b.textContent ? p.id : '' }
    const b = document.getElementById('bubble'); return !b.classList.contains('thought') && b.style.opacity === '1' && ASKS.test(b.textContent.trim()) && E.answered !== b.textContent ? 'her' : ''
  }
  const words = (id) => (id === 'her' ? document.getElementById('bubble') : Residents.all[id].b).textContent
  const body = (id, what) => { if (id === 'her') Gestures.start(window.homePeople[0], what); else if (Residents.all[id] && Residents.all[id].who) ResidentAlive.play(Residents.all[id].who, what === 'nod' ? '点头' : '歪头') }
  E.did = (what, now) => {
    const id = asked(); if (id && (E.met === id || !E.met)) { due = { id, what, at: now + 650, words: words(id), mine: document.getElementById('mine').textContent }; return }
    if (what === 'nod' && E.met && now - back > 9000) { back = now; body(E.met, 'nod') } // nodded to: they nod back
  }
  function answer (now) { // a moment later: whoever says it aloud as well is not heard twice
    if (!due || now < due.at) return; const { id, what, words: said, mine } = due; due = null; if (words(id) !== said || document.getElementById('mine').textContent !== mine) return
    E.answered = said; const text = what === 'nod' ? '（点点头）' : '（摇摇头）'; if (id === 'her') { Talk.mine(text); Talk.emit('chat', text) } else Residents.say(text)
  }

  // once for every picture. head: { yaw, pitch }; eye, turn: of your head in the world; moving: you walk; rides: something carries you
  E.tick = (now, here, head, eye, turn, moving, rides) => {
    if (rides) { E.place = null; E.met = '' } else { const o = Planet.get(here); v.copy(eye); const x = v.x - o.space[0]; const y = v.y - o.space[1]; const z = v.z - o.space[2]; const l = Math.hypot(x, y, z); const [mx, mz] = Walk.flat(o, [x / l, y / l, z / l]); E.place = { x: mx, y: l - o.r + 63, z: mz }; look(now, eye, turn) }
    if (moving) { trace = []; turned = now; answer(now); return }
    const last = trace[trace.length - 1]; const yaw = last ? last[1] + Math.atan2(Math.sin(head.yaw - last[1]), Math.cos(head.yaw - last[1])) : head.yaw; trace.push([now, yaw, head.pitch]); while (trace.length && now - trace[0][0] > 1300) trace.shift()
    if (now - done > 1600 && now - turned > 500) { const what = E.read(trace, !!asked()); if (what) { done = now; trace = []; E.did(what, now) } } answer(now)
  }
  E.stop = () => { E.place = null; E.met = ''; trace = []; due = null; const her = window.homePeople && window.homePeople[0]; if (her && her.sees) her.sees.met = false }
  return E
})()
if (typeof module !== 'undefined') module.exports = window.VrEyes
