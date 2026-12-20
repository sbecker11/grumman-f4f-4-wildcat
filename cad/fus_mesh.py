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
wellR_in=cyl(RW-0.3,(inner[0]+0.3*ad[0],0,inner[1]+0.3*ad[1]),(ad[0],0,ad[1]),30)
cup=wellR.cut(wellR_in).intersect(fus)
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
