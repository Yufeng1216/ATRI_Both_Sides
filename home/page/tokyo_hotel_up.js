// The two upper storeys of the theme hotel in Shibuya (tokyo_hotel.js) and its lift: a corridor with a sleeper compartment, a
// sweets room and a tree house, and above them a suite in the clouds. All in the hotel's own measure. SOLID, SEATS, USES, LIFT
// and FLOORS are plain numbers, for storeys.js, ../seats.js and ../uses.js, in node too.
/* global THREE */
'use strict'
const HotelUp = (() => {
  const FLOORS = [2.85, 5.45]; const HIGH = 2.4 // the upper face of each floor; how high the rooms are
  const LIFT = { x: -2.55, z: 0.95, half: 0.42 }
  const q = Math.PI / 2; const both = [-1, 1]
  const milk = 0xffefd1; const rose = 0xf28eab; const ruby = 0xb33167; const gold = 0xefad51; const sun = 0xffdf87; const navy = 0x252056; const wood = 0x833f37; const aqua = 0x75fff1; const white = 0xffffff
  // the ways in: 201, 202, 203
  const DOORS = [[-1.98, -1.08], [-0.1, 0.8], [1.15, 2.05]]
  const TOP = 2 // of a door

  // ----- what one cannot walk through: [x, z, half x, half z] -----
  const SHAFT = [-2.54, 0.95, 0.48, 0.48]; const NOOK = [-2.55, 1.7, 0.47, 0.27]
  const SOLID = [[
    SHAFT, NOOK,
    [-2.49, 0.45, 0.51, 0.05], [-0.59, 0.45, 0.49, 0.05], [0.975, 0.45, 0.175, 0.05], [2.525, 0.45, 0.475, 0.05], // the wall of the corridor
    [-1, -1.05, 0.05, 1.5], [1, -1.05, 0.05, 1.5], // between the rooms
    [-0.58, 0.55, 0.42, 0.06], [2.82, 1.1, 0.18, 0.32], [1.2, 1.79, 0.46, 0.16], // sliding door, milk machine, window seat
    [-2.66, -1.64, 0.34, 0.88], [-1.27, -1.25, 0.22, 0.7], [-1.69, -2.38, 0.38, 0.17], // 201: bunk, bench, table
    [-0.45, -2.2, 0.53, 0.35], [-0.5, -1.55, 0.45, 0.3], [-0.6, -0.92, 0.35, 0.33], [-0.62, 0.0, 0.24, 0.24], [0.72, -2.33, 0.2, 0.2], [0.87, -0.1, 0.05, 0.44], [0.87, -1.3, 0.05, 0.62], // 202: cake, macaron, sweets, door, lollipops
    [2.42, -1.93, 0.57, 0.6], [2.42, -1.07, 0.42, 0.3], [1.38, -2.2, 0.22, 0.22], [2.74, -0.42, 0.21, 0.21], [2.55, 0.08, 0.2, 0.2], [1.12, -0.1, 0.06, 0.44] // 203: tree, bed, mushroom, stump, mushroom, door
  ], [
    SHAFT, NOOK,
    [-2.2, -1.6, 0.6, 0.3], [-2.2, -1.6, 0.3, 0.6], [-2.2, -1.6, 0.46, 0.46], [-2.87, -1.6, 0.13, 0.9], // the tub, what stands behind it
    [-0.25, -1.9, 0.17, 0.17], [2.2, -1.5, 0.8, 0.9], // telescope, balloon bed
    [0.9, 1.6, 0.9, 0.35], [2.45, 1.5, 0.3, 0.3], [-0.4, 1.6, 0.2, 0.2], // sofa, gramophone, little moon table
    [-1.05, 0.27, 0.11, 0.11], [-1.05, 1.82, 0.11, 0.11] // the arch before the lift
  ]]

  // `at`: the feet, or where one sits, on the very top of the mattress or cushion (../seats.js goes 0.16 below that); one lies with the head away from `look`
  const H = '涩谷城堡酒店'
  const SEATS = [
    { floor: 1, at: [-2.6, FLOORS[0] + 0.5, -0.86], look: [0, 1], say: '躺进卧铺', does: `躺在${H}201列车房的卧铺上休息`, pose: 'sleep' },
    { floor: 1, at: [-1.3, FLOORS[0] + 0.45, -1.6], look: [-1, 0], say: '坐到窗边', does: `坐在${H}201列车房的窗边长椅上`, pose: 'sit' },
    { floor: 1, at: [-0.58, FLOORS[0] + 0.52, -0.76], look: [0, 1], say: '躺上草莓蛋糕', does: `躺在${H}202甜点房的草莓蛋糕床上休息`, pose: 'sleep' },
    { floor: 1, at: [-0.62, FLOORS[0] + 0.43, 0], look: [1, 0], say: '坐到马卡龙上', does: `坐在${H}202甜点房的马卡龙凳子上`, pose: 'sit' },
    { floor: 1, at: [2.36, FLOORS[0] + 0.46, -0.84], look: [0, 1], say: '钻进树洞睡觉', does: `躺在${H}203树屋房的树洞床上休息`, pose: 'sleep' },
    { floor: 1, at: [1.38, FLOORS[0] + 0.43, -2.2], look: [0.3, 1], say: '坐到蘑菇上', does: `坐在${H}203树屋房的红蘑菇上`, pose: 'sit' },
    { floor: 1, at: [2.55, FLOORS[0] + 0.43, 0.08], look: [-1, -0.2], say: '坐到蘑菇上', does: `坐在${H}203树屋房的树桩桌旁`, pose: 'sit' },
    { floor: 1, at: [1.2, FLOORS[0] + 0.45, 1.76], look: [0, -1], say: '坐到窗下', does: `坐在${H}二楼走廊的窗下`, pose: 'sit' },
    { floor: 2, at: [1.79, FLOORS[1] + 0.52, -0.74], look: [0, 1], say: '躺进热气球', does: `躺在${H}301云上套房的热气球床上休息`, pose: 'sleep' },
    { floor: 2, at: [0.5, FLOORS[1] + 0.45, 1.5], look: [0, -1], say: '坐到云上', does: `坐在${H}301云上套房的云朵沙发上`, pose: 'sit' },
    { floor: 2, at: [1.3, FLOORS[1] + 0.45, 1.5], look: [0, -1], say: '坐到云上', does: `坐在${H}301云上套房的云朵沙发上`, pose: 'sit' },
    { floor: 2, at: [-2.12, FLOORS[1] + 0.3, -1.33], look: [1, -0.4], say: '坐进泡泡浴缸', does: `穿着睡衣坐在${H}301云上套房的泡泡浴缸里`, pose: 'sit' }
  ]
  const use = (floor, at, from, say, does, pose, item, secs, told) => ({ floor, at, from, say, does: `在${H}${does}`, pose, item, secs, told })
  const USES = [
    use(1, [-1.69, -2.3], 1.2, '喝杯热茶', '201房的小桌边喝热茶', 'tea', 'cup', 7, ['茶匙在杯子里叮叮响，像真的在过铁桥。', '窗外那户人家的灯，到现在还没睡。', '喝到杯底，茶叶拼成了一个小站名。']),
    use(1, [-1.16, -1.35], 1.2, '看路线图', '201房研究星空路线图', 'think', '', 6, ['下一站猎户座，停车三分钟。', '终点站写的是“早安”。', '北斗七星要换乘，扶梯在勺子柄那头。']),
    use(1, [0.3, -2.5], 1.2, '数巧克力格', '202房数巧克力墙有几格', 'peer', '', 6, ['少了一角，牙印圆圆的。', '数到第十二格，肚子先举手了。', '闻起来是可可，摸起来是墙。']),
    use(1, [0.72, -2.33], 1.2, '扭一颗糖', '202房扭糖果机', 'pick', '', 5, ['咕噜噜，滚出来一颗橘子味的。', '两颗一起掉下来，另一颗算你的。', '蓝色那颗一直躲在最底下。']),
    use(1, [1.06, -1.25], 1.2, '看猫头鹰钟', '203房和猫头鹰钟对时间', 'peer', '', 6, ['它左眼看时针，右眼看你。', '整点到了，它只说了一个字：“呼。”', '松果往左一晃，今天又长了一秒。']),
    use(1, [2.74, -0.42], 1.2, '看萤火虫', '203房的树桩桌边看萤火虫灯', 'think', '', 7, ['一闪，一闪，跟你眨眼的拍子对上了。', '有一只飞出来，停在了袖口上。', '盖子没盖，它们是自己愿意住这儿的。']),
    use(1, [2.8, 1.1], 1.2, '买瓶牛奶', '二楼走廊的牛奶机前喝牛奶', 'tea', 'bottle', 6, ['咚的一声，草莓味的滚下来了。', '玻璃瓶冰手，先贴了贴脸。', '喝完，嘴上多了一道白胡子。']),
    use(2, [-0.25, -1.9], 1.2, '看望远镜', '301房用望远镜看云海', 'peer', '', 8, ['有朵云长得像刚才那张床。', '月亮近得能看见它没叠被子。', '云缝里亮着一小点，是涩谷的路口。']),
    use(2, [2.45, 1.5], 1.2, '放张唱片', '301房给留声机换唱片', 'pick', '', 8, ['沙沙几声，钢琴像从云底下浮上来。', '唱针走到一半，浴缸里的鸭子也在晃。', '是首慢歌，正好够打一个哈欠。']),
    use(2, [-1.92, -1.42], 1.35, '捏捏小黄鸭', '301房给小黄鸭排队', 'pick', '', 6, ['嘎。最小的那只嗓门最大。', '排到第三只，第一只漂走了。', '每只头上都分到了一顶泡泡帽。']),
    use(2, [-0.4, 1.6], 1.2, '喝热可可', '301房的月亮小桌边喝热可可', 'tea', 'cup', 7, ['棉花糖浮在上面，也是一朵云。', '吹一口气，云就靠了岸。', '杯子底下压着张字条：晚安，慢慢喝。'])
  ]

  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
  function kit (f) {
    // a box, without the face that lies on the wall behind it or on the floor
    function b (w, h, d, c, x = 0, y = 0, z = 0, ...turn) {
      const g = new THREE.BoxGeometry(w, h, d); const back = d < 0.1 && Math.abs(z - d / 2) < 0.032; const foot = y > 0 && Math.abs(y - h / 2) < 0.022
      if (!turn.length && (back || foot)) { const i = [...g.index.array]; g.setIndex([...i.slice(0, 18), ...(foot ? [] : i.slice(18, 24)), ...i.slice(24, 30), ...(back ? [] : i.slice(30))]) }
      f.add(g, c, x, y, z, ...turn)
    }
    const glow = (fn) => f.as('glow', fn); const lit = (...a) => glow(() => b(...a))
    // only as many corners as the size needs
    const step = (r, ...by) => { let n = by[0]; for (let i = 1; i < by.length; i += 2) if (r >= by[i]) n = by[i + 1]; return n }
    const cyl = (x, y, z, r, h, c, n = 40, t = r) => { const big = Math.max(r, t); const m = Math.min(n, step(big, 5, 0.02, 6, 0.045, 9, 0.11, 13, 0.22, 20, 0.4, 28)); const g = new THREE.CylinderGeometry(t, r, h, m, 1, big < 0.02); if (big >= 0.02) g.setIndex([...g.index.array].slice(0, 9 * m)); f.add(g, c, x, y, z) } // (no underside)
    const oval = (x, y, z, w, h, d, c, r = 0) => { const [n, m] = step([w, h, d].sort((a, e) => a - e)[1], [4, 2], 0.02, [5, 3], 0.05, [6, 4], 0.115, [7, 5], 0.2, [8, 6], 0.27, [9, 7]); f.add(new THREE.SphereGeometry(1, n, m), c, x, y, z, 0, 0, r, { scale: [w, h, d] }) }
    const ring = (r, t, c, x, y, z, rx = 0, ry = 0, rz = 0, arc = 4 * q) => f.add(new THREE.TorusGeometry(r, t, t > 0.04 ? 5 : t > 0.02 ? 4 : 3, Math.max(3, Math.ceil(arc / 4 / q * step(r, 8, 0.045, 12, 0.11, 16, 0.3, 24, 0.6, 32))), arc), c, x, y, z, rx, ry, rz)
    const lathe = (p, c, x, y, z) => f.add(new THREE.LatheGeometry(p.map((e) => new THREE.Vector2(...e)), step(Math.max(...p.map((e) => e[0])), 8, 0.09, 12, 0.16, 16, 0.3, 24)), c, x, y, z)
    const plate = (p, d, c, ...at) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.map((e) => new THREE.Vector2(...e))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2); const back = 3 * (p.length - 2); for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(a.array.slice(back * a.itemSize), a.itemSize)) } f.add(g, c, ...at) } // (no back)
    const rect = (x, y, z, w, h, c, r = 0) => f.add(new THREE.PlaneGeometry(w, h), c, x, y, z, 0, 0, r)
    const flat = (x, y, z, w, d, c) => f.add(new THREE.PlaneGeometry(w, d), c, x, y, z, -q)
    function rod (a, z, r, c, n = 6) { // a straight bar from a to z
      const p = new THREE.Vector3(...a); const d = new THREE.Vector3(...z).sub(p); const long = d.length(); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); p.addScaledVector(d, 0.5)
      f.add(new THREE.CylinderGeometry(r, r, long, Math.min(n, r < 0.01 ? 4 : r < 0.03 ? 5 : 8), 1, r < 0.03), c, p.x, p.y, p.z, e.x, e.y, e.z)
    }
    // flat inlays, looking to +z; hole: left open
    function art (x, y, z, c, p, hole = null) {
      const to = ([u, v]) => new THREE.Vector2(u, v); const pts = p.map(to); const cut = hole ? hole.map(to) : null; const g = new THREE.BufferGeometry().setFromPoints(cut ? [...pts, ...cut] : pts)
      g.setIndex(THREE.ShapeUtils.triangulateShape(pts, cut ? [cut] : []).flat()); g.computeVertexNormals(); f.add(g, c, x, y, z)
    }
    const round = (w, h = w, n = 20, from = 0, arc = 4 * q) => times(n + (arc < 6.28 ? 1 : 0), (i) => [w * Math.cos(from + i * arc / n), h * Math.sin(from + i * arc / n)])
    const circle = (x, y, z, w, h, c, n = 40) => art(x, y, z, c, round(w, h, Math.min(n, step(Math.max(w, h), 7, 0.02, 10, 0.05, 14, 0.12, 20, 0.25, 28))))
    const spark = (x, y, z, r, c, k = 4) => art(x, y, z, c, times(2 * k, (i) => [Math.cos(q + i * 2 * q / k) * r * (i % 2 ? (k > 4 ? 0.48 : 0.32) : 1), Math.sin(q + i * 2 * q / k) * r * (i % 2 ? (k > 4 ? 0.48 : 0.32) : 1)]))
    const line = (x, y, u, v, z, w, c) => rect((x + u) / 2, (y + v) / 2, z, Math.hypot(u - x, v - y), w, c, Math.atan2(v - y, u - x))
    const soft = (w, h, r, n = 5) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, e], k) => times(n, (i) => [a * (w / 2 - r) + r * Math.cos(k * q + i * q / (n - 1)), e * (h / 2 - r) + r * Math.sin(k * q + i * q / (n - 1))])) // a rectangle with round corners
    const square = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
    // a mesh from corners and faces of four
    function mesh (pts, faces, c, x, y, z) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setIndex(faces.flatMap(([a, e, i, o]) => [a, e, i, a, i, o])); g.computeVertexNormals(); f.add(g, c, x, y, z) }
    function frame (x, y, z, w, h, t, d, c) { // four bars before a wall, w and h outside; no back
      const four = (w, h, z) => square(w, h).map(([u, v]) => [u, v, z]); const loops = [four(w, h, -d / 2), four(w, h, d / 2), four(w, h, d / 2), four(w - 2 * t, h - 2 * t, d / 2), four(w - 2 * t, h - 2 * t, d / 2), four(w - 2 * t, h - 2 * t, -d / 2)]
      mesh(loops.flat(), [0, 2, 4].flatMap((l) => times(4, (i) => [l * 4 + i, l * 4 + (i + 1) % 4, l * 4 + 4 + (i + 1) % 4, l * 4 + 4 + i])), c, x, y, z)
    }
    function pad (w, h, d, r, c, x, y, z) { // a cushion: round edges, no underside
      r = Math.min(r, h / 2, w / 2, d / 2); const n = Math.max(w, d) > 0.7 ? 3 : 2; const k = Math.min(w / 2, d / 2); const loop = (y, by) => soft(w - 2 * by, d - 2 * by, Math.min(Math.max(r * 1.3 - by, 0.004), k - by), n).map(([u, v]) => [u, y, v]); const l = [loop(-h / 2, r * 0.3), loop(h / 2 - r * 0.7, 0), loop(h / 2 - r * 0.12, r * 0.42), loop(h / 2, r * 1.1 < k ? r * 1.1 : k * 0.9)]; const m = 4 * n
      const pts = l.flat(); pts.push([0, h / 2, 0]); mesh(pts, [...times(3, (j) => times(m, (i) => [j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i])).flat(), ...times(m / 2, (i) => [3 * m + 2 * i, 3 * m + 2 * i + 1, 3 * m + (2 * i + 2) % m, 4 * m])], c, x, y, z)
    }
    function rim (x, y, z, w, h, r, t, c) { // a round-cornered bead
      for (const s of both) { rod([x + s * w / 2, y - h / 2 + r, z], [x + s * w / 2, y + h / 2 - r, z], t, c); rod([x - w / 2 + r, y + s * h / 2, z], [x + w / 2 - r, y + s * h / 2, z], t, c) }
      times(4, (k) => ring(r, t, c, x + (k % 3 ? -1 : 1) * (w / 2 - r), y + (k < 2 ? 1 : -1) * (h / 2 - r), z, 0, 0, k * q, q))
    }
    function sign (x, y, z, w, h, t, bg, fg, more = {}) { b(w + 0.05, h + 0.05, 0.03, gold, x, y, z); f.sign({ at: [x, y, z + 0.028], w, h, t, bg, fg, dots: 170, ...more }) }
    const words = (x, y, z, w, h, t, fg, more = {}) => f.sign({ at: [x, y, z], w, h, t, bg: null, fg, dots: 200, dim: true, ...more })
    // raised panels in a row, w wide in all, standing on y
    function panels (x, y, z, w, h, n, c, in0) { const one = w / n; times(n, (i) => { const u = x - w / 2 + one * (i + 0.5); frame(u, y + h / 2, z + 0.012, one - 0.06, h, 0.025, 0.024, c); b(one - 0.17, h - 0.11, 0.02, in0, u, y + h / 2, z + 0.01) }) }
    // a moulding right round a room, open at the doors: [[from, to], ...] in the front wall
    function band (x0, x1, z0, z1, y, h, t, c, gaps = []) {
      b(x1 - x0, h, t, c, (x0 + x1) / 2, y, z0 + t / 2); for (const s of both) b(t, h, z1 - z0 - t, c, s < 0 ? x0 + t / 2 : x1 - t / 2, y, (z0 + t + z1) / 2)
      let x = x0 + t; for (const [a, e] of [...gaps, [x1 - t, 0]]) { if (a - x > 0.02) b(a - x, h, t, c, (a + x) / 2, y, z1 - t / 2); x = e }
    }
    // the inner faces of a room
    function lining (x0, x1, z0, z1, high, c, gap) {
      const w = x1 - x0; const d = z1 - z0; const x = (x0 + x1) / 2; const z = (z0 + z1) / 2; const face = (u, y, v, wide, tall, c, ry) => f.add(new THREE.PlaneGeometry(wide, tall), c, u, y, v, 0, ry)
      flat(x, 0.01, z, w, d, c.floor); flat(x, high - 0.02, z, w, d, c.ceil); face(x, high / 2, z0 + 0.02, w, high, c.back || c.wall, 0); face(x0 + 0.02, high / 2, z, d, high, c.left || c.wall, q); face(x1 - 0.02, high / 2, z, d, high, c.right || c.wall, -q)
      const front = c.front || c.wall; if (gap[0] - x0 > 0.01) face((gap[0] + x0) / 2, high / 2, z1 - 0.02, gap[0] - x0, high, front, 2 * q); if (x1 - gap[1] > 0.01) face((gap[1] + x1) / 2, high / 2, z1 - 0.02, x1 - gap[1], high, front, 2 * q)
      face((gap[0] + gap[1]) / 2, (high + TOP) / 2, z1 - 0.02, gap[1] - gap[0], high - TOP, Array.isArray(front) ? front[1] : front, 2 * q)
    }
    // a cloud of balls; flat: painted
    const cloud = (x, y, z, s, c, d = 0.6) => { for (const [u, v, r] of [[-0.62, 0.02, 0.34], [-0.2, 0.2, 0.46], [0.3, 0.14, 0.42], [0.68, 0, 0.3], [0.05, -0.08, 0.4]]) oval(x + u * s, y + v * s, z, r * s, r * s * 0.86, r * s * d, c) }
    const haze = (x, y, z, s, c) => art(x, y, z, c, [[-1, 0], [1, 0], ...round(0.27, 0.27, 4, 0, 2 * q).map(([u, v]) => [u + 0.72, v + 0.02]), ...round(0.4, 0.42, 5, 0.3, 2.2).map(([u, v]) => [u + 0.2, v + 0.12]), ...round(0.34, 0.33, 5, 0.5, 2.5).map(([u, v]) => [u - 0.42, v + 0.05])].map(([u, v]) => [u * s, v * s]))
    // a table lamp: foot, stem, pleated shade
    function lamp (x, y, z, s, c, shade = sun) { cyl(x, y + 0.015 * s, z, 0.07 * s, 0.03 * s, c, 12); cyl(x, y + 0.1 * s, z, 0.014 * s, 0.16 * s, c, 6); oval(x, y + 0.1 * s, z, 0.03 * s, 0.03 * s, 0.03 * s, c); glow(() => cyl(x, y + 0.23 * s, z, 0.12 * s, 0.14 * s, shade, 14, 0.07 * s)); for (const [r, h] of [[0.123, 0.162], [0.073, 0.302]]) cyl(x, y + h * s, z, r * s, 0.012 * s, c, 14) }
    // a lamp on the wall, looking to +z
    function sconce (x, y, z) { circle(x, y - 0.03, z + 0.012, 0.05, 0.08, gold, 12); rod([x, y - 0.05, z], [x, y - 0.05, z + 0.09], 0.012, gold); cyl(x, y - 0.01, z + 0.09, 0.03, 0.05, gold, 8); glow(() => cyl(x, y + 0.08, z + 0.09, 0.045, 0.14, [sun, 0xfff6d8], 12, 0.075)); cyl(x, y + 0.012, z + 0.09, 0.05, 0.012, gold, 12) }
    // a pot of leaves
    function pot (x, y, z, s, c) { cyl(x, y + 0.15 * s, z, 0.1 * s, 0.3 * s, c, 12, 0.15 * s); cyl(x, y + 0.3 * s, z, 0.165 * s, 0.045 * s, gold, 12); cyl(x, y + 0.31 * s, z, 0.13 * s, 0.05 * s, 0x5a3328, 12); times(9, (k) => f.at(x, y + 0.42 * s, z, k * 2.4, () => oval(0.09 * s, (0.13 + k % 3 * 0.09) * s, 0, 0.055 * s, (0.2 + k % 3 * 0.05) * s, 0.02 * s, k % 2 ? 0x2f9a68 : 0x7fbf4a, -0.45 + k % 3 * 0.12, 6, 5))) }
    function cup (x, y, z, c, tea = 0x9a5226) { cyl(x, y + 0.007, z, 0.055, 0.014, c, 12, 0.065); cyl(x, y + 0.045, z, 0.024, 0.062, c, 12, 0.038); cyl(x, y + 0.071, z, 0.031, 0.012, tea, 10); ring(0.018, 0.006, c, x + 0.04, y + 0.048, z) }
    // a pillow with piping
    const pillow = (x, y, z, w, d, c, edge) => { pad(w, 0.11, d, 0.05, c, x, y + 0.055, z); pad(w + 0.03, 0.016, d + 0.03, 0.008, edge, x, y + 0.055, z) }
    const slippers = (x, y, z, ry, c) => f.at(x, y, z, ry, () => { for (const s of both) { pad(0.085, 0.022, 0.21, 0.01, wood, s * 0.06, 0.011, 0); oval(s * 0.06, 0.03, 0.045, 0.045, 0.042, 0.062, c) } })
    return { pad, ring, lathe, plate, b, glow, lit, cyl, oval, rect, flat, rod, art, round, circle, spark, line, soft, square, frame, rim, sign, words, panels, band, lining, cloud, haze, lamp, sconce, pot, cup, pillow, slippers }
  }

  // ----- the lift: a closed cabin, inside the same on every storey (n: 0, 1, 2; y: its floor; high: to the ceiling) -----
  function lift (f, n, y, high) {
    const { ring, b, glow, cyl, rect, rod, art, round, circle, spark, frame, words } = kit(f); const shell = [ruby, 0xd85a86]; const glass = [0xcfe6ee, 0xf6fdff]
    f.at(LIFT.x, y, LIFT.z, () => {
      b(0.05, high, 0.94, shell, -0.445, high / 2, 0); for (const s of both) b(0.84, high, 0.05, shell, 0, high / 2, s * 0.445)
      for (const s of both) b(0.05, high, 0.16, shell, 0.445, high / 2, s * 0.39); b(0.05, high - TOP, 0.62, shell, 0.445, (high + TOP) / 2, 0)
      // inside
      b(0.84, 0.012, 0.84, 0x6b2447, 0, 0.006, 0); b(0.6, 0.02, 0.6, gold, 0, 0.014, 0); b(0.56, 0.02, 0.56, 0x8e2f55, 0, 0.026, 0); f.turn(0, 0.05, 0, -q, 0, 0, () => spark(0, 0, 0, 0.2, sun, 8))
      b(0.84, 0.03, 0.84, milk, 0, 2.3, 0); glow(() => cyl(0, 2.27, 0, 0.2, 0.03, 0xfff6d8, 20)); ring(0.21, 0.018, gold, 0, 2.27, 0, q)
      for (const a of [0, q, 2 * q]) f.at(0, 0, 0, a, () => f.at(0, 0, -0.42, () => { // back and sides: mirrors in brass over a panelled foot
        b(0.84, 0.72, 0.016, 0x7a2a4e, 0, 0.36, 0.008); frame(0, 0.4, 0.02, 0.72, 0.52, 0.02, 0.014, gold); b(0.84, 0.09, 0.03, wood, 0, 0.045, 0.012)
        b(0.84, 1.56, 0.012, glass, 0, 1.5, 0.006); frame(0, 1.5, 0.014, 0.83, 1.56, 0.025, 0.026, gold)
        for (const [x, w] of [[-0.2, 0.05], [-0.1, 0.02], [0.2, 0.035]]) art(x, 1.5, 0.024, white, [[-0.12 - w, -0.4], [-0.12 + w, -0.4], [0.12 + w, 0.4], [0.12 - w, 0.4]])
        rod([-0.34, 0.86, 0.06], [0.34, 0.86, 0.06], 0.013, gold); for (const s of both) rod([s * 0.3, 0.86, 0], [s * 0.3, 0.86, 0.06], 0.009, gold)
      }))
      // the doors, the same from both sides
      for (const s of both) { b(0.03, TOP, 0.309, [0xd9953f, 0xf6cf7a], 0.45, TOP / 2, s * 0.155); for (const [k, a] of [[1, q], [-1, -q]]) f.at(0.45 + k * 0.015, 0, s * 0.15, a, () => { frame(0, 1.4, 0.006, 0.24, 1, 0.018, 0.02, 0xb8742f); frame(0, 0.44, 0.006, 0.24, 0.68, 0.018, 0.02, 0xb8742f); times(5, (i) => rect((i - 2) * 0.036, 1.4, 0.012, 0.012, 0.8, 0xfff0b8)); spark(0, 0.44, 0.013, 0.09, 0xfff0b8, 8); rod([-k * s * 0.1, 0.94, 0.03], [-k * s * 0.1, 1.06, 0.03], 0.01, wood) }) }
      f.at(0.42, 0, 0, -q, () => { // over and beside the doors, inside: a crown, and the buttons at the right
        b(0.84, 0.29, 0.012, shell, 0, 2.15, 0.006); art(0, 2.1, 0.026, gold, [[-0.13, 0], [0.13, 0], [0.16, 0.13], [0.07, 0.07], [0, 0.17], [-0.07, 0.07], [-0.16, 0.13]])
        b(0.075, 0.4, 0.02, gold, 0.351, 1.16, 0.012); times(3, (i) => { glow(() => circle(0.351, 1.29 - i * 0.095, 0.036, 0.028, 0.028, i === 0 ? 0xffc26a : 0xfff6d8, 14)); words(0.351, 1.29 - i * 0.095, 0.05, 0.07, 0.05, String(3 - i), '#5a2440', { dim: false }) }); circle(0.351, 1.005, 0.036, 0.024, 0.024, 0xd8334a, 12)
      })
      // outside: the frame, the sill, the dial and the button to call it
      f.at(0.47, 0, 0, q, () => {
        for (const s of both) { b(0.07, TOP + 0.06, 0.045, gold, s * 0.335, (TOP + 0.06) / 2, 0.012); b(0.1, 0.16, 0.06, wood, s * 0.335, 0.08, 0.016) } b(0.6, 0.06, 0.045, gold, 0, TOP + 0.03, 0.012); b(0.6, 0.03, 0.08, 0xb8742f, 0, 0.012, 0.02)
        b(0.05, 0.14, 0.02, gold, 0.42, 1.08, 0.022); glow(() => art(0.42, 1.08, 0.038, 0xfff6d8, [[-0.014, -0.012], [0.014, -0.012], [0, 0.018]]))
        const half = (r) => round(r, r, 16, 0, 2 * q); b(0.62, 0.03, 0.07, gold, 0, TOP + 0.09, 0.03); art(0, TOP + 0.1, 0.018, wood, half(0.265)); art(0, TOP + 0.1, 0.032, 0xfff6e0, half(0.235)); ring(0.25, 0.016, gold, 0, TOP + 0.1, 0.03, 0, 0, 0, 2 * q)
        times(3, (i) => { const a = 2 * q * (0.83 - i * 0.33); words(Math.cos(a) * 0.17, TOP + 0.1 + Math.sin(a) * 0.17, 0.046, 0.1, 0.07, `${i + 1}F`, '#61276e') })
        const a = 2 * q * (0.83 - n * 0.33); f.at(0, TOP + 0.11, 0.06, () => art(0, 0, 0, 0xd8334a, [[-Math.sin(a) * 0.016, Math.cos(a) * 0.016], [Math.sin(a) * 0.016, -Math.cos(a) * 0.016], [Math.cos(a) * 0.125, Math.sin(a) * 0.125]])); cyl(0, TOP + 0.11, 0.05, 0.02, 0.02, gold, 10)
      })
    })
  }

  // ----- 201: a compartment of a sleeper train -----
  function sleeper (f) {
    const { pad, ring, b, glow, lit, cyl, oval, rect, rod, art, circle, spark, line, soft, square, frame, rim, words, panels, band, lining, lamp, cup, pillow, slippers } = kit(f)
    const [x0, x1, z0, z1] = [-3, -1.05, -2.55, 0.4]; const teal = 0x1f6466; const deep = 0x164a50; const cream = 0xf6e3b6; const red = 0xa32c3c; const oak = 0x8a4a2e; const dark = 0x5a2b22
    lining(x0, x1, z0, z1, HIGH, { floor: 0x6d2836, ceil: cream, wall: cream }, DOORS[0])
    b(1.55, 0.02, 2.6, 0x8d3344, -1.9, 0.014, -1); for (const s of both) b(0.025, 0.02, 2.5, gold, -1.905 + s * 0.38, 0.028, -0.85); b(0.735, 0.02, 0.025, gold, -1.905, 0.028, 0.385)
    // the panelling below, a brass bead, veneer strips above
    f.at(-2.025, 0, z0 + 0.02, () => { b(1.91, 0.92, 0.02, deep, 0, 0.46, 0.01); panels(0, 0.14, 0.02, 1.8, 0.7, 4, oak, teal) })
    f.at(x0 + 0.02, 0, -1.075, q, () => { b(2.93, 0.92, 0.02, deep, 0, 0.46, 0.01); panels(-0.95, 0.14, 0.02, 0.9, 0.7, 2, oak, teal) })
    f.at(x1 - 0.02, 0, -1.075, -q, () => { b(2.93, 0.92, 0.02, deep, 0, 0.46, 0.01); panels(0, 0.14, 0.02, 2.8, 0.7, 6, oak, teal); times(5, (i) => b(0.035, 1.24, 0.016, oak, (i - 2) * 0.69, 1.57, 0.008)) })
    b(1, 0.92, 0.02, deep, -2.5, 0.46, z1 - 0.03)
    band(x0 + 0.02, x1 - 0.02, z0 + 0.02, z1 - 0.02, 0.07, 0.12, 0.045, dark, [DOORS[0]]); band(x0 + 0.02, x1 - 0.02, z0 + 0.02, z1 - 0.02, 0.94, 0.035, 0.04, gold, [DOORS[0]]); band(x0 + 0.02, x1 - 0.02, z0 + 0.02, z1 - 0.02, 2.2, 0.03, 0.035, oak)
    for (const s of both) f.turn(-2.025 + s * 0.85, 2.27, -1.075, 0, 0, s * -0.75, () => b(0.36, 0.02, 2.88, 0xfff0cd, 0, 0, 0)) // the vaulted roof and its ribs
    times(4, (i) => { b(1.42, 0.03, 0.04, oak, -2.025, 2.365, -2.3 + i * 0.82) }); lit(0.24, 0.03, 0.9, 0xfff3cf, -2.025, 2.35, -1.07); frame2(-2.025, 2.35, -1.07, 0.3, 0.96)
    function frame2 (x, y, z, w, d) { for (const s of both) { b(0.03, 0.05, d, gold, x + s * w / 2, y, z); b(w, 0.05, 0.03, gold, x, y, z + s * d / 2) } }
    // the window: the country at night goes by
    f.at(-1.66, 1.46, z0 + 0.02, () => {
      const w = 1.02; const h = 0.78
      glow(() => {
        art(0, 0, 0.012, [0x4a63b4, 0x101648], square(w, h)); circle(0.27, 0.2, 0.024, 0.1, 0.1, 0xfff3c0, 24); circle(0.24, 0.22, 0.036, 0.022, 0.018, 0xf3d890, 8); circle(0.31, 0.17, 0.036, 0.014, 0.012, 0xf3d890, 8)
        times(16, (k) => spark(-0.45 + (k * 0.377) % 0.9, 0.05 + (k * 0.219) % 0.32, 0.024, 0.012 + k % 3 * 0.007, k % 4 ? 0xeaf2ff : sun))
        art(0, 0, 0.048, [0x2c3f86, 0x4f68b8], [[-0.51, -0.39], [0.51, -0.39], [0.51, -0.02], [0.36, 0.05], [0.22, -0.03], [0.05, 0.13], [-0.03, 0.09], [-0.1, 0.15], [-0.3, -0.02], [-0.42, 0.04], [-0.51, 0]]); art(-0.08, 0.1, 0.06, 0xdfe8ff, [[-0.085, 0.0], [-0.02, 0.05], [0.05, -0.01], [0.13, 0.03], [0.085, -0.02], [0.045, -0.035], [0.02, -0.015], [-0.03, -0.035]])
        art(0, 0, 0.072, [0x15305c, 0x24508a], [[-0.51, -0.39], [0.51, -0.39], [0.51, -0.14], [0.3, -0.08], [0.1, -0.13], [-0.16, -0.06], [-0.4, -0.12], [-0.51, -0.1]])
        art(0, 0, 0.084, 0x7fa8e8, [[-0.51, -0.24], [-0.2, -0.2], [0.12, -0.23], [0.51, -0.19], [0.51, -0.25], [0.1, -0.29], [-0.2, -0.26], [-0.51, -0.3]]); line(0.18, -0.23, 0.34, -0.22, 0.096, 0.012, 0xfff3c0)
        for (const [x, y, s] of [[-0.38, -0.14, 1], [-0.27, -0.125, 0.8], [-0.02, -0.13, 0.9]]) { art(x, y, 0.096, 0x0f1d44, [[-0.05, -0.03], [0.05, -0.03], [0.05, 0.02], [0, 0.06], [-0.05, 0.02]].map((p) => p.map((v) => v * s))); for (const u of both) rect(x + u * 0.02 * s, y - 0.004, 0.108, 0.018 * s, 0.022 * s, 0xffc85a) }
        art(0, 0, 0.12, 0x0b1636, [[-0.51, -0.39], [0.51, -0.39], [0.51, -0.31], [0.2, -0.33], [-0.1, -0.3], [-0.51, -0.34]]); rect(0.4, 0.02, 0.12, 0.022, 0.76, 0x0b1636); rect(0.4, 0.27, 0.132, 0.17, 0.016, 0x0b1636); for (const v of [0.24, 0.285]) line(-0.51, v - 0.03, 0.4, v, 0.144, 0.006, 0x0b1636)
        for (const [x, y, l] of [[-0.28, -0.35, 0.3], [0.12, -0.36, 0.4], [-0.1, -0.33, 0.16]]) line(x - l / 2, y, x + l / 2, y, 0.144, 0.007, 0x9ec4ff)
      })
      art(0, 0, 0.16, oak, square(w + 0.14, h + 0.14), soft(w - 0.03, h - 0.03, 0.15)); frame(0, 0, 0.09, w + 0.16, h + 0.16, 0.04, 0.17, dark); rim(0, 0, 0.165, w - 0.02, h - 0.02, 0.15, 0.018, gold)
      b(w + 0.2, 0.035, 0.22, oak, 0, -h / 2 - 0.095, 0.11); rod([-0.56, h / 2 + 0.11, 0.2], [0.54, h / 2 + 0.11, 0.2], 0.012, gold) // sill, curtain rail
      for (const s of both) { times(3, (k) => cyl(s * (0.5 - k * 0.045), 0.08, 0.2 + (k % 2) * 0.014, 0.032, 0.74, [red, 0xd0485a], 8, 0.024)); b(0.17, 0.03, 0.08, gold, s * 0.455, -0.1, 0.205) }
    })
    // the little table: tea in a glass, a lamp, biscuits, the ticket
    b(0.74, 0.035, 0.32, oak, -1.69, 0.62, -2.38); b(0.77, 0.02, 0.35, gold, -1.69, 0.6, -2.38); f.turn(-1.69, 0.42, -2.42, 0.6, 0, 0, () => { for (const s of both) b(0.03, 0.42, 0.03, gold, s * 0.26, 0, 0) })
    lamp(-1.95, 0.638, -2.4, 0.85, gold, 0xff9d7a); cup(-1.62, 0.638, -2.33, white); cyl(-1.42, 0.7, -2.38, 0.036, 0.125, 0xc7e6ea, 10); cyl(-1.42, 0.68, -2.38, 0.04, 0.07, gold, 10); ring(0.026, 0.007, gold, -1.375, 0.685, -2.38)
    cyl(-1.79, 0.645, -2.27, 0.07, 0.014, white, 14); times(3, (i) => cyl(-1.8 + i * 0.022, 0.663 + i * 0.012, -2.27, 0.03, 0.013, 0xd9954a, 8)); f.at(-1.5, 0.646, -2.27, 0.3, () => { b(0.11, 0.012, 0.055, 0xfff3cf, 0, 0, 0); b(0.02, 0.014, 0.055, red, -0.035, 0.001, 0) })
    // the bunk, a second one over it
    const bx = -2.65; const bz = -1.64
    b(0.66, 0.36, 1.69, dark, bx, 0.18, bz); f.at(-2.32, 0, bz, q, () => { times(2, (k) => { const u = (k - 0.5) * 0.84; frame(u, 0.19, 0.012, 0.76, 0.28, 0.025, 0.022, oak); b(0.7, 0.22, 0.014, teal, u, 0.19, 0.007); rod([u - 0.08, 0.2, 0.04], [u + 0.08, 0.2, 0.04], 0.01, gold); for (const s of both) rod([u + s * 0.07, 0.2, 0.01], [u + s * 0.07, 0.2, 0.04], 0.008, gold) }); b(1.68, 0.05, 0.03, gold, 0, 0.375, 0.012) })
    pad(0.64, 0.12, 1.7, 0.04, 0xfff6e2, bx, 0.43, bz); pillow(bx, 0.475, -2.27, 0.48, 0.27, white, red)
    pad(0.67, 0.05, 1.12, 0.02, [0x23707a, 0x2f8c93], bx + 0.005, 0.487, -1.34); b(0.675, 0.054, 0.05, cream, bx + 0.006, 0.497, -1.72); pad(0.67, 0.06, 0.14, 0.02, white, bx + 0.006, 0.503, -1.85); for (const z of [-1.12, -1.02, -0.92]) b(0.678, 0.053, 0.03, z === -1.02 ? cream : gold, bx + 0.006, 0.497, z) // the blanket, its sheet turned over
    for (const z of [-2.48, -0.78]) { b(0.68, 1.68, 0.035, oak, bx, 0.84 + 0.02, z); f.at(bx, 0, z, () => { for (const s of both) frame(0, 1.02, s * 0.022, 0.52, 0.86, 0.022, 0.014, gold) }) }
    b(0.66, 0.05, 1.7, oak, bx, 1.55, bz); b(0.03, 0.12, 1.7, dark, -2.325, 1.56, bz); pad(0.62, 0.1, 1.66, 0.04, 0xfff6e2, bx, 1.625, bz); pad(0.64, 0.05, 1.1, 0.02, red, bx, 1.665, -1.3); pillow(bx, 1.67, -2.25, 0.46, 0.27, white, red)
    for (const y of [1.76, 1.86]) rod([-2.33, y, -2.1], [-2.33, y, -1.2], 0.011, gold); for (const z of [-2.1, -1.65, -1.2]) rod([-2.33, 1.6, z], [-2.33, 1.86, z], 0.011, gold)
    f.at(-2.27, 0, -0.93, q, () => { for (const s of both) rod([s * 0.1, 0.02, 0], [s * 0.1, 1.86, -0.01], 0.014, gold); times(5, (i) => rod([-0.1, 0.3 + i * 0.3, 0], [0.1, 0.3 + i * 0.3, 0], 0.012, gold)) }) // the ladder
    rod([-2.31, 1.49, -2.48], [-2.31, 1.49, -0.8], 0.012, gold); times(5, (k) => cyl(-2.31 + (k % 2) * 0.018, 0.99, -2.44 + k * 0.05, 0.034, 0.96, [red, 0xd0485a], 8, 0.026)); times(4, (k) => ring(0.02, 0.005, gold, -2.31, 1.49, -2.42 + k * 0.06, 0, 0, 0)); b(0.08, 0.035, 0.26, gold, -2.302, 0.98, -2.34) // the curtain, tied back
    f.at(x0 + 0.04, 1.12, -2.18, q, () => { b(0.12, 0.09, 0.03, gold, 0, 0, 0.01); glow(() => f.turn(0, 0.02, 0.08, 0.5, 0, 0, () => cyl(0, 0, 0, 0.055, 0.08, sun, 10, 0.03))) }); f.at(x0 + 0.03, 1.13, -1.35, q, () => { frame(0, 0, 0.012, 0.46, 0.2, 0.014, 0.02, gold); times(3, (k) => b(0.05 + k % 2 * 0.02, 0.15, 0.03, [red, teal, navy][k], -0.13 + k * 0.075, 0, 0.03)) }) // reading lamp, books in their net
    // the bench by the wall, the rack over it
    const s0 = -1.27; const sz = -1.25
    b(0.42, 0.26, 1.38, dark, s0, 0.15, sz); f.at(-1.48, 0, sz, -q, () => { panels(0, 0.05, 0, 1.36, 0.21, 3, oak, deep); b(1.38, 0.03, 0.03, gold, 0, 0.3, 0.012) })
    times(3, (k) => { const z = sz + (k - 1) * 0.455; pad(0.42, 0.16, 0.445, 0.05, [red, 0xc83f52], s0, 0.37, z); pad(0.12, 0.52, 0.445, 0.05, [red, 0xc83f52], -1.13, 0.7, z); for (const [y, u] of [[0.6, -0.1], [0.6, 0.1], [0.8, -0.1], [0.8, 0.1]]) oval(-1.193, y, z + u, 0.012, 0.018, 0.018, gold, 0, 6, 4) }); b(0.15, 0.04, 1.4, oak, -1.13, 0.98, sz)
    for (const s of both) { b(0.4, 0.05, 0.05, oak, s0 - 0.01, 0.62, sz + s * 0.7); b(0.05, 0.62, 0.05, oak, -1.46, 0.31, sz + s * 0.7) }
    f.turn(-1.2, 0.6, -0.78, 0, 0.2, 0.25, () => { pad(0.1, 0.28, 0.28, 0.05, cream, 0, 0, 0); f.at(-0.052, 0, 0, -q, () => spark(0, 0, 0.012, 0.09, teal, 8)) })
    for (const x of [-1.42, -1.33, -1.24, -1.15]) rod([x, 1.86, -1.95], [x, 1.86, -0.55], 0.011, gold); rod([-1.45, 1.95, -1.95], [-1.45, 1.95, -0.55], 0.013, gold); for (const z of [-1.93, -1.25, -0.57]) { rod([-1.07, 1.86, z], [-1.45, 1.86, z], 0.014, gold); rod([-1.45, 1.86, z], [-1.45, 1.95, z], 0.012, gold); rod([-1.07, 1.68, z], [-1.33, 1.86, z], 0.012, gold) }
    pad(0.28, 0.24, 0.5, 0.03, [0x8a5530, 0xb87a45], -1.27, 1.995, -1.6); for (const z of [-1.74, -1.46]) b(0.29, 0.25, 0.03, dark, -1.27, 1.996, z); rod([-1.42, 2, -1.65], [-1.42, 2, -1.55], 0.012, gold); b(0.02, 0.07, 0.09, red, -1.42, 1.93, -1.6)
    cyl(-1.27, 1.96, -0.98, 0.16, 0.17, 0x2f8c93, 18); cyl(-1.27, 2.05, -0.98, 0.17, 0.035, cream, 18); pad(0.22, 0.15, 0.3, 0.05, [navy, 0x4a4a9c], -1.26, 1.95, -0.7)
    f.at(x1 - 0.03, 1.34, -1.25, -q, () => { // the line it runs on, from star to star
      b(0.88, 0.5, 0.02, gold, 0, 0, 0.022); rect(0, 0, 0.046, 0.82, 0.44, navy); words(0, 0.16, 0.06, 0.6, 0.075, '夜行  ほしぞら号', '#ffe9a8'); const at = [[-0.34, -0.1], [-0.2, 0.02], [-0.06, -0.04], [0.08, 0.05], [0.2, -0.08], [0.34, 0.01]]
      at.forEach(([u, v], i) => { if (i) line(...at[i - 1], u, v, 0.058, 0.009, 0x82cdff); spark(u, v, 0.07, i === 5 ? 0.05 : 0.034, i === 5 ? 0xff9d7a : sun, i === 5 ? 5 : 4) }); times(9, (i) => spark(-0.36 + i * 0.09, -0.16 + (i * 0.37 % 1) * 0.05, 0.058, 0.01, white))
    })
    slippers(-2.12, 0.026, -1.35, -q, teal); f.at(-2.02, 0.022, -0.3, 0.2, () => { pad(0.24, 0.2, 0.14, 0.03, 0xb87a45, -0.75, 0.1, 0.45); ring(0.05, 0.01, dark, -0.75, 0.21, 0.45, 0, 0, 0, 2 * q) })
  }

  // ----- 202: sweets -----
  function sweets (f) {
    const { pad, ring, lathe, plate, b, glow, cyl, oval, rect, rod, art, round, circle, spark, line, frame, sign, band, lining, pillow, slippers } = kit(f)
    const [x0, x1, z0, z1] = [-0.95, 0.95, -2.55, 0.4]; const pink = 0xff9ebd; const berry = 0xe8384f; const cocoa = 0x5b2c1e; const bar = [0x6d3722, 0x8d4b30]; const cream = 0xfff7e6; const sponge = 0xffd987; const mint = 0x9fe8cf
    lining(x0, x1, z0, z1, HIGH, { floor: 0xf0b873, ceil: 0xffe3ee, wall: 0xffd3e1 }, DOORS[1])
    times(5, (i) => times(7, (j) => { f.add(new THREE.PlaneGeometry(0.35, 0.385), (i + j) % 2 ? 0xffdfa6 : 0xf7c886, x0 + 0.195 + i * 0.378, 0.022, z0 + 0.22 + j * 0.418, -q); for (const s of both) flatDot(x0 + 0.195 + i * 0.378 + s * 0.08, z0 + 0.22 + j * 0.418 + s * 0.09) })) // a floor of biscuits
    function flatDot (x, z) { f.add(new THREE.PlaneGeometry(0.028, 0.028), 0xc98a48, x, 0.033, z, -q, 0, 0.78) }
    for (const s of both) f.at(s * 0.93, 0, -1.075, -s * q, () => { // candy stripes, a wafer dado, icing that runs down from the ceiling
      times(7, (i) => rect((i - 3) * 0.42, 1.55, 0.012, 0.2, 1.68, 0xfff0f5)); times(14, (i) => { b(0.19, 0.62, 0.03, [0xe0a45c, 0xf4c47e], -1.365 + i * 0.21, 0.42, 0.012); for (const y of [0.26, 0.42, 0.58]) rect(-1.365 + i * 0.21, y, 0.04, 0.15, 0.022, 0xb87838) }); b(2.92, 0.05, 0.05, cream, 0, 0.755, 0.022)
      drip(2.92, HIGH - 0.02, 0.03, cream, s)
    })
    function drip (w, y, z, c, seed = 1) { // thick icing with a running edge
      const n = Math.round(w / 0.24); const p = [[w / 2, 0], [-w / 2, 0]]; times(n, (i) => { const u = -w / 2 + w * (i + 0.5) / n; const d = 0.13 + 0.1 * Math.abs(Math.sin(i * 2.3 + seed)); const r = w / n * 0.33; p.push([u - r * 1.45, -0.09], [u - r, -0.1], ...round(r, r, 4, 2 * q, 2 * q).map(([a, e]) => [u + a, -d + e]), [u + r, -0.1]) }); plate(p, 0.045, c, 0, y, z)
    }
    band(x0 + 0.02, x1 - 0.02, z0 + 0.02, z1 - 0.02, 0.05, 0.08, 0.05, cocoa, [DOORS[1]])
    // the back wall: a bar of chocolate, out of its foil, a corner eaten
    f.at(0, 0, z0 + 0.02, () => {
      b(1.9, 2.36, 0.03, cocoa, 0, 1.18, 0.012); times(5, (i) => times(5, (j) => { if (i === 4 && j === 4) return; const x = (i - 2) * 0.368; const y = 0.34 + j * 0.4; b(0.34, 0.37, 0.04, bar, x, y, 0.045); b(0.25, 0.27, 0.03, [0x7d4129, 0xa25c3b], x, y, 0.072); if ((i + j) % 2) spark(x, y, 0.1, 0.07, 0x5b2c1e, 5); else for (const s of both) line(x - 0.07, y - 0.03 * s, x + 0.07, y + 0.05 - 0.03 * s, 0.1, 0.018, 0x5b2c1e) }))
      for (const [x, y, r] of [[0.62, 2.2, 0.15], [0.8, 2.0, 0.17], [0.86, 1.82, 0.12]]) { circle(x, y, 0.1, r, r, 0xffd3e1, 16); ring(r, 0.014, 0xc98a5a, x, y, 0.1, 0, 0, 2.6, 2.6) }
      art(0, 0, 0.115, [0xd9a02c, 0xffe28a], [[-0.93, 0.02], [0.93, 0.02], ...times(15, (i) => [0.93 - i * 1.86 / 14, i % 2 ? 0.3 : 0.2])]); times(8, (i) => line(-0.85 + i * 0.24, 0.05, -0.79 + i * 0.24, 0.2, 0.128, 0.012, 0xfff3c0)); drip(1.86, HIGH - 0.02, 0.13, cream, 3)
    })
    // the bed: a slice of strawberry cake
    const cut = [[-0.92, -2.4], [-0.4, -2.45], [0.06, -2.4], [-0.26, -0.72], [-0.36, -0.61], [-0.92, -0.61]]; const slice = (k) => cut.map(([x, z]) => [-0.92 + (x + 0.92) * k, -2.45 + (z + 2.45) * (k > 1 ? 1.012 : 1)])
    const layer = (y, h, c, k = 1) => k === 1 ? f.plate(slice(k), h, c, 0, y + h / 2, 0, q, 0, 0, 0) : f.plate(slice(k), h - 0.03, c, 0, y + h / 2, 0, q, 0, 0, 0.015)
    layer(0.02, 0.045, gold, 1.03); layer(0.06, 0.13, [0xf3bd62, sponge]); layer(0.19, 0.09, cream, 1.012); layer(0.28, 0.12, [0xf3bd62, sponge]); layer(0.4, 0.1, cream, 1.03)
    times(9, (i) => { const k = (i + 0.6) / 9.4; oval(0.045 - k * 0.32, 0.235, -2.34 + k * 1.6, 0.03, 0.036, 0.05, i % 2 ? berry : 0xff6b7c, 0, 7, 5) }); times(5, (i) => oval(-0.82 + i * 0.11, 0.235, -0.6, 0.045, 0.036, 0.025, i % 2 ? berry : 0xff6b7c, 0, 7, 5))
    times(10, (i) => { const k = (i * 0.618) % 1; oval(0.055 - k * 0.32, i % 2 ? 0.11 : 0.34, -2.34 + k * 1.6, 0.008, 0.012, 0.016, 0xd98f3a, 0, 5, 3) }) // crumbs of the sponge
    const quilt = [[-0.9, -1.85], [-0.02, -1.85], [-0.2, -0.86], [-0.26, -0.7], [-0.36, -0.6], [-0.9, -0.6]]; f.plate(quilt, 0.02, [pink, 0xffc0d3], 0, 0.508, 0, q, 0, 0, 0.012); f.plate([[-0.9, -1.98], [0.01, -1.98], [-0.02, -1.83], [-0.9, -1.83]], 0.03, white, 0, 0.515, 0, q, 0, 0, 0.012)
    f.turn(-0.122, 0.522, -1.355, 0, q - 0.18, 0, () => { const l = 0.5; const p = [[l, 0], [-l, 0]]; times(7, (i) => { const u = -l + 2 * l * (i + 0.5) / 7; const d = 0.1 + 0.075 * Math.abs(Math.sin(i * 2.1 + 1)); p.push([u - 0.062, -0.05], ...round(0.045, 0.045, 4, 2 * q, 2 * q).map(([a, e]) => [u + a, -d + e]), [u + 0.062, -0.05]) }); plate(p, 0.03, 0xffb0c8, 0, 0, 0.03) }) // the icing runs over the edge
    times(5, (i) => times(3, (j) => { if (j < 2 || i < 2) f.add(new THREE.CircleGeometry(0.03, 8), i + j & 1 ? white : berry, -0.78 + j * 0.24, 0.536, -1.68 + i * 0.22, -q) }))
    pillow(-0.44, 0.49, -2.16, 0.6, 0.27, 0xfff0f5, pink); pad(0.2, 0.13, 0.2, 0.06, mint, -0.78, 0.585, -2.2)
    f.plate([[-0.49, 0], [0.49, 0], [0.49, 0.72], [0.36, 0.84], [0.2, 0.8], [0.08, 0.9], [-0.1, 0.84], [-0.24, 0.92], [-0.4, 0.82], [-0.49, 0.72]], 0.05, [0xffe9cc, cream], -0.43, 0.05, -2.415, 0, 0, 0, 0.02) // the back of the cake
    for (const [x, y, s] of [[-0.75, 1.02, 0.9], [-0.42, 1.1, 1.15], [-0.1, 1.02, 0.9]]) strawberry(x, y, -2.36, s); times(4, (i) => cream1(-0.86 + i * 0.29, 0.86, -2.33, 0.8))
    function cream1 (x, y, z, s) { times(3, (k) => cyl(x, y + k * 0.045 * s, z, (0.085 - k * 0.022) * s, 0.05 * s, cream, 9, (0.07 - k * 0.024) * s)); oval(x, y + 0.14 * s, z, 0.02 * s, 0.035 * s, 0.02 * s, cream, 0.3, 6, 4) }
    function strawberry (x, y, z, s) { lathe([[0.001, -0.15], [0.05, -0.12], [0.1, -0.03], [0.12, 0.05], [0.09, 0.11], [0.001, 0.12]].map(([r, h]) => [r * s, h * s]), [0xd81f3c, 0xff5a5f], x, y, z); f.at(x, y + 0.115 * s, z, () => { times(5, (k) => f.at(0, 0, 0, k * 1.257, () => oval(0.05 * s, 0.005, 0, 0.055 * s, 0.012 * s, 0.024 * s, 0x4fae4e, 0, 6, 4))) }); rod([x, y + 0.11 * s, z], [x + 0.02, y + 0.18 * s, z], 0.009 * s, 0x3f8f45, 5); times(7, (k) => { const a = -1.1 + k * 0.37; const v = k % 2 ? 0.045 : -0.035; const r = v > 0 ? 0.121 : 0.098; oval(x + Math.sin(a) * r * s, y + v * s, z + Math.cos(a) * r * s, 0.007 * s, 0.013 * s, 0.007 * s, 0xffe28a, 0, 5, 3) }) }
    // lollipops for lamps along the wall
    for (const [z, y, r, c, e] of [[-1.8, 1.5, 0.21, 0xff5f93, white], [-1.3, 1.78, 0.17, 0x55c8f0, 0xfff3a8], [-0.81, 1.45, 0.19, 0xffa03c, white]]) {
      cyl(0.87, y / 2, z, 0.014, y, white, 7); cyl(0.87, 0.04, z, 0.05, 0.05, 0x8d4b30, 10); times(5, (k) => cyl(0.87, 0.2 + k * 0.2, z, 0.0155, 0.05, c, 7))
      f.at(0.87, y, z, -q, () => { glow(() => { f.add(new THREE.CylinderGeometry(r, r, 0.05, 20), c, 0, 0, 0, q); times(5, (k) => { const a = k * 1.257; const p = times(6, (i) => { const u = i / 5; return [Math.cos(a + u * 1.7) * r * 0.94 * u, Math.sin(a + u * 1.7) * r * 0.94 * u] }); const o = times(6, (i) => { const u = 1 - i / 5; return [Math.cos(a + 0.6 + u * 1.7) * r * 0.94 * u, Math.sin(a + 0.6 + u * 1.7) * r * 0.94 * u] }).slice(0, 5); art(0, 0, 0.038, e, [...p, ...o]) }) }); ring(r, 0.012, 0xfff0f5, 0, 0, 0); for (const s of both) art(0, -r - 0.05, 0.022, e === white ? 0xff9ebd : 0xffe14a, [[0, 0], [s * 0.1, 0.045], [s * 0.1, -0.045]]); oval(0, -r - 0.05, 0.02, 0.018, 0.018, 0.018, white) })
    }
    // a macaron to sit on, a machine full of sweets
    f.at(-0.62, 0, 0, () => { lathe([[0.001, 0.02], [0.2, 0.02], [0.235, 0.06], [0.235, 0.14], [0.21, 0.17]], [0x74d6b2, mint], 0, 0, 0); times(11, (k) => oval(Math.cos(k * 0.5712) * 0.215, 0.17, Math.sin(k * 0.5712) * 0.215, 0.034, 0.022, 0.034, 0x74d6b2, 0, 6, 4)); cyl(0, 0.215, 0, 0.215, 0.08, cream, 20); times(11, (k) => oval(Math.cos(k * 0.5712) * 0.215, 0.26, Math.sin(k * 0.5712) * 0.215, 0.034, 0.022, 0.034, 0x74d6b2, 0, 6, 4)); lathe([[0.21, 0.26], [0.235, 0.29], [0.235, 0.36], [0.19, 0.41], [0.1, 0.43], [0.001, 0.432]], [0x74d6b2, 0xc4f6e4], 0, 0, 0) })
    f.at(0.72, 0, -2.33, () => {
      cyl(0, 0.05, 0, 0.17, 0.1, gold, 16, 0.14); cyl(0, 0.3, 0, 0.12, 0.42, [0xc4243c, 0xff5a5f], 16, 0.15); cyl(0, 0.52, 0, 0.17, 0.04, gold, 16); oval(0, 0.68, 0, 0.12, 0.12, 0.12, 0xff9ebd); times(22, (k) => { const v = -0.9 + k * 0.066; const r = Math.sqrt(1 - v * v) * 0.14; const a = k * 2.4; oval(Math.cos(a) * r, 0.69 + v * 0.14, Math.sin(a) * r, 0.04, 0.04, 0.04, [berry, 0xffc93c, 0x4fbf6a, 0x55a8f0, 0xffa03c][k % 5], 0, 7, 5) }); f.as('glass', () => f.add(new THREE.SphereGeometry(0.22, 14, 9), 0xe8fbff, 0, 0.7, 0)); cyl(0, 0.9, 0, 0.12, 0.05, gold, 16, 0.07); oval(0, 0.95, 0, 0.035, 0.035, 0.035, 0xc4243c)
      f.at(0, 0.32, 0.135, () => { circle(0, 0.06, 0.012, 0.05, 0.05, gold, 14); b(0.08, 0.018, 0.02, wood, 0, 0.06, 0.03); b(0.09, 0.07, 0.03, gold, 0, -0.08, 0.006); b(0.06, 0.045, 0.014, cocoa, 0, -0.08, 0.024) })
    })
    glow(() => { times(2, (k) => { const x = [-0.4, 0.3][k]; const z = [-1.5, -0.5][k]; f.at(x, 2.12, z, () => { ring(0.1, 0.045, [0xffc27a, 0xf6a85c], 0, 0, 0, q); ring(0.1, 0.04, [0xff9ebd, mint, 0xfff3a8][k], 0, 0.016, 0, q) }) }) }); times(2, (k) => times(3, (i) => { const a = i * 4 * q / 3; rod([[-0.4, 0.3][k] + Math.cos(a) * 0.1, 2.15, [-1.5, -0.5][k] + Math.sin(a) * 0.1], [[-0.4, 0.3][k], 2.38, [-1.5, -0.5][k]], 0.006, white, 4) })) // doughnuts hang as lamps
    f.at(x0 + 0.05, 1.5, -0.35, q, () => { frame(0, 0, 0.012, 0.62, 0.5, 0.035, 0.04, cocoa); rect(0, 0, 0.012, 0.56, 0.44, 0xbdeaf5); for (const [x, c] of [[-0.17, pink], [0.02, mint], [0.19, 0xffe08a]]) { art(x, -0.06, 0.026, 0xe0a45c, [[-0.055, 0], [0.055, 0], [0.035, -0.12], [-0.035, -0.12]]); times(3, (k) => circle(x, 0.0 + k * 0.045, 0.038 + k * 0.012, 0.062 - k * 0.015, 0.04, k % 2 ? white : c, 12)); circle(x, 0.14, 0.078, 0.02, 0.02, berry, 10) } })
    f.at(-0.56, 1.5, z1 - 0.02, 2 * q, () => sign(0, 0, 0.012, 0.52, 0.36, 'おやつは\n3時です', '#ff7fa6', '#ffffff'))
    slippers(0.18, 0.024, -1.25, -q, pink)
    f.at(0.3, 0.024, -0.55, () => { f.turn(0, 0.024, 0, -q, 0, 0, () => { circle(0, 0, 0, 0.36, 0.46, 0xff7fa6, 26); circle(0, 0, 0.012, 0.31, 0.41, 0xffd3e1, 26); spark(0, 0, 0.024, 0.2, 0xff7fa6, 8) }) })
  }

  // ----- 203: a house in the trees -----
  function tree (f) {
    const { pad, ring, lathe, plate, b, glow, lit, cyl, oval, rod, art, circle, spark, line, band, lining, cup, pillow, slippers } = kit(f)
    const [x0, x1, z0, z1] = [1.05, 3, -2.55, 0.4]; const bark = [0x4d2c20, 0x8a5735]; const pale = 0xd9a566; const moss = 0x5fa648; const leaf = [0x2c8052, 0x58b05c, 0x8fcb58]
    lining(x0, x1, z0, z1, HIGH, { floor: 0x5b3826, ceil: 0x174138, wall: [0x2f8068, 0x123a44] }, DOORS[2])
    times(9, (i) => b(0.2, 0.02, 2.88, i % 2 ? 0x9a6238 : 0xa97043, 1.17 + i * 0.213, 0.01, -1.075)); times(14, (i) => b(0.012, 0.012, 0.012, 0x3d2418, 1.13 + (i % 9) * 0.213, 0.022, -2.3 + (i * 0.71) % 2.5)) // planks and their nails
    const wild = (w, seed) => { // painted woods, one behind the other
      times(Math.round(w / 0.3), (i) => { const x = -w / 2 + 0.16 + i * 0.3 + 0.07 * Math.sin(i * 4 + seed); const t = 0.035 + 0.02 * Math.abs(Math.sin(i * 2 + seed)); art(x, 0, 0.012, 0x1f5a55, [[-t * 1.8, 0.1], [t * 1.8, 0.1], [t, 0.5], [t * 0.7, 2.3], [-t * 0.7, 2.3], [-t, 0.5]]) })
      times(Math.round(w / 0.75), (i) => { const x = -w / 2 + 0.36 + i * 0.75; const t = 0.075; art(x, 0, 0.026, 0x14403f, [[-t * 2, 0.1], [t * 2, 0.1], [t, 0.45], [t * 0.7, 1.2], [t * 3.4, 1.72], [t * 3, 1.8], [t * 0.6, 1.45], [t * 0.5, 2.34], [-t * 0.6, 2.34], [-t * 0.7, 1.1], [-t, 0.45]]) })
      times(Math.round(w / 0.24), (i) => { const x = -w / 2 + 0.12 + i * 0.24; art(x, 0.1, 0.04, leaf[i % 3], [[-0.09, 0], [0.09, 0], [0.14, 0.3 + 0.08 * Math.sin(i + seed)], [0.04, 0.13], [0.01, 0.42 + 0.1 * Math.sin(i * 3 + seed)], [-0.03, 0.13], [-0.12, 0.27]]) }) // ferns
    }
    f.at(2.025, 0, z0 + 0.02, () => { wild(1.9, 1); circle(-0.5, 1.62, 0.055, 0.27, 0.27, 0x3f8f86, 28); glow(() => { circle(-0.5, 1.62, 0.068, 0.21, 0.21, 0xfff3b8, 28); circle(-0.56, 1.68, 0.082, 0.035, 0.03, 0xf0d98a, 10); circle(-0.44, 1.56, 0.082, 0.025, 0.02, 0xf0d98a, 10) }); art(-0.5, 1.4, 0.095, 0x0d2f33, [[-0.32, -0.02], [0.1, 0.03], [0.34, 0.12], [0.33, 0.15], [0.12, 0.08], [0.05, 0.075], [0.075, 0.15], [0.05, 0.19], [0.055, 0.225], [0.03, 0.2], [0, 0.2], [-0.02, 0.225], [-0.02, 0.18], [-0.04, 0.1], [-0.03, 0.05], [-0.32, 0.02]]) }) // the moon and somebody before it
    f.at(x0 + 0.02, 0, -1.075, q, () => wild(2.9, 3)); f.at(x1 - 0.02, 0, -1.075, -q, () => wild(2.9, 5)); f.at(2.52, 0, z1 - 0.02, 2 * q, () => wild(0.92, 2))
    band(x0 + 0.02, x1 - 0.02, z0 + 0.02, z1 - 0.02, 0.06, 0.1, 0.055, 0x4d2c20, [DOORS[2]]); for (const [x, z] of [[1.09, -2.49], [2.96, -2.49], [2.96, 0.35]]) cyl(x, 1.2, z, 0.05, 2.36, bark, 8, 0.045)
    for (const z of [-1.9, -1.1, -0.3]) f.turn(2.025, 2.3, z, 0, 0, q, () => cyl(0, 0, 0, 0.045, 1.9, bark, 8, 0.05)) // logs under the leaves
    times(12, (i) => { const x = 1.2 + (i * 0.618 % 1) * 1.65; const z = -2.4 + (i / 11) * 2.65; f.rock(0.23 + i % 3 * 0.04, 0.09, 0.23, [leaf[i % 3], leaf[(i + 1) % 3]], x, 2.33, z, { seed: i, fine: 1 }) })
    // the hollow tree
    const tx = 2.42; const arch = (r, up, n = 14, rough = 0) => [[r, 0], [r * 1.02, up * 0.5], ...times(n + 1, (i) => { const a = i * 2 * q / n; const k = r + rough * Math.sin(i * 2.7); return [Math.cos(a) * k, up + Math.sin(a) * k] }), [-r * 1.02, up * 0.5], [-r, 0]]
    const out = arch(0.555, 0.78, 14, 0.018); const hole = arch(0.45, 0.76).reverse(); plate([...out, ...hole], 1.13, bark, tx, 0.02, -1.95); art(tx, 0.02, -1.37, pale, arch(0.53, 0.78), arch(0.465, 0.76)); times(2, (k) => { const r = 0.482 + k * 0.024; const p = arch(r, 0.77, 10); p.slice(1).forEach((e, i) => line(tx + p[i][0], 0.02 + p[i][1], tx + e[0], 0.02 + e[1], -1.355, 0.007, 0xa06a38)) })
    b(0.92, 1.2, 0.02, [0x6b4028, 0x3d2418], tx, 0.62, -2.49); for (const [k, a] of [[-1, 0.3], [-1, 0.75], [1, 0.45], [1, 0.95]]) f.at(tx + k * 0.565, 0, -1.6 - a * 0.7, () => { oval(0, 0.6 + a * 0.3, 0, 0.03, 0.09, 0.07, 0x4d2c20); oval(k * 0.012, 0.6 + a * 0.3, 0, 0.028, 0.055, 0.04, 0x2c1810) })
    for (const [x, z, a, l] of [[-0.56, -1.42, 0.5, 0.2], [0.5, -1.4, -0.4, 0.16], [-0.58, -1.95, 1.2, 0.17]]) f.turn(tx + x, 0.1, z, 0, a, 0, () => oval(0, 0, 0, 0.11, 0.13, l, [0x4d2c20, 0x7a4a2e])) // roots
    f.turn(tx - 0.02, 1.84, -1.98, 0.04, 0, 0.05, () => cyl(0, 0, 0, 0.36, 1.16, bark, 14, 0.24)); times(7, (k) => { const a = -1.3 + k * 0.42; rod([tx + Math.sin(a) * 0.35, 1.3, -1.98 + Math.cos(a) * 0.35], [tx + Math.sin(a + 0.1) * 0.25, 2.35, -1.96 + Math.cos(a + 0.1) * 0.25], 0.022, 0x5f3825, 5) })
    f.tube([[tx - 0.2, 1.75, -1.85], [tx - 0.5, 1.92, -1.6], [tx - 0.8, 2.1, -1.5]], 0.075, bark, 0.035); f.tube([[tx + 0.05, 1.8, -1.75], [tx + 0.15, 2.0, -1.3], [tx + 0.05, 2.22, -0.9]], 0.07, bark, 0.035)
    for (const [x, y, z, r] of [[1.62, 2.14, -1.5, 0.2], [1.82, 2.2, -1.75, 0.19], [2.45, 2.2, -0.85, 0.22], [2.72, 2.12, -1.25, 0.18], [2.1, 2.2, -2.25, 0.2]]) f.rock(r, r * 0.7, r, [leaf[0], leaf[2]], x, y, z, { seed: x * 9, fine: 1 })
    f.at(tx, 1.6, -1.64, () => { circle(0, 0, 0.014, 0.12, 0.13, 0x3d2418, 16); glow(() => circle(0, 0, 0.028, 0.09, 0.1, 0xffc85a, 16)); b(0.014, 0.2, 0.014, 0x3d2418, 0, 0, 0.04); b(0.18, 0.014, 0.014, 0x3d2418, 0, 0, 0.042); ring(0.12, 0.022, bark, 0, 0, 0.03) }) // a lit knothole
    times(5, (k) => { const a = 0.35 + k * 0.6; f.at(tx + Math.cos(a) * 0.53, 0.8 + Math.sin(a) * 0.53, -1.35, () => { oval(0, 0.02, 0, 0.07, 0.035, 0.06, moss); if (k % 2) for (const u of both) oval(u * 0.05, 0.06, 0.01, 0.035, 0.045, 0.012, leaf[2], u * -0.6, 6, 4) }) })
    // the bed in it
    b(0.8, 0.24, 1.64, bark, tx - 0.02, 0.14, -1.6); f.at(2.0, 0, -1.07, -q, () => times(3, (k) => rod([-0.27, 0.07 + k * 0.08, 0.005], [0.27, 0.07 + k * 0.08, 0.005], 0.042, k % 2 ? 0x8a5735 : 0x70452c, 8))); f.at(tx - 0.02, 0, -0.78, () => times(3, (k) => { rod([-0.41, 0.07 + k * 0.08, 0], [0.41, 0.07 + k * 0.08, 0], 0.042, k % 2 ? 0x70452c : 0x8a5735, 8); for (const s of both) f.add(new THREE.CircleGeometry(0.036, 10), pale, s * 0.424, 0.07 + k * 0.08, 0, 0, s * q) }))
    pad(0.78, 0.14, 1.6, 0.05, 0xf4edd2, tx - 0.02, 0.33, -1.6); pillow(tx - 0.02, 0.39, -2.24, 0.56, 0.28, 0xf4edd2, moss); pad(0.82, 0.05, 0.98, 0.022, [0x3f8f4e, 0x5fae5a], tx - 0.02, 0.43, -1.3); pad(0.82, 0.055, 0.13, 0.022, 0xf4edd2, tx - 0.02, 0.436, -1.8)
    times(4, (i) => times(4, (j) => { const c = [0xf2c94c, 0x8fcb58, 0xe8875a, 0xd7f0b0][(i + j * 2) % 4]; f.turn(tx - 0.32 + i * 0.2, 0.466, -1.62 + j * 0.22, -q, 0, (i + j) % 2 ? 0.6 : -0.7, () => { art(0, 0, 0, c, [[0, -0.075], [0.045, -0.02], [0.035, 0.04], [0, 0.085], [-0.035, 0.04], [-0.045, -0.02]]); line(0, -0.09, 0, 0.06, 0.012, 0.007, 0x2c6a3c) }) })) // a quilt sewn with leaves
    f.turn(2.62, 0.53, -2.02, -0.3, 0.3, 0, () => { oval(0, 0.05, 0, 0.09, 0.1, 0.075, 0xb87a45); oval(0, 0.19, 0, 0.07, 0.065, 0.06, 0xb87a45); for (const s of both) { oval(s * 0.05, 0.25, 0, 0.024, 0.026, 0.015, 0xb87a45, 0, 6, 4); oval(s * 0.026, 0.2, 0.056, 0.008, 0.01, 0.006, 0x1b1420, 0, 5, 4); oval(s * 0.085, 0.07, 0.03, 0.03, 0.05, 0.03, 0xb87a45, s * 0.5, 6, 5); oval(s * 0.05, -0.02, 0.07, 0.035, 0.035, 0.05, 0x9a6238, 0, 6, 5) } oval(0, 0.18, 0.055, 0.028, 0.022, 0.02, 0xf4dcb0, 0, 6, 4) }) // a little bear
    // mushrooms to sit on, a stump for a table
    const mushroom = (x, z, r, h, c) => f.at(x, 0.02, z, () => { lathe([[0.001, 0], [r * 0.62, 0], [r * 0.5, h * 0.3], [r * 0.45, h * 0.62], [r * 0.6, h * 0.7]], [0xe9d3a8, 0xfff3d8], 0, 0, 0); lathe([[r * 0.5, h * 0.66], [r * 0.97, h * 0.66], [r * 1.02, h * 0.74], [r * 0.92, h * 0.87], [r * 0.6, h * 0.97], [0.001, h]], c, 0, 0, 0); times(9, (k) => { const a = k * 2.4; const u = k < 6 ? 0.8 : 0.36; f.turn(Math.cos(a) * r * u, h * (k < 6 ? 0.915 : 0.985), Math.sin(a) * r * u, 0, 0, 0, () => oval(0, 0, 0, r * 0.13, h * 0.025, r * 0.13, white, 0, 8, 4)) }); times(9, (k) => rod([Math.cos(k * 0.698) * r * 0.5, h * 0.655, Math.sin(k * 0.698) * r * 0.5], [Math.cos(k * 0.698) * r * 0.94, h * 0.655, Math.sin(k * 0.698) * r * 0.94], 0.006, 0xe0c79a, 4)) })
    mushroom(1.38, -2.2, 0.215, 0.41, [0xc4243c, 0xf2554e]); mushroom(2.55, 0.08, 0.2, 0.41, [0xd9772c, 0xf6a84a]); for (const [x, z, s] of [[1.17, -1.95, 1], [1.15, -1.82, 0.7], [2.87, 0.2, 0.9], [2.9, -0.06, 0.65]]) { cyl(x, 0.02 + 0.06 * s, z, 0.03 * s, 0.12 * s, 0xfff3d8, 6, 0.02 * s); lathe([[0.04, 0.115], [0.075, 0.12], [0.06, 0.165], [0.001, 0.19]].map((e) => e.map((v) => v * s)), [0xc4243c, 0xf2554e], x, 0.02, z); times(3, (k) => oval(x + Math.cos(k * 2.1 + 1) * 0.046 * s, 0.02 + 0.165 * s, z + Math.sin(k * 2.1 + 1) * 0.046 * s, 0.012 * s, 0.006 * s, 0.012 * s, white)) } // little ones
    f.at(2.74, 0.02, -0.42, () => {
      lathe([[0.001, 0], [0.24, 0], [0.19, 0.09], [0.175, 0.44], [0.19, 0.5]], bark, 0, 0, 0); f.at(0, 0.5, 0, () => { cyl(0, 0, 0, 0.19, 0.02, pale, 16); times(3, (k) => ring(0.05 + k * 0.045, 0.004, 0xa06a38, 0, 0.012, 0, q)) }); times(4, (k) => f.at(0, 0, 0, k * 1.6 + 0.4, () => oval(0.19, 0.04, 0, 0.09, 0.05, 0.045, 0x4d2c20)))
      f.at(0.03, 0.52, -0.03, () => { cyl(0, 0.015, 0, 0.075, 0.02, wood, 14); f.as('glass', () => cyl(0, 0.13, 0, 0.07, 0.21, 0xe4fff0, 14)); cyl(0, 0.24, 0, 0.055, 0.02, gold, 14); ring(0.055, 0.006, gold, 0, 0.27, 0, 0, 0, 0, 2 * q); glow(() => times(6, (k) => oval(Math.cos(k * 2.1) * 0.036, 0.06 + k * 0.026, Math.sin(k * 2.1) * 0.036, 0.02, 0.02, 0.02, k % 2 ? 0xf7ff8a : 0xbaff7a, 0, 6, 4))) }); cup(-0.1, 0.51, 0.07, 0xd7f0b0, 0x7a8f3a); oval(-0.06, 0.53, -0.12, 0.022, 0.028, 0.022, 0xb87a45); oval(-0.06, 0.55, -0.12, 0.026, 0.014, 0.026, 0x5a3328)
    })
    f.at(x0 + 0.06, 1.52, -1.25, q, () => owl()) // the clock
    function owl () {
      pad(0.46, 0.62, 0.09, 0.044, [0x6b4028, 0xa9703f], 0, 0, 0.045); for (const s of both) { art(s * 0.17, 0.27, 0.07, 0x6b4028, [[-0.09, 0], [0.09, 0], [s * 0.09, 0.15]]); oval(s * 0.235, -0.06, 0.05, 0.06, 0.2, 0.04, 0x5a3322, s * 0.12); times(3, (k) => oval(s * 0.245, 0.02 - k * 0.09, 0.075, 0.035, 0.06, 0.025, k % 2 ? 0x8a5735 : 0x74472c, s * 0.2, 6, 5)); circle(s * 0.105, 0.17, 0.102, 0.105, 0.105, 0xf4dcb0, 20); glow(() => circle(s * 0.105, 0.17, 0.116, 0.074, 0.074, 0xffd23c, 18)); circle(s * 0.105, 0.17, 0.13, 0.036, 0.04, 0x1b1420, 14); circle(s * 0.105 + 0.014, 0.185, 0.144, 0.012, 0.012, white, 8); for (const k of [-1, 0, 1]) oval(s * 0.09 + k * 0.03, -0.31, 0.09, 0.014, 0.03, 0.02, 0xf0a030, 0, 6, 4) }
      art(0, 0.13, 0.135, 0xf0a030, [[-0.032, 0], [0.032, 0], [0, -0.075]]); circle(0, -0.1, 0.102, 0.165, 0.165, 0x5a3322, 28); circle(0, -0.1, 0.116, 0.148, 0.148, 0xfff3d8, 28); times(12, (k) => { const a = k * q / 3; line(Math.sin(a) * 0.115, -0.1 + Math.cos(a) * 0.115, Math.sin(a) * 0.138, -0.1 + Math.cos(a) * 0.138, 0.13, k % 3 ? 0.008 : 0.016, 0x5a3322) }); line(0, -0.1, -0.055, -0.045, 0.142, 0.018, 0x5a3322); line(0, -0.1, 0.03, 0.005, 0.154, 0.012, 0x5a3322); circle(0, -0.1, 0.166, 0.015, 0.015, 0xd8334a, 10)
      rod([-0.5, -0.345, 0.06], [0.5, -0.345, 0.06], 0.025, 0x70452c, 7); for (const [x, y] of [[-0.1, -0.62], [0.1, -0.74]]) { rod([x, -0.34, 0.05], [x, y, 0.05], 0.005, gold, 4); times(3, (k) => cyl(x, y - 0.02 - k * 0.032, 0.05, 0.014 + (k === 1 ? 0.016 : 0.006), 0.036, k % 2 ? 0x8a5735 : 0x6b4028, 8, 0.03 - k * 0.006)) } // pine cones for weights
    }
    // fireflies, a string of lanterns, a mat of moss
    glow(() => times(11, (k) => f.at(1.2 + (k * 0.618 % 1) * 1.65, 0.75 + (k * 0.377 % 1) * 1.25, -2.38 + (k * 0.755 % 1) * 2.5, k, () => { for (const a of [0, q]) f.at(0, 0, 0, a, () => spark(0, 0, 0, 0.055, k % 2 ? 0xf7ff8a : 0xc8ff7a)) })))
    const rope = times(8, (i) => [1.12 + i * 0.255, 2.12 - 0.17 * Math.sin(i * 2 * q / 7), 0.18 - i * 0.045]); f.tube(rope, 0.008, 0xd9b36a); rope.slice(1, 7).forEach(([x, y, z], i) => { cyl(x, y - 0.035, z, 0.018, 0.03, wood, 6); glow(() => oval(x, y - 0.09, z, 0.04, 0.05, 0.04, [0xffd36a, 0xff9d5a, 0xd7ff8a][i % 3], 0, 8, 6)) })
    f.turn(1.6, 0.036, -1.15, -q, 0, 0, () => { art(0, 0, 0, moss, times(16, (i) => { const a = i * q / 4; const r = 1 + 0.07 * Math.sin(i * 2.6); return [Math.cos(a) * 0.36 * r, Math.sin(a) * 0.62 * r] })); circle(0, 0, 0.012, 0.27, 0.5, 0x79bd55, 24); times(7, (k) => spark(-0.16 + (k * 0.618 % 1) * 0.32, -0.36 + k * 0.12, 0.024, 0.03, k % 2 ? white : 0xffe08a, 5)) }); slippers(1.78, 0.052, -0.98, -q, 0xe8875a)
  }

  // ----- the corridor before them -----
  function corridor (f) {
    const { pad, ring, b, glow, lit, cyl, oval, rect, flat, rod, art, round, circle, spark, frame, sign, panels, sconce, pot } = kit(f); const [x0, x1, z0, z1] = [-2.06, 3, 0.5, 1.95]; const paper = 0xffd9d2; const stripe = 0xf9bcc0
    flat(0, 0.01, 1.225, 6, 1.45, 0x7a3a34); b(4.7, 0.02, 1, ruby, 0.45, 0.012, 1.13); for (const s of both) { b(4.7, 0.02, 0.035, gold, 0.45, 0.026, 1.13 + s * 0.44); b(0.035, 0.02, 0.9, gold, 0.45 + s * 2.3, 0.026, 1.13) }
    times(11, (i) => f.turn(-1.6 + i * 0.41, 0.036, 1.13, -q, 0, 0, () => { spark(0, 0, 0, 0.13, i % 2 ? 0xd9527f : gold, 8); circle(0, 0, 0.012, 0.035, 0.035, i % 2 ? gold : 0xd9527f, 10) })) // the carpet
    flat(0, HIGH - 0.02, 1.225, 6, 1.45, milk); times(5, (i) => frame3(-1.5 + i * 1.0)); function frame3 (x) { for (const s of both) { b(0.8, 0.03, 0.03, gold, x, HIGH - 0.03, 1.225 + s * 0.45); b(0.03, 0.03, 0.9, gold, x + s * 0.4, HIGH - 0.03, 1.225) } }
    // the wall with the doors
    let x = -2.03; for (const [a, e] of [...DOORS, [3, 0]]) { const w = a - x; if (w > 0.06) face(x + w / 2, z0, w, 0); x = e } for (const [a, e] of DOORS) b(e - a, HIGH - TOP, 0.02, paper, (a + e) / 2, (HIGH + TOP) / 2, z0 + 0.01)
    face(0, z1, 6, 2 * q); b(0.02, HIGH, 0.52, paper, -2.98, HIGH / 2, 1.69); f.at(3, 0, 1.225, -q, () => f.at(0, 0, 0, () => skin(1.45)))
    function face (x, z, w, ry) { f.at(x, 0, z, ry, () => skin(w)) }
    function skin (w) { b(w, HIGH, 0.02, paper, 0, HIGH / 2, 0.01); const n = Math.max(1, Math.round(w / 0.16)); times(n, (i) => { if (i % 2) rect(-w / 2 + (i + 0.5) * w / n, 1.6, 0.034, w / n, 1.46, stripe) }); if (w > 0.2) { b(w, 0.8, 0.012, 0x8e2f55, 0, 0.44, 0.024); panels(0, 0.18, 0.03, w, 0.6, Math.max(1, Math.round(w / 0.5)), 0xc9527c, ruby) } b(w, 0.14, 0.05, wood, 0, 0.07, 0.025); b(w, 0.04, 0.06, gold, 0, 0.86, 0.03); b(w, 0.06, 0.06, milk, 0, HIGH - 0.05, 0.03); b(w, 0.02, 0.045, gold, 0, HIGH - 0.09, 0.022) }
    // the doors: a frame of its own for each room, the sign over it
    DOORS.forEach(([a, e], i) => f.at((a + e) / 2, 0, 0.45, () => {
      const c = [0x1f6466, 0xffb0c8, 0x70452c][i]; const c2 = [gold, white, 0x8fcb58][i]; b(0.9, 0.03, 0.12, gold, 0, 0.012, 0)
      for (const s of both) { b(0.04, TOP, 0.13, c, s * 0.432, TOP / 2, 0); for (const k of both) b(0.075, TOP + 0.05, 0.04, c, s * 0.475, (TOP + 0.05) / 2, k * 0.085) } b(0.83, 0.04, 0.13, c, 0, TOP - 0.02, 0); for (const k of both) { b(1.03, 0.09, 0.05, c, 0, TOP + 0.045, k * 0.088); b(1.07, 0.025, 0.055, c2, 0, TOP + 0.1, k * 0.095) }
      f.at(0, 2.215, 0.06, () => { b(0.86, 0.2, 0.03, c, 0, 0, 0.012); b(0.82, 0.16, 0.02, c2, 0, 0, 0.03); f.sign({ at: [0, 0, 0.054], w: 0.79, h: 0.135, t: ['201 ほしぞら号', '202 お菓子のへや', '203 森のおうち'][i], bg: ['#17494a', '#ff7fa6', '#3f6b3a'][i], fg: ['#ffe9a8', '#ffffff', '#fff3d8'][i], dots: 190 }) })
    }))
    f.at(-0.58, 0, 0.587, () => { // 201 slides open before the wall
      b(0.82, 1.93, 0.035, [0x1a5557, 0x2a7a7a], 0, 0.985, 0); frame(0, 0.5, 0.026, 0.7, 0.72, 0.03, 0.02, gold); b(0.56, 0.58, 0.014, 0x23706e, 0, 0.5, 0.024); rod([-0.41, 2.0, 0.03], [0.41, 2.0, 0.03], 0.016, gold); for (const s of both) { cyl2(s * 0.3, 2.0); b(0.04, 0.09, 0.02, gold, s * 0.3, 1.95, 0.02) }
      circle(0, 1.42, 0.024, 0.24, 0.24, gold, 28); glow(() => circle(0, 1.42, 0.038, 0.2, 0.2, [0x6c86d8, 0x1c2560], 28)); glow(() => { spark(-0.07, 1.48, 0.052, 0.05, sun); spark(0.08, 1.38, 0.052, 0.035, white); spark(0.05, 1.52, 0.052, 0.022, white) }); ring(0.215, 0.018, gold, 0, 1.42, 0.04); b(0.035, 0.22, 0.02, gold, -0.36, 1.05, 0.026); rod([-0.36, 0.97, 0.05], [-0.36, 1.13, 0.05], 0.012, wood)
      function cyl2 (u, v) { f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.025, 14), wood, u, v, 0.03, q) }
    })
    f.at(0.875, 0, -0.1, -q, () => { // 202: a wafer door, open against the wall
      b(0.86, 1.94, 0.035, 0xf0b873, 0, 0.99, 0); times(4, (i) => times(8, (j) => b(0.17, 0.19, 0.016, (i + j) % 2 ? 0xf7c886 : 0xe3a25a, (i - 1.5) * 0.2, 0.2 + j * 0.226, 0.022))); ring(0.05, 0.016, 0xff5f93, -0.34, 1.02, 0.05); oval(-0.34, 1.08, 0.04, 0.022, 0.022, 0.022, white)
    })
    f.at(1.15, 0, -0.1, q, () => { // 203: planks, iron bands, a branch for a handle
      times(5, (i) => b(0.165, 1.92, 0.035, i % 2 ? 0x9a6238 : 0x85512f, (i - 2) * 0.172, 0.98, 0)); for (const y of [0.4, 1.6]) { b(0.7, 0.06, 0.02, 0x2e2a33, 0.08, y, 0.026); art(-0.3, y, 0.028, 0x2e2a33, [[0.03, 0.05], [0.03, -0.05], [-0.07, 0]]); times(3, (k) => oval(-0.15 + k * 0.24, y, 0.04, 0.012, 0.012, 0.008, 0x8a8790, 0, 6, 4)) } f.tube([[-0.3, 0.9, 0.02], [-0.32, 0.98, 0.07], [-0.3, 1.08, 0.07], [-0.32, 1.16, 0.02]], 0.014, 0x4d2c20); f.at(0, 1.18, 0.02, () => art(0, 0, 0.012, 0xffc85a, [[0, -0.1], [0.075, -0.02], [0.05, 0.06], [0, 0.02], [-0.05, 0.06], [-0.075, -0.02]]))
    })
    for (const u of [-0.24, 0.97, 2.32]) f.at(u, 0, 0, () => sconce(0, 1.6, z0 + 0.02)); for (const u of [0.36, 2.05]) f.at(u, 0, z1 - 0.02, 2 * q, () => sconce(0, 1.6, 0))
    // windows on the city at night
    for (const [u, w] of [[-0.55, 1.1], [1.2, 0.95]]) f.at(u, 1.42, z1 - 0.034, 2 * q, () => {
      const h = 0.98; const tall = [[-w / 2, -h / 2], [w / 2, -h / 2], ...round(w / 2, 0.25, 12, 0, 2 * q).map(([a, e]) => [a, e + 0.24])]; const in1 = tall.map(([a, e]) => [a * 0.9, e * 0.92])
      glow(() => { art(0, 0, 0.012, [0x6a4fb0, 0x141a52], tall); times(9, (k) => spark(-w * 0.38 + (k * 0.618 % 1) * w * 0.76, 0.12 + (k * 0.37 % 1) * 0.22, 0.026, 0.012 + k % 3 * 0.006, 0xfff3c0)); times(7, (k) => { const t = w * 0.115; const v = 0.22 + (k * 0.55 % 1) * 0.32; rect(-w * 0.39 + k * w * 0.13, -h / 2 + 0.03 + v / 2, 0.026 + k % 2 * 0.012, t, v, k % 2 ? 0x2b2f78 : 0x3c3f94); times(6, (l) => { if ((k * 3 + l * 5) % 4) rect(-w * 0.39 + k * w * 0.13 + (l % 2 - 0.5) * t * 0.46, -h / 2 + 0.09 + Math.floor(l / 2) * 0.075, 0.052, t * 0.26, 0.035, (k + l) % 3 ? 0xffd36a : 0xff8ab0) }) }) })
      if (w > 1) glow(() => { art(0.2, -0.46, 0.066, 0xff7a4a, [[-0.13, 0], [-0.08, 0], [0, 0.42], [0.08, 0], [0.13, 0], [0.03, 0.5], [0, 0.72], [-0.03, 0.5]]); for (const [y, t] of [[0.14, 0.17], [0.42, 0.075]]) rect(0.2, -0.46 + y, 0.078, t, 0.022, 0xfff3d8) })
      art(0, 0, 0.1, milk, tall.map(([a, e]) => [a * 1.08, e * 1.05]), in1); for (const a of [-1, 0, 1]) b(0.022, a ? 0.72 : 0.9, 0.03, milk, a * w * 0.24, a ? -0.09 : -0.01, 0.092); for (const e of [-0.14, 0.14]) b(w * 0.9, 0.022, 0.028, milk, 0, e, 0.09); b(w + 0.16, 0.045, 0.13, gold, 0, -h / 2 - 0.03, 0.065)
      rod([-w / 2 - 0.12, h / 2 + 0.08, 0.13], [w / 2 + 0.12, h / 2 + 0.08, 0.13], 0.014, gold); for (const s of both) { oval(s * (w / 2 + 0.13), h / 2 + 0.08, 0.13, 0.026, 0.026, 0.026, gold); times(3, (k) => cyl(s * (w / 2 + 0.06 - k * 0.052), 0.03, 0.125 + k % 2 * 0.016, 0.036, 1.06, [ruby, 0xd9527f], 8, 0.022)); b(0.18, 0.028, 0.08, gold, s * (w / 2), -0.12, 0.13) }
    })
    // the seat under one, milk from the machine, a plant behind the lift
    f.at(1.2, 0, 1.79, () => { b(0.9, 0.34, 0.28, wood, 0, 0.17, 0); f.at(0, 0, -0.14, 2 * q, () => panels(0, 0.05, 0, 0.88, 0.25, 3, gold, 0x9a5046)); pad(0.92, 0.11, 0.31, 0.04, [0xc94769, 0xe8708f], 0, 0.395, 0); for (const s of both) f.turn(s * 0.34, 0.55, 0.06, -0.25, s * -0.25, 0, () => pad(0.24, 0.2, 0.08, 0.035, s < 0 ? sun : 0x8fb8f0, 0, 0, 0)) })
    f.at(2.95, 0.02, 1.1, -q, () => {
      pad(0.62, 1.66, 0.3, 0.03, [0x5fb8e8, 0xbfeaff], 0, 0.85, 0.16); b(0.54, 0.1, 0.27, 0x3a5a8a, 0, 0.05, 0.16); f.sign({ at: [0, 1.52, 0.325], w: 0.5, h: 0.18, t: '牛乳', bg: '#ffffff', fg: '#2a6fb8', dots: 170 }); frame(0, 1.08, 0.316, 0.54, 0.62, 0.025, 0.03, white); lit(0.49, 0.57, 0.012, 0xfff9e6, 0, 1.08, 0.318)
      times(2, (r) => { b(0.49, 0.016, 0.05, 0x9ab8c8, 0, 0.84 + r * 0.27, 0.335); times(4, (k) => { const c = [white, 0xffb0c8, 0xc98a5a, 0xffe08a][k]; cyl(-0.18 + k * 0.12, 0.92 + r * 0.27, 0.34, 0.034, 0.13, c, 9); cyl(-0.18 + k * 0.12, 1.005 + r * 0.27, 0.34, 0.03, 0.05, c, 9, 0.018); cyl(-0.18 + k * 0.12, 1.035 + r * 0.27, 0.34, 0.021, 0.016, [0x2a6fb8, 0xe8384f, wood, 0xf0a030][k], 9) }) })
      times(4, (k) => { b(0.075, 0.04, 0.02, white, -0.18 + k * 0.12, 0.7, 0.315); glow(() => circle(-0.18 + k * 0.12, 0.7, 0.338, 0.013, 0.013, 0xff6a5a, 8)) }); b(0.4, 0.17, 0.02, 0x2a4a72, -0.03, 0.4, 0.315); b(0.44, 0.03, 0.04, white, -0.03, 0.5, 0.32); b(0.06, 0.13, 0.02, 0x2a4a72, 0.23, 0.56, 0.315)
    })
    b(0.92, 0.12, 0.46, wood, -2.55, 0.06, 1.7); b(0.94, 0.03, 0.48, gold, -2.55, 0.13, 1.7); pot(-2.3, 0.14, 1.7, 1.5, milk); pot(-2.75, 0.14, 1.72, 1, 0x8fb8f0)
    f.at(2.962, 1.62, 1.68, -q, () => { frame(0, 0, 0.012, 0.34, 0.42, 0.03, 0.03, gold); rect(0, 0, 0.012, 0.3, 0.38, 0x8fd0f0); art(0, -0.19, 0.026, 0xf28eab, [[-0.1, 0], [0.1, 0], [0.1, 0.13], [0.06, 0.13], [0.06, 0.2], [0, 0.28], [-0.06, 0.2], [-0.06, 0.13], [-0.1, 0.13]]); for (const u of both) art(u * 0.1, -0.06, 0.04, 0x57369c, [[-0.04, 0], [0.04, 0], [0, 0.1]]); circle(-0.09, 0.12, 0.026, 0.03, 0.03, sun, 12) })
  }

  // ----- 301: above the clouds -----
  function suite (f) {
    const { pad, ring, lathe, plate, b, glow, cyl, oval, rect, rod, art, round, circle, spark, line, soft, frame, cloud, haze, cup, pillow, slippers } = kit(f)
    const dusk = [0xffc9d6, 0x7d8fe6]; const night = [0x5a63c4, 0x2a2f7c]; const puff = [0xe6dcff, 0xffffff]; const blush = [0xffc4d8, 0xfff0f6]
    // the floor: the sky with its stars; the ceiling open over the bed
    b(6, 0.02, 4.5, 0x2f3480, 0, 0, -0.3); times(9, (i) => times(7, (j) => { const x = -2.66 + i * 0.665; const z = -2.23 + j * 0.643; f.add(new THREE.PlaneGeometry(0.645, 0.623), (i + j) % 2 ? 0x3b4296 : 0x343a8b, x, 0.022, z, -q) }))
    glow(() => { times(34, (k) => { const x = -2.8 + (k * 0.618 % 1) * 5.6; const z = -2.4 + (k * 0.2817 % 1) * 4.2; f.turn(x, 0.036, z, -q, 0, k, () => spark(0, 0, 0, k % 5 ? 0.055 : 0.12, k % 3 ? sun : white, k % 5 ? 4 : 5)) }); f.turn(0, 0.036, 0, -q, 0, 0, () => { const bear = [[-0.75, 0.75], [-0.4, 0.86], [-0.12, 0.7], [0.2, 0.55], [0.3, 0.2], [0.78, 0.26], [0.72, 0.66]]; bear.forEach(([u, v], i) => { if (i) line(...bear[i - 1], u, v, 0, 0.014, 0x9fc4ff); spark(u, v, 0.014, 0.085, white, 5) }); line(0.72, 0.66, 0.2, 0.55, 0, 0.014, 0x9fc4ff) }) })
    b(3.95, 0.02, 4.5, night[1], -1.025, HIGH - 0.01, -0.3); b(2.05, 0.02, 2.4, night[1], 1.975, HIGH - 0.01, 0.75) // round the opening
    const wall = (x, z, w, ry) => f.at(x, 0, z, ry, () => {
      b(w, HIGH, 0.02, dusk, 0, HIGH / 2, 0.01); times(Math.round(w / 0.5), (i) => spark(-w / 2 + 0.2 + i * 0.5, 1.75 + 0.45 * Math.sin(i * 5), 0.034, 0.03 + i % 3 * 0.014, white)); b(w, 0.03, 0.03, gold, 0, 2.3, 0.02); b(w, 0.07, 0.05, milk, 0, 2.355, 0.025)
      times(Math.round(w / 1.1), (i) => { const x = -w / 2 + 0.5 + i * 1.1; haze(x, 0.95 + 0.25 * Math.sin(i * 2.4), 0.034, 0.34, 0xffe4ec); haze(x + 0.3, 0.56 + 0.06 * Math.sin(i), 0.048, 0.42, 0xfff3f6) }); times(Math.round(w / 0.4), (i) => { const x = -w / 2 + 0.2 + i * 0.4; art(x, 0.12, 0.062 + i % 2 * 0.013, i % 2 ? white : 0xf3e8ff, [[-0.22, 0], [0.22, 0], ...round(0.22, 0.2 + 0.07 * Math.sin(i * 3), 7, 0, 2 * q).map(([a, e]) => [a, e + 0.1])]) }) // a sea of clouds along the foot
      b(w, 0.12, 0.09, milk, 0, 0.06, 0.045); b(w, 0.022, 0.1, gold, 0, 0.13, 0.05)
    })
    wall(0, -2.55, 6, 0); wall(-3, -1.05, 3, q); wall(3, -0.3, 4.5, -q); wall(0, 1.95, 6, 2 * q); b(0.02, HIGH, 0.52, dusk, -2.98, HIGH / 2, 1.69)
    const [bx, bz] = [2, -1.5]; for (const [x, z, w, ry] of [[1.975, -2.55, 2.05, 0], [3, -1.5, 2.1, -q], [0.95, -1.5, 2.1, q], [1.975, -0.45, 2.05, 2 * q]]) f.at(x, HIGH - 0.02, z, ry, () => { b(w, 0.79, 0.02, night, 0, 0.395, ry === 0 || ry === -q ? 0.01 : -0.01 + 0.02); times(7, (k) => glow(() => spark(-w / 2 + 0.2 + k * 0.28, 0.2 + (k * 0.618 % 1) * 0.45, 0.034, 0.025 + k % 3 * 0.012, sun))) }) // the well in the ceiling
    b(2.09, 0.02, 2.14, 0x1c2060, 1.975, 3.17, -1.5); glow(() => times(12, (k) => f.turn(1.05 + (k * 0.618 % 1) * 1.8, 3.146, -2.4 + k * 0.16, q, 0, 0, () => spark(0, 0, 0, 0.05, k % 2 ? white : sun)))); for (const s of both) { b(0.05, 0.05, 2.1, gold, 1.975 + s * 0.985, HIGH - 0.03, -1.5); b(1.92, 0.05, 0.05, gold, 1.975, HIGH - 0.03, -1.5 + s * 1) }
    times(6, (i) => glow(() => f.at([-2.3, -1.2, -0.2, 0.55, 0.4, 2.2][i], 0, [-0.4, -1.5, -0.6, -2.0, 0.6, 0.7][i], () => { const h = [1.95, 2.05, 1.98, 1.9, 2.02, 1.95][i]; f.turn(0, h, 0, 0, i, 0, () => { for (const s of both) spark(0, 0, s * 0.012, 0.11, i % 2 ? white : sun, 5) }) }))); times(6, (i) => rod([[-2.3, -1.2, -0.2, 0.55, 0.4, 2.2][i], [1.95, 2.05, 1.98, 1.9, 2.02, 1.95][i] + 0.1, [-0.4, -1.5, -0.6, -2.0, 0.6, 0.7][i]], [[-2.3, -1.2, -0.2, 0.55, 0.4, 2.2][i], HIGH - 0.02, [-0.4, -1.5, -0.6, -2.0, 0.6, 0.7][i]], 0.004, gold, 4)) // stars on threads
    // the great round window
    f.at(-0.25, 1.3, -2.53, () => {
      const r = 0.88; const disc = round(r, r, 32); const low = (h, wave) => [...round(r, r, 18, 2 * q + Math.asin(h / r) * -1, 2 * q + 2 * Math.asin(h / r)), ...times(9, (i) => { const u = 1 - i / 4; const x = u * Math.sqrt(r * r - h * h) * 0.98; return [x, h + wave * Math.sin(i * 2.4) * (i % 8 ? 1 : 0)] })]
      glow(() => {
        art(0, 0, 0.034, [0xff9fb8, 0x232a86], disc); circle(0.32, 0.34, 0.046, 0.2, 0.2, 0x8f86dc, 30); circle(0.32, 0.34, 0.058, 0.16, 0.16, 0xfff3c0, 30); for (const [u, v, s] of [[0.27, 0.38, 0.032], [0.38, 0.3, 0.024], [0.33, 0.27, 0.015]]) circle(u, v, 0.07, s, s * 0.85, 0xf0d890, 10)
        times(20, (k) => { const a = 0.3 + k * 0.618 * 2 * q % (2 * q); const d = 0.3 + (k * 0.37 % 1) * 0.5; if (Math.hypot(Math.cos(a) * d - 0.32, Math.sin(a) * d - 0.34) > 0.24) spark(Math.cos(a) * d, Math.sin(a) * d, 0.046, 0.016 + k % 4 * 0.01, k % 3 ? white : sun) }); line(-0.52, 0.62, -0.3, 0.5, 0.046, 0.014, white); spark(-0.29, 0.495, 0.058, 0.04, white)
        art(0, 0, 0.058, 0xb79be8, low(-0.12, 0.03)); haze(-0.45, -0.14, 0.07, 0.34, 0xd9c4ff); haze(0.35, -0.18, 0.082, 0.42, 0xe9d8ff); haze(-0.12, -0.25, 0.094, 0.4, 0xffd9ea); art(0, 0, 0.106, 0xfff0f6, low(-0.42, 0.03)); haze(-0.32, -0.45, 0.118, 0.32, white); haze(0.26, -0.47, 0.118, 0.36, white)
        art(-0.5, 0.12, 0.07, 0xff5f7d, [...round(0.085, 0.1, 14, -0.5, 2 * q + 1), [-0.03, -0.12], [0.03, -0.12]]); for (const s of both) line(s * 0.028, -0.0, s * 0.02, -0.055, 0.082, 0.006, wood); rect(-0.5, 0.045, 0.082, 0.05, 0.035, wood); line(-0.57, 0.15, -0.43, 0.15, 0.082, 0.02, 0xffe28a) // another balloon, far off
      })
      ring(r + 0.03, 0.05, milk, 0, 0, 0.1); ring(r - 0.02, 0.018, gold, 0, 0, 0.135); ring(r + 0.085, 0.018, gold, 0, 0, 0.07); b(0.028, 1.72, 0.03, milk, 0, 0, 0.14); b(1.72, 0.028, 0.03, milk, 0, 0, 0.142); ring(0.3, 0.014, milk, 0, 0, 0.14)
      times(8, (k) => { const a = k * q / 2 + q / 4; circle(Math.cos(a) * (r + 0.03), Math.sin(a) * (r + 0.03), 0.156, 0.022, 0.022, gold, 8) })
    })
    // the telescope
    f.at(-0.25, 0.02, -1.9, () => { times(3, (k) => { const a = k * 4 * q / 3 + 0.5; rod([Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], [Math.cos(a) * 0.035, 0.98, Math.sin(a) * 0.035], 0.016, 0x8a4a2e); cyl(Math.cos(a) * 0.17, 0.015, Math.sin(a) * 0.17, 0.024, 0.03, gold, 8); rod([0, 0.42, 0], [Math.cos(a) * 0.11, 0.42, Math.sin(a) * 0.11], 0.008, gold, 5) }); cyl(0, 1.0, 0, 0.05, 0.08, gold, 12); f.turn(0, 1.14, 0, -q + 0.42, 0, 0, () => { cyl(0, 0, 0, 0.055, 0.44, [0x4a55b8, 0x7fa0f0], 16); cyl(0, 0.27, 0, 0.068, 0.14, [navy, 0x4a55b8], 16); for (const [y, r] of [[-0.2, 0.06], [0.0, 0.06], [0.2, 0.073], [0.34, 0.074]]) cyl(0, y, 0, r, 0.022, gold, 16); cyl(0, -0.28, 0, 0.034, 0.14, gold, 12); cyl(0, -0.36, 0, 0.044, 0.03, navy, 12); cyl(0.075, -0.08, 0, 0.016, 0.2, gold, 8) }) })
    // the bed: the basket of a balloon
    const post = [[-0.5, 0.82], [0.5, 0.82], [0.5, -0.82], [-0.5, -0.82]]
    f.at(bx, 0.02, bz, () => {
      const wall2 = (w, h, x, z, ry) => f.at(x, 0, z, ry, () => { b(w, h, 0.05, [0xb06f38, 0xe0a860], 0, h / 2, 0); const n = Math.round(w / 0.14); const m = Math.round(h / 0.085); times(m, (j) => times(n, (i) => { if ((i + j) % 2) for (const s of both) if (s > 0 || j * h / m > 0.36) rect(-w / 2 + (i + 0.5) * w / n, (j + 0.5) * h / m, s * 0.038, w / n * 0.96, h / m * 0.7, [0xe0a860, 0xffd99a]) })) })
      wall2(1.12, 0.5, 0, 0.88, 0); wall2(1.12, 0.86, 0, -0.88, 0); wall2(1.74, 0.5, -0.56, 0, -q); wall2(1.74, 0.5, 0.56, 0, q)
      for (const s of both) { rod([s * 0.56, 0.52, -0.86], [s * 0.56, 0.52, 0.88], 0.045, 0x8a4a2e, 8); for (const z of both) { oval(s * 0.56, z > 0 ? 0.52 : 0.88, z * 0.88, 0.06, 0.06, 0.06, 0x8a4a2e, 0, 8, 6); rod([s * 0.56, 0, z * 0.88], [s * 0.56, z > 0 ? 0.52 : 0.88, z * 0.88], 0.04, 0x8a4a2e, 8) } } rod([-0.56, 0.52, 0.88], [0.56, 0.52, 0.88], 0.045, 0x8a4a2e, 8); rod([-0.56, 0.88, -0.88], [0.56, 0.88, -0.88], 0.045, 0x8a4a2e, 8)
      pad(1.05, 0.2, 1.68, 0.06, 0xfff6e6, 0, 0.38, 0); for (const [x, c] of [[-0.24, 0xffc4d8], [0.26, sun]]) pillow(x, 0.465, -0.6, 0.46, 0.3, white, c); pad(1.08, 0.055, 1.1, 0.024, [0x6f8be8, 0x9fc4ff], 0, 0.478, 0.28); pad(1.08, 0.06, 0.16, 0.024, white, 0, 0.484, -0.32); times(12, (k) => f.turn(-0.42 + (k % 4) * 0.28, 0.522, -0.1 + Math.floor(k / 4) * 0.32 + (k % 2) * 0.1, -q, 0, 0, () => k % 3 ? spark(0, 0, 0, 0.055, k % 2 ? white : sun, 5) : haze(0, -0.03, 0, 0.1, white))) // stars and clouds on the quilt
      pad(0.24, 0.12, 0.24, 0.05, 0xff9fb8, 0.36, 0.53, -0.38)
      for (const [x, z] of [[-0.62, 0.45], [-0.62, -0.35], [-0.3, 0.95], [0.3, 0.95]]) { oval(x, 0.26, z, 0.055, 0.1, 0.055, 0xd9b98a); cyl(x, 0.365, z, 0.03, 0.04, ruby, 8, 0.02); rod([x, 0.37, z], [x * 0.93, 0.52, z * 0.95], 0.007, wood, 4) } // sandbags
      for (const [u, v] of post) { rod([u * 1.12, 0.52, v * 1.07], [u * 0.55, 1.86, v * 0.36], 0.013, 0xd9b36a, 5) } ring(0.42, 0.022, gold, 0, 1.84, 0, q)
      // the balloon: twelve gores, a skirt, a girdle of stars
      const shape = [[0.3, 1.88], [0.46, 2.02], [0.7, 2.22], [0.88, 2.45], [0.93, 2.68], [0.82, 2.9], [0.55, 3.05], [0.12, 3.11]]; times(12, (k) => f.add(new THREE.LatheGeometry(shape.map(([r, y]) => new THREE.Vector2(r, y)), 2, k * q / 3, q / 3), [0xff5f7d, 0xfff0d8, 0xffb83c, 0xfff0d8][k % 4])); f.add(new THREE.CylinderGeometry(0.3, 0.36, 0.09, 24, 1, true), ruby, 0, 1.845, 0)
      times(12, (k) => { const a = (k + 0.5) * q / 3; f.at(Math.sin(a) * 0.945, 2.62, Math.cos(a) * 0.945, a, () => spark(0, 0, 0.012, 0.075, k % 2 ? gold : ruby, 5)) }); times(12, (k) => { const a = k * q / 3; const e = a + q / 3; const p = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r]; rod(p(a, 0.76, 2.24), p((a + e) / 2, 0.83, 2.16), 0.012, gold); rod(p((a + e) / 2, 0.83, 2.16), p(e, 0.76, 2.24), 0.012, gold) })
      cyl(0, 1.72, 0, 0.07, 0.1, gold, 12, 0.09); glow(() => { oval(0, 1.83, 0, 0.055, 0.11, 0.055, 0xffb84a); oval(0, 1.81, 0, 0.03, 0.07, 0.03, 0xfff6d0) }); for (const s of both) rod([0, 1.72, 0], [s * 0.42, 1.84, 0], 0.01, gold, 5)
      times(9, (k) => { const u = -0.5 + k * 0.125; const y = 1.42 - 0.12 * Math.sin((k + 0.5) / 9 * 2 * q); art(u, y, -0.62, [ruby, sun, aqua, 0xff9fb8][k % 4], [[-0.05, 0], [0.05, 0], [0, -0.11]]) }); f.tube(times(6, (i) => [-0.54 + i * 0.216, 1.43 - 0.12 * Math.sin(i / 5 * 2 * q), -0.625]), 0.006, wood)
    })
    cloud(2.82, 0.2, -1.5, 0.4, puff, 0.4)
    // the sofa: a cloud
    f.at(0.9, 0, 1.6, 2 * q, () => {
      pad(1.62, 0.22, 0.6, 0.1, [0xd9ccf6, 0xf6f0ff], 0, 0.17, 0.02); for (const s of both) pad(0.74, 0.2, 0.52, 0.09, [0xf0e6ff, white], s * 0.375, 0.35, 0.07)
      for (const [x, y, r] of [[-0.62, 0.62, 0.24], [-0.26, 0.74, 0.28], [0.14, 0.78, 0.3], [0.52, 0.68, 0.26], [0.78, 0.52, 0.19], [-0.82, 0.5, 0.18]]) oval(x, y, -0.19, r, r * 0.95, 0.15, puff, 0, 12, 8); for (const s of both) { oval(s * 0.82, 0.38, 0.06, 0.14, 0.2, 0.27, puff, 0, 10, 8); oval(s * 0.82, 0.15, 0.2, 0.13, 0.13, 0.14, blush, 0, 9, 7) } times(5, (k) => oval(-0.6 + k * 0.3, 0.12, 0.29, 0.17, 0.11, 0.07, k % 2 ? blush : puff, 0, 9, 6))
      f.turn(-0.52, 0.55, 0.04, -0.3, 0.3, 0, () => { f.plate(times(10, (i) => { const a = i * q / 2.5 + q; const r = i % 2 ? 0.1 : 0.17; return [Math.cos(a) * r, Math.sin(a) * r] }), 0.06, [gold, sun], 0, 0, 0, 0, 0, 0, 0.03) }); f.turn(0.5, 0.55, 0.02, -0.3, -0.2, 0, () => pad(0.27, 0.24, 0.1, 0.045, [0x7d8fe6, 0xa9c0ff], 0, 0, 0)); pad(0.36, 0.02, 0.5, 0.01, 0xff9fb8, 0.1, 0.462, 0.07); pad(0.36, 0.26, 0.02, 0.01, 0xff9fb8, 0.1, 0.34, 0.335) // cushions, a throw
    })
    glow(() => f.at(0.9, 1.68, 1.89, 2 * q, () => { plate([...round(0.24, 0.24, 12, q * 0.7, 2.6 * q), ...round(0.2, 0.2, 10, q * 3.15, -2.3 * q).map(([u, v]) => [u + 0.09, v + 0.03])], 0.04, sun, 0, 0, 0) })) // the moon over it
    f.at(0.9, 1.68, 1.9, 2 * q, () => { spark(0.32, 0.14, 0, 0.08, white, 5); spark(0.44, -0.05, 0, 0.05, sun, 5); spark(-0.36, -0.08, 0, 0.06, white, 5) })
    // the moon table: cocoa, a book
    f.at(-0.4, 0.02, 1.6, () => { cyl(0, 0.015, 0, 0.13, 0.03, gold, 16); cyl(0, 0.22, 0, 0.025, 0.4, gold, 10); cyl(0, 0.43, 0, 0.2, 0.035, [0xf0d890, 0xfff3c0], 24); ring(0.2, 0.012, gold, 0, 0.43, 0, q); cup(0.05, 0.448, -0.07, 0xff9fb8, 0x6d3722); for (const [u, v] of [[0.04, -0.075], [0.062, -0.06]]) oval(u, 0.533, v, 0.012, 0.01, 0.012, white, 0, 6, 4); f.at(-0.07, 0.455, 0.07, 0.4, () => { b(0.15, 0.022, 0.11, navy, 0, 0.004, 0); b(0.14, 0.014, 0.115, white, 0.006, 0.004, 0); f.turn(0, 0.03, 0, -q, 0, 0, () => spark(0, 0, 0, 0.035, sun, 5)) }) })
    // the gramophone on its chest of records
    f.at(2.45, 0.02, 1.5, -2.5, () => {
      b(0.5, 0.5, 0.42, [0x6b3a28, 0x96553a], 0, 0.27, 0); b(0.54, 0.03, 0.46, gold, 0, 0.53, 0); b(0.52, 0.04, 0.44, wood, 0, 0.03, 0); f.at(0, 0.28, 0.212, () => { frame(0, 0, 0.012, 0.46, 0.42, 0.025, 0.02, gold); b(0.41, 0.37, 0.012, 0x3d2018, 0, 0, 0.004); times(12, (k) => b(0.018, 0.31 - k % 3 * 0.02, 0.014, [ruby, sun, 0x5fb8e8, milk, 0x74d6b2][k % 5], -0.17 + k * 0.031, -0.02 - k % 3 * 0.01, 0.02)) })
      b(0.34, 0.1, 0.32, [0x8a4a2e, 0xb87045], 0, 0.6, 0); b(0.36, 0.018, 0.34, gold, 0, 0.555, 0); cyl(0, 0.658, 0.0, 0.145, 0.014, 0x1b1a2a, 26); cyl(0, 0.668, 0, 0.05, 0.014, 0xd8334a, 16); ring(0.1, 0.003, 0x55557a, 0, 0.667, 0, q); ring(0.125, 0.003, 0x55557a, 0, 0.667, 0, q); cyl(0, 0.68, 0, 0.007, 0.03, gold, 6)
      rod([0.17, 0.6, 0.05], [0.25, 0.6, 0.05], 0.009, gold); rod([0.25, 0.6, 0.05], [0.25, 0.53 + 0.03, 0.05], 0.009, gold); oval(0.25, 0.565, 0.07, 0.016, 0.016, 0.026, wood)
      f.tube([[-0.12, 0.65, -0.14], [-0.13, 0.86, -0.17], [-0.06, 0.98, -0.12], [0, 1.0, -0.02]], 0.026, gold, 0.036); f.tube([[-0.12, 0.72, -0.13], [-0.08, 0.72, -0.04], [-0.05, 0.69, 0.04]], 0.013, gold); f.turn(0, 1.02, 0.02, q - 0.35, 0, 0, () => { lathe([[0.036, -0.05], [0.055, 0.05], [0.1, 0.15], [0.19, 0.23], [0.27, 0.26]], [0xd9902f, 0xffe28a], 0, 0, 0); times(10, (k) => { const a = k * q / 2.5; f.at(Math.cos(a) * 0.262, 0.26, Math.sin(a) * 0.262, () => oval(0, 0, 0, 0.075, 0.012, 0.075, 0xffd36a, 0, 8, 4)) }) })
    })
    f.at(1.99, 1.2, 1.918, 2 * q, () => { for (const [u, c] of [[0, ruby], [-0.34, 0x4a55b8]]) { b(0.27, 0.27, 0.02, c, u, 0.4, 0.012); circle(u, 0.4, 0.036, 0.1, 0.1, 0x1b1a2a, 20); circle(u, 0.4, 0.05, 0.035, 0.035, sun, 12); frame(u, 0.4, 0.024, 0.31, 0.31, 0.02, 0.03, gold) } })
    // the round tub, full to the brim
    f.at(-2.2, 0.02, -1.6, () => {
      lathe([[0.001, 0.05], [0.46, 0.05], [0.53, 0.12], [0.57, 0.3], [0.58, 0.5], [0.6, 0.55], [0.57, 0.575], [0.53, 0.55], [0.52, 0.42]], [0xff8fb0, 0xfff3f6], 0, 0, 0); ring(0.585, 0.022, gold, 0, 0.52, 0, q); times(4, (k) => { const a = k * q + 0.78; oval(Math.cos(a) * 0.45, 0.04, Math.sin(a) * 0.45, 0.065, 0.055, 0.065, gold) }); times(8, (k) => { const a = k * q / 2; f.at(Math.sin(a) * 0.572, 0.3, Math.cos(a) * 0.572, a, () => { spark(0, 0, 0.016, 0.07, k % 2 ? gold : white, 5) }) })
      cyl(0, 0.44, 0, 0.525, 0.02, 0xc4ecff, 30); times(21, (k) => { const a = k * 2.4; const d = 0.09 + 0.41 * Math.sqrt((k + 0.5) / 21); const x = Math.cos(a) * d; const z = Math.sin(a) * d; const you = Math.hypot(x - 0.1, z - 0.24) < 0.24; const r = you ? 0.05 : 0.08 + k % 4 * 0.013; oval(x, you ? 0.455 : 0.47 + k % 3 * 0.016, z, r, r * 0.85, r, k % 4 ? [0xe4f3ff, white] : [0xf6d8ff, white], 0, 8, 6) })
      f.as('glass', () => times(6, (k) => oval(-0.2 + k * 0.15, 0.75 + (k * 0.618 % 1) * 0.55, -0.32 + k % 3 * 0.12, 0.03 + k % 3 * 0.012, 0.03 + k % 3 * 0.012, 0.03 + k % 3 * 0.012, 0xffffff, 0, 10, 8))) // bubbles
      const duck = (x, y, z, s, a) => f.at(x, y, z, a, s, () => { oval(0, 0.05, 0, 0.075, 0.055, 0.1, 0xffd23c, 0, 10, 7); oval(0, 0.135, 0.045, 0.052, 0.052, 0.052, 0xffdc55, 0, 10, 7); oval(0, 0.125, 0.105, 0.028, 0.012, 0.028, 0xff8a2c, 0, 7, 4); for (const u of both) { oval(u * 0.026, 0.15, 0.084, 0.009, 0.012, 0.007, 0x1b1420, 0, 6, 4); oval(u * 0.07, 0.06, -0.01, 0.018, 0.034, 0.06, 0xf6bc2c, 0, 7, 5) } f.turn(0, 0.075, -0.1, 0.7, 0, 0, () => oval(0, 0, 0, 0.03, 0.02, 0.045, 0xffd23c, 0, 6, 4)); for (const [u, v] of [[0, 0], [0.02, -0.02]]) oval(u, 0.19 + v, 0.04, 0.026, 0.018, 0.026, white, 0, 6, 5) })
      duck(0.24, 0.5, -0.14, 1, 0.9); duck(-0.06, 0.51, -0.3, 0.8, 0.3); duck(-0.32, 0.5, -0.04, 0.65, 1.4)
      f.tube([[-0.72, 0, -0.16], [-0.72, 0.8, -0.16], [-0.66, 0.95, -0.14], [-0.5, 0.94, -0.12], [-0.44, 0.84, -0.11]], 0.026, gold); for (const s of both) { rod([-0.72, 0.55, -0.16], [-0.72, 0.62, -0.16 + s * 0.13], 0.014, gold); oval(-0.72, 0.63, -0.16 + s * 0.14, 0.03, 0.03, 0.03, s < 0 ? 0x5fb8e8 : 0xff5f7d) } // the tap
    })
    f.at(-2.87, 0.02, -2.18, q, () => { times(2, (k) => b(0.52, 0.025, 0.2, milk, 0, 0.45 + k * 0.42, 0.0)); for (const s of both) b(0.025, 0.95, 0.2, gold, s * 0.26, 0.475, 0); times(4, (k) => { rodTowel(-0.14 + (k % 3) * 0.13, 0.515 + (k > 2 ? 0.095 : 0), [0xff9fb8, white, 0x9fc4ff, sun][k]) }); times(4, (k) => { cyl(-0.18 + k * 0.11, 0.945, 0.0, 0.032, 0.12 + k % 2 * 0.04, [0x74d6b2, 0xff9fb8, 0x8f86dc, 0xffb83c][k], 10, 0.028); cyl(-0.18 + k * 0.11, 1.02 + k % 2 * 0.02, 0.0, 0.015, 0.035, gold, 8) }); times(2, (k) => b(0.46, 0.1, 0.17, [0xffe4ec, 0xfff3d8][k], 0, 0.08 + k * 0.11, 0)) })
    function rodTowel (x, y, c) { rod([x, y, -0.085], [x, y, 0.09], 0.055, c, 12); circle(x, y, 0.104, 0.03, 0.03, white, 10); circle(x, y, 0.118, 0.014, 0.014, c, 8) } // towels, rolled; bottles; towels, folded
    f.at(-2.95, 1.55, -1.45, q, () => { ring(0.25, 0.025, gold, 0, 0, 0.04); circle(0, 0, 0.034, 0.25, 0.25, [0xcfe6ee, 0xf6fdff], 28); for (const [u, w] of [[-0.07, 0.03], [0.03, 0.014]]) art(u, 0, 0.048, white, [[-0.08 - w, -0.14], [-0.08 + w, -0.14], [0.08 + w, 0.14], [0.08 - w, 0.14]]); for (const s of both) f.at(s * 0.4, 0, 0.03, () => { rod([0, -0.1, 0], [0, -0.1, 0.08], 0.01, gold); glow(() => oval(0, 0, 0.08, 0.055, 0.075, 0.05, 0xfff3c0, 0, 10, 8)); cyl(0, -0.08, 0.08, 0.04, 0.03, gold, 10) }) })
    f.at(-1.42, 0.038, -1.1, 0.5, () => f.turn(0, 0.012, 0, -q, 0, 0, () => { art(0, 0, 0, 0xffc4d8, soft(0.62, 0.42, 0.16)); art(0, 0, 0.012, 0xfff0f6, soft(0.54, 0.34, 0.13)); haze(0, -0.06, 0.024, 0.16, 0xffc4d8) })); slippers(-1.32, 0.064, -1.08, 2.2, 0x8f86dc)
    // the way in from the lift: an arch of clouds, the name of the room
    for (const z of [0.27, 1.82]) { cyl(-1.05, 0.06, z, 0.1, 0.08, gold, 14); cyl(-1.05, 1.0, z, 0.045, 1.9, [0xf6e0ff, white], 12); times(6, (k) => f.at(-1.05, 0.3 + k * 0.28, z, k * 1.1, () => spark(0, 0, 0.056, 0.05, k % 2 ? gold : 0xff9fb8, 5))); cyl(-1.05, 1.92, z, 0.075, 0.05, gold, 14) }
    times(8, (k) => { const u = k / 7; oval(-1.05, 2.08 + 0.13 * Math.sin(u * 2 * q), 0.22 + u * 1.65, 0.12 + k % 2 * 0.03, 0.12, 0.17, k % 3 ? puff : blush, 0, 10, 8) }); for (const s of both) f.at(-1.05 + s * 0.17, 2.1, 1.045, s * q, () => { b(0.86, 0.19, 0.03, gold, 0, 0, 0.01); f.sign({ at: [0, 0, 0.038], w: 0.81, h: 0.145, t: '301 雲の上', bg: '#4a55b8', fg: '#fff3c0', dots: 190 }) })
    f.turn(0.95, 0.05, 0.45, -q, 0, 0, () => { circle(0, 0, 0, 0.72, 0.5, milk); circle(0, 0, 0.012, 0.67, 0.45, 0x9fb0f4); circle(-0.28, 0.02, 0.024, 0.2, 0.2, sun, 18); circle(-0.2, 0.08, 0.036, 0.18, 0.18, 0x9fb0f4, 18); haze(0.22, -0.14, 0.024, 0.28, white); spark(0.12, 0.2, 0.024, 0.08, white, 5); spark(0.42, 0.14, 0.024, 0.05, sun, 5) }) // a round rug
    f.at(-1.52, 0.038, 0.95, () => f.turn(0, 0.012, 0, -q, 0, 0, () => { art(0, 0, 0, gold, soft(0.66, 0.86, 0.12)); art(0, 0, 0.012, 0x7d8fe6, soft(0.6, 0.8, 0.1)); haze(0, -0.1, 0.024, 0.22, white); spark(0.14, 0.24, 0.024, 0.07, sun, 5); spark(-0.16, 0.2, 0.024, 0.05, sun, 5) }))
    for (const [x, y, z, s] of [[-2.55, 0.22, 1.7, 0.44]]) cloud(x, y, z, s, puff, 0.6); f.at(-2.55, 1.05, 1.86, 2 * q, () => { frame(0, 0.25, 0.012, 0.5, 0.4, 0.03, 0.03, gold); rect(0, 0.25, 0.012, 0.46, 0.36, 0x8fd0f0); haze(0, 0.16, 0.026, 0.17, white); circle(0.12, 0.35, 0.026, 0.04, 0.04, sun, 14) })
  }

  // Everything, the lift on the ground floor included.
  function build (f) {
    lift(f, 0, 0.1, 2.5)
    f.at(0, FLOORS[0], 0, () => {
      f.box(6, 0.07, 4.5, wood, 0, -0.045, -0.3); f.box(6, FLOORS[1] - FLOORS[0] - HIGH - 0.08, 4.5, wood, 0, HIGH + 0.05, -0.3)
      const c = 0xb98a78; f.box(1.02, HIGH, 0.06, c, -2.49, HIGH / 2, 0.45); f.box(0.94, HIGH, 0.06, c, -0.59, HIGH / 2, 0.45); f.box(0.31, HIGH, 0.06, c, 0.975, HIGH / 2, 0.45); f.box(0.91, HIGH, 0.06, c, 2.525, HIGH / 2, 0.45); for (const x of [-1, 1]) f.box(0.06, HIGH, 2.95, c, x, HIGH / 2, -1.075); for (const [a, e] of DOORS) f.box(e - a, HIGH - TOP, 0.06, c, (a + e) / 2, (HIGH + TOP) / 2, 0.45)
      corridor(f); sleeper(f); sweets(f); tree(f)
    })
    lift(f, 1, FLOORS[0], HIGH)
    f.at(0, FLOORS[1], 0, () => suite(f))
    lift(f, 2, FLOORS[1], HIGH)
  }
  return { build, SOLID, SEATS, USES, LIFT, FLOORS }
})()
if (typeof module !== 'undefined') module.exports = HotelUp; else window.HotelUp = HotelUp
