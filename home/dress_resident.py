"""Run with python -I home/dress_resident.py VRM_DIRECTORY [model ...]."""
import json
from pathlib import Path
import struct
import sys
import numpy as np

HOME = Path(__file__).resolve().parent
sys.path.insert(0, str(HOME))
import pack_resident
from clothes.body import Body
from clothes.sew import make
from clothes.paint import paint
from clothes.styles import MODELS, STYLES


def build(b,name,style):
    out = HOME/'page'/'residents'/f'{name}.{style}'
    p,idx,w,net = make(b,style)
    blob = bytearray()

    def add(a):
        blob.extend(bytes(-len(blob)%4))
        at = len(blob)
        blob.extend(a.tobytes())
        return [at,int(a.size)]

    low = p.pos.min(0)
    span = float((p.pos.max(0)-low).max())
    weights = np.rint(w*255).astype(int)
    weights[:,0] += 255-weights.sum(1)
    assert len(p.pos)<65536 and weights.min()>=0 and np.isfinite(p.pos).all()
    part = dict(name='dress',n=len(p.pos),wide=2,moods={},
        pos=add(np.rint((p.pos-low)*65535/span).astype('<u2')),
        nor=add(np.rint(p.nor*127).astype('i1')),
        uv=add(np.rint(np.clip(p.uv,0,1)*65535).astype('<u2')),
        bone=add(idx.astype('<u2')),much=add(weights.astype('u1')),tri=add(p.tri.astype('<u2')))
    keep, start = [], 0
    for mat,count,k in b.parts:
        if 'Hair' in mat or ('Body' in mat and k in (2,3)):
            keep.append([start,count*3])
        start += count*3
    head = dict(parts=[part],keep=keep,cloth=net,low=low.tolist(),span=span)
    raw = json.dumps(head,separators=(',',':')).encode()
    raw += b' '*(-len(raw)%4)
    Path(str(out)+'.bin').write_bytes(struct.pack('<I',len(raw))+raw+blob)
    paint(b,name,style).save(str(out)+'.webp',quality=84,method=3)
    print(out.name,len(p.pos),len(blob),flush=True)


if __name__=='__main__':
    pack_resident.ROWS = 12
    for name in sys.argv[2:] or MODELS:
        body = Body(Path(sys.argv[1])/(MODELS[name]+'.vrm'))
        for style in STYLES[name]:
            build(body,name,style)
