// What pack_chiffon.js --atri needs besides: ATRI out of her own dressing room (Atri_3D/atri.html). It runs in the page there.
// Her closet draws some things with small programs of its own (the folds of the sailor coat, the trim, how a hem lies on the lap). Home and the
// desk have one picture and plain numbers for everything: here those programs are run once, onto a sheet, and what the hem does becomes a move
// of its points, one for each leg. Her files are only read.
/* global AtriCloset */
'use strict'
const SCRIPTS = ['three.js', 'tune.js', 'shape.js', 'hair.js', 'looks.js', 'closet.js', 'catalog.js', 'body.js', 'motions.js']

// → { c: the closet, put(id), hair: [[mesh, null]], chains, laps(mesh) }
async function studio (T, scene, D, item, colors, say) {
  for (const k of ['open', 'keep', 'legs', 'hair', 'ear', 'bottoms']) D[k] = D[k] || []
  const dye = (m, name, was) => { m.name = name || m.name; if (was && was.userData.vert) m.userData.vert = was.userData.vert; return m }
  const c = AtriCloset(T, scene, D, item, colors, dye); await c.body(); D.under(T, c); c.pose({ raw: 1 }, 0); const g = D.buildHair(T, c, dye, c.ramp); c.adopt(g); c.refresh()
  const chains = Object.entries(g.sway).flatMap(([kind, all]) => all.map((bones, i) => { bones.forEach((b, k) => { b.name = `Lock_${kind}_${i}_${k}` }); return { kind, bones } })); const ahoge = g.sway.ahoge[0][0]; const whole = ahoge.scale.clone()
  const gl = new T.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false }); gl.setPixelRatio(1); const flat = new T.OrthographicCamera(-1, 1, 1, -1, -1, 1)
  const sheet = (w, h, draw) => { gl.setSize(w, h, false); gl.setClearColor(0, 0); gl.autoClear = false; gl.clear(); draw(); const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(gl.domElement, 0, 0); return out }
  const show = (m, x, y) => { const s = new T.Scene(); const n = new T.Mesh(m.geometry, m.material); n.frustumCulled = false; n.position.set(x, y, 0); s.add(n); gl.render(s, flat) }
  const picture = (canvas) => { const t = new T.CanvasTexture(canvas); canvas.name = 'sheet' + (picture.n = (picture.n || 0) + 1); return t }
  const SRGB = 'vec4 srgb(vec3 v) { return vec4(mix(pow(max(v, 0.), vec3(1. / 2.4)) * 1.055 - .055, v * 12.92, vec3(lessThanEqual(v, vec3(.0031308)))), 1.); }'

  // ----- what a small program paints, onto a sheet -----
  function painted (m) {
    const mt = m.material; const { rest, def } = mt.userData; const g = m.geometry; const p = g.attributes.rest || g.attributes.position; const ix = g.index; const n = ix ? ix.count : p.count
    const program = (place) => new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, vertexShader: `attribute vec3 rest; varying vec3 vR; varying vec2 vUv; ${place.head || ''} void main() { vR = rest; ${place.body} }`, fragmentShader: `#define ${def}\nvarying vec3 vR; varying vec2 vUv; ${SRGB}\nvoid main() { vec4 diffuseColor = vec4(1.); ${rest.replace(/discard;/g, '{ gl_FragColor = vec4(0.); return; }')}\n gl_FragColor = srgb(diffuseColor.rgb); }` })
    if (def !== 'BODY') { // by its own unwrapping
      const uv = g.attributes.uv; let u1 = 0; let v1 = 0; for (let i = 0; i < uv.count; i++) { u1 = Math.max(u1, uv.getX(i)); v1 = Math.max(v1, uv.getY(i)) }
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setAttribute('rest', q.attributes.position)
      const canvas = sheet(512, 256, () => show({ geometry: q, material: program({ body: `vUv = (position.xy * .5 + .5) * vec2(${u1.toFixed(5)}, ${v1.toFixed(5)}); gl_Position = vec4(position.xy, 0., 1.);` }) }, 0, 0))
      const to = new Float32Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { to[i * 2] = uv.getX(i) / u1; to[i * 2 + 1] = uv.getY(i) / v1 } g.setAttribute('uv', new T.BufferAttribute(to, 2)); mt.map = picture(canvas); return
    }
    // the coat: the trunk rolled off below, the two sleeves above it
    const AY = 0.9175; const AZ = -0.034; const at = []; const uvs = []; const from = []; const HIGH = 0.68; const P = Math.PI * 2; let lo = 9; let hi = 0; for (let i = 0; i < n; i++) { const y = p.getY(ix ? ix.getX(i) : i); lo = Math.min(lo, y); hi = Math.max(hi, y) }
    for (let i = 0; i + 2 < n; i += 3) {
      const t = [0, 1, 2].map((k) => (ix ? ix.getX(i + k) : i + k)); const r = t.map((j) => [p.getX(j), p.getY(j), p.getZ(j)]); const mid = [0, 1, 2].map((k) => (r[0][k] + r[1][k] + r[2][k]) / 3); const sleeve = !(Math.abs(mid[0]) < 0.118 || mid[1] < 0.845)
      const a = r.map(([x, y, z]) => (sleeve ? Math.atan2(z - AZ, y - AY) : Math.atan2(x, z + 0.004)) / P + 0.5); for (let k = 1; k < 3; k++) { if (a[k] - a[0] > 0.5) a[k]--; if (a[k] - a[0] < -0.5) a[k]++ } const least = Math.min(...a); const most = Math.max(...a); const move = most > 1 && 1 - least < most - 1 ? -1 : least < 0 && -least > most ? 1 : 0
      r.forEach(([x, y, z], k) => { const v = sleeve ? (Math.abs(x) - 0.09) / 0.36 : (y - lo) / (hi - lo); const u = 0.02 + 0.96 * Math.max(-0.02, Math.min(1.02, a[k] + move)); const v1 = 0.01 + 0.98 * Math.max(0, Math.min(1, v)); at.push(sleeve ? (u + (x > 0 ? 1 : 0)) / 2 : u, sleeve ? HIGH + v1 * (1 - HIGH) : v1 * HIGH); from.push(t[k]); uvs.push(x, y, z) })
    }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(at.flatMap((v, i) => (i % 2 ? [v, 0] : [v])), 3)); q.setAttribute('rest', new T.Float32BufferAttribute(uvs, 3)); const mat = program({ body: 'vUv = position.xy; gl_Position = vec4((modelMatrix * vec4(position, 1.)).xy * 2. - 1., 0., 1.);' })
    const W = 2048; const canvas = sheet(W, W, () => { for (let r = 6; r > 0; r--) for (const [x, y] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r]]) show({ geometry: q, material: mat }, x / W, y / W); show({ geometry: q, material: mat }, 0, 0) }); canvas.clean = true
    const made = new T.BufferGeometry(); for (const name of Object.keys(g.attributes)) { if (name === 'uv') continue; const a = g.attributes[name]; const s = a.itemSize; const out = new a.array.constructor(from.length * s); from.forEach((j, i) => { for (let k = 0; k < s; k++) out[i * s + k] = a.array[j * s + k] }); made.setAttribute(name, new T.BufferAttribute(out, s, a.normalized)) }
    made.setAttribute('uv', new T.Float32BufferAttribute(at, 2)); m.geometry = made; mt.map = picture(canvas)
  }

  // ----- under a skirt: short, dark sports trousers, painted on the skin; from the waist down to `low` -----
  function shorts (low, high) {
    const b = c.own.Body_base; const g = b.geometry; const mt = [].concat(b.material)[0]; const img = plain; const q = new T.BufferGeometry(); const uv = g.attributes.uv; const n = uv.count; const ps = new Float32Array(n * 3); for (let i = 0; i < n; i++) { ps[i * 3] = uv.getX(i) - Math.floor(uv.getX(i)); ps[i * 3 + 1] = uv.getY(i) - Math.floor(uv.getY(i)) }
    q.setAttribute('position', new T.BufferAttribute(ps, 3)); q.setAttribute('rest', g.attributes.rest)
    const mat = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, vertexShader: 'attribute vec3 rest; varying vec3 vR; void main() { vR = rest; gl_Position = vec4((modelMatrix * vec4(position, 1.)).xy * 2. - 1., 0., 1.); }', fragmentShader: `varying vec3 vR; void main() { if (vR.y < ${low.toFixed(4)} || vR.y > ${high.toFixed(4)} || abs(vR.x) > .2) discard; float hem = smoothstep(${(low + 0.009).toFixed(4)}, ${(low + 0.0075).toFixed(4)}, vR.y); gl_FragColor = vec4(mix(vec3(.205, .215, .265), vec3(.13, .135, .18), hem), 1.); }` })
    const over = sheet(img.width, img.height, () => { for (const [x, y] of [[2, 0], [-2, 0], [0, 2], [0, -2], [0, 0]]) show({ geometry: q, material: mat }, x / img.width, y / img.height) })
    const out = document.createElement('canvas'); out.width = img.width; out.height = img.height; const x = out.getContext('2d'); x.drawImage(img, 0, 0); x.drawImage(over, 0, 0); mt.map = picture(out); for (const k of [].concat(b.material)) if (/^Body/.test(k.name)) k.map = mt.map
  }
  const plain = [].concat(c.own.Body_base.material)[0].map.image; const bare = [].concat(c.own.Body_base.material).map((m) => m.map)

  // ----- how a hem lies on the lap: the moves of a point for the left and the right thigh lifted all the way (looks.js: flexGL, lapGL, tierGL) -----
  const { sqrt, abs, max, min, exp, sign } = Math; const ss = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }; const mix = (a, b, t) => a + (b - a) * t
  const LAPS = {
    flexGL: (x, y, z) => { const h = ss(0.65, 0.545, y); return h ? [h, x * (1 - 0.24 * ss(0.08, 0.18, abs(x))), y, z > 0 ? 0.049 * ss(0, 0.07, z) + z * 0.03 : -0.066 * ss(0, 0.11, -z) + z * 0.12] : null },
    lapGL: (x, y, z) => { const h = ss(0.665, 0.605, y); if (!h) return null; const ax = abs(x); const fr = ss(-0.03, 0.03, z); const x1 = ax < 0.1 ? ax : 0.1 + 0.045 * (1 - exp(-(ax - 0.1) / 0.045)); const dx = x1 - 0.049; const hang = max(0, x1 - 0.112) * 0.8; const mid = (1 - ss(0, 0.034, ax)) * ss(0.585, 0.5, y); const cz = -0.01 + sqrt(max(0.0048 - dx * dx, 0.0002)) + max(z, 0) * 0.05 - 0.058 * mid; const bz = -0.066 * ss(0, 0.11, -z) + min(z, 0) * 0.12; return [h, sign(x) * x1, y - 0.07 * fr * (1 - 0.8 * ss(0.085, 0.125, x1)) * ss(0.62, 0.53, y), mix(bz, cz, fr) - hang] },
    tierGL: (x, y, z) => { const h = ss(0.75, 0.67, y) * ss(0, 0.04, z); return h ? [h, x, y, z + 0.026] : null }
  }
  // A skirt that hangs on bones of its own knows nothing of the thighs: from the hips down it goes along with them, as the coat does (looks.js), and lies on the lap the same way
  const CLINGS = /^lemon_dress$/
  const cling = (m) => (m.userData.skirt ? (x, y) => { if (y > 0.67) return null; const k = 1 - ss(0.6, 0.67, y); const leg = 0.97 * (1 - ss(0.545, 0.645, y)); const l = ss(-0.055, 0.055, x); return [1 - k, [['Hips', k * (1 - leg)], ['UpperLegL', k * leg * l], ['UpperLegR', k * leg * (1 - l)]]] } : null)
  // Pieces of two sets, or two layers of one, that would show through one another: the inner one is drawn in a little under the outer (p: its points)
  function fit (m, set, p, and) {
    const skin = m === c.own.Body_base; const night = c.worn.includes('hand_me_down_pajamas'); const from = skin && c.worn.some((id) => CLINGS.test(id)) ? 0.46 : night && (skin || !laps(m, p)) ? 0.53 : 0
    if (from) for (let i = 0; i < p.length; i += 3) { // the shorts on her thighs
      const k = 1 - 0.45 * ss(from, from + 0.05, p[i + 1]) * (night ? 1 - ss(0.72, 0.8, p[i + 1]) : 1); const x = sign(p[i]) * 0.049; if (abs(p[i]) < 0.13) { p[i] = x + (p[i] - x) * k; p[i + 2] = -0.009 + (p[i + 2] + 0.009) * k }
    }
    if (!set) return; const by = set.id === 'lemon_dress' && and.includes('cardigan_tubetop') && m.userData.skirt ? (y) => 1 - 0.27 * ss(0.44, 0.54, y) * (1 - ss(0.76, 0.87, y)) : null; if (!by) return
    for (let i = 0; i < p.length; i += 3) { const k = by(p[i + 1]); p[i] *= k; p[i + 2] *= k }
  }
  function laps (m, at) { // → [left, right]: [dx, dy, dz] of every point, or null
    const vert = [].concat(m.material)[0].userData.vert; const kind = m.userData.skirt ? 'lapGL' : vert && Object.keys(LAPS).find((k) => D[k] === vert); if (!kind) return null; const p = m.userData.skirt ? { count: at.length / 3, getX: (i) => at[i * 3], getY: (i) => at[i * 3 + 1], getZ: (i) => at[i * 3 + 2] } : m.geometry.attributes.position; const out = [new Float32Array(p.count * 3), new Float32Array(p.count * 3)]
    for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)]; const to = LAPS[kind](...v); if (!to) continue; const left = kind === 'tierGL' ? 0.5 : ss(-0.055, 0.055, v[0]); for (let k = 0; k < 3; k++) { const d = (to[k + 1] - v[k]) * to[0]; out[0][i * 3 + k] = d * left; out[1][i * 3 + k] = d * (1 - left) } } return out
  }

  const done = new Set()
  // Shoes or a cardigan of another set, worn with this one: its other pieces are not there, nor do they hide any skin but what is lower than `hides`
  // and, with `sleeves`, further out than that
  async function add (id, { only, hides = 0, sleeves = 9 }) {
    const g = await c.load(id); g.cov = {}; const p = c.own.Body_base.geometry.attributes.rest; const all = g.had || (g.had = g.hid); g.hid = {}
    for (const n in all) g.hid[n] = n === 'Body_base' ? all[n].map((h, i) => (h && (p.getY(i * 3) < hides || Math.abs(p.getX(i * 3)) > sleeves) ? 1 : 0)) : new Uint8Array(all[n].length)
    for (const part of g.parts) for (const m of part.ms) { if (m.userData.seen === undefined) m.userData.seen = m.visible; m.visible = m.userData.seen && only.includes(m.name) } await c.wear(id)
  }
  async function put (id, { shorts: low, colour = 0, off = [], and = {} } = {}) {
    for (const w of [...c.worn]) if (w !== id) c.off(w); await c.wear(id); for (const w in and) await add(w, and[w]); if (colour) await c.color(id, colour); const h = !!D.hat[id]; ahoge.scale.copy(whole).multiplyScalar(h ? 0.001 : 1); g.g.parts[0].ms[1].visible = !h; c.pose({ raw: 1 }, 0)
    if (CLINGS.test(id)) for (const part of c.items[id].parts) for (const m of part.ms) if (m.isSkinnedMesh && m.skeleton.bones.some((b) => /skirt/i.test(b.name))) m.userData.skirt = true
    if (CLINGS.test(id)) { const g = await c.load(id); const p = c.own.Body_base.geometry.attributes.rest; g.hid = { ...g.hid, Body_base: (g.hid.Body_base || new Uint8Array(p.count / 3)).map((h, i) => (h || (Math.abs(p.getX(i * 3)) < 0.2 && p.getY(i * 3) > 0.572 && p.getY(i * 3) < 0.84) ? 1 : 0)) }; c.refresh() } // her hips under it: seated they would show through the cloth
    for (const part of c.items[id].parts) for (const m of part.ms) { if (off.length && off.some((n) => m.name === n)) m.visible = false; if (m.visible && !done.has(m) && !Array.isArray(m.material) && m.material.userData.rest) { done.add(m); painted(m) } }
    [].concat(c.own.Body_base.material).forEach((m, i) => { m.map = bare[i] }); if (low) shorts(low[0], low[1])
    say(`${id}: ` + [id, ...Object.keys(and)].flatMap((w) => c.items[w].parts).flatMap((p) => p.ms.filter((m) => m.visible).map((m) => m.name)).join(', '))
  }
  // ----- what her hair hangs on, how it swings (springs.js of her dressing room says the same in its own words), and the back it lies on: as thick as what she wears -----
  const HAIR = { long: { stiff: 0.8, pull: 0.16, drag: 0.2, thick: 0.006 }, back: { stiff: 0.9, pull: 0.14, drag: 0.25, thick: 0.012 }, side: { stiff: 1.2, pull: 0.08, drag: 0.3, thick: 0.004 }, ahoge: { stiff: 1.6, pull: 0, drag: 0.15, thick: 0 } }
  function sways (bones, groups, ballOf, merged) {
    const at = (h) => bones.find((b) => b.human === h).at; const head = ballOf('head', [0, 0.075, 0.005], 0.088); const back = []; const R = 0.09; const LEVELS = 9; const chest = at('chest'); const hips = at('hips'); const low = merged.low
    const far = new Array(LEVELS).fill(0.05); const top = chest.y + 0.09; const step = (top - (hips.y - 0.14)) / (LEVELS - 1); for (const o of merged) if (o.name !== 'face') for (let i = 0; i < o.pos.length / 3; i++) { if (/^Lock_|^Head$|Arm|Hand|Shoulder/.test(bones[o.four[i * 4]].name)) continue; const y = o.pos[i * 3 + 1] + low; const k = Math.round((top - y) / step); if (k >= 0 && k < LEVELS && Math.abs(o.pos[i * 3]) < 0.07) far[k] = Math.max(far[k], o.pos[i * 3 + 2]) }
    far.forEach((z, k) => { const y = top - k * step; const on = y > chest.y - 0.02 ? 'chest' : y > hips.y + 0.03 ? 'spine' : 'hips'; const b = at(on); for (const x of [-0.045, 0.045]) back.push(ballOf(on, [x, y - b.y, z - R + b.z], R)) })
    for (const kind in HAIR) groups['Hair ' + kind] = { ...HAIR[kind], bones: chains.filter((l) => l.kind === kind).map((l) => bones.findIndex((b) => b.name === l.bones[0].name)).filter((i) => i >= 0), balls: kind === 'ahoge' ? [] : kind === 'side' ? [head] : [head, ...back] }
  }
  const top = D.measure(c).top + 0.011
  return { c, put, laps, cling, fit, chains, top, sways, pieces: () => g.g.parts[0].ms }
}
module.exports = { SCRIPTS, studio }
