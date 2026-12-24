"""Pattern cutting in the bind pose, in metres. Negative Z faces the viewer."""
import numpy as np
from pack_resident import cloth, thick
from .mesh import join, Piece, tube
from .styles import SKIRTS, WINTER

from .details import SIZE, solid, fittings, upper_uv, welt
from .shoes import footwear
clip = lambda a: np.clip(a, 0, 1)


def faced(p, u, v):
    # Split only at the side seam, retaining the common normals.
    p.nor = p.normals()
    front = p.nor[p.tri, 2].mean(1) < 0
    p.uv[:] = np.c_[u, v]/SIZE
    rear = p.only(~front)
    rear.uv[:, 0] = 1 - rear.uv[:, 0]
    return join(p.only(front), rear)


def binding(p, amount):
    if p.nor is None: p.nor=p.normals()
    # Turn back all cut edges. Leave a little extra depth at wide cuffs.
    parts = []
    for ring in p.rims():
        q = p.pos[ring]
        to = q - amount * p.nor[ring]
        i = np.arange(len(q))
        j = np.roll(i, -1)
        parts.append(Piece(np.vstack([q, to]), np.vstack([np.c_[j,i,i+len(q)], np.c_[j,i+len(q),j+len(q)]]),
                           np.tile(p.wt[ring], (2,1)), uv=np.tile(p.uv[ring], (2,1))))
    return join(p, *parts)


def band(b, profile, swatch, bone='hips'):
    a = np.arange(48)*np.pi/24
    rows = [np.c_[w*np.sin(a), np.full_like(a,y), z-d*np.cos(a)] for y,w,d,z in profile]
    wt = np.zeros((len(rows),48,b.bones))
    wt[:,:,b.index[b.human[bone]]] = 1
    return solid(tube(rows,wt,0,a,np.arange(len(rows))), swatch)


def sash(b):
    """Three layers of obi, and two folded loops held under a centre tie."""
    waist = b.waist
    parts = []
    for y, depth, w, d, color in [(.026,.059,.147,.123,4),(.025,.012,.149,.125,3)]:
        parts.append(band(b,[(waist+y+t*depth,w+k,d+k,-.035)
                             for t,k in [(1,-.012),(.97,0),(-.97,0),(-1,-.012)]],color))
    a = np.arange(32)*np.pi/16
    for side in (-1,1):
        rows = []
        for x,h,depth in [(0,.025,.018),(.042,.049,.024),(.092,.068,.032),(.105,.062,.026),(.106,.001,.001)]:
            rows.append(np.c_[np.full_like(a,x*side),waist+.042+x*.14+h*np.sin(a),.097+depth*np.cos(a)])
        wt = np.zeros((len(rows),len(a),b.bones))
        wt[:,:,b.index[b.human['hips']]] = 1
        parts.append(solid(tube(rows,wt,0,a,np.arange(len(rows)),flip=side<0),4))
    parts.append(band(b,[(waist+t,.031,d,.117) for t,d in [(.08,.016),(.057,.029),(.002,.023)]],3))
    return join(*parts)


