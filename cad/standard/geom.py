# The standard design (cad/standard/): the square-ended straight knee, refitted to the real mechanism. Dec 26, 2026.
# Sources: the F4F cutaway drawing (ww2aircraft.net media 21968), a photo of a reconstructed FM-2 landing gear assembly (curbsideclassic.com,
# FM2_071.jpg), and NH 97483. The numbers below come from linkage_search2.cpp (see README.md).
# World frame: x outboard (right leg), z up, mm at 1:32; fuselage circle centre (0, ZC), top at z = 0.
# The rest of cad/ works in "drawing units" (mm / K, y down) for historical reasons: w() converts to world.
import math
K = 25/32*25.4/366            # mm per drawing unit (wheel radius WR = 25 in tire at 1:32)
WR, WT = 183, 33              # wheel radius, reference wheel width (drawing units)
XSHIFT = 0.0
R_FUS = 24.0903125       # round fuselage radius (mm): 60.7 in full scale across, from the photo
ZC = -24.0903125         # fuselage centre height (mm)
BELLY = ZC-R_FUS
LOAD = 0.21717491787688203                   # oleo stroke used by the aircraft's weight
# fitted design (world mm / rad)
_A  = (16.0, -20.35)   # crank pivot (sheave), hidden
_D4 = (2.363, -45.259)   # upper frame pivot, on the keel inside the fuselage
_D3 = (3.594, -50.185)   # lower tube pivot, on the keel fitting below the belly
_C6, _C5, _Y4, _Y3, _AX = 13.369, 21.465, 17.000913068505586, 26.309426173918073, 4.216898959199757   # drive rod (A to its square end), oleo (J1 to its square end, extended), D4-J1, D3-J3, knuckle J2-J3
_E = 1.9                 # hinge H stands this far outside both rods' centre lines, on the outboard side
_PU = (8.367930558352798, -29.353911061165213)   # J1 with the gear up (stowed wheel flush with the measured fuselage)
FE, FF = 1.5313840554189262, -4.929400387700138   # J2 in the upper frame: FE*_Y4 along D4->J1, FF to its left
# TH0 (crank angle with the gear hanging, rods butted) and TRAV are solved below
BETA, SQ, SP = 1.199271211445091, 3.8400099999999995, -5.87503   # axle in the knuckle frame (from J3: along the axle SQ, offset SP)
S1, S2 = 1.0, 1.0         # assembly branches
def w(p):  return (p[0]*K+XSHIFT, -p[1]*K)
def dr(p): return (p[0]/K, -p[1]/K)
A, D4, D3 = dr(_A), dr(_D4), dr(_D3)
C6, C5, Y4, Y3, AX = _C6/K, _C5/K, _Y4/K, _Y3/K, _AX/K

def hyp(a,b): return math.hypot(a[0]-b[0],a[1]-b[1])
def _circ(c1,r1,c2,r2,s):
    dx,dz=c2[0]-c1[0],c2[1]-c1[1]; d=math.hypot(dx,dz)
    if d>r1+r2: d=r1+r2-1e-9
    x=(r1*r1-r2*r2+d*d)/(2*d); h=math.sqrt(max(r1*r1-x*x,0)); ux,uz=dx/d,dz/d
    return (c1[0]+x*ux-s*h*uz, c1[1]+x*uz+s*h*ux)
def _axle(J2,Q):
    ux,uz=(Q[0]-J2[0])/_AX,(Q[1]-J2[1])/_AX; cb,sb=math.cos(BETA),math.sin(BETA)
    return (ux*cb-uz*sb, ux*sb+uz*cb)
