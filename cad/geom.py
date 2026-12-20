# Gear geometry, fitted to the real airplane at rest (US Navy photo NH 97483, head-on, parked F4F-3).
# The visible down pose (oleo bottom J1 = P, knuckle J3 = Q, wheel, member directions) is taken from the photo;
# the hidden pivots (crank A, upper-tube pivot D4, keel pivot D3) and the strut lengths were fitted by
# fit2.py / fit_photo.py so the gear folds into a round fuselage. No patent proportions are used.
# World frame: x outboard (right leg), z up, mm at 1:32; fuselage circle centre (0, ZC), top at z = 0.
# The rest of cad/ works in "drawing units" (mm / K, y down) for historical reasons: w() converts to world.
import math
K = 25/32*25.4/366            # mm per drawing unit (wheel radius WR = 25 in tire at 1:32)
WR, WT = 183, 33              # wheel radius, reference wheel width (drawing units)
XSHIFT = 0.0
R_FUS = 24.0903125       # round fuselage radius (mm): 60.7 in full scale across, from the photo
ZC = -24.0903125         # fuselage centre height (mm)
LOAD = 0.15                   # oleo stroke used by the aircraft's weight
# fitted design (world mm / rad)
_A  = (3.317734012717665, -37.7623200385721)
_D4 = (1.5796535858886607, -33.261490791361396)
_D3 = (6.073598658983471, -45.641260447190284)
_C6, _C5, _Y4, _Y3, _AX = 17.050795233035238, 15.859393711839346, 28.017154084804037, 29.00624657801295, 13.551752654177248
TH0, TRAV = 6.275053057637628, 1.6451578917046166     # crank angle on the ground, crank travel to gear-up
BETA, SQ, SP = 1.1203492711202403, 4.600000000000001, -6.299999999999997   # wheel axle in the knuckle frame (from J3, axle along +SQ, offset SP)
S1, S2 = 1.0, 1.0         # assembly branches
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
def _pose(th,c):
    H=(_A[0]+_C6*math.cos(th),_A[1]+_C6*math.sin(th))
    P=_circ(H,_C5*(1-c),_D4,_Y4,S1); Q=_circ(P,_AX,_D3,_Y3,S2)
    ux,uz=(Q[0]-P[0])/_AX,(Q[1]-P[1])/_AX; cb,sb=math.cos(BETA),math.sin(BETA)
    adx,adz=ux*cb-uz*sb,ux*sb+uz*cb
    Wc=(Q[0]+SQ*adx-SP*adz, Q[1]+SQ*adz+SP*adx)          # tire mid-plane centre
    off=0.4-WT*K/2+0.2*25.4/2                            # assy2: mid-plane = W + (WASHER - WT*K/2 + TIRE_W/2)*ad
    Wr=(Wc[0]-off*adx, Wc[1]-off*adz)
    ang=math.atan2(-adz,adx)-math.pi/2                   # assy2.wheel_solid: ad = (cos(ang+90), -sin(ang+90))
    return dict(th=th,H=dr(H),P=dr(P),Q=dr(Q),W=dr(Wr),ang=ang,c=c)
def poses(n=2000):
    return [dict(_pose(th0+(th1-th0)*i/n,0.0),i=i) for i in range(n+1)]
def loaded(c):
    """Gear down on the ground: crank at th0, oleo shortened by fraction c (0.15 = fully loaded, the photo pose)."""
    return dict(_pose(th0,c),i=-1)
P0=_pose(th0,0)['P']; Q0=_pose(th0,0)['Q']
def axle_point(g, back=None):
    """World point on the axle line, 'back' mm inboard of the tire's inner face (default: knuckle boss centre)."""
    P,Q=w(g['P']),w(g['Q']); ux,uz=(Q[0]-P[0])/_AX,(Q[1]-P[1])/_AX
    cb,sb=math.cos(BETA),math.sin(BETA); adx,adz=ux*cb-uz*sb,ux*sb+uz*cb
    s=SQ-0.2*25.4/2-(0.4+(1.2 if back is None else back))
    return (Q[0]+s*adx-SP*adz, Q[1]+s*adz+SP*adx),(adx,adz)
