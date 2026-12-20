# Write cad/geom.py for the keel-rocker design from a fit4 result (python3 make_geom4.py fit4_N.json out/geom.py)
import json, sys, math
sys.path.insert(0,'/home/claude'); import fit_photo_mk as F
d=json.load(open(sys.argv[1])); v=[float(x) for x in d['v']]
Ax,Az,D4x,D4z,D3x,D3z,C6,C5,Y4,Y3,AX,th0,trav,beta,sq,sp,fe,ff,Kx,Kz,rc,phc,s3=v[:23]
src=f'''# Gear geometry, fitted to the real airplane at rest (US Navy photo NH 97483, head-on, parked F4F-3).
# Layout as seen in the photo: a hidden crank A-H drives the oleo H-J1; an upper triangular frame (two upper tubes and
# the short J1-J2 member) pivots at D4 on the keel; the axle knuckle hinges on that frame at J2 and is steered by the
# lower tube pair D3-J3. KEEL ROCKER: the lower pivot D3 rides on a rocker K-D3 (K fixed on the keel web inside the
# fuselage), swung by a drive link from a drive arm on the sheave shaft (radius RC, angle PHC from the crank), so D3
# hangs below the belly with the gear down (as in the photo) and is drawn inside with the gear up, taking the
# triangular covers on the lower tubes with it.
# The visible down pose (J1, J2, J3, wheel, strut directions) is the photo's; the hidden pivots and lengths were fitted
# by fit4.py on fit_photo_mk.py. World frame: x outboard (right leg), z up, mm at 1:32; fuselage centre (0, ZC).
# The rest of cad/ works in "drawing units" (mm / K, y down) for historical reasons: w() converts to world.
import math
K = 25/32*25.4/366
WR, WT = 183, 33
XSHIFT = 0.0
R_FUS = {F.R!r}
ZC = {F.ZC!r}
BELLY = ZC-R_FUS
LOAD = 0.15
_A  = ({Ax!r}, {Az!r})      # crank pivot (sheave), hidden
_D4 = ({D4x!r}, {D4z!r})    # upper frame pivot, on the keel web
_D3 = ({D3x!r}, {D3z!r})    # lower tube pivot with the gear down (on the rocker)
_K  = ({Kx!r}, {Kz!r})      # rocker pivot, on the keel web inside the fuselage
_C6, _C5, _Y4, _Y3, _AX = {C6!r}, {C5!r}, {Y4!r}, {Y3!r}, {AX!r}
FE, FF = {fe!r}, {ff!r}
TH0, TRAV = {th0!r}, {trav!r}
BETA, SQ, SP = {beta!r}, {sq!r}, {sp!r}
RC, PHC = {rc!r}, {phc!r}   # drive arm on the sheave shaft: radius, angle ahead of the crank
S1, S2, S3 = {d['s1']!r}, {d['s2']!r}, {s3!r}
_CP0 = (_A[0]+RC*math.cos(TH0+PHC), _A[1]+RC*math.sin(TH0+PHC))
_LD = math.hypot(_D3[0]-_CP0[0], _D3[1]-_CP0[1])   # drive link
_LR = math.hypot(_D3[0]-_K[0], _D3[1]-_K[1])       # rocker
def w(p):  return (p[0]*K+XSHIFT, -p[1]*K)
def dr(p): return (p[0]/K, -p[1]/K)
A, D4, D3, KP = dr(_A), dr(_D4), dr(_D3), dr(_K)
C6, C5, Y4, Y3, AX = _C6/K, _C5/K, _Y4/K, _Y3/K, _AX/K
th0, th1 = TH0, TH0+TRAV
def hyp(a,b): return math.hypot(a[0]-b[0],a[1]-b[1])
def _circ(c1,r1,c2,r2,s):
    dx,dz=c2[0]-c1[0],c2[1]-c1[1]; d=math.hypot(dx,dz)
    if d>r1+r2: d=r1+r2-1e-9
    x=(r1*r1-r2*r2+d*d)/(2*d); h=math.sqrt(max(r1*r1-x*x,0)); ux,uz=dx/d,dz/d
    return (c1[0]+x*ux-s*h*uz, c1[1]+x*uz+s*h*ux)
def _axle(J2,Q):
    ux,uz=(Q[0]-J2[0])/_AX,(Q[1]-J2[1])/_AX; cb,sb=math.cos(BETA),math.sin(BETA)
    return (ux*cb-uz*sb, ux*sb+uz*cb)
def _pose(th,c):
    H=(_A[0]+_C6*math.cos(th),_A[1]+_C6*math.sin(th))
    Cp=(_A[0]+RC*math.cos(th+PHC),_A[1]+RC*math.sin(th+PHC))
    d3=_D3 if abs(th-TH0)<1e-12 else _circ(Cp,_LD,_K,_LR,S3)
    P=_circ(H,_C5*(1-c),_D4,_Y4,S1)
    ex,ez=(P[0]-_D4[0])/_Y4,(P[1]-_D4[1])/_Y4
    J2=(_D4[0]+FE*_Y4*ex-FF*ez, _D4[1]+FE*_Y4*ez+FF*ex)
    Q=_circ(J2,_AX,d3,_Y3,S2)
    adx,adz=_axle(J2,Q)
    Wc=(Q[0]+SQ*adx-SP*adz, Q[1]+SQ*adz+SP*adx)
    off=0.4-WT*K/2+0.2*25.4/2
    Wr=(Wc[0]-off*adx, Wc[1]-off*adz)
    ang=math.atan2(-adz,adx)-math.pi/2
    return dict(th=th,H=dr(H),P=dr(P),J2=dr(J2),Q=dr(Q),W=dr(Wr),ang=ang,c=c,D3=dr(d3),Cp=dr(Cp))
def poses(n=2000):
    return [dict(_pose(th0+(th1-th0)*i/n,0.0),i=i) for i in range(n+1)]
def loaded(c):
    return dict(_pose(th0,c),i=-1)
P0=_pose(th0,0)['P']; Q0=_pose(th0,0)['Q']
J2_LOCAL=(FE*_Y4, FF)
DRIVE_ARM_LOCAL=(RC*math.cos(PHC), RC*math.sin(PHC))   # Cp in the crank's frame (x along A->H, z to the left)
def axle_point(g, back=None):
    J2,Q=w(g['J2']),w(g['Q']); adx,adz=_axle(J2,Q)
    s=SQ-0.2*25.4/2-(0.4+(1.2 if back is None else back))
    return (Q[0]+s*adx-SP*adz, Q[1]+s*adz+SP*adx),(adx,adz)
'''
open(sys.argv[2],'w').write(src); print('wrote',sys.argv[2])
