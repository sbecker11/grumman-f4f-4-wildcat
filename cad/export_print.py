# Export the 3D-printed parts of the main design (one complete set = both legs + the keel web) as STL and STEP,
# with printed holes at PRINT_D (1.00 mm) to be drilled to size after printing. Writes out/print/ and parts.json.
import json, os, cadquery as cq
from cadquery import exporters, Vector as V
from assy2 import *
import assy2 as AM
P=library(PRINT_D,PRINT_D)
def same(a,b):   # True if two solids occupy the same space (within 0.001 mm3)
    return a.cut(b).Volume()<1e-3 and b.cut(a).Volume()<1e-3
def left_of(s):  # the left leg's copy of a right-leg part (the leg is mirrored across the centre line)
    return s.mirror('XY')
def flipped(s): return s.rotate(V(0,0,0),V(1,0,0),180)
parts=[]   # (file, solid, qty, name, note)
parts.append(('drive_rod_crank',P['crank'],2,'Drive rod (crank) A-H','one per leg; left = right flipped over. Large hole at A takes the 1/16 in sheave shaft (drill #52); small hole at H drill #60'))
y4a,y4f=P['y4a'],P['y4f']
print('left y4 aft == right y4 fore (flipped):',same(flipped(left_of(y4a)),y4f))
parts.append(('upper_frame_aft',y4a,2,'Upper frame, aft plate','2 per set (right aft + left fore are the same part)'))
parts.append(('upper_frame_fore',y4f,2,'Upper frame, fore plate','2 per set (right fore + left aft are the same part)'))
parts.append(('lower_link',P['y3'],4,'Lower tube link D3-J3','two per leg, all four identical'))
parts.append(('oleo_cap',P['ocap'],2,'Oleo cap (top end fitting)','its barrel carries the 3/32 in cylinder; the spring is glued to its plug'))
parts.append(('oleo_foot',P['ofoot'],2,'Oleo foot (bottom end fitting)','takes the 1/32 in piston core in its 1.0 mm socket'))
br=P['bracket']; sym=same(left_of(br),br) or same(flipped(left_of(br)),br)
print('bracket left == right:',sym)
if sym: parts.append(('axle_bracket',br,2,'Axle bracket (knuckle) J2-Q','one per leg, left and right identical'))
else:
    parts.append(('axle_bracket_right',br,1,'Axle bracket (knuckle), right leg','mirror-image pair with the left one'))
    parts.append(('axle_bracket_left',left_of(br),1,'Axle bracket (knuckle), left leg','mirror-image pair with the right one'))
parts.append(('keel_web_e7',keel_e7(PRINT_D),1,'Keel web E7 with pivot ears','carries both legs\' lower pivots D3 and D4; nests in kit part C36'))
parts.append(('shaft_plate',shaft_plate(),1,'Shaft plate (bearing and drill guide)','NOT in the Dec 22 order. Glued to the back of the kit bulkhead; both holes #52, 4.00 mm apart, leaning 6 deg'))
os.makedirs('out/print',exist_ok=True); info=[]
for f,s,q,n,note in parts:
    exporters.export(cq.Workplane().add(s),f'out/print/{f}.step')
    exporters.export(cq.Workplane().add(s),f'out/print/{f}.stl',tolerance=0.005,angularTolerance=0.05)
    bb=s.BoundingBox(); dims=sorted([bb.xlen,bb.ylen,bb.zlen],reverse=True)
    info.append(dict(file=f,name=n,qty=q,size_mm=[round(d,2) for d in dims],vol_mm3=round(s.Volume(),2),valid=s.isValid(),note=note))
json.dump(info,open('out/print/parts.json','w'),indent=1); print(json.dumps(info,indent=1))
