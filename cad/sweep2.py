# v2 sweep: loaded -> liftoff -> retraction. Rigid-body meshes, transforms, overlap + clearance -> anim_data2.json
import math, json, base64, itertools, time, numpy as np
from OCP.BRepExtrema import BRepExtrema_DistShapeShape
from assy2 import *
import assy2 as AM

NL,NR=30,200
ps=poses(2000)
POSES=[loaded(0.15*(1-j/NL)) for j in range(NL)]+[ps[round(2000*k/NR)] for k in range(NR+1)]
N=len(POSES)-1
lib=library(DRILL_D,DRILL_D)
pl=plate(DRILL_D)
for g in ps[::40]:
    s,_,_=wheel_solid(lib,g,grow=0.6)
    for m in (s,s.mirror('YZ')):
        for dy in (-Y_PIN,Y_PIN+PLATE_T): pl=pl.cut(m.translate(V(0,dy,0)))
FR=frame(lib,pl)
BODY_OF={'crank':['crank_aft','crank_fore','pin_H'],'oleo':['oleo_cap','oleo_tube','oleo_gland'],'ofoot':['oleo_foot','oleo_piston'],
         'bracket':['bracket','wheel','axle','pin_P','pin_Q_aft','pin_Q_fore'],'yoke4':['y4_aft','y4_fore'],'yoke3':['y3_aft','y3_fore']}
FIXED_LEG=['pin_D4_aft','pin_D4_fore','pin_D3_aft','pin_D3_fore']
REF={'crank':('A','H'),'oleo':('H','P'),'ofoot':('P','H'),'bracket':('P','Q'),'yoke4':('D4','P'),'yoke3':('D3','Q')}
ADJ={frozenset(p) for p in (('crank','oleo'),('oleo','ofoot'),('ofoot','bracket'),('ofoot','yoke4'),('bracket','yoke4'),('bracket','yoke3'),('oleo','bracket'),('oleo','yoke4'))}
LABEL={'crank_aft':'crank 6 link (aft)','crank_fore':'crank 6 link (fore)','oleo_cap':'oleo cap','oleo_foot':'oleo foot','oleo_tube':'oleo cylinder','oleo_piston':'oleo piston rod','oleo_gland':'oleo gland',
 'bracket':'axle bracket 2','wheel':'wheel','y4_aft':'yoke 4 link (aft)','y4_fore':'yoke 4 link (fore)','y3_aft':'yoke 3 link (aft)','y3_fore':'yoke 3 link (fore)',
 'plate_aft':'pivot plate 9 (aft)','plate_fore':'pivot plate 8 (fore)'}
def pts(g): return dict(A=w(A),D4=w(D4),D3=w(D3),H=w(g['H']),P=w(g['P']),Q=w(g['Q']))
def tf(g,b):
    a,c=REF[b]; p=pts(g); pa,pb=p[a],p[c]; return pa,math.atan2(pb[1]-pa[1],pb[0]-pa[0])
g0=POSES[0]; L0=leg(lib,g0,1)
def mesh(sh):
    vs,ts=sh.tessellate(0.02,0.25); return np.array([[v.x,v.y,v.z] for v in vs],np.float32),np.array(ts,np.uint32)
def to_local(sh,b,g=g0):
    o,ang=tf(g,b); return sh.translate(V(-o[0],0,-o[1])).rotate(V(0,0,0),V(0,1,0),math.degrees(ang))
b64=lambda a:base64.b64encode(a.tobytes()).decode()
KIND=lambda n:'wheel' if n=='wheel' else ('metal' if any(t in n for t in ('pin','tube','axle','shaft')) else 'part')
out={'bodies':{},'fixed':{},'N':N,'NL':NL}
for b,names in BODY_OF.items():
    out['bodies'][b]=[]
    for n in names:
        if n=='wheel': continue                      # drawn in the page (lathe with tread texture)
        v,t=mesh(to_local(L0[n],b)); out['bodies'][b].append(dict(name=n,label=LABEL.get(n,n),kind=KIND(n),v=b64(v),t=b64(t)))
for n in FIXED_LEG:
    v,t=mesh(L0[n]); out['fixed'][n]=dict(label=n,kind='metal',v=b64(v),t=b64(t),leg=True)
for n,s in FR.items():
    v,t=mesh(s); out['fixed'][n]=dict(label=LABEL.get(n,n),kind='plate' if 'plate' in n else 'metal',v=b64(v),t=b64(t),leg=False)
# wheel in the bracket frame: inner-face centre and axis
P0w=w(g0['P']); Q0w=w(g0['Q']); W0=w(g0['W'])
a=g0['ang']+math.pi/2; ad=(math.cos(a),-math.sin(a))
if (W0[0]-Q0w[0])*ad[0]+(W0[1]-Q0w[1])*ad[1]<0: ad=(-ad[0],-ad[1])
inner=AM.OUTER-AM.TIRE_W; c=(W0[0]+inner*ad[0],W0[1]+inner*ad[1])
o,ang=tf(g0,'bracket'); ca,sa=math.cos(ang),math.sin(ang)
def loc(px,pz):  # world (x,z) offset -> bracket frame (rotate by +ang about Y: x'=x c+z s, z'=-x s+z c)
    return (px*ca+pz*sa, -px*sa+pz*ca)
