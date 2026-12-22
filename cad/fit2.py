# Gear from the photo (NH 97483): the visible down pose is fixed to the photo, the hidden pivots are fitted.
# Visible joints (model mm, belly-relative, x outboard, z up), measured on the 3840 px original:
#   J1 oleo bottom / upper-tube end, J3 knuckle / lower-tube end, wheel centre WC (axle horizontal, tire vertical).
#   Member directions toward their hidden ends: upper tube (J1 -> belly), lower tube (J3 -> keel), oleo (J1 -> up).
# Topology (as in the photo): crank A-H (hidden, driven), oleo H-J1 (15% stroke, loaded in the photo pose),
# upper frame = rigid triangle D4-J1-J2 (two upper tubes + the short J1-J2 member), knuckle hinged at J2 carrying
# the wheel, lower tube pair D3-J3 (rigid, with the keel gusset). Fuselage section: circle, 60.7 in full scale.
import math, json, sys
import numpy as np
from scipy.optimize import differential_evolution, minimize
import fit_photo as F

BW = F.ZC-F.R                                   # belly z in world
def W(p): return (p[0], p[1]+BW)
import os
DX=(float(os.environ.get('TRACK','84.6'))-84.6)/2*25.4/32   # narrower track: the visible leg moves inward rigidly
DZ=float(os.environ.get('LEGDZ','0'))   # lower stance: the visible leg moves up toward the belly rigidly by DZ mm
J1 = W((23.2+DX,-2.9+DZ)); J2 = W((28.2+DX,-9.1+DZ)); J3 = W((29.1+DX,-15.1+DZ)); WC = W((33.7+DX,-21.4+DZ))
DIR_UP  = math.atan2(0.5-(-2.9), 11.0-23.2)     # upper tube, J1 toward its belly end
DIR_LO  = math.atan2(-3.0-(-15.1), 4.5-29.1)    # lower tube, J3 toward the keel
DIR_OL  = math.atan2(10.5-(-2.9), 20.8-23.2)    # oleo, J1 toward its top
AX = math.dist(J2,J3)
u = ((J2[0]-J3[0])/AX,(J2[1]-J3[1])/AX)         # knuckle frame J2->J3
uPQ = (-u[0],-u[1])
beta = math.atan2(0,1)-math.atan2(uPQ[1],uPQ[0])  # axle horizontal in the photo pose
ad = (1.0,0.0); n = (-ad[1],ad[0])
sq = (WC[0]-J3[0])*ad[0]+(WC[1]-J3[1])*ad[1]; sp = (WC[0]-J3[0])*n[0]+(WC[1]-J3[1])*n[1]

# design vector: t4, a4, t3, a3, tH, aH, C6, alpha, trav
#  D4 = J1 + t4*dir(DIR_UP+a4), D3 = J3 + t3*dir(DIR_LO+a3), H0 = J1 + tH*dir(DIR_OL+aH), A = H0 + C6*dir(alpha)
DEG=math.pi/180
_AG=float(os.environ.get('ANG','0.5'))*DEG
ANGW=float(os.environ.get('ANGW','0'))   # soft cost per square degree of strut direction off the photo
_AH=float(os.environ.get('ANGH_MAX','99'))*DEG
B2=[(8,40),(-_AG,_AG),(12,55),(-_AG,_AG),(10,45),(-_AG,min(_AG,_AH)),(4,25),(-math.pi,math.pi),(60*DEG,200*DEG)]   # strut directions locked to the photo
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
    s1=side(H0,D4,J1); s2=side(J2,D3,J3)
    ex,ez=(J1[0]-D4[0])/t4,(J1[1]-D4[1])/t4; dx,dz=J2[0]-D4[0],J2[1]-D4[1]
    fe=(dx*ex+dz*ez)/t4; ff=-dx*ez+dz*ex
    v=np.array([A[0],A[1],D4[0],D4[1],D3[0],D3[1],C6,C5,t4,t3,AX,th0,trav,beta,sq,sp,fe,ff])
    return v,s1,s2

KEEL=(1.6,9.0,BW-7.5,BW+0.5)   # keel fitting under the belly (the photo's lightened plates): x0,x1,z0,z1 world
def penalty_photo(z):
    v,_,_=build(z); pen=0.0
    for i,(x,zz) in enumerate(((v[0],v[1]),(v[2],v[3]),(v[4],v[5]))):
        r=math.hypot(x,zz-F.ZC)
        inside=max(0.0,r-(F.R-1.8))
        if i==2:   # D3 may also sit on the keel fitting below the belly
            kx=max(KEEL[0]-x,0,x-KEEL[1]); kz=max(KEEL[2]-zz,0,zz-KEEL[3]); inside=min(inside,math.hypot(kx,kz))
        xm=float(__import__('os').environ.get('D3XMIN','1.6')) if i==2 else 1.6   # lower-tube pivot: its eye clears the centre keel web
        if x<xm: inside=max(inside,xm-x)
        pen+=100*inside**2
    return pen

def cost(z,mask=2047):
    v,s1,s2=build(z)
    f,o=F.cost1(v,s1,s2,*F.ARGS(),True,1.0,mask&~512)
    t4,a4,t3,a3,tH,aH,C6,al,trav=z
    return f+penalty_photo(z)-LONGW*(t4+t3+tH)+ANGW*((a4/DEG)**2+(a3/DEG)**2+(aH/DEG)**2)

def batch(X,wb):
    out=np.empty(X.shape[1])
    for i in range(X.shape[1]):
        z=X[:,i]; v,s1,s2=build(z)
        out[i]=F.cost1(v,s1,s2,*F.ARGS(),False,wb,2047&~512)[0]+wb*penalty_photo(z)-LONGW*(z[0]+z[2]+z[4])+ANGW*sum((z[j]/DEG)**2 for j in (1,3,5))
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
    f,o=F.cost1(v,s1,s2,*F.ARGS(),True,1.0,2047&~512)
    print(seed,'f',round(cost(z),3),'eL %.3f eU %.3f aL %.2f pen %.3f tilt %.1f'%(o[0],o[1],o[2],o[4],o[6]),'lens t4 %.1f t3 %.1f tH %.1f C6 %.1f trav %.0f'%(z[0],z[2],z[4],z[6],math.degrees(z[8])))
    json.dump(dict(z=list(z),v=list(v),s1=s1,s2=s2,o=list(o),seed=seed),open(f'fit2_{seed}.json','w'))
