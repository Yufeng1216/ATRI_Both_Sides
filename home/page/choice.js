// 平面 or VR, in a frame of its own (choice.html, hung up by vr_choice.js): another process than the world's, so it moves smoothly while the world
// behind is being put up. Mouse, arrow keys and Enter, or the pad's stick and A. It only asks and tells; what comes of it is vr_choice.js's.
/* global ChoiceScene */
'use strict'
;(() => {
  if (/over/.test(location.search)) document.body.classList.add('gone', 'once')
  const home = window.parent; const tell = (m) => home.postMessage(m, '*'); const make = (name, into, html = '') => { const e = document.createElement('div'); e.className = name; e.innerHTML = html; into.append(e); return e }
  const S = { can: false, pad: false, said: '' }; let now = -1; let chosen = -1; let seen = 0; let was = null
  make('back', document.body, '<div class="dots"><i></i><i></i><i></i></div>'); const sides = ['flat', 'vr'].map((k) => make('side ' + k, document.body)); const insides = sides.map((s) => make('in', s)); const [flat, vr] = sides
  const evening = make('scene evening', insides[0], ChoiceScene.flat()); make('scene paper', insides[1], ChoiceScene.flat()); const night = make('scene night deep', insides[1], ChoiceScene.deep()); void evening
  make('name', insides[0], '平面'); make('name', insides[1], 'VR'); const word = make('word', insides[1]); const sheets = [...night.children].map((e) => [e, +e.dataset.far])
  const slide = (a, b = a) => { flat.style.setProperty('--d', a + 'vw'); vr.style.setProperty('--d', b + 'vw') }
  const can = () => S.can && S.pad
  const draw = () => {
    if (chosen >= 0) slide(-70, 70); else slide(now === 0 ? 7 : now === 1 ? -7 : 0); sides.forEach((s, i) => s.classList.toggle('lit', i === now)); vr.classList.toggle('can', can()); document.body.classList.toggle('chosen', chosen >= 0)
    const say = S.said || (S.can ? S.pad ? '' : '按一下手柄' : '还没连上头显'); const on = now === 1 && chosen < 0 && !!say; if (say) word.textContent = say; word.classList.toggle('on', on)
  }
  const pick = (i, hand) => { if (chosen >= 0) return; now = i; S.said = ''; if (i === 0) { tell({ pick: 0 }) } else { draw(); if (S.can && (S.pad || hand === 'mouse')) tell({ pick: 1 }) } }
  const touched = () => { const t = performance.now(); if (t - seen > 200) { seen = t; tell({ touched: 1 }) } }
  const over = (i) => { touched(); if (chosen < 0 && now !== i) { now = i; draw() } }
  const key = (code) => { touched(); if (/ArrowLeft|KeyA/.test(code)) over(0); else if (/ArrowRight|KeyD/.test(code)) over(1); else if (/Enter|Space/.test(code)) pick(Math.max(0, now), 'mouse') }
  sides.forEach((s, i) => { s.addEventListener('pointerenter', () => over(i)); s.addEventListener('click', () => pick(i, 'mouse')) })
  window.addEventListener('keydown', (e) => { if (/Arrow|Enter|Space/.test(e.code)) e.preventDefault(); if (!e.repeat) key(e.code) })
  window.addEventListener('pointermove', (e) => { touched(); if (can()) { const x = e.clientX / innerWidth - 0.5; const y = e.clientY / innerHeight - 0.5; for (const [s, far] of sheets) s.style.transform = `translate(${-x * far}px, ${-y * far * 0.5}px)` } }) // only that side has any depth
  window.addEventListener('message', (e) => {
    if (e.source !== home) return; const m = e.data || {}; if (m.key) return key(m.key)
    if ('can' in m) S.can = m.can; if ('said' in m) S.said = m.said; if ('chosen' in m) { chosen = m.chosen; if (chosen >= 0) now = chosen } if (m.gone) document.body.classList.add('gone', ...(m.once ? ['once'] : [])); draw()
  })
  setInterval(() => {
    const g = [...navigator.getGamepads()].find((q) => q && q.connected && q.mapping === 'standard'); if (!!g !== S.pad) { S.pad = !!g; draw() }
    if (g) { const d = [g.buttons[0].pressed, g.buttons[14].pressed || g.axes[0] < -0.5, g.buttons[15].pressed || g.axes[0] > 0.5]; if (was) { if (d[1] && !was[1]) over(0); if (d[2] && !was[2]) over(1); if (d[0] && !was[0]) { touched(); pick(Math.max(0, now), 'pad') } } was = d }
  }, 40)
  slide(-70, 70); requestAnimationFrame(() => requestAnimationFrame(() => { void flat.offsetWidth; tell({ hello: 1 }); draw() }))
})()
