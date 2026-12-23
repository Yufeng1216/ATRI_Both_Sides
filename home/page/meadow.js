// The ground of her island: a skin over the blocks that follows them (grass, beach, the hill, the
// bottom of the bay), painted by the graphics card in the way of ground.js, and what grows on it.
/* global THREE, Planet, Shapes, Ground */
'use strict'
window.Meadow = (() => {
  const M = { land: window.LAND ? window.LAND[0] : null }; const X0 = -31; const X1 = 49; const Z0 = -29; const Z1 = 35; const STEP = 0.4
  // The top of the block at x, z (island.js top(), as land.js has it); null: the deep sea.
  const block = (x, z) => { if (!M.land) return 63; const row = M.land[Math.floor(z) - 3 + 64]; const n = row ? Number(row[Math.floor(x) - 2 + 64]) : 0; return n ? n + 58 : null }
  // How high the skin is: a little over the edge of every step.
  function skin (x, z) {
    let best = 58.6
    for (let dx = -1; dx < 2; dx++) for (let dz = -1; dz < 2; dz++) {
      const cx = Math.floor(x) + dx; const cz = Math.floor(z) + dz; const y = block(cx + 0.5, cz + 0.5); if (y === null) continue
      const off = Math.hypot(Math.max(cx - x, 0, x - cx - 1), Math.max(cz - z, 0, z - cz - 1)); const k = Math.min(1, off / 0.7); best = Math.max(best, y + 1.012 - k * k * (3 - 2 * k) * 2.2)
    }
    if (best > 63.3) return best
    // the beach runs into the sea in a slope, not along the edges of blocks
    let sum = 0; let all = 0
    for (let dx = -3; dx < 4; dx++) for (let dz = -3; dz < 4; dz++) { const cx = Math.floor(x) + dx + 0.5; const cz = Math.floor(z) + dz + 0.5; const w = Math.exp(-((cx - x) ** 2 + (cz - z) ** 2) / 2.2); const y = block(cx, cz); sum += w * (y === null ? 60 : Math.min(63.012, y + 1.012)); all += w }
    const k = Math.max(0, Math.min(1, (best - 63.02) / 0.28)); return sum / all * (1 - k) + best * k
  }

  M.skin = skin; M.plants = (S) => plants(S)
  // What things stand on: the ground, the water, the planks of the pier and the bridge.
  M.floor = (x, z) => ((x > 0.3 && x < 4.7 && z > 11 && z < 21.5) || (x > 20 && x < 30 && z > 3.3 && z < 6.7) ? 64 : Math.max(62.86, skin(x, z) - 0.012))

  const LAND = `
varying float vH;
vec3 ground(vec2 p){
  float n = fbm(p * .4); float fine = noise(p * 9.); float id; vec2 f;
  vec3 k = mix(c(0x7cc79a), c(0xb4e2a4), n); k = mix(k, c(0x6bb8a4), smoothstep(.55, .75, fbm(p * .3 + 20.)) * .7); k = mix(k, c(0xd7eeb0), smoothstep(.6, .78, fbm(p * .5 + 6.)) * .5); k *= .95 + .08 * fine; // the meadow
  f = dots(p, .75, .055, .42); float bloom = f.x; vec3 petal = f.y < .35 ? c(0xffffff) : f.y < .65 ? c(0xa9d4f7) : f.y < .85 ? c(0xfbd0d8) : c(0xfff0a8);
  float stones = smoothstep(65., 66.6, vH); k = mix(k, c(0x9fcfb4), stones * .6); // the hill
  float a = abs(p.x - 5. - 3. * cos(p.y / 5.)) - .95; a = max(a, max(-1.6 - p.y, p.y - 11.6)); float b = abs(p.y - mix(3. + sin(p.x / 3.), 5., smoothstep(8., 11., p.x))) - .85; b = max(b, max(-4.2 - p.x, p.x - 21.)); float way = min(a, b); way = min(way, max(abs(p.x - 8.5) - .7, max(-2.6 - p.y, p.y - .2))); way += (noise(p * 1.7) - .5) * .3; // paths of pale stones
  float gap = cells(p * 1.55, id); vec3 stone = mix(c(0xf3ead9), c(0xd3dfea), id) * (.94 + .08 * fine); k = mix(k, mix(c(0xa5c79a), stone, smoothstep(.05, .12, gap)), on(way, .08)); bloom *= on(-way + .1, .1);
  float tea = length(p - vec2(.5, -3.5)); float ang = atan(p.y + 3.5, p.x - .5); vec3 tile = mix(c(0xe7eef5), c(0xb9dbef), step(.5, fract(floor(tea / .55) * .5 + floor(ang * floor(tea / .55 + 1.) * .95) * .5))); tile = mix(tile, c(0xc9d3dd), 1. - smoothstep(.02, .06, abs(fract(tea / .55) - .5) * -1. + .5)); k = mix(k, tile, on(tea - 2.6, .04)); k = mix(k, c(0xfffaf2), on(abs(tea - 2.62) - .07, .02)); bloom *= on(2.6 - tea, .1); // the tea terrace
  float bed = max(abs(p.x - 15.95) - 3.2, abs(p.y + 9.) - 2.2) + (noise(p * 1.5) - .5) * .4; k = mix(k, mix(c(0x8a6a52), c(0xa98566), fine), on(bed, .1)); bloom *= on(-bed, .1); // the sunflowers' earth
  float yard = max(abs(p.x - 8.5) - 5.6, abs(p.y + 5.5) - 4.7); k = mix(k, mix(c(0xc3d3e0), c(0xe9eff5), id) * (.95 + .06 * fine), on(yard, .15)); bloom *= on(-yard, .1);
  float swing = length((p - vec2(-3.5, -5.4)) * vec2(1., .7)) + noise(p * 2.) * .3; k = mix(k, c(0xd9c9a0), on(swing - .9, .3) * .8);
  // the old street on the far islet: pale blue, worn, with grass in its cracks
  float street = max(abs(p.y - 5.5) - 1.5, abs(p.x - 36.) - 9.) + (noise(p * 2.) - .5) * .35; vec3 tar = mix(c(0x8fb4cc), c(0xa9c9dc), fbm(p * 1.4)) * (.94 + .1 * fine); tar = mix(tar, c(0xfaf6ea), on(abs(p.y - 5.5) - .07, .02) * step(.42, fract(p.x * .38)) * step(.3, noise(p * 6.))); tar = mix(tar, c(0x86b894), 1. - smoothstep(.0, .035, cells(p * .55 + noise(p) * .5, id))); k = mix(k, c(0xdfe6ea), on(street - .25, .05)); k = mix(k, tar, on(street, .05)); bloom *= on(-street, .1);
  k = mix(k, petal, bloom);
  // sand below the grass, darker where it is wet, pale under the water with ripples of light
  vec3 sand = mix(c(0xffe9c4), c(0xfff6e2), .5 + .5 * sin(p.y * 2.6 + p.x + fbm(p * .7) * 9.)) * (.97 + .05 * fine); f = dots(p + 5., 1., .05, .45); sand = mix(sand, f.y < .5 ? c(0xf9c3cd) : c(0xffffff), f.x);
  sand = mix(sand, c(0xe9cfa2), smoothstep(63., 62.6, vH) * .7); float net = 1. - smoothstep(.02, .14, cells(p * .9 + vec2(sin(t * .4 + p.y), cos(t * .35 + p.x)) * .18, id)); sand = mix(sand, c(0xc9ecec) + net * .18, smoothstep(62.75, 62.2, vH));
  float edge = vH + (noise(p * 2.3) - .5) * .34; vec3 cliff = mix(c(0xd9b98a), c(0x9fce90), smoothstep(63.5, 63.8, edge)); k = mix(k, cliff, smoothstep(63.98, 63.86, edge)); return mix(sand, k, smoothstep(63.42, 63.5, edge));
}`

  function lay (scene) {
    const nx = Math.round((X1 - X0) / STEP); const nz = Math.round((Z1 - Z0) / STEP); const pos = []; const flat = []; const up = []; const index = []; const v = new THREE.Vector3(); const u = new THREE.Vector3(); const mid = new THREE.Vector3(...Planet.get('home').space)
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * STEP; const z = Z0 + j * STEP; const y = skin(x, z); Planet.bend(v.set(x, y, z)); pos.push(v.x, v.y, v.z); flat.push(x, y, z); u.copy(v).sub(mid).normalize(); up.push(u.x, u.y, u.z) }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; const c = a + nx + 1; if ([a, a + 1, c, c + 1].every((k) => flat[k * 3 + 1] < 58.7)) continue; index.push(a, c, a + 1, a + 1, c, c + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('flat3', new THREE.Float32BufferAttribute(flat, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setIndex(index)
    scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: Ground.home, vertexShader: 'attribute vec3 flat3; varying vec3 vP; varying float vH; varying vec3 vN; varying vec3 vE; void main(){ vP = flat3; vH = flat3.y; vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vE = -m.xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: `${Ground.TOOLS}${LAND}
void main(){ vec3 k = ground(vP.xz); float rim = pow(1. - clamp(dot(normalize(vN), normalize(vE)), 0., 1.), 3.2); k = mix(k, vec3(1., .95, .97), rim * .3); gl_FragColor = vec4(k * mix(vec3(.46, .47, .72), vec3(1.), light), .3); }` })))
  }

  // Where grass may stand high: not on paths, in the house, in the way.
  function wild (x, z) {
    const y = block(x, z); if (y === null || y < 63 || skin(x, z) < y + 1) return false
    if (x > 1.6 && x < 15 && z > -11.2 && z < 0) return false
    if (Math.abs(x - 5 - 3 * Math.cos(z / 5)) < 1.3 && z > -2 && z < 12) return false
    if (x > -4.8 && x < 21.5 && Math.abs(z - (x > 9.5 ? 5 : 3 + Math.sin(x / 3))) < 1.3) return false
    if (Math.hypot(x - 0.5, z + 3.5) < 3 || Math.hypot(x + 3.5, z + 5) < 1.6 || (x > 12.6 && x < 19.4 && z > -11.4 && z < -6.6) || (x > 26 && z > 3.6 && z < 7.4) || Math.hypot(x + 4.6, z - 7.2) < 2.1 || Math.hypot(x + 8.5, z - 4.2) < 1.2) return false
    return !(x < -9 && x > -15 && z > -4 && z < 0) && Math.hypot(x + 12.5, z + 9.5) > 1.8
  }
  function grass (scene) { // blades in tufts, bent by the wind they grew in
    const random = Shapes.random(77); const pos = []; const col = []; const nor = []; const a = new THREE.Color(); const b = new THREE.Color(); const m = new THREE.Matrix4(); const v = new THREE.Vector3()
    for (let i = 0; i < 5200; i++) {
      const x = X0 + random() * (X1 - X0); const z = Z0 + random() * (Z1 - Z0); if (!wild(x, z)) continue
      let y = skin(x, z); for (let k = 0; k < 8; k++) y = Math.min(y, skin(x + Math.cos(k * 0.785) * 0.3, z + Math.sin(k * 0.785) * 0.3)); if (y < block(x, z) + 0.75) continue // on an edge: the ground falls away under it
      y -= 0.02; Planet.frame(x, y, z, m); const tall = 0.14 + random() * 0.2; const blue = random() < 0.3
      for (let k = 0; k < 5; k++) { const t = random() * 6.28; const w = 0.022; const lean = 0.05 + random() * 0.12; const bx = x + (random() - 0.5) * 0.16; const bz = z + (random() - 0.5) * 0.16; const c = Math.cos(t); const s = Math.sin(t); const h = tall * (0.6 + random() * 0.6)
        a.set(blue ? 0x5aa890 : 0x6bb884); b.set(blue ? 0xa8dcc0 : 0xcdebab)
        for (const [px, py, pz, q] of [[bx - s * w, y, bz + c * w, 0], [bx + s * w, y, bz - c * w, 0], [bx + c * lean, y + h, bz + s * lean, 1]]) { v.set(px, py, pz).applyMatrix4(m); pos.push(v.x, v.y, v.z); nor.push(0, 1, 0); (q ? b : a).toArray(col, col.length) }
      }
    }
    const g = new THREE.BufferGeometry(); for (const [name, all] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(all, 3))
    const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, opacity: 0.12 }); paint.defines = { ...paint.defines, STRAIGHT: '' }; scene.add(new THREE.Mesh(g, paint))
  }

  function plants (S) {
    const random = Shapes.random(31)
    for (let x = 13; x <= 18; x++) for (let z = -11; z <= -8; z++) { // sunflowers, all looking at the morning
      if (random() < 0.25 || skin(x + 0.5, z + 0.5) < 63.95) continue
      const tall = 1.25 + random() * 0.6; S.put(x + 0.3 + random() * 0.4, z + 0.3 + random() * 0.4, 0.4 + random() * 0.5, (f) => {
        f.shade(0.22); f.tube([[0, 0, 0], [0.03, tall * 0.5, 0.02], [0, tall, 0.05]], 0.03, [0x5f9a5e, 0x93c983], 0.022); for (let i = 0; i < 4; i++) f.turn(0, 0.3 + i * 0.26, 0, 0, i * 2.4, 0.35, 1, () => f.egg(0.19, 0.014, 0.09, [0x5f9a5e, 0xa3d58c], 0.17, 0, 0))
        f.turn(0, tall + 0.02, 0.08, 0.95, 0, 0, 1, () => { for (let k = 0; k < 14; k++) f.egg(0.105, 0.014, 0.036, k % 2 ? [0xf0b23a, 0xffdc6e] : [0xf6c64e, 0xffe796], Math.cos(k * 0.449) * 0.2, k % 2 * 0.012, Math.sin(k * 0.449) * 0.2, 0, -k * 0.449, 0.18); f.egg(0.13, 0.045, 0.13, [0x6b4326, 0x9a683c], 0, 0.01, 0) })
      })
    }
    for (let i = 0, n = 0; i < 900 && n < 84; i++) { // wild flowers in little families
      const x = -21 + random() * 42; const z = -20 + random() * 36; if (!wild(x, z) || block(x, z) !== 63 || (x > -3 && x < 11 && z > 3.5 && z < 10)) continue
      n++; const kind = Math.floor(random() * 4); S.put(x, z, random() * 6, (f) => {
        for (let k = 0; k < 4; k++) { const a = k * 1.7; const r = 0.05 + random() * 0.12; const h = 0.2 + random() * 0.18; const px = Math.cos(a) * r; const pz = Math.sin(a) * r; f.tube([[px * 0.5, 0, pz * 0.5], [px, h, pz]], 0.009, 0x6fae7a)
          if (kind === 0) { for (let j = 0; j < 5; j++) f.egg(0.03, 0.01, 0.018, [0xeaf2ff, 0xffffff], px + Math.cos(j * 1.257) * 0.034, h, pz + Math.sin(j * 1.257) * 0.034, 0, -j * 1.257); f.ball(0.017, 0xf6cf6a, px, h + 0.008, pz) } else if (kind === 1) for (let j = 0; j < 5; j++) f.ball(0.02, [0x5b8fd6, 0xa9ccf6], px + Math.sin(j * 2) * 0.014, h - j * 0.028, pz + Math.cos(j * 2) * 0.014); else if (kind === 2) for (let j = 0; j < 3; j++) f.egg(0.024, 0.045, 0.018, [0xf09db3, 0xfde0e6], px + Math.cos(j * 2.09) * 0.014, h + 0.02, pz + Math.sin(j * 2.09) * 0.014); else f.ball(0.035, [0x9f97e0, 0xdcd6fb], px, h, pz) }
      })
    }
    for (let i = 0; i < 16; i++) { const a = i * 0.39; const r = 5.4 + (i % 3) * 0.7; const x = -12.5 + Math.cos(a) * r; const z = -7.5 + Math.sin(a) * r; if (wild(x, z)) S.put(x, z, a, (f) => { f.shade(0.5); f.rock(0.42, 0.26, 0.34, [0x9fb0c4, 0xdde6ee], 0, 0.12, 0, { seed: i, rough: 0.2, edged: false }); f.rock(0.2, 0.13, 0.17, [0xa9b9cb, 0xe6edf3], 0.4, 0.06, 0.15, { seed: i + 5, edged: false }); f.egg(0.3, 0.05, 0.22, [0x6fae7a, 0xa9dca0], 0.02, 0.35, 0) }, { y: block(x, z) - 63 }) }
  }

  M.build = (scene, S) => {
    plants(S)
    lay(scene); grass(scene)
  }
  return M
})()
