# Printed parts, v2: flat links in fore/aft layers. Units mm.
import math, cadquery as cq
from cadquery import Solid, Vector as V
from geom import *

PIN_D=0.039*25.4; DRILL_D=0.040*25.4; PRINT_D=1.00   # 0.039" (1 mm) music wire, #60 drill, 1.0 mm printed (service minimum)
T332,T532=0.093*25.4,0.15625*25.4; WALL_T=0.014*25.4
ID532=T532-2*WALL_T                  # 3.26 mm
RE=1.10; TL=0.80; LW=0.80             # eye radius, link thickness, link half-width
RB=0.85                              # bearing boss radius (replaces the tube spacers)
CLR=0.15
R_OLEO=T532/2                        # 1.98
# half-side layers |y| (centres)
Y_L1=R_OLEO+CLR+TL/2                 # 2.53 crank bars (H..A) and bracket plates (P..Q)
Y_L2=Y_L1+TL/2+CLR+TL/2              # 3.48 yoke 4 (P..D4) ; spacer at Q
Y_L3=Y_L2+TL/2+CLR+TL/2              # 4.43 yoke 3 (Q..D3)
Y_PIN=Y_L3+TL/2+CLR                  # 4.98 plate inner face
PLATE_T=1.0
OLEO_SH=2.0                          # oleo end shoulder from the pin centre
OLEO_TUBE=C5*K-2*OLEO_SH

def cyl(r,p,d,L): return Solid.makeCylinder(r,L,V(*p),V(*d).normalized())
def box(x0,x1,y0,y1,z0,z1): return Solid.makeBox(x1-x0,y1-y0,z1-z0,V(x0,y0,z0))
def yhole(x,z,hd,y0=-30,y1=30): return cyl(hd/2,(x,y0,z),(0,1,0),y1-y0)
def fuse(*s):
    r=s[0]
    for t in s[1:]: r=r.fuse(t)
    return r.clean()
def eye(y,t,x=0,z=0,r=RE): return cyl(r,(x,y-t/2,z),(0,1,0),t)

def flat_link(L,hd,boss=0.0):
    """Flat link, pin-to-pin L, centred on y=0 (thickness TL). Optional bearing boss on the +y face
    at the x=0 eye, reaching across to the pivot plate (replaces a spacer)."""
    s=fuse(eye(0,TL),eye(0,TL,x=L),box(0,L,-TL/2,TL/2,-LW,LW))
    if boss>0: s=s.fuse(cyl(RB,(0,TL/2-0.05,0),(0,1,0),boss+0.05))
    return s.cut(yhole(0,0,hd)).cut(yhole(L,0,hd))

ID432=0.125*25.4-2*WALL_T            # 2.46 mm
OLEO_CYL=2.8                         # 1/16 cylinder, glued on the cap (fixed length)
OLEO_PISTON=4.0                      # 1/16 rod piston: length showing beyond the foot's shoulder (plus 1.0 mm in the foot's socket)
ROD_D=0.020*25.4                     # 0.020" music wire
GLAND=1.0                            # 1/16 brass tube sleeve glued inside the bottom of the cylinder; the rod slides in it
T116=0.0625*25.4; ID116=T116-2*WALL_T  # 1.59 / 0.88 mm
ID332=T332-2*WALL_T                  # 1.65 mm
R_BARREL=0.0625*25.4/2               # oleo end fittings match the 1/16 cylinder
PLUG=1.0
def oleo_end(hd, plug_d=None, plug=PLUG, socket_d=None):
    """Oleo cap / foot: round barrel (OD = 3/32 tube) with a cross hole and a short plug for the tube it carries."""
    r=R_BARREL; plug_d=plug_d or ID332  # (see oleo_cap)
    # small rounded end (r=RE) so the two hinge-16 ends pass each other near the centre line when retracted
    s=fuse(cyl(RE,(0,-r,0),(0,1,0),2*r), Solid.makeCone(RE-0.05,r,1.45,V(-0.25,0,0),V(1,0,0)), cyl(r,(1.15,0,0),(1,0,0),OLEO_SH-1.15),
           *([cyl(plug_d/2-0.06,(OLEO_SH-0.1,0,0),(1,0,0),plug+0.1)] if plug>0 else []))
    if socket_d: s=s.cut(cyl(socket_d/2,(OLEO_SH-1.0,0,0),(1,0,0),1.2))   # blind socket for the piston rod
    return s.cut(yhole(0,0,hd))
