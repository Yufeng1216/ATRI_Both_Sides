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
      seats.push({ say, does, pose, at: [p.x-o.mid[0],p.y,p.z-o.mid[1]], yaw: p.yaw, look: W.toward(o,p,target), tilt: pose==='sit' ? .96 : .8 })
    }
    for (const p of places.steps) for (const x of [-.78,.78]) seat(p,[x,.684,-.151],'坐看烟花','坐在隅田川边的石阶上','sit')
    for (const p of places.sheet) seat(p,[-.38,.045,.89],'躺看烟花','躺在蓝色野餐布上看烟花','sleep')
    return { places, uses, seats }
  }
  const local = new Date(0), T = { shift: 0 }
  let minute, offset
  function at (ms = Date.now() + T.shift) { // shift: the world's hour may have been turned (dial.js)
    const m = Math.floor(ms / 60000)
    if (m !== minute) { minute = m; local.setTime(ms); offset = local.getTimezoneOffset() }
    const t = (ms / 1000 - offset * 60) % 86400 - 68400
    return t >= 0 && t < 14400 ? t : -1
  }
  const show = [], finale = []
  function fire (list, t, kind, x, y, hue) { list.push({ t, kind, x, y, hue: hue % 6 }) }
  for (let i = 0; i < 60; i++) {
    const k = i % 10, j = Math.floor(i / 10)
    if (k === 8) continue
    if (k === 7) {
      for (let a = 0; a < 9; a++) fire(show, i*6+1+a*.35, 'mine', (a-4)*2, 9+4*(a%2), j+a)
    } else fire(show, i*6+1.9, ['kiku','botan','kiku','willow','senrin',['heart','cat','robot','star'][j%4],'botan','','willow','senrin'][k], 5*Math.sin(i*2), 17+i*7%9, i+j)
  }
  // The last crowns open exactly on the quarter.
  for (let i = 0; i < 24; i++) fire(finale, 890+i*.34, i%3 ? 'mine' : 'senrin', (i%7-3)*3, 10+i%5*3, i)
  for (let i = -1; i <= 1; i++) fire(finale, 900, i ? 'kiku' : 'willow', i*10, i ? 19 : 26, i+2)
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
