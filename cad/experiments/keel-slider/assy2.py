import math
import cadquery as cq
from cadquery import Solid, Vector as V
from parts2 import *
from geom import _LD   # drive-rod length (underscore names are not star-exported)
def deg(r): return r*180/math.pi
Y_CR=Y_AFT-CLR-TL/2      # driver rod (crank) layer: just in front of the round bulkhead (the leg's back side)
def place(s,pin,y,d,flip=False):
    if flip: s=s.rotate(V(0,0,0),V(1,0,0),180)
    s=s.rotate(V(0,0,0),V(0,1,0),-deg(math.atan2(d[1],d[0])))
    return s.translate(V(pin[0],y,pin[1]))
def sub(a,b): return (a[0]-b[0],a[1]-b[1])
WASHER=0.4    # wheel stands 0.4 mm further out on its axle (washer) to clear the yoke-3 eyes
def library(hd,axle_hd):
    br,bi=bracket(hd,axle_hd)
    return dict(crank=flat_link(C6*K,hd),y4a=flat_tri(Y4*K,J2_LOCAL,hd,boss=Y_PIN-(Y_L2+TL/2),bside=1),y4f=flat_tri(Y4*K,J2_LOCAL,hd,boss=Y_PIN-(Y_L2+TL/2),bside=-1),y3b=flat_link(Y3*K,hd),darm=flat_link(RC,hd),rod=flat_link(_LD,hd),slp=slider_plate(hd),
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
    Aw,D4w=w(A),w(D4); H,P,Q,J2,D3w=w(g['H']),w(g['P']),w(g['Q']),w(g['J2']),w(g['D3'])
    o={}
    for s,n in ((1,'aft'),(-1,'fore')):
        if s>0: o['crank']=place(lib['crank'],Aw,-Y_CR,sub(H,Aw),flip=True)   # ONE driver rod per leg, BEHIND the oleo, just in front of the round bulkhead
        o['y4_'+n]=place(lib['y4a' if s>0 else 'y4f'],D4w,s*Y_L2,sub(P,D4w))      # upper frame (triangle), no flip: J2 must stay on its side
        o['y3_'+n]=place(lib['y3b'],D3w,s*Y_L3,sub(Q,D3w))                 # plain lower tube links (no triangular covers)
        o['pin_D4_'+n]=ypin(D4w,s*(Y_L2-TL/2),s*(Y_PIN+PLATE_T))
        o['pin_Q_'+n]=ypin(Q,s*(PIN_D/2+0.75+0.05),s*(Y_L3+TL/2))
    o['oleo_cap']=place(lib['ocap'],H,0,sub(P,H))
    o['oleo_foot']=place(lib['ofoot'],P,0,sub(H,P))
    d=sub(P,H); L=math.hypot(*d); u=(d[0]/L,d[1]/L)
    o['oleo_tube']=cyl(T116/2,(H[0]+u[0]*OLEO_SH,0,H[1]+u[1]*OLEO_SH),(u[0],0,u[1]),OLEO_CYL).cut(
                   cyl(ID116/2,(H[0],0,H[1]),(u[0],0,u[1]),L))                       # 1/16 cylinder, fixed to the cap
    o['oleo_piston']=cyl(ROD_D/2-0.005,(P[0]-u[0]*(OLEO_SH-1.0),0,P[1]-u[1]*(OLEO_SH-1.0)),(-u[0],0,-u[1]),OLEO_PISTON+1.0)   # 0.020 rod, fixed to the foot
    o['bracket']=place(lib['bracket'],J2,0,sub(Q,J2))
    o['pin_J2']=ypin(J2,-(Y_L2+TL/2),Y_L2+TL/2)
    o['pin_H']=ypin(H,-(Y_CR+TL/2),Y_L1-TL/2)                       # through the oleo cap and back to the crank by the bulkhead
    o['pin_P']=ypin(P,-(Y_L2+TL/2),Y_L2+TL/2)
    whl,Wc,ad=wheel_solid(lib,g)
    o['wheel']=whl
    X,_=axle_point(g); o['axle']=cyl(PIN_D/2-0.005,(X[0]-0.9*ad[0],0,X[1]-0.9*ad[1]),(ad[0],0,ad[1]),(Wc[0]-X[0])*ad[0]+(Wc[1]-X[1])*ad[1]+0.9+TIRE_W/2-0.3)
    if side<0: o={k:v.mirror('YZ') for k,v in o.items()}
    return o
def frame(lib,plate_solid):
    o={'plate_aft':plate_solid.translate(V(0,Y_AFT,0)),'keel_e7':keel_e7(DRILL_D)}   # one round bulkhead aft of the wells; the keel web carries the lower pivots (no spine web: shafts A run in the bulkhead)
    # (built on +y, then mirrored: the page's front view looks from +y, so aft of the wells is -y)
    for s in (1,-1):
        a=w(A); o[f'shaft_A_{s}']=ypin((s*a[0],a[1]),-((Y_L6+TL/2) if s>0 else -(Y_CR-TL/2)),Y_AFT+PLATE_T+1.0)   # right shaft carries the drive arm (fore); both run aft through the bulkhead
    return {k:v.mirror('XZ') for k,v in o.items()}

def shared(lib,g):
    """Keel slider and its drive, in world coordinates (fore = +y): one moving keel shared by both legs."""
    D3w=w(g['D3']); Gw=w(g['G']); Cpw=w(g['Cp']); Aw=w(A); dz=D3w[1]-w(D3)[1]
    o={}
    for s,n in ((-1,'aft'),(1,'fore')):
        o['slider_'+n]=lib['slp'].translate(V(0,s*Y_L5,dz))
        for gx in (GX,-GX): o[f'pin_S{"R" if gx>0 else "L"}_'+n]=ypin((gx,D3w[1]-GZ),s*(Y_L5-TL/2),s*(Y_L6+TL/2))   # side guide pins in the slots
    for x,n in ((D3w[0],'R'),(-D3w[0],'L')): o['shaft_D3_'+n]=ypin((x,D3w[1]),-(Y_L5+TL/2),Y_L5+TL/2)   # one shaft per leg: both lower tubes, both slider plates
    o['pin_G']=ypin(Gw,Y_L5-TL/2,Y_L7+TL/2)                                   # centre pin (front): slider plate, front slot, drive rod
    o['pin_Gb']=ypin(Gw,-(Y_L5-TL/2),-(Y_L6+TL/2))                            # centre pin (back): slider plate, back slot (the keel web runs between them)
    o['darm']=place(lib['darm'],Aw,Y_L6,sub(Cpw,Aw))                           # drive arm, fixed on the right sheave shaft
    o['pin_Cp']=ypin(Cpw,Y_L6-TL/2,Y_L7+TL/2)
    o['rod']=place(lib['rod'],Cpw,Y_L7,sub(Gw,Cpw))                            # rigid drive rod
    return o
