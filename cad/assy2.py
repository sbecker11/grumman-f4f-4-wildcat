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
# Dec 25: pin A keys each crank to its sheave shaft, so the joint does not rely on glue. A 1/32 wire goes across the shaft just
# behind the crank, runs along the crank's back face and is bent forward through a 1/32 hole in the bar. The hole is drilled by
# hand (the ordered part does not have it). The shaft turns with the crank; it is drawn fixed on the page, so its hole is left out.
CPIN_D,CPIN_ARM,CPIN_GAP=25.4/32,4.0,0.05    # wire; hole's distance from A along the bar; gap to the crank's back face
def crank_pin(Aw,H):
    L=math.dist(Aw,H); u=((H[0]-Aw[0])/L,(H[1]-Aw[1])/L); r=CPIN_D/2; y=-(Y_CR+TL/2+CPIN_GAP+r); e=(Aw[0]+u[0]*CPIN_ARM,Aw[1]+u[1]*CPIN_ARM)
    s=cyl(r,(Aw[0]-u[0]*1.3,y,Aw[1]-u[1]*1.3),(u[0],0,u[1]),1.3+CPIN_ARM).fuse(cyl(r,(e[0],y,e[1]),(0,1,0),-(Y_CR-TL/2)-y))
    return s.fuse(Solid.makeSphere(r,V(0,0,0),V(0,0,1),-90,90,360).translate(V(e[0],y,e[1]))), cyl(r+0.005,(e[0],-(Y_CR+TL/2)-0.1,e[1]),(0,1,0),TL+0.2)
# Lock pins (Dec 25): a removable 0.039 wire per leg, pushed in from behind through a styrene pad, the bulkhead and a hole in the
# drive rod near H, parallel to the shafts. One pair of bulkhead holes locks the gear down, a second pair locks it up.
LOCK_S=15.0                                  # hole in the drive rod, from A towards H (drilled by hand; the ordered part has none)
LOCK_TIP=Y_CR-TL/2-0.3                       # pin's front end, 0.3 mm in front of the rod
def lock_at(up,sg=1): t=th0+(TRAV if up else 0); return (sg*(w(A)[0]+LOCK_S*math.cos(t)),w(A)[1]+LOCK_S*math.sin(t))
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
    o['pin_A'],_h=crank_pin(Aw,H); o['crank']=o['crank'].cut(_h)
    _u=sub(H,Aw); _l=math.hypot(*_u); o['crank']=o['crank'].cut(yhole(Aw[0]+_u[0]/_l*LOCK_S,Aw[1]+_u[1]/_l*LOCK_S,DRILL_D))
    o['oleo_cap']=place(lib['ocap'],H,0,sub(P,H))
    o['oleo_foot']=place(lib['ofoot'],P,0,sub(H,P))
    d=sub(P,H); L=math.hypot(*d); u=(d[0]/L,d[1]/L)
    o['oleo_tube']=cyl(T332/2,(H[0]+u[0]*OLEO_SEAT,0,H[1]+u[1]*OLEO_SEAT),(u[0],0,u[1]),OLEO_CYL).cut(
                   cyl(ID332/2,(H[0],0,H[1]),(u[0],0,u[1]),L))                       # 3/32 cylinder, fixed to the cap
    pu=lambda t:(P[0]-u[0]*t,0,P[1]-u[1]*t)                          # t mm up from pin J1
    o['oleo_piston']=cyl(T116/2,pu(OLEO_SH),(-u[0],0,-u[1]),OLEO_PISTON).cut(cyl(ID116/2,pu(OLEO_SH-0.1),(-u[0],0,-u[1]),OLEO_PISTON+1)).fuse(
                     cyl(CORE_D/2,pu(OLEO_SH-1.0),(-u[0],0,-u[1]),CORE_L))   # 1/16 tube and its 1/32 wire core, fixed to the foot
    o['bracket']=place(lib['bracket'],J2,0,sub(Q,J2))
    o['pin_J2']=ypin(J2,-(Y_L2+TL/2),Y_L2+TL/2)
    o['pin_H']=ypin(H,-(Y_CR+TL/2),Y_L1-TL/2)                       # through the oleo cap and the crank right behind it (5 mm)
    o['pin_P']=ypin(P,-(Y_L2+TL/2),Y_L2+TL/2)
    whl,Wc,ad=wheel_solid(lib,g)
    o['wheel']=whl
    X,_=axle_point(g); o['axle']=cyl(PIN_D/2-0.005,(X[0]-0.9*ad[0],0,X[1]-0.9*ad[1]),(ad[0],0,ad[1]),(Wc[0]-X[0])*ad[0]+(Wc[1]-X[1])*ad[1]+0.9+TIRE_W/2-0.3)
    if side<0: o={k:v.mirror('YZ') for k,v in o.items()}
    return o
