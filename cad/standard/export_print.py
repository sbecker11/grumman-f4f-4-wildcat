# The standard design's printed parts, both legs, as STL and STEP -> ../print/standard/ with parts.json and a zip of the STLs.
# Holes are printed small (1.00 mm for the 0.039 in wire) and drilled to size after printing.   python3 export_print.py   (needs cadquery and trimesh)
import json, os, pathlib, sys, zipfile
here=pathlib.Path(__file__).resolve().parent; os.chdir(here); OUT=here.parent/'print/standard'; OUT.mkdir(parents=True,exist_ok=True)
import cadquery as cq, trimesh
from cadquery import exporters, Vector as V
import assy2 as AM
from parts2 import PRINT_D
AM.DRILL_D=PRINT_D                                        # keel_web() drills its pivot holes at this size
L=AM.library(PRINT_D,PRINT_D); FR=AM.frame(L,AM.plate(PRINT_D))
left=lambda s:s.mirror('XY'); flip=lambda s:s.rotate(V(0,0,0),V(1,0,0),180); same=lambda a,b:a.cut(b).Volume()<2e-3 and b.cut(a).Volume()<2e-3
low={n:L['y3'].fuse(AM.gusset_solid(s)).clean() for n,s in (('aft',1),('fore',-1))}
# both legs use the same files: a left-leg part must be its right-leg twin turned over
for n,a,b in [("upper",L["y4a"],L["y4f"])]+[(n,p,p) for n,p in (*low.items(),("knuckle",L["bracket"]),("crank",L["crank"]),("top",L["ocap"]),("foot",L["ofoot"]))]:
    t=flip(left(a)); d=(t.cut(b).Volume(),b.cut(t).Volume()); print(n,d); assert max(d)<0.1,n   # mm3; the ribs lean 6 deg, so their thin edge differs by up to 0.05 mm when turned over
P=[('upper_frame_aft',L['y4a'],2,'Upper frame, aft','resin','3 x #60'),('upper_frame_fore',L['y4f'],2,'Upper frame, fore','resin','3 x #60'),
 ('lower_strut_aft',low['aft'],2,'Lower strut with belly flap rib, aft','resin','2 x #60'),('lower_strut_fore',low['fore'],2,'Lower strut with belly flap rib, fore','resin','2 x #60'),
 ('wheel_knuckle',L['bracket'],2,'Wheel knuckle','resin','3 x #60'),('keel_web',FR['keel_e7'],1,'Keel web','resin','8 x #60, 1 x 1/32 in'),
 ('oleo_foot',L['ofoot'],2,'Oleo piston foot','resin','1 x #60'),
 ('drive_crank_arm',L['crank'],2,'Drive crank arm','resin to test the fit, metal to use','A #52, H #60'),('oleo_square_top',L['ocap'],2,'Oleo square top','resin to test the fit, metal to use','H #60'),
 ('keel_v_frame',FR['truss'],1,'Keel V-frame','resin to test the fit, metal to use','2 x #52, 1 x 1/32 in'),
 ('gear_link_slider',cq.importers.importStep(str(here.parent/'experiments/gear-slider/gear_link_slider.step')).val(),1,'Gear link slider (trial)','resin, finest detail offered','none')]   # links the shafts with the two ordered gears: ../experiments/gear-slider/
info=[]; os.makedirs(OUT,exist_ok=True)
for f,s,q,n,m,d in P:
    assert s.isValid() and len(s.Solids())==1,f
    w=cq.Workplane().add(s); exporters.export(w,str(OUT/(f+'.step'))); v,t=s.tessellate(0.005,0.05); mesh=trimesh.Trimesh([(p.x,p.y,p.z) for p in v],t); mesh.merge_vertices(digits_vertex=5); mesh.update_faces(mesh.nondegenerate_faces()); mesh.update_faces(mesh.unique_faces()); mesh.remove_unreferenced_vertices(); assert mesh.is_watertight,f; mesh.export(str(OUT/(f+'.stl')))
    b=s.BoundingBox(); info.append(dict(file=f,name=n,qty=q,size_mm=sorted((round(x,1) for x in (b.xlen,b.ylen,b.zlen)),reverse=True),vol_mm3=round(s.Volume(),1),material=m,drill=d))
(OUT/'parts.json').write_text(json.dumps(info,indent=1))
with zipfile.ZipFile(OUT/'F4F-4_standard_gear_print_files.zip','w',zipfile.ZIP_DEFLATED) as z:
    for i in info: z.write(OUT/(i['file']+'.stl'),f"{i['file']}_x{i['qty']}.stl")
for i in info: print(i)
print('pieces',sum(i['qty'] for i in info))
