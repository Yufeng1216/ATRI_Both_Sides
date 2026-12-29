// The people who live in Tokyo (and Kyoto) with a life of their own: residents/<id>.json says who they are and how their day goes.
// They walk every step, ride the train, eat, work and stroll by that day; at the end of each thing they did, and when something
// happens (rain, fireworks, a talk with you), the model may let them do something else (app/home_residents.py answers).
// It can only choose from what there really is (places.js); the way there and back into the day is done here. Without a model they keep to their day.
// They live as long as Home runs, whichever planet you are on (the window need not draw their town for that), by the computer's own clock:
// the hour you turn the sky to is not theirs. meetings.js: with each other; dates.js: what they agreed on with you.
const fs = require('fs')
const path = require('path')
const Planet = require('./page/planet')
const Walk = require('./page/walk')
const Train = require('./page/train')
const S = require('./page/shinkansen')
const Stroll = require('./page/stroll')
const TokyoMap = require('./page/tokyo_map')
const Clock = require('./world_clock')
const Weather = require('./page/weather')
const Season = require('./page/season')
const { places } = require('./places')
const { Ways } = require('./residents_way')
const { Meetings, HER } = require('./meetings')
const { Dates } = require('./dates')

const Home = require('./residents_home')
const Wardrobe = require('./residents_wardrobe')
const Closet = require('./residents_closet')
const Motions = require('./page/motions')
const Rail = require('./residents_rail')
const Fish = require('./residents_whale')
const Acts = require('./acts')
const Kyoto = require('./kyoto_words')
const Alive = require('./page/resident_alive')
const { Notice } = require('./residents_notice')
const { Will, YOU } = require('./residents_will')
const { Paths } = require('./residents_paths')
const { Feel } = require('./residents_feel')
const { Senses } = require('./residents_senses')
const Years = require('./residents_years')

const DIR = path.join(__dirname, 'residents'); const WALK = 1.9; const RUN = 3.6
const NEAR = 2.6; const LEFT = 6 // blocks: to begin a talk, and to have walked away from it
const clock = (s) => { const [h, m] = String(s).split(':').map(Number); return h + (m || 0) / 60 }
const shows = (h) => h >= 18.5 || h < 5.5 // the fireworks (page/tokyo_hanabi_time.js)
const read = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'))

