// The lantern walk, pleasure boats and summer shells over the Sumida.
'use strict'
const Hanabi = (() => {
  const H = { glow: 0 }, T = HanabiTime
  const { sin, cos, PI, sqrt } = Math, half = PI/2, pm = [-1,1]
  const wood = [0x743831,0xd98a4d], light = [0xd5995c,0xffdf96], ink = 0x292237
  const red = [0xb61f32,0xff5836], gold = [0xe0922e,0xffdf69], white = 0xfff2d7, blue = [0x23365b,0x475582]
  const colors = [0x159cc8,0xed5b21,0xe92b36,0xd71b52,0x215dae,0x934a9d,0xc13730,0x039c98,0xeb527b]
  const row = (n,d,fn) => { for (let i = 0; i < n; i++) fn((i-(n-1)/2)*d,i) }
  const dot = (f,c,x,y,z,a,b = a,d = a) => f.add(new THREE.SphereGeometry(1,8,5),c,x,y,z,0,0,0,{ scale: [a,b,d] })
  const label = (f,t,x,y,z,w,h,fg = '#982337',bg = '#fff1cc') => f.sign({ t, at: [x,y,z], w,h,fg,bg,dots: 150 })
  function lamp (f,x,y,z,s = 1,pale = false) {
    f.at(x,y,z,0,s,() => {
      f.as('glow',() => f.lathe([[.087,-.19],[.15,-.12],[.16,0],[.15,.12],[.087,.19]],pale ? [0xff9637,0xfff8b5] : [0xee212f,0xff9751],0,0,0))
      for (const k of pm) f.rod(.099,.099,.05,ink,0,k*.204,0).rod(.156,.156,.017,pale ? 0xf9882f : 0xb71c38,0,k*.11,0)
      f.rod(.014,.014,.13,ink,0,.287,0)
    })
  }
  function ice (f,x,y,z,c) {
    f.rod(.134,.077,.19,white,x,y+.095,z).rod(.128,.11,.055,c,x,y+.12,z)
    dot(f,[white,c],x,y+.225,z,.143,.151,.143)
    f.box(.022,.21,.026,red,x+.083,y+.35,z,-.2,0,-.32)
  }
  function poi (f,x,y,z) {
    f.ring(.11,.014,red,x,y,z).box(.036,.22,.03,red,x,y-.21,z)
    f.add(new THREE.CircleGeometry(.101,14),white,x,y,z)
  }
  function mask (f,x,y,z,i) {
    const c = i%3 ? white : ink, trim = i%3 ? 0xd92f36 : gold
    dot(f,c,x,y,z,.186,.206,.082)
    for (const k of pm) {
      f.cone(.08,.18,c,x+k*.125,y+.19,z,0,0,-k*.24).cone(.045,.114,trim,x+k*.13,y+.19,z+.044,0,0,-k*.24)
      f.box(.088,.028,.026,i%3 ? ink : white,x+k*.077,y,z+.077,0,0,k*.32).box(.055,.023,.02,trim,x+k*.097,y-.054,z+.065,0,0,-k*.21)
    }
    dot(f,trim,x,y-.085,z+.078,.032,.021,.02)
  }
  function goods (f,v,y) {
    const z = .73
    if (v === 0) {
      row(4,.36,(x,i) => ice(f,x-.26,y,z,colors[i*2]))
      f.box(.42,.08,.43,blue,.73,y+.04,z).rod(.159,.159,.28,0xb4eeff,.73,y+.49,z)
      for (const k of pm) f.box(.044,.64,.06,blue,.73+k*.188,y+.4,z)
      f.box(.45,.065,.36,blue,.73,y+.69,z).box(.4,.046,.35,ink,.73,y+.33,z)
      f.ring(.208,.024,red,1,y+.55,z,0,half).rod(.024,.024,.406,ink,1,y+.55,z,half).rod(.031,.031,.14,ink,.947,y+.55,z,0,0,half).rod(.034,.034,.19,wood,1.08,y+.55,z+.178,0,0,half)
    } else if (v < 3) {
      f.box(1.95,.095,.62,ink,0,y+.048,z)
      if (v === 1) {
        row(17,.075,(x,i) => {
          const a = y+.128+.006*cos(i)
          f.tube([[x-.25,a,z-.22],[x-.208,a+.052,z-.088],[x-.26,a+.078,z+.026],[x-.2,a+.037,z+.134],[x-.236,a,z+.222]],.027,i%2 ? gold : 0xd87a2f)
          f.box(.09,.025,.047,i%3 ? 0x95c434 : 0xff4846,x-.25,a+.101,z,0,i)
        })
        for (const k of pm) f.box(.19,.025,.27,0xbec7cf,.695+k*.12,y+.11,z).box(.061,.05,.2,wood,.695+k*.12,y+.135,z+.2,-.19)
      } else row(8,.229,x => row(3,.19,a => {
        dot(f,[0xab4421,0xffb348],x,y+.157,z+a,.099,.089,.089)
        f.box(.118,.023,.045,0x782832,x,y+.224,z+a+.034,0,x).box(.125,.022,.022,white,x,y+.24,z+a,0,x*5).box(.045,.023,.034,0x569343,x+.02,y+.252,z+a+.022)
      }))
    } else if (v === 3) {
      for (const k of pm) {
        const h = k > 0 ? .08 : .27
        f.box(1.98,h,.25,light,0,y+h/2,z+k*.146)
        row(7,.278,(x,i) => {
          const a = y+h+.32+.042*(i%2)
          f.rod(.014,.014,a-y-h,wood,x,(a+y+h)/2,z+k*.146)
          dot(f,[0x970e29,i%4 ? 0xff3533 : 0xff9733],x,a,z+k*.146,.126)
          dot(f,white,x-.05,a+.052,z+k*.146+.095,.026)
        })
      }
    } else if (v === 4 || v === 8) {
      f.box(2.14,.17,.75,0x225caa,0,y+.085,z).box(2.06,.025,.67,0x56dbed,0,y+.174,z)
      for (const k of pm) f.box(2.18,.074,.048,white,0,y+.19,z+k*.36).box(.048,.074,.68,white,k*1.065,y+.19,z)
      row(7,.27,(x,i) => row(2,.29,(a,j) => {
        const b = y+.206, c = colors[(i+j*3)%9]
        if (v === 4) f.at(x,b,z+a,i*2+j,() => {
          const tint = i%4 ? red : ink
          dot(f,tint,0,0,0,.096,.045,.052)
          for (const k of pm) f.cone(.048,.105,tint,.106,0,k*.036,0,k*.36,half)
          dot(f,white,-.049,.034,0,.017)
        })
        else {
          dot(f,c,x,b+.068,z+a,.119,.127,.119)
          f.rod(.118,.12,.026,white,x,b+.102,z+a).rod(.029,.014,.046,c,x,b+.21,z+a)
          f.ring(.046,.008,ink,x,b+.27,z+a)
        }
      }))
      if (v === 4) for (const x of [-.81,.81]) poi(f,x,y+.475,.39)
    } else if (v === 5) {
      for (const k of pm) f.box(2.16,.29,.06,wood,0,1.55+k*.31,-.75)
      row(5,.424,(x,i) => { for (const k of pm) mask(f,x,1.55+k*.31,-.674,i+k+2) })
      row(4,.48,(x,i) => { f.rod(.025,.025,.3,wood,x,y+.15,z); mask(f,x,y+.29,z+.036,i) })
    } else if (v === 6) {
      row(3,.44,(a,j) => {
        f.box(2.15,.056,.35,light,0,1.37+a,-.59)
        row(6,.34,(x,i) => {
          const c = colors[(j*3+i)%9], b = 1.4+a
          if ((i+j)%2) f.box(.26,.31,.18,c,x,b+.155,-.56).box(.21,.09,.018,white,x,b+.16,-.46)
          else {
            dot(f,gold,x,b+.09,-.56,.1); dot(f,gold,x,b+.231,-.56,.112)
            for (const k of pm) { dot(f,wood,x+k*.08,b+.31,-.56,.047); dot(f,ink,x+k*.046,b+.244,-.46,.017) }
          }
        })
      })
      for (const x of [-.5,.5]) f.at(x,y,z,.28,() => {
        f.box(.53,.11,.1,wood,-.12,.055,0).box(.46,.048,.053,ink,.29,.078,0).rod(.043,.043,.069,light,.543,.078,0,0,0,half)
      })
    } else row(8,.237,(x,i) => row(2,.31,(a,j) => {
      const c = (i+j)%3 ? 0x54dacc : 0xa9e9ff
      f.lathe([[.073,0],[.074,.22],[.044,.27],[.062,.32],[.036,.37],[.04,.43]],c,x,y,z+a)
      f.rod(.078,.078,.102,white,x,y+.126,z+a).rod(.051,.051,.048,blue,x,y+.431,z+a)
      dot(f,0x1388ae,x,y+.126,z+a+.079,.031,.04,.012)
    }))
  }
  H.stall = (f,v) => {
    const c = colors[v], y = v === 4 || v === 8 ? .69 : .97
    f.box(2.39,2.55,.06,blue,0,1.275,-.83).box(2.37,y-.07,.68,c,0,(y-.07)/2,.72).box(2.53,.08,.81,light,0,y-.04,.72)
    for (const k of pm) {
      for (const a of pm) f.box(.09,2.61,.09,wood,k*1.21,1.305,a*.84)
      f.box(.068,.81,1.66,blue,k*1.2,.405,0).box(.083,.07,1.81,light,k*1.2,.84,0)
      f.box(2.54,.09,.1,wood,0,2.544,k*.88)
      f.box(.08,.63,1.54,c,k*1.205,2.175,0)
      lamp(f,k*1.051,2.191,.908,1.05,v%2)
      f.box(2.46,.046,.04,white,0,y/2+k*y*.32,1.072)
    }
    for (const k of pm) f.box(.075,.078,2.075,wood,k*1.21,2.547,0)
    row(9,.302,(x,i) => {
      for (const k of pm) f.box(.302,.064,1.204,i%2 ? white : c,x,2.747,k*.557,k*.36)
      f.box(.291,.326,.044,c,x,2.367,1.102).box(.293,.045,.05,white,x,2.234,1.105)
      f.box(.027,y-.12,.022,wood,x*.84,(y-.12)/2,1.065)
    })
    f.box(2.76,.087,.1,c,0,2.977,0).box(1.84,.484,.077,ink,0,2.409,1.15)
    label(f,['かき氷','焼きそば','たこ焼き','りんご飴','金魚すくい','お面','射的','ラムネ','ヨーヨー釣り'][v],0,2.41,1.207,1.77,.417,'#ffffff','#'+c.toString(16).padStart(6,'0'))
    f.as('glow',() => f.box(1.96,.094,.16,0xffd581,0,2.47,.19))
    for (const k of pm) f.box(.04,.403,.04,ink,k*.85,2.697,.19)
    if (v!==5 && v!==6) {
      f.box(2.32,.064,.39,light,0,1.116,-.602)
      for (const k of pm) f.box(.08,.402,.087,wood,k*.86,.947,-.706,-.69)
      if (v===4 || v===8) {
        row(5,.408,(x,i) => {
          const h = 1.61+.14*sin(i*2)
          f.rod(.009,.009,2.68-h,white,x,(h+2.68)/2,-.59)
          if (v===4) {
            f.at(x,h,-.59,0,() => {
              const c = i%2 ? red : gold
              dot(f,c,0,0,0,.135,.102,.058)
              f.cone(.093,.154,c,.155,0,0,0,0,half)
              dot(f,white,-.065,.024,.049,.036); dot(f,ink,-.072,.024,.078,.017)
              f.box(.069,.034,.028,white,.043,-.02,.054,0,0,.26)
            })
          } else { f.ring(.138,.024,colors[i],x,h,-.59); f.ring(.068,.018,white,x,h-.038,-.59) }
        })
      } else row(8,.254,(x,i) => {
        const h = .25+.112*(i%3), c = colors[(i*2+v)%9]
        f.rod(.086,.09,h,c,x,1.148+h/2,-.58).rod(.049,.066,.11,white,x,1.202+h,-.58)
        f.rod(.093,.093,.116,white,x,1.275,-.58).rod(.051,.051,.063,red,x,1.288+h,-.58)
      })
    }
    if (v!==6 && v!==5) {
      f.box(.535,.276,.04,wood,.606,y*.51,1.097)
      label(f,['三百円','五百円','六百円','四百円','一回 三百円','','','二百円','一回 二百円'][v],.606,y*.51,1.143,.493,.234)
    }
    goods(f,v,y)
  }
  H.string = (f,v) => {
    for (const k of pm) f.rod(.049,.075,3.89,wood,k*3.59,1.945,0).rod(.14,.19,.34,blue,k*3.59,.17,0).rod(.073,.073,.16,gold,k*3.59,3.84,0)
    const sag = x => 3.34+.039*x*x
    f.tube([-3.59,-2,0,2,3.59].map(x => [x,sag(x),0]),.022,ink)
    row(11,.635,(x,i) => lamp(f,x,sag(x)-.342,0,1,(v+i)%3 === 0))
  }
  H.gate = f => {
    for (const k of pm) {
      f.rod(.151,.176,3.65,red,k*1.42,1.825,0).rod(.228,.253,.52,ink,k*1.42,.26,0)
      for (const y of [.54,2.81,3.54]) f.rod(.19,.19,.073,gold,k*1.42,y,0)
      lamp(f,k*1.006,2.32,0,1.32)
    }
    f.box(3.71,.157,.18,red,0,2.85,0).box(3.84,.235,.36,red,0,3.61,0)
    f.plate([[-2,.21],[-1.45,.09],[1.45,.09],[2,.21],[1.88,0],[1.42,-.09],[-1.42,-.09],[-1.88,0]],.56,ink,0,3.8,0,0,0,0,0)
    f.box(2.09,.904,.45,gold,0,3.193,0)
    for (const k of pm) f.at(0,3.193,k*.244,k>0 ? 0 : PI,() => label(f,'花火大会',0,0,0,2,.81,'#fff2c4','#272344'))
  }
  H.board = f => {
    for (const x of [-.76,.76]) f.box(.089,2.25,.087,wood,x,1.125,0).box(.196,.087,.67,ink,x,.044,0)
    f.box(1.49,1.65,.066,white,0,1.33,0).box(1.87,.093,.38,blue,0,2.224,0)
    ;['隅田川 花火大会','午後七時 開始','菊 ・ 牡丹 ・ 柳','千輪 ・ 型物','スターマイン','ナイアガラ','午後十一時 終了'].forEach((t,i) => label(f,t,0,1.99-i*.22,.051,1.38,.198,i ? '#252042' : '#ffffff',i ? null : '#cb2336'))
  }
  H.stage = f => {
    f.box(2.64,1.08,2.64,wood,0,.54,0)
    for (let i = 0; i < 4; i++) f.at(0,0,0,i*half,() => {
      row(9,.29,(x,j) => f.box(.29,1.03,.04,j%2 ? white : red,x,.555,1.34))
      f.box(2.86,.131,.128,light,0,1.14,1.34).box(2.68,.12,.12,wood,0,3.74,1.25)
      f.box(.14,3.91,.14,wood,-1.25,1.955,1.25).box(.174,.111,.174,gold,-1.25,2.19,1.25)
      f.box(2.52,.106,.093,red,0,2.09,1.25)
      row(7,.31,x => f.box(.054,.88,.05,wood,x,1.63,1.25))
      row(3,.689,(x,j) => lamp(f,x,3.32,1.26,1.12,j===1))
    })
    f.box(2.6,.116,2.6,light,0,1.132,0).box(3.1,.17,3.1,blue,0,3.88,0).box(3.17,.054,3.17,gold,0,3.829,0)
    row(9,.332,(x,i) => f.box(.332,.067,3,i%2 ? white : red,x,3.995,0))
    for (const k of pm) f.box(.106,1.11,.49,wood,k*.433,.595,1.761,0,0,k*.089).box(.13,.099,.68,ink,k*.479,.05,1.761)
    f.at(0,1.36,1.806,() => {
      f.lathe([[.496,-.37],[.558,-.18],[.577,0],[.558,.18],[.496,.37]],red,0,0,0,half)
      for (const k of pm) {
        f.rod(.521,.521,.082,ink,0,0,k*.371,half).rod(.467,.467,.026,white,0,0,k*.421,half)
        row(20,1,(_,i) => dot(f,gold,.498*cos(i*PI/10),.498*sin(i*PI/10),k*.415,.021))
      }
      for (let i=0;i<3;i++) f.at(0,0,.451,0,() => f.turn(0,0,0,0,0,i*2*PI/3,() => {
        dot(f,ink,0,.162,0,.102,.102,.012)
        f.plate([[0,.261],[.145,.242],[.244,.139],[.28,-.03],[.184,.084],[0,.064]],.014,ink,0,0,0,0,0,0,0)
      }))
    })
  }
  H.sheet = (f,v) => {
    f.box(3.12,.042,2.82,0x1662cf,0,.021,0)
    for (const k of pm) {
      f.box(.047,.018,2.68,0x69b8ff,k*1.47,.047,0).box(2.9,.018,.047,0x69b8ff,0,.047,k*1.31)
      for (const a of pm) f.rod(.065,.065,.024,ink,k*1.46,.059,a*1.31)
    }
    f.at(.94,.042,-.22,v*.36,() => {
      f.box(.68,.108,.44,ink,0,.054,0).box(.644,.02,.403,red,0,.113,0)
      for (const k of pm) {
        dot(f,white,-.175,.148,k*.093,.129,.082,.086)
        f.box(.089,.03,.136,ink,-.179,.219,k*.093)
        f.box(.48,.018,.02,light,.012,.01,.273+k*.024)
      }
      row(3,.082,x => f.box(.067,.094,.16,gold,x+.153,.169,.092))
      for (const x of [.091,.233]) dot(f,x>.2 ? red : 0x77bc51,x,.175,-.092,.076)
    })
    f.at(.95,.056,.68,.5-v*.48,() => {
      f.rod(.26,.26,.028,white,0,0,0).rod(.229,.229,.018,colors[2*v],0,.02,0)
      f.box(.044,.033,.37,light,0,0,.331)
      row(7,.27,a => f.box(.013,.009,.23,light,.115*sin(a),.033,.232-.115*cos(a),0,-a))
    })
  }
  H.steps = (f,v) => row(4,.74,(z,j) => {
    const y = .96-.24*j
    f.box(3.18,y-.08,.738,[0x666780,0xa6b0bb],0,(y-.08)/2,z)
    row(3,1.06,(x,i) => f.box(1.045,.09,.739,(i+j+v)%3 ? 0xc8c7c5 : 0xb3bbc7,x,y-.045,z))
    f.box(3.14,.029,.023,0xeee1bc,0,y-.114,z+.374)
  })
  const arch = T.arch
  H.bridge = f => {
    const path = []
    row(33,.325,x => path.push([x,arch(x)]))
    f.plate(path.concat(path.slice().reverse().map(([x,y]) => [x,y-.31])),1.94,red,0,0,0,0,0,0,0)
    row(32,.325,x => f.box(.33*sqrt(1+.0169*x*x),.073,2.07,light,x,arch(x)+.033,0,0,0,Math.atan(-.13*x)))
    for (const k of pm) {
      for (const y of [.41,.88]) {
        const w = y>.5 ? .143 : .084
        f.plate(path.concat(path.slice().reverse().map(([x,h]) => [x,h-w])),w,red,0,y+w/2,k*.949,0,0,0,0)
      }
      row(17,.65,(x,i) => {
        f.box(.1,1.04,.1,red,x,arch(x)+.496,k*.949)
        if (!(i%2)) f.rod(.082,.082,.127,ink,x,arch(x)+1.058,k*.949).cone(.085,.116,gold,x,arch(x)+1.174,k*.949)
      })
      for (const a of pm) f.box(.36,.746,.29,ink,k*4.1,.219,a*.73).box(.46,.153,.38,red,k*4.1,.57,a*.73,0,0,-k*.49)
    }
  }
  H.boat = (f,v) => {
    const hull = [[-3,.65],[-2.1,.436],[2.24,.436],[2.95,.56],[2.32,-.17],[-2.25,-.17]]
    f.plate(hull,1.67,blue,0,0,0,0,0,0,0).box(4.46,.087,1.74,wood,0,.475,0)
    f.box(3.98,.27,1.42,v ? red : wood,0,.65,0)
    f.as('pane',() => f.box(3.9,.91,1.34,[0xff8939,0xffedac],0,1.235,0))
    for (const k of pm) {
      const z = k*.72
      f.box(4.11,.07,.083,wood,0,1.178,z).box(4.16,.088,.091,wood,0,1.67,z)
      row(13,.33,(x,i) => f.box(i%3 ? .031 : .073,.945,.066,wood,x,1.228,z))
      row(7,.596,x => lamp(f,x,1.49,k*.891,.74))
      for (const x of [-2,0,2]) f.ring(.174,.049,ink,x,.347,k*.874)
      f.box(.094,.92,1.47,wood,k*1.973,1.22,0)
      f.as('pane',() => f.box(.04,.554,.98,0xffcd76,k*2.032,1.24,0))
      row(5,.19,a => f.box(.044,.58,.026,wood,k*2.061,1.24,a))
      f.box(4.46,.09,1.036,blue,0,1.822,k*.491,k*.19)
    }
    f.box(4.59,.126,.13,ink,0,1.942,0)
    row(11,.408,x => { for (const k of pm) f.box(.033,.035,1.027,0x627698,x,1.882,k*.491,k*.19) })
    f.rod(.025,.025,1.065,wood,2.34,.899,0).box(.43,.249,.036,v ? red : white,2.55,1.285,0)
  }
  H.barge = f => {
    f.box(4.68,.55,2.08,blue,0,.089,0).box(4.76,.079,2.16,0x778393,0,.398,0)
    for (const k of pm) {
      f.box(4.76,.064,.066,gold,0,.274,k*1.042)
      row(5,1.032,x => f.ring(.149,.047,ink,x,.23,k*1.078))
      for (const a of pm) {
        f.rod(.047,.047,.62,ink,k*2.18,.74,a*.892)
        f.as('glow',() => f.rod(.06,.06,.126,0xff3930,k*2.18,1.08,a*.892))
      }
    }
    row(3,.51,z => {
      f.box(3.65,.142,.442,wood,0,.508,z)
      row(9,.398,x => f.rod(.131,.131,.52,ink,x,.828,z).rod(.14,.14,.044,0x9296a5,x,1.043,z))
    })
  }
  // A batch has one clock. Emit the tail as successively older samples of the same trajectory.
  const vertexShader = `
    uniform mat4 carry;
    uniform float clock;
    attribute vec4 drift, info;
    varying vec4 tint;
    varying float haze;
    vec3 dye(float h) {
      h = mod(h,6.);
      if(h<1.) return vec3(1.,.055,.13);
      if(h<2.) return vec3(1.,.57,.085);
      if(h<3.) return vec3(.065,1.,.51);
      if(h<4.) return vec3(.09,.47,1.);
      if(h<5.) return vec3(.73,.16,1.);
      return vec3(1.,.92,.63);
    }
    void main(){
      float time = mod(clock, PERIOD) - info.x;
      #ifdef QUARTER
        if(clock>=14380.) time = mod(clock+5., PERIOD) - info.x;
      #endif
      float mode = info.y, life = info.w, lag = drift.w;
      float age = time - lag;
      gl_Position = vec4(2.,2.,2.,1.);
      gl_PointSize = 1.;
      if(age < 0. || age > life) return;
      vec3 p = position;
      float u = age/life;
      float size = .42, alpha = 1.-smoothstep(.58,1.,u);
      vec3 c = mix(dye(info.z),dye(info.z+2.),smoothstep(.38,.67,u));
      haze = 0.;
      if(mode<.5){
        p += drift.xyz*(1.-exp(-1.55*age));
        p.y -= .93*age*age;
        size *= 1.-.46*u;
        alpha *= exp(-6.*lag);
      } else if(mode<1.5){
        p += drift.xyz*(1.-exp(-.86*age));
        p.y -= .88*age*age;
        c = mix(dye(5.),vec3(1.,.24,.023),u);
        alpha *= exp(-3.1*lag);
      } else if(mode<2.5){
        p = mix(drift.xyz,p,u*(1.54-.54*u));
        p.x += .045*sin(39.*u);
        c = dye(5.);
        size = .34;
        alpha = exp(-6.*lag);
      } else if(mode<3.5){
        p += drift.xyz*age;
        size = 1.4+age*2.;
        alpha = .054*sin(3.14159*u);
        c = mix(c,vec3(.57,.56,.68),.72);
        haze = 1.;
      } else if(mode<4.5){
        p.y -= 2.75*age*age;
        p.xz += drift.xz*age;
        c = mix(dye(5.),dye(1.),u);
        size = .119;
        alpha *= exp(-7.*lag);
      } else if(mode<5.5){
        size = .83+.3*sin(26.*age+drift.x);
        alpha *= .36+.21*sin(drift.x+age*17.);
        haze = 2.;
      } else {
        size = 6.-4.*u;
        c = dye(5.);
      }
      if(mode<2.){
        alpha *= .84+.16*sin(age*31.+drift.y*19.);
        c = mix(vec3(1.,.96,.73),c,smoothstep(0.,.14,age));
      }
      vec4 pEye = viewMatrix * carry * modelMatrix * vec4(p,1.);
      gl_Position = projectionMatrix * pEye;
      gl_PointSize = clamp(size * 1050. * projectionMatrix[1][1] / max(.1,-pEye.z),1.6,180.);
      tint = vec4(c, alpha);
    }`
  const fragmentShader = `
    varying vec4 tint;
    varying float haze;
    void main(){
      vec2 q = gl_PointCoord*2.-1.;
      if(haze>1.5) q.y *= 6.;
      float r = length(q);
      if(r>1.) discard;
      float core = 1.-smoothstep(.09,.32,r);
      float a = haze>.5 ? pow(1.-r,2.) : core+.46*pow(1.-r,2.);
      gl_FragColor = vec4(tint.rgb + .32*core,tint.a*a);
    }`
  const outlines = {
    cat: [[-1,.03],[-.93,.94],[-.43,.58],[.43,.58],[.93,.94],[1,.03],[.91,-.47],[.51,-.8],[0,-.87],[-.51,-.8],[-.91,-.47],[-1,.03]],
    robot: [[-1,.62],[1,.62],[1,-.76],[-1,-.76],[-1,.62],[0,.62],[0,.97]],
    star: Array.from({length:11},(_,i) => [sin(i*PI/5)*(i%2 ? .437 : 1),cos(i*PI/5)*(i%2?.437:1)]),
    heart: Array.from({length:81},(_,i) => {
      const a = i*PI/40
      return [sin(a)**3,(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16]
    })
  }
  function drawShell (e, add, rand) {
    const { t, x, y, hue, kind } = e, mine = kind === 'mine', willow = kind === 'willow'
    const rise = mine ? .88 : 1.78, radius = mine ? 4.9 : 11.6
    for (let i=0;i<31;i++) add(x,y,0,t-rise,2,5,rise,Math.round(x/3)*.398,1.094,0,i*.013)
    add(x,y,0,t,6,5,.186)
    for (let i=0;i<6;i++) add(x,y,0,t,3,hue,4,.8+rand(),rand()-.42,rand()-.5)
    for (let i=0;i<84;i++) {
      const a = x*.39+rand()*2.7-1.35, b = -1.24-rand()*4.87
      add(a,.054,b,t,5,hue,1.83,rand()*19)
    }
    const spark = (a,b,c,life,color,n,delay=0,dx=0,dy=0,dz=0) => {
      for (let j=0;j<n;j++) add(x+dx,y+dy,dz,t+delay,willow?1:0,color,life,a,b,c,j*(willow ? .036 : .021))
    }
    if (outlines[kind]) {
      const trace = points => {
        for (let i=1;i<points.length;i++) {
          const [u,v] = points[i-1], a = points[i][0]-u, b = points[i][1]-v, n = Math.ceil(Math.hypot(a,b)*21)
          for (let j=0;j<n;j++) spark(-(u+a*j/n)*radius,(v+b*j/n)*radius*.84,-(v+b*j/n)*radius*.543,2.44,hue,2)
        }
      }
      trace(outlines[kind])
      if (kind==='cat'||kind==='robot') {
        for (const k of pm) trace([[k*.42,.23],[k*.42,-.046]])
        if (kind==='cat') trace([[-.31,-.28],[-.16,-.38],[0,-.26],[.16,-.38],[.31,-.28]])
        else trace([[-.4,-.36],[.4,-.36]])
      }
      return
    }
    const buds = kind==='senrin' ? 11 : 1, count = buds>1 ? 44 : mine ? 72 : 260
    for (let k=0;k<buds;k++) {
      const angle = k*2.4, r = buds>1 ? 9.6*sqrt(k/10) : 0, delay = buds>1 ? .26+k*.041 : 0
      for (let i=0;i<count;i++) {
        const b = 1-(i+.5)*2/count, a = i*2.4, scale = (buds>1 ? 3 : radius)*(.94+rand()*.12)
        const d = sqrt(1-b*b)*scale
        spark(d*cos(a),b*scale,d*sin(a), (willow?3.7:mine?1.1:1.81)+rand()*.54,(hue+k)%6,willow?17:kind==='kiku'?11:mine?4:1,delay,r*cos(angle),r*sin(angle)-delay*delay,r*.4*sin(k))
      }
    }
  }
  function curtain (add,rand) {
    for (let i=0;i<4000;i++) {
      const x = rand()*7-3.5, y = arch(x)-.29, t = 48+rand()*6+x*.16
      const dx = rand()*.3-.15
      for (let j=0;j<3;j++) add(x,y,.86,t,4,1,sqrt(y/2.75),dx,0,.21,j*.032)
      if (i%8===0) add(x,.026,1.15+rand()*.56,t+.47,5,1,.43,x)
    }
  }
  function batch (g, period, list, clock) {
    const geo = new THREE.BufferGeometry(), pos = [], drift = [], info = [], cuts = []
    const rand = Shapes.random(861)
    function add (x,y,z,t,mode,color,life,a=0,b=0,c=0,lag=0) {
      pos.push(x,y,z); drift.push(a,b,c,lag); info.push(t,mode,color,life)
    }
    if (!list) curtain(add,rand)
    else {
      // Duplicate only the few shells straddling the phase seam.
      const emit = e => { cuts.push([e.t,pos.length/3]); drawShell(e,add,rand) }
      for (const e of list) if (e.t>period-5) emit({ ...e,t:e.t-period })
      for (const e of list) emit(e)
      for (const e of list) if (e.t<2) emit({ ...e,t:e.t+period })
    }
    const count = pos.length/3
    geo.setDrawRange(0,count)
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    geo.setAttribute('drift',new THREE.Float32BufferAttribute(drift,4))
    geo.setAttribute('info',new THREE.Float32BufferAttribute(info,4))
    const mat = new THREE.ShaderMaterial({
      uniforms: { clock, carry: { value: g.parent.userData.carry || (g.parent.userData.carry = new THREE.Matrix4()) } },
      defines: { CARRIED:'', PERIOD:period+'.', ...(period===900 ? { QUARTER:'' } : {}) }, vertexShader,
      fragmentShader, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false
    })
    const m = new THREE.Points(geo,mat)
    m.frustumCulled = false; m.renderOrder = 9; m.visible = false; g.add(m)
    return t => {
      // Bring the closing volley forward so the last embers fade by 23:00.
      const phase = (period===900 && t>=14380 ? t+5 : t)%period
      if (!list) { m.visible = phase>=47 && phase<56; return }
      let a=0
      while (a<cuts.length && (cuts[a][0]<phase-5 || (t<period && cuts[a][0]<=0))) a++
      let b=a
      while (b<cuts.length && cuts[b][0]<phase+1.8) b++
      m.visible = t>=0 && b>a
      if (m.visible) geo.setDrawRange(cuts[a][1],(b<cuts.length?cuts[b][1]:count)-cuts[a][1])
    }
  }
  // One looping noise bed per voice. Envelopes stay silent outside earshot.
  function voice (ctx,out) {
    const noise = ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const samples = noise.getChannelData(0), rand = Shapes.random(481)
    for (let i=0;i<samples.length;i++) samples[i] = rand()*2-1
    const bus = ctx.createGain()
    bus.gain.value = 0; bus.connect(out)
    function channel (type,hz) {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
      src.buffer = noise; src.loop = true; filter.type = type; filter.frequency.value = hz
      filter.Q.value = type==='bandpass' ? 58 : 2
      gain.gain.value = 0; src.connect(filter); filter.connect(gain); gain.connect(bus); src.start()
      return { filter, amp:gain.gain }
    }
    const hiss = channel('bandpass',890), boom = channel('lowpass',106), snap = channel('highpass',3300)
    function pulse (p,t,strength,span) {
      p.cancelScheduledValues(t); p.setValueAtTime(0,t); p.linearRampToValueAtTime(strength,t+.009)
      p.exponentialRampToValueAtTime(.00001,t+span); p.setValueAtTime(0,t+span+.002)
    }
    return (mode,d) => {
      const t = ctx.currentTime
      if (!mode) { bus.gain.value = Math.max(0,1-d/51)**2; return }
      if (mode===1) {
        const f = hiss.filter.frequency
        f.cancelScheduledValues(t); f.setValueAtTime(780,t); f.exponentialRampToValueAtTime(1640,t+.94)
        pulse(hiss.amp,t,.49,1.6)
      } else {
        pulse(boom.amp,t,mode===2 ? 3.4 : 1.7,1.97)
        for (let i=0;i<13;i++) pulse(snap.amp,t+.152+i*.051+rand()*.021,.066*rand(),.028)
      }
    }
  }
  const clock = { value:0 }
  H.falls = g => {
    if (typeof document==='undefined') return
    const run = batch(g,60,null,clock)
    return () => run(clock.value)
  }
  H.move = g => {
    if (typeof document==='undefined') return
    const regular = batch(g,360,T.show,clock), quarter = batch(g,900,T.finale,clock)
    const inv = new THREE.Matrix4(), eye = new THREE.Vector3()
    let sound, last = -8, now, distance
    function events (list,period) {
      const phase = (period===900 && now>=14380 ? now+5 : now)%period
      for (let i=0;i<list.length;i++) {
        const e = list[i]
        let age = phase-e.t
        if (age < -5 && now>=period) age+=period
        if (age < -2 || age>5) continue
        const mine = e.kind==='mine'
        if (age>=0) H.glow += (mine ? .45 : 1)*Math.exp(-age*3)
        if (!sound || distance>=51 || now-last>.28 || now<=last) continue
        const d = Math.hypot(eye.x-e.x,eye.y-e.y,eye.z)
        const heard = age-d*.85/343, lead = age+(mine ? .88 : 1.78)-distance*.85/343
        if (lead>=0 && lead<now-last && !mine) sound(1)
        if (heard>=0 && heard<now-last) sound(mine?3:2)
      }
    }
    return () => {
      now = clock.value = T.at()
      regular(now); quarter(now); H.glow = 0
      distance = Infinity
      if (now>=0 && window.Folk && window.Folk.eye) {
        g.updateMatrix(); inv.copy(g.parent.userData.carry).multiply(g.matrix).invert()
        distance = eye.copy(window.Folk.eye).applyMatrix4(inv).length()
        if (!sound && distance<51 && window.Sound && window.Sound.ctx) sound = voice(window.Sound.ctx,window.Sound.out)
      }
      if (sound) sound(0,distance)
      if (now>=0) {
        events(T.show,360); events(T.finale,900)
        if (now%60>48 && now%60<55) H.glow += .12
        H.glow = Math.min(1,H.glow)
      }
      last = now
    }
  }
  H.hold = (hand,item) => {
    if (!['senko','poi','kakigori','bachi','cork'].includes(item)) return
    hand.add(Shapes.form(f => {
      if (item==='senko') f.turn(0,0,-.1,-1,0,0,() => {
        f.box(.017,.53,.019,red,0,-.183,0)
        f.as('glow',() => {
          dot(f,0xffbd29,0,-.46,0,.037,.055,.037)
          row(7,2.4,a => f.box(.008,.056,.009,0xffde71,.104*sin(a),-.46-.104*cos(a),0,0,0,a))
        })
      })
      else if (item==='poi') poi(f,0,.175,-.146)
      else if (item==='kakigori') ice(f,0,-.11,-.183,colors[0])
      else if (item==='bachi') f.rod(.039,.026,.69,light,0,.18,-.136)
      else f.box(.09,.109,.46,wood,0,0,-.17).box(.054,.048,.34,ink,0,.03,-.55).box(.063,.062,.072,light,0,.03,-.743)
    }))
  }
  H.add = (put,live,site = T.site()) => {
    const p = site.places
    for (const key in p) put(key==='stall'?1.37:key==='stage'?1.64:1,key==='stall'?3:key==='stage'?4:0,H[key],p[key])
    live(1,H.move,p.barge); live(1,H.falls,p.bridge)
  }

  return H
})()
window.Hanabi = Hanabi