def oleo_cap(hd): return oleo_end(hd, 0.0625*25.4-2*WALL_T, 0.4)   # carries the 1/16 cylinder; short plug leaves room for the piston rod
def oleo_foot(hd): return oleo_end(hd, plug=0, socket_d=1.0)   # 1/32 rod glued in a 1.0 mm socket (service minimum hole)

def bracket(hd, axle_hd):
    """Axle bracket 2 (local: P at origin, X toward Q). Two side plates in layer 1,
    a centre block at Q carrying the wheel axle on the patent line, stub pins at Q from each side."""
    g=poses(4)[0]; P=w(g['P']); Q=w(g['Q']); L=AX*K
    ux=(Q[0]-P[0])/L; uz=(Q[1]-P[1])/L
    loc=lambda vx,vz:(vx*ux+vz*uz, -vx*uz+vz*ux)
    a=g['ang']+math.pi/2; al=loc(math.cos(a),-math.sin(a))
    W=w(g['W']); Wl=loc(W[0]-P[0],W[1]-P[1])
    if (Wl[0]-L)*al[0]+Wl[1]*al[1]<0: al=(-al[0],-al[1])
    t_face=(Wl[0]-L)*al[0]+Wl[1]*al[1]-WT*K/2-0.25       # from Q along the axle to 0.25 short of the wheel
    yi=Y_L1-TL/2                                          # 2.13: inner face of the side plates
    plates=[fuse(eye(s*Y_L1,TL),eye(s*Y_L1,TL,x=L),box(0,L,s*Y_L1-TL/2,s*Y_L1+TL/2,-RE,RE)) for s in (1,-1)]
    blk=fuse(cyl(RE+0.1,(L,-yi,0),(0,1,0),2*yi),
             cyl(1.15,(L-0.6*al[0],0,-0.6*al[1]),(al[0],0,al[1]),0.6+t_face))
    qb=[cyl(RB,(L,sg*(Y_L1+TL/2-0.05) if sg>0 else -(Y_L3-TL/2),0),(0,1,0),(Y_L3-TL/2)-(Y_L1+TL/2)+0.05) for sg in (1,-1)]
    s=fuse(*plates,blk,*qb)
    s=s.cut(yhole(0,0,hd))                                               # P pin (through)
    for sg in (1,-1):                                                    # Q stub pins: blind, stop 0.75 mm from the axle bore
        y0=sg*(axle_hd/2+0.55); s=s.cut(cyl(hd/2,(L,min(y0,sg*10),0),(0,1,0),abs(sg*10-y0)))
    s=s.cut(cyl(axle_hd/2,(L-1.2*al[0],0,-1.2*al[1]),(al[0],0,al[1]),t_face+3))   # axle bore, open toward the wheel
    return s, dict(L=L,al=al,t_face=t_face)

def plate(hd, wheel_cut=None):
    from shapely.geometry import MultiPoint
    pts=[w(p) for p in (A,D4,D3)]; pts+=[(-x,z) for x,z in pts]
    hull=MultiPoint(pts).convex_hull.buffer(2.8,quad_segs=12)
    # barrel outline: straight sides, top and bottom bowed outward like the fuselage's round cross-section
    from shapely.geometry import Polygon
    x0,z0,x1,z1=hull.bounds; SAG=3.5; n=24
    top=[(x0+(x1-x0)*i/n, z1+SAG*math.sin(math.pi*i/n)) for i in range(n+1)]
    bot=[(x1-(x1-x0)*i/n, z0-SAG*math.sin(math.pi*i/n)) for i in range(n+1)]
    poly=Polygon(top+bot).buffer(-1.0).buffer(1.0)          # small round corners
    s=cq.Workplane('XZ').polyline(list(poly.exterior.coords)[:-1]).close().extrude(-PLATE_T).val()
    if wheel_cut is not None: s=s.cut(wheel_cut)
    for x,z in pts: s=s.cut(yhole(x,z,hd))
    return s
