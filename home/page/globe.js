// The little globe in the corner: a clear blue ball for the planet you are on. It rolls under you
// as you walk: you are the pin, always in the middle, ahead is up. On it: the whale bus, the tabby
// bus and the nearest train of Tokyo where they are just now, a few places worth finding, and her while she is on the same planet. M puts it away.
/* global Walk, Tabby, Train */
'use strict'
const Globe = (() => {
  let R = 58 // points: half of its width, for the planet you are on
  // [name, x, z], counted like the scenes' own things; true: from the furthest point. The ones worth knowing first come
  // first: where names would lie on top of each other the later one stays a dot. home/nearby.js tells her by them where she is.
  const Sites = typeof module !== 'undefined' ? require('./tokyo_sites') : window.Sites; const M = typeof module !== 'undefined' ? require('./tokyo_map') : window.TokyoMap; const at = (name, place) => [name, ...Sites.at(place).slice(0, 2)]
  const MARKS = {
    home: [['小屋', 8.5, -5.5], ['灯塔', -12.5, -9.5], ['栈桥', 2.5, 18], ['花树秋千', -3.5, -5.6], ['沙滩', -8.5, 13.5], ['望远镜', -11, -6.5], ['旧巴士站', 36.8, 9.7]],
    prince: [['玫瑰', 0, -0.6], ['飞机', 13.4, 12.6], ['小王子的椅子', 3.8, 1.6], ['数星星的老板', 8, 4], ['国王的宝座', 0, 30.4]],
    sponge: [['菠萝屋', 9, -6], ['汉堡店', 11, 11.4], ['章鱼哥家', 0, -7.2], ['派大星家', -9.5, -5.6], ['冰淇淋车', 8.4, 17.9], ['海之霸', -11.5, 10.8], ['市政厅', 0, 9.4, true], ['花生派对船', 7.6, 5.9, true], ['珊瑚礁影院', -7.4, 6.6, true], ['超市', -4, -3.6, true], ['驾校', -15, 7.6, true], ['手套乐园', -16.6, -2.4, true]],
    wars: [['集市', 5, -5], ['酒馆', -8, 0.5], ['篝火', 0, 0]],
    tokyo: [at('我的家', 'flat'), at('毛利事务所', 'office'), ['涩谷路口', ...Sites.spot('shibuya', 0, -1).slice(0, 2)], at('城堡酒店', 'hotel'), at('雷门', 'gate'), ['歌舞伎町', ...Sites.spot('shinjuku', 0, -2).slice(0, 2)], at('晴空塔', 'skytree'), at('东京塔', 'tower'), at('东京站', 'capital'), at('摩天轮', 'wheel'), at('花火大会', 'hanabi'), at('银座公园', 'park'), at('SHIBUYA SKY', 'sky'), at('塔楼公寓', 'mansion'), at('东京大学', 'yasuda'), at('地下小剧场', 'live'), at('地下酒吧', 'bar'), at('地下食品街', 'food'), at('应季广场', 'feast'), at('御朱印所', 'goshuin'), at('交番', 'koban'), at('深夜大卖场', 'tanuki'), at('虎之门之丘', 'toranomon'),
      ...M.WARDS.map((w, i) => [w.name + '站', ...Sites.station(i).slice(0, 2)]),
      ['秋叶原电器街', ...Sites.spot('akihabara', 0, -4).slice(0, 2)], at('浅草寺', 'pagoda'), ['樱花公园', ...Sites.spot('ueno', -5.5, -2).slice(0, 2)], at('动物园', 'zoo'), at('八公像', 'dog'), ['竹下通', ...Sites.spot('harajuku', 4.6, -4).slice(0, 2)], at('明治神宫', 'shrine'), at('女仆咖啡厅', 'cafe'), at('稻荷神社', 'inari'), at('国技馆', 'sumo'), at('自由女神像', 'lady'), at('森大厦', 'hills'), at('猫咖', 'cats'), at('游戏中心', 'arcade'), at('卡拉OK', 'karaoke'), at('漫画店', 'manga'), at('古着店', 'clothes'), at('足汤', 'footbath'), at('唱片店', 'records'), at('拉面馆', 'ramen'), at('面包店', 'bakery'), at('弹珠厅', 'pachinko'), at('钱汤', 'sento'), at('居酒屋', 'izakaya'), at('模型店', 'models'), at('拍贴厅', 'purikura'), at('和果子店', 'wagashi'), at('便利店', 'konbini')],
    bamboo: [['道观', 0, -19], ['面馆', -4.1, -4.3], ['茶馆', 4.1, -4.3], ['武馆', 15.7, -7.75], ['包子铺', 4.05, 0.05], ['糖画摊', -3.35, 0.2], ['银杏广场', -0.8, 9.2], ['戏台', 12, 8.9, true]]
  }
  const G = { MARKS }
  // Its width goes with the planet: B-612, the smallest, has 116; by the root, or Tokyo, five times as wide, would fill the window.
  G.wide = (o) => Math.round(116 * Math.sqrt(o.r / 10))
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  // Where on the ball a mark is, seen from its middle.
  G.spot = (o, [, x, z, far]) => {
    const mid = o.key === 'home' ? [0, 0] : o.mid; if (!far) return Walk.way(o, mid[0] + x, mid[1] + z)
    const l = Math.hypot(x, z); const k = (Math.PI * o.r - l) / l; return Walk.way(o, o.mid[0] + x * k, o.mid[1] + z * k)
  }
  // How the ball lies before you: f(way) -> [to the right, up, towards you], each -1...1.
  G.view = (o, x, z, yaw) => {
    const up = Walk.way(o, x, z); const ahead = Walk.turned(up, [-Math.sin(yaw), 0, -Math.cos(yaw)]); const right = Walk.turned(up, [Math.cos(yaw), 0, -Math.sin(yaw)])
    return (v) => [dot(v, right), dot(v, ahead), dot(v, up)]
  }
  if (typeof document === 'undefined') return G

  const box = document.createElement('div'); box.id = 'globe'; document.body.appendChild(box)
  const add = (html, kind) => { const e = document.createElement('div'); e.className = kind; e.innerHTML = html; box.append(e); return e }
  const WHALE = '<svg viewBox="0 0 24 16"><path d="M2 8C2 3.6 6 2 10 2.4c4 .4 6 3 8.2 3.2.4-1.6 0-2.8-1.4-4 2 0 3 .8 3.6 1.8.8-.8 1.8-1.2 3.2-1-.4 2-1.4 3-2.8 3.6C20.4 11 16 14.4 10.4 14.4 5 14.4 2 12 2 8Z" fill="#4a9ae0" stroke="#17132a" stroke-width="1.3" stroke-linejoin="round"/><circle cx="6.2" cy="7.4" r="1" fill="#17132a"/></svg>'
  add('<svg viewBox="0 0 20 26"><path d="M10 24.6C5.6 18.6 2 14.2 2 9.6a8 8 0 0 1 16 0c0 4.6-3.6 9-8 15Z" fill="#ff5f7e" stroke="#17132a" stroke-width="1.7" stroke-linejoin="round"/><circle cx="10" cy="9.6" r="3" fill="#fff" stroke="#17132a" stroke-width="1.3"/></svg>', 'you'); const her = add('<img src="icon.png">', 'her')
  const CAT = '<svg viewBox="0 0 22 20"><path d="M3 2.2 7.6 5a10 10 0 0 1 6.8 0L19 2.2c1 3 1 5.400 .8 7.600C19.800 14.800 16 18 11 18s-8.800-3.200-8.800-8.200C2 7.600 2 5.200 3 2.200Z" fill="#ff9d3c" stroke="#17132a" stroke-width="1.5" stroke-linejoin="round"/><circle cx="7.6" cy="10.4" r="1.1" fill="#17132a"/><circle cx="14.4" cy="10.4" r="1.1" fill="#17132a"/></svg>'
  const RAIL = '<svg viewBox="0 0 20 22"><rect x="2.5" y="2" width="15" height="15" rx="4" fill="#8fc93a" stroke="#17132a" stroke-width="1.5"/><rect x="5" y="5" width="10" height="5.500" rx="1.200" fill="#fff" stroke="#17132a" stroke-width="1.1"/><circle cx="6.4" cy="13.700" r="1.200" fill="#17132a"/><circle cx="13.600" cy="13.700" r="1.200" fill="#17132a"/><path d="M6 17 4 20.500M14 17l2 3.500" stroke="#17132a" stroke-width="1.500" stroke-linecap="round"/></svg>'
  let shown = null; let marks = []; let hidden = false; let taken = []
  const named = (e) => (e.long = e.long || [...e.textContent].reduce((n, c) => n + (c > '\u2e80' ? 12 : 7.5), 0)) // how wide its name is
  // edge: from round the back it waits, paler, at the rim, so that one knows which way to go; the others are not seen from there.
  function pin (e, at, edge) {
    let [x, y, near] = at; if (edge && near < 0) { const l = Math.hypot(x, y) || 1; x /= l; y /= l }
    e.style.transform = `translate(${(x * R).toFixed(1)}px, ${(-y * R).toFixed(1)}px)`; e.style.opacity = near > 0 ? 1 : edge ? 0.55 : 0
    const half = named(e) / 2 + 2; const [a, b] = [x * R, -y * R + (y > 0 ? -11 : 11)] // the middle of its name, and no name on top of another
    const free = near > (edge ? -2 : 0.36) && taken.every((q) => Math.abs(q[0] - a) > q[2] + half || Math.abs(q[1] - b) > 13); e.classList.toggle('high', y > 0); e.classList.toggle('bare', !free); if (free) taken.push([a, b, half])
  }
  G.key = () => { hidden = !hidden }
  // o: the planet you are on, or null in the air; at: where she is, if she is on it too.
  G.tick = (o, x, z, yaw, at) => {
    box.style.opacity = o && !hidden ? 1 : 0; if (!o || hidden) return
    if (shown !== o.key) {
      shown = o.key; for (const m of marks) m.e.remove(); R = G.wide(o) / 2; box.style.width = box.style.height = R * 2 + 'px'
      marks = [{ e: add(WHALE + '<span>大肥鱼巴士</span>', 'whale'), v: Walk.way(o, o.stop[0], o.stop[2]), edge: true }, ...(o.key === 'tokyo' ? [{ e: add(CAT + '<span>橘猫巴士</span>', 'whale cat'), from: Tabby, edge: true }, { e: add(RAIL + '<span>电车</span>', 'whale cat'), from: Train, edge: true }] : []), ...MARKS[o.key].map((m) => ({ e: add(`<i></i><span>${m[0]}</span>`, 'mark'), v: G.spot(o, m) }))]
    }
    const see = G.view(o, x, z, yaw); taken = []; her.style.display = at ? '' : 'none'; if (at) pin(her, see(Walk.way(o, at.x, at.z)), true)
    for (const m of marks) if (m.from) { const c = m.from === Tabby ? Tabby.at(Date.now()) : Train.near(Date.now(), x - o.mid[0], z - o.mid[1]); m.v = Walk.way(o, o.mid[0] + c.x, o.mid[1] + c.z) }
    for (const m of marks) pin(m.e, see(m.v), m.edge)
  }
  return G
})()
if (typeof module !== 'undefined') module.exports = Globe; else window.Globe = Globe
