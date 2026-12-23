// Her home: puts up what the other files draw (home_house.js, garden.js, shore.js, meadow.js,
// home_far.js) and moves what goes with her: the quilt, the swing, the sailing boat, the kite.
// Props.build(scene) puts it there; Props.paint(rows) shows her latest picture on the easel and
// on the wall at home.
/* global THREE, Shapes, House, Garden, Shore, Meadow, HomeFar, Far, Stories, Kite */
'use strict'
const Props = (() => {
  const art = { canvas: null, texture: null }
  const P = {}

  // Her picture: 12 rows of 12 letters, from the model.
  const INK = { w: '#fffdf6', b: '#397eb8', s: '#8fcdf2', d: '#24466b', p: '#f3a9ae', r: '#e2525f', y: '#f6d77a', o: '#f0a765', g: '#8fc4a0', e: '#4f8f6b', v: '#b7a7e6', k: '#3b3f4c', n: '#c9a27a', '.': '#fffdf6' }
  const FIRST = ['ssssssssssss', 'sswwsssssyys', 'swwwwsssyyyy', 'sssssssssyys', 'sssssswsssss', 'ssssswwsssss', 'sssswwwsssss', 'bbbbkwwbbbbb', 'bbnnnnnnbbbb', 'bbbnnnnbbbbb', 'dbbbbbbbbbdb', 'bbdbbbbdbbbb']
  function paint (rows) {
    rows = Array.isArray(rows) ? rows : FIRST; const c = art.canvas.getContext('2d')
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { c.fillStyle = INK[String(rows[y] || '')[x]] || INK.w; c.fillRect(x, y, 1, 1) }
    art.texture.needsUpdate = true
  }

  function picture (scene, x, y, z, ry, size) { // on the easel, on the wall
    scene.mover((g) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), art.material); m.rotation.order = 'YXZ'; m.rotation.set(ry[0], ry[1], 0); g.position.set(x, y, z); g.add(m); return null })
  }

  P.paint = (rows) => { if (art.canvas) paint(rows) }
  P.build = (scene) => {
    art.canvas = document.createElement('canvas'); art.canvas.width = art.canvas.height = 12; art.texture = new THREE.CanvasTexture(art.canvas); art.texture.magFilter = art.texture.minFilter = THREE.NearestFilter; art.material = new THREE.MeshLambertMaterial({ map: art.texture })
    const s = P.scene = new Shapes.Scene('home', [0, 0]); s.ground = Meadow.floor
    House.build(s); P.swing = Garden.build(s).swing; P.boat = Shore.build(s).boat; Meadow.build(scene, s); Stories.stop('home', s); Far.fill('home', s, HomeFar.THINGS)
    const e = Math.PI + 0.35; picture(s, -8.5 + Math.sin(e) * 0.105, 1.4, 4.4 + Math.cos(e) * 0.105, [-0.1, e], 1.02)
    s.put(5.03, -4, Math.PI / 2, (f) => { f.soft(0.96, 0.96, 0.05, 0.03, [0xd3a552, 0xf6dc98], 0, 2.35, 0); f.ball(0.05, 0xf6dc98, 0, 2.86, 0.01) }); picture(s, 5.075, 2.35, -4, [0, Math.PI / 2], 0.82)
    s.mover((g) => { g.position.set(6.1, 0.86, -5.8); g.add(House.quilt()); P.quilt = g; return null }); P.quilt.visible = false
    paint(null); P.group = s.finish(); Kite.build(P.group); scene.add(P.group)
  }
  P.tick = (t, dt, night, her, here) => {
    if (here === 'home' || !P.seen) { // from the other planets it is only looked at from afar
      P.seen = true; P.quilt.visible = her.pose.includes('sleep')
      P.swing.rotation.x = her.pose.includes('swing') ? Math.sin(t * 2) * 0.5 : Math.sin(t * 0.9) * 0.05
      const b = P.boat; if (her.pose.includes('sail')) { b.position.x = her.pos.x; b.position.z = her.pos.z; b.rotation.y = her.yaw }
      b.position.y = -1.05 + Math.sin(t * 1.4) * 0.05; b.rotation.z = Math.sin(t * 1.1) * 0.05
      P.scene.tick(t, dt, night)
    }
    Kite.tick(t, her)
  }
  return P
})()
window.Props = Props
