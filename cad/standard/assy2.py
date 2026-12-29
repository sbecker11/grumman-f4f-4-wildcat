import math
import cadquery as cq
from cadquery import Solid, Vector as V
from parts2 import *
def deg(r): return r*180/math.pi
Y_CR=0.0                 # the drive rod lies in the oleo's own plane, so their square ends meet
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
import struts as ST
RUNG_T=(0.18,0.40); RUNG_R=25.4/64          # cross-pieces of the lower frame: 1/32 wire, at these fractions of D3-J3
RUNG_OFF=0.0                                # and this far off the tubes' centre line (0: on it)
GUSSET=ST.gusset()[1]; GUS_T=0.5
from functools import lru_cache
# The belly flap: the piece of fuselage skin that closes the strut slot when the gear is up. It is cut from the skin itself with the gear
# retracted, then rides on the lower frame, so it hangs down when the gear is out. Its outer end is hollowed round the tire.
FL_RX,FL_RZ,FL_SKIN=23.33,24.60625,0.35
FL_Y,FL_A0,FL_A1,FL_GAP=4.85,50.0,81.5,0.15     # half width (inside the keel web's ears), arc from horizontal, gap to the well's rim
@lru_cache(None)
def _skin(inset): return to_gear(cq.Workplane('XZ').center(0,ZC).ellipse(FL_RX-inset,FL_RZ-inset).extrude(40,both=True).val())
def _up(): return poses(1)[-1]
def _to_link(s,g):
    d,q=w(D3),w(g['Q']); return s.translate(V(-d[0],0,-d[1])).rotate(V(0,0,0),V(0,1,0),deg(math.atan2(q[1]-d[1],q[0]-d[0])))
FL_NX=1.4                                    # the hinge-end notches reach this far along the tube
@lru_cache(None)
def flap_solid():
    g=_up(); J2,Q=w(g['J2']),w(g['Q']); import geom as G_; a=G_._axle(J2,Q); Wc=(Q[0]+SQ*a[0]-SP*a[1],Q[1]+SQ*a[1]+SP*a[0])
    R=60; pts=[(0,ZC)]+[(R*math.cos(math.radians(-t)),ZC+R*math.sin(math.radians(-t))) for t in [FL_A0+(FL_A1-FL_A0)*i/12 for i in range(13)]]
    wedge=cq.Workplane('XZ').polyline(pts).close().extrude(FL_Y,both=True).val()
    s=_skin(0.0).cut(_skin(FL_SKIN)).intersect(wedge).cut(cyl(TIRE_R+25.4/32+FL_GAP,(Wc[0]-6*a[0],0,Wc[1]-6*a[1]),(a[0],0,a[1]),40))
    s=_to_link(s,g)
    for sg in (1,-1): s=s.cut(flat_link(Y3*K,0.5).translate(V(0,sg*Y_L3,0))).cut(cyl(RE+0.02,(0,sg*Y_L3-0.5,0),(0,1,0),1.0))
    for sg in (1,-1): s=s.cut(box(-5,FL_NX,min(sg*2.78,sg*4.18),max(sg*2.78,sg*4.18),-5,5)).cut(box(-5,3.2,min(sg*4.68,sg*6),max(sg*4.68,sg*6),-9,5))   # at the hinge end: two notches for the upper frame's bars, and the corners beside the keel web's ears, all 0.3 mm clear
    return max(s.Solids(),key=lambda q:q.Volume())
