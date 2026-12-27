// The book in the corner (Menu) and the page of keys and settings. The book lets out the tools (sound, hour, umbrella, scooter, Setting); put
// away, a tool still shows itself for a moment when its key is struck. Every tool says under its icon what it is turned with, on whatever
// is in your hands just now: the keyboard, or a pad as soon as one is connected (gamepad.js: a pad alone must do for everything).
// / or the pad's Menu button: the tools and the page together. The page is a menu of cut-out letters, a list and a slab (manual.css): a new key is one more line in
// PANELS, a new tool one more in CAPS.
/* global Redress, Season, Pad, Globe, Car, Vr */
'use strict'
const Manual = (() => {
  const M = {}; const corner = document.getElementById('corner'); const make = (tag, name, text, into) => { const e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; if (into) into.append(e); return e }
  // under the icon: [keyboard, pad]; beside its slider: before it, after it, at the end
  const CAPS = {
    menu: { under: ['Menu', 'Menu'] },
    sound: { under: ['- =', '十字 ↑↓'], ends: [['-', '↓'], ['=', '↑']], back: ['N', 'LT ←'], says: '静音' },
    dial: { under: ['[ ]', '十字 ←→'], ends: [['[', '←'], [']', '→']], back: ['\\', 'LT →'], says: '电脑时间' },
    brolly: { under: ['1', 'LT ↑'] }, scoot: { under: ['2', 'LT ↓'] }, setting: { under: ['Setting', 'Setting'] }, enter: { under: ['Home', 'LT Menu'] }, leave: { under: ['End', 'LT Menu'] }
  }
  // what | on the keyboard | on a pad; every word is drawn as a key, but + / and what begins with ~
  const PANELS = [
    ['走走看看', 'move', ['走路|W A S D|左摇杆', '看四周|鼠标|右摇杆', '跑|Shift|按下左摇杆', '跳|空格|A', '视角 放大 / 缩小|滚轮|LT + 右摇杆', '第一 / 第三人称|~滚到最近|按下右摇杆', '去用别的窗口|Esc|Esc', '回到这里|~点一下画面|~点一下画面']],
    ['互动', 'act', ['互动、开门|E|X', '摸摸头|Q|Y', '抱抱|F|B', '挥手|左键|RT', '换楼层、下一站|右键|LT']],
    ['说话', 'talk', ['说一句|V|LB', '打字|T|~用 LB 说', '一直语音|C|RB', '结束聊天|Esc|B']],
    ['地图', 'map', ['大地图|M|View', '选地点带路|~点一下|左摇杆 A', '转动|~拖动|右摇杆', '放大 / 缩小||RT / LT', '收起小地图|H|LT + View']],
    ['我的车', 'car', ['上车 / 下车|E|X', '油门|W|RT', '刹车、倒车|S|LT', '转向|A D|左摇杆', '自动驾驶|Q|Y', '首都高 下一个出口|E|X', '喇叭|F|B', '叫车过来|3|LT + Y']],
    ['小工具', 'tools', ['声音 小 / 大|- =|↓ ↑', '静音|N|LT + ←', '时间 早 / 晚|[ ]|← →', '回到电脑时间|\\|LT + →', '伞|1|LT + ↑', '滑板车|2|LT + ↓', '手柄震动 开 / 关|0|LT + B', '进入世界 / 退出|Home / End|LT + Menu']]
  ]
  PANELS.push(['设置', 'set', []]) // what one can choose: rows of its own, below
  const both = (into, tag, name, [k, p]) => { make(tag, name + ' k', k, into); make(tag, name + ' p', p, into) } // the page shows the one that fits
  const keys = (into, text, pad) => { const words = text.length === 1 ? [text] : text.startsWith('~') ? [text] : text.split(' '); for (const w of words) { if (w.startsWith('~')) make('span', 'plain', w.slice(1), into); else if (words.length > 1 && /^[+/]$/.test(w)) make('span', 'plain', w, into); else make('kbd', pad && /^[ABXY]$/.test(w) ? 'round ' + w : '', w, into) } }

  const icon = (id, title, path) => { const l = make('label', 'tool'); l.id = id; l.title = title; l.innerHTML = `<svg viewBox="0 0 24 24">${path}</svg>`; return l }
  const teeth = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const at = (r, a) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`; const a = k * Math.PI / 4; return `${k ? 'L' : 'M'}${at(6.6, a - 0.27)}L${at(9.4, a - 0.17)}L${at(9.4, a + 0.17)}L${at(6.6, a + 0.27)}` }).join('')
  const GEAR = `<path d="${teeth}z"/><circle cx="12" cy="12" r="2.600"/>`; const BOOK = '<path d="M12 6.500c-2.500-1.800-5.500-2-8.500-1.500v13c3-.5 6-.3 8.500 1.500 2.500-1.800 5.500-2 8.500-1.500V5c-3-.5-6-.3-8.500 1.500zM12 6.500v13"/>'
  const menu = icon('menu', 'Menu', BOOK); corner.prepend(menu) // the book outside: lets the tools out
  const setting = icon('setting', 'Setting', GEAR); corner.append(setting) // the gear among them: the page with what one can choose
  const enter = icon('enter', '进入世界', '<path d="M13 4h6v16h-6M4 12h10.500M10.500 8l4 4-4 4"/>'); const leave = icon('leave', '退出', '<path d="M11 4H5v16h6M9.500 12H20M16 8l4 4-4 4"/>'); corner.append(enter, leave) // the way in while you only look on; the way out for both of you
  for (const id in CAPS) {
    const tool = document.getElementById(id); if (!tool) continue; const c = CAPS[id]; both(tool, 'i', 'cap', c.under); const pop = tool.querySelector('span'); if (!pop) continue
    const slider = pop.querySelector('input'); const [low, high] = c.ends.map((e) => { const s = make('em'); both(s, 'i', 'key', e); return s }); slider.before(low); slider.after(high); const end = make('em', 'back', '', pop); both(end, 'i', 'key', c.back); end.append(c.says)
  }

  // On the left the names one under the other, large and aslant; on the right one slab with the keys of the one that is lit.
  const page = make('div', '', '', document.body); page.id = 'manual'; const slash = make('div', 'slash', '', page); for (let k = 0; k < 3; k++) make('i', '', '', slash); make('div', 'tape', '', page); const whole = make('div', 'whole', '', page)
  const left = make('div', 'left', '', whole); const title = make('h1', '', '', left); for (const c of '按键手册') make('i', '', c, title); const list = make('nav', '', '', left)
  const slab = make('div', 'slab', '', whole); const loud = make('div', 'loud', '', slab); const head = make('div', 'head', '', slab); const name = make('h2', '', '', head); const which = make('div', 'which', '', head); make('b', 'k', '键盘鼠标', which); make('b', 'p', '手柄', which); const sheet = make('div', 'sheet', '', slab)
  const items = []; const sheets = []; let now = 0
  PANELS.forEach(([title, id, rows], n) => {
    const item = make('a', '', '', list); make('b', '', title, item); items.push(item); const panel = make('section', id, '', sheet); sheets.push(panel); item.addEventListener('pointerenter', () => turn(n)); item.addEventListener('click', () => turn(n))
    rows.forEach((r, i) => { const [does, k, p] = r.split('|'); const row = make('div', 'row', '', panel); row.style.setProperty('--i', i); make('b', '', does, row); keys(make('i', 'k', '', row), k); keys(make('i', 'p', '', row), p, true) })
  })
  // ----- the settings: up and down goes from row to row, left and right through what there is; it counts when the book is shut -----
  const SET = PANELS.findIndex(([, id]) => id === 'set'); let line = -1; let theirs = []; const chosen = { ...Season.pick }; let changed = false
  const rowsOf = () => [
    { title: '东京的季节', now: chosen.season || '', of: [['', '跟着电脑日历'], ...['winter', 'sakura', 'green', 'summer', 'autumn'].map((k) => [k, Season.TITLE[k]])], set: (v) => { chosen.season = v; changed = true } },
    { title: '节日的街景', now: chosen.fest || '', of: [['', '跟着电脑日历'], ['none', '不要'], ...Season.FESTS.map((k) => [k, Season.FEST[k]])], set: (v) => { chosen.fest = v; changed = true } },
    { title: '回到电脑时钟的样子', go: () => { chosen.season = chosen.fest = ''; changed = true; M.say('clock', null); M.open(false) } },
    ...(window.Vr && (Vr.can || Vr.on) ? [{ title: 'VR', word: Vr.on ? '回到平面' : '戴上头显', go: () => { M.open(false); if (Vr.on) Vr.stop(); else Vr.start().catch((e) => console.warn('VR: ' + e.message)) } }, { title: 'VR 走动时边缘变暗', now: Vr.set.edge ? 'on' : 'off', of: [['on', '开'], ['off', '关']], set: (v) => { Vr.set.edge = v === 'on'; Vr.keep() } }] : []), // (vr.js)
    ...theirs.map((s) => ({ title: s.title, now: s.now, of: s.of, set: (v) => { s.now = v; M.say('setting', { name: s.name, value: v }) } }))
  ]
  const draw = () => {
    const into = sheets[SET]; into.textContent = ''; rowsOf().forEach((r, i) => {
      const e = make('div', 'row pick' + (i === line ? ' lit' : ''), '', into); e.style.setProperty('--i', i); make('b', '', r.title, e); const v = make('i', 'value', '', e)
      if (r.go) { make('button', '', r.word || '回到现在', v).addEventListener('click', r.go) } else { const step = (d) => () => { line = i; move(d) }; make('button', '', '‹', v).addEventListener('click', step(-1)); make('span', '', (r.of.find(([k]) => k === r.now) || r.of[0] || ['', ''])[1], v); make('button', '', '›', v).addEventListener('click', step(1)) }
    }); make('div', 'note', changed ? '合上手册就换上' : '', into)
  }
  const move = (d) => { const r = rowsOf()[line]; if (!r) return; if (r.go) { if (d > 0) r.go(); return } const n = r.of.findIndex(([k]) => k === r.now); r.set(r.of[(n + d + r.of.length) % r.of.length][0]); draw() }
  M.fresh = () => draw(); M.settings = (all) => { theirs = Array.isArray(all) ? all : []; draw() }
  const apply = () => { if (!changed) return; changed = false; Redress.pick({ ...chosen }) } // the streets change their dress round you (redress.js)
  M.on = () => open && now === SET && line >= 0; M.enter = () => { if (open && now === SET) { if (line < 0) { line = 0; draw() } else move(1); return true } return false }
  draw()
  const tips = make('div', 'tips', '', slab); keys(make('i', 'k', '', tips), '↑ ↓ ~换一页'); keys(make('i', 'k', '', tips), '← → ~看手柄的'); keys(make('i', 'k', '', tips), '/ ~合上'.replace('/', '／')); keys(make('i', 'p', '', tips), '↑ ↓ ~换一页', true); keys(make('i', 'p', '', tips), '← → ~看键盘的', true); keys(make('i', 'p', '', tips), 'B ~合上', true)
  function turn (n) { line = -1; if (sheets[SET]) draw(); n = (n + PANELS.length) % PANELS.length; now = n; items.forEach((e, i) => { e.classList.toggle('lit', i === n); e.style.setProperty('--far', Math.abs(i - n)) }); sheets.forEach((e, i) => e.classList.toggle('lit', i === n)); name.textContent = PANELS[n][0]; loud.textContent = PANELS[n][1].toUpperCase(); slab.classList.remove('turned'); void slab.offsetWidth; slab.classList.add('turned') }
  turn(0)
  let open = false; let out = false
  M.gear = (on = !out) => { out = on; corner.classList.toggle('out', on); if (!on) M.open(false) }
  M.open = (on = !open) => { if (on && !open) turn(PANELS.findIndex(([, id]) => id === (Globe.big() ? 'map' : Car.on ? 'car' : 'move'))); open = on; // it opens where you are just now
    page.classList.toggle('on', on); setting.classList.toggle('used', on); if (!on) apply() }
  let gone = 0; const inside = () => document.body.classList.contains('you')
  M.door = (way = inside() ? 'out' : 'in') => { if (Vr.on) { Vr.stop(); return } if (way === 'in' && inside() || performance.now() - gone < 3000) return; gone = performance.now(); M.say('door', way) }; M.say = () => {} // home.js says it on
  enter.addEventListener('click', (e) => { e.preventDefault(); M.door('in') }); leave.addEventListener('click', (e) => { e.preventDefault(); M.door('out') })
  M.key = (code) => { if (code === 'Home' || code === 'End') M.door(code === 'Home' ? 'in' : 'out'); else if (code === 'Slash') { const on = !open; M.gear(on); M.open(on) } else if (code === 'Escape' && open) M.open(false); else if (code === 'Enter' && M.enter()) return true; else if (M.on() && /^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(code)) M.go(/Left|KeyA/.test(code) ? -1 : /Right|KeyD/.test(code) ? 1 : 0, /Up|KeyW/.test(code) ? -1 : /Down|KeyS/.test(code) ? 1 : 0); else if (open && now === SET && /^(ArrowRight|KeyD)$/.test(code)) M.enter(); else if (open && /^(ArrowUp|KeyW)$/.test(code)) turn(now - 1); else if (open && /^(ArrowDown|KeyS)$/.test(code)) turn(now + 1); else if (open && /^(Arrow(Left|Right)|Key[AD])$/.test(code)) page.classList.toggle('other'); else return false; return true }
  M.go = (x, y) => { if (y) { line += y; if (line < 0 || line >= rowsOf().length) { const n = now + Math.sign(y); line = -1; if (y > 0) turn(n); else draw() } else draw() } else if (x) move(x) }
  let rested = 0
  M.stick = (x, y, t) => { if (Math.max(Math.abs(x), Math.abs(y)) < 0.5) { rested = 0; return } if (t < rested) return; rested = t + (rested ? 190 : 380); if (M.on()) { if (Math.abs(y) > Math.abs(x)) M.go(0, Math.sign(y)); else M.go(Math.sign(x), 0); return } if (now === SET && x > 0.5 && Math.abs(x) > Math.abs(y)) { M.enter(); rested = t + 500; return } if (Math.abs(y) > Math.abs(x)) turn(now + Math.sign(y)); else { page.classList.toggle('other'); rested = t + 900 } } // the pad's stick or cross
  M.shown = () => open
  menu.addEventListener('click', (e) => { e.preventDefault(); M.gear() }); setting.addEventListener('click', (e) => { e.preventDefault(); if (open && now === SET) M.open(false); else { M.open(true); turn(SET) } }); page.addEventListener('click', (e) => { if (!e.target.closest('.which, nav a, .slab')) M.open(false) }); page.addEventListener('wheel', (e) => { e.stopPropagation(); const t = performance.now(); if (t > rested) { rested = t + 160; turn(now + Math.sign(e.deltaY)) } }, { passive: true })
  which.addEventListener('click', () => page.classList.toggle('other')) // the other one's keys, to look at
  const hands = () => { document.body.classList.toggle('pad', Pad.on); page.classList.remove('other') }; Pad.changed(hands); hands()
  return M
})()
window.Manual = Manual
