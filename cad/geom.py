# Patent geometry (Fig. 1 drawing units, 300 dpi) -> model mm, gear poses
import math
K = 25/32*25.4/366            # mm per drawing unit: patent wheel (2*183) = 25 in tire at 1:32
A=(217.5,485); D4=(141.5,784.5); D3=(225,827.5)
C6,C5,Y4,Y3,AX = 186,187.27,238.31,188,93.77
P0=(378,822); Q0=(393,912)
WA,WB,WANG,WR,WT = 112,-60,math.radians(196),183,33
th0=math.atan2(P0[1]-A[1],P0[0]-A[0]); th1=math.radians(197.03)
# ---- build geometry (departs from the patent so the stowed wheel tilts 22.3 deg to follow the round fuselage):
# crank pivot A moved 80 units (4.34 mm) outboard, yoke-4 pivot D4 moved 80 units inboard; hinge 16, P0 and Q0
# in the gear-down pose are unchanged, so crank 6 and yoke 4 lengths are re-derived; up-stop at 111 deg of crank travel.
_H0=(A[0]+C6*math.cos(th0),A[1]+C6*math.sin(th0))
A=(A[0]+80,A[1]); D4=(D4[0]-80,D4[1])
C6=math.hypot(_H0[0]-A[0],_H0[1]-A[1]); Y4=math.hypot(P0[0]-D4[0],P0[1]-D4[1])
th0=math.atan2(_H0[1]-A[1],_H0[0]-A[0]); th1=th0+math.radians(111.0)
def hyp(a,b): return math.hypot(a[0]-b[0],a[1]-b[1])
def circ(c1,r1,c2,r2,ref):
    d=hyp(c1,c2); dx=(c2[0]-c1[0])/d; dy=(c2[1]-c1[1])/d
    if d>r1+r2: d=r1+r2-1e-9
    x=(r1*r1-r2*r2+d*d)/(2*d); h=math.sqrt(max(r1*r1-x*x,0))
    ex=c1[0]+x*dx; ey=c1[1]+x*dy; a=(ex-h*dy,ey+h*dx); b=(ex+h*dy,ey-h*dx)
    return a if hyp(a,ref)<hyp(b,ref) else b
def poses(n=2000):
    out=[]; P=P0; Q=Q0
    for i in range(n+1):
        th=th0+(th1-th0)*i/n
        H=(A[0]+C6*math.cos(th),A[1]+C6*math.sin(th))
        P=circ(H,C5,D4,Y4,P); Q=circ(P,AX,D3,Y3,Q)
        ux=(Q[0]-P[0])/AX; uy=(Q[1]-P[1])/AX; nx=-uy; ny=ux
        W=(P[0]+WA*ux+WB*nx,P[1]+WA*uy+WB*ny); ang=math.atan2(uy,ux)+WANG
        out.append(dict(i=i,th=th,H=H,P=P,Q=Q,W=W,ang=ang))
    return out
XSHIFT = 2.019   # each leg moved outboard (mm) so the stowed, tilted tire lies on the fuselage skin
R_FUS = 28.001   # round fuselage radius (mm): wheel well spans 0..45 deg below horizontal, 1/32 in around the tire
ZC = -28.161     # fuselage centre height (mm)
def w(p):  # drawing (x right, y down) -> world (x outboard, z up), mm
    return (p[0]*K + XSHIFT, -p[1]*K)

def loaded(c):
    """Gear down on the ground: crank locked at th0, oleo shortened by fraction c (0.15 = fully loaded)."""
    H=(A[0]+C6*math.cos(th0),A[1]+C6*math.sin(th0))
    P=circ(H,C5*(1-c),D4,Y4,P0); Q=circ(P,AX,D3,Y3,Q0)
    ux=(Q[0]-P[0])/AX; uy=(Q[1]-P[1])/AX; nx=-uy; ny=ux
    W=(P[0]+WA*ux+WB*nx,P[1]+WA*uy+WB*ny); ang=math.atan2(uy,ux)+WANG
    return dict(i=-1,th=th0,H=H,P=P,Q=Q,W=W,ang=ang,c=c)
