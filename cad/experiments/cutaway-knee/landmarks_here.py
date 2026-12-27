# The model's photo points for this design (landmarks.json): the main design's points, moved with this design's own wheel and oleo foot.
import json,math,pathlib,importlib.util,numpy as np
here=pathlib.Path(__file__).resolve().parent; CAD=here.parents[1]
def L(p,n):
    s=importlib.util.spec_from_file_location(n,p); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
M,N=L(CAD/'geom.py','m'),L(here/'geom.py','n'); t=math.radians(6); c,s=math.cos(t),math.sin(t); ZC=N.ZC
air=lambda x,z,y:(x,ZC+(z-ZC)*c-y*s,0)                                  # (unused y: all points sit in the swing plane, up to a constant)
def frames(G): 
    ps=G.poses(2000); return [G.loaded(G.LOAD*(1-j/15)) for j in range(15)]+[ps[round(2000*k/100)] for k in range(101)]
def wheel(G,g):
    J2,Q=np.array(G.w(g['J2'])),np.array(G.w(g['Q'])); a=np.array(G._axle(J2,Q)); return Q+G.SQ*a+G.SP*np.array([-a[1],a[0]]),a
def body(G,g,kind):
    if kind=='foot': return np.array(G.w(g['P'])),np.array([1.,0.])
    return wheel(G,g)
FM,FN=frames(M),frames(N); d=json.load(open(CAD/'photo_points'/'landmarks.json')); err={}
for l in d['landmarks']:
    if 'worldK' not in l: continue
    w=np.array(l['worldK']); sg=1 if w[0][0]>0 else -1; kind='foot' if 'strut' in l['id'] else 'wheel'; tire='tire' in l['id']
    # page coordinates (x, height, forward) -> swing plane (x,z) and offset from it; the plane leans 6 deg and never moves
    def topl(p): h,f=p[1]-ZC,p[2]+7.2; return np.array([sg*p[0],ZC+h*c-f*s*FS]),f*c+h*s*FS
    best=None
    for FS in (1,-1):
        o=[topl(p)[1] for p in w]; sp=max(o)-min(o); best=min(best or (9e9,0),(sp,FS))
    FS=best[1]; pl,off=topl(w[0]); o0,a=body(M,FM[0],kind); r=pl-o0; loc=(r@a,r@np.array([-a[1],a[0]]))
    def at(G,g):
        o,a=body(G,g,kind)
        if tire:                                                          # ground contact: the tire's lowest point under its middle
            n=np.array([-a[1],a[0]]); n=n if n[1]<0 else -n; q=o+n*np.linalg.norm(r)
        else: q=o+a*loc[0]+np.array([-a[1],a[0]])*loc[1]
        h,f=(q[1]-ZC)*c+off*s*FS,off*c-(q[1]-ZC)*s*FS; return [sg*q[0],ZC+h,f-7.2]
    err[l['id']]=max(np.linalg.norm(np.array(at(M,FM[k]))-w[k]) for k in range(116))
    l['worldK']=[[round(float(v),4) for v in at(N,g)] for g in FN]
json.dump(d,open(here/'landmarks.json','w')); print('reproduces the main design to (mm)',{k:round(v,3) for k,v in err.items()})
