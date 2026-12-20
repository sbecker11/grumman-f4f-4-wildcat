# Like sweep_merge.py, but fills poses whose sweep chunk hasn't run yet with an "unchecked" placeholder,
# so the page can be built for a visual review before the full overlap sweep finishes.
import json, glob
from sweep2_lib import out, N, POSES, lib, NL, LABEL
from assy2 import wheel_solid
res={}; pm={}
for f in sorted(glob.glob('sweep_parts/*.json')):
    d=json.load(open(f))
    for r in d['res']: res[r['k']]=r
    for k,v in d['pairmin'].items():
        if v[0]<pm.get(k,(1e9,))[0]: pm[k]=v
miss=[k for k in range(N+1) if k not in res]
for k in miss: res[k]=dict(k=k,minclr=None,a=None,b=None,free=None,fa=None,fb=None,inter=[],unchecked=True)
out['sweep']=[res[k] for k in range(N+1)]
out['pairs']=sorted([[*k.split('|'),round(d,4),kk] for k,(d,kk) in pm.items()],key=lambda r:r[2])[:40]
out['labels']=dict(LABEL); out['labels'].update(oleo_tube='oleo cylinder',oleo_piston='oleo piston',bracket='axle knuckle 2')
gz=[round(wheel_solid(lib,g)[0].BoundingBox().zmin,4) for g in POSES[:NL]]
out['ground_k']=gz; out['ground_z']=gz[0]
json.dump(out,open('anim_data2.json','w'))
done=[r for r in out['sweep'] if not r.get('unchecked')]
print('poses',N+1,'checked',len(done),'overlaps',sum(1 for r in done if r['inter']),'min free %.3f'%min(r['free'] for r in done))
