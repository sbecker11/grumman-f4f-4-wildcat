# The struts and covers that the cutaway drawing and the FM-2 photo show and the earlier models lacked. World mm, gear plane.
#   rungs    cross-pieces tying the fore and aft lower tubes into one ladder frame
#   gusset   the lightened triangular plate under each lower tube (it closes the belly opening when the gear is up)
# Shapes are cut back wherever they would come too close to the tire, the skin or the other leg, over the whole motion.
import math, json, numpy as np
from shapely.geometry import Polygon, Point, LineString, box
from shapely.ops import unary_union
import geom as G
RX,RZ,SLOT=22.32555,24.60625,(50.0,83.0); TR,TW=9.921875,5.08
def _poses(): return [G.loaded(G.LOAD*(1-j/8)) for j in range(8)]+G.poses(1000)[::4]
def _pts(g): return {k:np.array(G.w(g[k])) for k in ('P','J2','Q','T','H','CE')}
def wheel_c(p):
    a=np.array(G._axle(p['J2'],p['Q'])); return p['Q']+G.SQ*a+G.SP*np.array([-a[1],a[0]]),a
D3=np.array(G.w(G.D3)); D4=np.array(G.w(G.D4))
def local(p):                                   # world -> lower tube's frame (x from D3 to J3, z to its left)
    u=(p['Q']-D3)/np.linalg.norm(p['Q']-D3); return lambda q:(float(np.dot(np.asarray(q)-D3,u)),float(np.dot(np.asarray(q)-D3,[-u[1],u[0]])))
def oval(d): return Polygon([((RX-d)*math.cos(t),G.ZC+(RZ-d)/math.cos(math.radians(6))*math.sin(t)) for t in np.linspace(0,2*math.pi,241)[:-1]])
SKIN=oval(-0.25).difference(oval(0.6)).difference(Polygon([(0,G.ZC)]+[(40*math.cos(math.radians(-a)),G.ZC+40*math.sin(math.radians(-a))) for a in np.linspace(SLOT[0]+.6,SLOT[1]-.6,13)]))
def wheel(p,y,m):
    c,a=wheel_c(p); h=math.sqrt(max(0,TR**2-y*y))+m; t=np.array([-a[1],a[0]]); w=TW/2+m; return [c+s*w*a+q*h*t for s,q in ((-1,-1),(1,-1),(1,1),(-1,1))]
def forbid(y,m,extra=()):
    out=[]
    for g in _poses():
        p=_pts(g); f=local(p); out.append(Polygon([f(q) for q in wheel(p,y,m)])); out.append(Polygon([f(q) for q in ((-60,-100),(.45,-100),(.45,40),(-60,40))]))
        k=[(x,z) for x,z in SKIN.exterior.coords] if SKIN.geom_type=='Polygon' else None
        for s in (SKIN.geoms if hasattr(SKIN,'geoms') else [SKIN]): out.append(Polygon([f(q) for q in s.exterior.coords],[[f(q) for q in i.coords] for i in s.interiors]).buffer(0))
        out+=[e(p,f) for e in extra]
    return unary_union(out)
def gusset():
    L=G._Y3; want=Polygon([(0.9,0),(0.52*L,0),(0.44*L,-0.55*L),(0.9,-0.55*L)])        # everything below the tube; the skin and the tire decide the shape
    s=want.difference(forbid(4.0,0.3).buffer(0.02)); s=max(s.geoms,key=lambda q:q.area) if hasattr(s,'geoms') else s
    up=_pts(G.poses(1)[-1]); f=local(up); s=s.intersection(Polygon([f(q) for q in oval(0.0).exterior.coords])); s=max(s.geoms,key=lambda q:q.area) if hasattr(s,'geoms') else s
    s=s.buffer(-0.35).buffer(0.35).simplify(0.03); return want,s
def rung_clear(t,r=0.4):
    b=1e9; why=''
    for g in _poses():
        p=_pts(g); q=D3+(p['Q']-D3)*t; c=Point(q); seg=lambda a,b,w:c.distance(LineString([a,b]))-w-r
        X=wheel_c(p); ax=p['Q']+(G.SQ-2.54-1.6)*X[1]+G.SP*np.array([-X[1][1],X[1][0]])
        for n,v in (('wheel',c.distance(Polygon(wheel(p,0,0)))-r),('oleo',seg(p['T'],p['P'],1.2)),('upper frame',min(seg(D4,p['P'],.85),seg(D4,p['J2'],.85),seg(p['P'],p['J2'],1.1))),('knuckle',min(seg(p['J2'],p['Q'],1.1),seg(p['Q'],ax,1.3))),('other leg',q[0]-r-.15),('skin',c.distance(SKIN)-r+.25),('rod',seg(G.w(G.A),p['CE'],.85))):
            if v<b: b,why=v,n
    return b,why
if __name__=='__main__':
    w,s=gusset(); print('gusset wanted %.1f mm2, kept %.1f'%(w.area,s.area),[tuple(round(v,2) for v in q) for q in s.exterior.coords])
    for t in np.arange(.08,.95,.06): print('%.2f'%t,rung_clear(t))
