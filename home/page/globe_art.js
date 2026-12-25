// How the map looks (globe.js): a thin sheet of cold glass one sees the world through. The wards in pale greys and blues,
// the railway, the avenue, parks and ponds; the large one has the streets as well. The only warm colour is where you are
// and where you go.
/* global GlobeLand, Sites, TokyoMap, Walk */
'use strict'
window.GlobeArt = (() => {
  const INK = '#2b3648'; const PAPER = '#f4f8fc'; const RED = '#f0654a'
  const WARD = { asakusa: '#c9ced9', ueno: '#b7c8c9', akihabara: '#b3c6d8', ikebukuro: '#c0c3d6', shinjuku: '#a9b6cf', harajuku: '#cfd2dc', shibuya: '#c3d0dc', odaiba: '#a9c5d1', roppongi: '#aab3c3', ginza: '#d3dae2', beika: '#bcc5cf', ryogoku: '#a7b9d2' }
  const PLANET = { home: '#b9cfd6', prince: '#a9b2cc', sponge: '#b0cbd8', wars: '#c6c9d2', bamboo: '#b3c7c6', kyoto: '#bfb9d2' }
  const ROAD = '#ffffff'; const SIDE = '#6d7d9266'; const GRASS = '#9dbab4'; const POND = '#86aec6'
  const icon = (box, body) => `<svg viewBox="${box}">${body}</svg>`; const line = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`
  const A = { icons: {
    pin: icon('0 0 20 26', `<path d="M10 24.6C5.6 18.6 2 14.2 2 9.6a8 8 0 0 1 16 0c0 4.6-3.6 9-8 15Z" fill="${RED}" ${line} stroke-width="2"/><circle cx="10" cy="9.6" r="3" fill="${PAPER}" ${line} stroke-width="1.5"/>`),
    flag: icon('0 0 22 26', `<path d="M4 24V3" fill="none" ${line} stroke-width="2.4"/><path d="M4 3.500h13.500L14 8l3.500 4.500H4Z" fill="${RED}" ${line} stroke-width="2"/>`),
    whale: icon('0 0 24 16', `<path d="M2 8C2 3.600 6 2 10 2.400c4 .4 6 3 8.200 3.200.4-1.600 0-2.800-1.400-4 2 0 3 .8 3.600 1.800.8-.8 1.800-1.200 3.200-1-.4 2-1.400 3-2.800 3.600C20.400 11 16 14.400 10.400 14.400 5 14.400 2 12 2 8Z" fill="#9db8c9" ${line} stroke-width="1.600"/><circle cx="6.200" cy="7.400" r="1.100" fill="${INK}"/>`),
    cat: icon('0 0 22 20', `<path d="M3 2.200 7.600 5a10 10 0 0 1 6.800 0L19 2.200c1 3 1 5.400.8 7.600C19.800 14.800 16 18 11 18s-8.800-3.200-8.800-8.200C2 7.600 2 5.200 3 2.200Z" fill="#dfe6ee" ${line} stroke-width="1.700"/><circle cx="7.600" cy="10.400" r="1.200" fill="${INK}"/><circle cx="14.400" cy="10.400" r="1.200" fill="${INK}"/>`),
    car: icon('0 0 24 16', `<path d="M1.800 11.400C1.800 8.600 3.400 7.800 6.200 7.300 8.600 4 10.600 2.400 14 2.400c3.400 0 5.600 2 7.200 4.700.8 1.200 1 2.600 1 4.300Z" fill="#23272f" ${line} stroke-width="1.700"/><path d="M8.600 7.200c1.400-1.800 2.600-2.800 5-2.900v2.800ZM15.200 4.400c1.800.2 3 1.100 4 2.700h-4Z" fill="#c9d6e4"/><circle cx="6.800" cy="12" r="2.300" fill="${PAPER}" ${line} stroke-width="1.500"/><circle cx="17.600" cy="12" r="2.300" fill="${PAPER}" ${line} stroke-width="1.500"/>`),
    train: icon('0 0 20 22', `<rect x="2.500" y="2" width="15" height="15" rx="4" fill="#b8c7d6" ${line} stroke-width="1.700"/><rect x="5" y="5" width="10" height="5.500" rx="1.200" fill="${PAPER}" ${line} stroke-width="1.300"/><path d="M6 17l-2 3.500M14 17l2 3.500" fill="none" ${line} stroke-width="1.700"/><circle cx="6.400" cy="13.700" r="1.200" fill="${INK}"/><circle cx="13.600" cy="13.700" r="1.200" fill="${INK}"/>`)
  } }

  const mix = (a, b, k) => { const v = a.map((q, i) => q + (b[i] - q) * k); const l = Math.hypot(...v); return v.map((q) => q / l) }
  // a line on the ball without its corners: laid out in even steps, then every point drawn towards its neighbours, again and again
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  function soft (list, step, times) {
    let p = [list[0]]; for (let i = 1; i < list.length; i++) { const n = Math.max(1, Math.round(apart(list[i - 1], list[i]) / step)); for (let k = 1; k <= n; k++) p.push(mix(list[i - 1], list[i], k / n)) }
    for (; times > 0; times--) p = p.map((v, i) => (i && i < p.length - 1 ? mix(v, mix(p[i - 1], p[i + 1], 0.5), 0.66) : v)); return p
  }
  let town = null; const wet = {}
  function plan () { // of each ward its five sides, in small steps; the railway; the avenue
    if (town) return town; const W = TokyoMap.WARDS
    const wards = W.map((w, i) => { const c = w.sides.map((s, k) => { const n = w.sides[(k + 1) % 5]; const v = [0, 1, 2].map((q) => w.y[q] + W[s.to].y[q] + W[n.to].y[q]); const l = Math.hypot(...v); return v.map((q) => q / l) }); return { color: WARD[w.key], edge: c.flatMap((a, k) => Array.from({ length: 7 }, (_, j) => mix(a, c[(k + 1) % 5], j / 7))), i } })
    const flat = (kind) => W.flatMap((w, i) => Sites.WARDS[w.key].squares.filter((q) => q[0] === kind).map(([, x, z, a, b]) => Array.from({ length: 56 }, (_, k) => TokyoMap.way(i, x + a * Math.cos(k * Math.PI / 28), z + b * Math.sin(k * Math.PI / 28)))))
    const streets = W.flatMap((w, i) => Sites.WARDS[w.key].streets.map(([points, half, what]) => ({ half, main: what === 'street', line: soft(points.flatMap(([x, z], k) => { const n = points[k + 1]; const m = n ? Math.ceil(Math.hypot(n[0] - x, n[1] - z) / 3) : 1; return Array.from({ length: m }, (_, j) => TokyoMap.way(i, n ? x + (n[0] - x) * j / m : x, n ? z + (n[1] - z) * j / m : z)) }), 0.012, 60) })))
    const ripple = W.flatMap((w, i) => Sites.WARDS[w.key].squares.filter((q) => q[0] === 'water').flatMap(([, x, z, a, b]) => { const all = []; for (let u = -a; u < a; u += 2.3) for (let v = -b; v < b; v += 1.5) if (Math.hypot(u / a, v / b) < 0.8) all.push(TokyoMap.way(i, x + u + (Math.round(v / 1.5) % 2) * 1.1, z + v)); return all }))
    const P = TokyoMap.rail.points; town = { wards, grass: flat('grass'), ponds: flat('water'), ripple, streets, plaza: flat('scramble'), zebra: W.flatMap((w, i) => Sites.WARDS[w.key].squares.filter((q) => q[0] === 'scramble').flatMap(([, x, z, a, b]) => [0.785, 2.356].map((t) => [-0.72, 0.72].map((k) => TokyoMap.way(i, x + a * k * Math.cos(t), z + b * k * Math.sin(t)))))), rail: P.filter((_, i) => i % 5 === 0).concat([P[0]]), road: soft(TokyoMap.avenue, 0.012, 160), high: Shuto.strips.map((q) => q.closed ? q.v.concat([q.v[0]]) : q.v) }; return town
  }
  function water (o) { // spots of water, spread evenly
    if (o.key === 'tokyo') return plan().ripple; if (wet[o.key]) return wet[o.key]; if (!Walk.data[o.key]) return []; const n = Math.round(o.r * o.r * 0.9 + 300); const all = []
    for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) * 2 / n; const r = Math.sqrt(1 - y * y); const a = i * 2.39996; const v = [r * Math.cos(a), y, r * Math.sin(a)]; if (Walk.at(o, v) === 0) all.push(v) } return (wet[o.key] = all)
  }
  // Of the other planets: evenly spread spots of what is water and of what one cannot walk through.
  const lands = {}
  function land (o) {
    if (lands[o.key]) return lands[o.key]; if (!Walk.data[o.key]) return { sea: [], built: [], each: 0 }; const n = Math.round(o.r * o.r * 16); const l = { sea: [], built: [], each: Math.sqrt(4 * Math.PI / n) * 0.72 }
    for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) * 2 / n; const r = Math.sqrt(1 - y * y); const a = i * 2.39996; const v = [r * Math.cos(a), y, r * Math.sin(a)]; const k = Walk.at(o, v); if (k === 0) l.sea.push(v); else if (k === 255) l.built.push(v) }
    const near = (l.each * 2.1) ** 2; l.built = l.built.filter((a, _, all) => { let n = 0; for (const b of all) if ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 < near && ++n > 5) return true; return false }); return (lands[o.key] = l) // houses, not lamps and trees
  }
  // c: the paper, its middle at 0, 0. s: { o, R, zoom, see(way) -> [right, up, near], big, you, ahead, line: the way to go }
  A.draw = (c, { o, R, zoom, see, lies, big, you, ahead, line: to }) => {
    const K = R * zoom; const thick = big ? 1.7 : 1; const at = (v) => { const p = see(v); return [p[0] * K, -p[1] * K, p[2]] }
    c.clearRect(-R - 2, -R - 2, R * 2 + 4, R * 2 + 4); c.save(); c.beginPath(); c.arc(0, 0, R - 1.5, 0, 7); c.clip(); c.globalAlpha = big ? 0.72 : 0.5; c.fillStyle = o.key === 'tokyo' ? PAPER : PLANET[o.key] || PAPER; if (o.key !== 'tokyo') c.fillRect(-R, -R, R * 2, R * 2); c.lineJoin = c.lineCap = 'round'
    const trace = (list) => { let on = false; c.beginPath(); for (const v of list) { const [x, y, near] = at(v); if (near < 0.02) { on = false; continue } if (on) c.lineTo(x, y); else c.moveTo(x, y); on = true } }
    const shape = (list) => { const p = list.map(at); if (p.every((q) => q[2] < 0)) return false; c.beginPath(); p.forEach(([x, y, near], i) => { if (near < 0) { const l = Math.hypot(x, y) || 1; x *= K / l; y *= K / l } if (i) c.lineTo(x, y); else c.moveTo(x, y) }); c.closePath(); return true }
    if (o.key === 'tokyo') {
      const t = plan()
      for (const w of t.wards) { // what lies round the back is laid along the rim
        if (!shape(w.edge)) continue; c.fillStyle = w.color; c.fill()
      }
      c.globalAlpha = 0.9; for (const w of t.wards) if (shape(w.edge)) { c.strokeStyle = '#ffffffb0'; c.lineWidth = 0.8 * thick; c.stroke() }
      for (const [list, color] of [[t.grass, GRASS], [t.ponds, POND]]) for (const p of list) if (shape(p)) { c.globalAlpha = 0.6; c.fillStyle = color; c.fill(); c.globalAlpha = 0.9 }
      // first the edges of all roads, then all roads: so they run into each other
      const lanes = big ? t.streets.map((q) => [q.line, (q.main ? 2.1 : 1.25) * K / o.r, ROAD]) : []; const main = [t.road, big ? 3.1 * K / o.r : 2.6, ROAD]
      const edge = big ? 1 : 0.7; for (const [l, w] of [...lanes, main]) { trace(l); c.strokeStyle = SIDE; c.lineWidth = w + edge * 2; c.stroke() } if (big) for (const p of t.plaza) if (shape(p)) { c.lineWidth = edge * 2; c.stroke(); c.fillStyle = ROAD; c.fill() }
      for (const [l, w, color] of [...lanes, main]) { trace(l); c.strokeStyle = color; c.lineWidth = w; c.stroke() }
      if (big) for (const p of t.zebra) { trace(p); c.lineCap = 'butt'; c.strokeStyle = '#8c9bb0aa'; c.lineWidth = 3 * K / o.r; c.setLineDash([0.75 * K / o.r, 0.75 * K / o.r]); c.stroke(); c.setLineDash([]); c.lineCap = 'round' }
      for (const [color, w] of [['#f4f8fb', 3.4], ['#5f8f8c', 1.9]]) for (const [i, l] of t.high.entries()) { trace(l); c.strokeStyle = color; c.lineWidth = w * thick * (i ? 0.7 : 1); c.stroke() } // the expressway
      trace(t.rail); c.strokeStyle = INK; c.lineWidth = 2.6 * thick; c.stroke(); c.strokeStyle = PAPER; c.lineWidth = 1.4 * thick; c.setLineDash([4 * thick, 4 * thick]); c.stroke(); c.setLineDash([])
    } else if (GlobeLand.has(o.key)) { c.globalAlpha = big ? 0.76 : 0.62; GlobeLand.paint(c, o.key, { R, K, lies, big, dense: c.getTransform().a }); c.globalAlpha = 0.9
    } else {
      const q = land(o); for (const [list, color] of [[q.sea, POND], [q.built, '#7f8ea3']]) { c.beginPath(); for (const v of list) { const [x, y, near] = at(v); if (near > 0.03) { const l = q.each * K; c.moveTo(x + l, y); c.ellipse(x, y, l, l, 0, 0, 6.2832) } } c.globalAlpha = 0.5; c.fillStyle = color; c.fill() } c.globalAlpha = 0.9
    }
    c.strokeStyle = '#ffffffcc'; c.lineWidth = 1.1 * thick; c.beginPath(); for (const v of water(o)) { const [x, y, near] = at(v); if (near > 0.08) { const l = (big ? 4.4 : 2.6) * near; c.moveTo(x - l, y); c.quadraticCurveTo(x - l / 2, y - l * 0.6, x, y); c.quadraticCurveTo(x + l / 2, y + l * 0.6, x + l, y) } } c.stroke()
    if (to.length > 1) { const w = big ? 5 : 2.6; c.setLineDash([0.01, w * 1.9]); for (const [color, more] of [[ROAD, w * 0.7], [RED, 0]]) { trace(to); c.strokeStyle = color; c.lineWidth = w + more; c.stroke() } c.setLineDash([]) } // dots, as on the ground
    if (you[2] > 0) { // which way you look
      const [x, y] = [you[0] * K, -you[1] * K]; const l = 21 * thick; c.beginPath(); c.moveTo(x, y); c.arc(x, y, l, ahead - Math.PI / 2 - 0.5, ahead - Math.PI / 2 + 0.5); c.closePath(); c.fillStyle = '#f0654a70'; c.fill()
    }
    c.globalAlpha = 1; const rim = c.createRadialGradient(0, 0, R * 0.8, 0, 0, R); rim.addColorStop(0, '#ffffff00'); rim.addColorStop(1, '#ffffff66'); c.fillStyle = rim; c.fillRect(-R, -R, R * 2, R * 2) // the edge of the glass
    c.restore(); c.beginPath(); c.arc(0, 0, R - 1.6, 0, 7); c.strokeStyle = '#ffffffd9'; c.lineWidth = big ? 2 : 1.6; c.stroke()
  }
  return A
})()
