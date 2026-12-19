# Rigid bodies, per-pose transforms, clearance + interference sweep -> JSON for the web page
import math, json, base64, itertools, time, numpy as np
import cadquery as cq
from cadquery import exporters
from OCP.BRepExtrema import BRepExtrema_DistShapeShape
from assy2 import *

ps=poses(2000); N=200; idx=[round(2000*k/N) for k in range(N+1)]
lib=library(DRILL_D,DRILL_D)
pl=plate(DRILL_D)
for g in ps[::40]:
    s,_,_=wheel_solid(lib,g,grow=0.6)
    for m in (s,s.mirror('YZ')):
        for dy in (-Y_PIN,Y_PIN+PLATE_T): pl=pl.cut(m.translate(V(0,dy,0)))
FR=frame(lib,pl)

BODY_OF={'crank':['crank_aft','crank_fore','pin_H'],
         'oleo':['oleo_cap','oleo_foot','oleo_tube'],
         'bracket':['bracket','wheel','axle','pin_P','pin_Q_aft','pin_Q_fore','sp_Q_aft','sp_Q_fore'],
         'yoke4':['y4_aft','y4_fore'],'yoke3':['y3_aft','y3_fore']}
FIXED_LEG=['sp_A_aft','sp_A_fore','sp_D4_aft','sp_D4_fore','pin_D4_aft','pin_D4_fore','pin_D3_aft','pin_D3_fore']
REF={'crank':('A','H'),'oleo':('H','P'),'bracket':('P','Q'),'yoke4':('D4','P'),'yoke3':('D3','Q')}
LABEL={'crank_aft':'crank 6 link (aft)','crank_fore':'crank 6 link (fore)','oleo_cap':'oleo cap','oleo_foot':'oleo foot','oleo_tube':'oleo tube 5',
 'bracket':'axle bracket 2','wheel':'wheel','y4_aft':'yoke 4 link (aft)','y4_fore':'yoke 4 link (fore)','y3_aft':'yoke 3 link (aft)','y3_fore':'yoke 3 link (fore)',
 'plate_aft':'pivot plate 9 (aft)','plate_fore':'pivot plate 8 (fore)'}
def pts(g): return dict(A=w(A),D4=w(D4),D3=w(D3),H=w(g['H']),P=w(g['P']),Q=w(g['Q']))
def tf(g,body):
    a,b=REF[body]; p=pts(g); pa,pb=p[a],p[b]
    return pa, math.atan2(pb[1]-pa[1],pb[0]-pa[0])
g0=ps[0]; L0=leg(lib,g0,1)

# ---- meshes: each body in its own frame (origin at its first reference point, angle removed)
def mesh(shape):
    vs,ts=shape.tessellate(0.02,0.25)
    return np.array([[v.x,v.y,v.z] for v in vs],np.float32), np.array(ts,np.uint32)
def to_local(shape,body):
    o,ang=tf(g0,body)
    return shape.translate(V(-o[0],0,-o[1])).rotate(V(0,0,0),V(0,1,0),math.degrees(ang))
def b64(a): return base64.b64encode(a.tobytes()).decode()
out={'bodies':{},'fixed':{},'N':N}
KIND=lambda n:'wheel' if n=='wheel' else ('metal' if any(t in n for t in ('pin','sp_','tube','axle','shaft')) else 'part')
for body,names in BODY_OF.items():
    out['bodies'][body]=[]
    for n in names:
        v,t=mesh(to_local(L0[n],body))
        out['bodies'][body].append(dict(name=n,label=LABEL.get(n,n),kind=KIND(n),v=b64(v),t=b64(t)))
for n in FIXED_LEG:
    v,t=mesh(L0[n]); out['fixed'][n]=dict(label=n,kind='metal',v=b64(v),t=b64(t),leg=True)
for n,s in FR.items():
    v,t=mesh(s); out['fixed'][n]=dict(label=LABEL.get(n,n),kind='plate' if 'plate' in n else 'metal',v=b64(v),t=b64(t),leg=False)

# ---- per-pose transforms (right leg; left is the mirror image)
out['poses']=[]
for i in idx:
    g=ps[i]; d={}
    for body in BODY_OF:
        o,ang=tf(g,body); d[body]=[round(o[0],4),round(o[1],4),round(ang,6)]
    d['crank_deg']=round(math.degrees(g['th']-th0),2)
    out['poses'].append(d)