@lru_cache(None)
def gusset_solid(sg):
    """Triangular cover plate under a lower tube (local x along D3 to J3), with the photo's lightening hole."""
    s=cq.Workplane('XZ').polyline(list(GUSSET.exterior.coords)[:-1]).close().extrude(GUS_T/2,both=True).val()
    s=s.translate(V(0,sg*Y_L3,0)).intersect(_to_link(_skin(FL_SKIN+0.02),_up())).translate(V(0,-sg*Y_L3,0))   # its curved edge follows the inside of the flap
    from shapely.ops import polylabel
    c=polylabel(GUSSET.intersection(ST.box(0,-20,30,-LW-0.3)),0.05); r=min(1.1,c.distance(GUSSET.exterior)*0.5)
    s=max(s.cut(flat_link(Y3*K,0.5)).cut(cyl(RE+0.02,(0,-1,0),(0,1,0),2)).Solids(),key=lambda q:q.Volume())
    return s.cut(cyl(r,(c.x,-1,c.y),(0,1,0),2))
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
# pin A: 1/32 wire straight through the rod's eye and the shaft, along the rod
CPIN_D=25.4/32
def _dir(p,q): L=math.dist(p,q); return ((q[0]-p[0])/L,(q[1]-p[1])/L)
def crank_pin(Aw,C):
    u=_dir(Aw,C); f=lambda r,a,b:cyl(r,(Aw[0]+u[0]*a,0,Aw[1]+u[1]*a),(u[0],0,u[1]),b-a)
    return f(CPIN_D/2,-HUB_R,2.6),f(CPIN_D/2+0.005,-HUB_R-1,2.61)
HPIN_COLLAR=(0.9,1.24,1.59); HPIN_END=1.75     # pin H's two glued collars: radius, and from/to either side of the middle; the wire's ends
def hinge_pin(H): return ypin(H,-HPIN_END,HPIN_END).fuse(*[ypin(H,g*HPIN_COLLAR[1],g*HPIN_COLLAR[2],HPIN_COLLAR[0]) for g in (1,-1)])
def leg(lib,g,side=1):
    Aw,D4w,D3w=w(A),w(D4),w(D3); H,P,Q,J2=w(g['H']),w(g['P']),w(g['Q']),w(g['J2']); T,CE=w(g['T']),w(g['CE'])
    o={}
    for s,n in ((1,'aft'),(-1,'fore')):
        if s>0: o['crank']=place(lib['crank'],Aw,0,sub(CE,Aw))   # ONE driver rod per leg, right BEHIND the oleo
        o['y4_'+n]=place(lib['y4a' if s>0 else 'y4f'],D4w,s*Y_L2,sub(P,D4w))      # upper frame (triangle), no flip: J2 must stay on its side
        o['y3_'+n]=place(lib['y3'],D3w,s*Y_L3,sub(Q,D3w))
        o['gusset_'+n]=place(gusset_solid(s),D3w,s*Y_L3,sub(Q,D3w))
        o['pin_D4_'+n]=ypin(D4w,s*(Y_L2-TL/2),s*(Y_PIN+PLATE_T))
        o['pin_D3_'+n]=ypin(D3w,s*(Y_L3-TL/2),s*(Y_PIN+PLATE_T))
        o['pin_Q_'+n]=ypin(Q,s*(PIN_D/2+0.75+0.05),s*(Y_L3+TL/2))
    o['pin_A'],_h=crank_pin(Aw,CE); o['crank']=o['crank'].cut(_h)
    o['oleo_cap']=place(lib['ocap'],T,0,sub(T,P),flip=True)   # flipped: its ears go on the same side as the rod's
    o['oleo_foot']=place(lib['ofoot'],P,0,sub(T,P))
    o['flap']=place(flap_solid(),D3w,0,sub(Q,D3w))
    dx,dz=(Q[0]-D3w[0])/(Y3*K),(Q[1]-D3w[1])/(Y3*K)
    for i,t in enumerate(RUNG_T): o[f'rung_{i+1}']=ypin((D3w[0]+(Q[0]-D3w[0])*t-RUNG_OFF*dz,D3w[1]+(Q[1]-D3w[1])*t+RUNG_OFF*dx),-(Y_L3-TL/2),Y_L3-TL/2,r=RUNG_R)
    d=sub(P,T); L=math.hypot(*d); u=(d[0]/L,d[1]/L)
    o['oleo_tube']=cyl(T332/2,(T[0]+u[0]*CAP_T,0,T[1]+u[1]*CAP_T),(u[0],0,u[1]),OLEO_CYL).cut(cyl(ID332/2,(T[0],0,T[1]),(u[0],0,u[1]),L))   # 3/32 cylinder, fixed to the oleo's top block
    pu=lambda t:(P[0]-u[0]*t,0,P[1]-u[1]*t)                          # t mm up from pin J1
    o['oleo_piston']=cyl(T116/2,pu(OLEO_SH),(-u[0],0,-u[1]),OLEO_PISTON).cut(cyl(ID116/2,pu(OLEO_SH-0.1),(-u[0],0,-u[1]),OLEO_PISTON+1)).fuse(
                     cyl(CORE_D/2,pu(OLEO_SH-1.0),(-u[0],0,-u[1]),CORE_L))   # 1/16 tube and its 1/32 wire core, fixed to the foot
    o['bracket']=place(lib['bracket'],J2,0,sub(Q,J2))
    o['pin_J2']=ypin(J2,-(Y_L2+TL/2),Y_L2+TL/2)
    o['pin_H']=hinge_pin(H)                                  # through the oleo top's two ears and the rod's middle ear, held by a collar at each end
    o['pin_P']=ypin(P,-(Y_L2+TL/2),Y_L2+TL/2)
    whl,Wc,ad=wheel_solid(lib,g)
    o['wheel']=whl
    X,_=axle_point(g); o['axle']=cyl(PIN_D/2-0.005,(X[0]-0.9*ad[0],0,X[1]-0.9*ad[1]),(ad[0],0,ad[1]),(Wc[0]-X[0])*ad[0]+(Wc[1]-X[1])*ad[1]+0.9+TIRE_W/2-0.3)
    if side<0: o={k:v.mirror('YZ') for k,v in o.items()}
    return o
