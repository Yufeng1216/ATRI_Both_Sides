// At the computer in the tower with a headset on (computer.js: this computer's own desktop). Before it: RT and you are at it, LT brings its picture up
// close. At it: right stick the mouse (LT held: slowly), A or RT its left button, B the right one, left stick rolls, what you say with LB is typed, X Enter,
// RB takes a letter back, the cross the arrows, View Esc, Y nearer; Menu, or the left stick pressed, and you are away from it, whatever goes on.
// The picture hangs before you and stays nowhere: it is no part of the world, so nobody else in there sees it.
/* global THREE, Computer, VrHands, Talk, socket */
'use strict'
window.VrDesk = (() => {
  const D = { near: false, zoom: 1 }; let was = []; let rest = [0, 0, 0]; let first = 0; let mesh = null; let arrow = null; let yaw = null; let listens = false; let parting = false; const mid = { x: 0.5, y: 0.5 }
  const send = (d) => Computer.send(d); const KEYS = { 2: 'enter', 5: 'backspace', 8: 'escape', 12: 'up', 13: 'down', 14: 'left', 15: 'right' }
  const soft = (a) => { const k = Math.max(0, (Math.abs(a) - 0.12) / 0.88); return Math.sign(a) * k * k * (0.35 + 0.65 * k) }
  D.leave = () => { if (Computer.held) send({ leave: true }); D.near = false }

  // the pad, before anybody else gets it. true: it is for the computer alone
  D.takes = (g, dt) => {
    if (!Computer.on) { D.near = false; was = []; return false } if (!listens) { listens = true; socket.on('desk_heard', (d) => { if (Computer.held && d && d.text) send({ text: d.text }) }) }
    const down = [...g.buttons].map((b, i) => (i === 6 || i === 7 ? b.value > 0.45 : b.pressed)); const struck = (i) => down[i] && !was[i]; const let_go = (i) => !down[i] && was[i];
    if (!Computer.held) { // before it
      if (parting) { was = down; if (down.some((x) => x)) return true; parting = false } // the press that led away from it opens nothing else
      if (struck(7)) { D.near = true; first = performance.now(); send({ enter: 'anyway' }) } else if (struck(6) || (D.near && struck(3))) D.near = !D.near; was = down; return D.near && down[7]
    }
    if (struck(9) || struck(10)) { D.leave(); parting = true; was = down; return true }
    const slow = down[6] ? 0.25 : 1 / Math.sqrt(D.zoom); const wide = (Computer.screen().info || {}).wide || 1920; const [, ly, rx, ry] = g.axes
    rest[0] += soft(rx) * wide * 0.8 * dt * slow; rest[1] += soft(ry) * wide * 0.8 * dt * slow; const step = [Math.trunc(rest[0]), Math.trunc(rest[1])]; if (step[0] || step[1]) { rest[0] -= step[0]; rest[1] -= step[1]; send({ move: step }) }
    rest[2] -= soft(ly) * 14 * dt; if (Math.abs(rest[2]) >= 0.25) { const n = Math.trunc(rest[2] * 4) / 4; rest[2] -= n; send({ wheel: n }) }
    const left = down[0] || (down[7] && performance.now() - first > 400); if (left !== !!D.left) { D.left = left; send({ button: 'left', down: left }) } if (struck(1) || let_go(1)) send({ button: 'right', down: down[1] })
    for (const i in KEYS) if (struck(i)) send({ key: KEYS[i] }); if (struck(3)) D.zoom = D.zoom === 1 ? 2 : 1; if (struck(4)) Talk.emit('voice', { text: 'desk' }); was = down; return true
  }

  // the same with the pad before the flat window (gamepad.js): RT and LT are the mouse there (computer.js) until you are at it
  D.flat = (g, dt) => {
    if (Computer.held) return D.takes(g, dt); was = [...g.buttons].map((b, i) => (i === 6 || i === 7 ? b.value > 0.45 : b.pressed)); first = performance.now()
    if (parting && was.some((x) => x)) return true; parting = false; return false
  }

  const names = (t) => (VrHands.kind === 'quest' ? t.replace('LB', '左握把').replace('RT', '右扳机').replace('LT', '左扳机').replace('Menu', '按下左摇杆') : t)
  D.again = () => names('RT 用电脑') // you have left it (computer.js)

  // its picture, close up: as wide as one can take in; twice as large round the mouse with Y
  D.lay = (group, eye, ground, look, dt) => {
    const s = Computer.on ? Computer.screen() : {}; const on = D.near && !!s.map && !!s.info; if (!on) { if (mesh) mesh.visible = arrow.visible = false; yaw = null; return '' }
    if (!mesh) {
      const g = new THREE.PlaneGeometry(1, 1); mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true })); mesh.material.defines = { STRAIGHT: '' }; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.renderOrder = 200
      const p = new THREE.Shape(); [[0, 0], [0, -1], [0.255, -0.776], [0.412, -1.121], [0.57, -1.048], [0.418, -0.709], [0.715, -0.685]].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); arrow = new THREE.Group(); arrow.matrixAutoUpdate = false
      for (const [c, k, n] of [[0x111318, 1.28, 201], [0xffffff, 1, 202]]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(p), new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true })); m.material.defines = { STRAIGHT: '' }; m.frustumCulled = false; m.renderOrder = n; m.scale.setScalar(k); m.position.set(k > 1 ? -0.066 : 0, k > 1 ? 0.115 : 0, 0); arrow.add(m) }
    }
    if (mesh.parent !== group) group.add(mesh, arrow); if (mesh.material.map !== s.map) { mesh.material.map = s.map; mesh.material.needsUpdate = true } if (yaw === null) yaw = look
    const FAR = 1.7; const W = 2 * FAR * Math.tan(36 * Math.PI / 180); const H = W * s.info.high / s.info.wide; const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw).premultiply(ground); const at = new THREE.Vector3(0, -0.04, -FAR).applyQuaternion(turn).add(eye); mesh.matrix.compose(at, turn, new THREE.Vector3(W, H, 1)); mesh.visible = true
    const half = 0.5 / D.zoom; const p = s.pointer ? [s.pointer[0] / s.info.wide, s.pointer[1] / s.info.high] : [0.5, 0.5]; const k = 1 - Math.exp(-dt * 9); for (const [n, i] of [['x', 0], ['y', 1]]) { const want = D.zoom === 1 ? 0.5 : Math.min(1 - half, Math.max(half, Math.abs(p[i] - mid[n]) > half * 0.55 ? p[i] - Math.sign(p[i] - mid[n]) * half * 0.55 : mid[n])); mid[n] += (want - mid[n]) * k; if (D.zoom === 1) mid[n] = 0.5 }
    const uv = mesh.geometry.attributes.uv; const [l, r, t, b] = [mid.x - half, mid.x + half, mid.y - half, mid.y + half]; uv.setXY(0, l, t); uv.setXY(1, r, t); uv.setXY(2, l, b); uv.setXY(3, r, b); uv.needsUpdate = true // (its first line lies on top)
    const x = (p[0] - mid.x) * D.zoom; const y = (mid.y - p[1]) * D.zoom; arrow.visible = !!s.pointer && Math.abs(x) <= 0.5 && Math.abs(y) <= 0.5; if (arrow.visible) arrow.matrix.compose(new THREE.Vector3(x * W, y * H, 0.001).applyQuaternion(turn).add(at), turn, new THREE.Vector3(0.042, 0.042, 1))
    return names(Computer.held ? '右摇杆 鼠标 · A 左键 · B 右键 · 左摇杆 滚动 · LB 说话打字 · X 回车 · Y 放大 · Menu 离开' : 'RT 用电脑 · LT 收起')
  }
  D.stop = () => { D.leave(); if (mesh && mesh.parent) mesh.parent.remove(mesh, arrow); yaw = null; D.left = false }
  return D
})()
