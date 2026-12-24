// The people who hurry past in Tokyo, in two shades of grey, no face, only an outline
// one knows at once (a coat, long hair, a rucksack, an umbrella). Smooth all round, for they are painted flat (tokyo_crowd.js, which makes them walk).
/* global THREE, Shapes */
'use strict'
const Figures = (() => {
  const { sin, cos, PI } = Math
  const LOW = 0.066 // the head sits that much closer to the shoulders than it is drawn below: no long necks
  const kinds = 'suit office long coat hood pack pupil bun rain trolley phone bag clerk cook maid'.split(' ')
  const feminine = kind => ['office','long','pupil','bun','rain','bag','maid'].includes(kind)
  // which joint each part hangs on: 1 thigh, 2 shin, 3 foot, 4 arm, 5 what the left hand carries, 6 trunk, 7 head, 8 what is pulled along, 9 the shadow; the sign is its side, or -6 for coat tails
  function make (kind) {
    const f = new Shapes.Form(); const joints = []; let joint = 0; const is = (...names) => names.includes(kind)
    const part = (j) => { while (joints.length < f.parts.body.length) joints.push(joint); joint = j }
    // Cross sections: rows of [height, half width, half depth, its middle z, x]; deep: a shade darker (hair, shoes, bags)
    function skin (rows, { n = 8, deep = false, ends = true, open = false, pleat = false } = {}) {
      const p = []; const q = []
      const spot = ([y, w, d, z = 0, x = 0, skew = 0], k) => {
        const gap = open ? .14 + Math.max(0, 1.21-y)*.95 : 0
        const a = gap + k * 2 * (PI-gap) / n
        const fold = pleat && k%2 && y<.8 ? .86 : 1
        return [[x + w*fold*sin(a) + skew*cos(a), y, z + d*fold*cos(a)], [sin(a), 0, cos(a)]]
      }
      const put = (...all) => all.forEach(([a, b]) => { p.push(...a); q.push(...b) })
      for (let i = 1; i < rows.length; i++) for (let k = 0; k < n; k++) { const [a, b, c, d] = [spot(rows[i - 1], k), spot(rows[i - 1], k + 1), spot(rows[i], k + 1), spot(rows[i], k)]; put(a, b, c, a, c, d) }
      if (ends) for (const [row, up] of [[rows[0], -1], [rows[rows.length - 1], 1]]) for (let k = 1; k < n - 1; k++) { const t = [0, k, k + 1].map((j) => [spot(row, j)[0], [0, up, 0]]); put(...(up > 0 ? t : t.reverse())) }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); f.add(g, deep ? 0x000000 : 0xffffff)
    }
    // what most of them put up when it rains, with the arm that holds it (tokyo_crowd.js: joint 10)
    const canopy = () => { f.box(0.018, 1.05, 0.018, 0xffffff, 0.17, 1.6, 0.29); skin([[1.94, 0.6, 0.6, 0.24, 0.14], [2.06, 0.47, 0.47, 0.24, 0.14], [2.15, 0.24, 0.24, 0.24, 0.14], [2.19, 0.02, 0.02, 0.24, 0.14]], { n: 12, deep: true }) }
    const done = () => { part(0); joints.forEach((j, i) => { if (j === 7) f.parts.body[i].translate(0, -1.66, 0).scale(1.08, 1.08, 1.08).translate(0, 1.66 - LOW, 0) }); const geo = f.meshes()[0].geometry; const ids = []; f.parts.body.forEach((g, i) => { for (let k = 0; k < g.attributes.position.count; k++) ids.push(joints[i]) }); geo.setAttribute('joint', new THREE.Float32BufferAttribute(ids, 1)); return geo }
    if (is('brolly')) { part(10); skin([[1.16, .034, .15, .15, .195, -.025], [1.22, .037, .15, .15, .195, -.025], [1.24, .047, .052, .02, .22], [1.4, 0.05, 0.058, 0, 0.2], [1.54, 0.044, 0.05, 0, 0.17]]); canopy(); return done() }
    const skirt = is('office', 'pupil', 'bun', 'maid')
    const coat = is('coat', 'long', 'rain')
    const wide = is('bag', 'phone')
    const loose = is('hood', 'pack')
    const boot = is('pupil', 'long', 'rain')
    const slim = feminine(kind)
    const hip = slim ? .146 : .155
    const waist = slim ? .105 : loose ? .164 : .131
    const shoulder = slim ? .165 : loose ? .208 : .192
    const sleeve = loose ? .067 : slim ? .041 : .048
    const hand = shoulder + .043
    const tube = { n: 6, ends: false }
    const dark = { n: 6, deep: true }
    const black = 0x000000
    for (const s of [-1, 1]) {
      const x = s * (wide ? .089 : slim ? .069 : .081)
      const w = wide ? .093 : slim ? .048 : .055
      part(s)
      skin([[.51,w,w*1.12,0,x],[.81,wide ? .099 : w+.021,wide ? .106 : w+.033,-.008,x],
        [1.065,wide ? .097 : .083,.096,-.009,x]], tube)
      part(2*s)
      skin([[wide ? .095 : .052,wide ? .097 : .031,wide ? .091 : .035,0,x],
        [.36,wide ? .09 : w+.004,wide ? .095 : w+.009,-.016,x],
        [.586,w,w*1.12,0,x]], tube)
      if (boot) skin([[.066,.041,.047,0,x],[.185,.036,.041,0,x],[is('pupil') ? .443 : .25,.054,.062,-.012,x]], {...tube,deep:true})
      part(3*s)
      const shoe = loose || wide ? .055 : .044
      if (boot) f.box(.061,.046,.054,black,x,.023,-.031)
      skin([[0,shoe,boot ? .069 : .113,boot ? .093 : .049,x],[loose || wide ? .054 : .033,shoe,.115,.049,x],
        [.109,.038,.05,-.005,x]], {n: 8, deep: true})
      part(4*s)
      const up = s>0 && is('rain','phone','clerk','cook','maid')
      const pocket = s<0 && is('hood','coat','phone')
      const pull = s>0 && is('trolley')
      const elbow = s*(hand+.009)
      const end = pull ? -.158 : .067
      const cuff = up ? [[1.16,.031,.051,.012,elbow],[1.237,sleeve,.055,-.011,elbow]]
        : pocket ? [[1.036,.029,.033,.084,-.127],[1.08,sleeve*.78,.043,.055,-.173],[1.246,sleeve,sleeve,-.086,elbow]]
          : [[.847,.019,.029,end,s*hand],[.962,sleeve*.71,.037,end-.018,s*hand],
            [1.235,sleeve*.86,sleeve,pull ? -.097 : -.046,elbow]]
      skin([...cuff,[1.506,sleeve,sleeve*1.28,0,s*shoulder],[1.555,.032,.042,0,s*(shoulder-.029)]], {n:6})
      if (up) skin([[1.16,.036,.148,.149,(elbow+.17)/2,(.17-elbow)/2],[1.227,.035,.154,.15,(elbow+.17)/2,(.17-elbow)/2],
        [1.25,.029,.042,.271,.17]], {n:6})
      if (up && is('phone')) f.box(.067,.134,.015,black,.17,1.258,.31,-.32)
      if (up && is('rain')) { part(10); canopy() }
    }
    part(6)
    // A high waist and a sharp shoulder break. The jacket hem sits clear of the hips.
    skin([[.945,hip,.104,-.012],[1.047,hip+.008,.108,-.013],[1.211,waist,.08],
      [1.406,shoulder-.021,.108,.016],[1.54,shoulder,.084],[1.586,.058,.055]], {ends:false})
    if (coat) {
      part(-6)
      // Leave a widening gap between the two front edges below the belt.
      skin([[is('long') ? .403 : .576,.244,.206,-.059],[.946,.193,.157,-.028],
        [1.205,waist+.024,.108],[1.51,shoulder+.01,.109]], {n:10,ends:false,open:true})
    }
    part(6)
    if (skirt) {
      const flare = is('bun','maid')
      skin([[is('bun') ? .302 : is('pupil') ? .746 : .599,flare ? .266 : is('pupil') ? .209 : .166,flare ? .237 : .163,.009],
        [1.007,.161,.12,-.008],[1.21,waist+.006,.087]], {n:flare ? 16 : 10,ends:false,pleat:flare})
    }
    if (is('suit','clerk','hood','pupil','phone')) {
      const crop = is('pupil','phone')
      skin([[crop ? 1.159 : .904,waist+.039,.125,-.009],[crop ? 1.374 : 1.16,waist+.016,.118],[1.523,shoulder,.101]], {ends:false})
    }
    if (is('hood','rain','coat','bun')) {
      const r = is('bun') ? .051 : is('hood') ? .136 : .089
      skin([[1.48,r,.077,-.043],[1.584,r,.91*r,-.028],[1.643,r*.82,r*.75,-.014]], {n:6,deep:is('coat','bun')})
    }
    if (is('pack','pupil')) skin([[1.02,.117,.066,-.162],[1.09,.146,.099,-.177],[1.408,.125,.091,-.155],[1.51,.078,.046,-.113]], dark)
    if (is('maid','cook','clerk')) skin([[.722,.139,.019,.128],[1.061,.13,.019,.112],[1.414,.079,.016,.119]], dark)
    if (is('bag')) {
      for (const z of [-.085,.085]) f.box(.017,.44,.018,black,-.18,1.329,z)
      skin([[.841,.064,.133,0,-.202],[1.135,.048,.165,0,-.199]], dark)
    }
    part(7)
    skin([[1.547,.062,.056],[1.719,.047,.047,.018]], tube)
    skin([[1.662,.023,.028,.059],[1.704,.061,.069,.034],[1.803,.083,.094,.019],[1.873,.057,.065,.008]])
    const bob = is('office','maid','phone')
    const low = is('long') ? 1.357 : bob ? 1.627 : 1.717
    skin([[low,bob || is('long') ? .098 : .06,bob ? .076 : .04,is('long') ? -.128 : -.049],
      [1.79,.096,.088,-.017],[1.864,.089,.101,.009],[1.909,.042,.048,-.003]], {deep:true})
    if (is('bun','bag','pupil')) {
      skin(is('bun') ? [[1.828,.036,.04,-.081],[1.894,.059,.063,-.087],[1.948,.032,.033,-.077]]
        : [[1.457,.018,.024,-.192],[1.693,.048,.05,-.151],[1.845,.031,.044,-.087]], dark)
    }
    if (is('hood')) for (const x of [-.093,.093]) f.box(.038,.089,.068,black,x,1.791,.006)
    if (is('pack','clerk')) f.box(.158,.017,.125,black,0,1.836,.108)
    if (is('office')) skin([[1.832,.088,.097],[1.875,.136,.122,0,-.02],[1.928,.058,.068,0,-.039]],dark)
    if (is('cook')) skin([[1.826,.091,.105],[1.944,.118,.122],[1.99,.101,.102]])
    if (is('maid')) skin([[1.852,.107,.035,.029],[1.952,.092,.023,.012]])
    if (is('coat')) skin([[1.836,.166,.181],[1.854,.164,.18],[1.862,.101,.111],[1.949,.086,.094]],dark)
    if (is('suit','office')) {
      part(-5)
      for (const z of [.023,.103]) f.box(.013,.104,.014,black,-hand,.814,z)
      f.box(is('suit') ? .065 : .1,.235,is('suit') ? .368 : .26,black,-hand,.658,.064)
    }
    if (is('trolley')) {
      part(8)
      f.box(.224,.454,.166,black,hand,.297,-.368,.35).box(.017,.46,.017,black,hand,.674,-.231,.35)
      f.box(.192,.059,.065,black,hand,.032,-.422)
    }
    part(9); f.add(new THREE.PlaneGeometry(0.56, 0.42), 0x000000, 0, 0.015, 0, -PI / 2) // its shadow
    return done()
  }
  // These swatches become linear accents before ink.js applies its contrast curve.
  const tones = [0xbabbbc, 0xb6b7b8, 0xbcbdbd, 0xb8b9ba, 0xbebfbf, 0xb4b5b6]
  return { kinds, make, tones, feminine }
})()
if (typeof module !== 'undefined') module.exports = Figures; else window.Figures = Figures
