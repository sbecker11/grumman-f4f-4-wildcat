# Oval fuselage shell (with the two wheel-well openings) and the wheel-well cups, for the animation
import math, json, base64, numpy as np, cadquery as cq
from cadquery import Solid, Vector as V
from assy2 import *
import assy2 as AM
lib=library(DRILL_D,DRILL_D); g=poses(2000)[-1]
_,Wc,ad=wheel_solid(lib,g)
GAP=25.4/32; RW=AM.TIRE_R+GAP; L=24.0   # fuselage section 48 mm long, room for the backplane 7.2 mm further aft
inner=(Wc[0]-(AM.TIRE_W/2+GAP)*ad[0], Wc[1]-(AM.TIRE_W/2+GAP)*ad[1])     # well floor centre
# built in the gear's own frame: the fuselage is brought into it with to_gear(), and every result goes back with to_air()
# oval cross-section centred on the centre line: 62 in deep (kit side view) and just wide enough to clear the kit backplate
# (43.85 mm = 55.2 in, vs the real 55 in) inside the 0.35 mm skin
SKIN=0.35; RZ=62*25.4/32/2; RX=1.7265*25.4/2+SKIN+0.05
# the section runs from 24 mm aft of the gear station to the back of the engine cowling (the kit side view's cowl-flap
# trailing edge, 48.88 mm aft of the propeller hub tip), not past it
import json as _j
_A_COWL=[c for c in _j.load(open('../../kit_outline.json'))['cowl']][1][0]
Y_FRONT=-(AM.Y_AFT+AM.PLATE_T/2)-AM.GEAR_AFT+(79.1+AM.GEAR_AFT)-_A_COWL; Y_BACK=-L
def oval(rx,rz): return cq.Workplane('XZ').center(0,ZC).ellipse(rx,rz).extrude((Y_FRONT-Y_BACK)/2,both=True).val().translate(V(0,(Y_FRONT+Y_BACK)/2,0))
fus=AM.to_gear(oval(RX,RZ)); fus_in=AM.to_gear(oval(RX-SKIN,RZ-SKIN))
wellR=cyl(RW,(inner[0],0,inner[1]),(ad[0],0,ad[1]),30)
# well wall (no floor): see below
# Dec 22: the well wall runs out to the skin, its outer edge following the opening's outline on the fuselage, and is
# 1/8 in deep along the axle: keep the part of a long tube that is inside the skin but within 1/8 in of it
DEPTH=25.4/8
tube=cyl(RW,(inner[0]-10*ad[0],0,inner[1]-10*ad[1]),(ad[0],0,ad[1]),40).cut(cyl(RW-0.3,(inner[0]-11*ad[0],0,inner[1]-11*ad[1]),(ad[0],0,ad[1]),42))
cup=tube.intersect(fus).cut(fus.translate(V(-DEPTH*ad[0],0,-DEPTH*ad[1])))
# cut away the bottom of the band where the lower tube pair passes through it, and the top where the crank and oleo do,
# during the whole sweep (both legs; the left well mirrors)
lib2=library(DRILL_D,DRILL_D); zcut=-1e9; ztop=1e9
for gg in [loaded(LOAD*(1-j/5)) for j in range(6)]+poses(2000)[::25]:
    for side in (1,-1):
        for k,sol in leg(lib2,gg,side).items():
            low=k.startswith('y3_'); top=k.startswith(('oleo','bracket','pin_J2'))   # (crank and pin H, by the bulkhead, are trimmed below with the top-view silhouettes)   # lower tube pair / crank, oleo, knuckle hinge
            if not (low or top): continue
            bb=sol.BoundingBox(); cb=cup.BoundingBox()
            if bb.xmax<cb.xmin or bb.xmin>cb.xmax or bb.zmax<cb.zmin or bb.zmin>cb.zmax: continue
            x=cup.intersect(sol)
            if x.Volume()>1e-5:
                if low: zcut=max(zcut,x.BoundingBox().zmax)
                else: ztop=min(ztop,x.BoundingBox().zmin)