def _rot(v,t): return (v[0]*math.cos(t)-v[1]*math.sin(t), v[0]*math.sin(t)+v[1]*math.cos(t))
def _close(P,H,T,th,c,ax):
    """Everything below J1, from the frame angle. T: middle of the oleo's square end; CE: middle of the drive rod's square end."""
    ex,ez=(P[0]-_D4[0])/_Y4,(P[1]-_D4[1])/_Y4
    J2=(_D4[0]+FE*_Y4*ex-FF*ez, _D4[1]+FE*_Y4*ez+FF*ex)
    Q=_circ(J2,_AX,_D3,_Y3,S2)                            # J3
    adx,adz=_axle(J2,Q)
    Wc=(Q[0]+SQ*adx-SP*adz, Q[1]+SQ*adz+SP*adx)          # tire mid-plane centre
    off=0.4-WT*K/2+0.2*25.4/2                            # assy2: mid-plane = W + (WASHER - WT*K/2 + TIRE_W/2)*ad
    Wr=(Wc[0]-off*adx, Wc[1]-off*adz)
    ang=math.atan2(-adz,adx)-math.pi/2                   # assy2.wheel_solid: ad = (cos(ang+90), -sin(ang+90))
    CE=(_A[0]+_C6*ax[0],_A[1]+_C6*ax[1])
    return dict(th=th,H=dr(H),P=dr(P),J2=dr(J2),Q=dr(Q),W=dr(Wr),ang=ang,c=c,T=dr(T),CE=dr(CE))
def _straight(c):
    """Rods butted end to end: A, both square ends and J1 on one line; the oleo shortened by fraction c."""
    P=_circ(_A,_C6+_C5*(1-c),_D4,_Y4,S1); q=_C6+_C5*(1-c); ax=((P[0]-_A[0])/q,(P[1]-_A[1])/q)      # from A down to J1
    T=(_A[0]+_C6*ax[0],_A[1]+_C6*ax[1]); H=(T[0]-_E*ax[1],T[1]+_E*ax[0])                           # hinge on the outboard side
    return _close(P,H,T,math.atan2(H[1]-_A[1],H[0]-_A[0]),c,ax)
_GA=math.atan2(_E,_C6)                                     # hinge angle ahead of the drive rod's axis
def _pose(th,c=0.0):
    """Knee open: the drive rod's hinge at angle th about A."""
    a=math.hypot(_C6,_E); L=_C5*(1-c); b=math.hypot(L,_E)
    H=(_A[0]+a*math.cos(th),_A[1]+a*math.sin(th)); P=_circ(H,b,_D4,_Y4,S1); ax=(math.cos(th-_GA),math.sin(th-_GA))
    d=((H[0]-P[0])/b,(H[1]-P[1])/b); o=_rot(d,-_SG*math.atan2(_E,L)); T=(P[0]+L*o[0],P[1]+L*o[1])
    return _close(P,H,T,th,c,ax)
_SG=-1                                                     # side of the oleo's axis (J1 to its end) the hinge is on
TH0=_straight(0.0)['th']
def _solve_up():
    """Crank angle at which J1 reaches the gear-up position."""
    up=math.atan2(_PU[1]-_D4[1],_PU[0]-_D4[0]); f=lambda th:(lambda p:math.atan2(p[1]-_D4[1],p[0]-_D4[0]))(w(_pose(th)['P']))-up
    th=TH0; st=math.radians(0.25)
    while f(th-st)<0: th-=st
    lo,hi=th-st,th
    for _ in range(60):
        m=(lo+hi)/2
        if f(m)<0: hi=m
        else: lo=m
    return (lo+hi)/2
TRAV=_solve_up()-TH0
th0, th1 = TH0, TH0+TRAV
def poses(n=2000):
    return [dict(_pose(th0+(th1-th0)*i/n,0.0),i=i) for i in range(n+1)]
def loaded(c):
    """Gear down on the ground: crank at th0, oleo shortened by fraction c (0.15 = fully loaded, the photo pose)."""
    return dict(_straight(c),i=-1)

J2_LOCAL=(FE*_Y4, FF)        # J2 in the upper-frame part's local frame (x along D4->J1, z to the left)
def axle_point(g, back=None):
    """World point on the axle line, 'back' mm inboard of the tire's inner face (default: knuckle boss centre)."""
    J2,Q=w(g['J2']),w(g['Q']); adx,adz=_axle(J2,Q)
    s=SQ-0.2*25.4/2-(0.4+(1.2 if back is None else back))
    return (Q[0]+s*adx-SP*adz, Q[1]+s*adz+SP*adx),(adx,adz)
