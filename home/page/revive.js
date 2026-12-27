// When the graphics card lets go of the window (its driver starts anew, or Edge ends a card process that hung), all that was
// on the card is gone and the picture would stay black. Back to the white start screen then, and the page begins again by itself.
'use strict'
;(() => {
  const KEY = 'revived'; let due = false
  function again () {
    if (due) return; due = true; if (document.body) document.body.classList.remove('ready')
    const now = Date.now(); let last = []; try { last = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter((t) => now - t < 300000); sessionStorage.setItem(KEY, JSON.stringify([...last, now])) } catch {}
    setTimeout(() => location.reload(), last.length < 3 ? 1200 : 30000) // not over and over when the card is really busy
  }
  window.addEventListener('webglcontextlost', again, true)
  // The page goes (another festival, a new start): all it has on the card is given back at once. Left to itself Edge keeps it until some later
  // tidying up, while the next page already fills the card anew: after two or three changes there was no room left and the window died.
  window.addEventListener('pagehide', () => {
    due = true; for (const c of document.querySelectorAll('canvas')) { const gl = c.getContext('webgl2') || c.getContext('webgl'); const e = gl && gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); c.width = c.height = 1 }
  })
  window.addEventListener('error', (e) => { if (/creating WebGL context/i.test(e.message || '')) again() })
})()
