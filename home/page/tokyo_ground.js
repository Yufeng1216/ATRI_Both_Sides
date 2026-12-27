// What Tokyo is paved with, for the graphics card (ground.js): whose ward a spot belongs to, where that is on the ward's own
// sheet (tokyo_map.js), and then the ward's streets, squares and rails as tokyo_sites.js has them.
/* global Planet, Sites, TokyoMap, Town */
'use strict'
const TokyoGround = (() => {
  const KIND = { street: 0, avenue: 1, paved: 2, temple: 3, gravel: 4, pink: 5, rail: 6 }
  const AREA = { slabs: 0, temple: 1, grass: 2, water: 3, gravel: 4, boards: 5, pad: 6, scramble: 7 }
  // the pavement of each: how it is tinted, how fine
  const TONE = { asakusa: [0.98, 0.96, 0.92, 1.4], ueno: [0.96, 0.98, 0.97, 1.2], akihabara: [0.88, 0.93, 1.0, 1.5], ikebukuro: [0.94, 0.93, 0.94, 1.7], shinjuku: [0.86, 0.9, 0.98, 1.5], harajuku: [0.99, 0.95, 0.98, 1.6], shibuya: [0.91, 0.94, 1.0, 1.3], odaiba: [0.92, 0.99, 1.04, 1.1], roppongi: [0.84, 0.88, 0.95, 0.9], ginza: [0.92, 0.95, 1.0, 0.9], beika: [0.98, 0.97, 0.95, 1.6], ryogoku: [0.95, 0.97, 0.96, 1.3] }
  const n = (v) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3); const vec = (...v) => `vec${v.length}(${v.map(n).join(',')})`
  // where people cross: over every street a little after it leaves another one
  function zebras (t) {
    const lines = [...t.streets.filter((s) => s[2] === 'street'), ...(t.avenue ? [[t.avenue, Sites.AVENUE, 'avenue']] : [])]; const all = []
    for (const [l, wide] of lines) {
      const long = l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0); let last = -99
      for (let s = 1.2; s < long - 1.2; s += 0.3) { const [x, z] = Sites.beside(l, s, 0); const near = Math.min(...lines.filter((q) => q[0] !== l).map(([m, w]) => Town.away(x, z, m)[0] - w)); if (near > 0.9 && near < 1.4 && s - last > 5) { const [u, v] = Sites.beside(l, s + 0.2, 0); const d = Math.hypot(u - x, v - z) || 1; all.push([x, z, (u - x) / d, (v - z) / d, wide]); last = s } }
    }
    return all
  }
  function sheet () {
    const seg = []; const how = []; const area = []; const what = []; const zeb = []; const wide = []; const at = [0]; const from = [0]; const over = [0]
    for (const w of TokyoMap.WARDS) {
      const t = Sites.WARDS[w.key]; const add = (l, half, kind, s = 0) => { for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]]; seg.push([...a, ...b]); how.push([half, KIND[kind], s]); s += Math.hypot(b[0] - a[0], b[1] - a[1]) } }
      for (const [l, half, kind] of t.streets) add(l, half, kind); if (t.avenue) add(t.avenue, Sites.AVENUE, 'avenue'); for (const c of t.rings) add([c, [c[0] + 0.01, c[1]]], 4.3, 'avenue')
      for (const l of t.rails) add(l, 1.45, 'rail'); at.push(seg.length)
      for (const [k, x, z, a, b] of t.squares) { area.push([x, z, a, b]); what.push([AREA[k]]) } from.push(area.length)
      for (const [x, z, u, v, half] of zebras(t)) { zeb.push([x, z, u, v]); wide.push([half]) } over.push(zeb.length)
    }
    // All that goes to the graphics card as a small picture of numbers, a row for each kind: written into the shader itself it took
    // Windows' compiler minutes to chew, and Edge kills a graphics card that does not answer (black window).
    const W = TokyoMap.WARDS; const rows = [seg, how, area, what, zeb, wide, W.map((w, i) => [...w.x, at[i]]), W.map((w, i) => [...w.y, at[i + 1]]), W.map((w, i) => [...w.z, from[i]]), W.map((w) => TONE[w.key]), W.map((w, i) => [from[i + 1], over[i], over[i + 1]])]
    const long = Math.max(...rows.map((r) => r.length)); const data = new Float32Array(long * rows.length * 4); rows.forEach((r, y) => r.forEach((v, x) => data.set(v, (y * long + x) * 4)))
    return { data, long, rows: rows.length }
  }
  const GLSL = () => { const o = Planet.get('tokyo'); return `
uniform highp sampler2D plan;
vec4 at(int row,int i){ return texelFetch(plan,ivec2(i,row),0); }
vec3 slabs(vec2 p,float s){ vec2 uv=p*s; uv.x+=mod(floor(uv.y),2.)*.5; vec2 j=abs(fract(uv)-.5); return mix(c(0xb3b7bd),c(0xdadee3),hash(floor(uv)))*(.84+.16*on(max(j.x,j.y)-.46,.03)); }
// asphalt as it is drawn: one flat tone, little stones in it, a gutter along the kerb, here and there a mended place; the stones go before they would flicker
vec3 tarmac(vec2 q,float d,vec3 k){
  float see=1.-smoothstep(.006,.022,max(fwidth(q.x),fwidth(q.y))); k*=.985+.05*smoothstep(.35,.65,noise(q*.33));
  vec2 e=mat2(.94,.34,-.34,.94)*q/vec2(7.3,5.7), i=floor(e); vec2 z=(e-i-.3-.4*hash2(i))*vec2(7.3,5.7); vec2 r=vec2(.5,.35)+vec2(.7,.5)*hash2(i+3.); float m=max(abs(z.x)-r.x,abs(z.y)-r.y);
  if(hash(i+8.)<.34){ k*=mix(1.,.9,on(m,.015)); k=mix(k,k*.72,on(abs(m)-.012,.012)*(.35+.65*see)); }
  vec2 a=dots(q,.13,.011,.5), b=dots(q+3.7,.19,.017,.55); k*=1.+see*(.2*a.x-.24*b.x);
  return mix(k,k*.84,on(abs(d+.1)-.05,.03));
}
// Ginza: great slabs of pale granite, a strip of brass now and then and small lights in the ground. Roppongi: long bars of basalt, some of them pale, with a thin line of light.
vec3 rich(vec2 p,int w){
  if(w==9){ vec2 s=vec2(1.9,.95), uv=p/s; uv.x+=mod(floor(uv.y),2.)*.5; vec2 j=(.5-abs(fract(uv)-.5))*s; vec3 k=mix(c(0xc2c8d2),c(0xe6e7e9),hash(floor(uv)))*(.96+.07*noise(p*vec2(3.,11.))); k=mix(k,c(0x8590a0),on(min(j.x,j.y)-.012,.012));
    float d=abs(fract(p.y/5.7+.5)-.5)*5.7; k=mix(k,c(0xc79f58),on(d-.04,.012)); k=mix(k,c(0xc79f58),on(abs(fract(p.x/7.6+.5)-.5)*7.6-.03,.012)); vec2 g=(fract(p/vec2(1.9,5.7)+.5)-.5)*vec2(1.9,5.7); return mix(mix(k,c(0x5a6272),on(length(g)-.1,.015)),c(0xfff6d8),on(length(g)-.062,.015)); }
  vec2 s=vec2(2.6,.46), uv=p.yx/s; float r=floor(uv.y); uv.x+=hash(vec2(r,3.))*.9; vec2 j=(.5-abs(fract(uv)-.5))*s; float h=hash(floor(uv)); vec3 k=mix(c(0x68727f),c(0x8f99a6),h); k=mix(k,c(0xd7dce2),step(.84,h))*(.95+.09*noise(p*vec2(12.,3.))); k=mix(k,c(0x424b58),on(min(j.x,j.y)-.01,.012));
  return mix(k,c(0xeafaff),on(abs(fract(p.x/6.44+.5)-.5)*6.44-.028,.012)*step(.12,fract(p.y*.31)));
}
float bars(float u){ return abs(fract(u*1.65)-.5)/1.65-.16; }
vec3 ground(vec2 p){
  float r=max(length(p),1e-4), a=r/${o.r.toFixed(1)}; vec3 v=vec3(p.x/r*sin(a),cos(a),p.y/r*sin(a));
  int w=0; float most=-2.; for(int i=0;i<12;i++){ float d=dot(v,at(7,i).xyz); if(d>most){ most=d; w=i; } }
  vec4 east=at(6,w), up=at(7,w), south=at(8,w), tone=at(9,w), more=at(10,w); vec2 q=vec2(dot(v,east.xyz),dot(v,south.xyz)); q=q/max(length(q),1e-5)*acos(clamp(most,-1.,1.))*${o.r.toFixed(1)};
  bool fine1=w==8||w==9; vec3 col=fine1?rich(q,w):slabs(q,tone.w)*tone.xyz; float fine=noise(q*7.);
  float road=9.,avenue=9.,paved=9.,temple=9.,gravel=9.,pink=9.,rail=9.,way=0.,mid=9.,line1=0.;
  for(int i=int(east.w);i<int(up.w);i++){
    vec4 s=at(0,i); vec3 h=at(1,i).xyz; vec2 d=s.zw-s.xy; float k=clamp(dot(q-s.xy,d)/dot(d,d),0.,1.); float off=length(q-s.xy-d*k); float e=off-h.x;
    if(h.y<.5){ if(e<road){ road=e; mid=off; line1=h.z+k*length(d); } } else if(h.y<1.5) avenue=min(avenue,e); else if(h.y<2.5) paved=min(paved,e); else if(h.y<3.5) temple=min(temple,e); else if(h.y<4.5) gravel=min(gravel,e); else if(h.y<5.5) pink=min(pink,e); else if(e<rail){ rail=e; way=h.z+k*length(d); }
  }
  // squares, parks and ponds
  float cross1=9.; vec2 mark=vec2(0.);
  for(int i=int(south.w);i<int(more.x);i++){
    vec4 s=at(2,i); vec2 u=(q-s.xy)/s.zw; float d=(length(u)-1.)*min(s.z,s.w); int k=int(at(3,i).x);
    if(k==0){ vec3 g=slabs(q*1.2,1.1)*vec3(1.,1.,1.01); if(fine1){ g=rich(q.yx*1.3+3.,17-w); g=mix(g,c(0xc79f58),on(abs(d+.5)-.045,.012)); g=mix(g,c(0xf3f5f8),on(abs(d+1.5)-.3,.015)); } col=mix(col,g,on(d,.04)); }
    else if(k==1) temple=min(temple,d);
    else if(k==2){ d+=.6*(noise(q*.9)-.5); vec3 g=mix(c(0x6ba85a),c(0x9ccb6c),fbm(q*1.2)); vec2 f=dots(q,.4,.05,.6); g=mix(g,mix(c(0xffb7cc),c(0xffeaf0),f.y),f.x); col=mix(col,c(0xb9b2a4),on(d-.2,.04)); col=mix(col,g,on(d,.06)); }
    else if(k==3){ float e=d+(w==7?0.:.35*(noise(q*1.3)-.5)); col=mix(col,c(0xb9b2a4),on(e-.24,.04)); if(e<0.) col=water(q,e,c(0x6fc3c0),c(0x2f7f92)); }
    else if(k==4) gravel=min(gravel,d);
    else if(k==5){ vec2 b=q*vec2(.55,3.2); b.x+=mod(floor(b.y),2.)*.5; vec2 j=abs(fract(b)-.5); col=mix(col,mix(c(0xb98a5c),c(0xe0b684),hash(floor(b)))*(.8+.2*on(max(j.x,j.y)-.45,.03)),on(d,.04)); }
    else if(k==6){ vec3 g=mix(c(0x5d8fb8),c(0x76a8cc),noise(q*3.)); g=mix(g,c(0xffffff),on(abs(d+.4)-.1,.02)); g=mix(g,c(0xf4f1e6),on(abs(d+2.)-.06,.02)*step(.35,fract(atan(u.x,u.y)*2.546))); col=mix(col,g,on(d,.03)); }
    else { cross1=d; mark=q-s.xy; }
  }
  col=mix(col,slabs(q,.85)*vec3(1.04,1.,.92),on(temple,.03)); col=mix(col,c(0xb7483a),on(abs(temple+.22)-.06,.015));
  col=mix(col,mix(c(0xd3c7ab),c(0xf0e6cc),noise(q*13.)),on(gravel,.05));
  col=mix(col,fine1?rich(q*1.5,17-w):slabs(q*1.7,1.5)*vec3(.95,.96,.98),on(paved,.04)); col=mix(col,c(0x8c9198),on(abs(paved+.12)-.05,.015));
  { vec2 b=floor(q*1.1); col=mix(col,mod(b.x+b.y,2.)<.5?c(0xffc9dc):c(0xd8eefc),on(pink,.03)); }
  // asphalt, its kerbs and lines
  float tar=min(min(road,avenue),cross1);
  col=mix(col,c(0xd9d6d0),on(tar-.13,.02)); col=mix(col,tarmac(q,tar,fine1?c(0x404758):c(0x5e6475)),on(tar,.03)); if(fine1) col=mix(col,c(0xe8ebf0),on(abs(tar+.32)-.035,.012));
  col=mix(col,c(0xf4f1e6),on(abs(avenue+.3)-.045,.015)*on(-road,.05)*step(0.,road)); col=mix(col,c(0xf4f1e6),on(abs(avenue+${n(Sites.AVENUE)})-.05,.015)*step(.45,fract((q.x+q.y)*.4))*step(road,20.)*step(0.,road));
  col=mix(col,c(0xf4f1e6),on(mid-.045,.015)*step(.45,fract(line1*.42))*step(.1,avenue)*step(.1,cross1));
  float z=9.; for(int i=int(more.y);i<int(more.z);i++){ vec4 s=at(4,i); vec2 e=q-s.xy; float u=dot(e,s.zw), k=dot(e,vec2(-s.w,s.z)); z=min(z,max(max(abs(u)-.62,abs(k)-at(5,i).x+.2),bars(k))); } col=mix(col,c(0xfaf7ee),on(z,.02));
  // the scramble: a crossing over every one of its five streets, and two slantwise through the middle
  if(cross1<0.){ float b=9.; ${[0, 67, -67, 148, -148].map((g) => { const x = g * Math.PI / 180; return `{ vec2 d=${vec(Math.sin(x), Math.cos(x))}; float u=dot(mark,d),k=dot(mark,vec2(d.y,-d.x)); b=min(b,max(max(abs(u-9.5)-1.05,abs(k)-3.5),bars(k))); }` }).join('')} ${[33, -33].map((g) => { const x = g * Math.PI / 180; return `{ vec2 d=${vec(Math.sin(x), Math.cos(x))}; float u=dot(mark,d),k=dot(mark,vec2(d.y,-d.x)); b=min(b,max(max(abs(k)-1.35,abs(u)-7.7),bars(u))); }` }).join('')} col=mix(mix(c(0x4f5566),c(0x5f6577),fine),c(0xfaf7ee),on(b,.02)); }
  // the railway: ballast and sleepers, planks where a street goes over, the yellow line along the platform
  float bed=rail; float street=min(tar,min(paved,pink)); vec3 stones=mix(c(0x8b8078),c(0xb5a99c),hash(floor(q*9.)))*(.9+.2*fine); stones=mix(stones,mix(c(0x6b4b3c),c(0x8a6450),noise(vec2(way*3.,rail*4.))),on(abs(fract(way*1.55)-.5)/1.55-.13,.02)*on(rail+.38,.02));
  col=mix(col,c(0xd3cdc4),on(bed-.1,.03)); col=mix(col,stones,on(bed,.03)); if(street<.1) col=mix(col,mix(c(0x6d7280),c(0x8d8f98),step(.12,fract(way*1.3))),on(bed,.02)*on(street,.03));
  float edge1=max(abs(abs(q.y-${n(TokyoMap.EDGE)})-1.72)-.1,abs(q.x)-4.2); col=mix(col,c(0xf2c53a)*(.85+.15*step(.5,fract(q.x*4.))),on(edge1,.02)*step(q.y,${n(TokyoMap.EDGE)}));
  vec2 o=dots(q,5.1,.2,.5); col=mix(col,c(0x3f4454)*(.8+.4*step(.5,fract(length(q)*9.))),o.x*on(tar+.3,.05)*step(0.,cross1));
  return col*(.955+.078*noise(q*11.));
}
`
  }
  return { zebras, sheet, get LAND () { return GLSL() } }
})()
window.TokyoGround = TokyoGround
