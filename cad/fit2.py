# Gear from the photo (NH 97483): the visible down pose is fixed to the photo, the hidden pivots are fitted.
# Visible joints (model mm, belly-relative, x outboard, z up), measured on the 3840 px original:
#   J1 oleo bottom / upper-tube end, J3 knuckle / lower-tube end, wheel centre WC (axle horizontal, tire vertical).
#   Member directions toward their hidden ends: upper tube (J1 -> belly), lower tube (J3 -> keel), oleo (J1 -> up).
# Topology: crank A-H (hidden, driven), oleo H-J1 (15% stroke, loaded in the photo pose), upper tube D4-J1,
# knuckle J1-J3 carrying the wheel, lower tube D3-J3. Fuselage section: circle, 60.7 in full scale.
import math, json, sys
import numpy as np
from scipy.optimize import differential_evolution, minimize
import fit_photo as F

BW = F.ZC-F.R                                   # belly z in world
def W(p): return (p[0], p[1]+BW)
J1 = W((23.2,-2.9)); J3 = W((29.1,-15.1)); WC = W((33.7,-21.4))
DIR_UP  = math.atan2(0.5-(-2.9), 11.0-23.2)     # upper tube, J1 toward its belly end
DIR_LO  = math.atan2(-3.0-(-15.1), 4.5-29.1)    # lower tube, J3 toward the keel
DIR_OL  = math.atan2(10.5-(-2.9), 20.8-23.2)    # oleo, J1 toward its top
AX = math.dist(J1,J3)
u = ((J1[0]-J3[0])/AX,(J1[1]-J3[1])/AX)         # cost1's bracket frame is P->Q = J1->J3
uPQ = (-u[0],-u[1])
beta = math.atan2(0,1)-math.atan2(uPQ[1],uPQ[0])  # axle horizontal in the photo pose
ad = (1.0,0.0); n = (-ad[1],ad[0])
sq = (WC[0]-J3[0])*ad[0]+(WC[1]-J3[1])*ad[1]; sp = (WC[0]-J3[0])*n[0]+(WC[1]-J3[1])*n[1]

# design vector: t4, a4, t3, a3, tH, aH, C6, alpha, trav
#  D4 = J1 + t4*dir(DIR_UP+a4), D3 = J3 + t3*dir(DIR_LO+a3), H0 = J1 + tH*dir(DIR_OL+aH), A = H0 + C6*dir(alpha)
DEG=math.pi/180
B2=[(8,40),(-25*DEG,25*DEG),(12,55),(-25*DEG,25*DEG),(10,45),(-15*DEG,15*DEG),(4,25),(-math.pi,math.pi),(60*DEG,200*DEG)]
LONGW=float(sys.argv[3]) if len(sys.argv)>3 else 0.02

def build(z):
    t4,a4,t3,a3,tH,aH,C6,al,trav=z
    D4=(J1[0]+t4*math.cos(DIR_UP+a4),J1[1]+t4*math.sin(DIR_UP+a4))
    D3=(J3[0]+t3*math.cos(DIR_LO+a3),J3[1]+t3*math.sin(DIR_LO+a3))
    H0=(J1[0]+tH*math.cos(DIR_OL+aH),J1[1]+tH*math.sin(DIR_OL+aH))
    A=(H0[0]+C6*math.cos(al),H0[1]+C6*math.sin(al)); th0=al+math.pi
    C5=tH/(1-F.LOAD)
    # branch signs that reproduce the photo pose
    def side(c1,c2,p):  # which side of c1->c2 the point p lies: matches circ()'s s convention
        dx,dz=c2[0]-c1[0],c2[1]-c1[1]; return 1.0 if (dx*(p[1]-c1[1])-dz*(p[0]-c1[0]))>0 else -1.0
    s1=side(H0,D4,J1); s2=side(J1,D3,J3)
    v=np.array([A[0],A[1],D4[0],D4[1],D3[0],D3[1],C6,C5,t4,t3,AX,th0,trav,beta,sq,sp])
    return v,s1,s2

def penalty_photo(z):
    t4,a4,t3,a3,tH,aH,C6,al,trav=z
    return 30*((a4/DEG/5)**2+(a3/DEG/5)**2+(aH/DEG/5)**2)*0.01

def cost(z,mask=2047):
    v,s1,s2=build(z)
    f,o=F.cost1(v,s1,s2,*F.ARGS(),True,1.0,mask)
    t4,a4,t3,a3,tH,aH,C6,al,trav=z
    return f+penalty_photo(z)-LONGW*(t4+t3+tH)

def batch(X,wb):
    out=np.empty(X.shape[1])
    for i in range(X.shape[1]):
        z=X[:,i]; v,s1,s2=build(z)
        out[i]=F.cost1(v,s1,s2,*F.ARGS(),False,wb,2047)[0]+penalty_photo(z)-LONGW*(z[0]+z[2]+z[4])
    return out

if __name__=='__main__':
    seed=int(sys.argv[1]) if len(sys.argv)>1 else 1; it=int(sys.argv[2]) if len(sys.argv)>2 else 150
    pop=None
    for wb in (1e-3,3e-2,1.0):
        r=differential_evolution(lambda X,wb=wb: batch(X,wb),B2,seed=seed,popsize=30,maxiter=it,tol=1e-12,vectorized=True,
                                 updating='deferred',polish=False,init=pop if pop is not None else 'sobol',mutation=(0.4,1.0),recombination=0.9)
        pop=r.population
    z=r.x
    r2=minimize(cost,z,method='Powell',bounds=B2,options=dict(maxiter=20000,xtol=1e-8,ftol=1e-12))
    if r2.fun<cost(z): z=r2.x
    v,s1,s2=build(z); f,info=F.detail(v,s1,s2) if False else (None,None)
    f,o=F.cost1(v,s1,s2,*F.ARGS(),True,1.0,2047)
    print(seed,'f',round(cost(z),3),'eL %.3f eU %.3f aL %.2f pen %.3f tilt %.1f'%(o[0],o[1],o[2],o[4],o[6]),'lens t4 %.1f t3 %.1f tH %.1f C6 %.1f trav %.0f'%(z[0],z[2],z[4],z[6],math.degrees(z[8])))
    json.dump(dict(z=list(z),v=list(v),s1=s1,s2=s2,o=list(o),seed=seed),open(f'fit2_{seed}.json','w'))
