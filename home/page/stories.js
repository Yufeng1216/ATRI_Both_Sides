// The other planets: puts their scenery up (prince.js, tokyo.js and so on, *_far.js for the far
// sides; the ground is ground.js) and lets the ones who live there live (friends.js, ../npcs.json). Those only have
// their lines, and speak when you come close.
/* global THREE, Planet, Shapes, Friends, Far, NPCS, Prince, Sponge, Wars, Tokyo, Bamboo, PrinceFar, SpongeFar, WarsFar, TokyoFar, BambooFar */
'use strict'
const Stories = (() => {
  const S = { friends: {}, scenes: {} }
  // what draws each planet: its front, its far side
  S.WORLDS = { prince: [() => Prince, () => PrinceFar], sponge: [() => Sponge, () => SpongeFar], wars: [() => Wars, () => WarsFar], tokyo: [() => Tokyo, () => TokyoFar], bamboo: [() => Bamboo, () => BambooFar] }
  S.scenery = (key) => { const [front, far] = S.WORLDS[key]; const s = S.scenes[key] = new Shapes.Scene(key); front().build(s); stop(key, s); Far.fill(key, s, far().THINGS); return s }
  function friend (key, x, z, planet) {
    const g = Friends[key] ? Friends[key]() : S.WORLDS[planet][0]().friend(Friends.make); g.position.set(x, 64, z); Shapes.carry(g); S.root.add(g)
    const b = document.createElement('div'); b.className = 'soft bubble'; document.body.appendChild(b)
    S.friends[key] = { g, b, x, z, yaw: Math.PI, tall: g.tall, until: 0 }
  }
  function stop (key, scene) { // the sign of the whale bus, with a bench to wait on
    const { stop } = Planet.get(key); const mid = scene.mid
    scene.put(stop[0] - 0.5 - mid[0], stop[2] - 0.5 - mid[1], 0, (f) => {
      f.shade(0.35); f.lathe([[0.2, 0], [0.2, 0.05], [0.07, 0.12], [0.055, 2.1], [0, 2.1]], [0xd9e6ee, 0xffffff], 0, 0, 0); f.rod(0.47, 0.47, 0.07, 0x397eb8, 0, 2.45, 0, Math.PI / 2); f.rod(0.4, 0.4, 0.09, 0xffffff, 0, 2.45, 0, Math.PI / 2)
      for (const s of [1, -1]) f.turn(0, 2.42, s * 0.05, 0, s > 0 ? 0 : Math.PI, 0, 1, () => { f.egg(0.22, 0.15, 0.03, [0x2f6fa8, 0x5aa6dc], -0.04, 0, 0); f.egg(0.17, 0.06, 0.032, 0xffffff, -0.06, -0.07, 0); f.ball(0.014, 0x1d2c44, -0.17, 0.02, 0.028); for (const k of [1, -1]) f.egg(0.09, 0.035, 0.025, 0x4a93cc, 0.22, 0.09 + k * 0.035, 0, 0, 0, k * 0.6); f.tube([[-0.06, 0.15, 0], [-0.07, 0.24, 0], [-0.13, 0.25, 0]], 0.014, 0x8fd0f0) })
      f.soft(0.36, 0.46, 0.04, 0.02, 0xc1e5f5, 0, 1.6, 0.08); for (let i = 0; i < 4; i++) f.soft(0.24, 0.025, 0.01, 0.004, 0x5a93bd, 0, 1.74 - i * 0.09, 0.105)
    })
  }
  S.stop = stop
  S.build = (scene) => {
    S.root = new THREE.Group()
    for (const key in S.WORLDS) S.root.add(S.scenery(key).finish())
    for (const [key, n] of Object.entries(NPCS)) friend(key, n.at[0] + 0.5, n.at[2] + 0.5, n.planet)
    scene.add(S.root)
  }
  S.hush = () => { for (const f of Object.values(S.friends)) f.until = 0 }
  S.said = ({ who, text }) => { const f = S.friends[who]; if (!f) return; f.b.textContent = text; f.until = performance.now() + 3800 + text.length * 190 }
  // They look at whoever is near, and talk only for ears close by. here: the planet looked at.
  S.tick = (t, dt, her, you, viewer, night, here, camera) => {
    for (const key in S.scenes) { S.scenes[key].seen(camera, key === here); if (key === here || !S.seen) S.scenes[key].tick(t, dt, night) } // the far ones hold still
    S.seen = true
    for (const [key, f] of Object.entries(S.friends)) {
      const g = f.g; const parts = g.parts
      const near = [her, you].filter((p) => p.placed && !p.riding && Math.hypot(p.pos.x - f.x, p.pos.z - f.z) < 7).sort((a, b) => Math.hypot(a.pos.x - f.x, a.pos.z - f.z) - Math.hypot(b.pos.x - f.x, b.pos.z - f.z))[0]
      const want = near ? Math.atan2(-(near.pos.x - f.x), -(near.pos.z - f.z)) : Math.PI + Math.sin(t * 0.2) * 0.8; f.yaw += Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw)) * (1 - Math.exp(-dt * 4)); g.rotation.y = f.yaw
      const talking = performance.now() < f.until; const lively = key === 'sponge' ? 1 : 0.35
      g.position.y = 64 + (talking ? Math.abs(Math.sin(t * 6)) * 0.1 * lively : 0); parts.head.rotation.z = Math.sin(t * (talking ? 4 : 1)) * (talking ? 0.08 : 0.03); if (key === 'droid') parts.head.rotation.y = Math.sin(t * (talking ? 5 : 0.7)) * (talking ? 0.7 : 0.4)
      for (const k of [1, -1]) if (parts['arm' + k]) parts['arm' + k].rotation.set(talking && k > 0 ? 1.1 + Math.sin(t * 7) * 0.4 : Math.sin(t * 1.4) * 0.06, 0, k * (talking && key === 'sponge' ? 0.9 : 0.14))
      if (parts.tail) parts.tail.rotation.set(-0.15 + Math.sin(t * 1.7) * 0.14, 0.25 + Math.sin(t * 1.1) * 0.25, Math.sin(t * 2.3) * 0.1)
      Shapes.move(g, f.x, 64, f.z)
      const hears = talking && viewer.placed && Math.hypot(viewer.pos.x - f.x, viewer.pos.z - f.z) < 14; f.b.style.opacity = hears ? 1 : 0
      if (hears) S.over(f.b, new THREE.Vector3(f.x, 64 + f.tall + 0.25, f.z))
    }
  }
  return S
})()
window.Stories = Stories
