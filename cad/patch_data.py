import json, math
import sweep2_lib as S
from assy2 import *
d=json.load(open('anim_data2.json'))
new=S.out   # freshly built meshes/poses (same poses as the sweep)
for b in ('oleo','ofoot'): d['bodies'][b]=new['bodies'][b]
for n in ('plate_aft','plate_fore'): d['fixed'][n]=new['fixed'][n]
S.BODY_OF  # noqa
d['poses']=new['poses']
# ground under the tires while the gear carries load (k < NL)
lib=S.lib; gz=[]
for k,g in enumerate(S.POSES[:d['NL']]):
    wl,_,_=wheel_solid(lib,g); gz.append(round(wl.BoundingBox().zmin,4))
d['ground_k']=gz; d['ground_z']=gz[0]
d['labels']['oleo_tube']='oleo cylinder'; d['labels']['oleo_piston']='oleo piston'
json.dump(d,open('anim_data2.json','w')); print('ok', gz[0], gz[-1])