# Dec 25: the two sheave shafts are geared together behind the bulkhead, so both legs always move together (they turn in
# opposite directions, as the mirrored legs need). Two equal stock gears, plus a printed wedge plate on the back of the
# bulkhead that holds the shafts at the right spacing and lean, and doubles as the drill guide.
G_N,G_M,G_T=20,0.2,2.5                 # teeth, module, face width: pitch diameter 4.0 mm = the distance between the shafts
SP_W,SP_UP,SP_BOT,SP_MIN=16.0,4.5,22.5,1.5   # plate width; height above the holes; bottom edge above the bulkhead's bottom; thinnest point
# The plate being built (Dec 25): flat, three layers of 0.030 in styrene, holes drilled at the lean; each gear runs on a washer
# of the same sheet. shaft_plate() below is the alternative printed wedge.
STY_T=0.030*25.4; STY_N=3; WASH_D=3.5; SHAFT_L=15.7   # sheet, layers, washer diameter, shaft length from the crank's front face
def _hole_z(y):                        # height (plate frame) at which a leaned shaft axis crosses the plane y
    t=math.radians(TILT_DEG); c,s_=math.cos(t),math.sin(t); dz=w(A)[1]-ZC
    return ZC+(y+dz*s_)/c*s_+dz*c
_YB=-(Y_AFT+PLATE_T); _ZBOT=BELLY+0.35
def _y_rear():                         # gear-frame y of the plate's rear face, square to the shafts
    t=math.radians(TILT_DEG); c,s_=math.cos(t),math.sin(t); y,z=_YB-SP_MIN,_ZBOT+SP_BOT-ZC
    return y*c+z*s_
Y_REAR=_y_rear()
def shaft_plate():
    """Printed wedge plate, in the bulkhead's (vertical) frame."""
    zt=_hole_z(_YB)+SP_UP; s=box(-SP_W/2,SP_W/2,_YB-6,_YB,_ZBOT+SP_BOT,zt)
    s=s.cut(tilt(box(-40,40,Y_REAR-40,Y_REAR,-80,30)))
    for sg in (1,-1): s=s.cut(tilt(cyl(SHAFT_DRILL/2,(sg*w(A)[0],-40,w(A)[1]),(0,1,0),40)))
    return s
def _flat_rear():                      # gear-frame y at which a shaft's axis leaves the flat plate's rear face
    t=math.radians(TILT_DEG); return (_YB-STY_N*STY_T+(w(A)[1]-ZC)*math.sin(t))/math.cos(t)
Y_WASH=_flat_rear()-WASH_D/2*math.tan(math.radians(TILT_DEG))   # the washer is square to the shaft, so its lower edge touches the plate first
Y_GEAR=Y_WASH-STY_T
def styrene_plate():
    """Flat laminated shaft plate, in the bulkhead's (vertical) frame."""
    s=box(-SP_W/2,SP_W/2,_YB-STY_N*STY_T,_YB,_ZBOT+SP_BOT,_hole_z(_YB)+SP_UP)
    for sg in (1,-1): s=s.cut(tilt(cyl(SHAFT_DRILL/2,(sg*w(A)[0],-40,w(A)[1]),(0,1,0),40)))
    return s
def gear_washer(sg): return cyl(WASH_D/2,(sg*w(A)[0],Y_GEAR,w(A)[1]),(0,1,0),STY_T).cut(cyl(SHAFT_DRILL/2,(sg*w(A)[0],Y_GEAR-1,w(A)[1]),(0,1,0),STY_T+2))
def gear_solid(phase=0.0):
    """Spur gear on the y axis (20 deg involute, G_N teeth), bored for the sheave shaft."""
    rp=G_N*G_M/2; rb=rp*math.cos(math.radians(20)); ra=rp+G_M; rf=rp-1.25*G_M; inv=lambda a:math.tan(a)-a
    half=math.pi/2/G_N-0.02/rp+inv(math.radians(20)); pts=[]      # 0.02 mm off each flank: running backlash
    for i in range(G_N):
        c0=phase+2*math.pi*i/G_N; fl=[]
        for j in range(7):
            r=max(rb,rf)+(ra-max(rb,rf))*j/6; fl.append((r,half-inv(math.acos(min(1,rb/r)))))
        side=[(rf,fl[0][1])]+fl
        pts+=[(r*math.cos(c0-a),r*math.sin(c0-a)) for r,a in side]+[(r*math.cos(c0+a),r*math.sin(c0+a)) for r,a in reversed(side)]
    return cq.Workplane('XZ').polyline(pts).close().extrude(G_T).val().cut(yhole(0,0,SHAFT_D))   # y from -G_T to 0
