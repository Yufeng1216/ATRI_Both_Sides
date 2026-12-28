// The doll that is drawn by code (page/doll.js, doll_her.js, doll_seasons.js) as files like those of any other model: node pack_doll.js
// → page/her/doll.<clothes>.bin and .webp, doll.moves.bin. So she can stand on the desktop as well (app/body3d/), and
// it shows what a model has to bring along (page/her/说明.md). Nothing of anybody else's model or motions is in it: her moves are those of
// page/people.js, her_motion.js and gestures.js, looked at fifteen times a second.
'use strict'
const http = require('http'); const fs = require('fs'); const path = require('path'); const os = require('os'); const { spawn } = require('child_process')
const OUT = process.env.OUT || path.join(__dirname, 'page', 'her'); const PORT = +process.env.PORT || 25737
const THREE_JS = path.join(path.dirname(require.resolve('prismarine-viewer/package.json')), 'public', 'index.js')
const INFO = JSON.parse(fs.readFileSync(path.join(__dirname, 'page', 'her', 'doll.json'), 'utf8'))
const PAGE = ['planet', 'season', 'shapes', 'gestures', 'manner', 'her_motion', 'people', 'doll', 'doll_her', 'doll_seasons']

/* global THREE, Doll, DollHer, Person, Gestures, Planet */
async function inPage (info) { // runs in the window
  const say = (t) => fetch('/say', { method: 'POST', body: String(t) }); const { PI, max, min, abs, round, hypot } = Math; const V = THREE.Vector3
  const soft = (a, b, x) => { const k = max(0, min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
  const CROWN = 1.563; const K = info.tall / CROWN // from her patterns (doll_her.js) to metres
  const s = DollHer.size; const RIGHT = [1, 'right', 'r']; const LEFT = [-1, 'left', 'l']

  // ----- bones: arms held out to the side, as models come -----
  const bones = []; const num = {}; const bone = (name, up, at, human = name) => { num[name] = bones.length; bones.push([name, up < 0 ? -1 : num[up], at, human]) }
  const far = s.shoulder - s.elbow; const ankle = 0.07
  bone('hips', -1, [0, s.hip, 0]); bone('spine', 'hips', [0, s.hip + 0.09, 0]); bone('chest', 'spine', [0, s.hip + 0.2, 0]); bone('neck', 'chest', [0, s.neck - 0.035, 0]); bone('head', 'neck', [0, s.neck, 0])
  for (const [k, side] of [LEFT, RIGHT]) {
    bone(side + 'UpperArm', 'chest', [k * s.side, s.shoulder, 0]); bone(side + 'LowerArm', side + 'UpperArm', [k * (s.side + far), s.shoulder, 0]); bone(side + 'Hand', side + 'LowerArm', [k * (s.side + far + s.hand - 0.06), s.shoulder, 0])
    bone(side + 'UpperLeg', 'hips', [k * s.legs, s.hip, 0]); bone(side + 'LowerLeg', side + 'UpperLeg', [k * s.legs, s.knee, 0]); bone(side + 'Foot', side + 'LowerLeg', [k * s.legs, ankle, 0])
  }
  const plain = bones.length

  // ----- the sheet: her face four times, white between them (what is coloured brings its colour along, point by point) -----
  const SIZE = 2048; const CELL = 1000; const sheet = document.createElement('canvas'); sheet.width = sheet.height = SIZE; const x = sheet.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, SIZE, SIZE)
  const cell = (i) => [i % 2 * 1024 + 12, (i >> 1) * 1024 + 12]; const skin = '#' + DollHer.skin.toString(16).padStart(6, '0')
  Doll.MOODS.forEach((mood, i) => { const c = document.createElement('canvas'); c.width = c.height = 1024; const u = c.getContext('2d'); u.lineCap = u.lineJoin = 'round'; u.fillStyle = skin; u.fillRect(0, 0, 1024, 1024); u.scale(2, 2); DollHer.face(u, mood); const [a, b] = cell(i); x.fillStyle = skin; x.fillRect(a - 8, b - 8, CELL + 16, CELL + 16); x.drawImage(c, a, b, CELL, CELL) })
  const WHITE = [1024 / SIZE, 1024 / SIZE]
  const webp = await new Promise((resolve) => sheet.toBlob(resolve, 'image/webp', 0.92))

  // ----- her face: the head with open eyes, and the front of it once more for each other mood, just under the skin; a look pushes its own out -----
  const face = () => {
    const g = DollHer.skull(); const p = g.attributes.position; const n = g.attributes.normal; const uv = g.attributes.uv; const ix = g.index.array; const o = { name: 'face', pos: [], nor: [], uv: [], col: null, four: [], wt: [], tri: [], moods: {} }
    const put = (i, k, deep) => { const [a, b] = cell(k); o.pos.push(p.getX(i) - n.getX(i) * deep, p.getY(i) + s.neck - n.getY(i) * deep, p.getZ(i) - n.getZ(i) * deep); o.nor.push(n.getX(i), n.getY(i), n.getZ(i)); o.uv.push((a + uv.getX(i) * CELL) / SIZE, (b + (1 - uv.getY(i)) * CELL) / SIZE); o.four.push(num.head, 0, 0, 0); o.wt.push(1, 0, 0, 0); return o.pos.length / 3 - 1 }
    for (let i = 0; i < p.count; i++) put(i, 0, 0); o.tri.push(...ix); const front = (i) => p.getZ(i) < -0.03 && abs(uv.getX(i) - 0.5) < 0.46
    const DEEP = 0.004; const out = { shut: 0.0085, talk: 0.0075, happy: 0.0075 }
    Doll.MOODS.forEach((mood, k) => { if (!k) return; const now = new Map(); const at = []; const by = []
      for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (!t.every(front)) continue; for (const j of t) { if (!now.has(j)) { const q = put(j, k, DEEP); now.set(j, q); at.push(q); by.push(n.getX(j) * out[mood], n.getY(j) * out[mood], n.getZ(j) * out[mood]) } o.tri.push(now.get(j)) } }
      o.moods[mood] = [at, by]; if (mood === 'talk') for (const v of ['aa', 'E', 'ih', 'oh', 'ou', 'e']) o.moods['v_' + v] = [at, by.map((d) => d * 1.5)] })
    return o
  }

  // ----- one set of clothes -----
  function pack (name) {
    const parts = DollHer.dresses[name]; const all = bones.slice(0, plain); const hung = []; const made = (n) => ({ name: n, pos: [], nor: [], uv: [], col: [], four: [], wt: [], tri: [], moods: {}, known: new Map() }); const main = made('body'); const lap = made('lap'); let o = main
    // draw: her pattern; at: where its joint is; turn: how that lies when her arms are held out; hold(x, y, z) → [[bone, how much], ...]
    const put = (draw, k, at, out, hold, below = 9) => { // below: nothing over this height
      if (!draw) return; const { known } = o; const f = new Shapes.Form(); draw(f, k)
      for (const m of f.meshes()) { if (m.userData.kind === 'shade' || m.userData.kind === 'glass') continue; const g = m.geometry; const p = g.attributes.position; const n = g.attributes.normal; const c = g.attributes.color; const ix = g.index; const full = c.array instanceof Uint8Array || c.array instanceof Uint8ClampedArray ? 255 : 1
        const spot = (i) => { let [a, b, d] = [p.getX(i), p.getY(i), p.getZ(i)]; let [e, h, l] = [n.getX(i), n.getY(i), n.getZ(i)]; if (out) { [a, b] = [-out * b, out * a]; [e, h] = [-out * h, out * e] } const v = [a + at[0], b + at[1], d + at[2]]; const q = [e, h, l]; const col = [0, 1, 2].map((e) => round(max(0, min(1, c.array[i * c.itemSize + e] / full)) * 255)); const w = hold(...v).filter(([, y]) => y > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4)
          const key = v.map((w) => round(w * 5e3)) + ',' + q.map((w) => round(w * 12)) + ',' + col.map((w) => w >> 2) + ',' + w.map(([b, y]) => b + ':' + round(y * 50)); if (known.has(key)) return known.get(key); const i1 = o.pos.length / 3; known.set(key, i1); const sum = w.reduce((s, [, y]) => s + y, 0); while (w.length < 4) w.push([0, 0]); o.pos.push(...v); o.nor.push(...q); o.uv.push(...WHITE); o.col.push(...col); o.four.push(...w.map(([b]) => b)); o.wt.push(...w.map(([, y]) => y / sum)); return i1 }
        const count = ix ? ix.count : p.count; for (let i = 0; i < count; i += 3) { const c3 = [0, 1, 2].map((e) => (ix ? ix.getX(i + e) : i + e)); if (c3.every((e) => p.getY(e) + at[1] > below)) continue; const t = c3.map(spot); if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) o.tri.push(...t) } }
    }
    const N = num; const trunk = (px, py) => { const a = soft(s.hip + 0.02, s.hip + 0.14, py); const b = soft(s.hip + 0.14, s.hip + 0.26, py); return [[N.hips, 1 - a], [N.spine, a * (1 - b)], [N.chest, a * b]] }
    // a skirt goes along with the legs: the lower, the more; a long one bends at the knee as well
    const cloth = (px, py) => { const much = soft(s.hip + 0.01, s.hip - 0.17, py); const right = soft(-0.075, 0.075, px); const low = soft(s.knee + 0.07, s.knee - 0.07, py); const out = py > s.hip ? trunk(px, py).map(([b, w]) => [b, w * (1 - much)]) : [[N.hips, 1 - much]]; for (const [side, w] of [['right', right], ['left', 1 - right]]) out.push([N[side + 'UpperLeg'], much * w * (1 - low)], [N[side + 'LowerLeg'], much * w * low]); return out }
    put(parts.body, 1, [0, s.hip, 0], 0, trunk); o = lap; put(parts.skirt, 1, [0, s.hip, 0], 0, cloth); o = main; let hem = 9; for (let i = 1; i < lap.pos.length; i += 3) hem = min(hem, lap.pos[i]); if (hem < 9) hem += 0.07 // of her legs only what is seen: else they come through the cloth when she sits
    put(parts.head, 1, [0, s.neck, 0], 0, () => [[N.head, 1]])
    for (const [k, side] of [RIGHT, LEFT]) {
      const upper = [k * s.side, s.shoulder, 0]; const lower = [k * (s.side + far), s.shoulder, 0]
      put(parts.arm, k, upper, k, () => [[N[side + 'UpperArm'], 1]]); put(parts.fore, k, lower, k, () => [[N[side + 'LowerArm'], 1]]); put(parts.leg, k, [k * s.legs, s.hip, 0], 0, () => [[N[side + 'UpperLeg'], 1]], hem)
      put(parts.shin, k, [k * s.legs, s.knee, 0], 0, (a, b) => { const w = soft(ankle + 0.03, ankle - 0.005, b); return [[N[side + 'LowerLeg'], 1 - w], [N[side + 'Foot'], w]] }, hem)
    }
    ;(parts.swing || []).forEach((q, i) => { const at = q.at.map((v, j) => v + (j === 1 ? (q.on === 'body' ? s.hip : s.neck) : 0)); const me = all.length; all.push(['swing' + i, q.on === 'body' ? num.hips : num.head, at, '']); hung.push(me); const from = o.pos.length / 3; put(q.draw, 1, at, 0, () => [[me, 1]]); let low = 0; const mid = [0, 0]; let n = 0; for (let j = from; j < o.pos.length / 3; j++) { const d = o.pos[j * 3 + 1] - at[1]; low = min(low, d); if (d < low * 0.7) { mid[0] += o.pos[j * 3] - at[0]; mid[1] += o.pos[j * 3 + 2] - at[2]; n++ } } all.push(['tip' + i, me, [at[0] + (n ? mid[0] / n : 0), at[1] + min(-0.03, low), at[2] + (n ? mid[1] / n : 0)], '']) })
    { // sitting: before and behind the legs the cloth comes close to them, so that it does not stand off from her knees like a board
      const L = [[], []]; const R = [[], []]; const FLAT = 0.078; for (let i = 0; i < lap.pos.length / 3; i++) { const [px, py, pz] = lap.pos.slice(i * 3, i * 3 + 3); const much = soft(s.hip + 0.02, s.hip - 0.1, py); const d = (Math.sign(pz) * FLAT * Math.tanh(abs(pz) / FLAT) * 0.95 - pz) * much; if (abs(d) < 1e-4) continue; const right = soft(-0.075, 0.075, px); for (const [m, w] of [[L, 1 - right], [R, right]]) if (w > 0.01) { m[0].push(i); m[1].push(0, 0, d * w) } }
      if (lap.pos.length) lap.moods = { lapL: L, lapR: R }
    }
    const both = [face(), main, lap].filter((p) => p.pos.length); const top = max(...[0].concat(o.pos.filter((_, i) => i % 3 === 1).reduce((a, v) => [max(a[0] || 0, v)], []))); for (const p of both) { p.pos = p.pos.map((v) => v * K); for (const m in p.moods) p.moods[m] = [p.moods[m][0], p.moods[m][1].map((v) => v * K)] }
    const ball = (n, at, r) => [num[n], at.map((v) => v * K), r * K]; const balls = [ball('head', [0, 0.14, 0], 0.13), ball('chest', [0, 0.05, 0], 0.09)]
    return { all, both, top: top * K, sway: hung.length ? [{ name: 'Hair', stiff: 1.1, pull: 0.1, drag: 0.3, thick: 0.01, bones: hung, balls: [0, 1] }] : [], balls }
  }
  async function save (name) {
    const { all, both, top, sway, balls } = pack(name); const lo = [9, 9, 9]; let hi = 0; for (const p of both) p.pos.forEach((v, i) => { lo[i % 3] = min(lo[i % 3], v) }); for (const p of both) p.pos.forEach((v, i) => { hi = max(hi, v - lo[i % 3]) })
    const head = { name: 'doll', bones: all.map(([n, up, at, human]) => [n, up, at.map((v) => +(v * K).toFixed(5)), human]), parts: [], cloth: null, many: false, low: lo, span: hi, tall: info.tall, sway, balls }
    const chunks = []; let at = 0; const put = (arr) => { const pad = (4 - at % 4) % 4; if (pad) { chunks.push(new Uint8Array(pad)); at += pad } const from = at; chunks.push(new Uint8Array(arr.buffer)); at += arr.byteLength; return [from, arr.length] }
    for (const o of both) {
      const n = o.pos.length / 3; const Index = n > 65535 ? Uint32Array : Uint16Array; const much = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { let left = 255; let best = 0; for (let k = 0; k < 4; k++) { const v = round(o.wt[i * 4 + k] * 255); much[i * 4 + k] = v; left -= v; if (o.wt[i * 4 + k] > o.wt[i * 4 + best]) best = k } much[i * 4 + best] += left }
      const kept = new Map(); const once = (key, make) => {  if (!kept.has(key)) kept.set(key, put(make())); return kept.get(key) }
      head.parts.push({ name: o.name, wide: n > 65535 ? 4 : 2, pos: put(Uint16Array.from(o.pos, (v, i) => round((v - lo[i % 3]) / hi * 65535))), nor: put(Int8Array.from(o.nor, (v) => round(v * 127))), uv: put(Uint16Array.from(o.uv, (v) => round(v * 65535))), ...(o.col ? { col: put(Uint8Array.from(o.col)) } : {}), bone: put(Uint8Array.from(o.four)), much: put(much), tri: put(Index.from(o.tri)),
        moods: Object.fromEntries(Object.entries(o.moods).map(([k, [a, d]]) => [k, [once('i' + (k.startsWith('v_') ? 'talk' : k), () => Index.from(a)), once(k.startsWith('v_') ? 'v' : k, () => Float32Array.from(d))]])) })
    }
    const text = new TextEncoder().encode(JSON.stringify(head)); const pad = new Uint8Array((4 - text.length % 4) % 4).fill(32); const blob = new Blob([new Uint32Array([text.length + pad.length]), text, pad, ...chunks]); await fetch(`/save/doll.${name}.bin`, { method: 'POST', body: blob }); await fetch(`/save/doll.${name}.webp`, { method: 'POST', body: webp })
    await say(`${name}: ${both.map((o) => o.name + ' ' + o.pos.length / 3 + '/' + o.tri.length / 3)}, ${round(blob.size / 1024)} KB, top ${top.toFixed(3)}, bones ${all.length}, low ${lo.map((v) => v.toFixed(3))}`)
  }

  // ----- her moves: a person with nothing on is set and looked at; how the bones of the desktop are turned then, in the world -----
  function moves () {
    const FPS = 15; const names = ['hips', 'spine', 'chest', 'neck', 'head', ...['left', 'right'].flatMap((d) => ['UpperArm', 'LowerArm', 'Hand', 'UpperLeg', 'LowerLeg', 'Foot'].map((b) => d + b))]; const up = [-1, 0, 1, 2, 3, 2, 5, 6, 0, 8, 9, 2, 11, 12, 0, 14, 15]
    const NONE = new THREE.Quaternion(); const drop = {}; for (const [k, , n] of [RIGHT, LEFT]) drop[n] = new THREE.Quaternion().setFromAxisAngle(new V(0, 0, 1), -k * PI / 2)
    const clips = {}; const out = []; let at = 0
    const film = (id, secs, act, { goes = 0, warm = 0 } = {}) => { // act(who, t): the pose of that moment
      const who = new Person(); Doll.wear(who, { ...DollHer, dresses: { sailor: {} }, face () {} }); const k = round(secs * FPS) + 1; const q = new Int16Array(k * 17 * 4); const h = []
      for (let f = -round(warm * FPS); f < k; f++) {
        const t = f / FPS; for (const j of ['root', 'body', 'head', 'rarm', 'larm', 'relbow', 'lelbow', 'rleg', 'lleg', 'rknee', 'lknee']) who[j].rotation.set(0, 0, 0); who.root.position.set(0, 0, 0); who.pose = ''; who.speed = 0
        who.rarm.rotation.z = 0.04 + 0.03 * Math.sin(t * 1.8); who.larm.rotation.z = -who.rarm.rotation.z; act(who, t, 1 / FPS); for (const n of ['r', 'l']) { const a = who[n + 'arm'].rotation; const x0 = a.x; const bent = x0 * (0.15 + 0.4 * soft(0.2, 0.7, x0) * (1 - soft(1.3, 2.2, x0))); a.x = x0 - bent; who[n + 'elbow'].rotation.x = bent + 0.12 + (who.gait && who.speed ? who.gait.bend + who.gait[n] : 0); const k0 = n === 'r' ? 1 : -1; if (abs(a.z) < 1) a.z += k0 * DollHer.spread * max(0, 1 - abs(a.x)) } // as people.js and doll.js end it
        if (f < 0) continue; const root = who.root.quaternion.clone(); const body = root.clone().multiply(who.body.quaternion); const head = body.clone().multiply(who.head.quaternion); const T = { hips: root, spine: root.clone().slerp(body, 0.5), chest: body, neck: body.clone().slerp(head, 0.35), head }
        for (const [, side, n] of [LEFT, RIGHT]) { const arm = body.clone().multiply(who[n + 'arm'].quaternion); const fore = arm.clone().multiply(who[n + 'elbow'].quaternion); T[side + 'UpperArm'] = arm.multiply(drop[n]); T[side + 'LowerArm'] = T[side + 'Hand'] = fore.multiply(drop[n]); const leg = root.clone().multiply(who[n + 'leg'].quaternion); const shin = leg.clone().multiply(who[n + 'knee'].quaternion); T[side + 'UpperLeg'] = leg; T[side + 'LowerLeg'] = shin
          const flat = max(-0.7, min(0.55, -(who[n + 'leg'].rotation.x + who[n + 'knee'].rotation.x + who.root.rotation.x))); T[side + 'Foot'] = shin.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(flat, 0, 0))) }
        names.forEach((n, i) => { const w = T[n] || NONE; q.set([w.x, w.y, w.z, w.w].map((v) => round(v * 32767)), (f * 17 + i) * 4) }); const hip = new V(0, who.hip, 0).applyQuaternion(root).add(who.root.position); h.push(+(hip.y / who.hip).toFixed(4))
      }
      clips[id] = { n: id, k, f: FPS, h, at, goes }; out.push(q); at += q.length
    }
    const P = Person.POSES; const pose = (n) => (h, t) => { h.pose = n; P[n](h, t) }; const small = (n, d = 1) => (h, t, ...r) => { const [secs, , f] = HerMotion.SMALL[n]; f(h, t, soft(0, 0.6, t) * soft(0, 0.55, secs - t), d) }
    const sign = (n) => { const [secs, f] = Gestures.table[n]; return [secs, (h, t) => f(h, t, soft(0, 0.28, t) * (1 - soft(secs - 0.4, secs, t)), true)] }
    const ease = (secs, f) => [secs, (h, t) => f(h, t, soft(0, 0.45, t) * soft(0, 0.45, secs - t))]; const breath = (h, t) => { h.body.rotation.x += 0.012 * Math.sin(t * 1.7); h.head.rotation.x -= 0.008 * Math.sin(t * 1.7 - 0.4) }
    const walk = (v) => { const step = (0.62 + 0.4 * v) / v; film(v > 2 ? 'run' : 'walk', step * 4, (h, t, dt) => { h.speed = v / 4.3; HerMotion.walk(h, dt, t) }, { goes: +(v / (s.hip * DollHer.tall)).toFixed(3), warm: 1 }) }
    film('stand', 2 * PI / 1.75, breath); for (const n of ['weight', 'heels', 'hair', 'around', 'hum', 'skirt', 'behind', 'sky']) film(n, HerMotion.SMALL[n][0], (h, t) => { breath(h, t); small(n)(h, t) }); film('weight2', HerMotion.SMALL.weight[0], (h, t) => { breath(h, t); small('weight', -1)(h, t) })
    film('talk', 8 * PI / 3, pose('talk')); film('talk2', 5, (h, t) => { breath(h, t); small('hum')(h, t * 6 / 5) }); walk(0.75); walk(2.6)
    film('floor', 9, (h, t) => { pose('floor')(h, t); h.root.position.y += 0.05; h.rknee.rotation.x = h.lknee.rotation.x = -0.03; h.body.rotation.x = 0.02 * Math.sin(t * 1.7); h.head.rotation.z = 0.08 * Math.sin(t * 0.9); h.lleg.rotation.x += 0.03 * Math.sin(t * 2); h.rleg.rotation.x -= 0.03 * Math.sin(t * 2) })
    film('dance', 6 * PI / 2.1, pose('dance')); film('wave', 14 * PI / 9, pose('wave'))
    for (const n of ['nod', 'shake', 'up', 'around', 'bow', 'proud', 'hop', 'shy', 'heart', 'yawn', 'stretch', 'think', 'laugh']) film(clips[n] ? n + '2' : n, ...sign(n))
    const both = (z) => (h, t, k) => { h.rarm.rotation.z += (z - h.rarm.rotation.z) * k + 0.3 * k * Math.sin(t * 9); h.larm.rotation.z += (-z - h.larm.rotation.z) * k - 0.3 * k * Math.sin(t * 9); h.root.position.y = 0.04 * k * abs(Math.sin(t * 4.5)) }
    film('wave_both', ...ease(4.4, both(2.5))); film('clap', ...ease(4, (h, t, k) => { const c = 0.12 * Math.sin(t * 13); for (const [n, d] of [['r', 1], ['l', -1]]) { h[n + 'arm'].rotation.set(1.2 * k, 0, d * (0.04 - (0.42 + c) * k)) } h.body.rotation.z = 0.04 * k * Math.sin(t * 3); h.root.position.y = 0.03 * k * abs(Math.sin(t * 6.5)) }))
    film('come', ...ease(3.2, (h, t, k) => { h.rarm.rotation.set((1.5 + 0.35 * Math.sin(t * 7)) * k, 0, 0.1 * k); h.head.rotation.z = 0.1 * k })); film('point', ...ease(3.2, (h, t, k) => { h.rarm.rotation.set(0.35 * k, 0, 0.04 + 1.35 * k); h.head.rotation.y = -0.35 * k * soft(0, 1, t) }))
    film('fists', ...ease(3.2, (h, t, k) => { const c = 0.25 * max(0, Math.sin(t * 7)); for (const [n, d] of [['r', 1], ['l', -1]]) h[n + 'arm'].rotation.set((1.25 + c) * k, 0, d * 0.3 * k); h.body.rotation.x = 0.06 * k; h.root.position.y = 0.03 * k * abs(Math.sin(t * 7)) }))
    film('squat', ...ease(3.6, (h, t, k) => { h.rleg.rotation.x = 1.75 * k; h.lleg.rotation.x = 1.65 * k; h.rknee.rotation.x = -2.25 * k; h.lknee.rotation.x = -2.15 * k; const th = s.hip - s.knee; const sh = s.knee; h.root.position.y = (th * Math.cos(1.7 * k) + sh * Math.cos(0.5 * k) - th - sh) * DollHer.tall; h.rarm.rotation.x = h.larm.rotation.x = 1.1 * k; h.body.rotation.x = -0.28 * k; h.head.rotation.x = 0.15 * k }))
    return { head: { up, bones: names, clips }, out }
  }
  const m = moves(); const text = new TextEncoder().encode(JSON.stringify(m.head)); const pad = new Uint8Array((4 - text.length % 4) % 4).fill(32); await fetch('/save/doll.moves.bin', { method: 'POST', body: new Blob([new Uint32Array([text.length + pad.length]), text, pad, ...m.out]) }); await say('moves: ' + Object.entries(m.head.clips).map(([n, c]) => n + ' ' + ((c.k - 1) / c.f).toFixed(1)).join(', '))
  for (const { id } of info.wardrobe) await save(id)
  await fetch('/done')
}

