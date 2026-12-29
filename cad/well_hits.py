# Where the moving gear cuts the edge of the wheel-well opening, the keel housing and the rest of the fuselage skin, at every gear position -> docs/well-hits.js
# Reads every gear geometry file in docs/gear-data/, so run it after any of them changes (cad/build_animation.py does).
# The skin's edge is sampled every 0.5 deg at five depths, from the outer face to the inner face; a sample is a hit when it lies
# inside a part. The strut slot below each well is open, so the stretch of edge inside it is skipped.
# The keel housing is the kit's belly fairing (part C36) and the belly skin beside the keel (within 8 mm of the centre line). It is the same for
# every design, so a design whose geometry has no fairing is checked against it too, and the page gets a copy to show (KIT_C36).
# The skin is the rest of the fuselage shell. Contact within 2 mm of the wheel-well edge is left out of it, since the well's own check has that.
# Needs: pip install numpy trimesh rtree manifold3d
import json, math, base64, pathlib, numpy as np, trimesh, manifold3d as mf
DOCS=pathlib.Path(__file__).resolve().parents[1]/'docs'
SKIN,N=1.12,720
NAMES={'crank':'drive crank arm','pin_H':'hinge pin H','pin_A':'pin A','oleo_cap':'oleo top','oleo_tube':'oleo','oleo_foot':'oleo foot','oleo_piston':'oleo piston','bracket':'wheel knuckle','axle':'axle',
 'pin_J2':'joint J2','pin_Q':'joint J3','y4':'upper frame','pin_P':'joint J1','y3':'lower strut'}
def nice(n): n=n.replace('_aft','').replace('_fore',''); return NAMES.get(n,n)
def dec(b,t): return np.frombuffer(base64.b64decode(b),t)
def page(f):
    s=f.read_text(encoding='utf-8'); D=json.JSONDecoder().raw_decode(s[s.index('var GEAR=')+9:])[0]['data']; f=f.stem; F=D['fus']
    ti=math.radians(D.get('tilt') or 0); zc=D.get('tilt_zc') or F['ZC']; aft=D.get('gear_aft') or 0; ct,st=math.cos(ti),math.sin(ti)
    RX,RZ,RW=F.get('RX',F['R']),F.get('RZ',F['R']),F['RW']; c=np.array(D['stowed']['center']); a=np.array(D['stowed']['axis']); a/=np.linalg.norm(a)
    u=np.array([a[2],0,-a[0]]); u/=np.linalg.norm(u); v=np.cross(a,u); th=np.arange(N)*2*math.pi/N
    base=c+RW*(np.cos(th)[:,None]*u+np.sin(th)[:,None]*v)-10*a
    def edge(d):                                          # where each line along the well's wall leaves the skin (d mm under its outer face)
        lo,hi=np.zeros(N),np.full(N,40.)
        for _ in range(45):
            m=(lo+hi)/2; p=base+m[:,None]*a; out=(p[:,0]/(RX-d))**2+((p[:,2]-F['ZC'])/(RZ-d))**2>1; hi=np.where(out,m,hi); lo=np.where(out,lo,m)
        return base+hi[:,None]*a
    E=[edge(d) for d in np.linspace(0,SKIN,5)]
    if F.get('well_edges'):
        w=np.array(F['well_edges'][0]); print(f,'edge matches the page to %.3f mm'%max(np.linalg.norm(E[0]-q,axis=1).min() for q in w))
    def gear(p): y,z=p[:,1]+aft,p[:,2]-zc; return np.c_[p[:,0],y*ct+z*st,zc-y*st+z*ct]
    P=np.vstack([gear(e) for e in E]); idx=np.tile(np.arange(N),5)
    an=np.degrees(np.arctan2(-(P[:,2]-F['ZC']),P[:,0])); s0,s1,sy=F['slot']; keep=~((an>s0)&(an<s1)&(abs(P[:,1])<sy)); P,idx=P[keep],idx[keep]
    parts=[]
    for b,ps in D['bodies'].items():
        for p in ps:
            m=trimesh.Trimesh(dec(p['v'],np.float32).reshape(-1,3),dec(p['t'],np.uint32).reshape(-1,3).astype(int),process=True); m.merge_vertices(digits_vertex=4)
            if not m.is_watertight: print('  not watertight:',p['name'])
            parts.append((b,p['name'],m,m.bounds[0],m.bounds[1]))
    hits=[]; allp=set()
    for pose in D['poses']:
        by={}
        for b,n,m,lo,hi in parts:
            ox,oz,g=pose[b]; dx,dz=P[:,0]-ox,P[:,2]-oz; cg,sg=math.cos(g),math.sin(g); L=np.c_[cg*dx+sg*dz,P[:,1],-sg*dx+cg*dz]
            q=np.where(((L>lo)&(L<hi)).all(1))[0]
            if len(q):
                h=idx[q[m.contains(L[q])]]
                if len(h): by.setdefault(nice(n),set()).update(h.tolist())
        on=np.zeros(N,bool)
        for s_ in by.values(): on[list(s_)]=True
        runs=[]; i=0
        while i<N:
            if on[i]:
                j=i
                while j+1<N and on[j+1]: j+=1
                runs.append([i,j]); i=j
            i+=1
        hits.append([runs,sorted(by)]); allp|=set(by)
    k=[i for i,h in enumerate(hits) if h[0]]; print(f,'positions with contact:',(k[0],k[-1],len(k)) if k else 'none',sorted(allp)); 
    return dict(edge=[[round(float(x),3) for x in p] for p in E[0]],hits=hits)
