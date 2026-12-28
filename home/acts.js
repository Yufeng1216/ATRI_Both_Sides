// What her hands and feet can do anywhere, a few verbs with a word for what is meant (after Mindcraft's commands: goToPlayer, consume,
// givePlayer...): walk to somebody or something, use a thing that stands about, pick it up, hand it over, put it down, make a gesture, wait.
// Each says what came of it, also when it did not work and what there is instead: that goes back to the model (../app/features/home.py).
// The things are those the residents live with (places.js); nobody keeps a list for her. `this` is the body (body.js).
const { Vec3 } = require('vec3')
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Motions = require('./page/motions')
const Bullet = require('./bullet_ride')
const Clock = require('./world_clock')
const { places } = require('./places')

// what can be in a hand (page/people.js): how it is called, the words that mean it, [whether one eats or drinks it]
const ITEMS = {
  fishing_rod: ['钓鱼竿', /鱼竿|钓竿/], iron_shovel: ['小铲子', /铲|木耙/], book: ['书', /书|漫画/], comb: ['梳子', /梳/], pen: ['笔', /笔/], brush: ['画笔', /画笔|毛笔|刷/], letter: ['纸片', /信|纸|明信片|卡片|票/],
  bottle: ['牛奶瓶', /瓶|牛奶/, true], can: ['饮料罐', /罐|饮料|水壶/, true], cup: ['杯子', /杯|茶|咖啡|拿铁|热饮/, true], noodles: ['面', /面(?!包)|拉面|乌冬|荞麦/, true], cake: ['点心', /蛋糕|点心|甜点/, true], shell: ['贝壳', /贝壳/], wand: ['泡泡棒', /泡泡|魔杖/],
  dress: ['衣服', /衣服|裙/], flowers: ['花', /花束|鲜花|花(?!火|生|园)/], carrot: ['胡萝卜', /萝卜/, true], whale: ['鲸鱼玩偶', /玩偶|鲸鱼|公仔/], net: ['捞网', /网/], saber: ['光剑', /光剑|剑/], burger: ['汉堡', /汉堡|炸/, true], taiyaki: ['鲷鱼烧', /鲷鱼烧/, true],
  popcorn: ['爆米花', /爆米花/, true], crepe: ['可丽饼', /可丽饼/, true], floss: ['棉花糖', /棉花糖/, true], capsule: ['扭蛋', /扭蛋/], nuts: ['坚果', /坚果|花生/, true], soda: ['汽水', /汽水|可乐|弹珠/, true], yakitori: ['烤串', /烤串|串/, true], sushi: ['寿司', /寿司|便当/, true],
  parfait: ['圣代', /圣代|芭菲/, true], baozi: ['包子', /包子|面包|煎饺/, true], sugar: ['糖画', /糖画|糖/, true], melon: ['西瓜', /瓜/, true], teaser: ['逗猫棒', /逗猫/], cone: ['冰淇淋', /冰淇淋|冰激凌|甜筒/, true], kakigori: ['刨冰', /刨冰/, true]
}
const item = (text) => Object.keys(ITEMS).map((k) => [(String(text).match(ITEMS[k][1]) || [''])[0].length + (String(text).includes(ITEMS[k][0]) ? 9 : 0), k]).filter((x) => x[0]).sort((a, b) => b[0] - a[0]).map((x) => x[1])[0] || ''
// the gestures of page/gestures.js and the poses that go with standing about, by the names Motions knows
const MOVES = { 点头: 'nod', 摇头: 'shake', 歪头: 'tilt', 低头: 'down', 抬头看天: 'up', 东张西望: 'around', 鞠躬: 'bow', 轻轻哼歌: 'sway', 小跳: 'hop', 拉衣角: 'shy', 吃惊: 'startle', 比心: 'heart', 叹气: 'sigh', 打哈欠: 'yawn', 搓手: 'shiver', 挥手: 'wave!', 双手挥: 'wave!', 招手: 'wave!', 伸懒腰: 'stretch!', 想事情: 'think!', 转圈: 'dance!', 跳舞: 'dance!', 祈祷: 'pray!' }
const YOU = /^(你|他|主人|master)/
const pairs = (s) => { s = String(s || '').replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '').toLowerCase(); const out = new Set(); for (let i = 0; i + 1 < s.length; i++) out.add(s.slice(i, i + 2)); return out }
const spots = (q) => q.spots.filter((s) => !s.when || s.when(Clock.real())); const free = (q) => !q.home && !q.travel && spots(q).length > 0
const near = (o, me, list) => list.map((s) => [Walk.apart(o, me, s), s]).sort((a, b) => a[0] - b[0])[0]
const no = (text) => ({ ok: false, text })

