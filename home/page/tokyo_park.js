// The open house in Ginza (drawn in tokyo_luxe.js, park): a frame of concrete with stairs up its sides, a work of art on every
// storey, trees and a coffee counter on the roof. Here is where one walks in it (walk.js asks), sits and does something.
'use strict'
const GinzaPark = (() => {
  const node = typeof module !== 'undefined'; const Walk = node ? require('./walk') : window.Walk; const Planet = node ? require('./planet') : window.Planet; const Sites = node ? require('./tokyo_sites') : window.Sites
  const { abs, hypot, max } = Math; const HIGH = 2.36; const LIFT = 0.05; const ME = 0.21; const EDGE = 1.56 // a storey; how far it stands above the ground; how wide one is; where the stairs begin
  const P = { HIGH }
  const o = () => Planet.get('tokyo'); const place = () => Sites.at('park')
  P.at = (n, [x, z, y = 0], yaw = 0) => Walk.on(o(), place(), [x, LIFT + n * HIGH + y, z], yaw)
  let axes = null
  const spot = (v) => { // right, front, and how much further out the ground of the house's own flat floor is there
    if (!axes) { const p = place(); const m = o().mid; const up = Walk.way(o(), m[0] + p[0], m[1] + p[1]); const to = (l) => { const q = Walk.on(o(), p, l); const w = Walk.way(o(), q.x, q.z); const d = w[0] * up[0] + w[1] * up[1] + w[2] * up[2]; const g = w.map((c, i) => c / d - up[i]); const s = hypot(...g); return g.map((c) => c / s) }; axes = { up, right: to([1, 0, 0]), front: to([0, 0, 1]) } }
    const dot = (a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2]; const d = dot(axes.up); return d < 0.9 ? [99, 99, 1] : [dot(axes.right) / d, dot(axes.front) / d, d]
  }
  const R = () => o().r + 1
  // on storey n at x, z: how high above the lowest floor. The stairs up are on one side, those down on the other, turn about.
  const side = (n) => n % 2 ? -1 : 1
  const rise = (n, x, z) => { if (abs(x) < 1.65 || abs(z) > EDGE) return n * HIGH; const s = side(n); return x * s > 0 ? (n < 3 ? n + 0.5 - z * s / 3.12 : n) * HIGH : (n - 0.5 - z * s / 3.12) * HIGH }
  const THINGS = [[0, 0.45, 0.5, 0.37], [0, -1.42, 1.2, 0.12], [-1.44, -1.42, 0.13, 0.13], [1.44, -1.42, 0.13, 0.13], [-1.44, 1.42, 0.13, 0.13], [1.44, 1.42, 0.13, 0.13]] // [x, z, half sizes]
  const ROOF = [[0, -0.45, 1.17, 0.37], [-0.89, -0.94, 0.6, 0.5], [0.89, -0.94, 0.6, 0.5]]
  const barred = (n, x, z) => {
    const [a, b] = [abs(x), abs(z)]; if (a > 3.19 - ME || b > 2.71 - ME) return true
    if ((n === 3 ? ROOF : THINGS).some(([p, q, u, w]) => hypot(max(0, abs(x - p) - u), max(0, abs(z - q) - w)) < ME)) return true
    const s = side(n); const well = n === 3 && x * s > 0 // no stairs up from the roof: a hole with a rail round it
    if (b < EDGE + ME && a > 1.59 - ME && a < 1.72 + ME) return b < EDGE || z * s < 0 || well // the rails between floor and stairs, and round their ends
    if (a >= 1.72 + ME && b < EDGE + ME) return well || z * s < -EDGE + ME // one gets on at one end only
    return false
  }
  for (const n of [3, 2, 1]) {
    const near = (v) => { const [x, z, d] = spot(v); const l = (R() + LIFT + n * HIGH) / d; return [x * l * d, z * l * d, d] } // straight up from the ball's middle
    Walk.roofs.push({ key: 'tokyo', y: 64 + LIFT + n * HIGH, over: (v) => { const [x, z] = near(v); return abs(x) < 3.5 && abs(z) < 3 }, shut: (v) => { const [x, z] = near(v); return barred(n, x, z) ? 9 : 0 }, high: (v) => { const [x, z, d] = near(v); return (R() + LIFT + rise(n, x, z)) / d - R() + 64 } })
  }
  P.barred = barred; P.rise = rise

  const use = (n, x, z, say, does, pose, item, secs, ...told) => ({ n, x, z, say, does, pose, item, secs, told, from: 1.5 })
  const USES = [
    use(1, 0, 0.45, '看蓝色塔', '在银座公园二楼看叠起来的蓝色方块', 'think', '', 6, '每一层都转了一点点，像在跳慢舞。', '绕着走半圈，它又变成了另一座塔。'),
    use(2, 0, 0.45, '看铜鸟', '在银座公园三楼看一只铜做的鸟', 'peer', '', 6, '翅膀上映着整条街。', '说是鸟，也像刚折到一半的纸。'),
    use(3, 0.5, -0.45, '点手冲咖啡', '在银座公园的屋顶喝手冲咖啡', 'tea', 'cup', 8, '热水画了三个圈，豆子鼓起一个小包。', '风从楼缝里过来，咖啡凉得刚刚好。', '楼下的出租车小得像巧克力。'),
    use(3, -0.89, -0.94, '听树叶', '在银座公园屋顶的枫树下听风', 'think', '', 6, '这么高的地方，也住着一只瓢虫。', '叶子沙沙一响，街上的声音就远了。')
  ]
  P.uses = () => USES.map(({ n, x, z, ...u }) => { const p = P.at(n, [x, z]); const m = o().mid; return { ...u, at: [p.x - m[0], p.z - m[1]], y: p.y } })
  P.seats = () => [-0.45, 0.45].map((x) => { const p = P.at(0, [-2.44 + 0.02, 0.72 + x * 0.8, 0.18], -Math.PI / 2); const m = o().mid; return { say: '坐下歇会儿', does: '坐在银座公园一楼的石凳上', pose: 'sit', at: [p.x - m[0], p.y, p.z - m[1]], yaw: p.yaw } })
  return P
})()
if (typeof module !== 'undefined') module.exports = GinzaPark; else window.GinzaPark = GinzaPark
