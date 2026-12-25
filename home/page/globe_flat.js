// How a planet turns into a flat map, in the manner of Tokyo's: a few quiet colours, each area in one of them, white between
// two areas, roads white with a grey side, houses as plain blocks. Works as a thread of its own (globe_land.js starts it), so
// nobody feels it. In: six views of the planet as it is; out: the same six, flat.
'use strict'
// Of every planet: what is seen there → its colour on the map, and what it is: w water, r road, b house, else land.
const FLAT = {
  home: [['3f97dd 63b0ea 8fd0ee 2f86d4', '8fb3cb', 'w'], ['6fae76 8cc47e 5d9c74 a8cf8a', 'a6c3b8', 'g'], ['f0dca8 f7ebc6 dcc493', 'dfe0da', 's'], ['c9c6b4 b9bdb4 8d959c', 'ffffff', 'r'], ['3f68b0 5b83c4 4a78c0 6d7480', '8f9fb8', 'b']],
  prince: [['4f8f8a 67a98c 86bf9a', 'afc6c3', 'g'], ['3f8fcf 78c8d6 2b5f9c', '86aec6', 'w'], ['e0b24a f0cc68 c89a38', 'd9d6c0', 's'], ['ecc98c f8e2b4', 'e3e1d8', 's'], ['6d5a68 80686e 5c4a56', 'a3a9ba', 'k'], ['9a8fc8 8486b4', 'b9bcd6', 'p'], ['c98a98 e09aa4 d87f86', 'cfc3d0', 'q'], ['d0c0b4 b9a9ac', 'ffffff', 'r']],
  sponge: [['e9d49a f7ebc0 f0dcaa', 'd3d8da', 's'], ['58b58b 9ada8f 8bd08a 6fc08c', 'a3c2ba', 'g'], ['5b6a84 6b7690 4a5872', 'ffffff', 'r'], ['2f9fd8 49b6e0 1f86c4', '86aec6', 'w'], ['4a3f86 5a4f9a', 'a3a7c8', 'p'], ['f0a6b4 f5b9c0', 'cdc3cf', 'q'], ['cfc4a8 c2b99c', 'bcc6d0', 't']],
  wars: [['eccb92 f3dcae d8b47c', 'd9d9d3', 's'], ['3f3a46 5a5058 6a5c62', '9aa3b6', 'k'], ['b2532f c4663a a34628', 'c4b8bd', 'q'], ['eaf4fa cfe2f0 ffffff', 'eef3f8', 'n'], ['4f8a52 5fa05a 2f5f44 3f7a4a', '9dbab4', 'g'], ['ff8a20 ffa030 e8641c', 'dcb7a8', 'l'], ['b9ac98 a89c8c', 'c5cbd2', 't']],
  bamboo: [['5fa04a 7fbf52 4f8a44 93cf60', 'a6c3b8', 'g'], ['c9bfa8 b8ae98 d6ccb6', 'ffffff', 'r'], ['2f3e50 3c4c60 26323f', '8fa0b8', 'b'], ['6fd0b8 58bfae 8fe0c8', '86aec6', 'w'], ['a8683c 8f5634', 'c9c0c0', 'b'], ['dcdfe2 f4f6f8', 'e6ebf0', 'n']],
  kyoto: [['5f9a4a 78b45a 4a8440', 'a6c3b8', 'g'], ['98904a a89c58 8a8040 f07a30 e88a40', 'c9c4c0', 'm'], ['f4f6fa e2e8f0 cfd8e4', 'eef2f7', 'n'], ['9fc080 b0c890 f4b8d0 f8cade', 'cdc6d4', 'c'], ['6d7078 7c7f88 5a5d66', '8f9db2', 'b'], ['a4a49c b4b2a8 9a9890 d8c49c c9b48c', 'ffffff', 'r'], ['3f7f7c 5a9a94 356c70', '86aec6', 'w']]
}
const N = 512; const M = 1024 // points along a side: of what comes in, of what goes out
const WHITE = [255, 255, 255]; const SIDE = [124, 140, 163]
const rgb = (s) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16))

