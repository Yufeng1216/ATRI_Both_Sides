// A few passers-by on Kyoto's lanes: the grey figures of Tokyo (tokyo_crowd.js), fewer of them and in no hurry. Nobody is in
// anybody's way. Only in the window: nothing here is baked.
/* global Crowd, KyotoLand, KyotoMap, Planet, Shapes, Walk */
'use strict'
const KyotoFolk = (() => {
  const node = typeof document === 'undefined'; const F = {}
  const QUIET = /路地|稲荷|南|四季/; const WHO = ['long', 'coat', 'bun', 'office', 'bag', 'pack', 'long', 'bun', 'coat', 'hood', 'phone', 'suit']
  // along a lane, as far as one can walk there; pieces shorter than a few steps are left out
  F.paths = () => {
    const L = KyotoLand; const o = Planet.get('kyoto'); const all = []
    for (const lane of L.LANES) {
      if (QUIET.test(lane.name)) continue; const long = L.long(lane); const half = Math.min(...[].concat(lane.w || 1)); const n = Math.max(2, Math.round(long / 0.5))
      for (const side of half > 1 ? [-0.45, 0.45] : [0]) {
        let run = []; const end = () => { if (run.length > 12) all.push({ key: 'kyoto', type: 0, run: side > 0 ? run.reverse() : run, len: (run.length - 1) * long / n }); run = [] }
        for (let i = 0; i <= n; i++) { const { v } = L.along(lane, long * i / n, side * half); const k = Walk.at(o, v); if (k === 255 || !k || (run.length && Math.abs(Walk.high(k) - 64 - run[run.length - 1].h) > 0.7)) end(); else run.push({ v, h: Walk.high(k) - 64 }) }
        end()
      }
    }
    return all
  }
  F.cast = (paths) => {
    const dice = Shapes.random(77); const list = []
    for (const path of paths) { const n = Math.max(1, Math.round(path.len / 14 + dice() - 0.5)); for (let j = 0; j < n; j++) list.push({ kind: WHO[Math.floor(dice() * WHO.length)], path, pace: 0.95 + dice() * 0.35, wait: j % 3 ? 0 : 2 + dice() * 5, offset: (j + dice() * 0.6) / n, scale: 0.88 + dice() * 0.18 }) }
    return list
  }
  F.build = (S) => { if (!node) S.later(() => { const list = F.cast(F.paths()); if (list.length) S.free(Crowd.walkers(list, 'kyoto')) }) }
  return F
})()
if (typeof module !== 'undefined') module.exports = KyotoFolk; else window.KyotoFolk = KyotoFolk
