// The other planets: puts their scenery up (prince.js, tokyo.js and so on, *_far.js for the far
// sides, tokyo_plan.js for all of Tokyo; the ground is ground.js) and lets the ones who live there live (friends.js, ../npcs.json). Those only have
// their lines, and speak when you come close.
/* global Built, THREE, Folk, Planet, Shapes, Sight, Shelters, Friends, Far, NPCS, Prince, Sponge, Wars, Tokyo, Bamboo, PrinceFar, SpongeFar, WarsFar, TokyoPlan, BambooFar, Kyoto, KyotoFar */
'use strict'
const Stories = (() => {
  const S = { friends: {}, scenes: {} }
  // what draws each planet: its front, its far side
  S.WORLDS = { prince: [() => Prince, () => PrinceFar], sponge: [() => Sponge, () => SpongeFar], wars: [() => Wars, () => WarsFar], tokyo: [() => Tokyo, () => ({ THINGS: TokyoPlan.things() })], bamboo: [() => Bamboo, () => BambooFar], kyoto: [() => Kyoto, () => KyotoFar] }
  S.scenery = (key) => { const [front, far] = S.WORLDS[key]; const s = new Shapes.Scene(key); if (key === 'tokyo' && window.Built) { s.layered(); if (Built.ready) { s.built = new Set(); s.later(() => Built.first(s)) } } s.later(() => front().build(s)); stop(key, s); Shelters.build(key, s); Far.fill(key, s, far().THINGS); if (s.built) s.later(() => Built.rest(s)); return s }
  function friend (root, key, { at, planet, yaw = Math.PI, up = 0 }) { // yaw: how they stand with nobody about; up: on what they stand
    const x = at[0] + 0.5; const z = at[2] + 0.5; const y = 64 + up
    const g = Friends[key](); g.position.set(x, y, z); Shapes.carry(g); root.add(g)
    const b = document.createElement('div'); b.className = 'soft bubble'; document.body.appendChild(b)
    S.friends[key] = { g, b, x, y, z, idle: yaw, yaw, tall: g.tall, until: 0, planet }
  }
  const BUS = { home: '大肥鱼\n巴士', bamboo: '大肥鱼\n巴士', tokyo: '大肥鱼\nバス', kyoto: '大肥鱼\nバス', sponge: 'WHALE\nBUS', wars: 'WHALE\nBUS', prince: 'Bus\nBaleine' }
  function stop (key, scene) { // the sign of the whale bus, with a bench to wait on
    const { stop, berth } = Planet.get(key); const mid = scene.mid
    scene.put(stop[0] - 0.5 - mid[0], stop[2] - 0.5 - mid[1], berth[3], (f) => {
      f.shade(0.35); f.lathe([[0.2, 0], [0.2, 0.05], [0.07, 0.12], [0.055, 2.1], [0, 2.1]], [0xd9e6ee, 0xffffff], 0, 0, 0); f.rod(0.47, 0.47, 0.07, 0x397eb8, 0, 2.45, 0, Math.PI / 2); f.rod(0.4, 0.4, 0.09, 0xffffff, 0, 2.45, 0, Math.PI / 2)
      for (const s of [1, -1]) f.turn(0, 2.42, s * 0.05, 0, s > 0 ? 0 : Math.PI, 0, 1, () => { f.egg(0.22, 0.15, 0.03, [0x2f6fa8, 0x5aa6dc], -0.04, 0, 0); f.egg(0.17, 0.06, 0.032, 0xffffff, -0.06, -0.07, 0); f.ball(0.014, 0x1d2c44, -0.17, 0.02, 0.028); for (const k of [1, -1]) f.egg(0.09, 0.035, 0.025, 0x4a93cc, 0.22, 0.09 + k * 0.035, 0, 0, 0, k * 0.6); f.tube([[-0.06, 0.15, 0], [-0.07, 0.24, 0], [-0.13, 0.25, 0]], 0.014, 0x8fd0f0) })
      f.soft(0.36, 0.46, 0.04, 0.02, 0xc1e5f5, 0, 1.6, 0.08); f.sign({ t: BUS[key] || BUS.home, at: [0, 1.6, 0.1025], w: 0.34, h: 0.42, bg: '#ffffff', fg: '#2f6fa8', dim: true, dots: 260 })
    })
  }
  S.stop = stop
  // worlds.js opens a planet when somebody is on their way there and closes it when all have left.
  S.open = (key) => { const s = S.scenes[key] = S.scenery(key); for (const [who, n] of Object.entries(NPCS)) if (n.planet === key) s.later(() => friend(s.root, who, n)); return s }
  S.close = (key) => { delete S.scenes[key]; for (const who in S.friends) if (S.friends[who].planet === key) { S.friends[who].b.remove(); delete S.friends[who] } if (key === 'tokyo') { Folk.close(); TokyoPlan.close() } }
  S.name = (key) => NPCS[key].name
  S.hush = () => { for (const f of Object.values(S.friends)) f.until = 0 }
  S.said = ({ who, text }) => { const f = S.friends[who]; if (!f) return; f.b.textContent = text; f.until = performance.now() + 3800 + text.length * 190 }
  // Draws only those of a planet who can be seen from where its scenery was just looked at from (Scene.seen, sight.js).
  S.seen = (key) => {
    const o = Planet.get(key)
    for (const f of Object.values(S.friends)) if (f.planet === key) {
      if (f.reach === undefined) { f.g.updateMatrixWorld(true); f.reach = Sight.reach(f.g, f.g.position) + 1; f.way = Planet.bend(new THREE.Vector3(f.x, f.y, f.z)).sub(new THREE.Vector3(...o.space)).normalize() }
      f.g.visible = f.reach === Infinity || Sight.stands(f.way.x, f.way.y, f.way.z, f.reach + f.y - 64, Sight.high(f.reach + f.y - 64))
    }
  }
  // They look at whoever is near, and talk only for ears close by. here: the planet looked at.
  S.tick = (t, dt, her, you, viewer, here, camera) => {
    Folk.eye = camera.position
    for (const [key, f] of Object.entries(S.friends)) {
      if (f.planet !== here && f.seen) continue; f.seen = true
      const g = f.g; const parts = g.parts
      const near = [her, you].filter((p) => p.placed && !p.riding && Math.hypot(p.pos.x - f.x, p.pos.z - f.z) < 7).sort((a, b) => Math.hypot(a.pos.x - f.x, a.pos.z - f.z) - Math.hypot(b.pos.x - f.x, b.pos.z - f.z))[0]
      const want = near ? Math.atan2(-(near.pos.x - f.x), -(near.pos.z - f.z)) : f.idle + Math.sin(t * 0.2) * 0.8; f.yaw += Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)) * (1 - Math.exp(-dt * 4)); g.rotation.y = f.yaw
      const talking = performance.now() < f.until; const lively = key === 'sponge' ? 1 : 0.35
      g.position.y = f.y + (talking ? Math.abs(Math.sin(t * 6)) * 0.1 * lively : 0); parts.head.rotation.z = Math.sin(t * (talking ? 4 : 1)) * (talking ? 0.08 : 0.03); if (key === 'droid') parts.head.rotation.y = Math.sin(t * (talking ? 5 : 0.7)) * (talking ? 0.7 : 0.4)
      for (const k of [1, -1]) if (parts['arm' + k]) parts['arm' + k].rotation.set(talking && k > 0 ? 1.1 + Math.sin(t * 7) * 0.4 : Math.sin(t * 1.4) * 0.06, 0, k * (talking && key === 'sponge' ? 0.9 : 0.14))
      if (parts.tail) parts.tail.rotation.set(-0.15 + Math.sin(t * 1.7) * 0.14, 0.25 + Math.sin(t * 1.1) * 0.25, Math.sin(t * 2.3) * 0.1)
      Shapes.move(g, f.x, f.y, f.z)
      const hears = talking && viewer.placed && Math.hypot(viewer.pos.x - f.x, viewer.pos.z - f.z) < 14; f.b.style.opacity = hears ? 1 : 0
      if (hears) S.over(f.b, new THREE.Vector3(f.x, f.y + f.tall + 0.25, f.z))
    }
  }
  return S
})()
window.Stories = Stories