def upper(b, style):
    warm = style in WINTER
    bare = style in ('linen','vinyl')
    long = warm or style in ('books','hanabi','tea','sleep','weekend')
    reach = b.wrist[0]-.031 if long else b.shoulder[0]+dict(oven=.105,river=.159,summer=.082).get(style,.134)
    if style in ('tea','hanabi'):
        reach -= .062
    if bare:
        reach = b.shoulder[0]+.006
    hem = b.waist - (.065 if style in SKIRTS else .142 if style in ('weekend','beats','sleep','tea','cedar') else .104)
    p = b.main.cut(b.main.pos[:,1]-hem)
    x,y,z = p.pos.T
    def covered(x,y,z):
        opening = b.neck - .022 - .026*clip(-z/.038)
        return opening+.038*(x/.061)**2-y
    p = p.cut(covered(x,y,z))
    x,y,z = p.pos.T
    p = p.cut(np.maximum(reach-abs(x), b.pit-.018-y) if bare else reach-abs(x))
    origin = p.pos.copy()
    x,y,z = origin.T
    arm = clip((abs(x)-b.shoulder[0]-.012)/.067)
    lower = clip((b.pit-y)/.13)
    loose = style in ('weekend','beats','sleep','tea','cedar','knit','hanabi')
    ease = .012 + .006*warm + .009*loose
    puff = arm*clip((reach-abs(x))/.045)
    more = dict(summer=.019,tea=.013,beats=.009,knit=.011,weekend=-.007,sleep=-.004,cedar=-.006).get(style,0)
    gap = ease + more*puff - arm*clip((abs(x)-reach+.035)/.023)*ease*.48
    gap += lower*(.009 if loose else .005)*clip((y-hem)/.025)
    gap *= .4+.6*clip(covered(x,y,z)/.04)
    gap += .004*arm*np.sin(160*(abs(x)-b.elbow[0])+35*z)*np.exp(-((abs(x)-b.elbow[0])/.055)**2)
    n = p.normals()
    p.pos += n*gap[:,None]
    rim = np.zeros(len(y))
    for ring in p.rims():
        rim[ring] = 1
    p.smooth(5, hold=np.maximum(rim,arm*.8))
    # Bridge the hollows of the chest; let the fabric fall straight below it.
    X,Y,Z = p.pos.T
    front = clip(-z/.045)*clip((b.pit+.048-y)/.065)*clip((y-b.waist+.035)/.132)
    depth = -b.slice(1,b.pit-.057)[:,2].min()+ease
    drape = depth - .046*clip((b.pit-.06-y)/.135)*(0.5 if loose else 1)
    Z -= front*np.maximum(0, drape*np.sqrt(clip(1-(X/(b.shoulder[0]+.05))**2))+Z)
    Y[abs(y-hem)<1e-6]=hem
    X[abs(abs(x)-reach)<1e-6]=x[abs(abs(x)-reach)<1e-6]
    if style in ('tea','hanabi'):
        drop=.161 if style=='hanabi' else .053
        Y -= drop*clip((abs(x)-b.shoulder[0]-.053)/.123)*clip((b.shoulder[1]-y)/.039)
    # Ease into the waistband instead of letting the shirt flare at the side.
    X *= 1-(-.13 if style=='knit' else .056)*clip(1-(Y-hem)/(.07 if style=='knit' else .045)) # (the jumper hangs over the skirt)
    b.reach,b.hem=reach,hem
    # Block the opening on a rounded neck form, then turn a rib over the cut.
    for ring in p.rims():
        if np.max(abs(X[ring]))>.082 or Y[ring].mean()<b.neck-.06:continue
        a=np.unwrap(np.arctan2(X[ring],-Z[ring]))
        a=np.linspace(a[0],a[0]+np.sign(a[-1]-a[0])*2*np.pi,len(a),endpoint=False)
        height=b.neck-.019-.027*clip(np.cos(a))**2
        collar=[]
        for w,d,h in [(.043,.052,-.005),(.044,.058,.003),(.05,.064,.003),(.061,.076,-.008),(.062,.077,-.013)]:
            collar.append(np.c_[w*np.sin(a),height+h,.004-d*np.cos(a)])
        p.pos[ring]=collar[2]
        neckband=tube(collar,[p.wt[ring]]*5,0,a,np.arange(5),flip=a[-1]<a[0])
        break
    uv=upper_uv(b,p.pos)*SIZE
    parts=[binding(faced(p,*uv.T),.004)]
    parts.extend(fittings(b,p,style))
    if not bare:
        width=.037 if long else .019
        cuff=p.cut(abs(X)-reach+width)
        color=3 if style in ('track','beats','relay','knit','weekend','sleep') else 4 if style in ('books','plum','tea') else 1
        parts.append(welt(cuff,0,reach,width,color))
        if style=='weekend':
            sleeve=p.cut(.316-abs(X))
            sleeve=sleeve.cut(abs(sleeve.pos[:,0])-.176)
            sleeve.pos+=sleeve.normals()*.008
            parts.append(binding(solid(sleeve,1),.01))
            stripe=sleeve.cut(abs(sleeve.pos[:,0])-.294)
            stripe.pos+=stripe.normals()*.003
            parts.append(binding(solid(stripe,3),.004))
    if style not in SKIRTS:
        bottom=p.cut(hem+.034-Y)
        parts.append(welt(bottom,1,hem,.034,4 if style in ('tea','vinyl') else 1))
    skin = b.skin.only(b.prim==0)
    x,y,z = skin.pos.T
    show = np.maximum(.016-covered(x,y,z), np.minimum(abs(x)-reach+.021,y-b.pit+.05))
    parts.append(solid(skin.cut(show),0))
    # Rib follows the neckline instead of a cylinder tied to the head.
    parts.append(solid(neckband,3 if style in ('relay','weekend','track','knit','beats','oven') else 5))
    if style=='track':
        parts.append(band(b,[(b.neck+t,w,d,z) for t,w,d,z in
          [(.009,.037,.036,.008),(.011,.043,.042,.006),(-.013,.048,.05,0),(-.043,.066,.072,-.006)]],3,'chest'))
    if style=='beats':
        parts.append(band(b,[(b.neck+t,w,d,z) for t,w,d,z in
            [(.006,.05,.046,.013),(-.004,.071,.068,.027),(-.025,.096,.093,.032),(-.069,.085,.079,.043),(-.101,.036,.032,.083)]],1,'chest'))
    if style=='hanabi':
        parts.append(sash(b))
    return join(*parts)