if zcut>-1e9:
    zcut+=0.6                                             # 0.6 mm clear of the highest strut crossing
    cup=cup.cut(box(-60,60,-30,30,-200,zcut))
if ztop<1e9:
    ztop-=0.6                                             # and the top of the band, 0.6 mm clear of the crank, oleo and knuckle hinge
    cup=cup.cut(box(-60,60,-30,30,ztop,200))
print('well band kept between z = %.2f and %.2f mm'%(zcut,ztop))
# trim the band wherever any strut appears to cross it head-on (front view, looking along y) or from above (top view,
# looking down z), anywhere in the sweep: the union of every member's silhouette, 0.3 mm clear, becomes a prism that is
# cut through the band (right leg; the left well mirrors)
from shapely.geometry import LineString, box as sbox
from shapely.ops import unary_union
def members(gg):
    A_,D4_,D3_=w(A),w(D4),w(D3); H_,P_,J2_,Q_=w(gg['H']),w(gg['P']),w(gg['J2']),w(gg['Q']); X_,_=axle_point(gg)
    ylay=Y_PIN+0.3; y3=Y_L3+TL/2+0.3
    return [(A_,H_,AM.RE_CA+0.3,ylay),(H_,P_,RE+0.3,AM.T332/2+0.3),(D4_,P_,RE+0.3,ylay),(D4_,J2_,RE+0.3,ylay),(P_,J2_,RE+0.3,ylay),
            (D3_,Q_,RE+0.3,y3),(J2_,Q_,RE+0.4,y3),(Q_,X_,1.6,y3)]
front=[]; top=[]
for gg in [loaded(LOAD*(1-j/10)) for j in range(11)]+poses(2000)[::5]:
    for p,q,hw,hy in members(gg):
        front.append(LineString([p,q]).buffer(hw,quad_segs=8))
        top.append(sbox(min(p[0],q[0])-hw,-hy,max(p[0],q[0])+hw,hy))
def prism(poly,plane,depth):
    polys=list(poly.geoms) if hasattr(poly,'geoms') else [poly]; out=None
    for pg in polys:
        wp=cq.Workplane(plane).polyline(list(pg.exterior.coords)[:-1]).close()
        for h in pg.interiors: wp=wp.polyline(list(h.coords)[:-1]).close()
        sol=wp.extrude(depth,both=True).val()
        out=sol if out is None else out.fuse(sol)
    return out
F=unary_union(front).simplify(0.02); T=unary_union(top).simplify(0.02)
FRONT_TRIM=False   # head-on silhouettes of the struts cover the whole band over the sweep, so this would remove the wells entirely
if FRONT_TRIM: cup=cup.cut(prism(F,'XZ',30))   # XZ workplane: local (x,y) = world (x,z), extruded along y
cup=cup.cut(prism(T,'XY',200))             # XY workplane: local (x,y) = world (x,y), extruded along z
# the crank (back side, by the bulkhead) and pin H: cut the band only within their own fore/aft span
cs=[];ph=[]
for gg in [loaded(LOAD*(1-j/10)) for j in range(11)]+poses(2000)[::5]:
    A_,H_=w(A),w(gg['H']); cs.append(LineString([A_,H_]).buffer(AM.RE_CA+0.3,quad_segs=8)); ph.append(LineString([H_,H_]).buffer(PIN_D/2+0.3,quad_segs=8))
y0c,y1c=-(AM.Y_CR+TL/2+0.3),-(AM.Y_CR-TL/2-0.3); y0p,y1p=-(AM.Y_CR+TL/2),Y_L1
for poly,ya,yb in ((unary_union(cs).simplify(0.02),y0c,y1c),(unary_union(ph).simplify(0.02),y0p,y1p)):
    pr=prism(poly,'XZ',(yb-ya)/2).translate(V(0,(ya+yb)/2,0))
    cup=cup.cut(pr)
