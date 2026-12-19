import itertools,time,sys
from assy2 import *
lib=library(DRILL_D,DRILL_D); print('bracket',lib['bi'])
ps=poses(2000)
# plate cut-out: union of the wheel envelope (grown 0.6 mm) over the retraction, both legs
pl=plate(DRILL_D)
for g in ps[::40]:
    s,_,_=wheel_solid(lib,g,grow=0.6)
    for m in (s, s.mirror('YZ')):
        for dy in (-Y_PIN, Y_PIN+PLATE_T): pl=pl.cut(m.translate(V(0,dy,0)))
pl_raw=plate(DRILL_D)
print('plate vol raw %.0f cut %.0f'%(pl_raw.Volume(),pl.Volume()))
import pickle; 
fr=frame(lib,pl)
step=int(sys.argv[1]) if len(sys.argv)>1 else 100
hits={}; t0=time.time()
for i in range(0,2001,step):
    g=ps[i]; S={}
    S.update({'R.'+k:v for k,v in leg(lib,g,1).items()}); S.update({'L.'+k:v for k,v in leg(lib,g,-1).items()}); S.update(fr)
    bb={n:S[n].BoundingBox() for n in S}
    for a,b in itertools.combinations(S,2):
        A_,B_=bb[a],bb[b]
        if A_.xmax<B_.xmin or B_.xmax<A_.xmin or A_.ymax<B_.ymin or B_.ymax<A_.ymin or A_.zmax<B_.zmin or B_.zmax<A_.zmin: continue
        v=S[a].intersect(S[b]).Volume()
        if v>0.003: hits.setdefault((a,b),[]).append((i,round(v,3)))
print('time %.0fs'%(time.time()-t0))
for k,v in sorted(hits.items(),key=lambda kv:-max(x[1] for x in kv[1])):
    if k[0].startswith('L.') : continue
    print(k,v[:8])
