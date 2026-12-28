// Which planets are really there. Only the ones she, you or the whale bus are on (or on their way
// to) are put up, a little every frame, and given back some time after everybody has left. None
// is seen from another (apart.js), so it does not matter how many planets there are.
/* global Apart, Built, Bullet, NearFirst, Redress, Shinkansen, Sky, TokyoPlan, WeatherShow, THREE, Planet, Props, Stories, Whale */
'use strict'
const Worlds = (() => {
  const W = {}; const PEOPLE = () => window.homePeople || []
  const PATIENCE = 6 // seconds a planet is kept after the last one has gone
  const there = {}; const shapes = {}; let root = null
  W.build = (scene) => {
    root = new THREE.Group(); scene.add(root)
    const plain = new THREE.MeshBasicMaterial({ color: 0xffffff }); plain.defines = { STRAIGHT: '' }; const ball = new THREE.SphereGeometry(1, 128, 64)
    for (const o of Planet.LIST) { const m = shapes[o.key] = new THREE.Mesh(ball, plain.clone()); m.material.defines = plain.defines; m.material.color.setHex(o.tint).convertSRGBToLinear(); m.position.set(...o.space); m.scale.setScalar(o.r + 1); root.add(m); m.updateMatrixWorld(true) }
  }
  W.seen = (key, camera) => { there[key].s.root.visible = true; if (shapes[key]) shapes[key].visible = false; there[key].s.seen(camera, true); Stories.seen(key); there[key].s.stir() } // before a picture from elsewhere on it
  W.scene = (key) => W.ready(key) ? there[key].s : null
  W.things = (key) => (there[key] ? [there[key].s.root] : []) // what of it is hung up here
  // Where everything is now. Thousands of things of a city stand still for good: those are reckoned out once.
  // A city leaves several hundred megabytes behind that nobody needs any more; Edge would clear them away in its own good time (app/home_world.py lets us ask)
  const tidy = () => { if (window.gc) for (const ms of [1500, 9000]) setTimeout(() => { try { window.gc({ type: 'major', execution: 'async' }) } catch { window.gc() } }, ms) }
  const lay = (g) => { g.updateMatrix(); g.matrixWorld.multiplyMatrices(g.parent.matrixWorld, g.matrix) }
  let turn = 0 // whoever moves where nobody sees it is reckoned out only now and then
  W.place = () => {
    turn++
    lay(root); for (const key in shapes) lay(shapes[key])
    for (const key in there) { const { s } = there[key]; lay(s.root); for (const list of [s.root.children, s.small.children]) for (const m of list) if (m === s.small) lay(m); else if (!m.userData.lies) { if (m.visible || !m.userData.laid || (turn + m.id) % 8 === 0) { m.updateMatrixWorld(true); m.userData.laid = true } } else if (!m.userData.laid) { m.updateMatrixWorld(true); m.userData.laid = true } }
  }
  W.there = (key) => there[key] ? there[key].s : null; W.scenery = (key) => there[key].s; W.root = () => root // piecemeal.js
  W.ready = (key) => !!there[key] && (there[key].done || !!there[key].near) // near: all there is round about is there, the rest is on its way (near_first.js)
  W.whole = (key) => !!there[key] && there[key].done
  W.feet = () => null // where one stands (home.js)
  const open = (key) => { Sky.need(key); const s = key === 'home' ? Props.open() : Stories.open(key); root.add(s.root); there[key] = { s, done: false, idle: 0 } }
  function close (key) {
    const { s, warm } = there[key]; if (warm) warm.close(); delete there[key]; tidy(); if (key === 'home') Props.close(); else Stories.close(key)
    root.remove(s.root); s.root.traverse((o) => { if (!o.geometry) return; o.geometry.dispose(); for (const m of [].concat(o.material)) if (m.map) m.map.dispose() }) // (the materials themselves are next to nothing, and their programs are needed again)
  }
  // Draw a triangle with the real buffers and lights, even for things out of sight.
  function prepare (s, renderer, camera) {
    const scene = new THREE.Scene(); scene.onBeforeRender = () => {}; scene.autoUpdate = false
    const main = root.parent; scene.fog = main.fog; scene.environment = main.environment
    const lights = []; main.traverseVisible((m) => { if (m.isLight) lights.push(m) })
    const target = new THREE.WebGLRenderTarget(1, 1); target.texture.encoding = renderer.outputEncoding
    s.berth = Planet.bend(new THREE.Vector3(...s.o.stop)); s.stop = s.berth.clone().sub(new THREE.Vector3(...s.o.space)).normalize()
    const next = [0, 0]; const queue = WeatherShow.particles().map((m) => ({ m, near: 0 })); const waiting = []; const painting = []; const compiled = new Set()
    let survey = null; const near = s.order ? { put: false, there: false } : null; let merge = null; let built = false; let finished = false; let lastMerge = performance.now()
    const standing = () => !!near && near.there
    function collect () {
      const old = queue.length
      for (const [i, group] of [s.root, s.small].entries()) while (next[i] < group.children.length) {
        const g = group.children[next[i]++]; if (g === s.small) continue
        const p = g.children[0] && g.children[0].position
        const distance = g.userData.carry && p ? s.way(p.x, p.z).distanceToSquared(s.stop) : 0
        g.traverse((m) => {
          if (!m.geometry || !m.material) return
          const near = m.userData.lies ? m.userData.lies[0].distanceToSquared(s.stop) : m.userData.stopDistance ?? distance
          if (standing() && m.userData.stopDistance !== undefined) { m.userData.held = true; m.visible = false } // a sheet of signs shows once the card has it: else dozens would go there with one picture
          queue.push({ m, near })
        })
      }
      if (old !== queue.length) queue.sort((a, b) => b.near - a.near)
    }
    function upload (end, veiled) {
      if (!queue.length) return
      let bytes = 0; let draws = 0
      const prev = renderer.getRenderTarget(); const flat = Vr.on ? Stereo.alike(target) : null // with a headset on: made ready for both eyes
      try {
        renderer.setRenderTarget(target)
        while (queue.length && performance.now() < end && (veiled || (bytes < 5000000 && draws < 40))) {
          const job = queue.pop(); const m = job.m; const map = m.material.map
          if (map && map.pending) {
            if (!map.paint) { waiting.push(job); continue }
            painting.push(job); continue
          }
          const g = m.geometry; const count = g.drawRange.count
          const q = m.isPoints ? new THREE.Points(g, m.material) : new THREE.Mesh(g, m.material); q.frustumCulled = false
          scene.children = [...lights, q]
          if (!compiled.has(m.material)) { renderer.compile(scene, camera); compiled.add(m.material) }
          if (map && map.image) { bytes += map.image.width * map.image.height * 4; renderer.initTexture(map) }
          for (const a of Object.values(g.attributes)) if (a.array) bytes += a.array.byteLength
          draws++; if (m.userData.held) { m.userData.held = false; m.visible = true }
          g.drawRange.count = 3
          try { W.draw(scene, camera) } finally { g.drawRange.count = count }
        }
      } finally { renderer.setRenderTarget(prev); if (flat) flat() }
    }
    // Only the animation frame touches WebGL. Between frames keep feeding it.
    function script (end) {
      while (!finished && performance.now() < end) {
        if (near && near.put && !near.there && painting.length) break // what is close by comes first
        if (merge) {
          if (merge.next().done) { merge = null; finished = built; lastMerge = performance.now(); if (near && near.close) near.put = true }
        } else if (near && !near.close && s.order.close) { near.close = true; merge = s.merge(0)
        } else if (near && near.put && !near.there && s.files) { break // ready made (built.js): nothing more till one is let in
        } else if (near && near.put && !near.there && !built) { built = s.work(Math.max(1, Math.min(8, end - performance.now()))); if (s.waits) break
        } else if (built || performance.now() - lastMerge >= 100) {
          merge = s.merge(built ? 0 : 45000)
        } else {
          const left = end - performance.now()
          if (left <= 0) break
          built = s.work(left); if (s.waits) break // for the disk (built.js)
        }
      }
      while (painting.length && performance.now() < end) {
        const job = painting[painting.length - 1]; const map = job.m.material.map
        if (!map.pending) { queue.push(painting.pop()); continue }
        map.paint()
      }
    }
    const channel = new MessageChannel()
    let queued = false
    function schedule () {
      if (queued || (finished && !painting.length)) return
      queued = true
      if (s.waits) setTimeout(() => channel.port1.onmessage(), 8); else channel.port2.postMessage(0) // (the disk)
    }
    channel.port1.onmessage = () => {
      queued = false
      script(performance.now() + 4)
      schedule()
    }
    function work (ms, veiled, flight) {
      const end = performance.now() + ms
      script(end - (queue.length ? ms * 0.4 : 0.6))
      collect()
      for (let i = waiting.length - 1; i >= 0; i--) {
        const map = waiting[i].m.material.map
        if (!map.pending || map.paint) queue.push(waiting.splice(i, 1)[0])
      }
      const check = renderer.debug.checkShaderErrors
      renderer.debug.checkShaderErrors = false
      try { upload(end, veiled) } finally { renderer.debug.checkShaderErrors = check }
      if (near && near.put && !near.there && !queue.length && !waiting.length && !painting.length) near.there = s.order.there = true
      if (flight) schedule()
      if (!finished || queue.length || waiting.length || painting.length) return false
      if (!survey) survey = WeatherShow.survey(renderer, W.draw, s.root)
      for (let n = 0; performance.now() < end && (veiled || n < 5); n++) {
        const step = survey.next(); if (step.done) return true
        if (step.value) break
      }
      return false
    }
    return { work, near: () => !!near && near.there, close () { channel.port1.close(); channel.port2.close(); if (survey) survey.return(); target.dispose() } }
  }

  W.prepare = prepare // redress.js

  // who: where people are, the one looked at first. soon: where the whale is taking somebody, in: how
  // many seconds are left for it.
  W.tick = (t, dt, night, here, who, camera, renderer) => {
    const r = Whale.ride && (Whale.ride.you || Whale.ride.her) ? Whale.ride : null; const want = [...new Set([...(r && r.to === 'tokyo' ? [r.to] : []), here, ...who, ...Bullet.wants(PEOPLE()), ...(r ? [r.to] : [])])].filter((key) => Planet.LIST.some((o) => o.key === key))
    for (const key of want) if (!there[key] && (key !== 'tokyo' || ((!window.Built || Built.known) && (here !== key || W.feet())))) { open(key); break }
    for (const key in there) { const w = there[key]; w.idle = want.includes(key) || (Apart.pair(key) && Apart.pair(here)) ? 0 : w.idle + dt; if (w.idle > PATIENCE) close(key) } // Tokyo and Kyoto are kept, both of them, for whoever goes to and fro by train
    const next = want.find((key) => there[key] && !there[key].done) // one after the other
    if (next) {
      const w = there[next]; const veiled = !document.body.classList.contains('ready') || !!Vr.hold // (hold: dark in the headset till all is there)
      if (next === 'tokyo') {
        const flight = r && r.to === next; const rail = here !== next && Bullet.wants(PEOPLE()).includes(next); const deals = TokyoPlan.deals
        if (!w.warm) { if ((veiled || rail) && !flight && deals) { const o = Planet.get(next); w.s.order = NearFirst.from(() => { const p = rail ? Shinkansen.platform(next) : W.feet(); return p && Planet.of(p.x) === o ? p : null }, deals) } w.warm = prepare(w.s, renderer, camera) }
        if (flight && r.late) w.late = true
        w.done = w.warm.work(veiled ? 180 : Vr.on ? (flight || rail ? 6 : 2.5) : w.late ? 14 : flight || rail ? 10.5 : w.near ? 6 : 5, veiled, !Vr.on && (flight || rail || w.late)); w.near = w.near || (!!w.warm.near && w.warm.near())
        if (w.done) { w.warm.close(); w.warm = null; tidy() }
      } else {
        w.done = w.s.work(veiled ? 180 : next !== here && Bullet.wants(PEOPLE()).includes(next) ? 12 : next === here ? 30 : r && r.to === next && r.t > 6 ? 12 : 4); w.s.finish(w.done ? 0 : 45000)
      }
    }
    if (next && Vr.can) VrRound.keep(next, there[next].s)
    if (!next && !(window.Redress && Redress.busy)) Sky.idle(3)
    if (window.Redress && !next) Redress.tick(camera, renderer)
    for (const key in there) { const { s, done } = there[key]; const near = key === here || Apart.share[key] > 0; s.seen(camera, near); Stories.seen(key); if (near || !done) { if (Vr.skip('town')) there[key].owed = (there[key].owed || 0) + dt; else { s.tick(t, dt + (there[key].owed || 0), night); there[key].owed = 0 } } } // the far ones hold still
    // a plain ball only where one stands already while it is still being put up
    Planet.LIST.forEach(({ key }) => { const real = W.ready(key) && !Apart.hidden(key); if (there[key]) there[key].s.root.visible = real || (key !== 'tokyo' && !there[key].done && !Apart.hidden(key)); if (shapes[key]) shapes[key].visible = !real && !Apart.hidden(key)
      const ground = !Apart.hidden(key) && !(shapes[key] && shapes[key].visible); for (const m of Sky.about(key)) if (!m.userData.key) m.visible = ground }) // else its hills stick out of the round disc
  }
  return W
})()
window.Worlds = Worlds
