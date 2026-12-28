// When the graphics card lets go of the window (its driver starts anew, or Edge ends a card process that hung), all that was
// on the card is gone and the picture would stay black. Back to the white start screen then, and the page begins again by itself.
'use strict'
;(() => {
  const KEY = 'revived'; let due = false; let told = 0
  const tell = (why) => { try { if (told++ < 20) navigator.sendBeacon('/trouble', String(why).slice(0, 1500)) } catch {} } // into data/home/home.log (view.js): else nobody ever learns what went wrong in here
  window.Revive = { tell }
  function again () {
    if (due) return; due = true; tell('the graphics card has let go of the window'); if (document.body) document.body.classList.remove('ready')
    const now = Date.now(); let last = []; try { last = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter((t) => now - t < 300000); sessionStorage.setItem(KEY, JSON.stringify([...last, now])) } catch {}
    setTimeout(() => location.reload(), last.length < 3 ? 1200 : 30000) // not over and over when the card is really busy
  }
  window.addEventListener('webglcontextlost', again, true)
  // The page goes (another festival, a new start): all it has on the card is given back at once. Left to itself Edge keeps it until some later
  // tidying up, while the next page already fills the card anew: after two or three changes there was no room left and the window died.
  window.addEventListener('pagehide', () => {
    try { navigator.sendBeacon('/bye') } catch {} // who goes without this word has died (app/features/home.py opens the window again)
    due = true; for (const c of document.querySelectorAll('canvas')) { const gl = c.getContext('webgl2') || c.getContext('webgl'); const e = gl && gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); c.width = c.height = 1 }
  })
  window.addEventListener('unhandledrejection', (e) => tell((e.reason && e.reason.stack) || e.reason))
  window.addEventListener('error', (e) => { if (e.message) tell((e.error && e.error.stack) || e.message); if (/creating WebGL context/i.test(e.message || '')) again() })
})()