const user = fs.mkdtempSync(path.join(os.tmpdir(), 'pack-')); let edge; const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }
const server = http.createServer((q, r) => {
  const url = decodeURIComponent(q.url.split('?')[0])
  if (url === '/') { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end(`<body><script>window.onerror=(m,s,l)=>fetch('/say',{method:'POST',body:'!! '+m+' '+s+':'+l})</script><script src="three.js"></script><script>window.Ink = window.Ink || {}</script>` + PAGE.map((f) => `<script src="page/${f}.js"></script>`).join('') + `<script>(${inPage})(${JSON.stringify(INFO)}).catch(e=>fetch('/say',{method:'POST',body:'!! '+e.stack}).then(()=>fetch('/done')))</script>`) }
  if (q.method === 'POST') { const parts = []; q.on('data', (d) => parts.push(d)); return q.on('end', () => { const b = Buffer.concat(parts); if (url === '/say') console.log(b.toString()); else if (/^\/save\/doll\.\w+\.(bin|webp)$/.test(url)) fs.writeFileSync(path.join(OUT, path.basename(url)), b); r.end() }) }
  if (url === '/done') { r.end(); return end() }
  const file = url === '/three.js' ? THREE_JS : path.join(__dirname, 'page', path.basename(url)); fs.readFile(file, (e, b) => { if (e) { r.statusCode = 404; return r.end() } r.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream'); r.end(b) })
})
const end = () => { if (edge) edge.kill(); server.close(); setTimeout(() => { try { fs.rmSync(user, { recursive: true, force: true }) } catch {} process.exit() }, 800) }
server.listen(PORT, '127.0.0.1', () => { edge = spawn(process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--user-data-dir=${user}`, '--no-first-run', '--mute-audio', '--disable-extensions', `http://127.0.0.1:${PORT}/`], { stdio: 'ignore' }) })
setTimeout(() => { console.log('took too long'); end() }, 120000).unref()
