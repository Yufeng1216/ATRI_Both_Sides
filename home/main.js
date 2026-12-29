// Her home, as one program: the little server, her body, you as a guest, and the window's page.
// app/features/home.py starts it and talks to it in lines of JSON:
//   in:  {"cmd":"do","what":"paint","say":"...","then":"...","asked":true,"more":{...}} (she says one, and the other a little later)  {"cmd":"stop"}  {"cmd":"hour","hour":18.5}
//        {"cmd":"have","outfit":"sundress","picture":[12 rows],"letters":["..."]} (what she has from before)
//        {"cmd":"gesture","names":["nod"]} (an answer without words)  {"cmd":"say","text":"..."} to herself  {"cmd":"reply","text":"..."} her answer to you  {"cmd":"mine","text":"..."} what you said
//        {"cmd":"look","id":1} (a picture of what she sees, or "who", one of the residents; answered by "seen")  {"cmd":"remark","text":"..."} to herself, about that
//        {"cmd":"talk","mic":true,"call":false}  {"cmd":"listen"}  {"cmd":"enter"}  {"cmd":"leave"}
//        {"cmd":"resident_answer","id":"vivi","kind":"decide|open|talk",...}  {"cmd":"resident_bonds","all":{"vivi":{"stage":1,"named":true}}} (residents.js)
//        {"cmd":"resident_scene","n":"met ...","how":"聊天","lines":[["vivi","..."]]} (meetings.js)  {"cmd":"resident_dates","id":"vivi","all":[{"n":3,"place":12,"due":ms}]} (dates.js)
//        {"cmd":"quit"} (also when the input closes)
//   out: {"event":"page","url":"..."} (the window can open)  {"event":"ready","can":[...],"where":{...}}
//          {"event":"done","what":"fish","ok":true,"text":"..."}
//        {"event":"chat","text":"..."}  {"event":"voice"}  {"event":"call"} (you, in the window)
//        {"event":"ride","to":"prince","along":true} (you, at the whale stop; whether she gets on too)
//        {"event":"you","planet":"tokyo","near":true} (where you are, whether she is close)  {"event":"touch","kind":"pat","asleep":false} (you pat her head or hug her)  {"event":"touch_word","kind":"pat","text":"..."} (what she lets out then; shown by {"cmd":"word"})  {"event":"heard","who":"小王子","text":"..."}
//        {"event":"her","planet":"tokyo","ride":"home","walks":false,"place":"雷门旁边","who":["铜豆"]} (where she is; ride: in the air, to there)
//        {"event":"seen","id":1,"picture":"base64 jpeg","names":[["八公",3]]}
//        {"event":"residents","who":[...],"places":[...]}  {"event":"resident_ask","id":"vivi","kind":"decide|open|talk|part",...}  {"event":"resident_met","id":"vivi"}
//        {"event":"resident_did",...}  {"event":"resident_saw",...}  {"event":"resident_meet","who":["vivi","atri"],...}  {"event":"resident_met_done",...}  {"event":"resident_date","kept":true}
//        {"event":"front","on":true} (whether the window is the one you are using)  {"event":"pages","n":1}  {"event":"bye"} (a page goes of itself)  {"event":"entered"}  {"event":"failed","why":"..."}
const path = require('path')
const readline = require('readline')

const { tell: say } = require('./tell')
console.log = console.info = console.warn = (...a) => process.stderr.write(a.join(' ') + '\n') // the libraries' chatter
const { Server, PORT } = require('./server')
const { CityStore } = require('./city_store')
const { View } = require('./view')
const { Body } = require('./body')
const { ACTIVITIES, WHERE } = require('./life')
const Wardrobe = require('./her_wardrobe')
const { Guest } = require('./guest')
const { Bus } = require('./bus')
const { pair } = require('./bullet_ride')
const { nearby } = require('./nearby')
const Acts = require('./acts')
const { Touch, WORDS } = require('./touch')
const Levels = require('./levels')
const { Hush } = require('./hush')
const { Guide } = require('./guide')
const { Residents } = require('./residents')
const { met } = require('./her_meets')
const { HerSenses } = require('./her_senses')
const { places } = require('./places')
const Clock = require('./world_clock')
const Weather = require('./page/weather')
const Planet = require('./page/planet')
const Manner = require('./page/manner')
require('./bake').load(path.join(__dirname, 'ground.bin'))
require('./page/doors').set({ hers: false, yours: false })