// the thing that is meant: the words of `text` found in what one does there; here first, else on another planet
function place (body, text) {
  const mine = pairs(text); if (!mine.size) return null; const here = body.planet(); let best = null
  for (const o of [here, ...Planet.LIST.filter((o) => o !== here)]) {
    for (const q of places(o.key)) {
      if (!free(q)) continue; const has = pairs(q.ward + q.does); let n = 0; for (const p of mine) if (has.has(p)) n++
      const score = n / mine.size - (o === here ? 0 : 0.2); const [d, s] = near(o, o === here ? body.at.pos : { x: o.stop[0], z: o.stop[2] }, spots(q)); if (score >= 0.5 && (!best || score > best.score + 0.01 || (score > best.score - 0.01 && o === best.o && d < best.d))) best = { score, o, q, s, d }
    }
  }
  return best
}
// some of what there is close by, in words: [doing it, how far]
function around (body, most = 9) { const o = body.planet(); const me = body.at.pos; return places(o.key).filter(free).map((q) => [near(o, me, spots(q))[0], q.does]).filter((x) => x[0] < 16).sort((a, b) => a[0] - b[0]).slice(0, most).map((x) => x[1]) }
const some = (body) => { const list = around(body, 5); return list.length ? `附近能做的有：${list.join('、')}` : '附近没有什么可用的' }
async function over (body, turn, o) { if (o === body.planet()) return; if (!(Bullet.pair(body.planet().key) === o.key && await Bullet.travel(body, turn))) await body.ride(turn, o) }
async function to (body, turn, s, by) { await body.walk(turn, s, by); return Walk.apart(body.planet(), body.at.pos, s) <= Math.max(2.4, by + 0.6) }
const whom = (body, text) => (YOU.test(text) ? 'you' : body.residents ? body.residents.all.find((p) => String(text).includes(p.who.name)) : null)
// up to somebody: true, or why not
async function up (body, turn, who) {
  if (who === 'you') {
    const you = body.master(); if (!you) return '主人现在不在这个世界里'
    await over(body, turn, Planet.of(you.x)); await body.beside(turn, 1.5, 60); const him = body.master(); const o = body.planet()
    if (!him || Planet.of(him.x) !== o || Walk.apart(o, body.at.pos, him) > 3.6) return '没追上主人'; await body.look(new Vec3(him.x, him.y + 1.4, him.z)); return true
  }
  const at = () => { const q = who.state.kind === 'in' || (who.place && who.place.home && !who.trip) || who.state.kind === 'ride' ? null : body.residents.where(who); return q && q.x < 5000 ? q : null }
  let q = at(); if (!q) return `${who.who.name}现在在家里或者在车上，见不到`; await over(body, turn, Planet.of(q.x))
  for (let i = 0; i < 6; i++) { q = at(); if (!q || Planet.of(q.x) !== body.planet()) return `${who.who.name}走开了`; if (Walk.apart(body.planet(), body.at.pos, q) < 2) { await body.look(new Vec3(q.x, (q.y || 64) + 1.4, q.z)); return true } await body.walk(turn, q, 1.4) }
  return `没追上${who.who.name}`
}