# Behind the bulkhead: one styrene plate carries both sheave shafts and two guide rods. The two ordered gears sit on the shafts, 32 mm apart, and
# a flat slider with teeth on both edges runs up and down between them on the rods, so the shafts turn in opposite directions (gear_link.py).
import gear_link as GL
STY_T=0.030*25.4; STY_N=3; WASH_D=3.5; SP_W,SP_L=6.0,38.0          # plate: 6 mm tall, 38 mm long
GEAR_T,SLIDE_T,SLIDE_DY=2.5,2.0,0.25                              # gears; slider, centred on their width
def _hole_z(y):
    t=math.radians(TILT_DEG); c,s_=math.cos(t),math.sin(t); dz=w(A)[1]-ZC
    return ZC+(y+dz*s_)/c*s_+dz*c
_YB=-(Y_AFT+PLATE_T); _ZBOT=BELLY+0.35
def _flat(y):                                                      # an upright plane at y (airplane), in the gear's frame at the shafts' height
    t=math.radians(TILT_DEG); return (y+(w(A)[1]-ZC)*math.sin(t))/math.cos(t)
Y_WASH=_flat(_YB-STY_N*STY_T)-WASH_D/2*math.tan(math.radians(TILT_DEG)); Y_GEAR=Y_WASH-STY_T; Y_END=Y_GEAR-GEAR_T-1.0
SHAFT_L=-Y_END+KN_T/2
Y_KEEP=Y_GEAR-SLIDE_DY-SLIDE_T-0.15                                # front of the washers that keep the slider on its rods
ROD_Y0,ROD_Y1=_flat(_YB)-0.1,Y_KEEP-STY_T                         # guide rods: from just inside the plate's front face to the back of those washers
def styrene_plate():
    z=_hole_z(_YB); s=box(-SP_L/2,SP_L/2,_YB-STY_N*STY_T,_YB,z-SP_W/2,z+SP_W/2)
    for x,d in ((w(A)[0],SHAFT_DRILL),(-w(A)[0],SHAFT_DRILL),(GL.SLOT_X,GL.ROD),(-GL.SLOT_X,GL.ROD)): s=s.cut(tilt(cyl(d/2,(x,-40,w(A)[1]),(0,1,0),40)))
    return s
def washer(x,y,d): return cyl(WASH_D/2,(x,y-STY_T,w(A)[1]),(0,1,0),STY_T).cut(cyl(d/2,(x,y-STY_T-1,w(A)[1]),(0,1,0),STY_T+2))
def guide_rod(sg): return cyl(GL.ROD/2-0.005,(sg*GL.SLOT_X,ROD_Y1,w(A)[1]),(0,1,0),ROD_Y0-ROD_Y1)
def _slab(p,t):                                                    # a 2D outline (x,z) as a plate, y from -t to 0
    f=lambda c:list(c.coords)[:-1]; wp=cq.Workplane('XZ').polyline(f(p.exterior)).close()
    for h in p.interiors: wp=wp.polyline(f(h)).close()
    return wp.extrude(t).val()