def solid(p):
    m=trimesh.Trimesh(dec(p['v'],np.float32).reshape(-1,3),dec(p['t'],np.uint32).reshape(-1,3).astype(int),process=True); m.merge_vertices(digits_vertex=4)
    s=mf.Manifold(mf.Mesh(np.asarray(m.vertices,np.float32),np.asarray(m.faces,np.uint32))); return s if s.status()==mf.Error.NoError else None
def data(f): s=f.read_text(encoding='utf-8'); return json.JSONDecoder().raw_decode(s[s.index('var GEAR=')+9:])[0]['data']
C36=data(DOCS/'gear-data/current.js')['fixed']['c36']; FAIRING=solid(C36)
def shell(f,edge):                                              # at each position: [part, mm3 of overlap, where] for the airplane's left leg; the other is its mirror image
    D=data(f); F=D['fus']; ti=math.radians(D.get('tilt') or 0); zc=D.get('tilt_zc') or F['ZC']; aft=D.get('gear_aft') or 0; ct,st=math.cos(ti),math.sin(ti)
    T=np.array([[1,0,0,0],[0,ct,-st,st*zc-aft],[0,st,ct,zc-ct*zc],[0,0,0,1]]); skin=solid(D['fixed']['fuselage']); E=np.array(edge)   # T: gear to airplane
    belly=mf.Manifold.cube((16,80,10),True).translate((0,0,F['ZC']-F.get('RZ',F['R'])+1)); zones=dict(keel=[FAIRING]+([skin^belly] if skin else []),skin=[skin-belly] if skin else [])
    parts=[(b,p['name'],solid(p)) for b,ps in D['bodies'].items() for p in ps]; hits=dict(keel=[],skin=[])
    for pose in D['poses']:
        h=dict(keel={},skin={})
        for b,n,s in parts:
            if s is None: continue
            ox,oz,g=pose[b]; c,sn=math.cos(g),math.sin(g); X=s.transform((T@np.array([[c,0,-sn,ox],[0,1,0,0],[sn,0,c,oz],[0,0,0,1.]]))[:3]); name=('aft ' if n.endswith('_aft') else 'fore ' if n.endswith('_fore') else '')+nice(n)
            for zone,H in [(z,H) for z,l in zones.items() for H in l]:
                for o in (X^H).decompose():
                    v=o.volume()
                    if v<=.01: continue
                    q=o.bounding_box(); w=[round((q[i]+q[i+3])/2,2) for i in range(3)]
                    if zone=='skin' and np.linalg.norm(E-w,axis=1).min()<2: continue
                    e=h[zone].setdefault(name,[name,0,w]); e[1]=round(e[1]+v,2)
        for z in h: hits[z].append(list(h[z].values()))
    for z in hits:
        on=[(k,x[0]) for k,h in enumerate(hits[z]) for x in h]; print(f.stem,z,'contact:',{n:(min(k for k,m in on if m==n),max(k for k,m in on if m==n)) for n in {m for _,m in on}} or 'none')
    return hits
out={f.stem:dict(p:=page(f),**shell(f,p['edge'])) for f in sorted((DOCS/'gear-data').glob('*.js')) if f.name!='index.js'}
(DOCS/'well-hits.js').write_text('// Made by cad/well_hits.py: the wheel-well edge, and where the gear cuts it, the keel housing and the fuselage skin at each position; and the kit\'s belly fairing\nwindow.WELL_HITS='+json.dumps(out,separators=(',',':'))+';\nwindow.KIT_C36='+json.dumps(C36,separators=(',',':'))+';\n')
