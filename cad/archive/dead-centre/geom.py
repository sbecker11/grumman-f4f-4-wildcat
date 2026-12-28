# EXPERIMENT dead-centre: when parked, each drive rod butts square against the top of its oleo, in line, with the hinge outside them
# (solve_dc.py). The links below J1, the parked pose and the gear-up pose are the main design's.
# Gear geometry, fitted to the real airplane at rest (US Navy photo NH 97483, head-on, parked F4F-3), with the track
# narrowed from 84.6 to 78 in to match the F4F-4 photos (imodeler front-best.jpg): the visible leg moved inward rigidly
# by 2.62 mm on the model and the hidden pivots were refitted (fit2.py with TRACK=78, warm-started from the 84.6 in design).
# Dec 21: refitted to the right-side photo of the retracted gear (LIFE, F4F in flight): stowed axle 20 deg below horizontal
# (outboard end down) and the tire's top tangent to the wing's lower surface, 0.9 mm below the fuselage centre line
# (fit2w.py with TRACK=78 TILT_T=-20 TILTW=5 TOPW=20 WING_DZ=1.5 ANG=3 D3XMIN=1.75, result fit2_stow20.json; the
# fit's simple tire disc sits 0.6 mm below the CAD tire's rounded top, hence 1.5). Struts stay within 3 deg of the photo.
# Dec 21: stance lowered 1.99 mm on the model (2.5 in): the kit's side-view drawing puts the centre line 67.3 in above the
# tire bottoms with the gear loaded (73.3 in as drawn, gear extended), against 69.8 in before. Visible leg moved up rigidly
# (fit2w.py with LEGDZ=1.99 BELLY_IN=36.69 and the same stowed targets, result fit2_stance67.json).
# Dec 22: stowed wheel refitted to the oval fuselage (62 x 56.2 in): both rim edges of the tire's outer face on the skin
# (fit_photo.py OVAL=1 FL2W=20, no tilt or wing-line target; fit2w.py warm-started from fit2_stance67, result ov1.json).
# Dec 22: crank travel cut to 97 percent of the fitted travel (was 2.1115014101387914), so the stowed tire stops nearer the skin: its outer
# face's centre 0.71 mm inside, its rim edges 0.87 (top) and 1.56 mm (bottom) proud; axle 21.9 deg below horizontal.
# Dec 25: crank pivots A moved 0.40 mm outboard (1.6004 -> 2.0000), so the two sheave shafts are 4.00 mm apart and carry a
# pair of stock 20-tooth, module 0.2 gears that make both legs move together. The crank angles were re-solved so the gear-down
# (extended) and gear-up poses are unchanged; were TH0 5.686710866079348, TRAV 2.0481563678346277. No ordered part changes.
# Layout as seen in the photo: a hidden crank A-H drives the oleo H-J1; an upper triangular frame (two upper tubes and
# the short J1-J2 member) pivots at D4 on the keel; the axle knuckle hinges on that frame at J2 and is steered by the
# lower tube pair D3-J3, whose pivot D3 is on the keel fitting under the belly (the photo's lightened plates).
# The visible down pose (J1, J2, J3, wheel, strut directions) is the photo's; the hidden pivots and strut lengths were
# fitted by fit2.py / fit_photo.py so the gear folds into a round fuselage. No patent proportions are used.
# World frame: x outboard (right leg), z up, mm at 1:32; fuselage circle centre (0, ZC), top at z = 0.
# The rest of cad/ works in "drawing units" (mm / K, y down) for historical reasons: w() converts to world.
import math
K = 25/32*25.4/366            # mm per drawing unit (wheel radius WR = 25 in tire at 1:32)
WR, WT = 183, 33              # wheel radius, reference wheel width (drawing units)
XSHIFT = 0.0
R_FUS = 24.0903125       # round fuselage radius (mm): 60.7 in full scale across, from the photo
ZC = -24.0903125         # fuselage centre height (mm)
BELLY = ZC-R_FUS
LOAD = 0.08108374956121715                   # oleo stroke used by the aircraft's weight
# fitted design (world mm / rad)
_A  = (17.399941290816834, -17.8)   # crank pivot (sheave), hidden
_D4 = (1.6063090926987158, -42.71541061732267)   # upper frame pivot, on the keel inside the fuselage
_D3 = (1.7515060871367574, -49.79878530179127)   # lower tube pivot, on the keel fitting below the belly
_C6, _C5, _Y4, _Y3, _AX = 14.5, 18.499391161819915, 20.016693597474145, 27.26887789873021, 6.067124524847006   # drive rod (A to its square end), oleo (J1 to its square end, extended), D4-J1, D3-J3, knuckle J2-J3
_E = 1.9                 # hinge H stands this far outside both rods' centre lines, on the outboard side
_PU = (9.88771685619731, -24.492175228681397)   # J1 with the gear up (the main design's)
FE, FF = 1.3354345770977862, -4.284658017780908   # J2 in the upper frame: FE*_Y4 along D4->J1, FF to its left
# TH0 (crank angle with the gear hanging, rods butted) and TRAV are solved below
BETA, SQ, SP = 1.421906379185399, 4.600000000000001, -6.300000000000004   # axle in the knuckle frame (from J3: along the axle SQ, offset SP)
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
