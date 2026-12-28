// What stands on the page (words over a head, the hint, the book of keys, the map) as a picture, for there is no page inside a headset. It goes
// through the things as they are laid out just now and draws what they are made of: ground, edge, words, little pictures. So nothing has to
// be written twice, and whatever is new on the page is there with the headset on as well.
'use strict'
window.VrPaint = (() => {
  const P = {}; const clear = (c) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c); const seer = document.createElement('canvas').getContext('2d')
  // the lines a run of text lies in: [words, rect]
  function lines (node) {
    const text = node.data; const r = document.createRange(); r.selectNodeContents(node); const all = [...r.getClientRects()].filter((q) => q.width > 0.5); if (!all.length) return []; if (all.length === 1) return [[text.replace(/\s+/g, ' '), all[0]]]
    const out = []; let from = 0; let top = null; let box = null; const put = (to) => { if (box && to > from) out.push([text.slice(from, to), box]) }
    for (let i = 0; i < text.length; i++) { r.setStart(node, i); r.setEnd(node, i + 1); const q = r.getBoundingClientRect(); if (!q.width) continue; if (top === null || Math.abs(q.top - top) > q.height * 0.5) { put(i); from = i; top = q.top; box = { left: q.left, top: q.top, right: q.right, height: q.height, width: q.width } } else { box.right = Math.max(box.right, q.right); box.width = box.right - box.left } }
    put(text.length); return out
  }
  function shape (g, e, k, ox, oy) { // a piece of a little picture
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return; for (const c of e.children) shape(g, c, k, ox, oy); let path = null; const n = (a) => +e.getAttribute(a) || 0
    if (e.tagName === 'path') path = new Path2D(e.getAttribute('d')); else if (e.tagName === 'circle') { path = new Path2D(); path.arc(n('cx'), n('cy'), n('r'), 0, 7) } else if (e.tagName === 'rect') { path = new Path2D(); path.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx')) } if (!path) return
    const m = e.getScreenCTM(); if (!m) return; g.save(); g.transform(k, 0, 0, k, -ox * k, -oy * k); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); if (cs.fill !== 'none' && !clear(cs.fill)) { g.fillStyle = cs.fill; g.fill(path) } if (cs.stroke !== 'none' && !clear(cs.stroke)) { g.strokeStyle = cs.stroke; g.lineWidth = parseFloat(cs.strokeWidth) || 1; g.lineCap = cs.strokeLinecap; g.lineJoin = cs.strokeLinejoin; g.stroke(path) } g.restore()
  }
  // a picture with colours that run, or cut to a shape (the residents on the map): the browser draws it as a whole. It is there a moment later
  const drawn = new WeakMap()
  function whole (e) {
    let i = drawn.get(e); if (!i) { const c = e.cloneNode(true); const b = e.viewBox.baseVal; c.setAttribute('width', b.width * 2); c.setAttribute('height', b.height * 2); i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); drawn.set(e, i) } return i.complete && i.naturalWidth ? i : null
  }
  let skip = '' // what hangs on the thing but gets a picture of its own
  function walk (g, e, k, ox, oy, root) {
    if (skip && !root && e.className === skip) return; const cs = getComputedStyle(e); if (cs.display === 'none' || (!root && (cs.visibility === 'hidden' || +cs.opacity < 0.05))) return; const r = e.getBoundingClientRect(); g.save(); if (!root) g.globalAlpha *= +cs.opacity
    const x = (r.left - ox) * k; const y = (r.top - oy) * k; const w = r.width * k; const h = r.height * k
    if (e.tagName === 'CANVAS') { if (e.width) g.drawImage(e, x, y, w, h); g.restore(); return } if (e.tagName === 'svg' || e.tagName === 'SVG') { if (e.querySelector('defs')) { const i = whole(e); if (i) g.drawImage(i, x, y, w, h) } else shape(g, e, k, ox, oy); g.restore(); return }
    const round = Math.min(w / 2, h / 2, /%/.test(cs.borderTopLeftRadius) ? w / 2 : (parseFloat(cs.borderTopLeftRadius) || 0) * k); const edge = parseFloat(cs.borderTopWidth) || 0
    if (w > 0 && h > 0 && (!clear(cs.backgroundColor) || (edge && !clear(cs.borderTopColor)))) { g.beginPath(); g.roundRect(x, y, w, h, round); if (!clear(cs.backgroundColor)) { g.fillStyle = cs.backgroundColor; g.fill() } if (edge && !clear(cs.borderTopColor) && cs.borderTopStyle !== 'none') { g.strokeStyle = cs.borderTopColor; g.lineWidth = edge * k; g.stroke() } }
    if (e.firstChild && w > 0) { const b = getComputedStyle(e, '::before'); const cut = b.position === 'absolute' && b.content !== 'none' && +b.opacity > 0.05 && !clear(b.backgroundColor) && /polygon\((.*)\)/.exec(b.clipPath); if (cut) { const L = (parseFloat(b.left) || 0) * k; const T = (parseFloat(b.top) || 0) * k; const W = (parseFloat(b.width) || r.width) * k; const H = (parseFloat(b.height) || r.height) * k; g.fillStyle = b.backgroundColor; g.beginPath(); for (const p of cut[1].split(',')) { const [a, c] = p.trim().split(/\s+/).map((z) => parseFloat(z) / 100); g.lineTo(x + L + a * W, y + T + c * H) } g.fill() } } // the slip of paper behind what is lit
    if (cs.overflow === 'hidden' && !root) { g.beginPath(); g.rect(x, y, w, h); g.clip() }
    const say = (text, q) => { g.font = `${cs.fontStyle} ${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`; g.textBaseline = 'alphabetic'; const f = g.measureText(text); const up = f.fontBoundingBoxAscent; const down = f.fontBoundingBoxDescent; const base = (q.top - oy) * k + (q.height * k + up - down) / 2; if (cs.textShadow !== 'none') { g.strokeStyle = '#17132a'; g.lineWidth = 3.2 * k; g.lineJoin = 'round'; g.strokeText(text, (q.left - ox) * k, base) } g.fillStyle = cs.webkitTextFillColor || cs.color; g.fillText(text, (q.left - ox) * k, base) }
    if (e.tagName === 'INPUT') { if (e.type !== 'range' && (e.value || e.placeholder)) say(e.value || e.placeholder, r) } else for (const c of e.childNodes) { if (c.nodeType === 3) { if (c.data.trim()) for (const [text, q] of lines(c)) say(text, q) } else if (c.nodeType === 1) walk(g, c, k, ox, oy, false) }
    g.restore()
  }
  // el, as large as it is laid out, k times finer, with some room round it; plate: a ground of its own where the page has only drawn one with tricks
  P.draw = (canvas, el, k = 2, { plate = '', room = 6, round = false, less = '' } = {}) => {
    skip = less; const r = el.getBoundingClientRect(); const w = Math.ceil(r.width) + room * 2; const h = Math.ceil(r.height) + room * 2; if (r.width < 2 || r.height < 2) return null; const W = Math.min(2048, w * k); const f = W / w; canvas.width = Math.round(W); canvas.height = Math.round(h * f); const g = canvas.getContext('2d'); g.clearRect(0, 0, canvas.width, canvas.height)
    if (plate && round) { g.fillStyle = plate; g.beginPath(); g.arc(canvas.width / 2, canvas.height / 2, Math.min(r.width, r.height) * f / 2, 0, 7); g.fill() } else if (plate) { g.fillStyle = plate; const s = 9 * f; g.beginPath(); g.moveTo(s, 0); g.lineTo(canvas.width, 0); g.lineTo(canvas.width - s, canvas.height); g.lineTo(0, canvas.height); g.fill() }
    walk(g, el, f, r.left - room, r.top - room, true); return [w, h]
  }
  // plain words of our own
  P.words = (canvas, text, size = 44) => { const font = `${size}px Hand, "Microsoft YaHei UI", sans-serif`; seer.font = font; const w = Math.ceil(seer.measureText(text).width) + size * 1.6; canvas.width = w; canvas.height = size * 2; const g = canvas.getContext('2d'); const s = size * 0.4; g.fillStyle = '#1d2350'; g.beginPath(); g.moveTo(s, 0); g.lineTo(w, 0); g.lineTo(w - s, size * 2); g.lineTo(0, size * 2); g.fill(); g.font = font; g.fillStyle = '#fffaf0'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(text, w / 2, size * 1.04); return [w / 2, size] }
  return P
})()