def skirt(b, style):
    length, flare, folds = SKIRTS[style]
    top = b.waist+.007
    hip = b.hip[1]
    hem = b.knee[1]-length*(b.knee[1]-b.ankle[1])
    a = np.arange(128)*np.pi/64 - np.pi
    rows = []
    scale = b.hip[0]/.077
    heights = np.r_[top,top-.024,np.linspace(top-.043,hip+.05,4),np.linspace(hip+.03,hem,19)]
    for y in heights:
        f = clip((top-y)/(top-hip))
        t = clip((hip+.05-y)/(hip+.05-hem))
        # Pin the strongest pleats below the waistband.
        w = (.113+.062*np.sin(f*np.pi/2))*scale
        d = (.092+.033*f)*scale
        phase=folds*a+.19*t
        amp=.006 if style=='hanabi' else .018 if style in ('plum','river','books','knit') else .014
        fold=amp*(np.cos(phase)-.31*np.cos(2*phase))*clip((top-y)/.12)**.75*(.46+.54*t)
        r=w+(flare*scale-w)*t+fold
        depth=d+(flare*scale*.83-d)*t+fold
        center=-.046*scale*(1-f)
        rows.append(np.c_[r*np.sin(a),np.full_like(a,y),center-depth*np.cos(a)])
    for dr,dy in [(-.003,0),(-.005,.009)]:
        rows.append(rows[-1]+np.c_[dr*np.sin(a),a*0+dy,-dr*np.cos(a)])
    heights=np.r_[heights,hem,hem+.009]
    wt = np.zeros((len(rows),len(a),b.bones))
    wt[:,:,b.index[b.human['hips']]] = 1
    p = tube(rows,wt,0,a,(top-heights)/(top-hem))
    p.uv[:] = np.c_[12+1512*(p.a+np.pi)/(2*np.pi),536+596*p.s]/SIZE
    if style=='oven':
        # Duplicate only the front gore. Both layers are weighted on the same net.
        apron=p.only((abs(p.a[p.tri].mean(1))<1.13)&(p.s[p.tri].mean(1)<.89))
        apron.pos+=.009*np.c_[np.sin(apron.a),apron.a*0,-np.cos(apron.a)]
        apron.uv[:,1]=(536+596*apron.s/.89)/SIZE[1]
        p=join(p,apron)
    if style in ('linen','books','plum','river','summer','rose'):
        strap=p.cut(.061-p.s)
        radial=np.c_[np.sin(strap.a),strap.a*0,-np.cos(strap.a)]
        strap.pos+=radial*.006
        parts=[p,strap]
        for k in (-1,1):
            loop=strap.cut(.052-abs(strap.a-k*.71))
            loop.pos+=.004*np.c_[np.sin(loop.a),loop.a*0,-np.cos(loop.a)]
            parts.append(solid(loop,2))
        for axis,center,width in [(0,-.026,.003),(0,.026,.003),(1,top-.004,.0025),(1,top-.061*(top-hem)+.004,.0025)]:
            # Cut one edge at a time so narrow metal strips retain both boundaries.
            buckle=strap.cut(strap.pos[:,axis]-center+width)
            buckle=buckle.cut(center+width-buckle.pos[:,axis])
            buckle=buckle.cut(.029-buckle.pos[:,0])
            buckle=buckle.cut(.029+buckle.pos[:,0])
            buckle=buckle.cut(-buckle.pos[:,2])
            buckle.pos[:,2]-=.005
            parts.append(solid(buckle,3 if style not in ('summer','linen') else 5))
        p=join(*parts)
    return p