print('well band trimmed to the struts\' top-view%s silhouettes; volume left %.3f mm3'%(' and front-view' if FRONT_TRIM else '',cup.Volume()))
# belly slot for the struts: below each well, down to 10 deg from the keel, as wide fore/aft as the link layers
SLOT_A0,SLOT_A1,SLOT_Y=50.0,80.0,Y_L3+TL/2+0.4
pts=[(0,ZC)]+[((max(RX,RZ)+2)*math.cos(math.radians(-a)),ZC+(max(RX,RZ)+2)*math.sin(math.radians(-a))) for a in [SLOT_A0+(SLOT_A1-SLOT_A0)*i/12 for i in range(13)]]
slot=cq.Workplane('XZ').polyline(pts).close().extrude(-SLOT_Y).val().fuse(cq.Workplane('XZ').polyline(pts).close().extrude(SLOT_Y).val())
shell=fus.cut(fus_in).cut(wellR).cut(wellR.mirror('YZ')).cut(slot).cut(slot.mirror('YZ'))
def mesh(sh):
    vs,ts=sh.tessellate(0.03,0.3); return np.array([[v.x,v.y,v.z] for v in vs],np.float32),np.array(ts,np.uint32)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
out={}
for n,s in (('fuselage',AM.to_air(shell)),('well_R',AM.to_air(cup)),('well_L',AM.to_air(cup.mirror('YZ')))):
    v,t=mesh(s); out[n]=dict(label=n,kind='fuselage' if n=='fuselage' else 'well',v=b64(v),t=b64(t),leg=False)
import sys; sys.path.append('../..')   # c36.py is the main design's
import c36 as C36   # kit part C36, the belly fairing (airplane coordinates, sockets for the keel web)
v,t=mesh(C36.c36(C36.keel_air())); out['c36']=dict(label='C36 belly fairing',kind='fairing',v=b64(v),t=b64(t),leg=False)
# the well openings' edges on the fuselage skin: where each well cylinder meets the oval's outer surface (airplane coords)
def _air(p):
    t=math.radians(AM.TILT_DEG); c,s_=math.cos(t),math.sin(t); x,y,z=p
    return (x, y*c-(z-ZC)*s_-AM.GEAR_AFT, ZC+y*s_+(z-ZC)*c)
def _out(p): return (p[0]/RX)**2+((p[2]-ZC)/RZ)**2>1
edge=[]
for i in range(97):
    th=2*math.pi*i/96; r=(RW*math.sin(th)*ad[1], RW*math.cos(th), -RW*math.sin(th)*ad[0])
    P=lambda s_: _air((inner[0]+r[0]+s_*ad[0], r[1], inner[1]+r[2]+s_*ad[1]))
    lo,hi=0.0,30.0
    if _out(P(lo)) or not _out(P(hi)): continue
    for _ in range(40):
        mid=(lo+hi)/2
        if _out(P(mid)): hi=mid
        else: lo=mid
    edge.append([round(v,3) for v in P(hi)])
well_edges=[edge,[[-x,y,z] for x,y,z in edge]]
print('well edge points',len(edge))
depth_top=None
_ax=ad; tilt=math.degrees(math.atan2(-_ax[1],_ax[0])); wc=math.degrees(math.atan2(-(Wc[1]-ZC),Wc[0])); hw=math.degrees(math.asin(RW/RX))
json.dump(dict(meshes=out,well_edges=well_edges,R=RZ,RX=RX,RZ=RZ,ZC=ZC,RW=RW,tilt=round(tilt,1),well=[round(wc-hw,1),round(wc+hw,1)],slot=[SLOT_A0,SLOT_A1,round(SLOT_Y,2)]),open('fus_mesh.json','w'))
# well depth along the axle, from floor to the skin at the well's top and bottom edges
print('ok', round(RX,3), round(RZ,3), round(RW*2,3))
