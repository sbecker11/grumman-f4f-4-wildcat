# Re-time the main design's model points (cad/photo_points/landmarks.json) to this motion: all of them ride on the links below J1,
# whose position depends only on the upper frame's angle. Writes landmarks.json here.
import json,math,importlib.util,pathlib,numpy as np
here=pathlib.Path(__file__).resolve().parent; CAD=here.parents[1]
def L(p,n):
    s=importlib.util.spec_from_file_location(n,p); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
M,N=L(CAD/'geom.py','m'),L(here/'geom.py','n')
def ang(G):
    ps=G.poses(2000); P=[G.loaded(G.LOAD*(1-j/15)) for j in range(15)]+[ps[round(2000*k/100)] for k in range(101)]
    d=G.w(G.D4); return [math.atan2(G.w(g['P'])[1]-d[1],G.w(g['P'])[0]-d[0]) for g in P]
a,b=ang(M),ang(N); lo=int(np.argmin(b))        # frame index at which the leg hangs lowest
def idx(k): return float(np.interp(-b[k],[-x for x in a[:16]],range(16))) if k<=lo else float(np.interp(b[k],a[15:],range(15,116)))
d=json.load(open(CAD/'photo_points'/'landmarks.json'))
for l in d['landmarks']:
    if 'worldK' in l:
        w=np.array(l['worldK']); l['worldK']=[[round(float(v),4) for v in w[int(i)]*(1-i%1)+w[min(115,int(i)+1)]*(i%1)] for i in map(idx,range(116))]
json.dump(d,open(here/'landmarks.json','w')); print('lowest at frame',lo,[round(idx(k),1) for k in (0,15,40,115)])
