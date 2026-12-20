# Experiment: retracting keel fitting. As fit2.py (visible down pose and strut directions locked to the photo), but the
# lower-tube pivot D3 rises straight up by HL mm over the retraction (driven with the crank), and the photo-shaped
# triangular cover plates are fixed to the lower tubes and must end up shut inside the skin when stowed.
import math, json, sys
import numpy as np
from scipy.optimize import differential_evolution, minimize
import fit_photo as F, fit2 as G
DEG=math.pi/180
COVER=[(3.5,-3.4),(13.2,-6.9),(10.5,-17.8)]            # photo, belly-relative, loaded pose
B3=G.B2+[(0.0,22.0),(-8.0,8.0)]                       # + keel travel: lift HL, sideways HX
def build(z):
    v,s1,s2=G.build(z[:9]); hl=z[9]; hx=z[10]
    d3=(v[4],v[5]); J3=G.J3; L=math.dist(d3,J3); ux,uz=(J3[0]-d3[0])/L,(J3[1]-d3[1])/L
    cl=[]
    for x,zz in COVER:
        p=(x,zz+G.BW); cl+=[(p[0]-d3[0])*ux+(p[1]-d3[1])*uz, -(p[0]-d3[0])*uz+(p[1]-d3[1])*ux]
    return np.concatenate([v,[hl,hx],cl]),s1,s2
def batch(X,wb):
    out=np.empty(X.shape[1])
    for i in range(X.shape[1]):
        z=X[:,i]; v,s1,s2=build(z)
        side=max(0.0,2.4-(v[4]+z[10]))                       # each leg's fitting stays on its own side (eye clear of the centre line)
        out[i]=F.cost1(v,s1,s2,*F.ARGS(),False,wb,2047&~512)[0]+wb*(G.penalty_photo(z[:9])+100*side**2)-G.LONGW*(z[0]+z[2]+z[4])
    return out
if __name__=='__main__':
    seed=int(sys.argv[1]) if len(sys.argv)>1 else 2; it=int(sys.argv[2]) if len(sys.argv)>2 else 120
    pop=None
    for wb in (1e-3,3e-2,1.0):
        r=differential_evolution(lambda X,wb=wb: batch(X,wb),B3,seed=seed,popsize=30,maxiter=it,tol=1e-12,vectorized=True,updating='deferred',polish=False,init=pop if pop is not None else 'sobol',mutation=(0.4,1.0),recombination=0.9)
        pop=r.population
    z=r.x; v,s1,s2=build(z); f,o=F.cost1(v,s1,s2,*F.ARGS(),True,1.0,2047&~512)
    print(seed,'HX %.2f HL %.2f | D3 up x %.2f'%(z[10],z[9],v[4]+z[10]),'| eL %.2f eU %.2f pen %.3f photo-pen %.3f | D3 down (%.2f,%.2f) up z %.2f (belly-rel) | oleo %.1f upper %.1f lower %.1f crank %.1f trav %.0f tilt %.1f'%(
        o[0],o[1],o[4],G.penalty_photo(z[:9]),v[4],v[5]-G.BW,v[5]-G.BW+z[9],v[7],v[8],v[9],v[6],math.degrees(z[8]),o[6]))
    json.dump(dict(z=list(z),v=list(v),s1=s1,s2=s2,o=list(o)),open(f'fit3_{seed}.json','w'))
