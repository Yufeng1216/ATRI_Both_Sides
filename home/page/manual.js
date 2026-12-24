// The gear in the corner and the book of keys. The gear turns and lets out the tools (sound, hour, umbrella, scooter, the book); put
// away, a tool still shows itself for a moment when its key is struck. Every tool says under its icon what it is turned with, on whatever
// is in your hands just now: the keyboard, or a pad as soon as one is connected (gamepad.js: a pad alone must do for everything).
// / or the pad's Menu button: the gear and the book together. The book is a menu of black slabs and cut-out letters (manual.css): a new key is one more line in PANELS, a new
// tool one more in CAPS.
/* global Pad */
'use strict'
const Manual = (() => {
  const M = {}; const corner = document.getElementById('corner'); const make = (tag, name, text, into) => { const e = document.createElement(tag); if (name) e.className = name; if (text) e.textContent = text; if (into) into.append(e); return e }
  // under the icon: [keyboard, pad]; beside its slider: before it, after it, at the end
  const CAPS = {
    gear: { under: ['/', 'Menu'] },
    sound: { under: ['- =', '十字 ↑↓'], ends: [['-', '↓'], ['=', '↑']], back: ['N', 'LT ←'], says: '静音' },
    dial: { under: ['[ ]', '十字 ←→'], ends: [['[', '←'], [']', '→']], back: ['\\', 'LT →'], says: '电脑时间' },
    brolly: { under: ['1', 'LT ↑'] }, scoot: { under: ['2', 'LT ↓'] }, book: { under: ['/', 'Menu'] }
  }
  // what | on the keyboard | on a pad; every word is drawn as a key, but + / and what begins with ~
  const PANELS = [
    ['走走看看', 'move', ['走路|W A S D|左摇杆', '看四周|鼠标|右摇杆', '跑|Shift|按下左摇杆', '跳|空格|A', '视角 放大 / 缩小|滚轮|LT + 右摇杆', '第一 / 第三人称|~滚到最近|按下右摇杆', '去用别的窗口|Esc|Esc', '回到这里|~点一下画面|~点一下画面']],
    ['互动', 'act', ['互动、开门|E|X', '摸摸头|Q|Y', '抱抱|F|B', '挥手|左键|RT', '换楼层、下一站|右键|LT']],
    ['说话', 'talk', ['说一句|V|LB', '打字|T|~用 LB 说', '一直语音|C|RB', '结束聊天|Esc|B']],
    ['地图', 'map', ['大地图|M|View', '选地点带路|~点一下|左摇杆 A', '转动|~拖动|右摇杆', '放大 / 缩小|滚轮|RT / LT', '收起小地图|H|LT + View']],
    ['我的车', 'car', ['上车 / 下车|E|X', '油门|W|RT', '刹车、倒车|S|LT', '转向|A D|左摇杆', '自动驾驶|Q|Y', '喇叭|F|B', '叫车过来|3|LT + Y']],
    ['小工具', 'tools', ['声音 小 / 大|- =|↓ ↑', '静音|N|LT + ←', '时间 早 / 晚|[ ]|← →', '回到电脑时间|\\|LT + →', '伞|1|LT + ↑', '滑板车|2|LT + ↓', '手柄震动 开 / 关|0|LT + B', '这本手册|/|Menu']]
  ]
  const both = (into, tag, name, [k, p]) => { make(tag, name + ' k', k, into); make(tag, name + ' p', p, into) } // the page shows the one that fits
  const keys = (into, text, pad) => { const words = text.length === 1 ? [text] : text.startsWith('~') ? [text] : text.split(' '); for (const w of words) { if (w.startsWith('~')) make('span', 'plain', w.slice(1), into); else if (words.length > 1 && /^[+/]$/.test(w)) make('span', 'plain', w, into); else make('kbd', pad && /^[ABXY]$/.test(w) ? 'round ' + w : '', w, into) } }

  const icon = (id, title, path) => { const l = make('label', 'tool'); l.id = id; l.title = title; l.innerHTML = `<svg viewBox="0 0 24 24">${path}</svg>`; return l }
  const teeth = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const at = (r, a) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`; const a = k * Math.PI / 4; return `${k ? 'L' : 'M'}${at(6.6, a - 0.27)}L${at(9.4, a - 0.17)}L${at(9.4, a + 0.17)}L${at(6.6, a + 0.27)}` }).join('')
  const gear = icon('gear', '工具', `<path d="${teeth}z"/><circle cx="12" cy="12" r="2.600"/>`); corner.prepend(gear)
  const book = icon('book', '按键手册', '<path d="M12 6.500c-2.500-1.800-5.500-2-8.500-1.500v13c3-.5 6-.3 8.500 1.500 2.500-1.800 5.500-2 8.500-1.500V5c-3-.5-6-.3-8.500 1.500zM12 6.500v13"/>'); corner.append(book)
  for (const id in CAPS) {
    const tool = document.getElementById(id); if (!tool) continue; const c = CAPS[id]; both(tool, 'i', 'cap', c.under); const pop = tool.querySelector('span'); if (!pop) continue
    const slider = pop.querySelector('input'); const [low, high] = c.ends.map((e) => { const s = make('em'); both(s, 'i', 'key', e); return s }); slider.before(low); slider.after(high); const end = make('em', 'back', '', pop); both(end, 'i', 'key', c.back); end.append(c.says)
  }

  const page = make('div', '', '', document.body); page.id = 'manual'; const slash = make('div', 'slash', '', page); for (let k = 0; k < 3; k++) make('i', '', '', slash); make('div', 'tape', '', page); const whole = make('div', 'whole', '', page); make('div', 'loud', 'KEYS', whole); const title = make('h1', '', '', whole); for (const c of '按键手册') make('i', '', c, title); const which = make('div', 'which', '', whole); make('b', 'k', '键盘鼠标', which); make('b', 'p', '手柄', which); const sheet = make('div', 'sheet', '', whole)
  for (const [title, name, rows] of PANELS) { const panel = make('section', name, '', sheet); make('h2', '', title, panel); for (const r of rows) { const [does, k, p] = r.split('|'); const row = make('div', 'row', '', panel); make('b', '', does, row); keys(make('i', 'k', '', row), k); keys(make('i', 'p', '', row), p, true) } }
  let open = false; let out = false
  M.gear = (on = !out) => { out = on; corner.classList.toggle('out', on); if (!on) M.open(false) }
  M.open = (on = !open) => { open = on; page.classList.toggle('on', on); book.classList.toggle('used', on) }
  M.key = (code) => { if (code === 'Slash') { const on = !open; M.gear(on); M.open(on) } else if (code === 'Escape' && open) M.open(false); else return false; return true }
  M.shown = () => open
  gear.addEventListener('click', (e) => { e.preventDefault(); M.gear() }); book.addEventListener('click', (e) => { e.preventDefault(); M.open() }); page.addEventListener('click', (e) => { if (!e.target.closest('.which')) M.open(false) })
  which.addEventListener('click', () => page.classList.toggle('other')) // the other one's keys, to look at
  const hands = () => { document.body.classList.toggle('pad', Pad.on); page.classList.remove('other') }; Pad.changed(hands); hands()
  return M
})()
window.Manual = Manual
