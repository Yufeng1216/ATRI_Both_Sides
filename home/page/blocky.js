// You: a block figure in the usual build (32 pixels tall, head 8, body 8 x 12 x 4, arms and legs
// 4 x 12 x 4) with a 64 x 64 skin in the usual layout, painted here: a black afro, round glasses
// and star pajamas.
// It has the joints of a doll (doll.js), so people.js moves both alike.
/* global THREE, Shapes, PX */
'use strict'
const Blocky = (() => {
  // where the parts are in the skin: [u, v, width, height, depth]
  const AT = { head: [0, 0, 8, 8, 8], body: [16, 16, 8, 12, 4], rarm: [40, 16, 4, 12, 4], larm: [32, 48, 4, 12, 4], rleg: [0, 16, 4, 12, 4], lleg: [16, 48, 4, 12, 4] }
  const SKIN = '#e9b48f'; const HAIR = ['#0c0d0f', '#121316', '#191b1e']; const NIGHT = ['#2b3a78', '#27356f', '#2f4084']; const CREAM = '#f6ecd2'; const STAR = '#ffd766'

  const light = (c) => '#' + [1, 3, 5].map((i) => Math.round(255 * Math.pow(parseInt(c.slice(i, i + 2), 16) / 255, 0.62)).toString(16).padStart(2, '0')).join('') // the light in the window deepens all colours

  function paint (g, shut) {
    let seed = 7; const any = (list) => { seed = (seed * 73 + 41) % 1009; return list[seed % list.length] }
    const dot = (x, y, c) => { g.fillStyle = light(c); g.fillRect(x, y, 1, 1) }
    const all = (part, c, from = 0, to = 99) => { // rows from..to all round it, and its two ends
      const [u, v, w, h, d] = AT[part]
      for (let y = from; y < Math.min(to, h); y++) for (let x = 0; x < 2 * (w + d); x++) dot(u + x, v + d + y, any([].concat(c)))
      for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) { if (!from) dot(u + d + x, v + y, any([].concat(c))); if (to >= h) dot(u + d + w + x, v + y, any([].concat(c))) }
    }
    const on = (part, side, x, y, c) => { const [u, v, w, , d] = AT[part]; dot(u + { right: 0, front: d, left: d + w, back: 2 * d + w }[side] + x, v + d + y, c) }
    // the head: hair above and behind, the face
    all('head', SKIN); all('head', HAIR, 0, 2)
    for (let y = 2; y < 7; y++) for (let x = 0; x < 8; x++) { on('head', 'back', x, y, any(HAIR)); if (y < 5) { if (x < 7) on('head', 'right', x, y, any(HAIR)); if (x > 0) on('head', 'left', x, y, any(HAIR)) } }
    for (const x of [1, 5]) for (const k of [0, 1]) { on('head', 'front', x + k, 3, '#241c22'); if (shut) on('head', 'front', x + k, 5, '#7c4a3c') }
    if (!shut) for (const [x, c] of [[1, '#ffffff'], [2, '#4a3126'], [5, '#4a3126'], [6, '#ffffff']]) { on('head', 'front', x, 4, c); on('head', 'front', x, 5, c) }
    for (const x of [0, 7]) on('head', 'front', x, 6, '#ef9f87'); on('head', 'front', 3, 5, '#d99b77'); on('head', 'front', 4, 5, '#d99b77'); on('head', 'front', 3, 6, '#a8574b'); on('head', 'front', 4, 6, '#a8574b')
    // the pajamas: night blue, cream piping, buttons, a pocket
    all('body', NIGHT); for (const a of ['rarm', 'larm']) { all(a, NIGHT, 0, 10); all(a, CREAM, 9, 10); all(a, SKIN, 10) }
    for (const l of ['rleg', 'lleg']) { all(l, NIGHT, 0, 10); all(l, CREAM, 10, 11); all(l, '#f3e6c8', 11) } // slippers
    for (const [x, y] of [[3, 0], [4, 0]]) on('body', 'front', x, y, SKIN)
    for (const [x, y] of [[2, 0], [5, 0], [2, 1], [5, 1], [3, 1], [4, 1]]) on('body', 'front', x, y, CREAM)
    for (const y of [3, 5, 7, 9]) on('body', 'front', 4, y, CREAM)
    for (let x = 0; x < 8; x++) for (const s of ['front', 'back']) on('body', s, x, 11, '#22305f')
    // stars, big (a plus) and small
    const star = (part, side, x, y, big) => { on(part, side, x, y, big ? '#fff2b8' : STAR); if (big) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) on(part, side, x + a, y + b, STAR) }
    for (const [x, y, big] of [[1, 4, 1], [6, 8, 1], [6, 3, 0], [1, 8, 0], [2, 10, 0]]) star('body', 'front', x, y, big)
    for (const [x, y, big] of [[2, 3, 1], [5, 7, 1], [6, 1, 0], [1, 8, 0], [3, 10, 0]]) star('body', 'back', x, y, big)
    for (const part of ['rarm', 'larm', 'rleg', 'lleg']) { const r = part[0] === 'r' ? 0 : 1; star(part, 'front', 1 + r, 3 + r * 4, 1); star(part, 'back', 2 - r, 6 - r * 3, 1); star(part, 'right', 1 + r, 2 + r * 3, 0); star(part, 'left', 2, 5 + r * 2, 0); star(part, 'right', 2, 8, 0) }
  }

  function picture (shut) {
    const c = document.createElement('canvas'); c.width = c.height = 64; paint(c.getContext('2d'), shut)
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t
  }

  // Rows from..to of a part as a box; its middle is where it is put.
  function box (material, part, from = 0, to = AT[part][3], grow = 0) {
    const [u, v, w, h, d] = AT[part]; const n = to - from; const g = new THREE.BoxGeometry((w + grow) * PX, (n + grow) * PX, (d + grow) * PX); const uv = g.attributes.uv; const y = v + d + from
    const sides = [[u, y, d, n], [u + d + w, y, d, n], from ? [u + d, y, w, 1] : [u + d, v, w, d], to < h ? [u + d, y + n - 1, w, 1] : [u + d + w, v, w, d], [u + 2 * d + w, y, w, n], [u + d, y, w, n]]
    sides.forEach(([x, top, sw, sh], i) => {
      for (let k = i * 4; k < i * 4 + 4; k++) { let a = uv.getX(k); let b = uv.getY(k); if (i === 2) { a = 1 - a; b = 1 - b } uv.setXY(k, (x + 0.02 + a * (sw - 0.04)) / 64, 1 - (top + 0.02 + (1 - b) * (sh - 0.04)) / 64) }
    })
    return new THREE.Mesh(g, material)
  }

  const B = {}
  B.wear = (who) => {
    const joint = (on, x, y) => { const j = new THREE.Group(); j.position.set(x * PX, y * PX, 0); on.add(j); return j }
    const open = picture(false); const shut = picture(true)
    const put = (on, y, ...a) => { const m = box(cloth, ...a); m.position.y = y * PX; on.add(m); return m }
    const cloth = new THREE.MeshPhongMaterial({ map: open, shininess: 0 }); cloth.defines = { ...cloth.defines, DOLL: '' }
    const front = cloth.clone(); front.defines = { ...cloth.defines, FACE: '' }
    who.root.clear(); who.hip = 12 * PX
    who.body = joint(who.root, 0, 12); put(who.body, 6, 'body'); who.head = joint(who.body, 0, 12)
    const head = box(front, 'head'); head.position.y = 4 * PX; who.head.add(head)
    for (const [n, k] of [['r', 1], ['l', -1]]) {
      const arm = who[n + 'arm'] = joint(who.body, 6 * k, 10); put(arm, -1, n + 'arm', 0, 6); const fore = who[n + 'elbow'] = joint(arm, 0, -4); put(fore, -3, n + 'arm', 6, 12)
      const leg = who[n + 'leg'] = joint(who.root, 2 * k, 12); put(leg, -3, n + 'leg', 0, 6); const shin = who[n + 'knee'] = joint(leg, 0, -6); put(shin, -3, n + 'leg', 6, 12)
      for (const [on, part] of [[fore, 'arm'], [shin, 'leg']]) { const m = put(on, 0, n + part, 5, 7, -0.3); m.scale.y = 1.7 } // fills the bend
    }
    const old = who.hand; who.hand = joint(who.relbow, 0, -5); for (const c of [...old.children]) who.hand.add(c)
    // the afro: a ball of blocks, the face left free
    const hair = Shapes.form((f) => {
      const e = 1.6; const [mx, my, mz] = [0, 6.6, 0.9]; const inside = (x, y, z) => Math.hypot((x - mx) / 7.4, (y - my) / 6.7, (z - mz) / 6.9) < 1 && !(z < -3.6 && y < 6.6) && !(Math.abs(x) < 4.2 && z < -1 && y < 6.6) && !(y < 1.2 && z < 2)
      let n = 5; const ways = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
      for (let a = -5; a < 6; a++) for (let b = -5; b < 6; b++) for (let c = -5; c < 6; c++) {
        const [x, y, z] = [mx + a * e, my + b * e, mz + c * e]; if (!inside(x, y, z) || ways.every(([i, j, k]) => inside(x + i * e, y + j * e, z + k * e))) continue
        n = (n * 73 + 41) % 1009; const q = [0x25272b, 0x2f3236, 0x3a3e43][n % 3]; f.add(new THREE.BoxGeometry(e * PX, e * PX, e * PX), [q, q], x * PX, y * PX, z * PX)
      }
    })
    // round glasses: two rings, the bridge, the sides
    const glasses = Shapes.form((f) => {
      const black = [0x1b1d20, 0x2c2f34]
      for (const k of [1, -1]) { f.add(new THREE.TorusGeometry(1.85 * PX, 0.24 * PX, 5, 18), black, 2.15 * k * PX, 3 * PX, -4.5 * PX); f.add(new THREE.BoxGeometry(0.4 * PX, 0.4 * PX, 5 * PX), black, 4.2 * k * PX, 3.5 * PX, -2 * PX) }
      f.add(new THREE.BoxGeometry(0.9 * PX, 0.4 * PX, 0.4 * PX), black, 0, 3.4 * PX, -4.5 * PX)
    })
    const plain = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0 }); plain.defines = { ...plain.defines, DOLL: '' }
    for (const g of [hair, glasses]) { for (const c of g.children) c.material = plain; who.head.add(g) }
    const shade = Shapes.form((f) => f.shade(0.36)); who.group.add(shade)
    Shapes.carry(who.group)
    who.finish = (t) => { // after people.js has set the pose
      head.material.map = /sleep|hug/.test(who.pose) || t % 4.3 < 0.13 ? shut : open
      if (!who.pose) for (const e of [who.relbow, who.lelbow]) e.rotation.x -= 0.12 // arms hang straight
      shade.visible = !(who.riding || /sit|floor|swing|sleep|swim/.test(who.pose))
    }
  }
  return B
})()
window.Blocky = Blocky