const WEB = Number(process.env.HOME_WEB) || 25580 // (other ports: to try things out beside the one in use)
const dir = path.resolve(process.argv[2] || path.join(__dirname, '../data/home/server'))
const server = new Server(dir, process.argv[3] || 'java', (t) => say({ event: 'note', text: t }))
const city = new CityStore(path.join(dir, '..', 'built'), (t) => process.stderr.write(`[home] ${t}\n`)); const view = new View(WEB, city)
const body = new Body(PORT, view, server)
const guest = new Guest(view); city.where = () => (guest.pos ? guest.planet().key : '')
const computer = new (require('./computer').Computer)(view, view.port); guest.onSeat = (s) => { if (s && /3505室的电脑前/.test(s.does)) computer.start(); else computer.stop() } // your own desktop on the desk in the tower
const hush = body.hush = new Hush(() => view.talking, () => guest.asleep() && apart() < 20)
const mutter = (text) => { if (String(text || '').trim() && hush.aloud()) view.tell('say', String(text).slice(0, 80)) } // to herself
const bus = body.bus = new Bus(view)
body.master = () => guest.pos
body.car = guest.car; body.driven = () => guest.inCab === guest.car
guest.her = () => body.place(); view.car = () => guest.car.now()
body.onRide = (o) => guest.taken(o)
const touch = new Touch(body, guest, view, say)
const guide = new Guide(view, guest)
const residents = new Residents(view, guest, say, met(body, view, hush))
const gives = (item, told) => { guest.given = { item, until: Date.now() + 120000 }; view.tell('hint', told); setTimeout(() => view.tell('hint', ''), 5000) }
body.gives = (item, name) => gives(item, `亚托莉把${name}递给了你`)
body.residents = residents; residents.bus = bus; residents.gives = gives
new HerSenses(body, guest, residents, say).start()
guest.close = () => touch.hint(); guest.onTouch = (kind) => { if (touch.start(kind)) residents.saw(kind) }; body.hugs = () => touch.start('hug', true)
const apart = () => { const a = body.place(); const b = guest.pos; return !a || !b || Planet.of(a.x) !== Planet.of(b.x) ? Infinity : Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) } // how far she is from you
let waits = null
guest.onRide = (o, from = guest.planet(), tries = 80) => { // you called the whale; when it is out with somebody, it comes as soon as it is free
  if (!guest.pos || guest.planet() !== from) return
  if (bus.busy) { if (tries) { clearTimeout(waits); waits = setTimeout(() => guest.onRide(o, from, tries - 1), 500) } return }
  const along = apart() < 12 && (/follow|greet/.test(body.what) || Math.random() < 0.35) // walking with you she gets on too; else it is as she likes
  say({ event: 'ride', to: o.key, along }); if (!along) bus.fly(from, o, { you: true }, () => guest.taken(o))
}
// you sat down in the bullet train: walking with you she gets on too, on the seat beside you
guest.onBullet = () => { const along = !!body.at && !body.riding && Planet.of(body.place().x) === guest.planet() && Math.hypot(body.place().x - guest.pos.x, body.place().z - guest.pos.z) < 14 && (/follow|greet/.test(body.what) || Math.random() < 0.5); say({ event: 'ride', to: pair(guest.planet().key), along, rail: true }) }
// and in your car: she comes from close by, as she likes, and always when she was walking with you
guest.onCar = () => { if (!body.at || body.riding || body.inCar || Planet.of(body.place().x) !== guest.planet()) return; const far = Math.hypot(body.place().x - guest.pos.x, body.place().z - guest.pos.z); say({ event: 'ride', to: 'tokyo', car: true, along: far < 20 && (/follow|greet|hug/.test(body.what) || (far < 10 && Math.random() < 0.6)) }) }
// you wave at somebody: they wave back, at once and by themselves; what else you do is told with the next question (deeds.js)
let back = 0; let mirrored = 0; const HERS = { 点头: 'nod', 歪头: 'tilt', 小跳: 'hop', 笑: 'laugh', 转圈: 'sway', 偷笑: 'glad' }
// a nod, a jump, a turn: a second or three later whoever stands with you does the like, friends sooner than strangers (page/manner.js)
function answers (what) {
  if (!guest.pos || Date.now() - mirrored < 12000) return; const seen = (at) => at && Planet.of(at.x) === guest.planet() && Math.hypot(at.x - guest.pos.x, at.z - guest.pos.z) < 6 && guest.deeds.facing(guest, at)
  if (seen(body.place()) && !body.riding && !/sleep/.test(body.pose)) { const b = Manner.back(what, { close: 1 }); if (b) { mirrored = Date.now(); setTimeout(() => view.tell('gesture', { who: 'her', name: HERS[b[0]] }), b[1] * 1000) } return }
  const p = residents.all.filter((q) => q.key === guest.planet().key && residents.about(q, guest.pos) && q.state.kind === 'at' && !/sleep/.test(q.state.pose || '') && seen(residents.where(q)))[0]; if (!p) return
  const b = Manner.back(what, { close: Math.min(1, p.bond.stage / 3), shy: 1 - residents.feel.temper(p).social, tired: (p.feel || {}).tired || 0 }); if (b) { mirrored = Date.now(); setTimeout(() => view.tell('resident_act', { id: p.id, act: b[0], you: true }), b[1] * 1000) }
}
guest.deeds.on = (what) => {
  if (what !== 'wave') { answers(what); return }
  if (!guest.pos || Date.now() - back < 9000) return; const seen = (at) => at && Planet.of(at.x) === guest.planet() && Math.hypot(at.x - guest.pos.x, at.z - guest.pos.z) < 9 && guest.deeds.facing(guest, at)
  if (seen(body.place()) && !body.riding && !/sleep/.test(body.pose)) { back = Date.now(); if (!body.what && !body.seated) body.listen(4000); setTimeout(() => view.tell('gesture', { who: 'her', name: 'wave' }), 500); return }
  const p = residents.all.filter((q) => q.key === guest.planet().key && residents.about(q, guest.pos) && residents.free(q) && seen(residents.where(q)))[0]; if (p) { back = Date.now(); setTimeout(() => view.tell('resident_act', { id: p.id, act: p.bond.stage > 0 ? '挥手' : '点头', you: true }), 700) }
}
let near = ''; let hers = ''; let air = ''; let deed = ''
setInterval(() => { // where you are and where she is, whenever that changes
  const now = guest.pos ? JSON.stringify({ event: 'you', planet: guest.planet().key, near: apart() < 12, asleep: guest.asleep(), does: guest.sat ? guest.sat.does : guest.inCab ? guest.riding() : guest.aloft() ? '在涩谷 SHIBUYA SKY 的天台上看风景' : ({ live: '在秋叶原的地下小剧场看偶像唱歌', bar: '在银座的地下酒吧里（你不进去，在门口等）', food: '在银座的地下食品街里逛', mansion1: '在台场塔楼公寓20楼的天空会所', mansion2: '在台场塔楼公寓35楼的家里' })[Levels.of(guest.pos)] || '' }) : ''
  if (now && now !== near) say(JSON.parse(now)); near = now
  const at = body.place() ? JSON.stringify({ event: 'her', planet: body.planet().key, ride: body.riding || '', walks: body.walks, car: body.inCar, holds: Acts.holds(body), ...(body.riding || body.walks ? {} : { around: Acts.around(body) }), ...(body.riding ? {} : nearby(body.place())) }) : ''
  if (at && at !== hers) say(JSON.parse(at)); if (at) hers = at
  const did = body.place() && !/sleep/.test(body.pose) ? guest.deeds.seen(guest, body.place()) : ''; const same = did.replace(/^(刚刚|\d+ 秒前)/, ''); if (same !== deed) { deed = same; say({ event: 'deeds', text: same }) }
  const over = Weather.told(Weather.at(Date.now())); if (over !== air) say({ event: 'weather', told: over }); air = over // over Tokyo, the same the window shows
}, 1000).unref()
guest.onHeard = (who, text) => say({ event: 'heard', who, text })
let quitting = false

