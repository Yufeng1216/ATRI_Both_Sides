// Street colours recede one floor at a time. Draw after Tone.wear.
/* global Tone, Ads */
'use strict'
const Blend = (() => {
  const ink = 0x223041, trim = [0x879aab,0xe2ebef], pm = [-1,1]
  const dyes = [0xe93748,0x008d94,0x3265ec,0xe76823,0xbe3675,0x449457]
  const cold = [0,.06,.29,.57,.81]
  const css = n => '#' + n.toString(16).padStart(6,'0')
  function pot (f, x, y, z, v) {
    f.rod(.18,.136,.27,[0x8c4937,0xe7a86b],x,y+.135,z).rod(.195,.195,.055,0xedaa7a,x,y+.272,z)
    for (let j = -1; j <= 1; j++) f.rock(.12,.21-.05*Math.abs(j),.115,[0x226746,0x9cda60],x+j*.092,y+.418,z+.04*(j%2),{ fine: 0, seed: v+j })
  }
  function canopy (f, x, y, z, w, dye, striped) {
    const width = w / 7
    f.turn(x,y,z,.34,0,0,() => {
      f.box(w,.058,.56,dye,0,0,.28)
      for (let j = -3; j <= 3; j++) {
        const a = striped && j % 2 ? 0xfff2cf : dye
        if (a !== dye) f.box(width,.022,.56,a,j*width,.04,.28)
        f.box(width-.008,.145,.04,a,j*width,-.049,.58)
      }
      for (const s of pm) f.box(.035,.035,.55,ink,s*(w/2-.05),-.046,.275)
    })
  }
  function shop (f, w, v, dye, rich) {
    const a = rich ? null : Ads.shop(v % Ads.KINDS)
    for (const s of pm) {
      const x = s*(w-.2)
      f.box(.13,.24,.22,ink,x,2.23,.11)
      f.as('glow', () => f.box(.105,.165,.04,0xffe5a9,x,2.23,.24))
    }
    canopy(f,0,2.57,0,2*w-.09,dye,!rich)
    if (a && a.t) {
      f.box(1.53,.41,.075,ink,0,2.48,.584)
      f.sign({ ...a, w:1.46, h:.355, at:[0,2.48,.644] })
    }
    pot(f,w-.32,0,.37,v)
    if (rich) return
    const menu = Ads.menu(v % Ads.KINDS)
    if (menu) f.at(-w+.36,0,.44,.18,() => {
      for (const s of pm) f.box(.054,.95,.065,ink,s*.223,.475,0).box(.09,.05,.32,ink,s*.223,.025,0)
      f.box(.54,.76,.07,0xa57548,0,.59,.064)
      f.sign({ ...menu, kind:'list', w:.465, h:.68, at:[0,.59,.12], bg:'#193a3b', fg:'#fff3c9', dim:true, dots:168 })
    })
  }
  function balcony (f, x, y, w, dye, wash, v) {
    f.at(x,y,0,() => {
      f.box(w,.09,.61,trim,0,.045,.305)
      f.as('small', () => {
        const count = Math.ceil(w/.2)
        for (let i = 0; i <= count; i++) f.box(.032,.61,.036,ink,(w-.05)*(i/count-.5),.395,.575)
        f.box(w,.047,.045,ink,0,.719,.575).box(w,.035,.03,trim,0,.255,.603)
        for (const s of pm) {
          f.box(.043,.047,.552,ink,s*(w/2-.025),.719,.276)
          f.box(.036,.61,.036,ink,s*(w/2-.025),.395,.29)
        }
      })
      if (!wash) return pot(f,w*.24,.09,.335,v)
      f.box(w-.12,.034,.035,trim,0,1.08,.348)
      for (const s of pm) f.box(.038,.044,.34,ink,s*(w/2-.09),1.08,.17)
      for (let j = -1; j <= 1; j++) {
        const x = j*w*.264, c = [dye,0xf6fbff,0x81b7e5][j+1]
        f.box(w*.205,.43+.05*j,.043,c,x,.888-.025*j,.348)
        for (const s of pm) f.box(.035,.071,.065,0xf4ba5c,x+s*w*.07,1.09,.348)
      }
    })
  }
  function house (f, { ward, w, d, v, h, storeys, base = 2.65, ground = true, home = ['beika','ryogoku'].includes(ward), upper = true }) {
    if (w < 1) return
    const rich = ward === 'ginza' || ward === 'roppongi'
    const dye = dyes[v % dyes.length], n = Math.max(0,(storeys || 1 + Math.round((h-base)/1.55))-1)
    const F = n ? (h-base)/n : 0, side = v % 2 ? -1 : 1
    f.at(0,0,d,() => {
      if (ground) shop(f,w,v,rich ? 0x665447 : dye,rich)
      if (!upper || F < 1.3) return
      for (let j = 1; j <= Math.min(4,n); j++) {
        const y = base + (j-1)*F, a = Tone.cold(dye,rich ? .92 : cold[j])
        const x = side*w*.432, length = w*.82
        if (j > 2 && (v+j)%3 === 0) continue
        const count = j < 3 ? 2 : 1
        for (let k = 0; k < count; k++) {
          const dx = k ? -x : x, drop = .16 + ((v+k+j)%3)*.102
          f.box(length,.062,.178,trim,dx,y+F-.126,.089)
          f.box(length-.04,drop,.026,[a,Tone.cold(a,.26)],dx,y+F-.15-drop/2,.14)
          f.box(length,.03,.049,ink,dx,y+F-.16-drop,.14)
        }
        if (rich) continue
        if (j === 1) {
          for (const s of pm) f.box(.038,.055,.196,ink,-x+s*(length/2-.05),y+F-.225,.098)
          canopy(f,-x,y+F-.21,.17,length,a,v%2===0)
        }
        if (j === 2 || (j === 1 && home)) balcony(f,-x,y+.04,w*1.01,a,home && j===2,v)
        if (j > 2 || home) continue
        const ad = Ads.tenant()
        if (!ad.t) continue
        const cx = side*(w-.073), cy = y+F*.48
        f.box(.056,.085,.21,ink,cx,cy,.105).box(.13,1.12,.58,a,cx,cy,.5)
        for (const s of pm) f.sign({ ...ad, kind:'box', sub:(j+1)+'F', bg:css(a), fg:'#fffaf0', w:.53,h:1.046,at:[cx+s*.086,cy,.5],ry:s*Math.PI/2,dots:120 })
        f.box(length,.43,.143,ink,x,cy,.072)
        f.sign({ t:ad.t, at:[x,cy,.165],w:length-.056,h:.38,bg:css(a),fg:'#ffffff',dots:130 })
      }
    })
  }
  // Percent of eligible fronts. Each pair is [Boards, Blend], mutually exclusive.
  // Block indices follow Facades.STYLE. Omitted kinds keep their original treatment.
  const table = {
    akihabara: { house:[85,15], today:[75,25], 1:[100,0], 3:[45,40], 5:[90,10], 6:[70,10] },
    shinjuku: { today:[65,35], modern:[20,40], 2:[100,0], 3:[75,25], 4:[70,20], 5:[0,20] },
    shibuya: { today:[32,63], modern:[22,28], 0:[55,40], 2:[100,0], 3:[35,60], 4:[30,15] },
    ikebukuro: { today:[55,45], modern:[20,30], 1:[70,20], 2:[50,50], 5:[100,0] },
    harajuku: { today:[40,60], 3:[25,40], 5:[60,40] },
    asakusa: { shop:[25,15], 1:[30,30], 4:[30,40], 5:[25,30] },
    ueno: { shop:[40,25], today:[35,50], 1:[45,45], 4:[20,55] },
    ginza: { 6:[100,0] }, roppongi: { modern:[50,10], 4:[0,20] },
    odaiba: { modern:[0,25], 0:[0,50] },
    beika: { shop:[0,30], 2:[0,80] }, ryogoku: { shop:[0,35], 3:[0,60], 4:[0,75] }
  }
  return { house, table }
})()
if (typeof window !== 'undefined') window.Blend = Blend
if (typeof module !== 'undefined') module.exports = Blend
