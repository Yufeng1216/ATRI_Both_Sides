/* global Shapes, THREE */
'use strict'
window.Garden = (() => {
  const { sin, cos, PI } = Math, H = PI / 2, sides = [-1, 1]
  const W = [0xc1e5f5, 0xfffaf2], B = [0x5b8fd6, 0x98dafa], D = [0x24466b, 0x5b8fd6], P = [0xee89a7, 0xffd5dd]
  const G = [0xc48a48, 0xffdf8f], L = [0x4f9a78, 0xa9dca0], A = [0xc9a57c, 0xefdcbc], R = [0xb73352, 0xff797a], bark = [0x805464, 0xc58d76]
  const seq = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, i * 2 * PI / n))
  const oval = (f, c, x, y, z, w, h = w, d = w, roll = 0, n = 8) =>
    f.add(new THREE.SphereGeometry(1, n, n / 2 + 1), c, x, y, z, 0, 0, roll, { scale: [w, h, d] })
  const hoop = (f, r, t, c, x, y, z, rx = H, arc = 2 * PI) => f.add(new THREE.TorusGeometry(r, t, 5, 20, arc), c, x, y, z, rx)
  const spin = (f, c, p, x = 0, y = 0, z = 0, n = 14) => f.add(new THREE.LatheGeometry(p.map(([r, h]) => new THREE.Vector2(r, h)), n), c, x, y, z)
  const cut = (f, c, p, x, y, z, rx = 0, rz = 0) => f.add(new THREE.ShapeGeometry(new THREE.Shape(p.map(([u, v]) => new THREE.Vector2(u, v)))), c, x, y, z, rx, 0, rz)
  const bloom = seq(20, (i, a) => { const r = [0.47, 0.91, 1, 0.91][i % 4]; return [r * cos(a), r * sin(a)] })
  function flower (f, c, x, y, z, r, tilt = 0) {
    f.turn(x, y, z, tilt, 0, 0, r, () => { cut(f, c, bloom, 0, 0, 0); f.add(new THREE.CircleGeometry(0.24, 7), G, 0, 0, 0.025) })
  }
  function bow (f, c, x, y, z, s = 1) {
    for (const k of sides) {
      oval(f, c, x + k * s * 0.07, y, z, 0.065 * s, 0.045 * s, 0.025 * s, k * 0.4); f.rod(0.012 * s, 0.021 * s, 0.13 * s, c, x + k * 0.036 * s, y - 0.05 * s, z, 0, 0, k * 0.5)
    }
    oval(f, G, x, y, z + 0.012, 0.032 * s)
  }
  function build (S) {
    const rand = Shapes.random(8347)
    // The postman's whale, with a curled vine and a fountain of brass
    S.put(11.6, 0.9, 0.35, f => {
      f.shade(0.35); f.lathe([[0.17, 0], [0.16, 0.08], [0.09, 0.15], [0.06, 0.8], [0.11, 0.88], [0.08, 0.96], [0.2, 1.05]], W)
      f.tube(seq(15, i => [0.1 * sin(i), i * 0.064, 0.1 * cos(i)]), 0.012, L); seq(8, i => f.at(0, i * 0.115 + 0.05, 0, i * 1.8 + 0.8, 1, () => {
        oval(f, L, -0.05, 0, 0.1, 0.07, 0.03, 0.02, -0.6); flower(f, i % 2 ? P : B, 0, 0, 0.13, 0.055)
      }))
      oval(f, B, 0, 1.25, 0.065, 0.29, 0.245, 0.36, 0, 20); oval(f, W, 0, 1.14, 0.13, 0.25, 0.14, 0.29, 0, 16)
      f.soft(0.31, 0.044, 0.08, 0.021, D, 0, 1.208, 0.39); f.tube([[0, 1.2, -0.1], [0, 1.27, -0.31], [0, 1.42, -0.37]], 0.14, B, 0.045); for (const k of sides) {
        oval(f, B, k * 0.088, 1.46, -0.37, 0.13, 0.05, 0.055, k * 0.48); oval(f, D, k * 0.28, 1.18, 0, 0.115, 0.044, 0.09, k * -0.45)
        oval(f, 0x24466b, k * 0.194, 1.285, 0.327, 0.03); oval(f, W, k * 0.19, 1.296, 0.35, 0.009); oval(f, P, k * 0.22, 1.24, 0.294, 0.033, 0.014)
        f.tube([[0, 1.47, 0], [k * 0.04, 1.62, 0], [k * 0.125, 1.59, 0]], 0.021, G, 0.009); oval(f, G, k * 0.14, 1.56, 0, 0.022, 0.034)
      }
      f.rod(0.013, 0.013, 0.33, G, 0.26, 1.4, -0.03); f.plate([[0, 0], [0.15, -0.05], [0, -0.1]], 0.01, R, 0.26, 1.56, -0.03, 0, 0, 0, 0.005)
    })
    // Lace hem, fluted parasol and silk tassels
    S.put(0.5, -3.5, 0, f => {
      f.shade(0.92); f.lathe([[0.4, 0], [0.37, 0.06], [0.12, 0.16], [0.07, 0.48], [0.12, 0.63], [0.09, 0.7], [0.66, 0.8], [0.72, 0.86], [0, 0.86]], W)
      f.rod(0.026, 0.035, 2.84, A, 0, 2.24, 0); oval(f, G, 0, 3.71, 0, 0.075, 0.115); seq(24, (i, a) => f.at(0, 0, 0, a, 1, () => {
        cut(f, W, [[-0.096, 0], [0.096, 0], [0.091, -0.1], [0.06, -0.15], [0, -0.17], [-0.06, -0.15], [-0.091, -0.1]], 0, 0.86, 0.714); flower(f, B, 0, 0.765, 0.716, 0.039)
      }))
      seq(12, (i, a) => f.at(0, 3, 0, a, 1, () => {
        const c = i % 2 ? B : W; const panel = new THREE.LatheGeometry([[1.75, 0], [1.39, 0.27], [0.72, 0.53], [0, 0.66]].map(p => new THREE.Vector2(...p)), 8, -PI / 12, PI / 6)
        f.add(panel, c); seq(8, j => {
          const edge = k => { const u = (k - 4) * PI / 48; return [1.75 * sin(u), -0.045 - 0.18 * sin(k * PI / 8), 1.75 * cos(u)] }; const l = edge(j), r = edge(j + 1)
          const geo = new THREE.BufferGeometry().setFromPoints([l, r, [l[0], 0, l[2]], [r[0], 0, r[2]]].map(p => new THREE.Vector3(...p)))
          geo.setIndex([0, 1, 2, 2, 1, 3]); geo.computeVertexNormals(); f.add(geo, c)
        })
        oval(f, G, 0, -0.23, 1.75, 0.036); f.rod(0.018, 0.045, 0.105, G, 0, -0.31, 1.75)
      }))
      // Painted china, amber tea and a layer cake
      for (const [x, z] of [[-0.35, 0.3], [0.1, -0.4]]) f.at(x, 0.86, z, x * 4, 1, () => {
        f.rod(0.142, 0.11, 0.022, B, 0, 0.011, 0); spin(f, W, [[0.037, 0.02], [0.076, 0.065], [0.083, 0.14]])
        hoop(f, 0.082, 0.006, G, 0, 0.14, 0); hoop(f, 0.037, 0.009, W, 0.089, 0.09, 0, 0); f.rod(0.08, 0.079, 0.006, 0xba6439, 0, 0.125, 0)
      })
      f.at(0.325, 0.86, 0.14, -0.55, 1, () => {
        oval(f, W, 0, 0.136, 0, 0.166, 0.15, 0.166, 0, 16); hoop(f, 0.099, 0.017, B, -0.176, 0.15, 0, 0)
        f.tube([[0.12, 0.1, 0], [0.21, 0.15, 0], [0.27, 0.26, 0]], 0.06, W, 0.027); flower(f, B, 0, 0.14, 0.167, 0.06)
        oval(f, B, 0, 0.26, 0, 0.12, 0.05); oval(f, G, 0, 0.32, 0, 0.03)
      })
      f.at(-0.25, 0.86, -0.15, 0, 1, () => {
        spin(f, B, [[0.09, 0], [0.03, 0.035], [0.03, 0.1], [0.2, 0.13], [0, 0.135]]); seq(4, i => f.rod(0.155, 0.155, 0.044, [A, P, A, W][i], 0, 0.155 + i * 0.044, 0))
        seq(8, (i, a) => oval(f, i % 2 ? W : R, 0.111 * sin(a), 0.33, 0.111 * cos(a), 0.036, i % 2 ? 0.03 : 0.052))
      })
    })
    // Scallop shell chairs
    for (const k of sides) S.put(0.5 + k * 1.25, -3.5, -k * H, f => {
      f.shade(0.37); f.rod(0.3, 0.28, 0.07, W, 0, 0.405, 0); oval(f, B, 0, 0.437, 0, 0.3, 0.053, 0.3, 0, 14)
      for (const x of sides) for (const z of sides) f.rod(0.032, 0.022, 0.41, W, x * 0.185, 0.2, z * 0.185, -z * 0.16, 0, x * 0.16)
      seq(7, i => { const a = (i - 3) * 0.27; oval(f, i % 2 ? W : B, sin(a) * 0.27, 0.44 + cos(a) * 0.27, -0.264, 0.088, 0.306, 0.05, -a) }); bow(f, P, 0, 0.55, -0.2)
    })
    // Bent wicker handles and folds of linen
    function basket (f) {
      f.shade(0.4); spin(f, A, [[0.26, 0], [0.35, 0.31], [0, 0.31]])
      seq(5, i => hoop(f, 0.27 + i * 0.021, 0.016, G, 0, 0.04 + i * 0.066, 0)); hoop(f, 0.347, 0.022, A, 0, 0.3, 0, 0, PI)
      seq(3, i => f.soft(0.45, 0.067, 0.37, 0.033, [B, W, P][i], 0, 0.32 + i * 0.064, 0, i * 0.15)); bow(f, B, 0, 0.32, 0.36)
    }
    // Washing day
    S.put(18.4, -5.1, 0.32, basket)
    S.put(17, -6, 0, f => {
      f.rod(0.014, 0.014, 4.2, A, 0, 2.3, 0, 0, 0, H); for (const x of [-2.1, 2.1]) {
        f.shade(0.24, x); f.rod(0.054, 0.077, 2.45, W, x, 1.22, 0); oval(f, B, x, 2.48, 0, 0.091); for (const y of [0.12, 2.25, 2.38]) f.rod(0.079, 0.079, 0.042, G, x, y, 0)
      }
    })
    for (const [i, x] of [-1.35, -0.3, 0.6, 1.4].entries()) S.mover(g => {
      g.position.set(17 + x, 2.3, -6); g.add(Shapes.form(f => {
        for (const k of sides) {
          const u = k * [0.17, 0.3, 0.135, 0.17][i]; f.rod(0.024, 0.023, 0.15, A, u, 0, 0.025, 0, 0, k * 0.12); oval(f, G, u, 0, 0.049, 0.015); if (i === 2) {
            f.rod(0.068, 0.054, 0.34, W, u, -0.17, 0); oval(f, W, u + 0.04, -0.34, 0, 0.1, 0.056, 0.056); for (const y of [-0.04, -0.09]) f.rod(0.07, 0.069, 0.025, P, u, y, 0)
            oval(f, P, u + 0.114, -0.34, 0, 0.039, 0.048)
          }
        }
        if (i === 1) {
          f.soft(0.77, 1.12, 0.034, 0.017, W, 0, -0.55, 0); seq(9, j => f.add(new THREE.PlaneGeometry(0.77, 0.06), B, 0, -0.07 - j * 0.12, 0.018))
          seq(13, j => f.rod(0.009, 0.006, 0.07, W, j * 0.06 - 0.36, -1.14, 0))
        } else if (i !== 2) {
          const c = i ? P : W, trim = i ? W : D; f.plate([[-0.19, 0], [-0.09, 0], [0, -0.065], [0.09, 0], [0.19, 0], [0.16, -0.4], [-0.16, -0.4]], 0.05, c)
          for (const k of sides) {
            oval(f, c, k * 0.235, -0.126, 0, 0.099, 0.146, 0.081, k * 0.55); cut(f, trim, [[0, -0.2], [k * 0.2, -0.045], [k * 0.14, 0], [0, -0.09]], 0, 0, 0.048)
          }
          f.at(0, 0, 0, 0, [1, 1, 0.37], () => spin(f, c, [[0.39, -1], [0.38, -0.94], [0.22, -0.44], [0.16, -0.36]]))
          seq(6, j => flower(f, trim, j * 0.12 - 0.3, -0.89, 0.14, 0.036)); bow(f, i ? B : R, 0, -0.19, 0.07)
        }
      })); return t => { g.rotation.x = 0.12 + sin(t * 1.8 + x) * 0.14 + sin(t * 3 + i) * 0.035 }
    })
    // Flower seller's cart
    S.put(18.3, -0.5, -0.3, f => { // clear of the house: near it the ground is bent straight, and pulls things out of shape
      f.shade(1, 0, 0, 0.56); f.soft(1.9, 0.32, 0.95, 0.055, B, 0, 0.65, 0); f.soft(1.94, 0.06, 0.99, 0.025, W, 0, 0.81, 0); for (const k of sides) {
        f.rod(0.032, 0.045, 1.53, A, k * 0.86, 1.48, 0); f.rod(0.036, 0.038, 0.55, A, 0.76, 0.27, k * 0.33); f.at(-0.48, 0.39, k * 0.52, 0, 1, () => {
          hoop(f, 0.35, 0.043, D, 0, 0, 0, 0); oval(f, G, 0, 0, 0, 0.085); seq(6, j => f.rod(0.017, 0.017, 0.68, W, 0, 0, 0, 0, 0, j * PI / 6))
        })
      }
      seq(9, j => {
        const x = (j - 4) * 0.23, c = j % 2 ? W : B; for (const k of sides) {
          f.add(new THREE.PlaneGeometry(0.231, 0.67), c, x, 2.13, k * 0.306, H - k * 0.417); oval(f, c, x, 1.99, k * 0.608, 0.118, 0.129, 0.023)
        }
      })
      seq(6, j => f.at(j % 3 * 0.55 - 0.55, 0.84, j < 3 ? 0.22 : -0.22, 0, 1, () => {
        f.rod(0.19, 0.135, 0.3, W, 0, 0.15, 0); f.rod(0.2, 0.2, 0.03, G, 0, 0.29, 0); seq(9, (m, a) => f.at(0, 0, 0, a, 1, () => {
          const h = 0.43 + rand() * 0.23; f.rod(0.011, 0.015, h - 0.18, L, 0, h / 2 + 0.09, 0.09, 0.47); flower(f, [B, P, W][(j + (m % 4 === 0)) % 3], 0, h, 0.18, 0.104, -0.7)
        }))
      }))
    })
    // Gingham picnic and lemonade
    S.put(-4.6, 7.2, 0.2, f => {
      f.shade(1.55, 0, 0, 1.12); f.soft(3, 0.035, 2.2, 0.017, W, 0, 0.03, 0)
      seq(120, i => { const j = i % 12, k = Math.floor(i / 12); f.add(new THREE.PlaneGeometry(0.24, 0.21), [B, W, P][j % 2 + k % 2], j * 0.24 - 1.32, 0.05, k * 0.21 - 0.945, -H) })
      for (const k of sides) {
        seq(22, j => f.rod(0.013, 0.009, 0.11, W, k * 1.54, 0.03, j * 0.1 - 1.05, 0, 0, H)); f.at(k * 0.19 + 0.5, 0.05, 0.37, 0, 1, () => {
          f.as('glass', () => f.rod(0.09, 0.065, 0.27, W, 0, 0.135, 0)); f.rod(0.08, 0.06, 0.18, k > 0 ? P : G, 0, 0.098, 0)
          f.rod(0.009, 0.009, 0.33, D, 0, 0.23, 0, 0, 0, k * 0.24); hoop(f, 0.09, 0.005, W, 0, 0.27, 0)
        })
      }
      f.at(0.75, 0.05, -0.45, -0.25, 1, basket); f.rod(0.34, 0.28, 0.05, W, -0.28, 0.08, 0.12)
      for (const k of sides) seq(4, i => f.plate([[-0.16, -0.12], [0.16, -0.12], [0, 0.12]], 0.019, [A, L, R, A][i], -0.28, 0.12 + i * 0.034, 0.12 + k * 0.13, k * H, 0, 0, 0.007))
    })
    // Velvet rabbit
    S.put(-5.8, 6.5, 0.9, f => {
      f.shade(0.27); oval(f, W, 0, 0.22, 0, 0.177, 0.206, 0.16, 0, 14); oval(f, W, 0, 0.493, 0, 0.214, 0.184, 0.192, 0, 16); for (const k of sides) {
        oval(f, W, k * 0.094, 0.735, 0, 0.066, 0.17, 0.05, -k * 0.23); oval(f, P, k * 0.098, 0.75, 0.034, 0.039, 0.122, 0.02, -k * 0.23)
        oval(f, W, k * 0.12, 0.088, 0.102, 0.09, 0.087, 0.126); oval(f, W, k * 0.16, 0.24, 0.06, 0.054, 0.115, 0.058, k * 0.43)
        oval(f, 0x24466b, k * 0.08, 0.505, 0.175, 0.017); oval(f, P, k * 0.114, 0.46, 0.15, 0.031, 0.015)
      }
      oval(f, P, 0, 0.466, 0.19, 0.023, 0.016); bow(f, B, 0, 0.318, 0.15, 0.76)
    })
    // Plank mill and overlapping blue tiles
    S.put(-17, 1.5, 0.7, f => {
      f.shade(0.94); seq(22, (i, a) => f.add(new THREE.CylinderGeometry(0.49, 0.8, 2.4, 2, 1, true, a, PI / 11), i % 2 ? W : [0xe6dacc, 0xfffef6], 0, 1.2, 0))
      for (const y of [0.11, 1.06, 2.29]) f.rod(0.825 - y * 0.13, 0.84 - y * 0.13, 0.07, A, 0, y, 0)
      seq(5, i => f.rod(0.55 - i * 0.135, 0.71 - i * 0.135, 0.16, i % 2 ? B : D, 0, 2.43 + i * 0.145, 0))
      oval(f, G, 0, 3.13, 0, 0.074); f.rod(0.39, 0.39, 0.18, B, 0, 0.44, 0.72, H); hoop(f, 0.4, 0.043, W, 0, 0.44, 0.82, 0)
      oval(f, G, 0.23, 0.44, 0.825, 0.05); f.rod(0.087, 0.087, 0.54, G, 0, 2.18, 0.72, H)
    })
    S.mover(g => {
      g.position.set(-17 + sin(0.7), 2.18, 1.5 + cos(0.7)); g.rotation.y = 0.7; g.add(Shapes.form(f => {
        oval(f, G, 0, 0, 0, 0.157); seq(4, (i, a) => f.turn(0, 0, 0, 0, 0, a, 1, () => {
          f.rod(0.027, 0.045, 1.35, A, 0, 0.675, 0); for (const x of [0.15, 0.3]) f.rod(0.017, 0.017, 0.96, W, x, 0.86, 0)
          seq(6, j => f.rod(0.017, 0.017, 0.33, W, 0.15, 0.39 + j * 0.19, 0, 0, 0, H))
        }))
      })); return t => { g.children[0].rotation.z = t * 0.28 }
    })
    // Stargazer's brass telescope
    S.put(-10.6, -6.4, 2.6, f => {
      f.shade(0.56); seq(3, (i, a) => f.at(0, 0, 0, a, 1, () => {
        f.rod(0.043, 0.026, 1.62, W, 0, 0.765, 0.245, -0.31); oval(f, G, 0, 0.046, 0.475, 0.05); f.rod(0.041, 0.041, 0.086, D, 0, 0.6, 0.297, -0.31)
      }))
      oval(f, G, 0, 1.51, 0, 0.13); f.turn(0, 1.55, 0, Math.asin(0.4), 0, 0, 1, () => {
        f.rod(0.106, 0.149, 0.85, B, 0, 0, -0.185, H); f.rod(0.048, 0.078, 0.26, D, 0, 0, 0.37, H)
        for (const [z, r] of [[-0.6, 0.155], [-0.5, 0.15], [0.22, 0.116], [0.48, 0.058]]) f.rod(r, r, 0.043, G, 0, 0, z, H)
        f.as('glass', () => oval(f, W, 0, 0, -0.62, 0.138, 0.138, 0.042))
      })
    }, { y: 3 })
    // Hutch with hay spilling over the sill
    S.put(-13.4, -2.4, 0.4, f => {
      f.shade(0.69); f.soft(1.08, 0.67, 0.8, 0.044, A, 0, 0.34, 0); f.plate([[-0.54, 0], [0, 0.39], [0.54, 0]], 0.76, W, 0, 0.66, 0)
      f.rod(0.245, 0.245, 0.02, 0x513f49, 0, 0.29, 0.407, H); hoop(f, 0.25, 0.032, W, 0, 0.29, 0.43, 0)
      for (const k of sides) seq(4, i => f.rod(0.081, 0.081, 0.92, i % 2 ? B : D, k * (0.07 + i * 0.151), 1.01 - i * 0.106, 0, H))
      seq(18, i => f.rod(0.007, 0.014, 0.19, G, rand() * 0.4 - 0.2, 0.079, 0.46 + rand() * 0.1, 0.6, 0, rand() * 2 - 1))
    })
    // One anchored bay per metre, with the gate turned outwards
    function fence (x, z, a, gate = false) {
      S.put(x, z, a, f => {
        f.shade(0.51, 0, 0, 0.096); for (const y of [0.16, 0.44]) f.rod(0.036, 0.036, 1.01, A, 0, y, -0.044, 0, 0, H); seq(4, i => {
          const u = i * 0.25 - 0.375
          f.plate([[-0.077, 0], [-0.077, 0.55], [-0.054, 0.605], [0, 0.627], [0.054, 0.605], [0.077, 0.55], [0.077, 0]], 0.044, gate ? B : W, u, 0, 0, 0, 0, 0, 0)
          for (const y of [0.16, 0.44]) f.add(new THREE.CircleGeometry(0.014, 6), G, u, y, 0.023)
        })
        if (gate) { f.rod(0.022, 0.022, 0.89, A, 0, 0.3, -0.06, 0, 0, 1.23); oval(f, G, 0.38, 0.49, 0.05, 0.047) }
      })
    }
    seq(6, i => { fence(i - 14.5, -4, PI); if (i !== 2 && i !== 3) fence(i - 14.5, 0, 0) }); for (const k of sides) {
      seq(4, i => fence(-12 + k * 3, i - 3.5, k * H)); fence(-12 + k * 0.86, 0.48, k * 1.287, true)
    }
    // The cherry's roots, spreading limbs and low swing bough
    S.put(-2, -8, 0, f => {
      f.shade(2.16); f.tube([[0, 0, 0], [0.28, 1.6, 0], [-0.08, 2.6, 0], [0, 4.9, 0]], 0.51, bark, 0.18)
      f.tube([[0, 2.21, 0], [-0.5, 3.28, 1.1], [-1.5, 3.5, 2.4], [-1.96, 4.33, 2.53]], 0.25, bark, 0.09)
      f.tube([[-2.09, 3.51, 2.4], [-1.5, 3.5, 2.4], [-0.92, 3.57, 2.4]], 0.116, bark, 0.082); seq(6, (i, a) => f.at(0, 0, 0, a, 1, () => {
        f.tube([[0.12, 0.9, 0], [0, 0.19, 0.62], [0.2, 0, 1.29]], 0.218, bark, 0.036); f.tube([[0, 2.42 + i % 2 * 0.6, 0], [0.36, 3.62, 1.35], [0, 4.75, 2.39]], 0.19, bark, 0.061)
      }))
    })
    seq(10, (i, a) => S.put(-2 + 2.3 * sin(a), -8 + 2.3 * cos(a), a, f => {
      f.rock(1.56, 1.19, 1.49, i % 3 ? P : [0xf6b3c1, 0xfffaf2], 0, 4.94, 0, { seed: i, edged: false })
      f.rock(1.47, 1.08, 1.59, [0xf6b3c1, 0xfffaf2], 0, 5.85, -1.27, { seed: i + 5, edged: false }); seq(14, j => {
        const u = rand() - 0.5, v = rand() * 1.8 - 0.95; f.at(0, 4.94, 0, u, 1, () => flower(f, j % 2 ? W : P, 0, 1.17 * sin(v), 1.51 * cos(v), 0.11 + rand() * 0.1, -v))
      })
    }))
    // Petals drift independently within one carried group
    S.mover(g => {
      g.position.set(-2, 0, -8)
      const petals = seq(24, i => { const p = Shapes.form(f => oval(f, i % 3 ? P : W, 0, 0, 0, 0.054, 0.013, 0.032, 0, 6)); g.add(p); return p })
      return t => {
        for (let i = 0; i < petals.length; i++) {
          const p = petals[i], h = (i * 0.37 + t * 0.105) % 1, r = 1 + i % 7 * 0.37
          p.position.set(r * sin(i * 2.4) + sin(t + i) * 0.38, 4.8 * (1 - h), r * cos(i * 2.4) + cos(t + i) * 0.32); p.rotation.set(t + i, t * 2, i)
        }
      }
    })
    // The caller controls the swing
    const swing = S.mover(g => {
      g.position.set(-3.5, 3.45, -5.6); g.add(Shapes.form(f => {
        f.soft(1.05, 0.105, 0.43, 0.05, B, 0, -2.85, 0); for (const x of [-0.46, 0.46]) {
          f.rod(0.021, 0.021, 2.96, A, x, -1.415, 0); bow(f, P, x, -2.63, 0.036)
          seq(11, i => flower(f, i % 2 ? P : W, x + sin(i * 2) * 0.034, -0.16 - i * 0.215, 0.023, 0.057))
        }
      })); return () => {}
    })
    // Jacaranda, lemon and silver birch
    for (const [i, [x, z]] of [[17, 4], [-17, -5], [8, -13]].entries()) S.put(x, z, i, f => {
      const wood = i === 2 ? W : bark, crown = [B, L, [0x76ab84, 0xe2eca6]][i]
      f.shade(1.16); f.tube([[0, 0, 0], [0.11, 1.45, 0], [0, 3.3, 0]], 0.21, wood, 0.082)
      if (i === 2) seq(8, j => oval(f, 0x63566a, 0.09, 0.17 + j * 0.24, 0.17 - j * 0.009, 0.093, 0.023, 0.022, j % 2 * 0.21))
      f.rock(1.13, 1.16, 1.13, crown, 0, 3.33, 0, { edged: false, seed: i + 3 }); seq(5, (j, a) => f.at(0, 0, 0, a, 1, () => {
        f.tube([[0.06, 1.52, 0], [0, 2.22, 0.54], [0, 2.84, 0.78]], 0.084, wood, 0.034)
        f.rock(0.75, 0.92, 0.71, crown, 0, 2.98, 0.68, { edged: false, seed: j }); seq(4, k => {
          if (i === 1) oval(f, [0xefaa36, 0xffef82], k * 0.225 - 0.34, 2.59 + rand() * 0.69, 1.32, 0.089, 0.126)
          else flower(f, i ? W : [0x8682e6, 0xe4deff], k * 0.22 - 0.33, 2.6 + rand() * 0.68, 1.35, 0.134)
        })
      }))
    })
    // Serrated leaves and three domes of four-petalled florets
    const beds = [[3.4,-1.4],[4.6,-1.2],[12.6,-1.2],[13.8,-1.6],[14.4,-4],[14.4,-6.4],[2.4,-3.6],[2.4,-8.6],[-1.5,3.2],[1,4.4],[4.2,4.6],[-16.5,6],[-14,8],[-8,1.2],
      [-11.5,2.4],[10.2,6],[12.4,7],[16.6,6.6],[18.6,2],[19,-2.6],[14.2,-9.2],[9,-11.6],[5,-13],[-1,-13.4],[-7,-14],[-18.2,-2.6],[-5.5,-10.2]]
    // (none at the edge of a step: its foot would be drawn down over it)
    const leaf = seq(16, (i, a) => [0.15 * sin(a) * (i % 2 ? 1 : 0.75), 0.28 * cos(a)])
    const floret = seq(12, (i, a) => { const r = i % 3 ? 0.084 : 0.032; return [r * sin(a), r * cos(a)] })
    for (const [i, [x, z]] of beds.entries()) S.put(x, z, rand() * 6, f => {
      const c = [B, [0x9474c4, 0xe1c9ff], W, P][i % 4]; f.shade(0.49); oval(f, L, 0, 0.25, 0, 0.46, 0.32, 0.46, 0, 6)
      seq(10, (j, a) => f.at(0, 0, 0, a, 1, () => cut(f, L, leaf, 0, 0.245, 0.367, 0.68, j % 2 * 0.4)))
      seq(3, (j, a) => f.at(0, 0.51 + j * 0.065, 0, a, 1, () => {
        oval(f, c, 0, 0, 0.226, 0.244, 0.22, 0.244, 0, 6); seq(12, k => f.at(0, 0, 0.226, k * 2.4, 1, () => {
          const u = 1.45 - k * 0.135; cut(f, k % 3 ? [c[0], 0xfffaf2] : c, floret, 0, 0.223 * sin(u), 0.244 * cos(u), -u)
        }))
      }))
    }, { s: 0.8 + rand() * 0.5 })
    // Easel, canvas and paint tray
    S.put(-8.5, 4.4, PI + 0.35, f => {
      f.shade(0.61); f.rod(0.04, 0.04, 2.16, A, 0, 1.03, -0.33, 0.25); for (const k of sides) {
        f.rod(0.039, 0.045, 2.14, A, k * 0.29, 1.04, -0.066, -0.1, 0, k * 0.169); for (const y of [0.62, 0.76]) oval(f, G, k * 0.35, y, 0.035, 0.027)
      }
      f.soft(1.34, 0.08, 0.29, 0.025, A, 0, 0.74, 0.103); f.soft(1.14, 1.14, 0.048, 0.015, 0xfffaf2, 0, 1.4, 0.06, -0.1)
      f.soft(0.35, 0.066, 0.16, 0.023, A, 0, 1.997, -0.01); oval(f, G, 0, 2, 0.085, 0.027)
    })
    S.put(-9.6, 4.9, 0, f => {
      f.shade(0.49); oval(f, A, 0, 0.04, 0.18, 0.32, 0.04, 0.19); seq(5, (i, a) => {
        const c = [R, B, G, L, P][i]; oval(f, c, 0.235 * cos(a), 0.074, 0.18 + sin(a) * 0.116, 0.04, 0.014)
        f.rod(0.066, 0.074, 0.14, c, i * 0.16 - 0.4, 0.07, -0.17); f.rod(0.071, 0.071, 0.023, W, i * 0.16 - 0.4, 0.15, -0.17)
        f.rod(0.01, 0.008, 0.36, A, 0.437 - i * 0.034, 0.29, 0, 0, 0, (i - 2) * 0.18); oval(f, c, 0.5 - i * 0.065, 0.467, 0, 0.019, 0.05)
      }); f.rod(0.096, 0.08, 0.22, B, 0.37, 0.11, 0)
    })
    // Pearl lanterns
    for (const [x, z] of [[3, 1.4], [9.6, 2.6], [-6, 0.4]]) S.put(x, z, 0, f => {
      f.shade(0.29); spin(f, D, [[0.18, 0], [0.16, 0.12], [0.08, 0.21], [0.04, 1.26], [0.11, 1.35], [0.17, 1.4]])
      f.as('glow', () => oval(f, [0xffcb82, 0xfffbe1], 0, 1.59, 0, 0.213, 0.24, 0.213, 0, 14))
      spin(f, B, [[0.19, 1.75], [0.156, 1.82], [0.05, 1.89], [0, 1.91]]); oval(f, G, 0, 1.935, 0, 0.057)
      seq(6, (i, a) => f.at(0, 0, 0, a, 1, () => flower(f, G, 0, 1.378, 0.15, 0.049)))
    })
    // Day butterflies
    for (const [i, [x, z]] of beds.slice(0, 24).filter((_, j) => j % 4 === 0).entries()) S.mover(g => {
      const wings = sides.map(k => {
        const wing = Shapes.form(f => {
          oval(f, [B, P, G][i % 3], k * 0.083, 0, 0.043, 0.091, 0.009, 0.072)
          oval(f, W, k * 0.063, 0, -0.047, 0.062, 0.008, 0.055); oval(f, W, k * 0.118, 0.009, 0.049, 0.021, 0.004)
        }); g.add(wing); return wing
      })
      g.add(Shapes.form(f => oval(f, D, 0, 0, 0, 0.014, 0.015, 0.083))); return (t, dt, night) => {
        const a = t * 0.52 + i, flap = 0.46 + 0.69 * sin(t * 16 + i)
        g.visible = night <= 0.4; g.position.set(x + 1.2 * sin(a), 1.29 + sin(3 * a) * 0.32, z + 1.2 * cos(a))
        g.rotation.y = a + H; wings[0].rotation.z = -flap; wings[1].rotation.z = flap
      }
    })
    return { swing }
  }
  return { build }
})()
