# Keel rocker mechanism: like fit2.py (visible down pose and strut directions locked to the photo), but the lower-tube
# pivot D3 rides on a rocker K-D3 (K fixed inside the fuselage), swung by a drive link from a point on the crank, so
# D3 is below the belly with the gear down and drawn inside with it up. The photo-shaped triangular covers are fixed
# to the lower tubes and must end up shut inside the skin when stowed.
import math, json, sys
import numpy as np
from scipy.optimize import differential_evolution
import fit_photo_mk as F
import fit2 as G
GAP=2.6                                                 # stowed D3 this far below D4
SLIDER=True    # vertical keel slider: z[9] = lift (mm); z[10:13] unused
G.KEEL=(1.75,9.0,G.BW-7.5,G.BW+0.5)   # pivots 1.75 mm off the centre line: eyes clear the 1 mm webs
G.F=F                                                   # fit2's helpers use the mechanism-aware cost
DEG=math.pi/180
COVER=[(3.5,-3.4),(13.2,-6.9),(10.5,-17.8)]            # photo, belly-relative, loaded pose
BW=G.BW
B4=G.B2+([(0.0,18.0),(0.0,0.0),(0.0,0.0),(0.0,0.0)] if SLIDER else [(1.6,16.0),(BW+0.5,BW+22.0),(2.0,20.0),(-math.pi,math.pi)])
def side(c1,c2,p):
    dx,dz=c2[0]-c1[0],c2[1]-c1[1]; return 1.0 if (dx*(p[1]-c1[1])-dz*(p[0]-c1[0]))>0 else -1.0
def build(z):
    v,s1,s2=G.build(z[:9]); Kx,Kz,rc,phc=z[9:13]
    A=(v[0],v[1]); th0=v[11]; d3=(v[4],v[5])
    cp0=(A[0]+rc*math.cos(th0+phc),A[1]+rc*math.sin(th0+phc)); s3=0.0 if SLIDER else side(cp0,(Kx,Kz),d3)
    J3=G.J3; L=math.dist(d3,J3); ux,uz=(J3[0]-d3[0])/L,(J3[1]-d3[1])/L
    cl=[]
    for x,zz in COVER:
        p=(x,zz+BW); cl+=[(p[0]-d3[0])*ux+(p[1]-d3[1])*uz, -(p[0]-d3[0])*uz+(p[1]-d3[1])*ux]
    return np.concatenate([v,[Kx,Kz,rc,phc,s3],cl]),s1,s2
def batch(X,wb):
    out=np.empty(X.shape[1])
    for i in range(X.shape[1]):
        z=X[:,i]; v,s1,s2=build(z)
        # D3 directly below D4 (the slider only moves vertically, so this holds at every pose); the lift is whatever
        # brings D3 up to GAP below D4 (eyes + clearance). What still sits below the belly is housed in a shallow fairing.
        inside=10.0*abs(v[4]-v[2])
        z=z.copy(); z[9]=max(0.0,(v[3]-GAP)-v[5]); v,s1,s2=build(z)
        out[i]=F.cost1(v,s1,s2,*F.ARGS(),False,wb,16383&~512&~4096)[0]+wb*(G.penalty_photo(z[:9])+100*inside**2+2000*(max(0.0,1.8-v[0])**2+max(0.0,1.8-v[2])**2))-G.LONGW*(z[0]+z[2]+z[4])
    return out
def report(z):
    v,s1,s2=build(z); z=z.copy(); z[9]=max(0.0,(v[3]-GAP)-v[5]); v,s1,s2=build(z); f,o=F.cost1(v,s1,s2,*F.ARGS(),True,1.0,16383&~512&~4096)
    return v,s1,s2,o
if __name__=='__main__':
    seed=int(sys.argv[1]) if len(sys.argv)>1 else 2; it=int(sys.argv[2]) if len(sys.argv)>2 else 140
    pop=None
    if len(sys.argv)>4:                                     # start around an earlier solution
        z0=np.array(json.load(open(sys.argv[4]))['z']); rng=np.random.default_rng(seed); lo=np.array([b[0] for b in B4]); hi=np.array([b[1] for b in B4])
        z0[2]=30.4; z0=np.clip(z0,lo,hi); pop=np.clip(z0+rng.normal(0,1,(30*len(B4),len(B4)))*(hi-lo)*0.04,lo,hi); pop[0]=z0
    for wb in (1e-3,3e-2,1.0):
        r=differential_evolution(lambda X,wb=wb: batch(X,wb),B4,seed=seed,popsize=30,maxiter=it,tol=1e-12,vectorized=True,updating='deferred',polish=False,init=pop if pop is not None else 'sobol',mutation=(0.4,1.0),recombination=0.9)
        pop=r.population
    z=r.x; v,s1,s2,o=report(z)
    print(seed,'eL %.2f eU %.2f pen %.3f photo %.3f | D3 down (%.2f,%.2f) | K (%.2f,%.2f) | rc %.1f | oleo %.1f upper %.1f lower %.1f crank %.1f trav %.0f tilt %.1f'%(
        o[0],o[1],o[4],G.penalty_photo(z[:9]),v[4],v[5]-BW,z[9],z[10]-BW,z[11],v[7],v[8],v[9],v[6],math.degrees(z[8]),o[6]),flush=True)
    z[9]=max(0.0,(v[3]-GAP)-v[5])
    json.dump(dict(z=list(z),v=list(v),s1=s1,s2=s2,o=list(o),seed=seed),open(f'fit10_{seed}.json','w'))
