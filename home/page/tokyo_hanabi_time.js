// Sumida festival. The water runs from z=6 to z=16 in the lawn's frame.
'use strict'
const HanabiTime = (() => {
  const node = typeof module !== 'undefined'
  const M = node ? require('./tokyo_map') : window.TokyoMap
  const W = node ? require('./walk') : window.Walk
  const o = (node ? require('./planet') : window.Planet).get('tokyo')
  const pi = Math.PI
  const layout = {
    stall: [[-9.3,-4.8],[-6.4,-4.8],[-3.5,-4.8],[3.5,-4.8],[6.4,-4.8],[9.3,-4.8],[-9.7,-1.8,pi/2],[9.7,-1.8,-pi/2],[-9.7,1.1,pi/2]],
    gate: [[0,-5.2,pi]], board: [[1.25,-3.9]], stage: [[6.45,.29]],
    string: [[-4.7,-2.94],[4.7,-2.94]], sheet: [[-5.6,1.22],[-1.7,1.22],[2,1.22]],
    steps: [[-8.8,4.5],[-5.6,4.5],[-2.4,4.5],[.8,4.5],[4,4.5]],
    bridge: [[8.4,11,-pi/2]], boat: [[-7,8.4,.13],[3,8.7,-.17]], barge: [[-1.8,13]]
  }
  function site (base = M.put(M.no.ryogoku, [0,12])) {
    const places = {}, uses = [], seats = []
    for (const key in layout) places[key] = layout[key].map(([x,z,a = 0]) => {
      const p = W.on(o, base, [x,0,z], a)
      return [p.x-o.mid[0],p.z-o.mid[1],p.yaw]
    })
    function use (place, z, say, does, pose, item, secs, told) {
      const p = W.on(o, place, [0,0,z])
      uses.push({ say, does, at: [p.x-o.mid[0],p.z-o.mid[1]], from: 1.38, pose, item, secs, told })
    }
    use(places.stall[4],1.08,'捞金鱼','在河边用纸网捞金鱼','pick','poi',7,['小红鱼在纸网上打了个滚，又游回去了。','捞到一条花尾巴！看了一会儿，把它放回了水里。'])
    use(places.stall[6],1.08,'玩射的','在庙会打软木塞靶','fish','cork',6,['啪！最上排的小熊倒了。','擦过纸盒，软木塞在地上弹了两下。'])
    use(places.stall[0],1.08,'吃刨冰','在屋台吃刨冰','tea','kakigori',9,['舌头被糖浆染成了蓝色。','第一口太大，额头凉得发紧。'])
    use(places.stage[0],2.24,'敲太鼓','在河畔的木台前敲太鼓','piano','bachi',6,['咚、咚咚！河对岸也传来一声回响。','最后一下连脚底都在震。'])
    use(places.steps[4],-1.63,'点线香花火','在河边垂着手看线香花火','fish','senko',10,['火珠吐出一小丛松针，悄悄熄了。','屏住气，手里的小金球又亮了几秒。'])
    const target = W.on(o, places.barge[0], [0,0,0])
    function seat (place, xyz, say, does, pose) {
      const p = W.on(o, place, xyz, pi)
      seats.push({ say, does, pose, at: [p.x-o.mid[0],p.y,p.z-o.mid[1]], yaw: p.yaw, look: W.toward(o,p,target), tilt: pose==='sit' ? .5 : .6 })
    }
    for (const p of places.steps) for (const x of [-.78,.78]) seat(p,[x,.684,-.151],'坐看烟花','坐在隅田川边的石阶上','sit')
    for (const p of places.sheet) seat(p,[-.38,.045,.89],'躺看烟花','躺在蓝色野餐布上看烟花','sleep')
    return { places, uses, seats }
  }
  const local = new Date(0), T = { shift: 0, LONG: 39600 } // every night, all night: from half past six till half past five (a whole number of both rounds)
  let minute, offset
  function at (ms = Date.now() + T.shift) { // shift: the world's hour may have been turned (dial.js)
    const m = Math.floor(ms / 60000)
    if (m !== minute) { minute = m; local.setTime(ms); offset = local.getTimezoneOffset() }
    const t = (ms / 1000 - offset * 60 + 19800) % 86400 // seconds since half past six in the evening
    return t < T.LONG ? t : -1
  }
  const show = [], finale = []
  // The first six inks are vermilion, gold, emerald, blue, violet and silver.
  // Each minute passes a different pair of colours from the near bank to the far.
  // The flowers open beyond the far bank, over the roofs: from the water's edge one sees them without bending one's neck.
  function fire (list, t, kind, x, y, z, radius, hue, core = 1) {
    if (y > 20) { x *= 1.35; y = y * .8 - 1; z += 19; radius *= 1.12 }
    list.push({ t, kind, x, y, z, radius, hue, core })
  }
  for (let i = 0; i < 6; i++) {
    const [a,b] = [[3,6],[0,2],[4,1],[2,3],[6,5],[1,0]][i], side = i%2 ? -1 : 1
    let n = 0 // most flowers have a smaller one beside them, half a beat later and further off; the golden willow stands alone
    const at = (t,kind,x,y,z,r,h,c) => {
      fire(show,60*i+t,kind,side*x,y,z,r,h,c)
      if (y > 20 && r < 14 && !/heart|cat|robot|star|willow/.test(kind) && (t < 24 || t > 34) && ++n%3) fire(show,60*i+t+.55+.2*(n%2),n%2 ? 'kiku' : 'botan',side*(x > 0 ? x-13 : x+13),y-3+n%4,z+7,r*.78,(h+3)%6,c)
    }
    at(1.8, i%2 ? 'botan' : 'kiku', 0,30,7,12,a,b)
    at(3.7, 'botan', 10,25,3,8,b,5)
    at(5.25, i%2 ? 'ring' : 'palm', -6,21,2,8,b,5)
    at(8.35, ['heart','cat','robot','star','heart','cat'][i], 0,27,5,9,b,5)
    at(9.9, 'kiku', 9,30,9,10,a,1)
    at(11.55,'botan',-9,24,3,8,b,a)
    at(11.94,'double',9,36,12,13,a,b)
    at(13.6,'glitter',-6,26,5,9,1,b)
    at(14.9,i%2 ? 'crossette' : 'saturn',1,29,6,11,a,5)
    at(17.55,'strobe',-13,29,8,9,5,a)
    at(17.76,'change',11,24,1,8,b,a)
    at(18.06,'kiku',0,39,14,14,a,1)
    at(20.52,'fan',0,0,0,0,b,1)
    at(21.35,'senrin',-7,31,9,12,a,b)
    at(22.08,'glitter',9,25,4,9,b,1)
    at(22.64,'double',-2,38,13,15,a,b)
    // Leave the entire sky to kamuro, including the time it takes to fall.
    at(27,'willow',0,36,10,17.4,1,5)
    at(33.2,'kiku',8,29,9,10,a,b)
    at(34.76,i%2 ? 'saturn' : 'crossette',-3,27,6,10,b,a)
    at(36.3,'botan',8,24,3,8,a,5)
    at(38,'change',4,34,9,13,a,b)
    at(39.6,'ring',-9,26,4,9,1,b)
    at(41.9,'senrin',0,29,6,12,b,a)
    at(43.5,'kiku',9,32,10,11,b,1)
    at(45.4,'palm',-8,26,4,9,b,1)
    at(46.8,'botan',7,34,11,12,a,b)
    at(48.9,'tiger',0,0,0,0,1,a)
    at(49.62,'saturn',0,28,5,11,b,a)
    at(51.7,'glitter',-10,25,3,8,a,1)
    at(52.18,'strobe',11,29,7,10,5,b)
    at(53.25,'double',0,38,12,14,b,a)
    at(54.74,'fan',0,0,0,0,a,b)
    for (let j=0;j<7;j++) at(55.1+j*.31,'mine',4*(j-3),12+3*(j%2),1+j%3,4.8,j%2?a:b,1)
    at(57.6,'kiku',-11,31,8,11,b,1)
    at(57.88,'glitter',10,24,2,8,a,5)
    at(58.65,'change',1,39,14,15,1,a)
  }
  // Replace the end of every fifteenth minute with a wide, rising barrage.
  fire(finale,889.7,'tiger',0,0,0,0,1,5)
  for (let j=0;j<3;j++) {
    const t = 890+j*2.06, h = [3,6,0][j]
    for (let k=0;k<5;k++) fire(finale,t+k*.19,'mine',(j%2?-1:1)*6*(k-2),12+k*1.6,1+k,5,k%2?h:1,5)
    fire(finale,t+.83,['botan','strobe','glitter'][j],-12,28,5,10,h,5)
    fire(finale,t+1.04,['saturn','crossette','botan'][j],12,31,8,11,5,h)
    fire(finale,t+1.34,['double','senrin','kiku'][j],0,39,13,15.6,h,1)
  }
  fire(finale,896,'fan',0,0,0,0,1,5)
  fire(finale,896.52,'glitter',-9,25,6,9,1,5)
  fire(finale,896.78,'glitter',9,25,6,9,1,5)
  // The last crown opens exactly on the quarter.
  fire(finale,900,'willow',0,36,10,17.4,1,5)
  // Heights above the bank in each piece's own frame.
  const arch = x => 1.92-.065*x*x
  function floor (key,x,z) {
    if (key==='bridge' && Math.abs(x)<=5.2 && Math.abs(z)<.89) return arch(x)+.07
    if (key==='steps' && Math.abs(x)<=1.6 && Math.abs(z)<1.48) return .96-.24*Math.floor((z+1.48)/.74)
    return null
  }
  return Object.assign(T, { site, layout, at, show, finale, arch, floor })
})()
if (typeof module !== 'undefined') module.exports = HanabiTime
else window.HanabiTime = HanabiTime
