"""Details in pattern millimetres, fitted to both position and skinning of the cut."""
import numpy as np
from .mesh import Piece, tube, join, unit

SIZE = np.array([1536,1280])


def solid(p,i):
    p.uv[:] = [64+128*i,1220]/SIZE
    return p


def upper_uv(b,pos,rear=False):
    x,y,z = pos.T
    u = np.interp(x,[-.62,-.155,.155,.62],[-379,-209,209,379])
    return np.c_[1152+u if rear else 384-u,np.clip(40+285*(b.neck-y)/(b.neck-b.waist),5,501)]/SIZE


def edge(p,depth):
    # Turn the edge under. Duplicate only the rim vertices.
    parts=[p]
    for ring in p.rims():
        q=p.take(ring,np.empty((0,3),int))
        n=len(ring)
        i=np.arange(n)
        j=np.roll(i,-1)
        wall=q.take(np.tile(i,2),np.vstack([np.c_[j,i,i+n],np.c_[j,i+n,j+n]]))
        wall.pos[n:,2]+=depth
        wall.nor=None
        parts.append(wall)
    return join(*parts)


def welt(p,axis,limit,width,color,rise=.005):
    # A separate turned cuff with a rolled edge at each end.
    d=np.abs(p.pos[:,axis])-limit
    q=p.cut(width-d)
    n=q.normals()
    n[:,axis]=0
    n=unit(n)
    q.pos+=n*rise
    parts=[solid(q,color) if color is not None else q]
    for r in q.rims():
        pts=q.pos[r]
        if np.ptp(pts[:,axis])>.01:continue
        parts.append(solid(tube([pts,pts-n[r]*(rise+.003)],[q.wt[r]]*2,0,np.arange(len(r)),[0,1]),color if color is not None else 2))
    return join(*parts)