async function quit (code = 0) {
  if (quitting) return
  quitting = true
  setTimeout(() => process.exit(code), 15000).unref()
  try { city.close(); computer.stop(); body.stop(); guide.close(); residents.close(); guest.leave(); body.leave(); view.close() } catch (e) {}
  await server.stop()
  process.exit(code)
}

let night = null; let sky = null
function setHour (h) {
  if (!Number.isFinite(h)) return
  view.setHour(h)
  clearTimeout(night); night = setTimeout(() => { if (view.ready) server.run(`time set ${Math.floor((h + 18) % 24 * 1000)}`) }, 300); night.unref()
}
// you turned the hour of the world (page/dial.js): she is told how the sky looks, her own time stays the real one
function turn (h) {
  Clock.set(h); view.shift = Clock.shift; view.tell('shift', Clock.shift); setHour(Clock.hour())
  clearTimeout(sky); sky = setTimeout(() => say({ event: 'sky', hour: Clock.shift ? Math.floor(Clock.hour()) : null }), 1500); sky.unref()
}

function have ({ outfit, picture, letters }, show) {
  if (Wardrobe.named(outfit)) body.outfit = Wardrobe.named(outfit)
  if (Array.isArray(picture)) { body.picture = view.picture = picture; if (show) view.tell('picture', picture) }
  if (Array.isArray(letters)) guest.letters = letters.slice(-5)
}

