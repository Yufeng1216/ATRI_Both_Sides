// The frame of the little globe, as round a picture in a comic: white paper, a line of ink that is not equally thick all round,
// its shadow to the lower right in dots. The large map (M) goes without. globe.js hangs it over the glass and under the pins.
'use strict'
window.GlobeFrame = (() => {
  const INK = '#2b3648'; const PAPER = '#f7fafd'; const T = Math.PI * 2; const f = (v) => v.toFixed(2)
  const round = (r, n = 48) => { const p = Array.from({ length: n }, (_, i) => { const a = i / n * T; const q = r(a); return [Math.cos(a) * q, Math.sin(a) * q] }); return `M${p.map((q, i) => { const m = p[(i + 1) % n]; return `${i ? 'Q' : ''}${i ? `${f(q[0])} ${f(q[1])} ` : ''}${f((q[0] + m[0]) / 2)} ${f((q[1] + m[1]) / 2)}` }).join('')}Q${f(p[0][0])} ${f(p[0][1])} ${f((p[0][0] + p[1][0]) / 2)} ${f((p[0][1] + p[1][1]) / 2)}Z` }
  const heavy = (a) => (1 + Math.cos(a - 0.9)) / 2 // the ink is thickest at the lower right
  const ring = (out, in_, color) => `<path fill="${color}" fill-rule="evenodd" d="${round(out)}${round(in_)}"/>`
  const dots = () => { let all = ''; for (let row = 0; row < 4; row++) { const r = 113.5 + row * 3.4; const n = 86; for (let i = 0; i < n; i++) { const a = (i + (row % 2) / 2) / n * T; const k = Math.max(0, heavy(a) - 0.62) / 0.38; const s = 1.75 * Math.sqrt(k) * (1 - row * 0.2); if (s > 0.35) all += `<circle cx="${f(Math.cos(a) * r)}" cy="${f(Math.sin(a) * r)}" r="${f(s)}"/>` } } return `<g fill="${INK}">${all}</g>` }
  const svg = () => `<svg class="frame" viewBox="-130 -130 260 260">${dots()}${ring((a) => 107.5 + 4.2 * heavy(a) + 0.5 * Math.sin(a * 3 + 1), () => 98, INK)}${ring((a) => 105.6 + 0.35 * Math.sin(a * 4), () => 98.6, PAPER)}${ring((a) => 99.4 + 0.5 * heavy(a + 2.4), (a) => 97.6 - 0.5 * Math.sin(a * 2), INK)}</svg>`
  return { hang: (box, paper) => { paper.insertAdjacentHTML('afterend', svg()) } }
})()