class Facing:
    def __init__(self,b,cloth,rear=False):
        self.b,self.rear=b,rear
        self.direction=1 if rear else -1
        self.src=cloth
        t=cloth.tri
        pts=cloth.pos[t]
        self.t=t[(np.abs(pts[:,:,0]).min(1)<.143)&(pts[:,:,2].mean(1)*self.direction>-.057)]
        xy=cloth.pos[self.t,:2]
        self.origin=xy[:,0]
        self.ab=xy[:,1]-self.origin
        self.ac=xy[:,2]-self.origin
        self.det=self.ab[:,0]*self.ac[:,1]-self.ab[:,1]*self.ac[:,0]
        self.det[np.abs(self.det)<1e-11]=1e-11
        self.parts=[]

    def fit(self,x,y):
        b=self.b
        target=np.c_[x*.001,b.neck-y*(b.neck-b.waist)/250]
        out=[]
        for group in np.array_split(target,1+len(target)//64):
            dx,dy=(group[:,None]-self.origin).transpose(2,0,1)
            u=(dx*self.ac[:,1]-dy*self.ac[:,0])/self.det
            v=(dy*self.ab[:,0]-dx*self.ab[:,1])/self.det
            w=1-u-v
            score=np.minimum(np.minimum(u,v),w)
            k=np.maximum(0,score*-100)
            z=self.src.pos[self.t,2]
            pick=(self.direction*(z[:,0]*w+z[:,1]*u+z[:,2]*v)-k).argmax(1)
            at=(np.arange(len(group)),pick)
            weights=np.maximum(0,np.c_[w[at],u[at],v[at]])
            weights/=weights.sum(1)[:,None]
            out.append((self.t[pick],weights))
        ix,wt=map(np.concatenate,zip(*out))
        blend=lambda arr:np.einsum('ij,ijk->ik',wt,arr[ix])
        return blend(self.src.pos),blend(self.src.wt)

    def panel(self,rows,color,lift=4,bulge=1,columns=6):
        # Each station is (left x, right x, left y, optional right y).
        stations=[]
        for row in rows:
            r=np.array([*row[:3],row[-1]])
            if stations:
                old=stations[-1]
                stations.extend(np.linspace(old,r,max(2,1+int(np.max(abs(r-old))/11)))[1:])
            else:stations.append(r)
        l,r,a,c=np.array(stations).T
        f=np.linspace(0,1,columns)
        x=l[:,None]+(r-l)[:,None]*f
        y=a[:,None]+(c-a)[:,None]*f
        pos,wt=self.fit(x.ravel(),y.ravel())
        pos[:,2]+=self.direction*.001*(lift+np.tile(bulge*4*f*(1-f),len(l)))
        p=tube(pos.reshape(*x.shape,3),wt.reshape(*x.shape,-1),0,f,np.arange(len(l)),False,flip=(l.mean()>r.mean())!=self.rear)
        if color is None:p.uv[:]=upper_uv(self.b,p.pos,self.rear)
        else:solid(p,color)
        self.parts.append(edge(p,-self.direction*.001*(lift+1)))

    def stud(self,x,y,r,c,base=6):
        pos,wt=self.fit(np.array([x]),np.array([y]))
        a=np.arange(12)*np.pi/6
        rows=[pos+.001*np.c_[r*f*np.cos(a),r*f*np.sin(a),0*a+self.direction*(base+h)] for f,h in [(1,-3),(1,2),(.76,3.5),(.01,3.6)]]
        p=tube(rows,np.broadcast_to(wt,(4,12,wt.size)),0,a,np.arange(4),flip=not self.rear)
        solid(p,c)
        p.uv[p.s==0]=[832,1220]/SIZE
        self.parts.append(p)

    def bow(self,y,w,c,base=10):
        for k in (-1,1):
            self.panel([(3*k,w*k,y-6,y-22),(4*k,(w+2)*k,y+6,y+16),(6*k,(w-7)*k,y+7,y+19)],c,base,9)
            self.panel([(2*k,16*k,y),(14*k,31*k,y+49,y+42)],c,base-3,3)
        self.panel([(-9,9,y-10),(-8,8,y+10)],3 if c!=3 else 4,base+8,3)


def fittings(b,p,s):
    f=Facing(b,p)
    back=Facing(b,p,True)
    end=min(239,(b.neck-b.hem)*250/(b.neck-b.waist)-4) if s in ('rose','books','river','summer','linen','plum') else (b.neck-b.hem)*250/(b.neck-b.waist)-4
    coat=s in ('rose','cedar','plum')
    zipup=s in ('track','beats')
    if s in ('tea','hanabi'):
        # Wearer's right lapel lies under the left one.
        for k,depth in [(1,5),(-1,11)]:
            for w,c,h in [(17,5,0),(13,4,1),(9,1,2)]:
                f.panel([((x-w)*k,(x+w)*k,y) for x,y in [(48,28),(31,66),(0,108),(-60,198)]],c,depth+h,1,4)
    elif s=='oven':
        for k in (-1,1):
            f.panel([(k*42,k*62,27),(k*41,k*61,119)],2,5)
            back.panel([(k*42,k*62,27),(-k*78,-k*55,260)],2,5+k*2)
        f.panel([(-61,61,94),(-61,61,138),(-74,74,267)],None,8,4,13)
        for k in (-1,1):f.stud(k*51,106,5,3,11)
        back.bow(253,49,2,22)
        f.bow(48,33,3)
    elif s not in ('relay','weekend','vinyl','knit'):
        f.panel([(-10,10,54),(-10,10,end)],None,4,2,4)
        if zipup:
            f.panel([(-6,6,50),(-6,6,73)],5,8,2)
            f.panel([(-4,4,63),(-5,5,92)],3,12)
            f.stud(0,88,2.6,6,14)
        else:
            for i,y in enumerate(np.arange(138 if coat else 103,end-10,43)):
                for x in ([-27,27] if coat else [0]):
                    f.stud(x,y,6 if coat else 4.6,[3,5,4][i%3] if s=='rose' else 3 if coat else 5,6 if coat else 9)
            for k in (-1,1):
                if coat:
                    f.panel([(k*4,k*50,57,29),(k*8,k*72,86,66),(k*10,k*52,93,73),(k*12,k*63,100,84),(k*14,k*16,153)],4,7,4)
                else:
                    f.panel([(k*3,k*45,56,27),(k*12,k*68,71,53),(k*32,k*38,91,94)],5 if s!='books' else 4,7,4)
            if s in ('plum','books','summer'):f.bow(64,32,4 if s!='summer' else 3,14)
            if s in ('sleep','river','cedar','linen'):
                f.panel([(-82,-31,136),(-82,-31,187),(-58,-55,197)],None,5,3)
                f.panel([(-83,-30,135),(-83,-30,146),(-58,-55,155)],4 if s!='sleep' else 5,10,1)
                f.stud(-56,150,3,3,13)
    if s in ('beats','vinyl'):
        for x,y,r,c in [(-65,117,10,3),(-73,136,7,5),(-55,141,6,4)]:
            f.stud(x,y,r,c,5)
            f.stud(x,y,r*.5,6,9)
    if s in ('track','beats','weekend','cedar'):
        for k in (-1,1):
            f.panel([(k*84,k*27,end-95,end-44),(k*86,k*31,end-85,end-34)],4 if s!='weekend' else 3,5)
    if s=='beats':
        for k in (-1,1):
            f.panel([(k*31,k*35,42),(k*23,k*27,126+12*k)],5,9,1,3)
            f.stud(k*25,126+12*k,4,3,10)
    return f.parts+back.parts
