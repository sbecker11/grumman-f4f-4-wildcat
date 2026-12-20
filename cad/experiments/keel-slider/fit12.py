# Keel slider, no covers, each leg's slider shaft D3 directly below its upper-frame pivot D4 (same x at every pose,
# since the slider moves straight up). Strut directions stay locked to the photo, so the shared x fixes both t4 and t3.
# Lift = whatever brings D3 up to GAP below D4 when stowed. Parts below the belly are housed in a shallow keel fairing.
import math, json, sys
import numpy as np
from scipy.optimize import differential_evolution
import fit_photo_mk as F
import fit2 as G
G.F=F
GAP=2.6
BW=G.BW
def full(y):
    x,a4,a3,tH,aH,C6,al,trav=y        # strut directions may now move a few degrees off the photo
    t4=(x-G.J1[0])/math.cos(G.DIR_UP+a4); t3=(x-G.J3[0])/math.cos(G.DIR_LO+a3)
    return np.array([t4,a4,t3,a3,tH,aH,C6,al,trav])
def build(y):
    z9=full(y); v,s1,s2=G.build(z9)
    lift=max(0.0,(v[3]-GAP)-v[5])
    return np.concatenate([v,[lift,0.0,0.0,0.0,0.0]]),s1,s2,z9,lift
M=16383&~512&~4096
MM=M
def batch(X,wb):
    out=np.empty(X.shape[1])
    for i in range(X.shape[1]):
        v,s1,s2,z9,lift=build(X[:,i])
        out[i]=F.cost1(v,s1,s2,*F.ARGS(),False,wb,MM)[0]+wb*G.penalty_photo(z9)+20*(math.degrees(z9[1])**2+math.degrees(z9[3])**2+math.degrees(z9[5])**2)/25-G.LONGW*(z9[0]+z9[2]+z9[4])
    return out
if __name__=='__main__':
    x=float(sys.argv[1]); MM=M if (len(sys.argv)<5 or sys.argv[4]=='swap') else M&~8192; seed=int(sys.argv[2]) if len(sys.argv)>2 else 1; it=int(sys.argv[3]) if len(sys.argv)>3 else 120
    B=[(x,x) if x>0 else (1.6,12.0),(-5*math.pi/180,5*math.pi/180),(-5*math.pi/180,5*math.pi/180),(10,45),(-5*math.pi/180,5*math.pi/180),(4,25),(-math.pi,math.pi),(60*math.pi/180,200*math.pi/180)]
    pop=None
    for wb in (1e-3,3e-2,1.0):
        r=differential_evolution(lambda X,wb=wb: batch(X,wb),B,seed=seed,popsize=25,maxiter=it,tol=1e-12,vectorized=True,updating='deferred',polish=False,init=pop if pop is not None else 'sobol',mutation=(0.4,1.0),recombination=0.9)
        pop=r.population
    y=r.x; v,s1,s2,z9,lift=build(y); f,o=F.cost1(v,s1,s2,*F.ARGS(),True,1.0,MM)
    print('x %.2f a4 %.1f a3 %.1f aH %.1f seed %d | eL %.2f eU %.2f pen %.2f photo %.2f | D4 z %.2f D3 z %.2f lift %.2f | oleo %.1f upper %.1f lower %.1f crank %.1f trav %.0f tilt %.1f'%(
        y[0],math.degrees(y[1]),math.degrees(y[2]),math.degrees(y[4]),seed,o[0],o[1],o[4],G.penalty_photo(z9),v[3]-BW,v[5]-BW,lift,v[7],v[8],v[9],v[6],math.degrees(y[4]),o[6]),flush=True)
    json.dump(dict(z=list(z9)+[lift,0,0,0],y=list(y),v=list(v),s1=s1,s2=s2,o=list(o)),open(f'fit12_{x:.1f}_{seed}_{sys.argv[4] if len(sys.argv)>4 else "swap"}.json','w'))