def trousers(b, style):
    hem = {'relay': b.knee[1]+.116, 'weekend': b.knee[1]+.012, 'beats': b.knee[1]+.164}.get(style,b.ankle[1]+.053)
    top = b.waist-.025
    p = b.main.cut(top-b.main.pos[:,1])
    p = p.cut(p.pos[:,1]-hem)
    x,y,z = p.pos.copy().T
    wide = style in ('tea','vinyl','weekend')
    leg = clip((b.crotch-y)/.19)
    cuff = clip((hem+.043-y)/.028) if style in ('track','sleep','cedar') else 0
    ease = .005 + .011*clip((b.waist-.125-y)/.053) + leg*(.034 if wide else .012) - .013*cuff
    n = p.normals()
    # Keep the two inseams separate.
    n[:,0] *= np.where(n[:,0]*x<0,clip(abs(x)/.05),1)
    p.pos += n*ease[:,None]
    p.pos[:,1] -= .038*clip(1-abs(x)/.084)*clip(1-abs(y-b.crotch)/.085)
    p.smooth(3,hold=clip((hem+.025-y)/.015))
    X,Y,Z=p.pos.T
    Y[:]=np.maximum(Y,hem+.004)
    Y[abs(y-hem)<1e-6]=hem
    crease=np.exp(-((abs(X)-np.interp(y,[b.ankle[1],b.hip[1]],[b.ankle[0],b.hip[0]]))/.016)**2)
    Z-=.006*crease*leg*clip(-Z/.028)
    Z+=.004*np.sin(y*127+X*44)*np.exp(-((y-b.knee[1])/.07)**2)
    b.bottom = hem
    # Map the outseam by the varying width at each height.
    levels = np.linspace(hem,top,42)
    width = [np.max(abs(x)[abs(y-h)<.029],initial=.06) for h in levels]
    lateral = x / np.interp(y,levels,width)
    parts=[binding(faced(p,384+lateral*265,536+596*(top-Y)/(top-hem)),.005)]
    width=.042 if wide else .025
    parts.append(welt(p,1,hem,width,4 if style=='tea' else 2))
    parts.append(welt(p,1,hem,.009,3 if style not in ('vinyl','cedar') else 6,.006))
    return join(*parts)


def make(b, style):
    parts = [upper(b,style)]
    net = None
    shoe = b.shoe
    feet = b.skin.only(b.prim==1)
    parts.append(footwear(b,feet,style))
    tights = style in WINTER
    high=style in ('vinyl','beats','linen','rose','summer','knit')
    ankle=b.ankle[1]+(.032 if high else -.014)
    parts.append(solid(feet.cut(feet.pos[:,1]-ankle),6 if tights else 5))
    legs = b.skin.only(b.prim==0)
    if style in SKIRTS:
        p = skirt(b,style)
        idx = np.argsort(-p.wt,axis=1)[:,:4]
        piece = dict(pos=p.pos, mat='Bottoms', four=idx, wt=np.take_along_axis(p.wt,idx,1))
        points = [dict(pos=b.skin.pos,mat='Body'),dict(pos=shoe.pos,mat='Shoes')]
        net = cloth([piece],[b.hip,b.knee,b.ankle],dict(
            thigh=thick(points,b.hip,b.knee), shin=thick(points,b.knee,b.ankle), **{'from':b.bones}))
        net['long'] = True
        net['thigh'] = [r+.012 for r in net['thigh']]
        net['shin'] = [r+.011 for r in net['shin']]
        parts.append(p)
        cutoff = b.crotch-.045
    else:
        parts.append(trousers(b,style))
        cutoff = b.bottom+.055
    legs = legs.cut(cutoff-legs.pos[:,1])
    legs = legs.cut(legs.pos[:,1]-ankle)
    sock = b.ankle[1]+(.126 if style in ('relay','weekend') else .055)
    if tights:
        parts.append(solid(legs,6))
    else:
        parts.extend([solid(legs.cut(legs.pos[:,1]-sock),0),solid(legs.cut(sock-legs.pos[:,1]),5)])
    out = join(*parts)
    idx = np.argsort(-out.wt,axis=1)[:,:4]
    weights = np.take_along_axis(out.wt,idx,1)
    if net:
        start = sum(len(q.pos) for q in parts[:3])
        region = slice(start,start+len(p.pos))
        idx[region], weights[region] = piece['four'],piece['wt']
    return out, idx, weights/weights.sum(1,keepdims=True), net