async function command (c) {
  if (c.cmd === 'do') {
    if (c.say) mutter(c.say)
    body.asked = !!c.asked
    const more = c.more || {}; const turn = body.turn + 1
    if (c.then) setTimeout(() => { if (body.turn === turn && body.what) mutter(c.then) }, 15000 + Math.random() * 6000)
    have({ picture: more.picture, letters: more.letter && [...guest.letters, more.letter] }, false)
    const r = await body.do(c.what, more)
    if (!r.stopped) { say({ event: 'done', what: c.what, outfit: body.outfit, planet: body.planet().key, ...r }); body.rest(!!c.asked) }
  } else if (c.cmd === 'say') mutter(c.text)
  else if (c.cmd === 'word') view.tell('say', String(c.text).slice(0, 80)) // while you pat or hold her (touch.js)
  else if (c.cmd === 'gesture') { for (const [i, name] of (Array.isArray(c.names) ? c.names : []).map((n) => Acts.gesture(String(n))).filter(Boolean).slice(0, 2).entries()) setTimeout(() => view.tell('gesture', { who: 'her', name }), i * 1700) } // an answer without words (page/gestures.js)
  else if (c.cmd === 'settings') { view.settings = c.all; view.tell('settings', c.all) } // what the desktop lets one choose (page/manual.js)
  else if (c.cmd === 'mine') hush.talk(), view.tell('mine', String(c.text).slice(0, 300))
  else if (c.cmd === 'reply') { hush.talk(); body.listen(); view.tell('reply', String(c.text).slice(-600)) } else if (c.cmd === 'talk') { view.talking = { mic: !!c.mic, call: !!c.call }; view.tell('talk', view.talking) } else if (c.cmd === 'listen') body.listen()
  else if (c.cmd === 'have') have(c, true)
  else if (c.cmd === 'look') { if (view.pages.size) view.look(c.id, c.who); else say({ event: 'seen', id: c.id }) } else if (c.cmd === 'remark') { if (body.what) mutter(c.text) }
  else if (c.cmd === 'resident_voice') view.tell('resident_voice', { id: c.id, n: c.n, wav: c.wav, last: !!c.last })
  else if (c.cmd === 'resident_spoken') { if (residents.talking) { if (c.text) view.tell('resident_heard', { text: String(c.text).slice(0, 300) }); else view.tell('hint', '没听清') } } else if (c.cmd === 'resident_answer') { if (c.kind === 'decide') residents.decided(c); else residents.answer(c) } else if (c.cmd === 'resident_bonds') residents.bonds(c.all || {}); else if (c.cmd === 'resident_scene') residents.meets.scene(c); else if (c.cmd === 'resident_dates') residents.dates.set(c)
  else if (c.cmd === 'desk_spoken') { if (c.text) view.tell('desk_heard', { text: String(c.text).slice(0, 500) }); else view.tell('hint', '没听清') } // typed into this computer, said nowhere else (page/vr_desk.js)
  else if (c.cmd === 'stop') body.stop()
  else if (c.cmd === 'hour') setHour(Clock.hour(c.hour)) // the real one, as the desktop has it
  else if (c.cmd === 'enter') { guest.enter(); say({ event: 'entered' }) } else if (c.cmd === 'leave') { guide.pick(null); guest.leave() }
  else if (c.cmd === 'quit') quit()
}

