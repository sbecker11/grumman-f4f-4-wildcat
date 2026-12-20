# Gear geometry, fitted to the real airplane at rest (US Navy photo NH 97483, head-on, parked F4F-3).
# Layout as seen in the photo: a hidden crank A-H drives the oleo H-J1; an upper triangular frame (two upper tubes and
# the short J1-J2 member) pivots at D4 on the keel; the axle knuckle hinges on that frame at J2 and is steered by the
# lower tube pair D3-J3. KEEL SLIDER: both legs' lower pivots D3 ride on one keel slider that moves straight up
# and down in a slotted guide on the keel web. A short drive arm on the right sheave shaft (radius RC) works a rigid rod
# down to the slider's centre pin G, so the slider rises LIFT mm as the gear retracts (slider-crank).
# The visible down pose (J1, J2, J3, wheel, strut directions) is the photo's; the hidden pivots and lengths were fitted
# by fit4.py on fit_photo_mk.py. World frame: x outboard (right leg), z up, mm at 1:32; fuselage centre (0, ZC).
# The rest of cad/ works in "drawing units" (mm / K, y down) for historical reasons: w() converts to world.
import math
K = 25/32*25.4/366
WR, WT = 183, 33
XSHIFT = 0.0
R_FUS = 24.0903125
ZC = -24.0903125
BELLY = ZC-R_FUS
LOAD = 0.15
_A  = (1.7945968485780135, -26.36499560485297)      # crank pivot (sheave), hidden
_D4 = (1.780411768316327, -44.90929649203929)    # upper frame pivot, on the fixed keel web
_D3 = (9.281060015624558, -53.74616837024938)    # lower tube pivot with the gear down (on the keel slider)
_C6, _C5, _Y4, _Y3, _AX = 21.120923507372463, 17.671473324857175, 22.290896248649364, 21.993095401258806, 6.067124524847006
FE, FF = 1.2925434541094205, -4.573382934426078
TH0, TRAV = 5.792446191852591, 2.0725835144935187
BETA, SQ, SP = 1.421906379185399, 4.600000000000001, -6.299999999999997
S1, S2 = 1.0, 1.0
LIFT = 9.282624211605622             # keel slider travel, mm (gear down -> gear up)
GDZ = -7.2               # slider centre pin G sits this far below the D3 pivots
RC, PHC = 5.393606301797925, -6.8287379490993505   # drive arm on the right sheave shaft: radius, angle from the crank
_LD = 16.190079205240217                # rigid rod, drive arm pin Cp -> slider pin G
def w(p):  return (p[0]*K+XSHIFT, -p[1]*K)
def dr(p): return (p[0]/K, -p[1]/K)
A, D4, D3 = dr(_A), dr(_D4), dr(_D3)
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
def slider(th):
    """Drive arm pin Cp and the slider centre pin G (on the centre line) for crank angle th."""
    Cp=(_A[0]+RC*math.cos(th+PHC),_A[1]+RC*math.sin(th+PHC))
    G=(0.0, Cp[1]-math.sqrt(_LD*_LD-Cp[0]*Cp[0]))
    return Cp,G
def slider(th):
    """Drive arm pin Cp and the slider centre pin G (on the centre line) for crank angle th."""
    Cp=(_A[0]+RC*math.cos(th+PHC),_A[1]+RC*math.sin(th+PHC))
    G=(0.0, Cp[1]-math.sqrt(_LD*_LD-Cp[0]*Cp[0]))
    return Cp,G
def slider(th):
    """Drive arm pin Cp and the slider centre pin G (on the centre line) for crank angle th."""
    Cp=(_A[0]+RC*math.cos(th+PHC),_A[1]+RC*math.sin(th+PHC))
    G=(0.0, Cp[1]-math.sqrt(_LD*_LD-Cp[0]*Cp[0]))
    return Cp,G
def _pose(th,c):
    H=(_A[0]+_C6*math.cos(th),_A[1]+_C6*math.sin(th))
    Cp,G=slider(th)
    d3=(_D3[0], G[1]+GDZ)
    P=_circ(H,_C5*(1-c),_D4,_Y4,S1)
    ex,ez=(P[0]-_D4[0])/_Y4,(P[1]-_D4[1])/_Y4
    J2=(_D4[0]+FE*_Y4*ex-FF*ez, _D4[1]+FE*_Y4*ez+FF*ex)
    Q=_circ(J2,_AX,d3,_Y3,S2)
    adx,adz=_axle(J2,Q)
    Wc=(Q[0]+SQ*adx-SP*adz, Q[1]+SQ*adz+SP*adx)
    off=0.4-WT*K/2+0.2*25.4/2
    Wr=(Wc[0]-off*adx, Wc[1]-off*adz)
    ang=math.atan2(-adz,adx)-math.pi/2
    return dict(th=th,H=dr(H),P=dr(P),J2=dr(J2),Q=dr(Q),W=dr(Wr),ang=ang,c=c,D3=dr(d3),Cp=dr(Cp),G=dr(G))
def poses(n=2000):
    return [dict(_pose(th0+(th1-th0)*i/n,0.0),i=i) for i in range(n+1)]
def loaded(c):
    return dict(_pose(th0,c),i=-1)
P0=_pose(th0,0)['P']; Q0=_pose(th0,0)['Q']
J2_LOCAL=(FE*_Y4, FF)
def axle_point(g, back=None):
    J2,Q=w(g['J2']),w(g['Q']); adx,adz=_axle(J2,Q)
    s=SQ-0.2*25.4/2-(0.4+(1.2 if back is None else back))
    return (Q[0]+s*adx-SP*adz, Q[1]+s*adz+SP*adx),(adx,adz)
