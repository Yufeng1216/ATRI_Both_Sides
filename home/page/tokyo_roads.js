// Directed street faces, with lane centres and tangents on the Tokyo sphere.
'use strict'
const Roads = (() => {
  const node = typeof module !== 'undefined'
  const M = node ? require('./tokyo_map') : window.TokyoMap
  const S = node ? require('./tokyo_sites') : window.Sites
  const W = node ? require('./walk') : window.Walk
  const { hypot, abs, min, max, sin, cos, atan2, PI } = Math
  const R = M.R + 1
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]
  const add = (a, b, k) => a.map((q, i) => q + b[i] * k)
  const unit = a => a.map(q => q / hypot(...a))
  const mix = (a, b, k) => unit(add(a, add(b, a, -1), k))
  const dist = (a, b) => hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]) * R
  const dir = (a, b) => unit(add(b, a, -dot(a, b)))
  const mod = (x, l) => (x % l + l) % l

  // Each box uses the actual tangent plane of its building, including across a ward seam.
  function obstacles (plan) {
    const bins = new Map()
    const cell = x => Math.floor(x * R / 8)
    const index = (x, y, z) => (x * 1024 + y) * 1024 + z
    for (const { w, boxes, houses } of plan.plan.all) {
      for (const [x, z, a, width, back, front] of boxes.concat(houses.map(p => [...p.slice(0, 3), ...plan.HOUSE]))) {
        const v = M.way(w.i, x, z), yaw = M.put(w.i, [x, z, a])[2]
        const b = { v, u: W.turned(v, [cos(yaw), 0, -sin(yaw)]), f: W.turned(v, [sin(yaw), 0, cos(yaw)]), width, back, front }
        const d = (hypot(width, max(back, front)) + 3) / R
        for (let i = cell(v[0]-d); i <= cell(v[0]+d); i++) for (let j = cell(v[1]-d); j <= cell(v[1]+d); j++) for (let k = cell(v[2]-d); k <= cell(v[2]+d); k++) {
          const key = index(i, j, k)
          if (!bins.has(key)) bins.set(key, [])
          bins.get(key).push(b)
        }
      }
    }
    return (v, margin) => {
      const list = bins.get(index(cell(v[0]), cell(v[1]), cell(v[2])))
      if (list) for (const b of list) {
        const scale = R / dot(v, b.v), z = dot(v, b.f) * scale
        if (z > -b.back-margin && z < b.front+margin && abs(dot(v, b.u) * scale) < b.width+margin) return true
      }
      return false
    }
  }

  function graph () {
    const nodes = [], edges = [], segments = []
    function vertex (v, i) {
      let p = nodes.find(n => dist(n.v, v) < .16)
      if (!p) nodes.push(p = { v, i, out: [] })
      return p
    }
    function segment (a, b, width, i, avenue = false) {
      if (a !== b) segments.push({ a, b, width, i, avenue, cuts: [[0, a], [1, b]] })
    }
    M.WARDS.forEach(({ key, i }) => {
      const t = S.WARDS[key]
      const square = t.squares.find(q => q[0] === 'scramble')
      for (const [line, width, kind] of t.streets) if (kind === 'street') {
        const ns = line.map(([x, z]) => vertex(M.way(i, x, z), i))
        if (square) {
          const [, x, z, r] = square
          const centre = vertex(M.way(i, x, z), i)
          for (const n of [ns[0], ns[ns.length-1]]) if (dist(centre.v, n.v) < r * .8) segment(n, centre, width, i)
        }
        for (let k = 1; k < ns.length; k++) segment(ns[k-1], ns[k], width, i)
      }
    })
    const avenue = M.avenue.filter((_, i, a) => !(i % 3) || i === a.length-1).map(v => vertex(v, M.ward(v)))
    for (let k = 1; k < avenue.length; k++) segment(avenue[k-1], avenue[k], S.AVENUE, avenue[k].i, true)
    // The two turning circles are paved all the way to their centres.
    for (const [j,v] of M.rings.entries()) {
      const i=M.ward(v), end=j ? avenue[avenue.length-1] : avenue[0]
      const c=vertex(v,i)
      segment(end,c,S.AVENUE,i,true)
      let best=5.75, road
      for (const s of segments) if (!s.avenue && s.i===i) {
        const d=add(s.b.v,s.a.v,-1)
        const k=max(0,min(1,dot(add(v,s.a.v,-1),d)/dot(d,d)))
        const p=mix(s.a.v,s.b.v,k), gap=dist(v,p)
        if (gap<best+.01 && gap<s.width+4.1) { best=gap; road=[s,k,p] }
      }
      if (road) {
        const [s,k,p]=road, n=vertex(p,i)
        s.cuts.push([k,n]); segment(c,n,s.width,i,true)
      }
    }
    // Intersect in the street's own sheet. A short T may stop just shy of the centre line.
    const det = (x, z, u, v) => x*v-z*u
    const ends = new Map()
    for (const s of segments) for (const n of [s.a, s.b]) ends.set(n, (ends.get(n) || 0)+1)
    for (let j = 0; j < segments.length; j++) {
      const s = segments[j], { i } = s
      const [x,z] = S.local(i,s.a.v), [u,v] = S.local(i,s.b.v), dx = u-x, dz = v-z
      for (let k = j+1; k < segments.length; k++) {
        const b = segments[k]
        if (s.avenue || (!b.avenue && i !== b.i) || s.a === b.a || s.a === b.b || s.b === b.a || s.b === b.b) continue
        if (dist(s.a.v,b.a.v) > hypot(dx,dz)*1.1 + dist(b.a.v,b.b.v)+1) continue
        const [p,q] = S.local(i,b.a.v), [r,h] = S.local(i,b.b.v), ex = r-p, ez = h-q
        const d = det(dx,dz,ex,ez)
        if (abs(d) < 1e-6) continue
        const l = det(p-x,q-z,ex,ez)/d, m = det(p-x,q-z,dx,dz)/d
        if (min(l,m,1-l,1-m) < -1e-6) continue
        const n = vertex(M.way(i,x+dx*l,z+dz*l),i)
        s.cuts.push([l,n]); b.cuts.push([m,n])
      }
    }
    for (const [n,count] of ends) if (count === 1 && !segments.some(s => s.avenue && (s.a === n || s.b === n))) {
      let best = 2.16, hit
      for (const s of segments) {
        if (s.a === n || s.b === n || (!s.avenue && s.i !== n.i)) continue
        const d = add(s.b.v,s.a.v,-1), k = max(0,min(1,dot(add(n.v,s.a.v,-1),d)/dot(d,d)))
        const gap = dist(n.v,mix(s.a.v,s.b.v,k))
        if (gap < best && (gap < .78 || s.avenue)) { best = gap; hit = [s,k] }
      }
      if (hit) {
        const [s,k] = hit, v = mix(s.a.v,s.b.v,k)
        const near = s.cuts.find(([,p]) => dist(v,p.v) < .22)
        if (near) { for (const b of segments) for (const c of b.cuts) if (c[1] === n) c[1] = near[1] }
        else { n.v = v; s.cuts.push([k,n]) }
      }
    }
    function edge (a,b,s) {
      const e = { a,b,s, t: dir(a.v,b.v), length: dist(a.v,b.v) }
      edges.push(e); a.out.push(e)
      return e
    }
    for (const s of segments) {
      const cuts = s.cuts.sort((a,b) => a[0]-b[0])
      for (let k = 1; k < cuts.length; k++) {
        const a = cuts[k-1][1], b = cuts[k][1]
        if (a === b || a.out.some(e => e.b === b)) continue
        const e = edge(a,b,s), f = edge(b,a,s)
        e.back = f; f.back = e
      }
    }
    for (const n of nodes) n.seam = n.out.some(e => e.s.i !== n.i)
    for (const {v,out} of nodes) if (out.length) {
      const axis = out[0].t, right = cross(axis,v)
      for (const e of out) e.angle = atan2(dot(e.t,right),dot(e.t,axis))
      out.sort((a,b) => a.angle-b.angle)
      out.forEach((e,k) => { e.back.next = out[(k+1)%out.length] })
    }
    const dead = nodes.filter(n => n.out.length === 1).map(n => [M.WARDS[n.i].key, ...S.local(n.i,n.v).map(x => +x.toFixed(2))])
    return { nodes, edges, dead }
  }

  function loop (edges) {
    const points = [], far = [0], tips = [], turns = []
    const push = v => {
      if (points.length) {
        const d = dist(points[points.length-1],v)
        if (d < .005) return
        far.push(far[far.length-1]+d)
      }
      points.push(v)
    }
    // Pull in by parked cars and on a diagonal approach to a ward seam.
    const lane = e => e.s.avenue ? 1.44 : S.WARDS[M.WARDS[e.s.i].key].places.taxi ? .76 : min(1.38,e.s.width*.46)
    const offset = (e,k) => {
      const v = e.s.avenue ? mix(e.a.v,e.b.v,k) : M.way(e.s.i,...e.xy.map((x,j) => x+(e.end[j]-x)*k))
      let width = lane(e)
      if (!e.s.avenue) {
        const d=min(e.a.seam ? k*e.length : 99,e.b.seam ? (1-k)*e.length : 99)
        width=min(width,.702+.68*max(0,min(1,(d-2.8)/4)))
      }
      return unit(add(v,cross(e.a.v,e.t),width/R))
    }
    for (const e of edges) {
      e.xy = S.local(e.s.i,e.a.v); e.end = S.local(e.s.i,e.b.v)
      const r = e.back.t, t = e.next.t
      e.turn = atan2(-dot(cross(r,e.b.v),t),-dot(r,t))
      e.trim = min(e.length*.43,e.next.length*.43,.28+abs(e.turn)*1.18)
    }
    edges.forEach((e,k) => {
      const start = edges[mod(k-1,edges.length)].trim/e.length, end = 1-e.trim/e.length
      const count = Math.ceil((end-start)*e.length/.24)
      for (let j = 0; j < count; j++) push(offset(e,start+(end-start)*j/count))
      const a = offset(e,end), b = offset(e.next,e.trim/e.next.length)
      const p = offset(e,1), q = offset(e.next,0)
      const dead = e.next === e.back
      const c = dead ? e.b.v : mix(e.b.v,mix(p,q,.5),min(1.95,2/(1+cos(e.turn))))
      for (let j = 0; j < 12; j++) {
        const u = j/12
        push(mix(mix(a,c,u),mix(c,b,u),u))
        if (j === 6) {
          if (dead) tips.push(far[far.length-1])
          else if (abs(e.turn) > .18) turns.push([far[far.length-1],e.turn])
        }
      }
    })
    const n = points.length, LONG = far[n-1]+dist(points[n-1],points[0])
    far.push(LONG)
    const tangent = points.map((v,i) => unit(add(dir(v,points[(i+1)%n]),dir(v,points[mod(i-1,n)]),-1)))
    function sample (s,out) {
      s = mod(s,LONG)
      let a = 0,b = n
      while (b-a>1) { const m = (a+b)>>1; if (far[m]<=s) a=m; else b=m }
      const k = (s-far[a])/(far[b]-far[a]), v = out.v,t = out.t
      b %= n
      for (let i=0;i<3;i++) {
        v[i] = points[a][i]*(1-k)+points[b][i]*k
        t[i] = tangent[a][i]*(1-k)+tangent[b][i]*k
      }
      const h = hypot(v[0],v[1],v[2]),d = dot(v,t)/(h*h)
      for (let i=0;i<3;i++) { t[i] -= d*v[i]; v[i] /= h }
      const l = hypot(t[0],t[1],t[2])
      for (let i=0;i<3;i++) t[i] /= l
      return out
    }
    function at (s,off = 0) {
      const {v,t} = sample(s,{v:[],t:[]}), right = cross(t,v), p = off ? unit(add(v,right,off/R)) : v
      const [x,z] = W.flat({mid:[0,0],r:M.R},p), g = W.turned(p,right,true)
      return {x,z,yaw:atan2(g[0],g[2]),v:p,t,right}
    }
    return { LONG, length: LONG, points, far, edges, tips, turns, at, sample }
  }
  function build () {
    const g = graph(), loops = []
    for (const first of g.edges) if (!first.used) {
      const edges = []
      for (let e = first; !e.used; e = e.next) { e.used = true; edges.push(e) }
      loops.push(loop(edges))
    }
    return { ...g, loops }
  }
  return { build, obstacles }
})()
if (typeof module !== 'undefined') module.exports = Roads
else window.Roads = Roads