// Every point goes to the colour it is most like; the hue counts for more than how light it is, for there is shade everywhere.
function sort (d, kinds) {
  const like = kinds.flatMap(([seen], k) => seen.split(' ').map((s) => { const c = rgb(s); const g = (c[0] + c[1] + c[2]) / 3; return [c[0] - g, c[1] - g, c[2] - g, g, k] })); const known = new Uint8Array(32768); const out = new Uint8Array(N * N)
  for (let i = 0; i < out.length; i++) {
    const at = (d[i * 4] >> 3 << 10) | (d[i * 4 + 1] >> 3 << 5) | (d[i * 4 + 2] >> 3); if (known[at]) { out[i] = known[at] - 1; continue }
    const r = d[i * 4]; const h = d[i * 4 + 1]; const b = d[i * 4 + 2]; const g = (r + h + b) / 3; let best = Infinity; let k = 0
    for (const l of like) { const s = ((r - g - l[0]) ** 2 + (h - g - l[1]) ** 2 + (b - g - l[2]) ** 2) * 2.2 + (g - l[3]) ** 2; if (s < best) { best = s; k = l[4] } } out[i] = k; known[at] = k + 1
  } return out
}
// The mean of all points up to h away, twice: nearly a bell.
function blur (a, h) {
  const t = new Float32Array(N * N); const w = 1 / (h * 2 + 1)
  for (let turn = 0; turn < 2; turn++) for (const [from, to, one, line] of [[a, t, 1, N], [t, a, N, 1]]) for (let j = 0; j < N; j++) { let sum = from[j * line] * (h + 1); for (let i = 1; i <= h; i++) sum += from[j * line + i * one]; for (let i = 0; i < N; i++) { to[j * line + i * one] = sum * w; sum += from[j * line + Math.min(N - 1, i + h + 1) * one] - from[j * line + Math.max(0, i - h) * one] } }
  return a
}
// Specks go to whatever lies round them.
function clean (c, least) {
  const seen = new Uint8Array(M * M); const list = new Int32Array(M * M)
  for (let s = 0; s < c.length; s++) { if (seen[s]) continue; const k = c[s]; let n = 1; list[0] = s; seen[s] = 1; let edge = false; const round = {}
    for (let i = 0; i < n; i++) { const p = list[i]; const x = p % M; if (x === 0 || x === M - 1 || p < M || p >= M * M - M) { edge = true; continue } for (const q of [p - 1, p + 1, p - M, p + M]) if (c[q] !== k) round[c[q]] = (round[c[q]] || 0) + 1; else if (!seen[q]) { seen[q] = 1; list[n++] = q } }
    if (!edge && n < least[k]) { const [to] = Object.entries(round).sort((a, b) => b[1] - a[1])[0] || [k]; for (let i = 0; i < n; i++) c[list[i]] = +to } }
}
function flat (d, kinds) {
  const c = sort(d, kinds); const most = new Float32Array(M * M).fill(-1); const out = new Uint8Array(M * M); const hard = kinds.map((k) => k[2] === 'r' || k[2] === 'b')
  kinds.forEach((_, k) => { const a = new Float32Array(N * N); let any = false; for (let i = 0; i < a.length; i++) if (c[i] === k) { a[i] = hard[k] ? 1.2 : 1; any = true } if (!any) return; blur(a, hard[k] ? 2 : 4)
    for (let y = 0; y < M; y++) { const v = Math.max(0, Math.min(N - 1.001, (y + 0.5) / 2 - 0.5)); const j = v | 0; const f = v - j; for (let x = 0; x < M; x++) { const u = Math.max(0, Math.min(N - 1.001, (x + 0.5) / 2 - 0.5)); const i = u | 0; const e = u - i; const p = j * N + i; const s = (a[p] * (1 - e) + a[p + 1] * e) * (1 - f) + (a[p + N] * (1 - e) + a[p + N + 1] * e) * f; if (s > most[y * M + x]) { most[y * M + x] = s; out[y * M + x] = k } } } })
  clean(out, kinds.map((k) => (k[2] === 'b' ? 480 : 1000)))
  const color = kinds.map((k) => rgb(k[1])); const ink = new Uint8ClampedArray(M * M * 4); const from = new Uint8Array(M * M) // from: 1 white, 2 grey
  for (let y = 1; y < M - 1; y++) for (let x = 1; x < M - 1; x++) { const p = y * M + x; const k = out[p]; for (const q of [p + 1, p + M, p + M + 1]) if (out[q] !== k) { from[p] = from[q] = hard[k] || hard[out[q]] ? 2 : 1; break } }
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const p = y * M + x; let r = 0; let g = 0; let b = 0; for (const q of [p, x < M - 1 ? p + 1 : p, y < M - 1 ? p + M : p, x < M - 1 && y < M - 1 ? p + M + 1 : p]) { const l = from[q] === 1 ? WHITE : from[q] ? SIDE : color[out[q]]; r += l[0]; g += l[1]; b += l[2] } ink[p * 4] = r / 4; ink[p * 4 + 1] = g / 4; ink[p * 4 + 2] = b / 4; ink[p * 4 + 3] = 255 }
  return ink
}
function less (d, n) { const m = n / 2; const o = new Uint8ClampedArray(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) for (let k = 0; k < 4; k++) { const i = (y * 2 * n + x * 2) * 4 + k; o[(y * m + x) * 4 + k] = (d[i] + d[i + 4] + d[i + n * 4] + d[i + n * 4 + 4]) / 4 } return o } // half as many points
if (typeof module !== 'undefined') module.exports = { FLAT, flat, less, N, M }
else self.onmessage = ({ data: { key, views } }) => { const fine = views.map((d) => flat(d, FLAT[key])); const half = fine.map((d) => less(less(d, M), M / 2)); self.postMessage({ key, fine, half }, [...fine, ...half].map((d) => d.buffer)) }
