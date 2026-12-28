// The city as it was made beforehand (../city.js): straight from the disk to the graphics card, nothing is reckoned out here. What one sees
// from the doorstep is first in the file, and one is let in as soon as that is there; the rest runs in meanwhile. If the files are not there
// yet (the first time after a change to the houses) the window puts Tokyo up by itself as before, and they are there the next time.
/* global Boards, Planet, Season, Shapes, THREE, Worlds */
'use strict'
const Built = (() => {
  const B = { known: false, ready: false, took: {} }; const files = {}
  const ask = (look) => new URLSearchParams({ look, pick: JSON.stringify(Season.pick) })
  // → the file of a look while it is still coming in: { got, all, meshes, signs, own }, or null. wait: till it is made, if it has to be.
  // A worker fetches it in big pieces, so that nothing waits for the page, which has its hands full with the graphics card
  const FETCH = `const FIRST = 6e6; const PIECE = 16e6
    onmessage = async ({ data: { n, url, make } }) => { try {
      const part = async (path, from, to) => { const r = await fetch(url.replace('*', path), { headers: { Range: 'bytes=' + from + '-' + (to - 1) } }); if (r.status !== 206) throw new Error('gone'); const b = await r.arrayBuffer(); return [b, +r.headers.get('content-range').split('/')[1]] }
      const [b, all] = await part(make ? 'make' : 'file', 0, FIRST); let next = b.byteLength; postMessage({ n, from: 0, b, all }, [b])
      const more = async () => { while (next < all) { const from = next; next = Math.min(all, from + PIECE); const [b] = await part('file', from, next); postMessage({ n, from, b }, [b]) } }
      await Promise.all([more(), more(), more()])
    } catch { postMessage({ n, lost: true }) } }`
  let worker = null; let count = 0; const takes = {}
  const load = (look, wait) => new Promise((resolve) => {
    if (!worker) { worker = new Worker(URL.createObjectURL(new Blob([FETCH], { type: 'text/javascript' }))); worker.onmessage = ({ data }) => takes[data.n](data) }
    const n = ++count; const t = performance.now(); let f = null; let bytes = null; const come = new Map(); worker.postMessage({ n, url: `${location.origin}/city/*?${ask(look)}`, make: !!wait })
    takes[n] = ({ from, b, all, lost }) => {
      if (lost) { if (f) f.lost = true; else resolve(null); delete takes[n]; return }
      if (!f) { const buf = new ArrayBuffer(all); bytes = new Uint8Array(buf); bytes.set(new Uint8Array(b)); const long = new DataView(buf).getUint32(0, true); f = { buf, all, got: b.byteLength, from: 4 + long, next: 0, look, ...JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + long))) }; resolve(f) } else { bytes.set(new Uint8Array(b), from); come.set(from, b.byteLength); while (come.has(f.got)) f.got += come.get(f.got) }
      if (f.got === f.all) { B.took[look] = Math.round(performance.now() - t); delete takes[n] }
    }
  })
  // at the very start, so that the disk works while the scripts are still being read: is it there?
  fetch('/city/have?' + ask(Season.look())).then((r) => r.json()).then((h) => { B.ready = !!h.ready; B.made = h.made; if (B.ready && h.tokyo) B.fetch() }).catch(() => {}).finally(() => { B.known = true })
  B.fetch = () => { const look = Season.look(); files.base = files.base || load('base'); if (files.of !== look) { files.of = look; files.look = load(look, true) } }

  const at = (f, T, [o, n]) => new T(f.buf, f.from + o, n)
  function hang (s, f, m, mark) { // one mesh
    const g = new THREE.BufferGeometry(); const set = (name, T, size, norm) => { if (m[name]) g.setAttribute(name, new THREE.BufferAttribute(at(f, T, m[name]), size, norm)) }
    set('position', Float32Array, 3, false); set('normal', Int8Array, 4, true); set('color', Uint8Array, 4, true); set('pane', Float32Array, 4, false); if (m.index) g.setIndex(new THREE.BufferAttribute(at(f, m.wide ? Uint32Array : Uint16Array, m.index), 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(m.ball), m.ball[3]); for (const a of [...Object.values(g.attributes), g.index]) if (a) a.onUpload(function () { this.array = null })
    const mesh = new THREE.Mesh(g, Shapes.LAID[m.kind]); mesh.userData = { what: m.kind, lies: [new THREE.Vector3(...m.lies), m.lies[3]], disk: { file: f.look, from: f.from, mesh: m } }; if (mark) mesh.userData.wear = mark; if (m.kind === 'glass') mesh.renderOrder = 6; (m.small ? s.small : s.root).add(mesh)
  }
  // Everything of the files that `wanted` says, in the order it comes in. wanted(mesh or board): now? marks: whose things are whose
  function * run (s, list, wanted) {
    while (true) {
      let left = false
      for (const [f, mark] of list) {
        if (f.lost) { B.ready = false; location.reload(); while (true) yield 'wait' } // gone meanwhile
        for (let i = f.next; i < f.meshes.length; i++) { const m = f.meshes[i]; if (m && wanted(m.lies)) { if (f.got < f.from + m.end) { left = true; break } hang(s, f, m, mark); f.meshes[i] = null; yield } if (i === f.next && !f.meshes[i]) f.next++ }
        if (f.got < f.from + f.boards) left = true
      }
      if (!left) break; yield 'wait'
    }
    let n = 0; for (const [f, mark] of list) {
      const rest = []; for (const q of f.signs) {
        if (!wanted(q[3])) { rest.push(q); continue } const [b, p, w] = q; if (b.art !== undefined) Boards.picture(b)
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at(f, Float32Array, p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(at(f, Float32Array, w), 3)); (mark ? s.dress || s : s).signs.push([b, g]); if (++n % 200 === 0) yield
      } f.signs = rest
    }
  }
  // The first job of a scene that comes ready made, and its last (stories.js). near: what can be seen from anywhere up to ROUND blocks from where one stands
  const ROUND = 4
  B.close = (s) => { const p = Worlds.feet(); if (!p || Planet.of(p.x) !== s.o) return () => false; const v = s.way(p.x - s.mid[0], p.z - s.mid[1]); const own = Math.acos(s.o.r / (s.o.r + 4)) + ROUND / s.o.r; const w = new THREE.Vector3(); return (lies) => w.set(lies[0], lies[1], lies[2]).angleTo(v) < lies[3] + own }
  B.first = function * (s) {
    B.fetch(); let got = null; Promise.all([files.base, files.look]).then((all) => { got = all }); while (!got) yield 'wait'
    s.hung = files.of; files.base = files.look = files.of = null; if (!got[0] || !got[1]) { B.ready = false; location.reload(); while (true) yield 'wait' }
    s.files = [[got[0], null], [got[1], s.dress.mark]]; s.built = new Set(got[0].own)
    if (!s.order || !Worlds.feet()) return; yield * run(s, s.files, B.close(s)); s.order.close = true // the rest, and whoever walks and drives about, comes while one is let in
  }
  B.rest = function * (s) { while (s.order && !s.order.there) yield 'wait'; yield * run(s, s.files, () => true); s.files = null }
  // another one (redress.js), in two parts: what is close by, and the rest. near(): → which is which, asked once it is there
  B.look = async ([first, rest], look, mark, near) => { const f = await load(look, true); if (!f) return false; const list = [[f, mark]]; const close = near(); first.later(() => run(first, list, close)); rest.later(() => run(rest, list, () => true)); return true }
  return B
})()
window.Built = Built
