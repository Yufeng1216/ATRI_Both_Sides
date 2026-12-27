// Whatever takes a while says so, everywhere alike: three dots (wait.css). A place that is not there yet has them on the grey cover
// (index.html, home.js), the choice at the door too (choice.html); another season, the whale circling till the city is up: a line at the top,
// Wait.say; somebody thinking of an answer: the dots in their bubble, Wait.think.
'use strict'
window.Wait = (() => {
  const DOTS = '<i></i><i></i><i></i>'; const W = {}; let line = null; let over = null
  const box = () => { if (!line) { line = document.createElement('div'); line.id = 'wait'; line.innerHTML = `<span></span><b class="dots small">${DOTS}</b>`; document.body.append(line); void line.offsetWidth } return line }
  W.say = (text, still) => { const l = box(); l.firstChild.textContent = text; l.firstChild.hidden = !text; l.classList.add('on'); clearInterval(over); over = setInterval(() => { if (!still()) { clearInterval(over); l.classList.remove('on') } }, 150) } // as long as still()
  W.think = (e) => { e.innerHTML = `<span hidden>…</span><b class="dots small">${DOTS}</b>` } // (whoever reads the bubble still finds "…")
  return W
})()
