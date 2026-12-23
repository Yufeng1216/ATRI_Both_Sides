/* global THREE, Shapes */
'use strict'
window.HomeFar = (() => {
  const P = Math.PI, H = P / 2, { sin, cos } = Math
  const W = [0xc1e5f5, 0xfffaf2], B = [0x5b8fd6, 0x78bce8], D = [0x24466b, 0x507ea6], G = [0xbf8447, 0xeac477]
  const L = [0x4f9a78, 0xa9dca0], T = [0xc9a57c, 0xefdcbc], R = [0xd74e62, 0xff9083], A = [0x72cfce, 0xc1f6ea]
  const F = [[0xe8779f, 0xf6b3c1], [0x9576cb, 0xe2caff], [0xeac477, 0xfff3ba], W, R]
  const both = [-1, 1], loop = (n, fn) => { for (let i = 0; i < n; i++) fn(i, i * 2 * P / n) }
  const oval = (f, c, x, y, z, w, h, d, a = 0, b = 0, k = 8) =>
    f.add(new THREE.SphereGeometry(1, k, k * .625 | 0), c, x, y, z, 0, b, a, { scale: [w, h, d] })
  const bar = (f, c, x, y, z, w, h, d, a = 0, b = 0) =>
    f.plate([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]], d, c, x,y,z,0,b,a,0)
  const hoop = (f, r, y, c, t = .03, x = 0, z = 0, arc = 2 * P) =>
    f.add(new THREE.TorusGeometry(r,t,5,24,arc), c, x,y,z,H)
  function island (r, solid, build) {
    return { r, solid, n: 1, draw: (f, random) => {
      hoop(f,r-.16,-.12,A,.115); f.lathe([[r-.3,-1.2],[r-.3,0],[r-.45,.23],[r-.73,.42],[0,.43]], [0xf3dfb8,0xfff3d8],0,0,0)
      f.lathe([[r-.58,.32],[r-.76,.46],[r-.95,.5],[0,.5]], L,0,0,0); f.at(0,.5,0,0,1,() => { f.shade((r-.95)*.86); build(f,random) })
    } }
  }
  function bloom (f,x,y,z,i,s = 1) {
    f.at(x,y,z,0,s,() => {
      oval(f,L,0,0,0,.23,.14,.17); loop(3,(j,a) => oval(f,F[i%5],.1*cos(a),.12+.1*sin(a),.08,.1,.1,.1,0,0,6)); oval(f,G,0,.12,.16,.06,.06,.05,0,0,6)
    })
  }
  function pane (f,x,y,z) {
    bar(f,W,x,y,z,.76,1.15,.1); bar(f,D,x,y,z+.06,.64,1,.03); f.as('glass',() => bar(f,A,x,y,z+.09,.63,.98,.02)); bar(f,W,x,y,z+.11,.04,1,.04); bar(f,W,x,y+.14,z+.11,.66,.05,.04)
    bar(f,B,x,y-.58,z,.88,.09,.33)
  }
  function hull (f,c) {
    f.at(0,0,0,0,[1,1,.34],() => {
      f.lathe([[1,-.33],[1.36,.19],[1.38,.27],[1.27,.27],[1.14,.07],[0,.07]],c,0,0,0); hoop(f,1.34,.27,T,.05)
    })
    for (const x of [-.71,0,.71]) bar(f,T,x,.23,0,.2,.05,.75)
  }
  function gull (f,x,y,z,s) {
    f.at(x,y,z,0,s,() => {
      oval(f,W,0,0,0,.09,.09,.23); f.cone(.046,.15,G,0,.036,.26,H)
      for (const k of both) f.plate([[0,0],[k*.24,.16],[k*.56,.08],[k*.26,.09]],.08,W,0,0,0,0,0,0,.006)
    })
  }
  const THINGS = [
    // The school clock stopped at ten past ten
    { r: 4.4, n: 1, solid: 5.8, draw: f => {
      f.soft(6.4,3,2.5,.12,T,0,.48,-.72)
      for (const y of [.13,1.85,2]) bar(f,W,0,y,-.72,6.59,.1,2.68)
      for (const k of both) {
        f.soft(6.86,.16,1.78,.07,B,0,2.3,-.72+k*.76,k*.43)
        for (let j = 1; j <= 3; j++) { const x = k*j*.89; pane(f,x,1,.54); bloom(f,x,.46,.8,j,1.35) }
      }
      f.soft(1.55,4.9,1.6,.09,W,0,1.7,0)
      for (const y of [2.38,2.57,4.05]) bar(f,B,0,y,0,1.8,.12,1.8)
      f.cone(1.32,1.55,D,0,4.88,0); f.ball(.14,G,0,5.7,0); f.rod(.59,.59,.11,W,0,3.32,.82,H); f.ring(.58,.055,G,0,3.32,.9)
      loop(12,(i,a) => bar(f,D,.48*sin(a),3.32+.48*cos(a),.9,.034,.085,.04,-a))
      for (const k of both) bar(f,D,k*.14,3.41,.94,.045,.34+.09*k,.04,-k)
      f.tube([[-1.75,.47,.8],[-1.8,.14,1.55],[-1.32,.28,2.4]],.026,T)
      f.at(0,0,2.4,0,1,() => { hull(f,B); f.rod(.04,.05,2.3,T,0,.35,0,1.36,.5); oval(f,G,.54,.61,.99,.14,.05,.32,0,.5) })
    } },
    // A striped sling between coconut palms
    island(4.2,3.9,f => {
      for (const k of both) {
        for (const z of [-1.85,-.21]) f.rod(.11,.14,1.2,T,k*1.24,.47,z)
        f.soft(2.13,.14,2.59,.06,B,k*.83,3.01,-1,0,0,-k*.63); pane(f,k*.91,1.84,.03)
        const x = k*1.88; f.tube([[x,-.12,1.26],[x*.94,1.5,1.26],[x,2.96,1.26]],.15,T,.09); loop(8,(i,a) => f.at(x,2.96,1.26,a,1,() => {
          oval(f,L,.55,.09,0,.69,.11,.24,.15); oval(f,L,1.29,-.07,0,.52,.07,.17,-.62)
        }))
        for (const j of both) f.ball(.13,G,x+j*.12,2.77,1.32)
      }
      f.soft(3.32,.14,2.56,.06,T,0,.87,-.92); f.plate([[-1.4,0],[1.4,0],[1.4,1.55],[0,2.55],[-1.4,1.55]],2,W,0,.91,-1); bar(f,B,0,1.68,.06,.76,1.56,.1); f.ball(.06,G,.24,1.63,.14)
      loop(7,i => f.tube([[-1.8,1.46,1.26],[0,.44,1+i*.09],[1.8,1.46,1.26]],.054,i%2 ? W : F[0]))
      oval(f,R,1.57,1,.23,.29,1.12,.09,-.26,0,16); oval(f,W,1.57,1,.3,.07,1.11,.045,-.26)
    }),
    // Winter garden with a glazed ridge
    island(4,3.8,(f,random) => {
      f.soft(4.6,.39,3.2,.1,B,0,.13,0)
      for (const k of both) {
        f.as('glass',() => {
          f.plate([[-2.2,0],[2.2,0],[2.2,2],[0,3],[-2.2,2]],.02,W,0,.3,k*1.5); bar(f,A,k*2.2,1.3,0,.03,2,3); bar(f,B,k*1.1,2.8,0,2.42,.035,3,-k*.427)
        })
        for (const y of [1.2,2.3]) bar(f,B,0,y,k*1.5,4.55,.09,.12)
        loop(5,i => bar(f,W,(i-2)*1.1,1.3,k*1.5,.08,2,.09)); loop(5,i => {
          bar(f,W,k*1.1,2.8,i*.76-1.52,2.56,.09,.1,-k*.427); if (i%2 === 0) bar(f,W,k*2.2,1.3,i*.76-1.52,.1,2,.1)
          const x = k*(.84+random()*.94), z = i*.55-1.1, h = .68+random()*.77; f.rod(.26,.17,.41,T,x,.51,z); f.rod(.03,.04,h,L,x,.66+h/2,z); bloom(f,x,.66+h,z,i,1.54)
        })
        f.ball(.13,G,0,3.34,k*1.59)
      }
      bar(f,W,0,3.32,0,.15,.14,3.24); bar(f,W,0,.19,1.74,1.54,.22,.55)
    }),
    // A necklace of sand around the flamingo pool
    { r: 4, n: 1, draw: f => {
      for (const r of [1.79,3.84]) hoop(f,r,-.1,A,.09)
      f.lathe([[3.7,-1.2],[3.64,.03],[3.28,.36],[2.78,.47],[2.23,.36],[2,.06],[1.96,-1.2]], [0xf3dfb8,0xfff3d8],0,0,0)
      f.lathe([[3.32,.34],[3.05,.49],[2.66,.51],[2.36,.4]],L,0,0,0); loop(7,(i,a) => bloom(f,2.84*sin(a),.55,2.84*cos(a),i%3,1.4))
      loop(3,i => f.at((i-1)*1.04,0,i%2 ? .68 : -.38,i===2 ? P : -.3,1,() => {
        for (const k of both) f.rod(.022,.018,.84,R,k*.07,.29,0,0,0,k*.14)
        oval(f,F[0],0,.71,0,.42,.23,.24); oval(f,R,-.09,.73,.15,.32,.13,.1,.21); f.tube([[.24,.75,0],[.4,1,0],[.24,1.35,0],[.44,1.58,0]],.075,F[0],.05)
        f.ball(.13,F[0],.46,1.56,0); f.cone(.071,.2,D,.62,1.51,0,0,0,-2); f.ball(.019,D,.51,1.59,.115)
      }))
    } },
    // Split copper-blue shutters, brass finder and viewing deck
    island(3.6,4.8,f => {
      f.rod(1.51,1.72,2.15,W,0,.99,0)
      for (const y of [.12,1.92,2.12]) f.rod(1.8,1.8,.12,B,0,y,0)
      loop(12,(i,a) => f.at(0,0,0,a,1,() => {
        f.rod(.026,.035,.51,G,0,2.41,1.74)
        if (i%2) { f.rod(.29,.29,.13,D,0,1.15,1.61,H); f.ring(.3,.046,G,0,1.15,1.69) }
        else f.star(.15,G,0,1.37,1.6)
      }))
      hoop(f,1.74,2.66,G)
      for (const k of both) { f.add(new THREE.SphereGeometry(1.52,20,12,k*H,P,0,H),B,k*.24,2.18,0); f.ring(1.52,.055,W,k*.24,2.18,0,0,H,0,P) }
      f.turn(0,2.41,0,.91,0,0,1,() => {
        f.rod(.21,.14,2.85,D,0,.74,0)
        for (const y of [.45,1.36,1.94,2.15]) f.rod(.23,.23,.09,G,0,y,0)
        f.as('glass',() => f.ball(.2,A,0,2.15,0))
      })
      pane(f,0,.62,1.66)
    }),
    // Linen sails above lavender furrows
    island(3.6,5.8,f => {
      f.rod(.92,1.38,3.65,W,0,1.74,-.49); f.lathe([[1.42,3.48],[1.44,3.62],[1.15,3.8],[.6,4.54],[0,4.85]],B,0,0,-.49); f.ball(.14,G,0,4.86,-.49); pane(f,0,.62,.86)
      f.rod(.22,.22,.96,D,0,3.12,.81,H); f.ball(.26,G,0,3.12,1.31); loop(4,(i,a) => f.turn(0,3.12,1.22,0,0,a+.54,1,() => {
        bar(f,T,0,1.19,0,.09,2.43,.12); f.plate([[0,.69],[.3,.79],[.56,2.36],[0,2.36]],.04,W); loop(5,j => bar(f,B,.15+j*.03,.8+j*.38,.05,.32+j*.06,.04,.04))
      }))
      for (const k of both) loop(2,j => loop(7,i => {
        const x = k*(1.36+j*.44), z = i*.46-1.26; oval(f,L,x,.09,z,.23,.23,.33); oval(f,F[1],x,.36,z,.135,.31,.18,.21*cos(i))
      }))
    }),
    // Grand piano with a raised lid and trailing racemes
    island(3.6,3.7,(f,random) => {
      for (const k of both) {
        for (const j of both) { f.rod(.098,.13,3.14,T,k*1.85,1.47,j*1.21); f.rod(.16,.16,.15,G,k*1.85,2.86,j*1.21) }
        bar(f,T,0,3,k*1.21,4.35,.18,.19); loop(11,i => {
          const x = i*.4-2, h = .23+random()*.57; oval(f,L,x,3.18,k*1.38,.45,.21,.39); oval(f,F[1],x,3.14-h*.59,k*1.55,.18,h*.62,.16)
          oval(f,[0x8661bf,0xceacee],x,3.14-h*1.26,k*1.55,.1,h*.38,.11)
        })
      }
      loop(9,i => bar(f,T,i*.5-2,3.13,0,.12,.15,3.41))
      const shape = [[-1,1],[1,1],[1,.24],[.52,-.19],[.45,-1.14],[.16,-1.48],[-.53,-1.5],[-.94,-1.22]]
      for (const [x,z] of [[-.84,.76],[.84,.76],[-.35,-1.21]]) { f.rod(.1,.05,.95,W,x,.45,z); f.ball(.09,G,x,.06,z) }
      f.plate(shape,.4,W,0,1,0,H); f.plate(shape,.04,G,0,1.22,0,H); f.turn(-1,1.26,0,0,0,.53,1,() => f.plate(shape,.08,W,1,0,0,H)); f.rod(.025,.025,.79,G,.42,1.61,.2)
      f.soft(2.04,.14,.43,.045,W,0,.91,1.16); loop(19,i => { if (![2,6].includes(i%7)) bar(f,D,i*.1-.9,1,1.12,.058,.065,.24) }); f.soft(1,.16,.45,.07,B,0,.56,1.78)
      for (const x of [-.37,.37]) f.rod(.05,.06,.55,T,x,.25,1.78)
    }),
    // Cedar soak and folded towels
    island(3,2.9,f => {
      loop(15,i => f.rod(.101,.105,2.38+.14*cos(i),T,i*.21-1.47,1.11,-1.21))
      for (const y of [.32,1.93]) bar(f,D,0,y,-1.12,3.32,.074,.09)
      f.lathe([[.91,-.09],[1.08,.98],[.96,.98],[.94,.83],[0,.83]],T,-.35,0,.14); loop(20,(i,a) => f.rod(.018,.016,1,G,-.35+sin(a),.45,.14+cos(a),.16*cos(a),0,-.16*sin(a)))
      for (const y of [.16,.76]) hoop(f,.95+y*.16,y,D,.04,-.35,.14)
      f.rod(.96,.96,.04,A,-.35,.86,.14); f.as('glass',() => loop(3,i => {
        const x = -.87+i*.47; f.tube([[x,.89,0],[x+.12,1.3,.09],[x-.09,1.68,0],[x,2+i*.16,0]],.085,W,.012)
      }))
      f.rod(.4,.32,.62,T,1.24,.29,.49); loop(3,i => f.soft(.71,.13,.52,.06,i%2 ? B : W,1.24,.66+i*.13,.49,0,i*.1)); bloom(f,1.2,.12,-.54,0,1.7)
    }),
    // Beacon and a bench facing the tide
    island(2.6,5.6,f => {
      f.at(-.42,0,-.27,0,1,() => {
        loop(5,i => f.rod(.81-i*.07,.88-i*.07,.72,i%2 ? R : W,0,.26+i*.72,0)); f.rod(.91,.86,.17,D,0,3.55,0); hoop(f,.83,4.06,D)
        loop(12,(i,a) => f.rod(.023,.023,.49,W,.83*sin(a),3.84,.83*cos(a))); f.as('glass',() => f.rod(.49,.49,1,A,0,4.1,0)); f.as('glow',() => f.ball(.35,F[2],0,4.13,0))
        loop(6,(i,a) => f.rod(.034,.034,.98,D,.49*sin(a),4.1,.49*cos(a))); f.cone(.73,.6,R,0,4.87,0); f.ball(.1,G,0,5.21,0); pane(f,0,.61,.82)
      })
      f.at(.56,0,1,-.45,1,() => {
        for (const k of both) {
          f.rod(.05,.05,.88,D,k*.58,.39,-.18); f.rod(.05,.05,.5,D,k*.58,.19,.18); bar(f,T,0,.42,k*.12,1.47,.084,.21); bar(f,T,0,.74+k*.1,-.18,1.47,.15,.07)
        }
      })
    }),
    // Three punts moored abreast
    { r: 2.8, n: 1, solid: 1, draw: f => {
      loop(3,i => f.at((i-1)*.35,0,(i-1)*1.11,.06*i,1,() => {
        hull(f,[B,W,R][i])
        loop(5,j => { const x = j*.44-.88; f.rod(.2,.14,.34,T,x,.37,0); bloom(f,x,.61,j%2*.18-.09,i+j,1.28) })
      }))
      for (const k of both) f.tube([[k*1.28-.35,.29,-1.11],[k*1.28,.27,0],[k*1.28+.35,.27,1.11]],.029,T)
    } },
    // Chalk arches
    { r: 2.8, n: 2, solid: 3.6, draw: (f,random,i) => {
      loop(13,j => {
        const x = 1.73*cos(j*P/12), y = (2.35+i*.43)*sin(j*P/12); f.rock(.63+random()*.19,.91,.86,i ? [0xcfdaef,0xfffaf2] : W,x,y,0,{seed:j,rough:.16})
        if (j>2 && j<10) { oval(f,L,x,y+.75,0,.53,.24,.65); bloom(f,x,y+.92,.23,j) }
      })
    } },
    // Telegraph line at high tide
    { r: 3, n: 1, solid: 3.7, draw: f => {
      for (const x of [-2,0,2]) f.turn(x,0,0,0,0,.11,1,() => {
        f.rod(.085,.14,4.1,T,0,1.36,0); f.rod(.15,.17,.61,D,0,.21,0); bar(f,T,0,3,0,.15,.14,1.73)
        for (const z of [-.68,0,.68]) {
          f.rod(.078,.09,.23,B,0,3.16,z); f.rod(.1,.1,.05,W,0,3.23,z)
          if (x<2) f.tube([[0,3.21,z],[1,2.72,z],[1.988,2.99,z]],.018,D)
        }
        gull(f,0,3.49,.25,.94)
      })
    } },
    // The last tram has become a garden
    { r: 2.6, n: 1, solid: 2, draw: f => f.turn(0,0,0,0,0,-.12,1,() => {
      f.soft(4,.96,1.53,.15,B,0,-.23,0); f.soft(4.25,.24,1.82,.12,T,0,1.49,0); f.soft(2.82,.18,1,.08,D,0,1.67,0)
      for (const k of both) {
        bar(f,G,0,.21,k*.78,4,.09,.08); loop(6,i => bar(f,W,i*.77-1.925,.81,k*.72,.11,1.22,.1)); f.as('glass',() => bar(f,A,0,.79,k*.72,3.82,1.11,.02))
        f.as('glow',() => f.ball(.13,F[2],k*2,.13,0))
      }
      loop(8,i => { const x = i*.45-1.6; oval(f,L,x,.55,0,.34,.55,.41,sin(i)*.4); bloom(f,x,.84,.33,i,1.43) })
    }) },
    // Finger coral
    { r: 1.6, n: 5, draw: (f,random,i) => {
      f.rock(1,.49,.91,D,0,-.32,0,{seed:i}); loop(7,(j,a) => {
        const x = .69*cos(a), z = .69*sin(a), h = .22+random()*.41; f.rod(.065,.14,h+.2,F[i],x,h/2-.1,z); oval(f,F[i],x,h,z,.068,.08,.068)
        oval(f,F[i],x+.12,h*.59,z,.08,.22,.085,-.69)
      })
    } },
    // Slow dive, with a two-sided fountain
    { r: 3, n: 1, move: g => {
      const back = Shapes.form(f => {
        oval(f,D,.42,0,0,1.97,.88,.88,0,0,24); oval(f,W,.55,-.38,0,1.73,.57,.84,0,0,16); f.tube([[-.83,0,0],[-1.67,.08,0],[-2.17,.71,0]],.53,D,.15)
        for (const k of both) { oval(f,D,-2.21,.74,k*.49,.36,.12,.71,0,-k*.47,16); f.ball(.064,0x172e50,1.61,.12,k*.69) }
      })
      const mist = Shapes.form(f => {
        for (const k of both) {
          f.tube([[0,0,0],[k*.08,1,0],[k*.46,1.41,0],[k*.74,1.15,0]],.085,A,.018); loop(5,i => oval(f,W,k*(.35+i*.12),1.68-i*i*.05,sin(i)*.17,.046,.11,.05,k*.41))
        }
      })
      g.add(back,mist)
      return t => {
        const a = t*.72, u = Math.max(.001,cos(a) * 2 - 1); back.position.y = 1.15*cos(a)-1.27; back.rotation.z = -.22*sin(a)
        mist.position.set(.94,back.position.y+.72-.21*sin(a),0); mist.scale.set(u,u,u)
      }
    } },
    // Alternating leaps
    { r: 2.4, n: 1, move: g => {
      const pair = [B,D].map(c => Shapes.form(f => {
        oval(f,c,0,0,0,.71,.26,.24,0,0,16); oval(f,W,.16,-.1,0,.56,.18,.23,0,0,12); oval(f,c,.69,-.04,0,.23,.082,.11); f.plate([[-.32,.15],[.09,.2],[-.22,.49]],.06,c)
        for (const k of both) {
          oval(f,c,-.69,-.1,k*.14,.13,.05,.23,0,-k*.55); oval(f,c,.08,-.11,k*.26,.13,.06,.22,0,-k*.72); f.ball(.029,0x172e50,.46,.06,k*.18)
        }
      }))
      g.add(...pair)
      return t => {
        for (let i = 0; i < 2; i++) { const u = (t*.33+i*.5)%1*2-1; pair[i].position.set(1.25*u,1.29-5*u*u,i-.5); pair[i].rotation.z = -Math.atan(4*u) }
      }
    } },
    // Harbour ferry dressed for a festival
    { r: 2.2, n: 1, move: g => {
      const boat = Shapes.form(f => {
        f.at(0,0,0,0,1.41,() => hull(f,B)); f.soft(2.24,.84,.94,.1,W,0,.77,0); f.soft(2.46,.11,1.15,.05,R,0,1.2,0)
        for (const k of both) { loop(5,i => f.rod(.15,.15,.05,D,i*.42-.84,.86,k*.47,H)); f.rod(.035,.05,1.81,T,k*1.39,1.21,0) }
        f.rod(.19,.22,.47,D,0,1.47,0); f.rod(.21,.21,.11,R,0,1.7,0); f.tube([[-1.39,2.1,0],[0,1.78,0],[1.39,2.1,0]],.014,T)
        loop(11,i => f.plate([[-.09,0],[0,-.19],[.09,0]],.012,F[i%5],(i-5)*.24,1.78+.01*(i-5)**2,0,0,0,0,.004))
      })
      g.add(boat)
      return t => { boat.position.y = .056*sin(2*t); boat.rotation.set(.07*sin(t),.14*cos(.43*t),.048*cos(1.7*t)) }
    } },
    // Bell buoys
    { r: .6, n: 5, move: (g,random,i) => {
      const phase = random()*6, bell = Shapes.form(f => {
        f.rod(.38,.31,.34,F[i],0,.04,0); f.rod(.39,.39,.08,W,0,.14,0)
        for (const k of both) f.rod(.022,.033,.69,D,k*.19,.51,0,0,0,k*.26)
        f.rod(.08,.17,.21,G,0,.69,0); f.ball(.049,G,0,.55,0); f.cone(.21,.15,F[i],0,.9,0)
      })
      g.add(bell)
      return t => { bell.position.y = .048*sin(t*2+phase); bell.rotation.z = (.13+i*.023)*cos(t*1.7+phase) }
    } },
    // Wheeling gulls
    { r: 2.2, n: 1, move: g => {
      const birds = Shapes.form(f => loop(5,(i,a) => f.at(0,1.79+i*.32,0,a,1,() => gull(f,1.35+.14*sin(i),0,0,.92+i*.057))))
      g.add(Shapes.form(f => f.rock(.89,1.23,.82,W,0,-.19,0)),birds)
      return t => { birds.rotation.y = -.69*t; birds.position.y = .17*sin(1.6*t) }
    } },
    // Folded notes
    { r: .7, n: 5, move: (g,random,i) => {
      const a = random()*6, paper = Shapes.form(f => {
        for (const k of both) f.plate([[-.44,.19],[-.24,-.06],[.24,-.06],[.44,.19],[0,.08]],.035,F[i],0,0,k*.12,k*.35,0,0,.008)
        bar(f,W,0,0,0,.48,.024,.22); f.plate([[-.27,0],[.03,.37+i*.03],[.26,0]],.06,W)
      })
      g.add(paper)
      return t => { paper.position.set(.13*sin(t*.4+a),.023*cos(t*2+a),.12*cos(t*.4+a)); paper.rotation.set(.08*sin(t),a+.26*sin(.5*t),.08*cos(t+a)) }
    } },
    // Water lilies
    { r: 1, n: 14, draw: (f,random,i) => {
      f.rod(.49,.46,.045,L,-.27,.009,0); f.rod(.27,.26,.036,L,.45,.01,.22)
      const h = .12+random()*.11; loop(6,(j,a) => f.at(-.21,.11,0,a,1,() => oval(f,F[i%4],.117,0,0,h,.07,.086,.57,0,6))); oval(f,G,-.21,.16,0,.11,.09,.11)
    } },
    // Tide stones
    { r: .9, n: 9, draw: (f,random,i) => {
      const h = .36+random()*.29; f.rock(.66,h,.57,i%2 ? D : W,0,-.04,0,{seed:i,rough:.1}); f.star(.24,F[(i+2)%5],0,h-.05,.08,-1.36,i)
      for (const k of both) f.rock(.16,.16,.18,T,k*.4,0,.49,{fine:1,seed:i})
    } },
    // Mallards among rushes
    { r: .8, n: 6, draw: (f,random,i) => {
      loop(5,j => { const x = j*.18-.36, h = .4+random()*.61; f.rod(.014,.039,h+.1,L,x,h/2-.05,-.39); oval(f,T,x,h,-.39,.041,.15,.04) })
      oval(f,T,0,.11,.2,.32,.18,.21); oval(f,i%2 ? L : G,.23,.31,.2,.15,.15,.15); oval(f,G,.39,.29,.2,.11,.033,.075); oval(f,D,-.07,.14,.36,.2,.1,.07,-.21)
      f.ball(.023,D,.29,.35,.33)
    } },
    // Broken circles of foam
    { r: .8, n: 10, draw: (f,random,i) => {
      const r = .46+random()*.24; hoop(f,r,.008,i%2 ? W : A,.019,0,0,4.83); loop(5,j => oval(f,W,r*cos(5+j*.22),.02,r*sin(5+j*.22),.058-j*.007,.02,.04,0,0,6))
    } },
    // Cork and scroll
    { r: .6, n: 1, draw: f => f.turn(0,.05,0,0,0,-1.19,1,() => {
      f.as('glass',() => f.lathe([[0,-.43],[.17,-.4],[.17,.16],[.08,.26],[.08,.41]],A,0,0,0)); f.rod(.065,.065,.45,W,0,-.13,0); f.rod(.07,.07,.05,R,0,-.11,0)
      f.rod(.069,.06,.13,T,0,.43,0); hoop(f,.08,.39,A,.016)
    }) },
    // Fish suspended in spray
    { r: .5, n: 4, draw: (f,random,i) => {
      hoop(f,.28,.01,A,.015); f.turn(0,.41+random()*.32,0,0,0,.61+i*.17,1,() => {
        oval(f,F[i],0,0,0,.26,.14,.09); f.plate([[-.18,0],[-.35,.12],[-.35,-.12]],.025,F[i])
        for (const k of both) f.ball(.028,D,.14,.03,k*.075)
      })
      loop(6,(j,a) => oval(f,W,.25*cos(a),.13+random()*.21,.25*sin(a),.028,.071,.028,a,0,6))
    } },
    // Lotus lanterns
    { r: .4, n: 12, draw: (f,random,i) => {
      const h = .29+random()*.22; f.rod(.27,.21,.13,T,0,.01,0); f.as('glow',() => f.rod(.17,.17,h,[F[i%5][1],0xfff7ce],0,.07+h/2,0))
      f.rod(.18,.19,.04,G,0,h+.08,0); f.cone(.215,.11,F[i%5],0,h+.15,0)
      for (const k of both) f.rod(.012,.012,h,T,k*.17,.07+h/2,0)
    } }
  ]
  return { THINGS }
})()