process.on('uncaughtException', (e) => process.stderr.write(`[home] ${e.stack}\n`))
process.on('unhandledRejection', (e) => process.stderr.write(`[home] ${e && e.stack}\n`))

;(async () => {
  try {
    view.onPage = (kind, d, page) => {
      if (kind === 'chat') { const text = String(d || '').trim().slice(0, 500); if (text) { hush.talk(); body.listen(); say({ event: 'chat', text }) } } else if (kind === 'door') say({ event: 'door', way: d === 'in' ? 'in' : 'out' }); else if (kind === 'seen') { if (d && Number.isInteger(d.id)) say({ event: 'seen', id: d.id, picture: typeof d.picture === 'string' ? d.picture : '', names: Array.isArray(d.names) ? d.names.slice(0, 12) : [], hidden: residents.unseen(d.hidden) }) } else if (kind === 'front') { view.front = !!d; say({ event: 'front', on: !!d }) } else if (kind === 'scene') { Weather.month = d && Number.isInteger(d.month) && d.month >= 0 && d.month < 12 ? d.month : null; if (d) say({ event: 'scene', season: String(d.season || ''), fest: String(d.fest || ''), shows: String(d.shows || '') }) } else if (kind === 'setting') { if (d && typeof d.name === 'string') say({ event: 'setting', name: d.name.slice(0, 30), value: String(d.value || '').slice(0, 60) }) } else if (kind === 'clock') { turn(d) } else if (kind === 'guide') { guide.pick(d) } else if (kind === 'resident_said') { hush.talk(); residents.said(d) } else if (kind === 'resident_begin') { hush.talk(); residents.begin(d) } else if (kind === 'resident_types') { residents.will.types() } else if (kind === 'resident_bye') { residents.bye() } else if (kind === 'voice' || kind === 'call') { hush.talk(); body.listen(); say({ event: kind, text: d && (d.text === 'resident' || d.text === 'desk') ? d.text : '' }) } else guest.on(kind, d, page)
    }
    view.onCount = (n) => say({ event: 'pages', n }); view.onBye = () => say({ event: 'bye' })
    const now = new Date(); view.setHour(now.getHours() + now.getMinutes() / 60)
    await view.listen()
    say({ event: 'page', url: `http://127.0.0.1:${WEB}/` })
    await server.start()
    server.proc.on('exit', () => { if (!quitting) { say({ event: 'failed', why: 'server ended' }); quit(1) } })
    await body.join(); view.ready = true
    setHour(now.getHours() + now.getMinutes() / 60)
    say({ event: 'ready', can: ACTIVITIES, where: WHERE, wears: Wardrobe.told(), moves: Acts.moves, words: WORDS }); say({ event: 'residents', places: Planet.LIST.map((o) => o.key).map((key) => ({ key, list: places(key).map(({ id, ward, does }) => [id, ward, does]) })), who: residents.all.map((p) => p.who) }); residents.start(); if (process.env.CITY_AHEAD !== '0') setTimeout(() => city.ahead(() => !view.pages.size || Date.now() - view.paged > 60000), 4000).unref()
  } catch (e) { say({ event: 'failed', why: e.message }); quit(1) }
})()

const lines = readline.createInterface({ input: process.stdin })
lines.on('line', (l) => { let c; try { c = JSON.parse(l) } catch (e) { return } command(c).catch((e) => process.stderr.write(`[home] ${e.stack}\n`)) })
lines.on('close', () => quit())
