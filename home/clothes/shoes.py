"""Shoes with separate sole, welt, vamp and ankle profiles."""
import numpy as np
from .details import SIZE
from .mesh import tube,join


def footwear(b,feet,s):
    pieces=[]
    high=s in ('vinyl','beats','linen','rose','summer','knit')
    runner=s in ('relay','track','weekend','beats','vinyl')
    sole=.032 if high or s=='oven' else .019 if s=='sleep' else .023
    a=np.linspace(-np.pi,np.pi,32,endpoint=False)
    for k,human in [(1,'rightFoot'),(-1,'leftFoot')]:
        pts=feet.pos[feet.pos[:,0]*k>0]
        front,back=pts[:,2].min()-.015,pts[:,2].max()+.009
        x,y,z=b.ankle
        height=y+(.056 if high else -.014 if s in ('sleep','hanabi','oven') else .004)
        width=.044 if runner or s in ('oven','sleep') else .041
        rows=[]
        profile=[(.03,0,0),(.94,0,0),(1,.005,0),(1,sole-.004,0),(.98,sole,0),
                 (.96,sole+.014,0),(.92,sole+.029,.07),(.88,sole+.037,.35),
                 (.89,height-.015,.90),(.93,height-.01,1),(.93,height,1),(.69,height,1),(.68,height-.015,1)]
        for f,h,t in profile:
            c=np.cos(a)
            fore=(1+c)*.5
            mid=(front+back)/2
            deep=(back-front)/2
            zz=(mid-deep*c*f)*(1-t)+(z+.001-.064*f*c)*t
            xx=k*(x+.015*fore*(1-t))+width*f*np.sin(a)*(1+.11*c)
            rows.append(np.c_[xx,0*a+h,zz])
        wt=np.zeros((len(rows),len(a),b.bones))
        wt[:,:,b.index[b.human[human]]]=1
        p=tube(rows,wt,0,a,[1275,1274,1270,1255,1249,1237,1228,1216,1185,1178,1165,1162,1160],flip=True)
        p.uv[:]=np.c_[1216+p.a*95,p.s]/SIZE
        pieces.append(p)
    return join(*pieces)