class Residents {
  constructor (view, guest, tell, her = { place: () => null, free: () => false }) { // her: ATRI, as main.js lets her be met
    this.view = view; this.guest = guest; this.tell = tell; this.her = her; this.ways = new Ways(); this.all = []; this.talking = null; this.air = ''; this.fire = null
    this.set = { think_every_minutes: 12, think_every_minutes_alone: 40, ...(() => { try { return read('settings.json') } catch { return {} } })() }
    this.files = {}; for (const f of fs.readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'settings.json').sort()) try { this.files[f.slice(0, -5)] = { ...read(f), id: f.slice(0, -5) } } catch (e) { console.log('residents', f, String(e)) } // a slip in one file leaves the others in peace
    this.today = Years.day(); const now = this._years()
    for (const f of Object.keys(now)) {
      try { const who = now[f]; if (who.needs && !fs.existsSync(path.join(__dirname, who.needs))) continue; if (Planet.get(who.home.city)) this.all.push(this._person(who)) } catch (e) { console.log('residents', f, String(e)) }
    }
    this.meets = new Meetings(this, her, view, tell); this.dates = new Dates(this, tell); this.notice = new Notice(this); this.will = new Will(this); this.paths = new Paths(this); this.feel = new Feel(this); this.senses = new Senses(this)
    view.residents = () => { this.by = undefined; return this.all.map((p) => this._shown(p)) }; guest.residents = this
    this.air = Weather.at(Date.now()).kind; this.fire = shows(Clock.real()); for (const p of this.all) { this.feel.start(p); p.block = this._block(p); this._place(p) }
  }

  start () { this.timer = setInterval(() => { try { this.tick() } catch (e) { console.log('residents', e.stack) } }, 500); this.timer.unref() }
  close () { clearInterval(this.timer); this.ways.close() }

  // ----- who -----
  _years () { const births = Object.fromEntries(Object.entries(this.files).map(([id, w]) => [id, w.birth])); return Object.fromEntries(Object.entries(this.files).map(([id, w]) => [id, Years.on(w, this.today, births)])) }
  _birthday () { // a new day: somebody may be a year older, or their calendar (residents_years.js) has something for it
    const today = Years.day(); if (today === this.today) return
    this.today = today; const now = this._years(); const old = JSON.stringify(this.all.map((p) => p.who))
    for (const p of this.all) { const who = now[p.id]; for (const [i, b] of (who.day || []).entries()) { const was = p.who.day[i]; for (const q of p.day) if (q.at === was.at && q.on === was.on) q.name = b.name } Object.assign(p.who, who) }
    if (JSON.stringify(this.all.map((p) => p.who)) !== old) this.tell({ event: 'residents_older', who: this.all.map((p) => p.who) })
  }
  _person (who) {
    const key = who.home.city; const o = Planet.get(key); let door; const home = Home.of(who)
    if (home) door = home.step; else if (key === 'tokyo') { const i = TokyoMap.WARDS.findIndex((w) => w.name === who.home.ward); const houses = require('./page/tokyo_plan.json').all[i][0]; const [x, z, a = 0] = houses[(who.home.house || 0) % houses.length]; const p = Walk.on(o, TokyoMap.put(i, [x, z, a]), [0, 0, 2.9]); door = Walk.open(o, p) } else door = Walk.open(o, { x: o.mid[0] + who.home.at[0], z: o.mid[1] + who.home.at[1] })
    const lists = {}; const all = (city = key) => lists[city] || (lists[city] = places(city).filter((q) => Home.mine(who, q))); const day = who.day.map((b) => { const list = all(b.city)
      const go = (b.go || []).flatMap((w) => list.filter((q) => q.does.includes(w)).slice(0, 1)); if (b.go && go.length < b.go.length) console.log('residents', who.id, b.name, 'not found:', b.go.filter((w) => !list.some((q) => q.does.includes(w))).join('、'))
      return { ...b, from: clock(b.at), go }
    }).sort((a, b) => a.from - b.from)
    return { id: who.id, who, key, door, day, bed: Home.bed(who, all()), state: { kind: 'in' }, at: { ...door, y: this._high(key, door), yaw: 0 }, turn: 0, asked: 0, bond: { stage: 0, named: false }, did: [], met: 0 }
  }
  _high (key, at) { const o = Planet.get(key); const k = Walk.at(o, Walk.way(o, at.x, at.z)); return k && k !== 255 ? Walk.high(k) : 64 }
  get (id) { return this.all.find((p) => p.id === id) }
  _block (p, h = Clock.real()) { const today = [0, 6].includes(new Date().getDay()) ? 'weekend' : 'weekday'; const all = p.day.filter((b) => !b.on || b.on === today); return all.filter((b) => b.from <= h).pop() || all[all.length - 1] }
  // The next thing in that part of the day: one after the other, those that are open now
  _due (p) { const b = this._block(p); if (!b.go.length) return { block: b, place: p.bed }; const h = Clock.real(); const over = Rail.visit(this, p, h, places) || Fish.visit(this, p, h, places); if (over) return { block: b, place: over }; if (Fish.LIST.includes(p.key)) return { block: b, place: null, back: true }; const w = this.feel.next(p, b, h); if (w) return { block: b, ...w }; for (let i = 0; i < b.go.length; i++) { const q = b.go[(p.turn + i) % b.go.length]; if (!this._open(q, h, p)) continue; p.turn += i + 1; return { block: b, place: q } } return { block: b } }
  _open (q, h, p) { return Home.mine(p, q) && (!q.fish || (Fish.may(p, this.get(p.mate) || Fish.mates(this, p).find((m) => m.who.age >= 18)) && h > 7 && h < 21)) && (!q.bed || !this._block(p).go.length) && (!q.adult || p.who.age >= 20) && q.spots.some((s) => (!s.when || s.when(h)) && !this.on(s, p)) }
  // whether somebody has that seat (or that very spot) already
  on (s, but = null) {
    const x = s.x === undefined ? s.at[0] : s.x; const z = s.z === undefined ? s.at[2] : s.z; const is = (q) => q && Math.hypot(q.x - x, q.z - z) < 0.55; const her = this.her.place()
    return this.all.some((p) => p !== but && ((p.state.kind === 'at' && is(p.at)) || (p.goal && is(p.goal.spot)))) || (but && ((this.guest.sat && is(this.guest.pos)) || is(her)))
  }

  // ----- what the window is told -----
  _shown (p) { const { leg, ...rest } = p.state; return { id: p.id, star: p.key, doing: this.told(p), ...(rest.kind === 'in' ? { door: { x: p.door.x, z: p.door.z } } : {}), model: p.who.model, private: false, outfit: p.outfit, name: this.called(p), named: !!p.bond.named, stage: p.bond.stage, acts: p.acts && p.acts.length ? p.acts : [], habits: p.who.habits || [], mood: p.mood || '', feel: this._body(p), ...rest, ...(leg ? { leg: { key: leg.key, out: leg.out, t0: leg.t0, pace: leg.pace } } : {}), now: Date.now() } }
  _body (p) { const f = p.feel || {}; const r = (x) => Math.round((x || 0) * 20) / 20; return { tired: r(f.tired), bored: r(f.bored), strain: r(f.strain), lonely: r(f.lonely), social: this.feel.temper(p).social, home: !!(p.place && p.place.home) } } // for page/manner.js
  _to (p, state) { p.state = state; this.view.tell('resident', this._shown(p)) }
  called (p) { return p.bond.named ? p.who.name : p.who.looks } // a stranger has no name yet

  // ----- where they are, now -----
  where (p, now = Date.now()) {
    const s = p.state; if (s.kind === 'walk') { const q = Stroll.at(s.leg, now); p.at = { x: q.x, y: q.y, z: q.z, yaw: q.yaw === null ? p.at.yaw : q.yaw } }
    if (s.kind === 'ride') { if (s.line === 'bullet') { const { key, ...at } = Rail.sits(now, s); p.key = key; p.at = at } else if (s.line !== 'whale') { const q = Train.sits(now, s.train, s.car, s.seat); p.at = { ...q.pos, yaw: q.yaw } } }
    return p.at
  }

  // ----- each half second -----
  tick () { this._birthday(); this._news(); const now = Date.now(); for (const p of this.all) this._live(p, now); Home.doors(this.all, [this.guest.pos, this.her.place()], (kind, d) => this.view.tell(kind, d)); this.meets.tick(now); this._talk(); this.notice.tick(now); this.will.tick(now); this.paths.tick(now); this.senses.tick(now) }
  about (p, at) { return Home.about(p) && Home.together(at, this.where(p)) }
  ask (p, kind, text, more) { this._ask(p, kind, text, more) }
  _here (p) { const g = this.guest; return !!g.pos && g.planet().key === p.key && !(g.inCab && g.pos.y > 72) } // whether you are on their planet

  // They change whenever the dress changes
  _dress (p, place) {
    const now = new Date(); const want = Wardrobe.pick(p.who, { hour: Clock.real(), month: now.getMonth() + 1, date: `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`, weather: Weather.at(Date.now()).kind, place: place ? { does: place.does, home: !!place.home, bed: place.bed } : { home: true }, block: p.block })
    const own = p.picked && now - p.picked.at < 10 * 3600000 && Closet.list(p.who).find((o) => o.id === p.picked.id); const bed = !!(place && place.bed); const wears = own && Closet.sleeps(own) === bed ? own.id : want // what they chose themselves holds for the day; to bed one goes in what is for bed
    if (wears === p.outfit) return; p.outfit = wears; p.wore = [...(p.wore || []).filter((id) => id !== wears), wears].slice(-6)
  }

  _place (p) { // where the hour has them
    p.trip = null; p.goal = null; p.extra = null; p.away = null; const b = this._block(p); p.block = b; p.turn = Math.floor((Clock.real() - b.from + 24) % 24 * 60 / 25); const { place } = this._due(p); if (place) p.key = place.city; this._dress(p, place, true)
    if (!place) { p.at = { ...p.door, y: this._high(p.who.home.city, p.door), yaw: 0 }; p.state = { kind: 'in' }; return }
    this._settle(p, place, this._spot(p, place), false); p.until = Date.now() + (1 + (p.id.charCodeAt(0) % 5)) * 60000
  }

  _news () { // what happens to all of them; each thinks about it once
    const air = Weather.at(Date.now()).kind; if (air !== this.air) { const was = this.air; this.air = air; if (/rain|snow/.test(air) || /rain|snow/.test(was)) for (const p of this.all) p.news = `天气变了：${Weather.told()}` }
    const fire = shows(Clock.real()); if (fire !== this.fire) { this.fire = fire; if (fire) for (const p of this.all) p.news = Season.hanabi(new Date()) ? '今晚是每月一次的花火大会，满城都在放烟花，抬头就看得见' : '两国隅田川边的花火大会刚刚开始放烟花，全城都看得见' }
  }

  _live (p, now) {
    const s = p.state; this.where(p, now); if ((this.talking && this.talking.p === p && s.kind !== 'ride') || this.meets.has(p.id) || this.will.holds(p)) return
    if (p.trip) { this._travel(p, now); return }
    if (this.dates.live(p, now)) return
    if (p.wait) { if (now < p.wait) return; p.wait = 0; p.why = ''; if (!this.will.stays(p)) this._next(p); return } // the model did not answer
    const b = this._block(p); const moved = b !== p.block
    if ((s.kind === 'in' || Home.asleep(p)) && !b.go.length) { p.block = b; p.news = ''; return } // the night
    if (moved || p.news || now >= (p.until || 0)) { const why = p.news || (moved ? `到了日程里「${b.name}」的时间` : '手上的事做完了'); p.block = b; this._think(p, why, !!p.news) }
  }

  // ----- deciding -----
  _think (p, why, big) {
    p.news = p.why = ''; const now = Date.now(); if (p.failed) { why = `${why}，${p.failed}`; p.failed = '' } if (big) p.then = null; else if (p.then && p.then.length) { this._next(p); return } if (p.extra && now < p.extra.until && !big) { this._next(p); return }
    p.extra = null; if (!big && now - p.asked < (this._here(p) ? this.set.think_every_minutes : this.set.think_every_minutes_alone) * 60000) { this._next(p); return }
    p.asked = now; p.wait = now + 45000; p.ask = (p.ask || 0) + 1; const h = Clock.real(); const b = this._block(p); const i = p.day.indexOf(b); const later = p.day[(i + 1) % p.day.length]
    const o = Planet.get(p.key); const at = this.where(p); const free = places(p.key).filter((q) => this._open(q, h, p)).map((q) => [Math.min(...q.spots.map((s) => Walk.apart(o, at, s))), q.id]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    this.tell({ event: 'resident_ask', kind: 'decide', id: p.id, n: p.ask, why, ...this._now(p), doing: this.doing(p), open: free, plan: b.name + (b.go.length ? `（${b.go.map((q) => q.does).join('；')}）` : ''), next: `${later.at} ${later.name}`, others: this._others(p), fits: [...this.feel.fits(p), ...Fish.suits(p, places)].map((q) => q.id), mates: Fish.mates(this, p).map((q) => q.id), ...this._closet(p) })
  }
  moves (p, text) { return Motions.find(text, Alive.names, Motions.clips(p.who.model)) } // what they said they do → what their body can (page/motions.js)
  // At home, before the open cupboard: all there is, and what they have worn of late
  _closet (p) { const home = p.state.kind === 'in' || (p.place && p.place.home && Home.inside(p.at)); const all = home ? Closet.shown(p.who) : []; return all.length > 1 ? { closet: all, wore: (p.wore || []).slice(), wearing: p.outfit } : {} }
  _now (p) { return { city: p.key, ward: this.ward(p), weather: Fish.LIST.includes(p.key) ? '小星球上天气总是很好' : p.key === 'kyoto' ? Kyoto.season(p.at.x, p.at.z) : Weather.told() + (Season.festOf(new Date()) ? `，街上挂着${Season.FEST[Season.festOf(new Date())]}的装饰` : ''), wears: Wardrobe.words(p.who, p.outfit), feel: this.feel.words(p), sensed: this.senses.words(p), fireworks: shows(Clock.real()), turned: !!Clock.shift, since: this._since(p), deeds: this.guest.deeds ? this.guest.deeds.seen(this.guest, this.where(p)) : '', near: this._near(p), guest: this._here(p) && !!Home.inside(this.guest.pos) && Home.inside(this.guest.pos) === p.id && Home.together(this.guest.pos, this.where(p)), her: this._near(p).includes(HER) } }
  _since (p, now = Date.now()) { const m = p.state.kind === 'at' && p.since ? Math.round((now - p.since) / 60000) : 0; return m > 9 ? `你在这里已经${m < 55 ? Math.round(m / 5) * 5 + '分钟' : Math.round(m / 30) / 2 + '个小时'}了` : '' } // they feel time go by
  _near (p) { const o = Planet.get(p.key); const at = this.where(p); const her = this.her.place(); const by = (q, far) => q && Planet.of(q.x) === o && Walk.apart(o, at, q) < far && Home.together(at, q); return [...this.all.filter((q) => q !== p && Home.about(q) && by(this.where(q), 6)).map((q) => q.id), ...(by(her, 6) ? [HER] : [])] }
  _others (p) { // whom one could go and see now
    const her = this.her.place(); const list = this.all.filter((q) => q !== p && q.key === p.key && q.state.kind === 'at' && !q.trip && !Home.inside(this.where(q))).map((q) => ({ id: q.id, doing: this.doing(q), ward: this.ward(q) }))
    const you = this.will.you(p); if (you) list.push(you)
    if (her && Planet.of(her.x).key === p.key && this.her.free()) list.push({ id: HER, doing: this.her.doing() || '四处走走', ward: this.ward({ key: p.key, at: her, state: {} }) }); return list
  }
  decided (c) { // { id, n, place: number or null, minutes, why, mood, run }
    const p = this.get(c.id); if (!p || c.n !== p.ask || !p.wait) return; p.wait = 0; p.why = String(c.why || '').slice(0, 80); p.mood = String(c.mood || '').slice(0, 20); p.acts = (Array.isArray(c.acts) ? c.acts : []).map((a) => this.moves(p, a)).filter((a) => a && a[0] !== '|').slice(0, 4); p.mutter = String(c.mutter || '').slice(0, 40)
    if (c.wear && Closet.list(p.who).some((o) => o.id === c.wear)) p.picked = { id: c.wear, at: Date.now() }
    const q = places(p.key).find((q) => q.id === c.place); if (q && this._open(q, Clock.real(), p)) { const minutes = Math.max(3, Math.min(40, Number(c.minutes) || 10)); p.extra = { place: q, until: Date.now() + minutes * 60000 + 6e5, stay: minutes, run: !!c.run }; if (q.fish) this._along(p, q, c.with) } // (as long again to get there)
    if (c.find && this._others(p).some((q) => q.id === c.find)) p.extra = { place: this._person_at(p, c.find), until: Date.now() + 1.2e6, stay: 0, run: false }
    p.then = (Array.isArray(c.then) ? c.then : []).slice(0, 2).map((n) => places(p.key).find((q) => q.id === n)).filter((q) => q && !q.travel && q.id !== c.place); const thing = c.find ? Acts.item(c.bring) : ''; p.brings = thing ? { item: thing, to: c.find } : null // what comes after it, what they take along
    if (this.talking && this.talking.p === p) return; if (this.will.stays(p, p.extra)) this._to(p, p.state); else this._next(p)
  }
  // on the whale there is room for two: the one who was asked along comes, if they are free
  _along (p, q, id) {
    const all = Fish.mates(this, p); const m = all.find((m) => m.id === id) || (Fish.may(p) ? null : all.find((m) => m.who.age >= 18)); p.mate = m ? m.id : ''; if (!m) { if (!Fish.may(p)) p.extra = null; return }
    m.mate = p.id; m.extra = { place: q, until: Date.now() + 1.2e6, stay: 10, run: false }; m.why = `和${p.who.name}一起去散散心`; this._next(m)
  }
  _person_at (p, id) { if (id === YOU) return this.will.place(); const at = id === HER ? this.her.place() : this.where(this.get(id)); return { who: id, does: '找' + (id === HER ? '亚托莉' : this.get(id).who.name), spots: [{ x: at.x, z: at.z, by: 1.4 }] } } // to see somebody
  _next (p) {
    this.leave(p)
    if (p.extra && !p.extra.begun) { p.extra.begun = true; this.go(p, p.extra.place, p.extra.stay, p.extra.run); return }
    while (p.then && p.then.length) { const q = p.then.shift(); if (!this._block(p).go.length || !this._open(q, Clock.real(), p)) continue; p.extra = { place: q, until: Date.now() + 1.2e6, stay: 10, run: false, begun: true }; this.go(p, q, 10, false); return }
    p.extra = null; const { block, place, why, back } = this._due(p); if (place && place.fish) this._along(p, place, (Fish.mates(this, p)[Math.floor(Math.random() * 2)] || {}).id); if (why) p.why = why; if (!place) { if (block.go.length && !back) { p.until = Date.now() + 60000; return } this.go(p, null, 0, false); return }
    this.go(p, place, block.stay || 5, !!block.run)
  }

  // ----- getting there: on foot, or by train when it is far; never any other way -----
  _spot (p, place) { const o = Planet.get(p.key); const h = Clock.real(); return place.spots.filter((s) => (!s.when || s.when(h)) && !this.on(s, p)).sort((a, b) => Walk.apart(o, p.at, a) - Walk.apart(o, p.at, b))[0] || place.spots[0] }
  leave (p) { // what they were at long enough they remember
    const done = p.place && !p.place.bed && !p.trip && p.state.kind === 'at' && p.since && Date.now() - p.since > 180000; const place = p.place; const since = p.since; p.since = 0
    if (done) this.tell({ event: 'resident_did', id: p.id, n: `did ${p.id} ${since}`, what: place.does, ward: this.ward(p), weather: Weather.told(), why: p.whyHere || '' })
  }
  _leg (p, out, run) { this._to(p, { kind: 'walk', run, leg: { key: p.key, out, t0: Date.now(), pace: run ? RUN : WALK } }) }
  there (p, now) { return p.state.kind === 'walk' && Stroll.at(p.state.leg, now).there }
  async go (p, place, stay, run) {
    if (Home.inside(p.at) && !(place && place.home)) this._dress(p, place) // before going out
    const sky = Fish.far(p, place); if (sky) { await Fish.go(this, p, place, stay, run, sky); return } const over = Rail.far(p, place); if (over) { await Rail.go(this, p, place, stay, run, over); return }
    const spot = place ? this._spot(p, place) : { ...p.door, home: true }; const o = Planet.get(p.key); if (spot.by && Walk.apart(o, p.at, spot) < spot.by + 0.6) { this._found(p, place); return } const trip = p.trip = { place, spot, stay, run, step: 'plan' }; p.goal = { spot }
    if (p.state.kind === 'in') { p.at = { ...p.door, y: this._high(p.who.home.city, p.door), yaw: p.at.yaw }; if (!place) { p.trip = p.goal = null; return } }
    if (Walk.apart(o, p.at, spot) < 0.6) { this._arrive(p); return }
    let legs = null; const out = await this.ways.find(p.key, p.at, spot); if (p.trip !== trip) return
    if (!out) { p.failed = place ? `想去${place.does.slice(0, 20)}，路走不通` : ''; p.trip = p.goal = null; if (p.state.kind === 'walk') this._stand(p); p.until = Date.now() + 60000; return }
    if (spot.by) { // up to somebody, not into them
      const far = (q) => Math.hypot(q[0] - spot.x, q[1] - spot.z); let end = null; while (out.length > 1 && far(out[out.length - 1]) < spot.by) end = out.pop()
      if (end) { const a = out[out.length - 1]; let k = 1; while (k > 0 && far([a[0] + (end[0] - a[0]) * k, a[1] + (end[1] - a[1]) * k]) < spot.by) k -= 0.05; out.push([a[0] + (end[0] - a[0]) * Math.max(0.02, k), a[1] + (end[1] - a[1]) * Math.max(0.02, k)]) }
    }
    const pace = run ? RUN : WALK; const foot = Stroll.long({ key: p.key, out }) / pace
    if (p.key === 'tokyo' && !run && !p.afoot && foot > 55) { // by train? It is hardly ever quicker on so small a planet, but one sits, and looks out of the window
      const close = (q) => Train.STOPS.map((_, i) => [Walk.apart(o, q, Train.platform(i)), i]).sort((a, b) => a[0] - b[0])[0]; const [a, i] = close(p.at); const [b, j] = close(spot); const N = Train.STOPS.length; let ride = 0; for (let k = i; k !== j; k = (k + 1) % N) ride += Train.STOPS[k].run + Train.WAIT
      if (i !== j && (a + b) * 1.3 / pace + ride + Train.ROUND / Train.TRAINS / 2 < foot * 2.8 * (p.who.rides || 1)) { const to = Train.platform(i, 1.2 * ((p.id.charCodeAt(0) % 3) - 1)); const first = await this.ways.find(p.key, p.at, to); if (p.trip !== trip) return; if (first) { legs = { out: first, on: i, off: j } } }
    }
    trip.train = legs && { on: legs.on, off: legs.off }; trip.step = 'walk'; this._to(p, { kind: 'walk', run, leg: { key: p.key, out: legs ? legs.out : out, t0: Date.now(), pace } })
  }

  async _travel (p, now) {
    const t = p.trip; const s = p.state; if (t.over) { (t.fish ? Fish : Rail).live(this, p, now); return }
    if (t.step === 'walk') {
      if (!Stroll.at(s.leg, now).there) return
      if (t.train) { t.step = 'platform'; const r = Train.rails(t.train.on); p.at.yaw = Walk.toward(Planet.get(p.key), p.at, r); this._stand(p); return }
      this._arrive(p)
    } else if (t.step === 'platform') {
      for (let k = 0; k < Train.TRAINS; k++) { const c = Train.at(now, k); if (c.stop !== t.train.on || c.open < 1 || c.waits < 3) continue; const seat = this._free(k); if (!seat) continue; t.step = 'ride'; this._to(p, { kind: 'ride', train: k, ...seat }); return }
    } else if (t.step === 'ride') {
      const c = Train.at(now, s.train); if (c.stop !== t.train.off || c.open < 1) return
      t.step = 'plan'; const at = Train.platform(t.train.off, s.car ? -1.4 : 1.4); p.at = { x: at.x, y: 64, z: at.z, yaw: p.at.yaw }; this._stand(p); t.train = null
      const out = await this.ways.find(p.key, p.at, t.spot); if (p.trip !== t) return; if (!out) { p.trip = p.goal = null; if (p.state.kind === 'walk') this._stand(p); p.until = now + 60000; return }
      t.step = 'walk'; this._to(p, { kind: 'walk', run: t.run, leg: { key: p.key, out, t0: Date.now(), pace: t.run ? RUN : WALK } })
    }
  }
  _free (train) { const taken = this.all.filter((p) => p.state.kind === 'ride' && !p.state.line && p.state.train === train); for (let car = 0; car < 2; car++) for (let seat = 0; seat < Train.SITS[car].length; seat++) if (!taken.some((p) => p.state.car === car && p.state.seat === seat)) return { car, seat }; return null }
  _stand (p) { this._to(p, { kind: 'at', x: p.at.x, y: p.at.y, z: p.at.z, yaw: p.at.yaw, pose: '', item: '' }) }
  _arrive (p) {
    const t = p.trip; p.trip = p.goal = null; if (t.place && t.place.who) { this._found(p, t.place); return }
    if (!t.place) { p.at = { ...p.door, y: this._high(p.who.home.city, p.door), yaw: p.at.yaw }; this._to(p, { kind: 'in' }); p.until = 0; return }
    this._dress(p, t.place); this._settle(p, t.place, t.spot, true); p.until = Date.now() + t.stay * 60000; p.did.push(t.place.does); p.did = p.did.slice(-8)
    if (p.mutter) { this.view.tell('resident_line', { id: p.id, text: p.mutter }); p.mutter = '' } // to themselves; heard only from close by
  }
  _found (p, place) { // come to see somebody: they are still there, or have gone a little further, or are gone
    this._hands(p, place.who); if (place.who === YOU) { this.will.came(p); return }
    this._stand(p); p.place = null; const id = place.who; p.until = Date.now() + 4000; if (this.meets.recent(p.id, id) || this.meets.start(p.id, id)) return
    const at = id === HER ? this.her.place() : this.where(this.get(id)); const o = Planet.get(p.key); p.tries = (p.tries || 0) + 1
    if (p.tries < 4 && at && Planet.of(at.x) === o && (id === HER || Home.about(this.get(id))) && !Home.inside(at) && Walk.apart(o, p.at, at) > 3) this.go(p, this._person_at(p, id), 0, false); else p.tries = 0
  }
  // what they brought along they hand over
  _hands (p, id) {
    const b = p.brings; p.brings = null; if (!b || b.to !== id) return; const name = Acts.ITEMS[b.item][0]; const q = this.get(id); p.did.push(`把${name}递给了${id === YOU ? '他' : id === HER ? '亚托莉' : q.who.name}`)
    if (id === YOU) this.gives(b.item, `${p.bond.named ? p.who.name : '对方'}把${name}递给了你`); else if (q) { q.did.push(`${p.who.name}给我带了${name}`); if (q.state.kind === 'at' && !q.trip && !q.state.item) this._to(q, { ...q.state, item: b.item }) }
  }
  found (p, id) { if (id === YOU) this._hands(p, id); if (p.trip && p.trip.place && p.trip.place.who === id) { p.trip = p.goal = null; this._stand(p); p.place = null; p.until = Date.now() + 5000 } }
  _settle (p, place, spot, tell) {
    const o = Planet.get(p.key); p.place = place; let at
    if (spot.seat) at = { x: spot.x, y: spot.y, z: spot.z, yaw: spot.yaw }; else { const q = tell ? p.at : Walk.open(o, spot); at = { x: q.x, y: Walk.high(Walk.at(o, Walk.way(o, q.x, q.z))), z: q.z, yaw: Walk.toward(o, q, spot) } }
    p.since = Date.now(); p.whyHere = p.why || ''; p.at = at; p.state = { kind: 'at', ...at, pose: spot.pose, item: spot.item, secs: spot.seat ? 0 : spot.secs, t0: Date.now() }; if (tell) this._to(p, p.state)
  }

  // ----- in words -----
  unseen (list) { return (Array.isArray(list) ? list : []).slice(0, 4).map(([id, far, side]) => { const p = this.get(id); return p && [this.called(p), Number(far) || 1, { left: '左边', right: '右边' }[side] || '前面', this.doing(p)] }).filter(Boolean) } // who is there but not in a picture (page/her_eyes.js)
  ward (p) { const at = this.where(p); if (Fish.LIST.includes(p.key)) return Planet.get(p.key).name; if (p.key !== 'tokyo') return Kyoto.near(at.x, at.z); return TokyoMap.WARDS[TokyoMap.ward(Walk.way(Planet.get(p.key), at.x, at.z))].name }
  // the same for the map, short, and without the names you have not been told
  told (p) { let s = this.doing(p).replace(/^.*?的家的/, '在家，').replace(/^(正)?在(?!家)/, ''); for (const q of this.all) if (!q.bond.named) s = s.split(q.who.name).join('熟人'); return s }
  doing (p) {
    const s = p.state; const t = p.trip; if (t && t.over) return (t.fish ? Fish : Rail).doing(p); const to = t ? (t.place ? `去${t.place.does.replace(/^(正)?(坐)?在/, '')}` : '回家') : ''
    if (s.kind === 'in') return '在家'; if (s.kind === 'ride') return `坐在电车上，${to}的路上`; if (t && t.step === 'platform') return `在站台等电车，准备${to}`
    if (t) return `${t.run ? '跑着步' : '走在路上'}，${to}`; return p.place ? p.place.does : '歇着'
  }

  // ----- meeting you -----
  // The one you stand by and look at: what you say goes to them, as it goes to ATRI otherwise (page/residents.js); no key comes before it.
  // Somebody you are with already is not lost by a small turn of the head; and whom you look at more, them or her, decides.
  beside () {
    const g = this.guest; const at = g.pos; if (this.talking || !at || (g.asleep && g.asleep())) return null; const o = g.planet(); const train = g.inCab === Train || g.inCab === S; if (g.inCab && !train) return null
    const off = (to) => { const d = Walk.toward(o, at, to) - g.yaw; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) }
    const her = this.her.place(); const hers = her && Planet.of(her.x) === o && Walk.apart(o, at, her) < 4 ? off(her) : 9
    const near = this.all.filter((p) => p.key === o.key && Home.about(p) && !Home.asleep(p) && (p.state.kind === 'ride') === train && (!train || this._aboard(p))).map((p) => {
      if (train) return [0, p]; const to = this.where(p); const kept = this.by === p; const d = Walk.apart(o, at, to); const turn = off(to)
      return [d < NEAR + (kept ? 0.8 : 0) && turn < (kept ? 1.5 : 1.1) && turn < hers + (kept ? 0.3 : 0) && Home.together(at, to) && Math.abs(to.y - at.y) < 1.8 ? turn + d * 0.2 : 99, p] }).filter(([much]) => much < 99).sort((a, b) => a[0] - b[0])[0]
    return near ? near[1] : null
  }
  _by () { const p = this.beside(); if (p === this.by) return; this.by = p; this.view.tell('resident_beside', p && { id: p.id, name: this.called(p) }) }
  begin (d) { // your first word to them, or you are about to say it
    const p = d && this.get(d.id); const g = this.guest; if (this.talking && this.talking.p === p) return
    if (!p || this.talking || !g.pos || g.planet().key !== p.key || !Home.about(p) || (p.state.kind === 'ride' ? !this._aboard(p) : Walk.apart(g.planet(), g.pos, this.where(p)) > LEFT)) { if (!this.talking) { this.by = null; this.view.tell('resident_talk', null) } return }
    this.talk(p)
  }
  _aboard (p) { const g = this.guest; const s = p.state; return s.line === 'whale' ? false : s.line === 'bullet' ? g.inCab === S && s.train === Math.floor(g.cabin / 36) && s.car === 1 : g.inCab === Train && s.train === g.cabin && s.car === 0 } // in one car with you
  talk (p) {
    if (this.meets.has(p.id)) this.meets.stop()
    this.talking = { p, since: Date.now() }; this.hold(p, this.guest.pos)
    this.by = null; this.view.tell('resident_talk', { id: p.id, name: this.called(p) })
  }
  // ----- stopped for somebody, whatever they were at, and on again -----
  free (p) { return !p.held && !p.date && !(this.talking && this.talking.p === p) && !Home.asleep(p) && ((p.state.kind === 'walk' && !!p.trip) || (p.state.kind === 'at' && !p.trip)) }
  hold (p, to) {
    const s = p.state; const at = this.where(p); if (s.kind === 'walk') { p.held = s; p.since0 = Date.now() } else if (s.kind !== 'at' || /sit|floor|sleep/.test(s.pose || '')) return; else p.held = s
    p.at = { ...at, yaw: Walk.toward(Planet.get(p.key), at, to) }; this._stand(p)
  }
  pose (p, pose, item) { if (p.held) this._to(p, { ...p.state, pose, item, t0: Date.now() }) }
  release (p) {
    const s = p.held; p.held = null; if (!s) { p.until = Math.max(p.until || 0, Date.now() + 15000); return }
    if (s.kind === 'at') { p.at = { x: s.x, y: s.y, z: s.z, yaw: s.yaw }; this._to(p, s); p.until = Math.max(p.until || 0, Date.now() + 15000); return }
    const { leg, run } = s; const at = p.at; const rest = Stroll.ready(leg); const far = Math.max(0, (p.since0 - leg.t0) / 1000 * leg.pace); const out = [[at.x, at.z], ...leg.out.filter((_, i) => rest.upto[i] > far)]
    this._to(p, { kind: 'walk', run, leg: { key: leg.key, out: out.length > 1 ? out : [out[0], out[0]], t0: Date.now(), pace: leg.pace } })
  }
  greet (p) { this.view.tell('resident_nod', { id: p.id, stage: Math.max(2, p.bond.stage), text: '' }) }
  _ask (p, kind, text, more) {
    this.tell({ event: 'resident_ask', kind, id: p.id, text, ...more, ...this._now(p), doing: p.held ? `${this.doing({ ...p, state: p.held })}，被对方叫住停了下来` : this.doing(p), why: p.why || '', mood: p.mood || '', plan: this._block(p).name })
  }
  said (d) { const t = this.talking; if (!t || !d || typeof d.text !== 'string') return; const text = d.text.trim().slice(0, 300); if (text) { t.spoke = true; this.will.yours(t); this._ask(t.p, 'talk', text) } } // from the window
  answer (c) { const p = this.get(c.id); if (p && c.act) c.act = this.moves(p, c.act); if (p && c.kind === 'notice') { this.notice.answer(p, c); return } if (!p || !this.talking || this.talking.p !== p) return; this.will.heard(this.talking, c.text); if (c.lead) this.will.lead(p, c.lead); if (c.kind === 'quiet' && !c.text) { if (c.act) this.view.tell('resident_act', { id: p.id, act: c.act, you: true }); return }
    this.view.tell('resident_say', { id: p.id, text: String(c.text || '').slice(0, 400), act: c.act || '', end: !!c.end, voiced: !!c.voiced }); if (c.end) this.talking.ends = Date.now() + (c.voiced ? 7000 : 4000) + String(c.text).length * 120 }
  bonds (all) { for (const p of this.all) if (all[p.id]) { const was = this.called(p); p.bond = { ...p.bond, ...all[p.id] }; this.view.tell('resident', this._shown(p)); if (this.talking && this.talking.p === p && was !== this.called(p)) this.view.tell('resident_talk', { id: p.id, name: this.called(p) }) } }
  _talk () {
    const t = this.talking; const g = this.guest; const o = g.pos && g.planet()
    if (t) { const at = this.where(t.p); const p = t.p; if (!g.pos || o.key !== p.key || (t.ends && Date.now() > t.ends) || (!t.spoke && Date.now() - (t.typed || t.since) > 40000) || (p.state.kind === 'ride' ? !this._aboard(p) : Walk.apart(o, g.pos, at) > LEFT)) this.bye(); return }
    this._by(); if (!g.pos) return
    for (const p of this.all) { // paths that cross: they notice, and after a few times know your face
      if (p.key !== o.key || !Home.about(p) || !Home.together(g.pos, this.where(p))) continue; const d = Walk.apart(o, g.pos, this.where(p)); if (d > 4.5 || Date.now() - p.met < 6e5) continue
      p.met = Date.now(); this.tell({ event: 'resident_met', id: p.id }); if (this._near(p).includes(HER) && Date.now() - (p.saw || 0) > 3 * 36e5) { p.saw = Date.now(); this.saw('walk', [p]) } if (p.bond.stage > 0) this.view.tell('resident_nod', { id: p.id, stage: p.bond.stage, text: p.bond.stage > 1 && p.who.hello ? p.who.hello[p.bond.stage > 3 ? 1 : 0] || '' : '' })
    }
  }
  bye () { // either of you has left
    const t = this.talking; if (!t) return; this.talking = null; const p = t.p; this.view.tell('resident_talk', null)
    if (p.state.kind !== 'ride') this.release(p); if (!t.spoke) return // not a word was said
    this.tell({ event: 'resident_ask', kind: 'part', id: p.id })
    p.asked = Math.min(p.asked, Date.now() - (this.set.think_every_minutes - 1) * 60000) // what was said may change what comes next
  }
  // You and she, before the eyes of those who are near: only they know of it
  saw (what, who = this.all) {
    const g = this.guest; if (!g.pos) return; const o = g.planet(); const there = who.filter((p) => p.key === o.key && Home.about(p) && Home.together(g.pos, this.where(p)) && Walk.apart(o, g.pos, this.where(p)) < 9); if (!there.length) return
    this.tell({ event: 'resident_saw', what, who: there.map((p) => p.id), n: `saw ${Date.now()}`, ward: this.ward(there[0]), weather: Weather.told() })
  }
}
module.exports = { Residents }
