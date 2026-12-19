import math, json, cadquery as cq
from cadquery import exporters
from assy2 import *
ps=poses(2000)
def plate_with_cuts(hd):
    lib=library(DRILL_D,DRILL_D); pl=plate(hd)
    for g in ps[::40]:
        s,_,_=wheel_solid(lib,g,grow=0.6)
        for m in (s,s.mirror('YZ')):
            for dy in (-Y_PIN,Y_PIN+PLATE_T): pl=pl.cut(m.translate(V(0,dy,0)))
    return pl
# printed parts, holes undersize for drilling
P=library(PRINT_D,PRINT_D)
parts={'crank_6_link':(P['crank'],4),'yoke_4_link':(P['y4'],4),'yoke_3_link':(P['y3'],4),
       'oleo_cap':(P['ocap'],2),'oleo_foot':(P['ofoot'],2),'axle_bracket_2':(P['bracket'],2),'pivot_plate_8_9':(plate_with_cuts(PRINT_D),2)}
info={}
for n,(s,q) in parts.items():
    exporters.export(cq.Workplane().add(s),f'out/print/{n}.step')
    exporters.export(cq.Workplane().add(s),f'out/print/{n}.stl',tolerance=0.01,angularTolerance=0.1)
    bb=s.BoundingBox(); info[n]=dict(qty=q,size_mm=[round(bb.xlen,2),round(bb.ylen,2),round(bb.zlen,2)],vol_mm3=round(s.Volume(),2),valid=s.isValid())
print(json.dumps(info,indent=1))
# assemblies (drilled holes, with hardware)
D=library(DRILL_D,DRILL_D); fr=frame(D,plate_with_cuts(DRILL_D))
for tag,i in (('gear_down',0),('half_way',1000),('gear_up',2000)):  # in flight (oleo extended)
    a=cq.Assembly(name=tag)
    for k,v in fr.items(): a.add(v,name=k,color=cq.Color(0.75,0.75,0.72))
    for side,sn in ((1,'R'),(-1,'L')):
        for k,v in leg(D,ps[i],side).items():
            col=(0.82,0.84,0.88) if ('pin' in k or 'sp_' in k or 'tube' in k or 'axle' in k or 'shaft' in k) else ((0.15,0.15,0.15) if k=='wheel' else (0.95,0.9,0.8))
            a.add(v,name=f'{sn}_{k}',color=cq.Color(*col))
    a.save(f'out/assembly/{tag}.step')
    # also one STL per pose for rendering
    allS=list(fr.items())+[(f'R_{k}',v) for k,v in leg(D,ps[i],1).items()]+[(f'L_{k}',v) for k,v in leg(D,ps[i],-1).items()]
    import pickle
    pickle.dump([(k,v.exportBrep if False else None) for k,v in []],open('/dev/null','wb'))
    for k,v in allS: exporters.export(cq.Workplane().add(v),f'out/assembly/_{tag}__{k}.stl',tolerance=0.02,angularTolerance=0.2)
print('done')