cl=loc(c[0]-o[0],c[1]-o[1]); dl=loc(*ad)
f,e=AM.FILLET,0.35
def arc(cx,cy,r,a0,a1,n=8): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
prof=arc(AM.RIM_R+e,e,e,180,270)+arc(AM.TIRE_R-f,f,f,270,360)+arc(AM.TIRE_R-f,AM.TIRE_W-f,f,0,90)+arc(AM.RIM_R+e,AM.TIRE_W-e,e,90,180)
out['wheel']=dict(c=[cl[0],0,cl[1]],d=[dl[0],0,dl[1]],profile=[[round(r,4),round(z,4)] for r,z in prof],rim=AM.RIM_R,hub=[AM.HUB_Z0,AM.HUB_Z1])
# per-pose transforms + oleo length
out['poses']=[]
for k,g in enumerate(POSES):
    d={b:[round(v,5) for v in (*tf(g,b)[0],tf(g,b)[1])] for b in BODY_OF}
    H,P=w(g['H']),w(g['P']); d['oleo_len']=round(math.hypot(H[0]-P[0],H[1]-P[1]),4)
    d['crank_deg']=round(math.degrees(g['th']-th0),2); d['load']=round(g.get('c',0)/0.15,3)
    out['poses'].append(d)
out['oleo_sh']=OLEO_SH
# ground: bottom of the fully loaded wheel; well: around the stowed tire
wl,_,_=wheel_solid(lib,POSES[0]); out['ground_z']=round(wl.BoundingBox().zmin,4)
gu=POSES[-1]; wu,Wcu,adu=wheel_solid(lib,gu)
out['stowed']=dict(center=[Wcu[0],0,Wcu[1]],axis=[adu[0],0,adu[1]])
# sweep
CLR=['crank_aft','crank_fore','oleo_cap','oleo_foot','oleo_tube','bracket','wheel','y4_aft','y4_fore','y3_aft','y3_fore']
def body_of(n):
    for b,ns in BODY_OF.items():
        if n in ns: return b
def dist(x,y):
    e=BRepExtrema_DistShapeShape(x.wrapped,y.wrapped); e.Perform(); return e.Value()
res=[]; pairmin={}; t0=time.time()
for k,g in enumerate(POSES):
    R=leg(lib,g,1); Lg=leg(lib,g,-1)
    ALL={('R',n):v for n,v in R.items()}; ALL.update({('L',n):v for n,v in Lg.items()}); ALL.update({('F',n):v for n,v in FR.items()})
    bb={kk:v.BoundingBox() for kk,v in ALL.items()}
    inter=[]
    for x,y in itertools.combinations(ALL,2):
        A_,B_=bb[x],bb[y]
        if A_.xmax<B_.xmin or B_.xmax<A_.xmin or A_.ymax<B_.ymin or B_.ymax<A_.ymin or A_.zmax<B_.zmin or B_.zmax<A_.zmin: continue
        if {x[1],y[1]}=={'wheel','axle'}: continue
        vol=ALL[x].intersect(ALL[y]).Volume()
        if vol>0.002: inter.append([f'{x[0]}.{x[1]}',f'{y[0]}.{y[1]}',round(vol,4)])
    S={kk:v for kk,v in ALL.items() if kk[1] in CLR or kk[0]=='F' and 'plate' in kk[1]}
    best=(1e9,None,None); best2=(1e9,None,None)
    for x,y in itertools.combinations(S,2):
        if x[0]==y[0] and x[0]!='F' and body_of(x[1])==body_of(y[1]): continue
        if x[0]==y[0] and {body_of(x[1]),body_of(y[1])} in ({'bracket','yoke3'},{'oleo','ofoot'}): continue   # Q boss is the thrust face for the yoke-3 links
        if 'F' in (x[0],y[0]) and ({body_of(x[1]) if x[0]!='F' else 'frame', body_of(y[1]) if y[0]!='F' else 'frame'}-{'frame'})<={'crank','yoke4'}: continue   # bearing bosses run on the plates by design
        A_,B_=bb[x],bb[y]; m=3
        if A_.xmax+m<B_.xmin or B_.xmax+m<A_.xmin or A_.ymax+m<B_.ymin or B_.ymax+m<A_.ymin or A_.zmax+m<B_.zmin or B_.zmax+m<A_.zmin: continue
        dd=dist(S[x],S[y]); key=tuple(sorted([f'{x[0]}.{x[1]}',f'{y[0]}.{y[1]}']))
        if dd<pairmin.get(key,(1e9,))[0]: pairmin[key]=(dd,k)
        if dd<best[0]: best=(dd,f'{x[0]}.{x[1]}',f'{y[0]}.{y[1]}')
        bx='frame' if x[0]=='F' else body_of(x[1]); by='frame' if y[0]=='F' else body_of(y[1])
        share=(x[0]==y[0] and frozenset((bx,by)) in ADJ) or ('frame' in (bx,by) and ({bx,by}-{'frame'})<={'crank','yoke4','yoke3'})
        if not share and dd<best2[0]: best2=(dd,f'{x[0]}.{x[1]}',f'{y[0]}.{y[1]}')
    res.append(dict(k=k,minclr=round(best[0],4),a=best[1],b=best[2],free=round(best2[0],4),fa=best2[1],fb=best2[2],inter=inter))
    if k%15==0: print(k,round(best[0],3),best[1],best[2],'| free',round(best2[0],3),best2[1],best2[2],'| inter',inter[:3],'%.0fs'%(time.time()-t0),flush=True)
out['sweep']=res
out['pairs']=sorted([[x,y,round(d,4),k] for (x,y),(d,k) in pairmin.items()],key=lambda r:r[2])[:40]
out['labels']=LABEL
json.dump(out,open('anim_data2.json','w')); print('done %.0fs'%(time.time()-t0))
