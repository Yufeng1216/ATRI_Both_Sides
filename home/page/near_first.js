// A big city goes up from where one stands: first what is close by or tall enough to look over the horizon, then one is let in, then
// all the rest, always what is nearest to where one has got to meanwhile. When it is done it is the same city, piece by piece.
// Its boards are dealt out one after the other (tokyo_ads.js), so who gets which was written down when the city was last drawn in its
// own order (record(), far.js); without that list it goes up in that order as before.
/* global Ads, Planet, THREE */
'use strict'
const NearFirst = (() => {
  const N = { CLOSE: 26 } // how far beyond the horizon still counts as close, in blocks
  // record(): in the old order, keeping what each thing is dealt → { deals }
  N.record = () => {
    const deals = {}
    let key = ''; let d = null
    return { deals, * run (jobs) { for (const job of jobs) { key = job.key; d = Ads.listen(); yield job } deals.end = Ads.state() }, done () { Ads.listen(false); if (Object.keys(d).length) deals[key] = d } }
  }
  // feet(): where one stands on the map. deals: what record() has kept. → .close: all that is close by has been put up
  N.from = (feet, deals) => {
    let kept = null; const v = new THREE.Vector3(); const was = new THREE.Vector3(9, 9, 9)
    const o = { close: false, * run (jobs, scene) {
      const { r, space } = scene.o; const R = r + 1; const mid = new THREE.Vector3(...space)
      const look = () => { const p = feet(); if (p) v.copy(p).setY(64); return p ? Planet.bend(v).sub(mid).normalize() : v.set(0, 1, 0) }
      let left = jobs.map((job) => ({ job, way: scene.way(job.dx, job.dz), over: R * Math.acos(R / (R + Math.max(0, Math.min(60, job.thing.solid || 0)))) })) // over: from how far beyond the horizon its top is still seen
      const far = (q) => q.way.angleTo(was) * R - q.over
      const sort = () => { was.copy(look()); for (const q of left) q.far = far(q); left.sort((a, b) => b.far - a.far) } // the next one is the last
      Ads.state(deals.end); sort(); let n = 0
      while (left.length) {
        if (++n % 12 === 0 && look().angleTo(was) * R > 5) sort()
        const q = left.pop(); if (!o.close && q.far > N.CLOSE) o.close = true
        kept = Ads.state(deals[q.job.key] || {}); yield q.job
      }
      o.close = true
    }, done () { Ads.state(kept) } }
    return o
  }
  return N
})()
window.NearFirst = NearFirst
