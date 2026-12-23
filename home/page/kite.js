// The kite, up whenever she holds its string; it hangs in the air ahead of her.
/* global THREE, Planet, Shapes */
'use strict'
window.Kite = (() => {
  let kite; let string; const N = 14; const at = new THREE.Vector3(); const from = new THREE.Vector3(); const p = new THREE.Vector3()
  return {
    up: () => !!kite && !!kite.parent && !!kite.parent.parent,
    build (group) {
      kite = Shapes.form((f) => {
        const half = (k, c, d) => { f.plate([[0, 0.95], [k * 0.66, 0.22], [0, 0.22]], 0.02, c, 0, 0, 0, 0, 0, 0, 0.006); f.plate([[0, 0.2], [k * 0.66, 0.2], [0, -0.95]], 0.02, d, 0, 0, 0, 0, 0, 0, 0.006) }
        half(1, 0x78bce8, 0xfffaf2); half(-1, 0xfffaf2, 0x5b8fd6); f.rod(0.02, 0.02, 1.36, 0xefdcbc, 0, 0.21, 0.02, 0, 0, Math.PI / 2); f.rod(0.02, 0.02, 1.95, 0xefdcbc, 0, 0, 0.02); f.star(0.17, 0xf6dc98, 0, 0.2, 0.05)
        const tail = []; for (let i = 0; i < 7; i++) tail.push([Math.sin(i * 1.3) * 0.14, -0.95 - i * 0.28, 0]); f.tube(tail, 0.01, 0xffffff); for (let i = 1; i < 7; i++) for (const k of [1, -1]) f.egg(0.11, 0.05, 0.02, i % 2 ? [0xf09db3, 0xfcd3dc] : [0x78bce8, 0xc1e5f5], tail[i][0] + k * 0.09, tail[i][1], 0, 0, 0, k * 0.4)
      }); Shapes.carry(kite); group.add(kite)
      const line = new THREE.BufferGeometry(); line.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const m = new THREE.LineBasicMaterial({ color: 0xffffff }); m.defines = { STRAIGHT: '' }; string = new THREE.Line(line, m); group.add(string)
    },
    tick (t, her) {
      const flying = /kite/.test(her.pose); kite.visible = string.visible = flying; if (!flying) return
      const s = Math.sin(her.yaw); const c = Math.cos(her.yaw)
      at.set(her.pos.x - s * 5 + Math.sin(t * 0.6) * 1.4, her.pos.y + 7.5 + Math.sin(t * 0.9) * 0.6, her.pos.z - c * 5); from.set(her.pos.x - s * 0.6, her.pos.y + 1.5, her.pos.z - c * 0.6)
      kite.position.copy(at); kite.rotation.set(-0.5, her.yaw, Math.sin(t * 0.8) * 0.3); Shapes.move(kite, at.x, at.y, at.z)
      const all = string.geometry.attributes.position; for (let i = 0; i < N; i++) { const k = i / (N - 1); p.lerpVectors(from, at, k); p.y -= Math.sin(k * Math.PI) * 0.9; Planet.bend(p); all.setXYZ(i, p.x, p.y, p.z) } all.needsUpdate = true
    }
  }
})()
