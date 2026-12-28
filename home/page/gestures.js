// An answer without words: a nod, a shake of the head, a yawn. It lies over whatever the body is at just then (people.js), standing,
// walking or on a chair, comes on softly and goes again. app/silence.py says which of them goes with what she feels.
'use strict'
window.Gestures = (() => {
  const { sin, cos, abs, max, min, PI } = Math
  const soft = (a, b, x) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
  // (person, seconds since it began, how much of it is there: 0 to 1, whether the legs are free)
  const add = (o, x = 0, y = 0, z = 0) => { o.rotation.x += x; o.rotation.y += y; o.rotation.z += z }
  const to = (o, x, y, z, k) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k }
  const G = {
    nod: [1.5, (h, t, k) => { add(h.head, -0.3 * max(0, sin(t * 7.5)) * k); add(h.body, -0.03 * k) }],
    shake: [1.5, (h, t, k) => { add(h.head, -0.04 * k, 0.42 * sin(t * 8.4) * k) }],
    tilt: [2.4, (h, t, k) => { add(h.head, 0.04 * k, 0.1 * k, 0.3 * k); add(h.body, 0, 0, 0.04 * k) }],
    down: [3, (h, t, k) => { add(h.head, -0.42 * k); add(h.body, -0.06 * k) }],
    up: [2.8, (h, t, k) => { add(h.head, 0.42 * k, 0.12 * k) }],
    around: [3.6, (h, t, k) => { add(h.head, 0.06 * sin(t * 1.3) * k, 0.62 * sin(t * 1.9) * k); add(h.body, 0, 0.12 * sin(t * 1.9 - 0.4) * k) }],
    peek: [2.6, (h, t, k) => { add(h.head, -0.08 * k, 0.5 * k, 0.1 * k); add(h.body, 0, -0.1 * k) }],
    bow: [2.2, (h, t, k) => { add(h.body, -0.2 * k); add(h.head, -0.42 * k); to(h.rarm, 0.25, 0, -0.12, k); to(h.larm, 0.25, 0, 0.12, k) }],
    proud: [2.6, (h, t, k) => { add(h.body, 0.1 * k); add(h.head, 0.16 * k); to(h.rarm, 0.35, 0.5, 0.75, k); to(h.larm, 0.35, -0.5, -0.75, k) }, 'happy'],
    calm: [2.6, (h, t, k) => { add(h.head, 0.1 * k, 0, 0.05 * sin(t * 2) * k) }, 'shut'],
    sway: [3.4, (h, t, k) => { add(h.body, 0, 0.08 * sin(t * 3.2) * k, 0.09 * sin(t * 3.2) * k); add(h.head, 0, 0, 0.14 * sin(t * 3.2 - 0.5) * k) }, 'happy'],
    hop: [1.5, (h, t, k, free) => { if (free) { const j = abs(sin(t * 6.3)); h.root.position.y += 0.13 * j * k; add(h.rknee, -0.5 * (1 - j) * k); add(h.lknee, -0.5 * (1 - j) * k) } add(h.rarm, 0.4 * k, 0, 0.5 * k); add(h.larm, 0.4 * k, 0, -0.5 * k) }, 'happy'],
    shy: [3, (h, t, k) => { add(h.body, 0, 0.2 * sin(t * 3) * k); add(h.head, -0.24 * k, -0.12 * sin(t * 3) * k, 0.1 * k); to(h.rarm, 0.55, 0, -0.42, k); to(h.larm, 0.55, 0, 0.42, k) }],
    lean: [2.8, (h, t, k) => { add(h.body, -0.2 * k); add(h.head, 0.1 * k, 0, 0.2 * k); to(h.rarm, -0.35, 0, 0.2, k); to(h.larm, -0.35, 0, -0.2, k) }, 'happy'],
    back: [1.8, (h, t, k) => { add(h.body, 0.18 * k); add(h.head, -0.06 * k); to(h.rarm, 0.7, 0, 0.25, k); to(h.larm, 0.7, 0, -0.25, k) }],
    shiver: [1.8, (h, t, k) => { add(h.body, 0, 0.025 * sin(t * 48) * k); add(h.head, -0.15 * k, 0.03 * sin(t * 53) * k); to(h.rarm, 0.8, 0, -0.55, k); to(h.larm, 0.8, 0, 0.55, k) }],
    startle: [1.1, (h, t, k, free) => { if (free) h.root.position.y += 0.1 * max(0, sin(min(PI, t * 9))); add(h.body, 0.1 * k); to(h.rarm, 0.75, 0, 0.45, k); to(h.larm, 0.75, 0, -0.45, k) }],
    heart: [2.6, (h, t, k) => { to(h.rarm, 1.05, 0, -0.55, k); to(h.larm, 1.05, 0, 0.55, k); add(h.head, -0.12 * k, 0, 0.08 * k); add(h.body, 0.03 * abs(sin(t * 5)) * k) }, 'happy'],
    sigh: [2.8, (h, t, k) => { const out = soft(0.7, 1.7, t); add(h.body, (0.06 * (1 - out) - 0.1 * out) * k); add(h.head, (0.12 * (1 - out) - 0.3 * out) * k); add(h.rarm, 0, 0, 0.08 * (1 - out) * k); add(h.larm, 0, 0, -0.08 * (1 - out) * k) }],
    yawn: [3.2, (h, t, k) => { to(h.rarm, 1.62, 0, -0.5, k); add(h.head, 0.22 * sin(min(PI, t)) * k); add(h.body, 0.07 * k) }, 'shut'],
    stretch: [3.6, (h, t, k) => { to(h.rarm, 0.1, 0, 2.95, k); to(h.larm, 0.1, 0, -2.95, k); add(h.body, 0.08 * k, 0, 0.07 * sin(t * 1.8) * k); add(h.head, 0.2 * k) }, 'shut'],
    stamp: [1.6, (h, t, k, free) => { if (free) { const s = max(0, sin(t * 11)); add(h.rleg, 0.5 * s * k); add(h.rknee, -0.8 * s * k) } to(h.rarm, -0.15, 0, 0.3, k); to(h.larm, -0.15, 0, -0.3, k); add(h.head, -0.1 * k) }],
    wave: [2.6, (h, t, k) => { to(h.rarm, 0, 0, 2.55 + 0.3 * sin(t * 9), k); add(h.head, 0, 0, 0.1 * k) }, 'happy'],
    think: [3.4, (h, t, k) => { to(h.rarm, 1.5, 0, -0.42, k); to(h.larm, 0.95, 0, 0.55, k); add(h.head, 0.08 * k, 0.1 * k, 0.14 * k) }],
    glad: [2.4, (h, t, k) => { add(h.head, 0.03 * k, 0, 0.1 * k) }, 'happy'],
    laugh: [2.2, (h, t, k) => { add(h.body, (0.05 + 0.03 * sin(t * 17)) * k); add(h.head, 0.12 * k); to(h.rarm, 1.9, 0, -0.45, k) }, 'happy']
  }
  const BUSY = /sleep|swim|hug|patted|embrace|stroke|dance|sail|drive/ // then the body has other things to do; the face shows it all the same
  return {
    names: Object.keys(G), table: G, long: (name) => G[name][0],
    start (who, name) { if (G[name]) who.gesture = { name, at: performance.now() / 1000 } },
    apply (who, now = performance.now() / 1000) {
      if (who.body && !who.lively) who.body.rotation.set(0, 0, 0); who.look = ''; const g = who.gesture; if (!g) return; const [long, move, look] = G[g.name]; const t = now - g.at; if (t > long) { who.gesture = null; return }
      who.look = look || ''; if (BUSY.test(who.pose)) return; const free = !/sit|floor|swing|cab/.test(who.pose); move(who, t, soft(0, 0.28, t) * (1 - soft(long - 0.4, long, t)), free)
    }
  }
})()