@lru_cache(None)
def _gear0(): return _slab(GL.gear(math.pi),GEAR_T).cut(cyl(SHAFT_D/2,(0,-5,0),(0,1,0),10)).cut(cyl(0.3,(-1.35,-GEAR_T-0.05,0),(0,1,0),0.45))   # a dimple, so the page shows it turning
def gear(sg,turn=0.0):
    """Shaft gear; turn: the drive crank arm's angle from gear down (radians, negative on the way up). At mid travel a tooth points at the slider."""
    d=_gear0().rotate(V(0,0,0),V(0,1,0),-deg(turn+GL.TURN/2)).translate(V(w(A)[0],Y_GEAR,w(A)[1])); return d if sg>0 else d.mirror('YZ')
@lru_cache(None)
def _slider0(): return _slab(GL.slider(),SLIDE_T)
def slide_z(turn): return -GL.R*turn-GL.TRAVEL/2                   # the slider's height above mid travel
def slider(turn=0.0): return _slider0().translate(V(0,Y_GEAR-SLIDE_DY,w(A)[1]+slide_z(turn)))
def link(turn):
    return {'gear_1':gear(1,turn),'gear_-1':gear(-1,turn),'shaft_slider':slider(turn)}
# The fixed V-frame at the front of the keel (the FM-2 photo's white tubes): from the keel web's front end up to two nodes, a cross
# tube between them, and a tube on up to each sheave shaft, whose front end it carries. It stands ahead of the tires.
TR_Y,TR_R=11.0,0.6
# its post: 2.4 mm, slotted 1.1 mm wide to slide onto the keel web's 1.0 mm front edge, with a 1/32 wire cross-pin through post and web
POST_R,POST_SLOT,POST_PIN_Y=1.2,1.1,10.75
def post_pin(r=0.397): return cyl(r,(-POST_R,POST_PIN_Y,(w(D3)[1]+0.4+w(D4)[1])/2),(1,0,0),2*POST_R)
def truss():
    a,d4,d3=w(A),w(D4),w(D3); N=(8.0,d4[1]+9.0); f=lambda p,q,r=TR_R:cyl(r,(p[0],TR_Y,p[1]),(q[0]-p[0],0,q[1]-p[1]),math.dist(p,q)); parts=[]
    lo,hi=(0.6,d3[1]+0.4),(0.6,d4[1])
    for g in (1,-1):
        m=lambda p:(g*p[0],p[1])
        parts+=[f(m(lo),m(N)),f(m(hi),m(N)),f(m(N),m(a)),cyl(1.5,(g*a[0],TR_Y-TR_R,a[1]),(0,1,0),2*TR_R)]+[Solid.makeSphere(r,V(0,0,0),V(0,0,1),-90,90,360).translate(V(g*p[0],TR_Y,p[1])) for p,r in ((N,0.9),(lo,TR_R),(hi,TR_R))]
    parts+=[f((-N[0],N[1]),N),f((0,lo[1]),(0,hi[1]),POST_R)]
    s=fuse(*parts)
    for g in (1,-1): s=s.cut(cyl(SHAFT_D/2+0.01,(g*a[0],TR_Y-3,a[1]),(0,1,0),6))
    return s
