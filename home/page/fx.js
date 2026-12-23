// Small things in the air: notes from the piano, soap bubbles, water drops, sparkles.
/* global THREE */
'use strict'
const Fx = (() => {
  const KINDS = { // colours, life, rise, spread, size, a second
    piano: [[0x397eb8, 0xf3a9ae, 0xeac477], 2.4, 0.75, 0.5, 0.075, 2.5], blow: [[0xc1e5f5, 0xffd9ec, 0xd9d2ff], 4.5, 0.5, 0.7, 0.13, 3],
    pour: [[0x9cd8f5], 0.55, -1.6, 0.15, 0.035, 14], dance: [[0xfff0c0, 0xffd3e2, 0xcdeeff], 1.5, 0.5, 0.9, 0.05, 5], hug: [[0xf3a9ae], 2, 0.45, 0.25, 0.06, 0.8],
    sleep: [[0xffffff], 3, 0.3, 0.1, 0.06, 0.5], paint: [[0x78bce8, 0xf3a9ae, 0xeac477], 1.2, 0.3, 0.3, 0.035, 1.5]
  }
  const all = []; const geo = new THREE.IcosahedronGeometry(1, 1); let due = 0
  function tick (scene, who, t, dt) {
    const kind = who.pose.split('+').find((p) => KINDS[p])
    due += kind ? KINDS[kind][5] * dt : 0
    while (due > 1) {
      due--
      const [colors, life, rise, spread, size] = KINDS[kind]
      let p = all.find((q) => q.left <= 0)
      if (!p) { if (all.length > 50) break; p = { left: 0, m: new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })), v: new THREE.Vector3() }; all.push(p); scene.add(p.m) }
      const ahead = { pour: 1.0, blow: 0.6, piano: 0.7, paint: 0.8 }[kind] || 0.1; const r = () => Math.random() - 0.5
      p.left = p.life = life * (0.7 + Math.random() * 0.6); p.size = size * (0.7 + Math.random() * 0.7); p.m.material.color.set(colors[Math.floor(Math.random() * colors.length)]); p.clear = kind === 'blow'
      p.m.position.set(who.pos.x - Math.sin(who.yaw) * ahead + r() * 0.2, who.pos.y + { pour: 0.75, sleep: 0.5, dance: 0.8, blow: 1.55, paint: 1.2 }[kind] + 0 || who.pos.y + 1.3, who.pos.z - Math.cos(who.yaw) * ahead + r() * 0.2)
      p.v.set(r() * spread, rise * (0.7 + Math.random() * 0.6), r() * spread)
    }
    for (const p of all) {
      p.left -= dt; p.m.visible = p.left > 0; if (!p.m.visible) continue
      p.m.position.addScaledVector(p.v, dt); const k = p.left / p.life
      p.m.scale.setScalar(p.size * Math.min(1, (1 - k) * 6)); p.m.material.opacity = Math.min(1, k * 2.5) * (p.clear ? 0.5 : 0.9); p.m.updateMatrixWorld(true)
    }
  }
  return { tick }
})()
window.Fx = Fx
