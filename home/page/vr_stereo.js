// Both eyes at one go. The world is drawn once, onto a sheet twice as wide, and every thing in it twice with the same call: the card itself
// puts the second one where the right eye sees it. So a headset costs hardly more of the processor than the window does.
// How: while Stereo.draw runs, the shaders three makes get a few lines at their end, and its draw calls ask for two of everything. Programs made
// so are their own (the sheet has an `encoding` of its own, which is part of three's key), those of the window stay as they are.
// Dots of ink: gl_FragCoord in a material is turned into a spot on a fine net that hangs round your head and does not turn with it; both eyes see the
// same dot on the same thing, and nothing swims when the head turns.
/* global THREE */
'use strict'
const Stereo = (() => {
  const S = { on: false, ready: false, wide: 0, high: 0 }; const OWN = 3999 // an encoding nobody else has: three takes it for a plain one
  const DOTS = 0.00125 // how far apart two lines of the net are, for somebody one block away: about a dot of a 1080p window
  let gl = null; let R = null; let undo = null; let box = null; const data = new Float32Array(16 * 3 + 4)
  const BLOCK = `layout(std140) uniform Stereo { highp mat4 stereoEye[2]; highp mat4 stereoBack; highp vec4 stereoPx; };` // the two eyes, from what the middle one sees; the way there out in the world; points

  // ----- the lines the shaders get -----
  S.NET = `
vec2 stereoNet(highp vec3 d) { vec3 a = abs(d); vec2 q = a.x > a.y && a.x > a.z ? d.yz / a.x : a.y > a.z ? d.xz / a.y : d.xy / a.z; return q / ${DOTS.toFixed(5)}; }`
  function vertex (s) {
    const at = s.lastIndexOf('void main'); if (at < 0 || !/^#version 300 es/.test(s)) return s
    const head = s.slice(0, at).replace(/^#version 300 es\s*\n/, `#version 300 es\n#extension GL_ANGLE_clip_cull_distance : require\n`); const tail = s.slice(at).replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void stereoMain()')
    return `${head}\n${BLOCK}\nout highp vec3 stereoWay;\n${tail}
void main() { stereoMain(); highp vec4 p = gl_Position; stereoWay = (stereoBack * p).xyz; int eye = gl_InstanceID & 1; p = stereoEye[eye] * p; gl_ClipDistance[0] = eye == 0 ? -p.x : p.x; gl_Position = p; gl_PointSize *= stereoPx.x; }`
  }
  function fragment (s) {
    if (!/gl_FragCoord\.xy/.test(s)) return s
    const at = s.lastIndexOf('precision highp int;'); if (at < 0) return s; const k = at + 'precision highp int;'.length
    return `${s.slice(0, k)}\nin highp vec3 stereoWay;${S.NET}\n${s.slice(k).replace(/gl_FragCoord\.xy/g, 'stereoNet(stereoWay)')}`
  }

  // f makes a program (renderer.compile): → the program if the card's driver is still at it, or null. Nobody waits for it; three goes on where it
  // stopped when it is asked for the same material again
  const DONE = 0x91b1 /* COMPLETION_STATUS_KHR */; const LATE = new Error('later'); let early = false; let late = null
  S.early = (f) => { const check = R.debug.checkShaderErrors; R.debug.checkShaderErrors = false; late = null; early = !!gl.getExtension('KHR_parallel_shader_compile'); try { f() } catch (e) { if (e !== LATE) throw e } finally { early = false; R.debug.checkShaderErrors = check } return late }
  S.made = (p) => { if (!gl.getProgramParameter(p, DONE)) return false; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.warn('VR: a shader does not hold. ' + (gl.getProgramInfoLog(p) || '').slice(0, 300)); return true }

  // ----- three's own calls, while it draws for both eyes -----
  function hook () {
    const P = Object.getPrototypeOf(gl); const own = {}; const put = (name, f) => { own[name] = 1; gl[name] = f }; const kind = new WeakMap()
    const make = P.createShader; const source = P.shaderSource; put('createShader', (t) => { const s = make.call(gl, t); if (s) kind.set(s, t); return s })
    put('shaderSource', (s, text) => source.call(gl, s, S.on ? (kind.get(s) === gl.VERTEX_SHADER ? vertex : fragment)(text) : text))
    const { drawElements, drawArrays, drawElementsInstanced, drawArraysInstanced, vertexAttribDivisor } = P
    put('drawElements', (m, n, t, o) => { if (S.on) drawElementsInstanced.call(gl, m, n, t, o, 2); else drawElements.call(gl, m, n, t, o) })
    put('drawArrays', (m, f, n) => { if (S.on) drawArraysInstanced.call(gl, m, f, n, 2); else drawArrays.call(gl, m, f, n) })
    put('drawElementsInstanced', (m, n, t, o, k) => drawElementsInstanced.call(gl, m, n, t, o, S.on ? k * 2 : k))
    put('drawArraysInstanced', (m, f, n, k) => drawArraysInstanced.call(gl, m, f, n, S.on ? k * 2 : k))
    put('vertexAttribDivisor', (i, d) => vertexAttribDivisor.call(gl, i, S.on ? d * 2 : d)) // (three keeps these by program, so those of the window are never touched)
    const { getProgramParameter } = P; put('getProgramParameter', (p, what) => { if (early && what === gl.ACTIVE_UNIFORMS && !getProgramParameter.call(gl, p, DONE)) { late = p; throw LATE } return getProgramParameter.call(gl, p, what) })
    undo = () => { for (const name in own) delete gl[name]; undo = null }
  }

  S.can = (renderer) => { const g = renderer.getContext(); return typeof WebGL2RenderingContext !== 'undefined' && g instanceof WebGL2RenderingContext && !!g.getExtension('WEBGL_clip_cull_distance') }
  S.begin = (renderer) => { R = renderer; gl = R.getContext(); gl.getExtension('WEBGL_clip_cull_distance'); if (!undo) hook(); if (!box) { box = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, box); gl.bufferData(gl.UNIFORM_BUFFER, data.byteLength, gl.DYNAMIC_DRAW) } S.ready = true }
  S.end = () => { if (undo) undo(); drop(); S.ready = false }

  // ----- the sheet: smooth edges by the card (several looks at every edge), then colour and depth as pictures for the ink -----
  let sheet = null; let many = null; let plain = null; let deep = null
  function drop () { if (sheet) { R.properties.get(sheet).__webglFramebuffer = plain; sheet.dispose(); sheet = null } if (many) { gl.deleteFramebuffer(many.f); gl.deleteRenderbuffer(many.c); gl.deleteRenderbuffer(many.d); many = null } if (deep) { gl.deleteTexture(deep); deep = null } plain = null; S.wide = S.high = 0 }
  S.size = (w, h, looks = 4) => { // w: of both eyes together
    if (S.wide === w && S.high === h && S.looks === looks) return; drop(); S.wide = w; S.high = h; S.looks = looks
    sheet = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); sheet.texture.encoding = OWN; sheet.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType)
    R.setRenderTarget(sheet); const p = R.properties.get(sheet); plain = p.__webglFramebuffer; S.picture = sheet.texture; S.deep = sheet.depthTexture
    if (looks > 1) {
      const f = gl.createFramebuffer(); const c = gl.createRenderbuffer(); const d = gl.createRenderbuffer(); const n = Math.min(looks, gl.getParameter(gl.MAX_SAMPLES))
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c)
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); gl.bindRenderbuffer(gl.RENDERBUFFER, null)
      many = { f, c, d }; p.__webglFramebuffer = f
    }
    R.setRenderTarget(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null) // (three remembers what was bound last)
  }

  // eyes: [{ view: Matrix4 (from the middle eye to this one), look: Matrix4 (its projection) }, the right one]; middle: the camera everything is reckoned from
  const m = new THREE.Matrix4(); const half = new THREE.Matrix4(); const back = new THREE.Matrix4(); const quiet = () => {}
  // What is drawn onto this little sheet until the answer is called is made ready for both eyes (worlds.js, while a city is put up)
  S.alike = (target) => { const was = target.texture.encoding; const warn = console.warn; target.texture.encoding = OWN; gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, box); console.warn = quiet; S.on = true; return () => { S.on = false; target.texture.encoding = was; console.warn = warn } }
  S.draw = (draw, scene, middle, eyes, points = 1) => {
    eyes.forEach((e, i) => { half.set(0.5, 0, 0, i ? 0.5 : -0.5, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); m.multiplyMatrices(half, e.look).multiply(e.view).multiply(middle.projectionMatrixInverse); data.set(m.elements, i * 16) })
    back.extractRotation(middle.matrixWorld).multiply(middle.projectionMatrixInverse); data.set(back.elements, 32); data[48] = points
    gl.bindBuffer(gl.UNIFORM_BUFFER, box); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, box)
    const warn = console.warn; const auto = scene.autoUpdate; const check = R.debug.checkShaderErrors; console.warn = quiet; R.debug.checkShaderErrors = !!S.careful; R.setRenderTarget(sheet); scene.autoUpdate = false; gl.enable(0x3000); S.on = true
    try { draw(scene, middle) } finally { S.on = false; gl.disable(0x3000); scene.autoUpdate = auto; console.warn = warn; R.debug.checkShaderErrors = check }
    if (many) { // the looks become one
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, plain); gl.blitFramebuffer(0, 0, S.wide, S.high, 0, 0, S.wide, S.high, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, S.wide, S.high, 0, 0, S.wide, S.high, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, many.f)
    }
    R.setRenderTarget(null)
  }
  return S
})()
window.Stereo = Stereo
