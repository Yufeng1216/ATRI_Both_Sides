"""Artwork on the front/back blocks, skirt gores and the unwrapped shoes."""
from math import pi,cos,sin
from PIL import Image,ImageDraw
from .styles import STYLES,SKIRTS
from .details import SIZE


def tint(c,k):
    return tuple(min(255,round(int(c[i:i+2],16)*k)) for i in (1,3,5))


def paint(b,name,s):
    top,low,trim,accent,shoe=['#'+c for c in STYLES[name][s].split()]
    skin=dict(a='#ffe9d4',b='#d09f89',shibu='#ffddca',shino='#ffddca',vivi='#ffebdb',victoria='#f8d6bf')[name]
    milk='#fff4df'
    navy='#233254'
    red='#cf354c'
    gold='#ffc256'
    im=Image.new('RGB',tuple(SIZE*2),top)
    d=ImageDraw.Draw(im)
    def points(p):return [(round(2*x),round(2*y)) for x,y in p]
    def line(p,c,w=1):d.line(points(p),c,max(1,round(2*w)),joint='curve')
    def poly(p,c):d.polygon(points(p),c)
    def box(x,y,u,v,c):d.rectangle(points([(x,y),(u,v)]),c)
    def disc(x,y,r,c):d.ellipse(points([(x-r,y-r),(x+r,y+r)]),c)
    def arc(x,y,r,a,z,c,w=1):d.arc(points([(x-r,y-r),(x+r,y+r)]),a,z,c,round(2*w))
    def stitch(x,y,u,v,c,step=6):
        n=max(1,int(((x-u)**2+(y-v)**2)**.5/step))
        for i in range(n):
            line([(x+(u-x)*j/n,y+(v-y)*j/n) for j in (i,i+.57)],c,1.2)
    def berry(x,y,r):
        for k in [-1,1]:disc(x+k*.36*r,y,r*.61,red)
        poly([(x-r*.96,y),(x+r*.96,y),(x,y+1.25*r)],red)
        disc(x-r*.3,y,r*.5,'#ef5361')
        for k in [-1,0,1]:
            line([(x,y-r*.38),(x+k*.69*r,y-r*.89)],'#457557',r*.29)
            disc(x+k*.49*r,y+.04*r,r*.082,milk)
        for k in [-1,1]:disc(x+k*.23*r,y+.49*r,r*.085,milk)
    def rose(x,y,r):
        for k in [-1,1]:
            poly([(x,y+r*.4),(x+1.6*k*r,y),(x+1.25*k*r,y+r),(x,y+r)],'#9fbb87')
            stitch(x,y+.7*r,x+k*r*1.4,y+.3*r,milk,4)
        for i in range(5):
            a=i*2*pi/5
            disc(x+.53*r*sin(a),y+.53*r*cos(a),r*.59,'#c14864')
        for i in range(4):
            arc(x,y,r*(1-i*.2),90*i,140+90*i,'#ffa698',r*.19)
        disc(x,y,r*.18,gold)
    def spark(x,y,r,c):
        for i in range(12):
            a=pi*i/6
            line([(x+sin(a)*r*t,y+cos(a)*r*t) for t in (.23,.71 if i%2 else .86)],c,r*.088)
            disc(x+r*sin(a),y+r*cos(a),.086*r,c)
        disc(x,y,.12*r,gold)
    def fold(x,y,w,h,c):
        poly([(x,y),(x+w*.35,y+h*.56+3),(x+w,y+h),(x+w*.35,y+h*.56-6)],tint(c,.86))
        line([(x+.19*w,y+.32*h+3),(x+.42*w,y+.65*h+3),(x+.84*w,y+h+1)],tint(c,1.065),2.5)
    def cat(x,y,r):
        for k in (-1,1):
            poly([(x+k*r*.92,y),(x+k*r*.82,y-r),(x,y-r*.44)],milk)
            poly([(x+k*r*.76,y-.48*r),(x+k*r*.74,y-.81*r),(x+k*r*.44,y-.54*r)],'#e69786')
        d.ellipse(points([(x-r,y-r*.64),(x+r,y+r*.78)]),milk)
        for k in (-1,1):
            arc(x+k*r*.4,y+.11*r,.14*r,190,350,navy,2.3)
            disc(x+k*r*.68,y+.28*r,.11*r,'#f69d94')
            arc(x+k*r*.095,y+.26*r,.1*r,0,180,navy,1.4)
        disc(x,y+.2*r,.08*r,red)
    def badge(x,y,r):
        disc(x,y,r,navy)
        arc(x,y,r-2,0,360,milk,1.3)
        for i in range(3):
            line([(x-r*.64,y+(i-1)*r*.24),(x,y+(i-1)*r*.24),(x+r*.6-i*r*.15,y+(i-2)*r*.24)],gold if i==0 else milk,2.3)
    def record(x,y,r):
        disc(x,y,r,'#201931')
        for i in range(5):
            for a in [17,197]:arc(x,y,r*(.49+i*.1),a,a+61,'#9387b8',r*.034)
        disc(x,y,r*.39,trim)
        arc(x,y,r*.32,0,360,'#e68a40',2)
        disc(x,y,r*.083,navy)
    def waves(y,c):
        for x in range(0,1580,64):
            for r in (12,19,26,32):arc(x,y,r,180,360,c,2.5)
    def check(y0,y1,step):
        for x in range(0,1536,step):
            box(x,y0,x+10,y1,tint(low,.81))
            line([(x+14,y0),(x+14,y1)],tint(low,1.45),2)
            line([(x+step*.56,y0),(x+step*.56,y1)],tint(low,1.27))
        for y in range(y0,y1,57):
            box(0,y,1535,y+7,tint(low,.71))
            line([(0,y+10),(1535,y+10)],tint(low,1.56),1.5)
    end=325+285*(b.waist-b.hem)/(b.neck-b.waist)
    if s=='hanabi':
        for i in range(21):
            for j in range(5):spark(38+i*74,44+j*99+i%2*34,24 if j%2 else 15,[trim,'#91cddd',milk][(i+j)%3])
    if s=='knit':
        for x in range(1,1536,21):
            for k in [-1,1]:
                line([(x+k*8,y) for y in (0,504)],tint(top,.81),2)
                for y in range(4,498,19):
                    line([(x-k*4,y),(x+k*4,y+9),(x-k*4,y+19)],tint(top,.82),4)
                    line([(x-k*4,y-1),(x+k*4,y+8),(x-k*4,y+18)],tint(top,1.14),2)
    if s in ('linen','books','tea','sleep','cedar'):
        for y in range(9,503,7):
            for x in range(y%33,1536,53):
                line([(x,y),(x+12+y%19,y)],tint(top,.95),1.5)
    for center in (384,1152):
        for k in [-1,1]:
            if s in ('track','beats','relay'):
                c=trim if s!='relay' else accent
                poly([(center+k*x,y) for x,y in [(67,0),(373,0),(373,86),(162,86),(104,124)]],c)
                line([(center+k*x,y) for x,y in [(105,135),(164,97),(369,97)]],milk,5)
                stitch(center+k*110,141,center+k*168,103,tint(top,.65))
            for y,w,h in [(128,61,44),(146,38,25),(end-79,93,-18),(end-64,53,-6)]:
                fold(center+142*k,y,-w*k,h,top)
            for i in range(3):
                fold(center+(256+i*8)*k,145-i*5,k*(13+i*3),-47,top)
            stitch(center+131*k,171,center+139*k,end-22,tint(top,.76))
        stitch(center-180,end-44,center+180,end-44,tint(top,.71))
        if s=='knit':
            for j in range(-5,6):
                x=center+j*26
                line([(x-13,180),(x,162),(x+13,180),(x,198),(x-13,180)],milk,4)
                disc(x,180,3,milk)
        if s=='relay':
            box(center-68,177,center+68,278,navy)
            box(center-65,180,center+65,275,milk)
            box(center-62,183,center+62,197,accent)
            for x in range(center-54,center+56,10):line([(x,193),(x+5,187)],trim,3)
            line([(center-44,222),(center-25,210),(center-25,260)],navy,13)
            line([(center+4,214),(center+44,214),(center+19,261)],navy,13)
            stitch(center-57,269,center+57,269,navy)
        if s=='sleep':
            for x in range(center-315,center+336,43):
                for y in range(72,478,44):
                    u=x+11*((y//44)%2)
                    disc(u,y,4,milk)
                    disc(u+2,y-2,3,top)
    if name=='shibu':badge(451,149,20)
    if s=='weekend':
        disc(384,214,61,trim)
        for y in range(216,276,11):line([(319,y),(449,y)],top,5)
        line([(305,243),(368,207),(402,235),(429,219),(460,240)],navy,9)
        line([(310,255),(368,219),(401,247)],milk,3)
    if s=='oven':
        box(303,147,465,322,low)
        for x in [308,459]:stitch(x,154,x,314,milk)
        line([(306,159),(462,159)],milk,2)
        cat(384,218,39)
        for x in (353,415):berry(x,263,9)
    if s in ('vinyl','beats'):
        record(384 if s=='vinyl' else 313,201 if s=='vinyl' else 174,68 if s=='vinyl' else 32)
        if s=='vinyl':
            for i in range(19):
                h=4+11*abs(sin(i*.8))
                line([(312+i*8,297-h),(312+i*8,297+h)],trim,4)
    if s in ('tea','hanabi'):
        box(203,260,565,414,accent)
        box(969,260,1335,414,accent)
        if s=='tea':
            for x in range(0,1520,24):
                for y in range(262,386,24):
                    stitch(x,y,x+24,y+24,milk,8)
                    stitch(x+24,y,x,y+24,milk,8)
    if s in ('rose','linen','plum','books','cedar','river','summer','sleep','track','beats'):
        box(370,95,398,494,tint(top,.82))
        box(373,95,395,494,tint(top,1.08))
        for x in (375,393):stitch(x,108,x,486,tint(top,.63))
        if s in ('track','beats'):
            box(380,97,388,485,navy)
            for y in range(99,480,5):line([(381,y),(386,y+1)],milk,2)
        if s in ('sleep','river','cedar','linen'):
            line([(425,196),(426,254),(460,265),(495,254),(496,196)],tint(top,.64),3)
            stitch(431,204,431,251,tint(top,.72))
            if s=='sleep':
                disc(459,233,14,milk)
                disc(465,228,12,top)
            if s=='linen':
                box(440,155,456,195,gold)
                for y in range(159,194,5):line([(440,y),(450 if y%10==4 else 446,y)],navy,1.5)
            if s=='river':arc(461,233,21,20,160,low,3)
        if s in ('rose','linen','plum'):rose(311,177,18)
        if s=='summer':
            for x in (320,448):
                for y in (158,227,294):berry(x,y,15)
    box(0,512,1536,1150,low)
    if s in SKIRTS:
        if s in ('knit','plum','books'):check(520,1144,84)
        if s in ('linen','rose'):
            for x in range(48,1540,84):
                line([(x-43,1070),(x,1052),(x+40,1070)],'#b1bb80',3)
                rose(x,1049,21)
            if s=='rose':
                for x in (714,822):
                    stitch(x,579,x,1086,tint(low,1.68))
                    for y in range(611,974,73):
                        disc(x,y,10,tint(low,.53))
                        disc(x,y-2,8,trim)
                        arc(x,y-2,6,195,334,milk,2)
                for x in [552,984]:
                    box(x-62,689,x+62,713,tint(low,.65))
                    stitch(x-55,698,x+55,698,trim)
        if s=='river':
            for j in range(4):waves(1091-j*21,accent if j%2 else '#85adbe')
            for i in range(15):
                x=58+i*103
                line([(x-24,979),(x,989),(x+27,966)],milk,4)
                line([(x,989),(x+4,974),(x+27,966)],accent,3)
        if s in ('summer','hanabi'):
            for j in range(6):
                for i in range(14):
                    x,y=42+108*i+49*(j%2),616+84*j
                    if s=='summer':berry(x,y,15 if j%2 else 19)
                    else:spark(x,y,35 if j>2 else 19,['#a0d7ea',milk,trim][(i+j)%3])
        if s=='oven':
            for x in (504,1032):
                line([(x,557),(x,1121)],milk,4)
                stitch(x,560,x,1110,low)
            box(644,676,892,818,tint(low,.66))
            box(648,676,888,811,tint(low,1.1))
            for x in [654,882]:stitch(x,682,x,804,milk)
            for y in [687,804]:stitch(654,y,882,y,milk)
            line([(648,697),(888,697)],milk,3)
            for i in [-1,0,1]:berry(768+i*64,747,22)
        for i in range(SKIRTS[s][2]):
            x=12+(i+.5)*1512/SKIRTS[s][2]
            fold(x,576,14,93,low)
        box(0,515,1536,571,trim if s in ('summer','linen','hanabi') else tint(low,.69))
        for y in (544,565):stitch(0,y,1536,y,tint(low,1.35))
        for y,w,c in [(1097,4,tint(low,.64)),(1108,8,accent),(1125,3,tint(low,.66))]:
            line([(0,y),(1536,y)],c,w)
        stitch(0,1119,1536,1119,milk)
    else:
        for center in (384,1152):
            for k in (-1,1):
                if s in ('track','relay','weekend'):
                    x=center+k*247
                    box(x-20,515,x+20,1142,trim)
                    line([(x-k*26,515),(x-k*26,1140)],accent,6)
                x=center+k*145
                if s in ('vinyl','tea','weekend','cedar'):
                    y=676 if center==384 else 614
                    box(x-56,y,x+56,y+109,tint(low,.69))
                    box(x-52,y,x+52,y+105,tint(low,1.1))
                    for a in [-47,47]:stitch(x+a,y+13,x+a,y+100,tint(low,1.6))
                    box(x-55,y,x+55,y+23,tint(low,.8))
                    stitch(x-51,y+17,x+51,y+17,trim)
                    disc(x,y+10,5,trim)
                for y,w,h in [(649,98,25),(857,92,19),(876,58,-9),(1064,74,-13)]:
                    fold(x-62*k,y,w*k,h,low)
                stitch(x+57*k,608,x+65*k,1125,tint(low,1.37))
                if s=='tea':
                    for y in range(921,1020,27):
                        for a in range(-51,49,25):
                            stitch(x+a,y,x+a+25,y+27,accent)
                            stitch(x+a+25,y,x+a,y+27,milk)
    for i,c in enumerate([skin,top,low,trim,accent,milk,'#31283c']):
        box(128*i,1152,128*i+126,1279,c)
    box(900,1152,1536,1279,shoe if s!='sleep' else top)
    box(900,1249,1536,1279,milk if s in ('relay','track','weekend','vinyl','beats','sleep') else tint(shoe,.57))
    box(900,1252,1536,1256,tint(shoe,.74))
    stitch(902,1245,1533,1245,milk)
    box(900,1161,1536,1176,tint(shoe,.72) if s!='sleep' else milk)
    if s in ('relay','track','weekend','vinyl','beats','linen','rose','summer','knit'):
        box(1162,1178,1270,1224,tint(shoe,.79))
        for k in [-1,1]:
            line([(1216+k*x,y) for x,y in [(91,1226),(152,1197),(219,1221)]],trim,7)
            for y in range(1183,1221,11):
                disc(1216+k*45,y,6,navy)
                line([(1216+k*45,y),(1216-k*45,y+9)],milk,3)
    elif s=='hanabi':
        line([(1067,1190),(1216,1236),(1365,1190)],trim,12)
        line([(1067,1190),(1216,1236),(1365,1190)],red,6)
    elif s=='oven':
        box(1060,1194,1372,1208,tint(shoe,.65))
        for x in (1094,1338):disc(x,1200,6,gold)
    elif s!='sleep':
        box(1118,1199,1314,1216,tint(shoe,.64))
        box(1189,1203,1243,1211,tint(shoe,1.4))
    return im
