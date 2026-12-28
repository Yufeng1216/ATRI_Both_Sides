// How ATRI moves, and moves on from one thing to the next (people.js calls it). Three things make a doll look like a doll: it snaps from
// one pose into another, its legs swing like scissors, and it stands stock-still. Here a pose goes over into the next, she walks from
// heel to toe with hips, shoulders and head going along (the curves of a human step, as for the residents: resident_gait.js), and
// while she stands or sits she shifts her weight, looks about, plays with her hair, rocks on her heels, and looks at you when you are near.
/* global Gestures, Walk, Planet */
'use strict'
window.HerMotion = (() => {
  const { sin, cos, abs, min, max, PI, floor, atan2, exp } = Math; const RAD = PI / 180; const soft = (a, b, x) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }; const wrap = (a) => atan2(sin(a), cos(a))
  const HIP = [[0, 27], [0.1, 24], [0.3, 6], [0.5, -11], [0.6, -7], [0.72, 14], [0.86, 30], [1, 27]]; const KNEE = [[0, 4], [0.14, 17], [0.3, 7], [0.42, 6], [0.52, 17], [0.62, 42], [0.72, 62], [0.82, 44], [0.93, 9], [1, 4]]
  const at = (list, p) => { p -= floor(p); let i = 1; while (list[i][0] < p) i++; const [a, b] = [list[i - 1], list[i]]; const k = (p - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k * k * (3 - 2 * k) }
  const JOINTS = ['root', 'body', 'head', 'rarm', 'larm', 'relbow', 'lelbow', 'rleg', 'lleg', 'rknee', 'lknee']; const M = {}

  // ----- one double step; before the poses are set -----
  M.walk = (who, dt, t) => {
    const v = who.speed * 4.3 * (who.size || 1); const on = soft(0.08, 0.7, v); const g = who.gait || (who.gait = { p: 0 }); if (on <= 0) { g.p = 0.02; return }
    const run = soft(2.6, 4, v); const wide = min(1.2, 0.55 + 0.24 * v); g.p = (g.p + dt * v / (0.62 + 0.4 * v)) % 1
    const thigh = -who.rknee.position.y; const shin = who.shin || thigh; let reach = 0; const lean = (-0.02 - 0.11 * run) * on
    for (const [n, p] of [['r', g.p], ['l', g.p + 0.5]]) { const hip = at(HIP, p) * wide * (1 + 0.3 * run) * RAD * on; const bend = at(KNEE, p) * (0.7 + 0.3 * wide) * (1 + 0.5 * run) * RAD * on; who[n + 'leg'].rotation.set(hip, 0, (n === 'r' ? 1 : -1) * 0.012); who[n + 'knee'].rotation.set(-bend, 0, 0); reach = max(reach, thigh * cos(hip) + shin * cos(hip - bend)) }
    const c = cos(g.p * 2 * PI) * on * wide; const s = sin(g.p * 2 * PI) * on; const tall = who.tall || 1 // c: the right leg before
    who.root.position.y = (reach - thigh - shin) * tall * on + 0.05 * run * abs(s); who.root.rotation.set(lean, 0.07 * c, 0.028 * s)
    who.body.rotation.set(0.02 * on, -0.14 * c, -0.03 * s); who.head.rotation.y += 0.07 * c; who.head.rotation.z += 0.012 * s; who.head.rotation.x += -lean * 0.6
    const swing = 0.42 + 0.35 * run; who.rarm.rotation.set(-c * swing + 0.1 * run, 0, 0.09 + 0.04 * run); who.larm.rotation.set(c * swing + 0.1 * run, 0, -0.09 - 0.04 * run); g.bend = (0.16 + 1.0 * run) * on + 0.18 * on * max(0, 1)
    g.r = max(0, -c) * 0.25; g.l = max(0, c) * 0.25
  }

  // ----- standing about and sitting: what a body does by itself. [seconds, may it be done sitting, who, since, how much] -----
  const add = (o, x = 0, y = 0, z = 0) => { o.rotation.x += x; o.rotation.y += y; o.rotation.z += z }; const to = (o, x, y, z, k) => { const r = o.rotation; r.x += (x - r.x) * k; r.y += (y - r.y) * k; r.z += (z - r.z) * k }
  const lean = (h, side, k) => { h.root.rotation.z += 0.045 * side * k; h.body.rotation.z -= 0.075 * side * k; h.head.rotation.z += 0.04 * side * k; const n = side > 0 ? 'l' : 'r'; h[n + 'leg'].rotation.x += 0.16 * k; h[n + 'knee'].rotation.x -= 0.3 * k; h[n + 'leg'].rotation.z += side * 0.03 * k }
  const SMALL = {
    weight: [6.5, false, (h, t, k, d) => lean(h, d, k)],
    behind: [7, false, (h, t, k, d) => { to(h.rarm, -0.42, 0, -0.16, k); to(h.larm, -0.42, 0, 0.16, k); add(h.body, 0.05 * k, 0.05 * sin(t * 1.1) * k); add(h.head, 0.04 * k, 0, 0.09 * d * k) }],
    heels: [4.2, false, (h, t, k) => { const u = sin(t * 3); h.root.rotation.x += 0.05 * u * k; h.root.position.y += 0.012 * max(0, u) * k; add(h.head, -0.04 * u * k); to(h.rarm, -0.3, 0, 0.12, k); to(h.larm, -0.3, 0, -0.12, k) }],
    hair: [3.6, true, (h, t, k) => { const s = soft(0.7, 2.6, t); to(h.rarm, 1.75 - 0.75 * s, 0, 0.42 - 0.1 * s, k); add(h.head, -0.03 * k, -0.12 * k, -0.16 * k) }],
    tuck: [2.6, true, (h, t, k, d) => { const n = d > 0 ? 'rarm' : 'larm'; to(h[n], 2.0, 0, d * -0.1, k); add(h.head, -0.05 * k, 0, 0.12 * d * k) }],
    around: [4.6, true, (h, t, k, d) => { add(h.head, 0.05 * sin(t * 0.9) * k, 0.55 * d * sin(min(PI * 2, t * 1.36)) * k); add(h.body, 0, 0.1 * d * sin(min(PI * 2, t * 1.36 - 0.3)) * k) }],
    sky: [4.4, true, (h, t, k, d) => { add(h.head, 0.36 * k, 0.16 * d * k); add(h.body, 0.05 * k) }],
    feet: [3.6, false, (h, t, k, d) => { const n = d > 0 ? 'r' : 'l'; h[n + 'leg'].rotation.x += (0.12 + 0.1 * sin(t * 4)) * k; h[n + 'leg'].rotation.y += 0.25 * sin(t * 2) * k; add(h.head, -0.3 * k); to(h.rarm, -0.3, 0, -0.1, k); to(h.larm, -0.3, 0, 0.1, k) }],
    skirt: [2.8, false, (h, t, k) => { to(h.rarm, 0.42, 0, 0.1, k); to(h.larm, 0.42, 0, -0.1, k); add(h.body, -0.1 * k); add(h.head, -0.22 * k); h.rarm.rotation.x += 0.08 * sin(t * 7) * k; h.larm.rotation.x += 0.08 * sin(t * 7) * k }],
    hum: [6, true, (h, t, k) => { add(h.body, 0, 0.05 * sin(t * 2.4) * k, 0.05 * sin(t * 2.4) * k); add(h.head, 0, 0, 0.1 * sin(t * 2.4 - 0.5) * k) }],
    lap: [5, true, (h, t, k) => { to(h.rarm, 0.62, 0, -0.3, k); to(h.larm, 0.62, 0, 0.3, k); add(h.head, -0.05 * k) }]
  }
  M.small = Object.keys(SMALL); M.SMALL = SMALL
  M.idle = (who, dt, t) => {
    const i = who.idles || (who.idles = { next: t + 3 + 5 * Math.random(), last: '' }); const sits = /^(sit|floor)$/.test(who.pose); const free = (!who.pose || sits) && !who.riding && !who.item && who.speed < 0.04 && !who.gesture
    who.body.rotation.x += 0.012 * sin(t * 1.7); who.head.rotation.x -= 0.008 * sin(t * 1.7 - 0.4) // breath
    if (!free) { if (i.now) i.end = min(i.end, t + 0.3); if (!i.now) i.next = max(i.next, t + 1.5) } else if (!i.now && t > i.next) { const all = M.small.filter((n) => n !== i.last && (!sits || SMALL[n][1])); const name = Manner.fresh(i.done || (i.done = {}), t, all); i.now = i.last = name; i.at = t; i.end = t + SMALL[name][0] * (0.85 + 0.4 * Math.random()); i.side = Math.random() < 0.5 ? 1 : -1 }
    if (!i.now) return; if (t > i.end) { i.now = ''; i.next = t + 2 + 7 * Math.random(); return } SMALL[i.now][2](who, t - i.at, soft(0, 0.6, t - i.at) * soft(0, 0.55, i.end - t), i.side)
  }

  // ----- her eyes: on you when you are near and before her, longer while you two talk -----
  M.gaze = (who, you, dt, t) => {
    const g = who.sees || (who.sees = { yaw: 0, up: 0, till: 0, off: 0 }); let yaw = 0; let up = 0
    if (you && you.placed && !who.riding && !/sleep|swim|hug|patted/.test(who.pose) && you.pos.x < 5000 && Planet.of(you.pos.x) === Planet.of(who.pos.x) && abs(you.pos.y - who.pos.y) < 2.5) {
      const o = Planet.of(who.pos.x); const real = typeof window !== 'undefined' && window.VrEyes && VrEyes.place; const far = Walk.apart(o, who.pos, you.pos); const turn = wrap(Walk.toward(o, who.pos, real || you.pos) - who.yaw) // real: with a headset on, where your eyes truly are (vr_eyes.js)
      const high = () => real ? VrEyes.up(who, far) : max(-0.3, min(0.35, atan2((you.pos.y + 1.45 * (you.size || 1)) - (who.pos.y + 1.45 * (who.size || 1)), max(0.6, far))))
      const talks = who.talking ? 'speak' : t - (g.spoke || -99) < 15 || g.met ? 'listen' : ''; if (who.talking) g.spoke = t; const aside = talks && far < 7 && abs(turn) < 1.5 ? Manner.eyes(g.eyes || (g.eyes = {}), t, talks, { close: 0.9, shy: 0.2 }) : null // the same eyes as the residents' while you two talk
      if (talks && far < 7 && abs(turn) < 1.5) { g.till = t; yaw = max(-0.95, min(0.95, turn + (aside ? aside[0] : 0))); up = high() + (aside ? aside[1] : 0) } else if (far < 7 && abs(turn) < 1.5) { if (t > g.off) { g.till = t + (who.talking ? 6 : 1.6 + 2.6 * Math.random()); g.off = g.till + (who.talking ? 0.7 : 2.5 + 5 * Math.random()) } if (t < g.till) { yaw = max(-0.95, min(0.95, turn)); up = high() } }
    }
    const k = 1 - exp(-dt * 6); g.yaw += (yaw - g.yaw) * k; g.up += (up - g.up) * k; who.head.rotation.y += g.yaw * 0.78; who.head.rotation.x += g.up; if (!who.pose) who.body.rotation.y += g.yaw * 0.2
  }

  // ----- from one pose into the next: nothing snaps -----
  const LONG = 0.42; const NOT = /hug|embrace|stroke|patted/ // embrace.js leads these itself
  const keep = (who) => JOINTS.map((n) => { const j = who[n]; return j ? [j.rotation.x, j.rotation.y, j.rotation.z, j.position.y, j.position.x, j.position.z] : null })
  M.blend = (who, t) => {
    const key = who.pose.replace(/\+?(cab|rail|shin|wheel|car|lift|drive)\d*/g, ''); const b = who.turns || (who.turns = { key, at: -9, from: null })
    if (key !== b.key) { if (who.shown && !who.riding && !NOT.test(key) && !NOT.test(b.key)) { b.from = who.shown; b.at = t; b.long = /sleep/.test(key + b.key) ? 0.9 : /sit|floor/.test(key + b.key) ? 0.55 : LONG } else b.from = null; b.key = key }
    if (b.from) { const k = soft(0, b.long, t - b.at); if (k >= 1) b.from = null; else JOINTS.forEach((n, i) => { const j = who[n]; const f = b.from[i]; if (!j || !f) return; const r = j.rotation; r.set(f[0] + wrap(r.x - f[0]) * k, f[1] + wrap(r.y - f[1]) * k, f[2] + wrap(r.z - f[2]) * k); if (n === 'root') { const p = j.position; p.set(f[4] + (p.x - f[4]) * k, f[3] + (p.y - f[3]) * k, f[5] + (p.z - f[5]) * k) } }) }
    who.shown = keep(who)
  }
  return M
})()
