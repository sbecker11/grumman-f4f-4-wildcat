# v2 sweep: loaded -> liftoff -> retraction. Rigid-body meshes, transforms, overlap + clearance -> anim_data2.json
import math, json, base64, itertools, time, numpy as np
from OCP.BRepExtrema import BRepExtrema_DistShapeShape
from assy2 import *
import assy2 as AM

NL,NR=15,100
ps=poses(2000)
POSES=[loaded(0.15*(1-j/NL)) for j in range(NL)]+[ps[round(2000*k/NR)] for k in range(NR+1)]
N=len(POSES)-1
lib=library(DRILL_D,DRILL_D)
pl=plate(DRILL_D)
# (the round bulkhead sits aft of the wheel wells, so it needs no wheel notches)
FR=frame(lib,pl)
BODY_OF={'crank':['crank','pin_H','pin_A'],'oleo':['oleo_cap','oleo_tube'],'ofoot':['oleo_foot','oleo_piston'],
         'bracket':['bracket','wheel','axle','pin_J2','pin_Q_aft','pin_Q_fore'],'yoke4':['y4_aft','y4_fore','pin_P'],'yoke3':['y3_aft','y3_fore']}
FIXED_LEG=['pin_D4_aft','pin_D4_fore','pin_D3_aft','pin_D3_fore']
REF={'crank':('A','H'),'oleo':('H','P'),'ofoot':('P','H'),'bracket':('J2','Q'),'yoke4':('D4','P'),'yoke3':('D3','Q')}
ADJ={frozenset(p) for p in (('crank','oleo'),('oleo','ofoot'),('ofoot','bracket'),('ofoot','yoke4'),('bracket','yoke4'),('bracket','yoke3'),('oleo','bracket'),('oleo','yoke4'))}
LABEL={'crank':'driver rod (crank)','pin_A':'pin A (crank to shaft)','oleo_cap':'oleo cap','oleo_foot':'oleo foot','oleo_tube':'oleo cylinder','oleo_piston':'oleo piston rod','oleo_gland':'oleo gland',
 'bracket':'axle knuckle 2','wheel':'wheel','y4_aft':'upper frame (aft)','y4_fore':'upper frame (fore)','y3_aft':'lower tube (aft)','y3_fore':'lower tube (fore)',
 'plate_aft':'backplane (aft of the wells)','plate_shaft':'shaft plate (styrene, 3 layers)','plate_lock_down':'lock pin pads, gear down (styrene)','plate_lock_up':'lock pin pad, gear up (styrene)','shaft_washer_1':'right gear washer (styrene)','shaft_washer_-1':'left gear washer (styrene)','plate_fore':'pivot plate (fore)','keel_e7':'keel web E7'}
def pts(g): return dict(A=w(A),D4=w(D4),D3=w(D3),H=w(g['H']),P=w(g['P']),J2=w(g['J2']),Q=w(g['Q']))
def tf(g,b):
    a,c=REF[b]; p=pts(g); pa,pb=p[a],p[c]; return pa,math.atan2(pb[1]-pa[1],pb[0]-pa[0])
g0=POSES[0]; L0=leg(lib,g0,1)
def mesh(sh):
    vs,ts=sh.tessellate(0.02,0.25); return np.array([[v.x,v.y,v.z] for v in vs],np.float32),np.array(ts,np.uint32)
def to_local(sh,b,g=g0):
    o,ang=tf(g,b); return sh.translate(V(-o[0],0,-o[1])).rotate(V(0,0,0),V(0,1,0),math.degrees(ang))
b64=lambda a:base64.b64encode(a.tobytes()).decode()
KIND=lambda n:'wheel' if n=='wheel' else 'crank' if n=='crank' else ('metal' if any(t in n for t in ('pin','tube','axle','shaft')) else 'part')
out={'bodies':{},'fixed':{},'N':N,'NL':NL}
for b,names in BODY_OF.items():
    out['bodies'][b]=[]
    for n in names:
        if n=='wheel': continue                      # drawn in the page (lathe with tread texture)
        v,t=mesh(to_local(L0[n],b)); out['bodies'][b].append(dict(name=n,label=LABEL.get(n,n),kind=KIND(n),v=b64(v),t=b64(t)))
for n in FIXED_LEG:
    v,t=mesh(L0[n]); out['fixed'][n]=dict(label=n,kind='metal',v=b64(v),t=b64(t),leg=True)
for n,s in FR.items():
    v,t=mesh(s); out['fixed'][n]=dict(label=LABEL.get(n,n),kind='styrene' if n.startswith(('plate_shaft','plate_lock')) or 'washer' in n else 'brass' if n.startswith('shaft_A') else 'plate' if ('plate' in n or 'keel' in n or 'spine' in n) else 'metal',v=b64(v),t=b64(t),leg=False)
# the two shaft gears: drawn about their own shaft and turned with the crank by the page
for sg,s in AM.gears(0.0).items():
    a=w(A); v,t=mesh(s.translate(V(-sg*a[0],0,-a[1])))
    out['fixed'][f'gear_{sg}']=dict(label=('right' if sg>0 else 'left')+' shaft gear, 20 teeth',kind='brass',v=b64(v),t=b64(t),leg=False,spin=[sg*a[0],a[1],sg])
# the lock pins: shown by the page only in the poses where they go in (poses vis[0] to vis[1])
for up,sg in AM.LOCK_HOLES:
    v,t=mesh(AM.lock_pin(up,sg)); out['fixed'][f"shaft_lock_{'up' if up else 'down'}_{sg}"]=dict(label=('right' if sg>0 else 'left')+' lock pin',kind='lock',v=b64(v),t=b64(t),leg=False,vis=[N,N] if up else [0,NL])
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
wl,_,_=wheel_solid(lib,POSES[0]); out['ground_z']=round(AM.tilt(wl).BoundingBox().zmin,4)
out['tilt']=AM.TILT_DEG; out['tilt_zc']=ZC; out['gear_aft']=AM.GEAR_AFT   # the page leans the gear, keel web and shafts by this much about the centre line
gu=POSES[-1]; wu,Wcu,adu=wheel_solid(lib,gu)
_t=math.radians(AM.TILT_DEG); _c,_s=math.cos(_t),math.sin(_t)
out['stowed']=dict(center=[Wcu[0],-(Wcu[1]-ZC)*_s-AM.GEAR_AFT,ZC+(Wcu[1]-ZC)*_c],axis=[adu[0],-adu[1]*_s,adu[1]*_c])
