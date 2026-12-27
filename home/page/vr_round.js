// What is round is round with a headset on: before your nose a post with eight sides looks like one with eight sides, which nobody sees in the
// window. Only what is close to you gets finer, and only its bows (vr_round_work.js does the sums on a thread of its own); boxes, people and
// everything further off stay as they are. The page has long forgotten the shapes of the city (built.js), so the thread reads them once more
// from the disk, a piece at a time. The city itself is not touched: a mesh gets another list of faces for as long as you are in here,
// and next to it hangs a small one with the finer faces.
/* global THREE, Worlds, Cast, Vr */
'use strict'
const VrRound = (() => {
  const R = { on: true, faces: 0 }; const NEAR = 9; const LEAVE = 13; const STEP = 1.2; const FINE = 0.0005 // blocks, blocks, blocks, the angle under which nobody sees a corner (half a dot of the headset: the light on a bow shows its corners sooner than its outline does)
  const KINDS = { body: 1, small: 1, room: 1, glow: 1 }; const MANY = 150000 // faces; more than that, and they get coarser
  const KEEP = 26 // so many shapes the thread remembers
  let hand = null; let list = new Map(); let turn = 0; let ids = 0; let spot = null; let queue = []; let asked = null; let ready = []; let star = ''
  const v = new THREE.Vector3()
  function back (o) { // as it was
    if (o.fine) { if (o.fine.parent) o.fine.parent.remove(o.fine); o.fine.geometry.dispose(); R.faces -= o.many; Cast.more--; o.fine = null; o.many = 0 }
    if (o.slim) { if (o.mesh.geometry === o.slim) o.mesh.geometry = o.whole; for (const k in o.slim.attributes) o.slim.deleteAttribute(k); o.slim.dispose(); o.slim = null } // (the corners are the city's: they must not go with it)
  }
  R.drop = () => { for (const o of list.values()) back(o); if (hand && list.size) hand.postMessage({ drop: [...list.values()].map((o) => o.id) }); list = new Map(); queue = []; ready = []; spot = null; asked = null; turn++ }

  // where the thread finds a shape: in the file the city came out of (built.js keeps the place), or here, as long as the page still has it
  function shape (m) {
    const g = m.geometry; const { disk } = m.userData; if (disk) { const { file, from, mesh } = disk; return { url: `${location.origin}/city/file?${new URLSearchParams({ look: file })}`, from, ...Object.fromEntries(['position', 'normal', 'color', 'index'].map((k) => [k, mesh[k]])), wide: mesh.wide } }
    const own = {}; for (const k of ['position', 'normal', 'color', 'index']) { const a = k === 'index' ? g.index : g.attributes[k]; if (!a || !a.array || (k !== 'index' && a.itemSize !== (k === 'position' ? 3 : 4))) return null; own[k] = a.array.slice() } return { own }
  }

  // ----- the finer faces take the place of the others -----
  function put (o, cut) {
    const { mesh, whole } = o; back(o); if (!cut || !mesh.parent || mesh.geometry !== whole) return
    const slim = new THREE.BufferGeometry(); for (const k in whole.attributes) slim.setAttribute(k, whole.attributes[k]); slim.setIndex(new THREE.BufferAttribute(cut.index, 1)); slim.setDrawRange(0, cut.count); slim.boundingSphere = whole.boundingSphere; slim.userData = whole.userData
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(cut.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(cut.normal, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(cut.color, 4, true)); g.boundingSphere = whole.boundingSphere
    const fine = new THREE.Mesh(g, mesh.material); fine.userData = { ...mesh.userData, finer: true }; fine.renderOrder = mesh.renderOrder; fine.visible = mesh.visible; fine.matrixAutoUpdate = mesh.matrixAutoUpdate; mesh.parent.add(fine); fine.updateMatrixWorld(true); mesh.geometry = slim; o.slim = slim; o.fine = fine; o.many = cut.position.length / 9; R.faces += o.many; Cast.more++ // (the shadows need not be looked at again for it)
  }
  function start () { hand = new Worker('vr_round_work.js'); hand.onmessage = ({ data }) => { if (asked && asked.id === data.id) asked = null; if (data.turn === turn) ready.push(data) }; hand.onerror = (e) => { console.warn('VR: nothing gets rounder. ' + e.message); R.on = false; R.drop() } }

  // with every picture; does one small thing at a time. eye: where you are, tight: the processor is short of time: then nothing is begun before you stand still
  let stood = 0; const last = new THREE.Vector3(); let odd = false
  R.tick = (here, eye, tight) => {
    stood = last.distanceTo(eye) > 0.004 ? 0 : stood + 1; last.copy(eye); odd = !odd; const busy = tight && (stood < 20 || odd)
    const s = here && Worlds.scene(here); if (!R.on || !s || (window.Redress && window.Redress.busy) || star !== here) { if (list.size) R.drop(); star = here; if (!s || !R.on) return }
    if (busy) return; if (!hand) start()
    if (ready.length) { const { id, cut } = ready.shift(); for (const o of list.values()) if (o.id === id) put(o, cut); return }
    if (asked) return
    if (queue.length) { const o = queue.shift(); if (!o.mesh.parent) { back(o); list.delete(o.mesh); return } const job = { id: o.id, turn, eye: spot.toArray(), far: NEAR + STEP, fine: R.faces > MANY ? FINE * 2 : FINE }; if (!o.known) { const of = shape(o.mesh); if (!of) { o.none = true; return } job.shape = of; job.mid = s.o.space; o.known = true } asked = o; hand.postMessage(job); return }
    if (spot && spot.distanceTo(eye) < STEP) return
    spot = (spot || new THREE.Vector3()).copy(eye); const far = (m) => v.copy((m.geometry.boundingSphere).center).distanceTo(eye) - m.geometry.boundingSphere.radius; const found = []
    for (const group of [s.root, s.small]) for (const m of group.children) { const g = m.geometry; if (!KINDS[m.userData.what] || !g || !g.index || !g.boundingSphere || list.has(m) || m.userData.finer || !g.attributes.normal || !g.attributes.color) continue; const d = far(m); if (d < NEAR) found.push([d, m]) }
    for (const o of [...list.values()]) { const d = far(o.mesh); if (!o.mesh.parent || d > LEAVE) { back(o); if (d > LEAVE * 2.5 || !o.mesh.parent || list.size > KEEP) { hand.postMessage({ drop: [o.id] }); list.delete(o.mesh) } } else if (d < NEAR && !o.none) found.push([d, o.mesh]) }
    found.sort((a, b) => a[0] - b[0]); for (const [, m] of found) { let o = list.get(m); if (!o) list.set(m, o = { id: ++ids, mesh: m, whole: m.geometry, known: false, none: false, fine: null, slim: null, many: 0 }); queue.push(o) }
  }
  // A star that is only just being put up (worlds.js), and a headset is there: the page lets go of the shapes as soon as the card has them (shapes.js),
  // and no disk has those of the little stars. So they stay; Tokyo is far too big for that
  R.keep = (key, s) => { if (key === 'tokyo') return; for (const group of [s.root, s.small]) for (const m of group.children) if (KINDS[m.userData.what] && m.geometry && !m.userData.kept) { m.userData.kept = true; for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) if (a) a.onUpload(() => {}) } }
  R.state = () => ({ pieces: list.size, queue: queue.length, faces: R.faces, asked: !!asked })
  Vr.changed(() => { if (!Vr.on) R.drop() })
  return R
})()
window.VrRound = VrRound
