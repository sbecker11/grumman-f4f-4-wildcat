# Combine sweep_parts/*.json with the meshes/poses from sweep2_lib into anim_data2.json
import json, glob
from sweep2_lib import out, N, LABEL
res=[]; pm={}
for f in sorted(glob.glob('sweep_parts/*.json')):
    d=json.load(open(f)); res+=d['res']
    for k,v in d['pairmin'].items():
        if v[0]<pm.get(k,(1e9,))[0]: pm[k]=v
for k in [k for k in pm if k.startswith('link:')]: print('closest',k[5:],'%.3f mm at step %d'%tuple(pm.pop(k)))
res.sort(key=lambda r:r['k']); assert [r['k'] for r in res]==list(range(N+1)), 'missing poses'
out['sweep']=res
out['pairs']=sorted([[*k.split('|'),round(d,4),kk] for k,(d,kk) in pm.items()],key=lambda r:r[2])[:40]
out['labels']=dict(LABEL); out['labels']['oleo_tube']='oleo cylinder'; out['labels']['oleo_piston']='oleo piston'; out['labels']['bracket']='axle knuckle 2'
# ground under the tires while the gear carries load
from sweep2_lib import POSES, lib, NL
from assy2 import wheel_solid
import assy2 as AM
gz=[round(AM.tilt(wheel_solid(lib,g)[0]).BoundingBox().zmin,4) for g in POSES[:NL]]   # under the raked (leaned) wheels
out['ground_k']=gz; out['ground_z']=gz[0]
json.dump(out,open('anim_data2.json','w')); print('merged',len(res),'poses; overlaps:',sum(1 for r in res if r['inter']),'; min free clearance %.3f mm'%min(r['free'] for r in res))
