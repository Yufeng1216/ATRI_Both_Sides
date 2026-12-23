/* global THREE, Shapes, Town, BambooTown */
'use strict'
// The valley of peace: a timber town of western Sichuan below a mountain with a Taoist temple. Joinery, tiles and what
// stands in more than one place are here, the plan of the near side and its houses in bamboo_town.js, the far side in
// bamboo_far.js. In metres, north = -z.
const TimberKit = (() => {
  const { PI, sin, cos } = Math, H = PI/2, sides = [-1,1]
  const tile = [0x23303e,0x658080], beam = [0x35272a,0x6f4a38], lacquer = [0x5a3a2c,0xa9724a]
  const lime = [0xcabfa8,0xf8f0dd], brass = [0x8f6236,0xe3bb7c], stone = [0x626974,0xd4d3bf], leaf = [0x226555,0xaedb58], pine = [0x1d453f,0x4c8a72], red = [0xc61220,0xff5625]
  const each = (n,fn) => Array.from({ length: n }, (_,i) => fn(i,i*2*PI/n))
  const shade = (f,x,z=x) => f.at(0,0,0,0,[x,1,z],() => f.shade(1))
  const pole = (f,x,z,h,r=.1,c=beam) => f.rod(r,r*1.08,h+.1,c,x,h*.5-.05,z)
  const bulb = (f,c,x,y,z,w,h=w,d=w,a=0) => f.add(new THREE.SphereGeometry(1,8,5),c,x,y,z,0,0,a,{ scale:[w,h,d] })
  // A ruled strip with independently curved upper and lower edges
  function sheet (f,c,n,m,point) {
    const grid = new THREE.PlaneGeometry(1,1,n,m), p = grid.attributes.position
    for (let i=0; i<p.count; i++) p.setXYZ(i,...point((i%(n+1))/n,Math.floor(i/(n+1))/m))
    grid.computeVertexNormals()
    f.add(grid,c)
  }
  // Xieshan roof. Gable breaks to a hipped skirt at the purlin. The four hips curl up clear of the fascia.
  function roof (f,y,w,d,h,c=tile,hip=.66) {
    const lift = Math.min(.68,d*.29), slope = t => y+h*(1-t)**1.66
    const rise = u => lift*(.24*u**4+.76*u**8), edge = t => hip+(1-hip)*Math.max(0,(t-.46)/.54)
    const top = (u,t) => slope(t)+rise(u)*(.28+.72*t*t)
    for (const k of sides) f.at(0,0,0,k>0?0:PI,() => {
      sheet(f,c,12,6,(s,v) => {
        const u = 2*s-1, t = v<.5?v*.92:1.08*v-.08
        return [w*u*edge(t),top(u,t),t*d]
      })
      sheet(f,c,8,3,(s,v) => {
        const t = .46+v*.54, u = 2*s-1
        return [edge(t)*w,slope(t)+rise(u)*(.28+.72*t*t),d*u*t]
      })
      sheet(f,beam,6,1,(s,v) => [hip*w,y+(top(1,.46*Math.abs(s*2-1))-y)*v,d*.46*(2*s-1)])
      for (const side of [false,true]) sheet(f,0x273741,10,1,(s,v) => {
        const u = s*2-1
        return [w*(side?1:u),top(u,1)-v*.15,d*(side?u:1)]
      })
      for (const side of [false,true]) sheet(f,brass,10,1,(s,v) => {
        const u = s*2-1
        return [(w+.012)*(side?1:u),top(u,1)-.122+v*.045,(d+.012)*(side?u:1)]
      })
      // Raised roll tiles, hip caps and chiwei at the ends of the ridge
      each(11,j => sheet(f,0x526373,1,3,(s,v) => {
        const u = (j-5)*.18+.014*s
        return [w*u*edge(v),top(u,v)+.023,d*v]
      }))
      for (const j of sides) sheet(f,0x273645,1,4,(u,v) => {
        const t = .46+.54*v
        return [j*(edge(t)*w+.09*(u-.5)),top(1,t)+.056,d*t+.12*(.5-u)]
      })
      const ridge = w*hip
      if (k>0) f.box(2*ridge,.17,.18,c,0,y+h+.034,0)
      f.box(.48,.19,.2,c,ridge-.06,y+h+lift*.22,0,0,0,.5)
      f.box(.11,.32,.15,brass,ridge+.13,y+h+lift*.22+.16,0,0,0,-.23)
      f.box(.14,.36,.14,c,w-.04,y+lift+.01,d-.07,-.46,0,.36)
    })
  }
  // Stepped brackets under the eaves
  function dou (f,x,y,z,s=1) {
    f.at(x,y,z,0,s,() => {
      f.box(.39,.19,.43,brass,0,-.45,0)
      f.box(.83,.16,.54,lacquer,0,-.3,.09)
      for (const k of sides) f.box(.16,.26,.78,brass,k*.29,-.16,.17)
      f.box(1.04,.13,.46,beam,0,-.038,.35)
    })
  }
  // Lacquered silk lantern, gilt hoops and knotted fringe
  function lantern (f,x,y,z,s=1) {
    f.at(x,y,z,0,s,() => {
      f.as('glow',() => bulb(f,[0xc61220,0xff5625],0,0,0,.255,.31,.255))
      f.box(.055,.98,.055,brass,0,.005,0)
      for (const k of sides) f.box(.265,.072,.26,brass,0,.273*k,0)
    })
  }
  // Paper window and timber surround
  function lattice (f,x,y,z,w=1.15,h=1.22) {
    f.box(w+.13,h+.14,.1,beam,x,y,z)
    f.as('glow',() => f.box(w,h,.04,[0xff9943,0xffe8a2],x,y,z+.06))
    each(3,j => f.box(.057,h,.05,beam,x+(j-1)*w*.25,y,z+.09))
    for (const k of sides) f.box(w,.058,.055,beam,x,y+k*h*.28,z+.091)
  }
  // Entry in two leaves
  function door (f,x,y,z) {
    f.box(1.53,2.23,.16,beam,x,y+1.1,z)
    for (const k of sides) {
      f.box(.62,2.1,.1,lacquer,x+k*.325,y+1.05,z+.08)
      bulb(f,brass,x+k*.13,y+1,z+.18,.065)
    }
  }
  return { dou,tile,beam,lacquer,lime,brass,stone,leaf,pine,red,each,shade,pole,bulb,sheet,roof,lantern,lattice,door }
})()
window.Bamboo = (() => {
  const { sin, cos, PI } = Math, H = PI / 2, both = [-1, 1]
  const ink = [0x202538, 0x50606a], ash = [0x596073, 0xb2c1b8], milk = [0xc7cbbc, 0xfff9e8], wood = [0x492f35, 0x995a41]
  const jade = [0x164442, 0x539d80], moss = [0x417040, 0xb0ce68], gold = [0x985329, 0xffce71], red = [0x962333, 0xff7341]
  const sun = [0xff9b48, 0xffefad], clay = [0x784741, 0xdca16b]
  const loop = (n, fn) => Array.from({ length: n }, (_, i) => fn(i, 2 * PI * i / n))
  const bead = (f, c, x, y, z, w, h = w, d = w, a = 0) =>
    f.add(new THREE.SphereGeometry(1, 9, 6), c, x, y, z, 0, 0, a, { scale: [w, h, d] })
  // Windswept pine
  function pine (f, x, y, z, s) {
    f.at(x, y, z, 0, s, () => {
      f.tube([[0, 0, 0], [-.23, .35, 0], [.16, .59, 0], [.1, .91, 0]], .11, wood, .04)
      for (const k of both) f.rock(.44, .16, .36, jade, k * .31, .65 + k * .15, 0, { fine: 1 }); f.rock(.46, .22, .35, moss, .06, .99, 0)
    })
  }
  // Songyan's sleeves and bronze hand light
  const sleeve = k => ({ x: k * .32, y: .8, z: 0, draw: f => {
    f.rod(.125, .194, .41, jade, k * .065, -.155, -.06, .35, 0, k * .29); bead(f, ash, k * .12, -.36, -.14, .097)
    f.rod(.19, .197, .042, gold, k * .117, -.32, -.12, .35, 0, k * .29); if (k > 0) {
      f.ring(.093, .015, gold, .12, -.4, -.235); bead(f, sun, .12, -.59, -.235, .1, .14, .1)
      for (const j of both) f.rod(.092, .116, .054, gold, .12, -.59 + j * .113, -.235)
    }
  } })
  const friend = make => make(1.55, f => {
    for (const k of both) bead(f, ink, k * .17, .11, -.046, .15, .13, .2)
    f.egg(.41, .43, .31, ink, 0, .6, 0); f.rod(.31, .44, .55, [0x21483c, 0x84a452], 0, .56, 0)
    f.ring(.392, .026, gold, 0, .5, 0, H); bead(f, gold, 0, .47, -.407, .058)
  }, { arm1: sleeve(1), 'arm-1': sleeve(-1), head: { x: 0, y: .89, z: 0, draw: f => {
    f.soft(.78, .47, .64, .21, ink, 0, .19, 0); f.egg(.335, .22, .155, ash, 0, .155, -.224)
    for (const k of both) {
      bead(f, [0x124047, 0x30968c], k * .133, .14, -.371, .072, .018, .016, .08 * k)
      loop(4, i => bead(f, jade, k * (.129 + .016 * i), .215 + i * .009, -.361, .084, .011, .016, k * i * .14))
    }
    pine(f, 0, .389, 0, .23)
  } }, tail: { x: 0, y: .45, z: .29, draw: f => {
    f.tube([[0, 0, 0], [.07, -.16, .29], [.21, -.21, .59]], .059, ink, .13)
    f.tube([[.21, -.21, .59], [.27, -.29, .78], [.19, -.33, .98]], .13, [0x388bab, 0x192539], .005)
  } } })
  const { dou,tile,beam,lacquer,lime,brass,stone,leaf,shade,pole,roof,lantern,lattice,door } = TimberKit
  // Three-bay mountain gate on stone feet
  function gate (f) {
    shade(f,3,.81)
    for (const k of both) {
      for (const x of [1.77,3.54]) {
        pole(f,k*x,0,x===1.77?4.46:3.36,.18,lacquer)
        f.box(.56,.82,.64,stone,k*x,.32,0)
      }
      dou(f,k*1.76,4.42,0)
      f.box(1.84,.63,.38,lacquer,k*2.63,3.19,0)
      f.at(k*2.91,0,0,() => roof(f,3.48,1.35,.87,.74))
      lantern(f,2.61*k,2.41,0)
    }
    for (const y of [3.52,4.35]) f.box(4.52,.15,.72,beam,0,y,0)
    for (const k of both) {
      for (const x of [1.77,3.54]) {
        f.box(.68,.18,.76,milk,k*x,.76,0)
        f.box(.39,.12,.41,brass,k*x,1,0)
      }
      f.box(2.14,.13,.48,brass,2.7*k,2.93,0)
      f.box(1.58,.51,.14,jade,0,3.94,.3*k)
      loop(5,j => f.box(.18,.18,.14,brass,(j-2)*.28,3.94,.36*k,0,0,.78))
    }
    f.box(4.12,.92,.51,lacquer,0,4.01,0)
    roof(f,4.48,2.64,1.2,1.21)
  }
  // Open drum and bell storeys
  function tower (f,i) {
    shade(f,2.27)
    f.box(3.85,3.86,3.85,i%2?lime:lacquer,0,1.83,0)
    door(f,0,0,1.94)
    roof(f,3.47,2.62,2.49,1.34)
    f.box(3.62,.52,3.62,beam,0,4.33,0)
    loop(4,(j,a) => f.at(0,0,0,a,() => {
      pole(f,1.53,1.53,7.32,.135,lacquer)
      f.box(3.34,.14,.14,lacquer,0,5.33,1.55)
      f.box(3.53,.28,.22,beam,0,7.03,1.55)
      lantern(f,1.25,6.48,1.56,.88)
      dou(f,1.49,7.23,1.59)
      f.box(4.09,.56,.3,stone,0,.18,1.9)
      lattice(f,-1.32,1.8,1.93,.65,.88)
      loop(7,n => f.box(.082,.76,.08,beam,(n-3)*.41,4.96,1.55))
    }))
    if (i%2) {
      f.rod(.052,.052,.8,beam,0,6.92,0)
      f.lathe([[.87,0],[.83,.14],[.69,.21],[.6,1.12],[.49,1.36],[0,1.52]],[0x493627,0xe7af42],0,5.08,0)
      for (const y of [5.4,6.14]) f.rod(.7,.73,.078,brass,0,y,0)
    } else drum(f,5.62)
    roof(f,7.25,2.4,2.4,1.82,tile,.22)
  }
  // Barrel drum, nail heads and wooden cradle
  function drum (f,y) {
    f.lathe([[.75,-.64],[.94,-.24],[.94,.24],[.75,.64]],lacquer,0,y,0,H)
    for (const k of both) {
      f.rod(.76,.76,.078,lime,0,y,.65*k,H)
      f.box(.16,1.09,1.42,beam,.53*k,y-.57,0)
      loop(16,(j,a) => bead(f,brass,.674*sin(a),y+.674*cos(a),k*.711,.045))
    }
  }
  // Ancient ginkgo over a circular stone seat
  function ginkgo (f) {
    shade(f,2.86)
    pole(f,0,0,7.94,.69)
    loop(10,(i,a) => {
      const h = 5.3+.42*i
      f.tube([[0,h-3,0],[1.36*sin(a),h-1,1.36*cos(a)],[2*sin(a),h,2*cos(a)]],.31,wood,.09)
      f.rock(1.98,1.35,1.68,[0xd47917,0xffef63],1.88*sin(a),h,1.88*cos(a),{seed:i})
      f.at(0,0,0,a,() => {
        f.box(1.26,.19,.65,stone,0,.43,1.94)
        pole(f,0,1.94,.39,.178,stone)
        f.tube([[0,1.46,.33],[0,.43,.81],[0,.04,1.68]],.29,wood,.055)
        for (const k of both) {
          const x = k*.23, b = h-1.12+k*.13
          f.rock(1.12,.82,1,[0xc46410,0xffdc32],k*.84,h-.22,2.21,{fine:1,seed:i+k})
          f.plate([[0,0],[.16,0],[.13,-.94],[.29,-1.57],[.06,-1.41],[-.04,-.77]],.023,red,x,b,1.61,.27,0,.24*k,0)
          f.box(.14,.27,.04,brass,x+.16,b-1.43,1.26,0,0,-k*.27)
        }
      })
    })
    f.rock(2.16,2,1.8,[0xd88116,0xffef63],0,9.3,0)
    f.rock(2.28,1.97,2.25,[0xc77e11,0xffd448],0,7.03,0,{seed:4})
  }
  // Incense tripod
  function censer (f) {
    shade(f,.82)
    f.lathe([[.55,-.1],[.62,.13],[.32,.25],[.32,.47],[.68,.69],[.58,1.01],[.73,1.08],[.65,1.17],[0,1.14]],jade)
    for (const k of both) f.ring(.23,.053,brass,k*.71,1.02,0)
    f.rod(.682,.69,.069,brass,0,.91,0)
    loop(7,i => f.rod(.013,.022,.75,red,(i-3)*.057,1.47,0,0,0,(3-i)*.086))
  }
  // Steam baskets, noodles, tea service, apothecary drawers and paper umbrellas
  function wares (f,i) {
    f.box(2.49,.88,.71,wood,0,.36,1.38)
    f.box(2.61,.099,.84,clay,0,.86,1.39)
    if (i<2) {
      for (const x of [-.82,.81]) loop(x<0?2:4,j => {
        f.rod(.316,.316,.17,brass,x,1+j*.172,1.39)
        f.rod(.321,.321,.023,beam,x,1.07+j*.172,1.39)
      })
      loop(5,(j,a) => bead(f,milk,.18*sin(a)-.82,1.29,1.39+.18*cos(a),.098,.096,.11))
      f.rod(.36,.18,.28,milk,0,1.05,1.45)
      f.rod(.33,.33,.026,clay,0,1.19,1.45)
      if (!i) {
        for (const k of both) f.rod(.02,.019,.67,brass,k*.066,1.46,1.41,0,0,-.35)
        loop(4,j => f.tube([[j*.046,1.19,1.48],[.1,1.34,.032*j+1.41],[.145,1.56,1.39]],.017,lime))
      } else loop(5,(j,a) => bead(f,milk,.19*sin(a),1.25,1.41+.19*cos(a),.12,.105,.109))
    } else if (i===2) {
      bead(f,jade,0,1.13,1.4,.29,.236,.29)
      f.ring(.25,.036,brass,0,1.35,1.39)
      f.rod(.07,.12,.35,jade,.32,1.21,1.42,0,0,-1.01)
      for (const x of [-.89,-.55,.64,.94]) f.rod(.126,.074,.16,milk,x,.997,1.51)
    } else if (i===3) {
      loop(35,j => {
        const x = (j%7-3)*.412, y = 1.03+Math.floor(j/7)*.291
        f.box(.387,.26,.21,clay,x,y,.82)
        bead(f,gold,x,y,.96,.048)
      })
    } else loop(3,j => f.turn((j-1)*.84,1.58+.39*(j%2),1.34,1.12,0,.23,() => {
      f.cone(.61,.28,j===1?red:brass,0,0,0)
      loop(12,(n,a) => f.at(0,0,0,a,() => f.box(.022,.024,.66,beam,0,.006,.296,.44)))
      bead(f,wood,0,.15,0,.064)
    }))
  }
  // Market festoons
  function silk (f) {
    f.tube(loop(7,j => [(j-3)*.89,4.02+(j-3)**2*.068,0]),.037,beam)
    loop(7,j => lantern(f,(j-3)*.89,3.61+(j-3)**2*.068,0,.92))
  }
  // Slate processional roads with golden sandstone edging
  // Terminate each indented shader statement when assembling the GLSL source
  const LAND = () => `
float rect(vec2 p,vec2 a,vec2 b){
  vec2 d=abs(p-a)-b
  return max(d.x,d.y)
}
vec3 verge(vec2 p){
  float f=fbm(p*.52)
  return mix(c(0x42826a),c(0xc9da72),f)*(.91+.16*noise(p*6.))
}
vec3 paving(vec2 p,vec3 k,float d){
  vec2 u=p*vec2(1.09,1.97)
  u.x+=mod(floor(u.y),2.)*.5
  vec2 gap=abs(fract(u)-.5)
  float joint=smoothstep(.449,.498,max(gap.x,gap.y))
  vec3 slab=mix(c(0xb2aca2),c(0xf3e1bd),hash(floor(u))*.62+.21)
  slab=mix(slab,c(0x827e71),joint*.62)
  k=mix(k,c(0x7a7864),on(d-.19,.038))
  k=mix(k,c(0xffda86),on(d-.12,.023))
  return mix(k,slab,on(d,.026))
}
vec3 north(vec2 p){
  vec3 k=verge(p)
  float d=99.
  ${BambooTown.STREETS.map(([l]) => Town.glsl(l)).join('')}
  float square=length(p-vec2(-.8,9.2))-5.1
  k=paving(p,k,min(d-1.25,square))
  vec2 u=p-vec2(-1.,10.4)
  float ring=length(u), a=atan(u.y,u.x+.0001)
  float petals=abs(ring-1.5-.62*cos(a*8.))
  k=mix(k,c(0x6f8a7c),on(abs(ring-2.8)-.17,.016))
  k=mix(k,c(0xc9a46a),on(min(abs(ring-3.1)-.05,petals-.07),.02))
  // a brook from the mountain's foot, past the tea house and under the lanes
  float brook=length(vec2(max(0.,abs(p.y+1.)-16.),p.x-12.6-1.2*sin(p.y*.42)))-1.05+.25*noise(p*1.4)
  brook=max(brook,-(d-1.2))
  k=mix(k,c(0x8d8a7c),on(brook-.3,.08))
  if(brook<0.) k=water(p,brook,c(0x8be5ca),c(0x307b89))
  // moss and fallen leaves under the bamboo, a carpet of yellow under the old ginkgo
  vec2 b=dots(p,.37,.078,.58)
  float tree=length(p-vec2(-3.6,11.6))-3.
  k=mix(k,mix(c(0xffac16),c(0xffda50),b.y),b.x*on(tree,.42))
  vec2 l=dots(p+7.,.29,.045,.6)
  k=mix(k,mix(c(0x8a9a4a),c(0xd6d98a),l.y),l.x*on(-length(p+vec2(0.,2.))+15.,1.5)*(1.-on(d-1.2,.05)))
  return k
}
vec3 south(vec2 p){
  vec3 k=verge(p)
  float d=min(abs(p.y),line(p,vec2(0.,32.),vec2(0.,-7.)))
  d=min(d,line(p,vec2(-9.,-6.8),vec2(9.,-6.8)))
  d=min(d,line(p,vec2(-7.,-7.),vec2(-7.,7.)))
  d=min(d,line(p,vec2(7.,-7.),vec2(7.,0.)))
  d=min(d,line(p,vec2(9.6,-6.8),vec2(9.6,-15.)))
  d=min(d,min(line(p,vec2(9.6,-15.),vec2(0.,-15.)),line(p,vec2(0.,-15.),vec2(0.,-32.))))
  d=min(d,line(p,vec2(12.,0.),vec2(12.,8.6)))
  d=min(d,line(p,vec2(-7.,-6.8),vec2(-12.,-7.1)))
  float square=min(length(p)-4.,length(p-vec2(12.,8.6))-4.4)
  k=paving(p,k,min(d-1.16-.55*smoothstep(12.,27.,length(p)),square))
  float r=length(p), a=atan(p.y,p.x+.0001)
  float petals=abs(r-1.28-.56*cos(a*8.))
  k=mix(k,c(0x708477),on(abs(r-2.4)-.17,.016))
  k=mix(k,c(0xe9bb63),on(min(abs(r-2.38)-.062,petals-.085),.022))
  k=mix(k,c(0xa68456),on(abs(r-2.81)-.052,.016))
  float river=length(vec2(max(0.,abs(p.x+1.7)-7.63),p.y-10.-.49*sin(p.x*.63)))-1.61
  k=mix(k,c(0x7da149),on(river-.34,.21))
  if(river<0.) k=water(p,river,c(0x8be5ca),c(0x307b89))
  return k
}
vec3 ground(vec2 p){
  float r=length(p)
  if(r>26.7) return south(p*(53.407/r-1.))
  return north(p)
}
vec3 back(vec2 q){
  float r=length(q)
  if(r>26.707) return north(q*(53.407/r-1.))
  return south(q)
}`.replace(/^  (.+)$/gm,'  $1;')
  // how high the ground is there, for whoever walks (../bake.js): the steps and the top of the mountain
  return { build: (S) => BambooTown.build(S), friend, get LAND () { return LAND() }, get rise () { return BambooTown.rise }, draw: { gate, tower, ginkgo, censer, wares, silk } }
})()