# The keel web's bottom edge runs parallel to the belly fairing's (kit part C36): inside its front cap, on top of its strip and inside its hood,
# FAIR_IN above the fairing's own bottom edge. At the front it steps: a straight edge that the V-frame's post sits on, and a toe under the post.
FAIR_IN,TOE,POST_GAP=1.0,1.9,0.05
@lru_cache(None)
def keel_web():
    import sys,pathlib; r=str(pathlib.Path(__file__).resolve().parents[1]); sys.path.append(r) if r not in sys.path else None
    import c36 as C
    rt=lambda t:math.sqrt(max(1-(1-t)**2,0.02)); A1,G0=C.A_FRONT,C.A_GAP0
    low=[(A1+C.CAP_L*t,C.BELLY-C.CAP_D*rt(t)) for t in [i/12 for i in range(13)]]+[(C.A_HOOD,C.BELLY-C.HOOD_D)]+[(C.A_HOOD+C.HOOD_L*t,C.BELLY-C.HOOD_D*(1-t**2.5)) for t in [i/24 for i in range(1,25)]]
    pts=[(C.y_of(a),z+FAIR_IN) for a,z in low]; pts=[(pts[0][0]+3,pts[0][1])]+pts+[(pts[-1][0]-3,pts[-1][1])]
    keep=to_gear(cq.Workplane('YZ').polyline(pts+[(pts[-1][0],-20),(pts[0][0],-20)]).close().extrude(20,both=True).val())
    s=keel_e7(DRILL_D); b=s.BoundingBox(); web=box(-E7_T/2,E7_T/2,Y_AFT-E7_LEN-TOE,Y_AFT,w(D3)[1]-6,w(D4)[1]+1.0)
    web=web.cut(box(-1,1,Y_AFT-E7_LEN-TOE-1,Y_AFT-E7_LEN,w(D3)[1]+0.4-0.6-POST_GAP,0))   # room for the V-frame's post above the toe
    web=web.mirror('XZ').intersect(keep).mirror('XZ')
    strip=to_gear(cq.Workplane('YZ').polyline([(C.y_of(a),z) for a,z in ((G0-1,C.BELLY-C.web_bot(G0-1)),(C.A_HOOD+1,C.BELLY-C.web_bot(C.A_HOOD+1)))]+[(C.y_of(C.A_HOOD+1),-70),(C.y_of(G0-1),-70)]).close().extrude(C.BAR_W/2+0.1,both=True).val()).mirror('XZ')
    ears=s.cut(box(-E7_T/2,E7_T/2,-40,40,-80,0)).cut(strip)                                  # the ears straddle the strip
    return ears.fuse(web).clean()
def frame(lib,plate_solid):
    o={'plate_aft':plate_solid.translate(V(0,Y_AFT,0)),'keel_e7':keel_web()}   # one round bulkhead aft of the wells; the keel web carries D3 and D4 (no spine web: shafts A run in the bulkhead)
    # (built on +y, then mirrored: the page's front view looks from +y, so aft of the wells is -y)
    for s in (1,-1):
        a=w(A); o[f'shaft_A_{s}']=ypin((s*a[0],a[1]),-TR_Y-TR_R,-KN_T/2+SHAFT_L,r=SHAFT_D/2-0.005)   # 1/16 in shaft   # fore ear to through the bulkhead (drive aft of it)
    o={k:v.mirror('XZ') for k,v in o.items()}
    o['truss']=truss().cut(box(-POST_SLOT/2,POST_SLOT/2,-20,E7_LEN-Y_AFT+0.05,-60,0)).cut(post_pin()); o['keel_e7']=o['keel_e7'].cut(post_pin()); o['truss_pin']=post_pin()
    # the bulkhead stays vertical while the gear (and the sheave shafts) lean with the raked swing plane: drill its shaft holes at that angle
    a=w(A)
    for s in (1,-1):
        o['plate_aft']=o['plate_aft'].cut(tilt(cyl(SHAFT_DRILL/2,(s*a[0],-Y_AFT-PLATE_T-4,a[1]),(0,1,0),PLATE_T+8)))
    o['plate_shaft_1']=styrene_plate(); X_=w(A)[0]
    for n,x,y,d in (('',X_,Y_WASH,SHAFT_DRILL),('2',GL.SLOT_X,Y_WASH,GL.ROD),('3',GL.SLOT_X,Y_KEEP,GL.ROD)): o[f'shaft_washer{n}_1']=washer(x,y,d); o[f'shaft_washer{n}_-1']=washer(-x,y,d)
    for s in (1,-1): o[f'shaft_guide_{s}']=guide_rod(s)
    return o
