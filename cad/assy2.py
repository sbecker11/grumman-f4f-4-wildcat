import math
import cadquery as cq
from cadquery import Solid, Vector as V
from parts2 import *
def deg(r): return r*180/math.pi
Y_CR=Y_L1                # driver rod (crank) layer: right behind the oleo cap (the leg's back side), so pin H stays short
def place(s,pin,y,d,flip=False):
    if flip: s=s.rotate(V(0,0,0),V(1,0,0),180)
    s=s.rotate(V(0,0,0),V(0,1,0),-deg(math.atan2(d[1],d[0])))
    return s.translate(V(pin[0],y,pin[1]))
def sub(a,b): return (a[0]-b[0],a[1]-b[1])
WASHER=0.4    # wheel stands 0.4 mm further out on its axle (washer) to clear the yoke-3 eyes
def _q_relief():
    """Path of the knuckle's J3 boss in the upper frame's local frame, over the last part of the retraction where it
    passes the frame's D4-J2 bar (gear fully up): the frame gets a shallow notch there, 0.15 mm clear of the boss."""
    pts=[]
    for g in poses(400)[300:]:
        d4=w(D4); p=w(g['P']); q=w(g['Q']); ex,ez=p[0]-d4[0],p[1]-d4[1]; l=math.hypot(ex,ez); ex,ez=ex/l,ez/l
        qx,qz=q[0]-d4[0],q[1]-d4[1]; lx,lz=qx*ex+qz*ez,-qx*ez+qz*ex
        j2=J2_LOCAL; bl=math.hypot(*j2); t=max(0,min(1,(lx*j2[0]+lz*j2[1])/bl**2)); dist=math.hypot(lx-t*j2[0],lz-t*j2[1])
        if dist<LW+RB+0.15+0.05: pts.append((lx,lz))
    return pts
def library(hd,axle_hd):
    br,bi=bracket(hd,axle_hd)
    return dict(crank=crank_link(C6*K,hd),y4a=flat_tri(Y4*K,J2_LOCAL,hd,boss=Y_PIN-(Y_L2+TL/2),bside=1,relief=_q_relief(),relief_r=RB+0.15),y4f=flat_tri(Y4*K,J2_LOCAL,hd,boss=Y_PIN-(Y_L2+TL/2),bside=-1,relief=_q_relief(),relief_r=RB+0.15),y3=flat_link(Y3*K,hd),
                ocap=oleo_cap(hd),ofoot=oleo_foot(hd),bracket=br,bi=bi)
def ypin(p,y0,y1,r=PIN_D/2-0.005): return cyl(r,(p[0],min(y0,y1),p[1]),(0,1,0),abs(y1-y0))
def spacer(p,y0,y1): return ypin(p,y0,y1,T332/2).cut(ypin(p,-30,30,0.83))
# wheel: 0.2 in wide tire with rounded shoulders, hub dished so the axle bracket sits inside it.
# Inner face kept where it was; the extra width grows outward, away from the fuselage.
TIRE_W=0.200*25.4; TIRE_R=WR*K; RIM_R=5.5; FILLET=1.0
HUB_Z0=2.9; HUB_Z1=4.3          # hub web, measured from the inner face
INNER=WASHER-WT*K/2             # inner face stays where it was (clears the linkage when stowed)
OUTER=INNER+TIRE_W              # 0.2 in tire grows outward, away from the fuselage
def _wheel_local(grow=0.0):
    if grow:
        return cyl(TIRE_R+grow,(0,0,-grow),(0,0,1),TIRE_W+2*grow)
    def arc(cx,cy,r,a0,a1,n=10): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
    f,e=FILLET,0.35
    pts=(arc(RIM_R+e,e,e,180,270)+arc(TIRE_R-f,f,f,270,360)+arc(TIRE_R-f,TIRE_W-f,f,0,90)+arc(RIM_R+e,TIRE_W-e,e,90,180))
    t=cq.Workplane('XZ').polyline(pts).close().revolve(360,(0,0,0),(0,1,0)).val()
    hub=cyl(RIM_R+0.1,(0,0,HUB_Z0),(0,0,1),HUB_Z1-HUB_Z0).cut(cyl(0.82,(0,0,0),(0,0,1),10))
    return t.fuse(hub).clean()
_WL={}
TILT_DEG=6.0   # the gear's swing plane leans 6 deg forward (bottom forward) about the fuselage centre line, as the F4F's raked oleo does
def tilt(sh,deg=TILT_DEG):
    """Rotate a solid from the gear's own (vertical) plane into the raked one: about the fuselage centre line's x direction."""
    return sh.rotate(V(0,0,ZC),V(1,0,ZC),deg)
# leaning about the centre line swings the wheel forward; the kit's side view puts it 7.2 mm further aft, so the whole
# gear assembly, backplane included, sits 7.2 mm (9.1 in full scale) aft of where it was. Same as leaning it about the axle.
GEAR_AFT=7.2
def to_air(sh,deg=TILT_DEG):
    """Gear frame -> airplane: lean the swing plane, then move the assembly aft."""
    return tilt(sh,deg).translate(V(0,-GEAR_AFT,0))
def to_gear(sh):
    """Airplane -> gear frame (the inverse of to_air)."""
    return tilt(sh.translate(V(0,GEAR_AFT,0)),-TILT_DEG)
