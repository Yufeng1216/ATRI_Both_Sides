// Which planets are really there. Only the ones she, you or the whale bus are on (or on their way
// to) are put up, a little every frame, and given back some time after everybody has left. All
// the others are a round disc each, deep at the rim, light within (ink.js), which is all one sees of
// another planet anyway (ink.js). So it does not matter how many planets there are.
/* global THREE, Planet, Props, Stories, Whale */
'use strict'
const Worlds = (() => {
  const W = {}
  const PATIENCE = 6 // seconds a planet is kept after the last one has gone
  const there = {}; const shapes = {}; let root = null
  W.build = (scene) => {
    root = new THREE.Group(); scene.add(root)
    const plain = new THREE.MeshBasicMaterial({ color: 0xffffff }); plain.defines = { STRAIGHT: '' }; const ball = new THREE.SphereGeometry(1, 128, 64)
    for (const o of Planet.LIST) { const m = shapes[o.key] = new THREE.Mesh(ball, plain); m.position.set(...o.space); m.scale.setScalar(o.r + 1); root.add(m); m.updateMatrixWorld(true) }
  }
  W.seen = (key, camera) => { there[key].s.root.visible = true; if (shapes[key]) shapes[key].visible = false; there[key].s.seen(camera, true); there[key].s.stir() } // before a picture from elsewhere on it
  W.scene = (key) => W.ready(key) ? there[key].s : null
  W.ready = (key) => !!there[key] && there[key].done
  const open = (key) => { const s = key === 'home' ? Props.open() : Stories.open(key); root.add(s.root); there[key] = { s, done: false, idle: 0 } }
  function close (key) {
    const { s } = there[key]; delete there[key]; if (key === 'home') Props.close(); else Stories.close(key)
    root.remove(s.root); s.root.traverse((o) => { if (!o.geometry) return; o.geometry.dispose(); for (const m of [].concat(o.material)) if (m.map) m.map.dispose() }) // (the materials themselves are next to nothing, and their programs are needed again)
  }
  // who: where people are, the one looked at first. soon: where the whale is taking somebody, in: how
  // many seconds are left for it.
  W.tick = (t, dt, night, here, who, camera) => {
    const r = Whale.ride; const want = [...new Set([here, ...who, ...(r ? [r.to] : [])])].filter((key) => Planet.LIST.some((o) => o.key === key))
    for (const key of want) if (!there[key]) { open(key); break }
    for (const key in there) { const w = there[key]; w.idle = want.includes(key) ? 0 : w.idle + dt; if (w.idle > PATIENCE) close(key) }
    const next = want.find((key) => there[key] && !there[key].done) // one after the other
    if (next) {
      const w = there[next]; const veiled = !document.body.classList.contains('ready')
      w.done = w.s.work(veiled ? 180 : next === here ? 30 : r && r.to === next && r.t > 6 ? 12 : 4); w.s.finish(w.done ? 0 : 45000)
    }
    for (const key in there) { const { s, done } = there[key]; s.seen(camera, key === here); if (key === here || !done) s.tick(t, dt, night) } // the far ones hold still
    // one that is finished is still only its shape from another planet; on the way there it turns into itself (Ink.others)
    Planet.LIST.forEach(({ key }, i) => { const real = W.ready(key) && (key === here || Ink.others[i].w < 0.98); if (there[key]) there[key].s.root.visible = real || !there[key].done; if (shapes[key]) shapes[key].visible = !real })
  }
  return W
})()
window.Worlds = Worlds