def gears(turn=0.0):
    """Both gears in the gear frame; turn = crank angle from gear down (radians, right leg's sense)."""
    a=w(A); y=Y_GEAR
    return {1:gear_solid(turn).translate(V(a[0],y,a[1])),-1:gear_solid(math.pi/G_N-turn).translate(V(-a[0],y,a[1]))}
def oleo_spring(length=SPRING_L):
    """The oleo spring on the x axis from 0 to length: 14 working turns and a closed turn at each end. It is not drawn on the
    page (it sits inside the cylinder); used to check that it fits."""
    d,r=SPRING_WIRE,(SPRING_OD-SPRING_WIRE)/2; n=14; L=length-2*d-0.02
    path=cq.Wire.makeHelix(L/n,L,r); prof=cq.Workplane('XZ',origin=(r,0,0)).circle(d/2)
    s=prof.sweep(cq.Workplane(obj=path),isFrenet=True).val().translate(V(0,0,d+0.01))
    for z in (0,length-d): s=s.fuse(cq.Solid.makeTorus(r,d/2,V(0,0,z+d/2),V(0,0,1)))
    return s.rotate(V(0,0,0),V(0,1,0),90)
def _hole_z_at(y,z):                    # height (plate frame) at which a line parallel to the shafts, at gear height z, crosses the plane y
    t=math.radians(TILT_DEG); c,s_=math.cos(t),math.sin(t); dz=z-ZC
    return ZC+(y+dz*s_)/c*s_+dz*c
LOCK_REAR=_YB-STY_N*STY_T
LOCK_HOLES=[(up,sg) for up in (0,1) for sg in (1,-1)]
def lock_drill(up,sg): x,z=lock_at(up,sg); return tilt(cyl(DRILL_D/2,(x,-40,z),(0,1,0),40))
def lock_pad(up):
    """Styrene pads (three layers) on the back of the bulkhead: one per pin for gear down, one shared by both pins for gear up."""
    x,z=lock_at(up); zh=_hole_z_at(_YB,z); h=2.0 if up else 3.0
    if up: s=box(-x-3,x+3,LOCK_REAR,_YB,zh-3.5,zh+h-0.2)
    else: s=box(x-2.5,x+2.5,LOCK_REAR,_YB,zh-2.5,zh+2.5).fuse(box(-x-2.5,-x+2.5,LOCK_REAR,_YB,zh-2.5,zh+2.5))
    for sg in (1,-1): s=s.cut(lock_drill(up,sg))
    return s
LOCK_L=20.0                                  # straight part; the tail end is bent over as a handle
def lock_pin(up,sg):                         # gear frame
    x,z=lock_at(up,sg); r=PIN_D/2-0.005; y=-LOCK_TIP-LOCK_L; d=(sg,0,0) if not up else (sg*0.6,0,0.8)
    return cyl(r,(x,y,z),(0,1,0),LOCK_L).fuse(cyl(r,(x,y,z),d,4.0)).fuse(Solid.makeSphere(r,V(0,0,0),V(0,0,1),-90,90,360).translate(V(x,y,z)))
def frame(lib,plate_solid):
    o={'plate_aft':plate_solid.translate(V(0,Y_AFT,0)),'keel_e7':keel_e7(DRILL_D)}   # one round bulkhead aft of the wells; the keel web carries D3 and D4 (no spine web: shafts A run in the bulkhead)
    # (built on +y, then mirrored: the page's front view looks from +y, so aft of the wells is -y)
    for s in (1,-1):
        a=w(A); o[f'shaft_A_{s}']=ypin((s*a[0],a[1]),Y_CR-TL/2,Y_CR-TL/2+SHAFT_L,r=SHAFT_D/2-0.005)   # 1/16 in shaft   # fore ear to through the bulkhead (drive aft of it)
    o={k:v.mirror('XZ') for k,v in o.items()}
    # the bulkhead stays vertical while the gear (and the sheave shafts) lean with the raked swing plane: drill its shaft holes at that angle
    a=w(A)
    for s in (1,-1):
        o['plate_aft']=o['plate_aft'].cut(tilt(cyl(SHAFT_DRILL/2,(s*a[0],-Y_AFT-PLATE_T-4,a[1]),(0,1,0),PLATE_T+8)))
    for up,sg in LOCK_HOLES: o['plate_aft']=o['plate_aft'].cut(lock_drill(up,sg))
    o['plate_lock_up']=lock_pad(1)            # Dec 26: no pads behind the gear-down holes any more; those pins run through the backplate alone
    o['plate_shaft']=styrene_plate()
    for s in (1,-1): o[f'shaft_washer_{s}']=gear_washer(s)
    return o