def wheel_solid(lib,g,grow=0.0):
    P,Q,W=w(g['P']),w(g['Q']),w(g['W'])
    a=g['ang']+math.pi/2; ad=(math.cos(a),-math.sin(a))
    if (W[0]-Q[0])*ad[0]+(W[1]-Q[1])*ad[1]<0: ad=(-ad[0],-ad[1])
    if grow not in _WL: _WL[grow]=_wheel_local(grow)
    inner=OUTER-TIRE_W
    p0=(W[0]+inner*ad[0],W[1]+inner*ad[1])
    s=_WL[grow].rotate(V(0,0,0),V(0,1,0),deg(math.atan2(ad[0],ad[1]))).translate(V(p0[0],0,p0[1]))
    Wc=(W[0]+(inner+TIRE_W/2)*ad[0],W[1]+(inner+TIRE_W/2)*ad[1])
    return s,Wc,ad
def leg(lib,g,side=1):
    Aw,D4w,D3w=w(A),w(D4),w(D3); H,P,Q,J2=w(g['H']),w(g['P']),w(g['Q']),w(g['J2'])
    o={}
    for s,n in ((1,'aft'),(-1,'fore')):
        if s>0: o['crank']=place(lib['crank'],Aw,-Y_CR,sub(H,Aw),flip=True)   # ONE driver rod per leg, right BEHIND the oleo
        o['y4_'+n]=place(lib['y4a' if s>0 else 'y4f'],D4w,s*Y_L2,sub(P,D4w))      # upper frame (triangle), no flip: J2 must stay on its side
        o['y3_'+n]=place(lib['y3'],D3w,s*Y_L3,sub(Q,D3w))
        o['pin_D4_'+n]=ypin(D4w,s*(Y_L2-TL/2),s*(Y_PIN+PLATE_T))
        o['pin_D3_'+n]=ypin(D3w,s*(Y_L3-TL/2),s*(Y_PIN+PLATE_T))
        o['pin_Q_'+n]=ypin(Q,s*(PIN_D/2+0.75+0.05),s*(Y_L3+TL/2))
    o['oleo_cap']=place(lib['ocap'],H,0,sub(P,H))
    o['oleo_foot']=place(lib['ofoot'],P,0,sub(H,P))
    d=sub(P,H); L=math.hypot(*d); u=(d[0]/L,d[1]/L)
    o['oleo_tube']=cyl(T116/2,(H[0]+u[0]*OLEO_SH,0,H[1]+u[1]*OLEO_SH),(u[0],0,u[1]),OLEO_CYL).cut(
                   cyl(ID116/2,(H[0],0,H[1]),(u[0],0,u[1]),L))                       # 1/16 cylinder, fixed to the cap
    o['oleo_piston']=cyl(ROD_D/2-0.005,(P[0]-u[0]*(OLEO_SH-1.0),0,P[1]-u[1]*(OLEO_SH-1.0)),(-u[0],0,-u[1]),OLEO_PISTON+1.0)   # 0.020 rod, fixed to the foot
    o['bracket']=place(lib['bracket'],J2,0,sub(Q,J2))
    o['pin_J2']=ypin(J2,-(Y_L2+TL/2),Y_L2+TL/2)
    o['pin_H']=ypin(H,-(Y_CR+TL/2),Y_L1-TL/2)                       # through the oleo cap and the crank right behind it (5 mm)
    o['pin_P']=ypin(P,-(Y_L2+TL/2),Y_L2+TL/2)
    whl,Wc,ad=wheel_solid(lib,g)
    o['wheel']=whl
    X,_=axle_point(g); o['axle']=cyl(PIN_D/2-0.005,(X[0]-0.9*ad[0],0,X[1]-0.9*ad[1]),(ad[0],0,ad[1]),(Wc[0]-X[0])*ad[0]+(Wc[1]-X[1])*ad[1]+0.9+TIRE_W/2-0.3)
    if side<0: o={k:v.mirror('YZ') for k,v in o.items()}
    return o
def frame(lib,plate_solid):
    o={'plate_aft':plate_solid.translate(V(0,Y_AFT,0)),'keel_e7':keel_e7(DRILL_D)}   # one round bulkhead aft of the wells; the keel web carries D3 and D4 (no spine web: shafts A run in the bulkhead)
    # (built on +y, then mirrored: the page's front view looks from +y, so aft of the wells is -y)
    for s in (1,-1):
        a=w(A); o[f'shaft_A_{s}']=ypin((s*a[0],a[1]),Y_CR-TL/2,Y_AFT+PLATE_T+1.0,r=SHAFT_D/2-0.005)   # 1/16 in shaft   # fore ear to through the bulkhead (drive aft of it)
    o={k:v.mirror('XZ') for k,v in o.items()}
    # the bulkhead stays vertical while the gear (and the sheave shafts) lean with the raked swing plane: drill its shaft holes at that angle
    a=w(A)
    for s in (1,-1):
        o['plate_aft']=o['plate_aft'].cut(tilt(cyl(SHAFT_DRILL/2,(s*a[0],-Y_AFT-PLATE_T-4,a[1]),(0,1,0),PLATE_T+8)))
    return o
