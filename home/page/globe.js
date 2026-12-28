// The little globe in the corner, drawn like a page of a comic (globe_art.js): it rolls under you as you walk; you are the
// pin, always in the middle, ahead is up. On it: the whale bus, the tabby bus and the nearest train where they are just
// now, the wards, where you are heading, and her while she is on the same planet. M makes it large, with a picture for every place (globe_signs.js): then it can be turned
// with the mouse, and a click on a place (or anywhere on the ground) shows the way there (guide.js). H puts it away.
// The residents who are out in Tokyo or Kyoto are on it with their faces (resident_faces.js), hopping while they walk; a click shows the way to them, and goes on showing it when they walk on.
/* global Residents, ResidentFaces, Guide, GlobeArt, GlobeFrame, GlobeSigns, Planet, Walk, Tabby, Train */
'use strict'
const Globe = (() => {
  let R = 58 // points: half of its width, for the planet you are on
  // [name, x, z], counted like the scenes' own things; true: from the furthest point. The ones worth knowing first come
  // first: where names would lie on top of each other the later one stays a dot. home/nearby.js tells her by them where she is.
  const Sites = typeof module !== 'undefined' ? require('./tokyo_sites') : window.Sites; const M = typeof module !== 'undefined' ? require('./tokyo_map') : window.TokyoMap; const Shuto = typeof module !== 'undefined' ? require('./shuto') : window.Shuto; const at = (name, place) => [name, ...Sites.at(place).slice(0, 2)]
  const MARKS = {
    home: [['小屋', 8.5, -5.5], ['灯塔', -12.5, -9.5], ['栈桥', 2.5, 18], ['花树秋千', -3.5, -5.6], ['沙滩', -8.5, 13.5], ['望远镜', -11, -6.5], ['旧巴士站', 36.8, 9.7]],
    prince: [['玫瑰', 0, -0.6], ['飞机', 13.4, 12.6], ['小王子的椅子', 3.8, 1.6], ['数星星的老板', 8, 4], ['国王的宝座', 0, 30.4]],
    sponge: [['菠萝屋', 9, -6], ['汉堡店', 11, 11.4], ['章鱼哥家', 0, -7.2], ['派大星家', -9.5, -5.6], ['冰淇淋车', 8.4, 17.9], ['海之霸', -11.5, 10.8], ['市政厅', 0, 9.4, true], ['花生派对船', 7.6, 5.9, true], ['珊瑚礁影院', -7.4, 6.6, true], ['超市', -4, -3.6, true], ['驾校', -15, 7.6, true], ['手套乐园', -16.6, -2.4, true]],
    wars: [['集市', 5, -5], ['酒馆', -8, 0.5], ['篝火', 0, 0]],
    tokyo: [at('我的家', 'flat'), at('毛利事务所', 'office'), ['涩谷路口', ...Sites.spot('shibuya', 0, -1).slice(0, 2)], at('城堡酒店', 'hotel'), at('雷门', 'gate'), ['歌舞伎町', ...Sites.spot('shinjuku', 0, -2).slice(0, 2)], at('晴空塔', 'skytree'), at('东京塔', 'tower'), ...Shuto.ramps.filter((r) => r.kind === 'on').map((r) => [r.name, ...r.where]), at('东京站', 'capital'), at('摩天轮', 'wheel'), at('花火大会', 'hanabi'), ['东京巨蛋', ...Sites.spot('akihabara', -7.6, 17.2).slice(0, 2)], at('银座公园', 'park'), at('SHIBUYA SKY', 'sky'), at('塔楼公寓', 'mansion'), at('东京大学', 'yasuda'), at('地下小剧场', 'live'), at('地下酒吧', 'bar'), at('地下食品街', 'food'), at('应季广场', 'feast'), at('御朱印所', 'goshuin'), at('交番', 'koban'), at('深夜大卖场', 'tanuki'), at('虎之门之丘', 'toranomon'),
      ...M.WARDS.map((w, i) => [w.name + '站', ...Sites.station(i).slice(0, 2)]),
      ['秋叶原电器街', ...Sites.spot('akihabara', 0, -4).slice(0, 2)], at('浅草寺', 'pagoda'), ['樱花公园', ...Sites.spot('ueno', -5.5, -2).slice(0, 2)], at('动物园', 'zoo'), ['高架下横丁', ...Sites.spot('ueno', -5.6, -19).slice(0, 2)], at('八公像', 'dog'), ['竹下通', ...Sites.spot('harajuku', 4.6, -4).slice(0, 2)], at('明治神宫', 'shrine'), at('女仆咖啡厅', 'cafe'), at('稻荷神社', 'inari'), at('国技馆', 'sumo'), at('自由女神像', 'lady'), at('森大厦', 'hills'), at('猫咖', 'cats'), at('游戏中心', 'arcade'), at('卡拉OK', 'karaoke'), at('漫画店', 'manga'), at('古着店', 'clothes'), at('足汤', 'footbath'), at('唱片店', 'records'), at('拉面馆', 'ramen'), at('面包店', 'bakery'), at('弹珠厅', 'pachinko'), at('钱汤', 'sento'), at('居酒屋', 'izakaya'), at('模型店', 'models'), at('拍贴厅', 'purikura'), at('和果子店', 'wagashi'), at('便利店', 'konbini')],
    bamboo: [['道观', 0, -19], ['面馆', -4.1, -4.3], ['茶馆', 4.1, -4.3], ['武馆', 15.7, -7.75], ['包子铺', 4.05, 0.05], ['糖画摊', -3.35, 0.2], ['银杏广场', -0.8, 9.2], ['戏台', 12, 8.9, true]],
    kyoto: (typeof module !== 'undefined' ? require('./kyoto_map') : window.KyotoMap).MARKS
  }
  const G = { MARKS }
  // Its width goes with the planet: B-612, the smallest, has 116; by the root, and never more than 180, for M shows all of it.
  G.wide = (o) => Math.min(180, Math.round(116 * Math.sqrt(o.r / 10)))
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

  const box = document.createElement('div'); box.id = 'globe'; document.body.appendChild(box); const paper = document.createElement('canvas'); box.append(paper); const ink = paper.getContext('2d'); GlobeFrame.hang(box, paper)
  const add = (html, kind) => { const e = document.createElement('div'); e.className = kind; e.innerHTML = html; box.append(e); return e }
  const A = GlobeArt.icons; add(A.pin, 'you'); const her = add('<img src="icon.png"><span>亚托莉</span>', 'her'); const goal = add(A.flag + '<span></span>', 'goal')
  let shown = null; let marks = []; let hidden = false; let taken = []; let seats = []; let big = false; let zoom = 1; let lay = null; let drawn = 0; let over = null; let now = null; let mouse = null
  const faces = {}; let after = null // of the residents, by their id; after: the one being looked for
  const face = (id) => { const e = add(`<b>${ResidentFaces.of(id)}${ResidentFaces.head(id)}<u class="dots small"><i></i><i></i><i></i></u></b><span></span>`, 'folk'); return { e, who: id, name: '', edge: false } }
  const people = (o) => {
    const out = window.Residents && Residents.about ? Residents.about(o) : []; for (const id in faces) if (!out.some((p) => p.id === id)) { faces[id].e.style.display = 'none'; faces[id].e.at = null }
    return out.map((p) => { const m = faces[p.id] = faces[p.id] || face(p.id); m.e.style.display = ''; m.e.className = m.e.className.replace(/ ?(talks|rides|walks|stays)/g, '') + ' ' + p.does; if (m.name !== p.name) { m.name = p.name; m.e.lastElementChild.textContent = p.name; m.e.long = 0 } m.at = p; m.v = Walk.way(o, p.x, p.z); return m })
  }
  // beside the large map: all of them, on whatever planet, and what they are at. A click leads to whoever is on this one
  const crew = add('', 'crew'); const rows = {}; crew.addEventListener('pointerdown', (e) => e.stopPropagation()); crew.addEventListener('pointerup', (e) => e.stopPropagation())
  const list = () => {
    for (const p of window.Residents && Residents.crew ? Residents.crew() : []) {
      const r = rows[p.id] || (rows[p.id] = (() => { const e = document.createElement('button'); e.innerHTML = `${ResidentFaces.head(p.id)}<b></b><em></em>`; crew.append(e); e.onclick = () => { const m = faces[p.id]; if (m && m.e.style.display !== 'none') lead(m) }; return { e } })())
      const s = (p.name || '还不认识') + p.told; if (r.s !== s) { r.s = s; r.e.children[1].textContent = p.name || '还不认识'; r.e.children[2].textContent = p.told }
      r.e.classList.toggle('far', !faces[p.id] || faces[p.id].e.style.display === 'none')
    }
  }
  const lead = (m) => { const [x, z] = Walk.flat(now.o, m.v); after = { who: m.who, x, z, t: performance.now() }; Guide.pick({ name: m.name, x, z, v: m.v }); G.open(false) }
  const small = (e) => !big && /whale|her|you|folk/.test(e.className) // without a name there
  const named = (e) => (e.long = e.long || [...e.textContent].reduce((n, c) => n + (c > '\u2e80' ? 14 : 8.5), 0)) // how wide its name is
  // edge: from round the back it waits, paler, at the rim, so that one knows which way to go; the others are not seen from there. quiet: only a dot in the small one.
  function pin (e, at, edge, quiet) {
    let [x, y, near] = at; const out = Math.hypot(x, y) * zoom > 1; if (edge && (near < 0 || out)) { const l = Math.hypot(x, y) || 1; x /= l * zoom; y /= l * zoom }
    x *= zoom; y *= zoom; const seen = near > 0.02 && !(out && !edge); e.style.transform = `translate(${(x * R).toFixed(1)}px, ${(-y * R).toFixed(1)}px) scale(${big ? 1.35 : 1})`; e.style.opacity = seen && !(edge && out) ? 1 : edge ? 0.75 : 0
    if (e.sign) { const room = seats.every((q) => Math.hypot(q[0] - x * R, q[1] + y * R) > (big ? 33 : 17)) && (!big || taken.every((q) => Math.abs(q[0] - x * R) > q[2] + 12 || Math.abs(q[1] + y * R) > 17)); e.classList.toggle('tiny', !room); if (room && seen) seats.push([x * R, -y * R]) } else if (/whale|you|goal|her|folk/.test(e.className) && (seen || edge)) { seats.push([x * R, -y * R]); if (big && seen && /folk/.test(e.className)) { seats.push([x * R, -y * R - 36]); taken.push([x * R, -y * R - 26, 28], [x * R, -y * R - 50, 28]) } } // a picture only where there is room, else a dot
    const gap = e.sign && !e.classList.contains('tiny') ? 21 : 11; const scale = big ? 1.35 : 1; const half = named(e) * scale / 2 + 2; const [a, b] = [x * R, -y * R + (e.className.startsWith('ward') ? 0 : y > 0 && !/folk/.test(e.className) ? -gap : gap) * scale] // the middle of its name, and no name on top of another
    const free = !quiet && !(small(e)) && (edge || (seen && near > (big ? 0.1 : 0.36))) && taken.every((q) => Math.abs(q[0] - a) > q[2] + half || Math.abs(q[1] - b) > 15 * scale) && (!big || seats.every((q) => Math.hypot(q[0] - x * R, q[1] + y * R) < 1 || Math.abs(q[0] - a) > half + 14 || Math.abs(q[1] - b) > 19)); e.classList.toggle('high', y > 0); e.classList.toggle('bare', !free); if (free) taken.push([a, b, half])
    e.at = seen || edge ? [x * R, -y * R] : null
  }
  const wide = () => { R = big ? Math.min(innerHeight * 0.43, innerWidth * 0.36, 430) : G.wide(shown) / 2; box.style.width = box.style.height = R * 2 + 'px'; const k = Math.min(2, devicePixelRatio || 1); paper.width = paper.height = Math.round(R * 2 * k); ink.setTransform(k, 0, 0, k, R * k, R * k); drawn = 0 }
  // The large one lies as you left it: three directions of the ball, to the right, up and towards you.
  const basis = (o, x, z, yaw) => { const up = Walk.way(o, x, z); return [Walk.turned(up, [Math.cos(yaw), 0, -Math.sin(yaw)]), Walk.turned(up, [-Math.sin(yaw), 0, -Math.cos(yaw)]), up] }
  function roll (dx, dy) { // by so many points of the screen: what you see goes to the left and down
    const turn = (i, j, a) => { const c = Math.cos(a); const s = Math.sin(a); const p = lay[i]; const q = lay[j]; lay[i] = p.map((v, k) => v * c + q[k] * s); lay[j] = q.map((v, k) => v * c - p[k] * s) }
    turn(0, 2, -dx / R / zoom); turn(1, 2, -dy / R / zoom); drawn = 0
  }
  const ball = (x, y) => { const a = x / R / zoom; const b = -y / R / zoom; const c = 1 - a * a - b * b; return c < 0 ? null : [0, 1, 2].map((k) => lay[0][k] * a + lay[1][k] * b + lay[2][k] * Math.sqrt(c)) }
  G.big = () => big
  G.open = (on = !big) => {
    if (on && (!now || hidden)) { if (!now) return; hidden = false } big = on; zoom = 1; G.hover(1e6, 0); mouse = null; spot = [0, 0]; ring.style.display = 'none'; document.body.classList.toggle('map', big); if (big) { lay = basis(now.o, now.x, now.z, now.yaw); if (document.pointerLockElement) document.exitPointerLock() } else { try { const l = document.querySelector('body > canvas').requestPointerLock(); if (l && l.catch) l.catch(() => {}) } catch {} } if (shown) wide()
  }
  G.zoom = (d) => { zoom = Math.max(1, Math.min(3.2, zoom * (d < 0 ? 1.18 : 1 / 1.18))); drawn = 0 }
  G.roll = roll
  // what lies under this point (from the middle of the map): a place with a name, else the bare ground
  G.under = (x, y) => { let best = null; let least = 17; for (const m of [...marks, ...Object.values(faces)]) if (m.e.at && (!m.from || m.name)) { const d = big && m.who ? Math.min(Math.hypot(m.e.at[0] - x, m.e.at[1] - 36 - y) * 0.6, Math.hypot(m.e.at[0] - x, m.e.at[1] - y)) : Math.hypot(m.e.at[0] - x, m.e.at[1] - y); if (d < least) { least = d; best = m } } return best }
  G.choose = (x, y) => {
    if (Math.hypot(x, y) > R) { G.open(false); return } const m = G.under(x, y); const v = m ? m.v : ball(x, y); if (!v) return
    if (Guide.goal && Math.hypot(goal.at ? goal.at[0] - x : 99, goal.at ? goal.at[1] - y : 99) < 15) { Guide.pick(null); return } // the flag again: never mind
    const [gx, gz] = Walk.flat(now.o, v); after = m && m.who ? { who: m.who, x: gx, z: gz, t: performance.now() } : null; Guide.pick({ name: m ? m.name : '', x: gx, z: gz, v }); G.open(false)
  }
  // for the pad: a ring on the map which the stick leads, and what lies in it
  const ring = document.createElement('div'); ring.className = 'ring'; box.append(ring); let spot = [0, 0]
  G.point = (dx, dy) => { let [x, y] = [spot[0] + dx, spot[1] + dy]; const l = Math.hypot(x, y); const most = R * 0.82; if (l > most) { const k = most / l; roll(x - x * k, -(y - y * k)); x *= k; y *= k } spot = [x, y]; ring.style.display = 'block'; ring.style.transform = `translate(${x}px, ${y}px)`; G.hover(x, y) }
  G.take = () => { if (ring.style.display === 'block') G.choose(...spot) }
  G.key = (code) => { if (code === 'KeyM') G.open(); else if (code === 'KeyH') { hidden = !hidden; if (hidden && big) G.open(false) } else if (code === 'Escape' && big) G.open(false); else return false; return true }
  const place = (e) => { const b = box.getBoundingClientRect(); return [e.clientX - b.left - R, e.clientY - b.top - R] }
  box.addEventListener('pointerdown', (e) => { if (!big) return; mouse = { x: e.clientX, y: e.clientY, far: 0 }; box.setPointerCapture(e.pointerId) })
  box.addEventListener('pointermove', (e) => { if (!big) return; if (mouse) { const [dx, dy] = [e.clientX - mouse.x, e.clientY - mouse.y]; mouse.far += Math.hypot(dx, dy); mouse.x = e.clientX; mouse.y = e.clientY; if (mouse.far > 4) roll(-dx, dy) } else G.hover(...place(e)) })
  box.addEventListener('pointerup', (e) => { const m = mouse; mouse = null; if (big && m && m.far <= 4) G.choose(...place(e)) })
  document.addEventListener('pointerdown', (e) => { if (big && !box.contains(e.target)) { e.stopPropagation(); G.open(false) } }, true)
  window.addEventListener('wheel', (e) => { if (big) e.stopImmediatePropagation() }, { capture: true, passive: true })
  G.hover = (x, y) => { const m = G.under(x, y); if (m !== over) { if (over) over.e.classList.remove('hot'); over = m; if (m) m.e.classList.add('hot') } box.style.cursor = m ? 'pointer' : '' }

  // o: the planet you are on, or null in the air; at: where she is, if she is on it too.
  let turn = 0
  G.tick = (o, x, z, yaw, at) => {
    if (!big && o && o === shown && !hidden && ++turn % 2) return // thirty times a second will do for the small one
    now = o ? { o, x, z, yaw } : null; if (!o && big) G.open(false); box.style.opacity = o && !hidden ? 1 : 0; if (!o || hidden) return
    if (shown !== o) {
      shown = o; for (const m of marks) m.e.remove(); wide()
      const few = o.key === 'tokyo' ? 1 : 3; const mark = (m, i) => { const sign = GlobeSigns.of(o.key, m[0]); const e = add(`${sign}<i></i><span>${m[0]}</span>`, (i < few ? 'mark' : 'mark quiet') + (sign ? ' signed' : '')); e.sign = !!sign; return { e, v: G.spot(o, m), name: m[0], quiet: i > 0 } } // the small one shows a few and names only the first
      const wards = o.key === 'tokyo' ? M.WARDS.map((w, i) => ({ e: add(`<span>${w.name}</span>`, 'ward'), v: M.way(i, 0, 3), name: w.name })) : []
      marks = [{ e: add(A.whale + '<span>大肥鱼巴士</span>', 'whale'), v: Walk.way(o, o.stop[0], o.stop[2]), edge: true, name: '大肥鱼巴士站' }, ...(o.key === 'tokyo' ? [{ e: add(A.car + '<span>我的车</span>', 'whale cat'), from: Car, edge: true, name: '我的车' }, { e: add(A.cat + '<span>橘猫巴士</span>', 'whale cat'), from: Tabby, edge: true }, { e: add(A.train + '<span>电车</span>', 'whale cat'), from: Train, edge: true }] : []), ...wards, ...MARKS[o.key].map(mark)]
    }
    const lies = big ? lay : basis(o, x, z, yaw); const see = (v) => lies.map((q) => dot(q, v)); taken = []; seats = []
    const you = see(Walk.way(o, x, z)); pin(box.querySelector('.you'), you, true); her.style.display = at ? '' : 'none'; if (at) pin(her, see(Walk.way(o, at.x, at.z)), true)
    const to = Guide.goal; goal.style.display = to ? '' : 'none'; if (to) { const l = goal.lastElementChild; const t = to.long === undefined ? to.name : `${to.name} ${to.long}米`.trim(); if (l.textContent !== t) { l.textContent = t; goal.long = 0 } pin(goal, see(Walk.way(o, to.x, to.z)), true) }
    for (const m of marks) if (m.from) { const c = m.from === Car ? Car.mark() : m.from === Tabby ? Tabby.at(Date.now()) : Train.near(Date.now(), x - o.mid[0], z - o.mid[1]); m.v = Walk.way(o, o.mid[0] + c.x, o.mid[1] + c.z) }
    const folk = people(o); if (big && !(turn++ % 15)) list(); const stood = [];
    for (const m of folk) { // people first: names of places give way to them; those of one house stand side by side
      const at = see(m.v); const wide = big ? 40 : 15; const l = Math.hypot(at[0], at[1]) || 1; if (at[2] < 0 || l * zoom > 1) { at[0] /= l * zoom; at[1] /= l * zoom; at[2] = -1 } let x = at[0]
      for (let n = 0; n < 8 && stood.some((q) => Math.abs(q[0] - x) * R * zoom < wide - 1 && Math.abs(q[1] - at[1]) * R * zoom < wide - 1); n++) x += wide / R / zoom
      pin(m.e, at, true); if (x !== at[0]) m.e.style.transform += ` translate(${((x - at[0]) * R * zoom / (big ? 1.35 : 1)).toFixed(1)}px, 0)`; stood.push([x, at[1]])
    }
    for (const m of marks) pin(m.e, see(m.v), m.edge, m.quiet && !big)
    if (after) { const p = folk.find((q) => q.who === after.who); const late = performance.now(); if (!Guide.goal && late - after.t > 3000) after = null; else if (p && late - after.t > 4000 && Math.hypot(p.at.x - after.x, p.at.z - after.z) > 9) { after = { who: after.who, x: p.at.x, z: p.at.z, t: late }; Guide.pick({ name: p.name, x: p.at.x, z: p.at.z, v: p.v }) } }
    const t = performance.now(); if (t - drawn < (big ? 30 : 90)) return; drawn = t
    const face = see(Walk.turned(Walk.way(o, x, z), [-Math.sin(yaw), 0, -Math.cos(yaw)])); GlobeArt.draw(ink, { o, R, zoom, see, lies, big, you, ahead: Math.atan2(face[0], face[1]), line: Guide.road })
  }
  return G
})()
if (typeof module !== 'undefined') module.exports = Globe; else window.Globe = Globe