# ---- clearance + interference sweep
CLEAR_SET=['crank_aft','crank_fore','oleo_cap','oleo_foot','oleo_tube','bracket','wheel','y4_aft','y4_fore','y3_aft','y3_fore']
def body_of(n):
    for b,ns in BODY_OF.items():
        if n in ns: return b
    return 'fixed'
def dist(a,b):
    e=BRepExtrema_DistShapeShape(a.wrapped,b.wrapped); e.Perform(); return e.Value()
ADJ={frozenset(p) for p in (('crank','oleo'),('oleo','bracket'),('bracket','yoke4'),('oleo','yoke4'),('bracket','yoke3'))}
res=[]; t0=time.time(); pairmin={}
for k,i in enumerate(idx):
    g=ps[i]; R=leg(lib,g,1); Lg=leg(lib,g,-1)
    S={('R',n):R[n] for n in CLEAR_SET}; S.update({('L',n):Lg[n] for n in CLEAR_SET})
    S.update({('F','plate_aft'):FR['plate_aft'],('F','plate_fore'):FR['plate_fore']})
    ALL={('R',n):v for n,v in R.items()}; ALL.update({('L',n):v for n,v in Lg.items()}); ALL.update({('F',n):v for n,v in FR.items()})
    bb={kk:v.BoundingBox() for kk,v in ALL.items()}
    # interference: every solid pair (pins, spacers included)
    inter=[]
    for a,b in itertools.combinations(ALL,2):
        A_,B_=bb[a],bb[b]
        if A_.xmax<B_.xmin or B_.xmax<A_.xmin or A_.ymax<B_.ymin or B_.ymax<A_.ymin or A_.zmax<B_.zmin or B_.zmax<A_.zmin: continue
        if {a[1],b[1]}=={'wheel','axle'}: continue          # axle in the hub bore (modelled with 0.03 mm radial clearance)
        vol=ALL[a].intersect(ALL[b]).Volume()
        if vol>0.002: inter.append([f'{a[0]}.{a[1]}',f'{b[0]}.{b[1]}',round(vol,4)])
    # clearance: printed parts, tubes, wheel, plates; pairs on different bodies (parts that only share a pin still count)
    best=(1e9,None,None); best2=(1e9,None,None)
    for a,b in itertools.combinations(S,2):
        if a[0]==b[0] and a[0]!='F' and body_of(a[1])==body_of(b[1]): continue
        A_,B_=bb[a],bb[b]; m=3.0
        if A_.xmax+m<B_.xmin or B_.xmax+m<A_.xmin or A_.ymax+m<B_.ymin or B_.ymax+m<A_.ymin or A_.zmax+m<B_.zmin or B_.zmax+m<A_.zmin: continue
        dd=dist(S[a],S[b]); key=tuple(sorted([f'{a[0]}.{a[1]}',f'{b[0]}.{b[1]}']))
        if dd<pairmin.get(key,(1e9,))[0]: pairmin[key]=(dd,k)
        if dd<best[0]: best=(dd,f'{a[0]}.{a[1]}',f'{b[0]}.{b[1]}')
        ba=body_of(a[1]) if a[0]!='F' else 'frame'; bb_=body_of(b[1]) if b[0]!='F' else 'frame'
        share = a[0]==b[0] and frozenset((ba,bb_)) in ADJ or (('F' in (a[0],b[0])) and ({ba,bb_}-{'frame'}) <= {'crank','yoke4','yoke3'})
        if not share and dd<best2[0]: best2=(dd,f'{a[0]}.{a[1]}',f'{b[0]}.{b[1]}')
    res.append(dict(k=k,minclr=round(best[0],4),a=best[1],b=best[2],free=round(best2[0],4),fa=best2[1],fb=best2[2],inter=inter))
    if k%20==0: print(k, round(best[0],3), best[1], best[2], '| free', round(best2[0],3), best2[1], best2[2], len(inter), '%.0fs'%(time.time()-t0), flush=True)
out['sweep']=res
out['pairs']=sorted([[a,b,round(d,4),k] for (a,b),(d,k) in pairmin.items()],key=lambda r:r[2])[:25]
out['labels']=LABEL
out['dims']=dict(K=K,Y_L1=Y_L1,Y_L2=Y_L2,Y_L3=Y_L3,Y_PIN=Y_PIN,TL=TL,CLR=CLR)
json.dump(out,open('anim_data.json','w'))
import os; print('json MB', os.path.getsize('anim_data.json')/1e6, 'time %.0fs'%(time.time()-t0))
