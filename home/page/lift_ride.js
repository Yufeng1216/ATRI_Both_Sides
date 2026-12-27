// The lifts of the tower by the bay and of the one in Roppongi, as one rides them (storeys.js knows where they stop, ../guest.js and ../levels.js move
// people): two doors that slide open for whoever stands before them and shut behind who goes in, a number over them that counts, the hum of the
// machine and a bell on arrival. Whoever gets in or out glides there; nobody jumps.
/* global Shapes, Sound, Storeys, THREE */
'use strict'
const LiftRide = (() => {
  const L = {}; const { max, min, sin, exp, abs, hypot } = Math; const SHUT = 0.75; const pm = [-1, 1]; const LIFTS = () => [Storeys.mansion, Storeys.tower]
  const label = (h, n) => parseInt(h.NAMES[n], 10) || 1; let people = () => []; const rides = new Map() // house → { from, to, t }
  L.who = (fn) => { people = fn }
  const apart = (p, q) => hypot(p.x - q.x, p.z - q.z)
  // somebody who stands in the cabin of that storey, or before its doors
  const seen = (h, n) => { const c = h.spots || (h.spots = h.HIGH.map((_, k) => [h.cabin(k), h.door(k)])); const [cabin, door] = c[n]; let inside = false; let before = false; for (const p of people()) { if (!p || !p.placed || p.pos.x > 5000 || abs(p.pos.y - cabin.y) > 1.2) continue; if (apart(p.pos, cabin) < 0.35) inside = true; else if (apart(p.pos, door) < 0.75) before = true } return [inside, before] }
  L.begin = (d) => { const h = LIFTS().find((q) => q.name === d.house); if (h) { rides.set(h.name, { from: d.from, to: d.to, t: 0, secs: d.secs || Storeys.SECS }); hum(d.secs || Storeys.SECS) } }
  // how far the doors of storey n stand open, 0..1
  L.open = (h, n) => { const r = rides.get(h.name); if (r) { const end = r.secs - r.t; if (n === r.from && r.t < r.secs / 2) return max(0, 1 - r.t / SHUT); if (n === r.to && r.t > r.secs / 2) return max(0, 1 - end / SHUT); return 0 } const [inside, before] = seen(h, n); return inside || before ? 1 : 0 }
  L.number = (h, n) => { const r = rides.get(h.name); if (!r) return label(h, n); const k = max(0, min(1, (r.t - SHUT) / (r.secs - 2 * SHUT))); const s = k * k * (3 - 2 * k); return Math.round(label(h, r.from) + (label(h, r.to) - label(h, r.from)) * s) }
  L.near = (p) => LIFTS().some((h) => h.HIGH.some((_, n) => { seen(h, n); return h.spots[n].some((q) => abs(p.pos.y - q.y) < 1.2 && apart(p.pos, q) < 0.4) })) // in a cabin, or just out of it
  L.tick = (dt) => { for (const [k, r] of rides) if ((r.t += dt) > r.secs + 0.2) rides.delete(k) }
  // while one rides: a little weight at the start and at the end
  L.sway = (p) => { for (const [name, r] of rides) { const h = LIFTS().find((q) => q.name === name); const c = seen(h, r.t < r.secs / 2 ? r.from : r.to)[0]; if (!c || !p) continue; const up = r.to > r.from ? 1 : -1; const go = exp(-(((r.t - SHUT - 0.25) / 0.3) ** 2)); const stop = exp(-(((r.t - r.secs + SHUT + 0.3) / 0.3) ** 2)); return -up * 0.035 * go + up * 0.03 * stop + 0.0025 * sin(r.t * 40) * (r.t > SHUT && r.t < r.secs - SHUT ? 1 : 0) } return 0 }

  // ----- the doors and the number, alive -----
  L.live = (h, n) => (g) => {
    const at = new THREE.Group(); at.position.set(h.LIFT.x, h.HIGH[n], h.LIFT.z); g.add(at); g.userData.passes = true
    const leaves = pm.map((s) => { const m = Shapes.form((f) => { f.as('room', () => { f.box(0.024, 2.04, 0.315, [0x8e9cab, 0xdfe7ee], 0, 1.02, 0); f.box(0.03, 1.9, 0.006, 0x9aa8b6, 0.002, 1.02, -s * 0.139); f.box(0.028, 0.02, 0.3, 0xc9a468, 0.002, 1.0, 0) }) }); m.position.set(0.455, 0, s * 0.159); at.add(m); return [m, s] })
    const c = document.createElement('canvas'); c.width = 128; c.height = 48; const x = c.getContext('2d'); const map = new THREE.CanvasTexture(c); map.encoding = THREE.sRGBEncoding; const mat = new THREE.MeshBasicMaterial({ map }); for (const [px, ry] of [[0.52, Math.PI / 2], [0.436, -Math.PI / 2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.165), mat); m.position.set(px, 2.2, 0); m.rotation.y = ry; at.add(m) }
    let open = 0; let shown = ''; const write = (t, up) => { x.fillStyle = '#141b2c'; x.fillRect(0, 0, 128, 48); x.fillStyle = '#ffdf9a'; x.font = '700 34px "Segoe UI", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, up ? 74 : 64, 26); if (up) { x.beginPath(); const y = up > 0 ? 12 : 36; x.moveTo(22, y); x.lineTo(34, y + up * 22); x.lineTo(10, y + up * 22); x.fill() } map.needsUpdate = true }
    return (t, dt) => { const to = L.open(h, n); open += (to - open) * (1 - exp(-dt * 7)); if (rides.has(h.name)) open = to; const s = open * open * (3 - 2 * open); for (const [m, k] of leaves) m.position.z = k * (0.159 + 0.285 * s); const r = rides.get(h.name); const w = L.number(h, n) + 'F'; const key = w + (r ? r.to - r.from : 0); if (key !== shown) { shown = key; write(w, r ? Math.sign(r.to - r.from) : 0) } }
  }
  L.add = (live) => { for (const h of LIFTS()) h.HIGH.forEach((_, n) => live(0.4, window.FamilyHomes.lit(L.live(h, n)), [h.place()])) }

  function hum (secs) {
    const { ctx } = Sound; if (!ctx || Sound.resting || !Sound.open()) return; const t = ctx.currentTime; const g = ctx.createGain(); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260; f.connect(g); g.connect(Sound.out); const go = secs - 2 * SHUT
    for (const hz of [47, 94.5, 141]) { const q = ctx.createOscillator(); q.type = 'triangle'; q.frequency.setValueAtTime(hz * 0.6, t + SHUT); q.frequency.linearRampToValueAtTime(hz, t + SHUT + 0.7); q.frequency.setValueAtTime(hz, t + SHUT + go - 0.7); q.frequency.linearRampToValueAtTime(hz * 0.6, t + SHUT + go); q.connect(f); q.start(t); q.stop(t + secs) }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + SHUT + 0.5); g.gain.setValueAtTime(0.07, t + SHUT + go - 0.5); g.gain.linearRampToValueAtTime(0, t + SHUT + go)
    for (const [hz, at] of [[880, 0], [698.5, 0.22]]) { const q = ctx.createOscillator(); const e = ctx.createGain(); q.frequency.value = hz; const s = t + SHUT + go + at; e.gain.setValueAtTime(0, s); e.gain.linearRampToValueAtTime(0.07, s + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, s + 1.1); q.connect(e); e.connect(Sound.out); q.start(s); q.stop(s + 1.2) }
  }
  return L
})()
window.LiftRide = LiftRide
