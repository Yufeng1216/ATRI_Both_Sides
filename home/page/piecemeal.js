// A small picture taken from elsewhere (car_rear.js, car_mirrors.js) costs as much work as the window itself. Done at one go it makes
// one frame in three late, and that is felt. So it is drawn in pieces, one with each frame, onto a sheet nobody sees yet, and shown
// once it is whole: first the sky and most of what stands still, then the rest of it
// and whatever moves by itself, last people and what one looks through.
/* global Planet, Sight, Sky, THREE, Worlds */
'use strict'
const Piecemeal = (() => {
  const P = { busy: false, PARTS: 3 }; const EARLY = 21; const UP = new THREE.Vector3(0, 1, 0); const only = new THREE.Layers(); only.set(EARLY); const all = new THREE.Layers()
  // two sheets, by turns: one is shown, the other is worked at
  P.pair = (w, h, more = () => {}) => [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); more(t.texture); return t })
  // eye: a camera that stays as it is till the last piece; up: which way is up there; hide: groups that are not in it; done(sheet): it is whole
  P.start = (scene, key, eye, up, sheets, hide, done) => {
    const s = Worlds.scenery(key); const job = { scene, key, eye, turn: new THREE.Quaternion().setFromUnitVectors(UP, up), sheets, hide, done, part: 0, s, still: [], late: [], moved: [], movers: null }; return job
  }
  const without = (groups, fn) => { const were = groups.map((g) => { const was = g.visible; g.visible = false; return was }); try { return fn() } finally { groups.forEach((g, i) => { g.visible = were[i] }) } }
  // what can be seen from there, and in which piece it comes
  function sort (job) {
    const { s, scene, eye } = job; Worlds.seen(job.key, eye); job.movers = [...s.root.children, ...s.small.children].filter((m) => !m.userData.lies && m !== s.small && !s.loose.includes(m)).map((m) => [m, m.visible]); job.root = s.root.visible; job.small = s.small.visible; const still = []; let much = 0
    const size = (m) => (m.geometry.index || m.geometry.attributes.position).count + 6000 // each is some work by itself, however small
    for (const list of [s.root.children, s.small.children]) for (const m of list) if (m.userData.lies && m.visible && m.geometry) { if (m.material.transparent) job.late.push(m); else { still.push(m); much += size(m) } }
    still.sort((a, b) => a.userData.near - b.userData.near); const parts = P.PARTS - 1; let i = 0; let had = 0; job.still = Array.from({ length: parts }, () => [])
    for (const m of still) { job.still[i].push(m); had += size(m); if (had > much * 0.75 && i < parts - 1) i++ }
    scene.traverse((o) => { if (o.isLight) o.layers.enable(EARLY) }) // the same lamps in every piece, else all materials would be made anew
  }
  const chunks = (s, fn) => { for (const list of [s.root.children, s.small.children]) for (const m of list) if (m.userData.lies) fn(m) }
  // one more piece; true once the picture is whole
  P.step = (renderer, draw, job) => {
    const { s, scene, eye, part } = job; const last = part === P.PARTS - 1; const target = job.sheets[1]; const auto = scene.autoUpdate; const clear = renderer.autoClear
    without(job.hide, () => Sky.from(job.key, job.turn, eye.position, () => {
      if (!part) sort(job); s.root.visible = job.root; s.small.visible = job.small; chunks(s, (m) => { m.visible = false })
      const put = () => { for (const [m, seen] of job.movers) m.visible = seen }
      const mine = last ? job.late : job.still[part]; for (const m of mine) m.visible = true
      const early = last ? [] : [...mine]; if (!part) for (const m of scene.children) if (m.renderOrder < 0) early.push(m)
      if (last) { put(); Sight.take(eye, Planet.get(job.key), false); s.stir() }
      if (part && !last) { put(); for (const [g, seen] of job.movers) if (seen) g.traverseVisible((m) => { if (m.isMesh && !m.material.transparent && !(m.renderOrder > 0)) job.moved.push(m) }); early.push(...job.moved) }
      for (const m of early) m.layers.enable(EARLY); if (last) for (const m of job.moved) m.layers.set(EARLY); eye.layers.mask = (last ? all : only).mask
      for (const m of scene.children) if (m !== Worlds.root()) m.updateMatrixWorld() // the sky has just turned; the city is where it was
      const ground = scene.background; if (part) scene.background = null // else it wipes the sheet again
      scene.autoUpdate = false; renderer.autoClear = !part; P.busy = true
      const behind = last ? scene.children.filter((m) => m.renderOrder < 0 && m.visible) : []; for (const m of behind) m.visible = false // the sky is there already
      try { renderer.setRenderTarget(target); draw(scene, eye) } finally { P.busy = false; scene.background = ground; renderer.setRenderTarget(null); renderer.autoClear = clear; scene.autoUpdate = auto; for (const m of early) m.layers.disable(EARLY); for (const m of behind) m.visible = true; if (last) for (const m of job.moved) m.layers.set(0) }
    }))
    job.part++; if (!last) return false
    job.sheets.reverse(); job.done(job.sheets[0]); return true
  }
  // Who wants a picture, how often (ms), and how to begin one. The pieces are spread so evenly that every picture still comes in time.
  const wanted = new Map(); let now = 0; let due = 0
  P.want = (name, each, begin) => { const w = wanted.get(name); if (w) { w.begin = begin; w.on = true } else wanted.set(name, { each, begin, on: true, last: -1e9, job: null }) }
  // after each picture of the window: goes on with whoever has waited longest, two pieces at the most
  P.run = (renderer, draw) => {
    const t = performance.now(); const gap = Math.min(60, t - now); now = t; for (const [name, w] of wanted) if (!w.on) wanted.delete(name); if (!wanted.size) { due = 0; return }
    for (const w of wanted.values()) { due += gap * P.PARTS / w.each; w.on = false } due = Math.min(due, 2.99)
    while (due >= 1) {
      let w = null; for (const x of wanted.values()) if (x.job ? !(w && w.job) : !(w && w.job) && t - x.last >= x.each * 0.8 && (!w || x.last < w.last)) w = x; if (!w) { due = Math.min(due, 1); return }
      if (!w.job) { w.last = t; w.job = w.begin() } due--; if (P.step(renderer, draw, w.job)) w.job = null
    }
  }
  return P
})()
window.Piecemeal = Piecemeal