const DO = {
  async go_to (turn, { thing }) {
    const who = whom(this, thing); if (who) { const r = await up(this, turn, who); return r === true ? `走到了${who === 'you' ? '主人' : who.who.name}身边` : no(r) }
    const p = place(this, thing); if (!p) return no(`没找到“${thing}”，${some(this)}`)
    await over(this, turn, p.o); return await to(this, turn, p.s, 1.2) ? `走到了${p.q.does.replace(/^坐?在/, '').slice(0, 24)}的地方` : no(`去“${thing}”的路走不通`)
  },
  async use (turn, { thing, secs }) {
    if (!this.carry && /吃掉|喝掉|手里/.test(thing) && item(thing)) return no(`手里没有${ITEMS[item(thing)][0]}，要先拿起来`); if (this.carry && ITEMS[this.carry][2] && /吃|喝|尝/.test(thing) && (item(thing) === this.carry || !item(thing))) { const k = this.carry; this.item = k; if (!this.seated) this.pose = 'tea'; await this.wait(turn, 9); this.carry = this.item = ''; return `把手里的${ITEMS[k][0]}享用完了` }
    const p = place(this, thing); if (!p) return no(`没找到能“${thing}”的地方，${some(this)}`)
    await over(this, turn, p.o); const { s, q } = p; if (!await to(this, turn, s, s.seat ? 0.9 : 1)) return no(`去“${thing}”的路走不通`)
    const you = this.master(); if (s.seat && you && Math.hypot(you.x - s.x, you.z - s.z) < 0.75) return no('那个位子主人正坐着')
    if (s.seat) { await this.emptyHand(); await this.onto(turn, [s.x, s.y, s.z], s.yaw, s.pose, s.item) } else { await this.emptyHand(); await this.look(new Vec3(s.x, this.at.pos.y + 1, s.z)); this.pose = s.pose; this.item = s.item }
    await this.wait(turn, Math.max(5, Math.min(180, Number(secs) || s.secs || 25))); return q.does.replace(/^(正)?在/, '在')
  },
  async take (turn, { thing }) {
    const k = item(thing); const o = this.planet(); if (!k) return no(`“${thing}”拿不起来`); if (this.carry === k) return `手里已经拿着${ITEMS[k][0]}`
    const all = places(o.key).filter(free).flatMap((q) => spots(q).filter((s) => s.item).map((s) => ({ ...s, q }))); const one = near(o, this.at.pos, all.filter((s) => s.item === k))
    if (!one) return no(`${o.name}上没有${ITEMS[k][0]}，这里拿得到的有：${[...new Set(all.map((s) => ITEMS[s.item] && ITEMS[s.item][0]).filter(Boolean))].slice(0, 8).join('、') || '什么也没有'}`)
    if (!await to(this, turn, one[1], 1)) return no(`拿${ITEMS[k][0]}的地方走不过去`); await this.emptyHand(); await this.look(new Vec3(one[1].x, this.at.pos.y + 0.8, one[1].z)); this.pose = 'pick'; await this.wait(turn, 1.8); this.pose = ''; this.carry = k; await this.wait(turn, 0.8)
    return `拿起了${ITEMS[k][0]}`
  },
  async give (turn, { thing, to: whose }) {
    if (!this.carry) return no('手里没有东西可以给，要先拿起来'); const k = this.carry; const name = ITEMS[k][0]; if (thing && item(thing) && item(thing) !== k) return no(`手里拿的是${name}，不是${thing}`)
    const who = whom(this, whose || '主人'); if (!who) return no(`没找到${whose}`); const r = await up(this, turn, who); if (r !== true) return no(r)
    this.swing(); await this.wait(turn, 0.7); this.carry = ''
    if (who === 'you') { if (this.gives) this.gives(k, name) } else { who.did.push(`亚托莉给了我${name}`); who.did = who.did.slice(-8); if (who.state.kind === 'at' && !who.trip && !who.state.item) this.residents._to(who, { ...who.state, item: k }) }
    await this.wait(turn, 1.5); return `把${name}递给了${who === 'you' ? '主人' : who.who.name}`
  },
  async put_down (turn) { if (!this.carry) return no('手里本来就是空的'); const k = this.carry; this.swing(); await this.wait(turn, 0.6); this.carry = ''; return `把${ITEMS[k][0]}放下了` },
  async act (turn, { thing }) {
    const name = MOVES[Motions.find(thing, Object.keys(MOVES)).split('|')[0]]; if (!name) return no(`身体不会“${thing}”，会的有：${Object.keys(MOVES).join('、')}`)
    if (!name.endsWith('!')) { this.view.tell('gesture', { who: 'her', name }); await this.wait(turn, 2.6) } else if (this.seated || this.inCar) { this.view.tell('gesture', { who: 'her', name: 'nod' }); await this.wait(turn, 1.6) } else { this.pose = name.slice(0, -1); await this.wait(turn, 4); this.pose = '' }
    return `${thing}`.slice(0, 16)
  },
  async wait_here (turn, { secs }) { await this.wait(turn, Math.max(1, Math.min(120, Number(secs) || 10))); return '在原地等了一会儿' }
}
// a gesture by its own name, or the one that comes nearest to a word of hers; '' if there is none
const gesture = (name) => (/^[a-z]+$/.test(name) ? name : (MOVES[Motions.find(name, Object.keys(MOVES)).split('|')[0]] || '').replace('!', ''))
module.exports = { DO, gesture, moves: Object.keys(MOVES), ITEMS, around, item, place, holds: (body) => (body.carry ? ITEMS[body.carry][0] : '') }
