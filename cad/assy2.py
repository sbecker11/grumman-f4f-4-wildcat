import math
from cadquery import Solid, Vector as V
from parts2 import *
def deg(r): return r*180/math.pi
def place(s,pin,y,d):
    s=s.rotate(V(0,0,0),V(0,1,0),-deg(math.atan2(d[1],d[0])))
    return s.translate(V(pin[0],y,pin[1]))
def sub(a,b): return (a[0]-b[0],a[1]-b[1])
WASHER=0.4    # wheel stands 0.4 mm further out on its axle (washer) to clear the yoke-3 eyes
def library(hd,axle_hd):
    br,bi=bracket(hd,axle_hd)
    return dict(crank=flat_link(C6*K,hd),y4=flat_link(Y4*K,hd),y3=flat_link(Y3*K,hd),
                oend=oleo_end(hd),bracket=br,bi=bi)
def ypin(p,y0,y1,r=PIN_D/2-0.005): return cyl(r,(p[0],min(y0,y1),p[1]),(0,1,0),abs(y1-y0))
def spacer(p,y0,y1): return ypin(p,y0,y1,T332/2).cut(ypin(p,-30,30,0.83))
def wheel_solid(lib,g,grow=0.0):
    P,Q,W=w(g['P']),w(g['Q']),w(g['W'])
    a=g['ang']+math.pi/2; ad=(math.cos(a),-math.sin(a))
    if (W[0]-Q[0])*ad[0]+(W[1]-Q[1])*ad[1]<0: ad=(-ad[0],-ad[1])
    Wc=(W[0]+WASHER*ad[0],W[1]+WASHER*ad[1]); wt=WT*K+2*grow; wr=WR*K+grow
    s=cyl(wr,(Wc[0]-ad[0]*wt/2,0,Wc[1]-ad[1]*wt/2),(ad[0],0,ad[1]),wt)
    return s,Wc,ad
def leg(lib,g,side=1):
    Aw,D4w,D3w=w(A),w(D4),w(D3); H,P,Q=w(g['H']),w(g['P']),w(g['Q'])
    o={}
    for s,n in ((1,'aft'),(-1,'fore')):
        o['crank_'+n]=place(lib['crank'],Aw,s*Y_L1,sub(H,Aw))
        o['y4_'+n]=place(lib['y4'],D4w,s*Y_L2,sub(P,D4w))
        o['y3_'+n]=place(lib['y3'],D3w,s*Y_L3,sub(Q,D3w))
        o['sp_A_'+n]=spacer(Aw,s*(Y_L1+TL/2),s*Y_PIN)
        o['sp_D4_'+n]=spacer(D4w,s*(Y_L2+TL/2),s*Y_PIN)
        o['sp_Q_'+n]=spacer(Q,s*(Y_L1+TL/2),s*(Y_L3-TL/2))
        o['pin_D4_'+n]=ypin(D4w,s*(Y_L2-TL/2),s*(Y_PIN+PLATE_T))
        o['pin_D3_'+n]=ypin(D3w,s*(Y_L3-TL/2),s*(Y_PIN+PLATE_T))
        o['pin_Q_'+n]=ypin(Q,s*(PIN_D/2+0.75+0.05),s*(Y_L3+TL/2))
    o['oleo_cap']=place(lib['oend'],H,0,sub(P,H))
    o['oleo_foot']=place(lib['oend'],P,0,sub(H,P))
    d=sub(P,H); L=math.hypot(*d); u=(d[0]/L,d[1]/L)
    o['oleo_tube']=cyl(R_OLEO,(H[0]+u[0]*OLEO_SH,0,H[1]+u[1]*OLEO_SH),(u[0],0,u[1]),OLEO_TUBE).cut(
                   cyl(ID532/2,(H[0],0,H[1]),(u[0],0,u[1]),L))
    o['bracket']=place(lib['bracket'],P,0,sub(Q,P))
    o['pin_H']=ypin(H,-(Y_L1+TL/2),Y_L1+TL/2)
    o['pin_P']=ypin(P,-(Y_L2+TL/2),Y_L2+TL/2)
    whl,Wc,ad=wheel_solid(lib,g)
    o['wheel']=whl.cut(cyl(0.82,(Wc[0]-ad[0]*5,0,Wc[1]-ad[1]*5),(ad[0],0,ad[1]),10))
    o['axle']=cyl(PIN_D/2-0.005,(Q[0]-1.1*ad[0],0,Q[1]-1.1*ad[1]),(ad[0],0,ad[1]),math.hypot(Wc[0]-Q[0],Wc[1]-Q[1])+1.1+WT*K/2)
    if side<0: o={k:v.mirror('YZ') for k,v in o.items()}
    return o
def frame(lib,plate_solid):
    o={'plate_aft':plate_solid.translate(V(0,Y_PIN,0)),'plate_fore':plate_solid.translate(V(0,-Y_PIN-PLATE_T,0))}
    for s in (1,-1):
        a=w(A); o[f'shaft_A_{s}']=ypin((s*a[0],a[1]),-(Y_PIN+PLATE_T),Y_PIN+PLATE_T)
    return o
