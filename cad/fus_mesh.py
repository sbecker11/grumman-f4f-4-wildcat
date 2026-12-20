# Round fuselage shell (with the two wheel-well openings) and the wheel-well cups, for the animation
import math, json, base64, numpy as np, cadquery as cq
from cadquery import Solid, Vector as V
from assy2 import *
import assy2 as AM
lib=library(DRILL_D,DRILL_D); g=poses(2000)[-1]
_,Wc,ad=wheel_solid(lib,g)
GAP=25.4/32; RW=AM.TIRE_R+GAP; L=16.0
inner=(Wc[0]-(AM.TIRE_W/2+GAP)*ad[0], Wc[1]-(AM.TIRE_W/2+GAP)*ad[1])     # well floor centre
fus=cyl(R_FUS,(0,-L,ZC),(0,1,0),2*L); fus_in=cyl(R_FUS-0.35,(0,-L,ZC),(0,1,0),2*L)
wellR=cyl(RW,(inner[0],0,inner[1]),(ad[0],0,ad[1]),30)
# well wall: only the band of the cylinder that the stowed tire sits in (inner face - 1/32 in to outer face + 1/32 in),
# trimmed to the inside of the fuselage; no floor
BAND=AM.TIRE_W+2*GAP
band=cyl(RW,(inner[0],0,inner[1]),(ad[0],0,ad[1]),BAND).cut(cyl(RW-0.3,(inner[0]-ad[0],0,inner[1]-ad[1]),(ad[0],0,ad[1]),BAND+2))
cup=band.intersect(fus)
# cut away the bottom of the band where the lower tube pair passes through it, and the top where the crank and oleo do,
# during the whole sweep (both legs; the left well mirrors)
lib2=library(DRILL_D,DRILL_D); zcut=-1e9; ztop=1e9
for gg in [loaded(0.15*(1-j/5)) for j in range(6)]+poses(2000)[::25]:
    for side in (1,-1):
        for k,sol in leg(lib2,gg,side).items():
            low=k.startswith('y3_'); top=k.startswith(('crank','oleo','pin_H','bracket','pin_J2'))   # lower tube pair / crank, oleo, knuckle hinge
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
# trim away the parts of the band that the upper frames (the top struts) sweep through: subtract the frame, grown by
# 0.6 mm all round, at every 20th step of the retraction and through the oleo stroke (right leg; the left well mirrors)
import parts2 as P2
_sv=(P2.TL,P2.LW,P2.RE); P2.TL,P2.LW,P2.RE=P2.TL+1.2,P2.LW+0.6,P2.RE+0.6
fat=P2.flat_tri(Y4*K,J2_LOCAL,DRILL_D); P2.TL,P2.LW,P2.RE=_sv
ncut=0
for gg in [loaded(0.15*(1-j/5)) for j in range(6)]+poses(2000)[::20]:
    for sy in (1,-1):
        c=place(fat,w(D4),sy*Y_L2,sub(w(gg['P']),w(D4)))
        cb=cup.BoundingBox(); bb=c.BoundingBox()
        if bb.xmax<cb.xmin or bb.xmin>cb.xmax or bb.zmax<cb.zmin or bb.zmin>cb.zmax or bb.ymax<cb.ymin or bb.ymin>cb.ymax: continue
        if cup.intersect(c).Volume()>1e-6: cup=cup.cut(c); ncut+=1
print('well band trimmed along the upper-frame path (%d cuts)'%ncut)
# belly slot for the struts: below each well, down to 10 deg from the keel, as wide fore/aft as the link layers
SLOT_A0,SLOT_A1,SLOT_Y=50.0,80.0,Y_L3+TL/2+0.4
pts=[(0,ZC)]+[((R_FUS+2)*math.cos(math.radians(-a)),ZC+(R_FUS+2)*math.sin(math.radians(-a))) for a in [SLOT_A0+(SLOT_A1-SLOT_A0)*i/12 for i in range(13)]]
slot=cq.Workplane('XZ').polyline(pts).close().extrude(-SLOT_Y).val().fuse(cq.Workplane('XZ').polyline(pts).close().extrude(SLOT_Y).val())
shell=fus.cut(fus_in).cut(wellR).cut(wellR.mirror('YZ')).cut(slot).cut(slot.mirror('YZ'))
def mesh(sh):
    vs,ts=sh.tessellate(0.03,0.3); return np.array([[v.x,v.y,v.z] for v in vs],np.float32),np.array(ts,np.uint32)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
out={}
for n,s in (('fuselage',shell),('well_R',cup),('well_L',cup.mirror('YZ'))):
    v,t=mesh(s); out[n]=dict(label=n,kind='fuselage' if n=='fuselage' else 'well',v=b64(v),t=b64(t),leg=False)
depth_top=None
_ax=ad; tilt=math.degrees(math.atan2(-_ax[1],_ax[0])); wc=math.degrees(math.atan2(-(Wc[1]-ZC),Wc[0])); hw=math.degrees(math.asin(RW/R_FUS))
json.dump(dict(meshes=out,R=R_FUS,ZC=ZC,RW=RW,tilt=round(tilt,1),well=[round(wc-hw,1),round(wc+hw,1)],slot=[SLOT_A0,SLOT_A1,round(SLOT_Y,2)]),open('fus_mesh.json','w'))
# well depth along the axle, from floor to the skin at the well's top and bottom edges
print('ok', round(R_FUS,3), round(RW*2,3))
