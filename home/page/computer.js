// The computer on the desk of your flat in the tower (3505): a 32 inch monitor with a thin black frame that shows this computer's own desktop
// while you sit before it (../computer.js, ../../app/screen_feed.py). Only what has changed is sent and put into the picture on the card, so
// that it stays quick. One click and you are at it, with your own mouse and keyboard; holding Esc brings you back.
// What ATRI and the residents see through their eyes has a dark screen (her_eyes.js: C.dark).
/* global Pad, Vr, VrDesk, THREE, Shapes, Planet, Walk, Sites, Mansion */
'use strict'
window.Computer = (() => {
  const C = { on: false, held: false }; const { min, tan, exp, PI } = Math
  const INCH = 32 * 0.0254 * 1.08; const AT = [2.3, 1.15, -0.255]; const RIM = 0.007; const CHIN = 0.013; const DIM = 0.79 // blocks; its middle over the floor of the flat; how thin the frame is
  let ticks = 0; let pointer = null; let ws = null; let renderer = null; let say = () => {}; let info = null; let word = null; let queue = []; let glass = null; let screen = null; let arrow = null; let body = null; let map = null; let wide = 16 / 9; let close = 0; let near = false; let fresh = 0; let drawn = 0; let told = 0 // (the next pictures come when these are drawn, so that none wait in line)
  const size = (a) => { const h = INCH / Math.hypot(a, 1); return [h * a, h] }

  // ----- how it looks -----
  function build () { // the frame goes with the proportions of the real screen
    if (!glass) return; const [w, h] = size(wide); if (body) { glass.remove(body); body.traverse((c) => { if (c.geometry) c.geometry.dispose() }) }
    const DARK = [0x0c0e12, 0x20242c]; const GREY = [0x2b3038, 0x4c535f]; body = Shapes.form((f) => {
      f.box(w + 2 * RIM, RIM, 0.016, DARK, 0, h / 2 + RIM / 2, 0).box(w + 2 * RIM, CHIN, 0.016, DARK, 0, -h / 2 - CHIN / 2, 0); for (const s of [-1, 1]) f.box(RIM, h, 0.016, DARK, s * (w / 2 + RIM / 2), 0, 0)
      f.box(w, h, 0.006, 0x05070a, 0, 0, -0.004); f.soft(w + 0.006, h + 0.012, 0.02, 0.006, DARK, 0, -0.003, -0.015); f.soft(w * 0.52, h * 0.5, 0.03, 0.012, DARK, 0, -0.03, -0.035) // the back is a little thicker in the middle
      const down = AT[1] - 0.74; f.box(0.075, down - 0.02, 0.018, GREY, 0, -(down - 0.02) / 2, -0.058); f.soft(0.12, 0.12, 0.022, 0.01, GREY, 0, -0.02, -0.052); f.soft(0.28, 0.012, 0.19, 0.005, GREY, 0, -down + 0.007, -0.01); f.as('glow', () => f.box(0.008, 0.002, 0.002, 0x9fd0ff, w / 2 - 0.02, -h / 2 - CHIN + 0.004, 0.009))
    }); glass.add(body); screen.scale.set(w, h, 1); let o = glass; while (o && !o.userData.carry) o = o.parent; if (o) Shapes.carry(o) // (the first time the scene does that itself)
  }
  C.live = (g) => {
    g.userData.passes = true; glass = new THREE.Group(); glass.position.set(AT[0], Mansion.HIGH[2] + AT[1], AT[2]); g.add(glass)
    const flat = new THREE.PlaneGeometry(1, 1); const uv = flat.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)) // pictures come with their first line on top
    screen = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color: 0x0a0d13 })); screen.position.z = 0.0086; glass.add(screen)
    const s = new THREE.Shape(); [[0, 0], [0, -0.0165], [0.0042, -0.0128], [0.0068, -0.0185], [0.0094, -0.0173], [0.0069, -0.0117], [0.0118, -0.0113]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
    arrow = new THREE.Group(); for (const [c, k, z] of [[0x111318, 1.28, 0], [0xffffff, 1, 0.0004]]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: c })); m.scale.setScalar(k); m.position.set(k > 1 ? -0.0011 : 0, k > 1 ? 0.0019 : 0, z); arrow.add(m) } arrow.position.z = 0.0094; arrow.visible = false; glass.add(arrow)
    build(); return () => {}
  }
  C.add = (live) => live(1, C.live, [Sites.at('mansion')])
  const lit = (yes) => { if (!screen) return; const m = screen.material; m.map = yes && map ? map : null; m.color.setHex(m.map ? 0xffffff : 0x0a0d13); if (m.map) m.color.multiplyScalar(DIM); m.needsUpdate = true; if (arrow && !yes) arrow.visible = false }
  // for a picture that somebody else sees: → what lights it again
  C.dark = () => { if (!screen || !screen.material.map) return () => {}; const was = screen.visible; const a = arrow.visible; screen.visible = arrow.visible = false; return () => { screen.visible = was; arrow.visible = a } }

  // ----- what comes over -----
  function begin (d) { // another screen: a new picture on the card
    info = d; drawn += queue.length; queue = []; if (map) map.dispose(); map = new THREE.DataTexture(new Uint8Array(d.wide * d.high * 4), d.wide, d.high, THREE.RGBAFormat); map.encoding = THREE.LinearEncoding; // (all colours here are taken as they are)
    map.flipY = false; map.unpackAlignment = 4
    map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = renderer ? min(8, renderer.capabilities.getMaxAnisotropy()) : 4; map.needsUpdate = true; wide = d.wide / d.high; build(); fresh = 0
  }
  function heard (e) {
    if (typeof e.data !== 'string') { const h = new DataView(e.data, 0, 8); if (!info || h.getUint16(0, true) !== info.screen) { drawn++; return } const q = { x: h.getUint16(2, true), y: h.getUint16(4, true), of: info, picture: null }; queue.push(q); createImageBitmap(new Blob([new Uint8Array(e.data, 8)], { type: 'image/jpeg' })).then((b) => { q.picture = b }, () => { q.picture = false }); return }
    const d = JSON.parse(e.data); if (d.wide) begin(d)
    if ('pointer' in d) pointer = d.pointer; if ('pointer' in d && arrow && info) { arrow.visible = !!d.pointer && !!screen.material.map; if (d.pointer) { const [w, h] = size(wide); arrow.position.x = (d.pointer[0] / info.wide - 0.5) * w; arrow.position.y = (0.5 - d.pointer[1] / info.high) * h } }
    if ('held' in d) { const was = C.held; C.held = d.held; if (d.held) { near = true; byPad = !!Pad.now(); say(C.hint()) } else if (d.alone) say('Home 正好盖在这块屏幕上：右键换一块，或把 Home 拖到另一块屏幕') ; else if (was) say(window.Vr && Vr.on ? VrDesk.again() : '点一下画面继续') }
  }
  let byPad = false; C.hint = () => (!C.held ? '' : byPad ? '右摇杆 鼠标 · A 左键 · B 右键 · 左摇杆 滚动 · LB 说话打字 · X 回车 · Menu 离开' : '长按 Esc 回来') // there as long as you are at it
  C.told = (d) => { // from ../computer.js: where it is, or that it is over
    if (ws) { const old = ws; ws = null; old.onclose = null; old.close() } C.held = false; near = false; info = null; queue = []; drawn = told = 0; C.on = !!d; if (!d) { lit(false); if (map) { map.dispose(); map = null } return }
    ws = new WebSocket(`ws://127.0.0.1:${d.port}/${d.word}`); ws.binaryType = 'arraybuffer'; ws.onmessage = heard; ws.onclose = () => { ws = null; C.on = C.held = false; lit(false) }
  }
  C.send = (d) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(d)) } // for hands without a mouse (VR): move, button, wheel, text, key; heard only while you are at it
  C.screen = () => ({ map: screen && screen.material.map ? map : null, info, pointer }) // for a picture of it that hangs elsewhere (vr_desk.js)
  C.start = (r, socket, tell) => { renderer = r; say = tell; socket.on('computer', C.told) }

  // ----- before it -----
  C.enter = () => { if (!C.on || C.held) return; let gone = false; const go = () => { if (!gone) C.send({ enter: true }); gone = true }; if (document.pointerLockElement) { document.addEventListener('pointerlockchange', () => setTimeout(go, 60), { once: true }); setTimeout(go, 500); document.exitPointerLock() } else go() } // (the browser puts the mouse back where it was, then it goes over)
  C.click = (button) => { if (!C.on) return false; if (button === 2) { if (info && info.of > 1) C.send({ choose: info.screen + 1 }); else say('只找到一块屏幕') } else C.enter(); return true }
  C.wheel = (way) => { if (!C.on) return false; near = way < 0; return true } // nearer, and back
  const UP = new THREE.Vector3(0, 1, 0); const p = new THREE.Vector3(); const a = new THREE.Vector3(); const b = new THREE.Vector3(); const q = new THREE.Quaternion(); const m = new THREE.Matrix4()
  C.view = (camera, dt) => { // the eyes go up to it until it fills the view
    close += ((C.on && near ? 1 : 0) - close) * (1 - exp(-dt * 6)); document.body.classList.toggle('desk', C.on && near); if (close < 0.002) { close = 0; return } const [w, h] = size(wide); const half = tan(camera.fov * PI / 360); const far = Math.max((h / 2 + CHIN) / half, (w / 2 + RIM) / half / camera.aspect) * 1.04
    const at = (z, y = 0) => { const s = Walk.on(Planet.get('tokyo'), Sites.at('mansion'), [AT[0], Mansion.HIGH[2] + AT[1] + y, AT[2] + z], 0); return Planet.bend(new THREE.Vector3(s.x, s.y, s.z)) }
    a.copy(at(0)); p.copy(at(far)); b.copy(at(0, 0.5)).sub(a).normalize(); q.setFromRotationMatrix(m.lookAt(p, a, b)); const k = close * close * (3 - 2 * close); camera.position.lerp(p, k); camera.quaternion.slerp(q, k)
  }
  // once a frame: what has come goes into the picture, in its order
  C.tick = () => {
    ticks++; if (!map || !renderer || !screen) return; const ready = []; while (queue.length && queue[0].picture !== null && ready.length < 60) ready.push(queue.shift()); drawn += ready.length; if (drawn !== told) C.send({ drawn: told = drawn }); const good = ready.filter((r) => r.picture && r.of === info); if (!good.length) return
    if (!screen.material.map) { lit(true); renderer.initTexture(map) }
    good.forEach((r, i) => { map.generateMipmaps = i === good.length - 1; const t = { isTexture: true, image: r.picture }; renderer.copyTextureToTexture(p.set(r.x, r.y, 0), t, map); r.picture.close(); fresh++ }); map.generateMipmaps = true
  }
  C.state = () => ({ ticks, on: C.on, held: C.held, info, fresh, waiting: queue.length, close }); void UP; void word; return C
})()
