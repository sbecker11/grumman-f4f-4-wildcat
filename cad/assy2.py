import math
import cadquery as cq
from cadquery import Solid, Vector as V
from parts2 import *
def deg(r): return r*180/math.pi
def place(s,pin,y,d,flip=False):
    if flip: s=s.rotate(V(0,0,0),V(1,0,0),180)
    s=s.rotate(V(0,0,0),V(0,1,0),-deg(math.atan2(d[1],d[0])))
    return s.translate(V(pin[0],y,pin[1]))
def sub(a,b): return (a[0]-b[0],a[1]-b[1])
WASHER=0.4    # wheel stands 0.4 mm further out on its axle (washer) to clear the yoke-3 eyes
def library(hd,axle_hd):
    br,bi=bracket(hd,axle_hd)
    return dict(crank=flat_link(C6*K,hd,boss=Y_PIN-(Y_L1+TL/2)),y4=flat_link(Y4*K,hd,boss=Y_PIN-(Y_L2+TL/2)),y3=flat_link(Y3*K,hd),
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
    Aw,D4w,D3w=w(A),w(D4),w(D3); H,P,Q=w(g['H']),w(g['P']),w(g['Q'])
    o={}
    for s,n in ((1,'aft'),(-1,'fore')):
        o['crank_'+n]=place(lib['crank'],Aw,s*Y_L1,sub(H,Aw),flip=(s<0))
        o['y4_'+n]=place(lib['y4'],D4w,s*Y_L2,sub(P,D4w),flip=(s<0))
        o['y3_'+n]=place(lib['y3'],D3w,s*Y_L3,sub(Q,D3w))
        o['pin_D4_'+n]=ypin(D4w,s*(Y_L2-TL/2),s*(Y_PIN+PLATE_T))
        o['pin_D3_'+n]=ypin(D3w,s*(Y_L3-TL/2),s*(Y_PIN+PLATE_T))
        o['pin_Q_'+n]=ypin(Q,s*(PIN_D/2+0.75+0.05),s*(Y_L3+TL/2))
    o['oleo_cap']=place(lib['ocap'],H,0,sub(P,H))
    o['oleo_foot']=place(lib['ofoot'],P,0,sub(H,P))
    d=sub(P,H); L=math.hypot(*d); u=(d[0]/L,d[1]/L)
    T432=0.125*25.4
    o['oleo_tube']=cyl(T432/2,(H[0]+u[0]*OLEO_SH,0,H[1]+u[1]*OLEO_SH),(u[0],0,u[1]),OLEO_CYL).cut(
                   cyl(ID432/2,(H[0],0,H[1]),(u[0],0,u[1]),L))                       # 4/32 cylinder, fixed to the cap
    o['oleo_piston']=cyl(ROD_D/2-0.005,(P[0]-u[0]*(OLEO_SH-1.0),0,P[1]-u[1]*(OLEO_SH-1.0)),(-u[0],0,-u[1]),OLEO_PISTON+1.0)   # 1/16 rod, fixed to the foot
    gb=OLEO_SH+OLEO_CYL-GLAND
    o['oleo_gland']=cyl(T332/2,(H[0]+u[0]*gb,0,H[1]+u[1]*gb),(u[0],0,u[1]),GLAND).cut(cyl(ID332/2,(H[0],0,H[1]),(u[0],0,u[1]),L))   # sleeve inside the cylinder
    o['bracket']=place(lib['bracket'],P,0,sub(Q,P))
    o['pin_H']=ypin(H,-(Y_L1+TL/2),Y_L1+TL/2)
    o['pin_P']=ypin(P,-(Y_L2+TL/2),Y_L2+TL/2)
    whl,Wc,ad=wheel_solid(lib,g)
    o['wheel']=whl
    o['axle']=cyl(PIN_D/2-0.005,(Q[0]-1.1*ad[0],0,Q[1]-1.1*ad[1]),(ad[0],0,ad[1]),math.hypot(Wc[0]-Q[0],Wc[1]-Q[1])+1.1+TIRE_W/2-0.3)
    if side<0: o={k:v.mirror('YZ') for k,v in o.items()}
    return o
def frame(lib,plate_solid):
    o={'plate_aft':plate_solid.translate(V(0,Y_PIN,0)),'plate_fore':plate_solid.translate(V(0,-Y_PIN-PLATE_T,0))}
    for s in (1,-1):
        a=w(A); o[f'shaft_A_{s}']=ypin((s*a[0],a[1]),-(Y_PIN+PLATE_T),Y_PIN+PLATE_T)
    return o
