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
  window.addEventListener('error', (e) => { if (/creating WebGL context/i.test(e.message || '')) again() })
})()
