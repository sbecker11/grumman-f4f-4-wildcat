# Overlap/clearance sweep over a range of poses (same tests as sweep2.py), so the sweep can run in parallel chunks.
# python3 sweep_chunk.py K0 K1  -> sweep_parts/k0_k1.json ; then python3 sweep_merge.py
import sys, json, itertools, time, os
from sweep2_lib import *
from OCP.BRepExtrema import BRepExtrema_DistShapeShape
CLR=['crank','pin_H','oleo_cap','oleo_foot','oleo_tube','bracket','wheel','y4_aft','y4_fore','y3_aft','y3_fore','gusset_aft','gusset_fore','flap','rung_1','rung_2']
def body_of(n):
    for b,ns in BODY_OF.items():
        if n in ns: return b
def dist(x,y):
    e=BRepExtrema_DistShapeShape(x.wrapped,y.wrapped); e.Perform(); return e.Value()
k0,k1=int(sys.argv[1]),min(int(sys.argv[2]),N+1)
res=[]; pairmin={}
for k in range(k0,k1):
    g=POSES[k]; R_=leg(lib,g,1); Lg=leg(lib,g,-1)
    ALL={('R',n):v for n,v in R_.items()}; ALL.update({('L',n):v for n,v in Lg.items()}); ALL.update({('F',n):v for n,v in FR.items()}); LK=AM.link(g['th']-th0); ALL.update({('F',n):v for n,v in LK.items()})
    ALL={kk:(v if kk[0]=='F' and kk[1].startswith('plate') else AM.tilt(v)) for kk,v in ALL.items()}   # gear, keel web and sheave shafts lean with the raked swing plane; the bulkhead stays
    bb={kk:v.BoundingBox() for kk,v in ALL.items()}
    inter=[]
    for x,y in itertools.combinations(ALL,2):
        A_,B_=bb[x],bb[y]
        if A_.xmax<B_.xmin or B_.xmax<A_.xmin or A_.ymax<B_.ymin or B_.ymax<A_.ymin or A_.zmax<B_.zmin or B_.zmax<A_.zmin: continue
        if {x[1],y[1]}=={'wheel','axle'} or 'pin_A' in (x[1],y[1]) and 'F' in (x[0],y[0]) and 'shaft_A' in x[1]+y[1]: continue   # pin A goes through its own shaft
        vol=ALL[x].intersect(ALL[y]).Volume()
        if vol>0.002: inter.append([f'{x[0]}.{x[1]}',f'{y[0]}.{y[1]}',round(vol,4)])
    for x in LK:                                                                            # the gears and slider against everything they do not touch by design
        for y in ALL:
            if y[1] in LK or 'guide' in y[1] or 'shaft_A' in y[1] or 'washer' in y[1]: continue
            A_,B_=bb[('F',x)],bb[y]; m=1.5
            if A_.xmax+m<B_.xmin or B_.xmax+m<A_.xmin or A_.ymax+m<B_.ymin or B_.ymax+m<A_.ymin or A_.zmax+m<B_.zmin or B_.zmax+m<A_.zmin: continue
            dd=dist(ALL[('F',x)],ALL[y]); key='link:'+x+'|'+y[0]+'.'+y[1]
            if dd<pairmin.get(key,(1e9,))[0]: pairmin[key]=(dd,k)
    S={kk:v for kk,v in ALL.items() if kk[1] in CLR or kk[0]=='F' and ('plate' in kk[1] or 'keel' in kk[1] or 'spine' in kk[1] or 'truss' in kk[1])}
    best=(1e9,None,None); best2=(1e9,None,None)
    for x,y in itertools.combinations(S,2):
        if x[0]==y[0] and {x[1],y[1]} in ({'pin_H','oleo_cap'},{'crank','oleo_cap'}): continue   # hinge; and the square ends butt when parked
        if x[0]==y[0] and {x[1],y[1]}=={'pin_H','oleo_cap'}: continue        # pin H runs in the cap's hole by design
        if x[0]==y[0] and x[0]!='F' and body_of(x[1])==body_of(y[1]): continue
        if x[0]==y[0] and {body_of(x[1]),body_of(y[1])} in ({'bracket','yoke3'},{'oleo','ofoot'}): continue
        if 'F' in (x[0],y[0]) and ({body_of(x[1]) if x[0]!='F' else 'frame', body_of(y[1]) if y[0]!='F' else 'frame'}-{'frame'})<={'yoke4'}: continue
        A_,B_=bb[x],bb[y]; m=3
        if A_.xmax+m<B_.xmin or B_.xmax+m<A_.xmin or A_.ymax+m<B_.ymin or B_.ymax+m<A_.ymin or A_.zmax+m<B_.zmin or B_.zmax+m<A_.zmin: continue
        dd=dist(S[x],S[y]); key='|'.join(sorted([f'{x[0]}.{x[1]}',f'{y[0]}.{y[1]}']))
        if dd<pairmin.get(key,(1e9,))[0]: pairmin[key]=(dd,k)
        if dd<best[0]: best=(dd,f'{x[0]}.{x[1]}',f'{y[0]}.{y[1]}')
        bx='frame' if x[0]=='F' else body_of(x[1]); by='frame' if y[0]=='F' else body_of(y[1])
        share=(x[0]==y[0] and frozenset((bx,by)) in ADJ) or ('frame' in (bx,by) and ({bx,by}-{'frame'})<={'yoke4','yoke3'})
        if not share and dd<best2[0]: best2=(dd,f'{x[0]}.{x[1]}',f'{y[0]}.{y[1]}')
    res.append(dict(k=k,minclr=round(best[0],4),a=best[1],b=best[2],free=round(best2[0],4),fa=best2[1],fb=best2[2],inter=inter))
os.makedirs('sweep_parts',exist_ok=True)
json.dump(dict(res=res,pairmin=pairmin),open(f'sweep_parts/{k0:03d}_{k1:03d}.json','w'))
print(k0,k1,'worst inter',[r['inter'] for r in res if r['inter']][:2],'min free',min(r['free'] for r in res))
