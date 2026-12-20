# Printed parts, v3 (photo-fitted gear): flat links in fore/aft layers. Units mm.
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

def flat_tri(L,j2,hd,boss=0.0,bside=1):
    """Upper frame (one of a fore/aft pair): eyes at D4 (origin), J1 (L,0) and J2 (j2 = local x,z), joined by bars like
    the photo's two upper tubes and the short J1-J2 member. Thickness TL centred on y=0; optional bearing boss at D4 on
    the bside face, reaching across to the pivot plate."""
    def bar(p,q):
        dx,dz=q[0]-p[0],q[1]-p[1]; l=math.hypot(dx,dz); a=math.degrees(math.atan2(dz,dx))
        return box(0,l,-TL/2,TL/2,-LW,LW).rotate(V(0,0,0),V(0,1,0),-a).translate(V(p[0],0,p[1]))
    O=(0.0,0.0); J1=(L,0.0); J2=(j2[0],j2[1])
    s=fuse(eye(0,TL),eye(0,TL,x=J1[0]),eye(0,TL,x=J2[0],z=J2[1]),bar(O,J1),bar(O,J2),bar(J1,J2))
    if boss>0: s=s.fuse(cyl(RB,(0,bside*(TL/2-0.05) if bside>0 else -(TL/2-0.05)-boss-0.05,0),(0,1,0),boss+0.05))
    for x,z in (O,J1,J2): s=s.cut(yhole(x,z,hd))
    return s

ID432=0.125*25.4-2*WALL_T            # 2.46 mm
_OL=C5*K*(1-LOAD)-2*OLEO_SH          # shoulder-to-shoulder gap at full load
OLEO_CYL=round(_OL-0.6,2)            # 1/16 cylinder, glued on the cap: stops 0.6 mm short of the foot at full load
OLEO_PISTON=round(_OL-0.4-0.25,2)    # 0.020 rod showing beyond the foot's shoulder: 0.25 mm short of the cap plug at full load (plus 1.0 mm in the foot)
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
    """Axle knuckle 2 (local: J2 at origin, X toward Q = J3). Two side plates in layer 1 from J2 to Q (it hinges on
    the upper frame at J2), a centre web from Q down to the axle boss (the axle sits below and outboard of Q, as on
    the real airplane), and bosses at Q that the lower-tube links bear on. Pins at J2 and Q go straight through."""
    g=loaded(0.0); P=w(g['J2']); Q=w(g['Q']); L=AX*K
    ux=(Q[0]-P[0])/L; uz=(Q[1]-P[1])/L
    loc=lambda vx,vz:(vx*ux+vz*uz, -vx*uz+vz*ux)
    Xw,adw=axle_point(g); X=loc(Xw[0]-P[0],Xw[1]-P[1]); al=loc(*adw)
    yi=Y_L1-TL/2                                          # 2.13: inner face of the side plates
    plates=[fuse(eye(s*Y_L1,TL),eye(s*Y_L1,TL,x=L),box(0,L,s*Y_L1-TL/2,s*Y_L1+TL/2,-RE,RE)) for s in (1,-1)]
    hubQ=cyl(RE+0.1,(L,-yi,0),(0,1,0),2*yi)
    dx,dz=X[0]-L,X[1]; dl=math.hypot(dx,dz); ang=math.degrees(math.atan2(dz,dx))
    web=box(0,dl,-yi,yi,-0.9,0.9).rotate(V(0,0,0),V(0,1,0),-ang).translate(V(L,0,0))
    t_face=1.2                                            # boss runs to 0.4 mm (washer) short of the tire's inner face
    boss=cyl(1.25,(X[0]-0.9*al[0],0,X[1]-0.9*al[1]),(al[0],0,al[1]),0.9+t_face)
    qb=[cyl(RB,(L,sg*(Y_L1+TL/2-0.05) if sg>0 else -(Y_L3-TL/2),0),(0,1,0),(Y_L3-TL/2)-(Y_L1+TL/2)+0.05) for sg in (1,-1)]
    s=fuse(*plates,hubQ,web,boss,*qb)
    s=s.cut(yhole(0,0,hd)).cut(yhole(L,0,hd))                            # P and Q pins (through)
    s=s.cut(cyl(axle_hd/2,(X[0]-1.5*al[0],0,X[1]-1.5*al[1]),(al[0],0,al[1]),t_face+3))   # axle bore, open toward the wheel
    return s, dict(L=L,al=al,X=X,t_face=t_face)

def plate(hd, wheel_cut=None):
    from shapely.geometry import MultiPoint
    pts=[w(p) for p in (A,)]; pts+=[(-x,z) for x,z in pts]
    # bulkhead: the kit's backplate, 1.7265 x 1.8055 in (43.85 x 45.86 mm), sitting flush on the inside of the
    # fuselage bottom (its lower edge on the skin), modelled as an ellipse of those sizes
    from shapely.geometry import Point
    from shapely import affinity
    BP_W,BP_H,SKIN=1.7265*25.4,1.8055*25.4,0.35
    poly=affinity.scale(Point(0,0).buffer(1.0,quad_segs=64),BP_W/2,BP_H/2).buffer(0)
    poly=affinity.translate(poly,0,BELLY+SKIN+BP_H/2)
    s=cq.Workplane('XZ').polyline(list(poly.exterior.coords)[:-1]).close().extrude(-PLATE_T).val()
    if wheel_cut is not None: s=s.cut(wheel_cut)
    for x,z in pts: s=s.cut(yhole(x,z,hd))
    return s

E7_LEN=0.882*25.4      # keel web length, fore and aft (22.4 mm, like the kit's E7)
E7_T=1.0               # web thickness
Y_AFT=10.715625+0.3    # front face of the round bulkhead: just aft of the wheel wells (well radius + 0.3 mm)
def _ears_web(hd,centres,z_web0,z_web1,ear_top=None,ear_bot=None):
    """A vertical fore/aft web on the centre line from the bulkhead forward, with an ear in each link-side plane
    (|y| = Y_PIN .. Y_PIN+PLATE_T) carrying fore/aft pins at the given (x,z) centres (mirrored to both legs)."""
    from shapely.geometry import MultiPoint
    y_front=Y_AFT-E7_LEN
    web=box(-E7_T/2,E7_T/2,y_front,Y_AFT,min(z_web0,z_web1),max(z_web0,z_web1))
    pts=[(x,z) for x,z in centres]+[(-x,z) for x,z in centres]
    if ear_top is not None: pts+=[(0,ear_top)]
    if ear_bot is not None: pts+=[(0,ear_bot)]
    ear=MultiPoint(pts).convex_hull.buffer(2.0,quad_segs=12)
    pl=cq.Workplane('XZ').polyline(list(ear.exterior.coords)[:-1]).close().extrude(-PLATE_T).val()
    s=fuse(web,pl.translate(V(0,Y_PIN,0)),pl.translate(V(0,-Y_PIN-PLATE_T,0)))
    for x,z in pts[:2*len(centres)]: s=s.cut(yhole(x,z,hd))
    return s
# Keel slider layers: slider plates, fixed slotted guides (and the drive arm, high up), drive rod
Y_L5=Y_PIN+PLATE_T+CLR+TL/2         # 6.53 keel slider plates (carry both legs' D3 shafts)
Y_L6=Y_L5+TL/2+CLR+TL/2              # 7.48 slotted guide plates (fixed) ; drive arm on the right sheave shaft
Y_L7=Y_L6+TL/2+CLR+TL/2              # 8.43 drive rod (drive arm pin Cp -> slider pin G), fore side only
GX=3.2; GZ=GDZ                       # slider side guide pins: x = +-GX, level with the centre pin G (at the slider's top, always inside the fuselage)
SLOT_W=DRILL_D+0.1
def _slider_pts(d3z):
    d3=w(D3); return [(d3[0],d3z),(-d3[0],d3z),(GX,d3z-GZ),(-GX,d3z-GZ),(0.0,d3z-GDZ)]
WEB_TOP=BELLY+13.2                   # keel web reaches up to here, above the risen slider, so the web and both guides stay one piece
def keel_e7(hd):
    """Fixed keel web (the kit's E7): carries both legs' upper-frame pivots D4 in its ears, and the two slotted guide
    plates (front and back) that the keel slider's top pins ride in. Everything fixed sits inside the fuselage, above
    the belly skin. The web is notched in the slider plates' layer, below the bridge at its top."""
    from shapely.geometry import MultiPoint, box as sbox
    d4=w(D4); bot=d4[1]-1.6
    yf=-(Y_L6+TL/2); web=box(-E7_T/2,E7_T/2,yf,Y_AFT,bot,WEB_TOP)
    dn=w(D3)[1]; up=dn+LIFT; top_up=up-GZ+1.0+CLR
    for sy in (1,-1):                                   # notch for the slider plates (layer L5) up to the risen slider's top
        y0,y1=sorted((sy*(Y_PIN+PLATE_T),sy*(Y_L6-TL/2)))
        web=web.cut(box(-1,1,y0,y1,bot-1,top_up))
    ear=MultiPoint([(d4[0],d4[1]),(-d4[0],d4[1]),(0,d4[1]+1.5)]).convex_hull.buffer(1.6,quad_segs=12)
    epl=cq.Workplane('XZ').polyline(list(ear.exterior.coords)[:-1]).close().extrude(-PLATE_T).val()
    s=fuse(web,epl.translate(V(0,Y_PIN,0)),epl.translate(V(0,-Y_PIN-PLATE_T,0)))
    for x in (d4[0],-d4[0]): s=s.cut(yhole(x,d4[1],hd))
    pz0,pz1=dn-GZ,up-GZ                                 # guide pins, gear down -> gear up
    rr=sbox(-(GX+0.6),pz0-SLOT_W/2-0.5+0.6,GX+0.6,WEB_TOP-0.6).buffer(0.6,quad_segs=8)   # bottom edge 0.5 mm below the lowest slot end, still above the skin
    gp=cq.Workplane('XZ').polyline(list(rr.exterior.coords)[:-1]).close().extrude(-TL).val()   # y 0..TL
    for sx in (0.0,GX,-GX):
        sl=box(sx-SLOT_W/2,sx+SLOT_W/2,-30,30,pz0,pz1).fuse(cyl(SLOT_W/2,(sx,-30,pz0),(0,1,0),60)).fuse(cyl(SLOT_W/2,(sx,-30,pz1),(0,1,0),60))
        gp=gp.cut(sl)
    for yy in (Y_L6-TL/2,-Y_L6-TL/2): s=s.fuse(gp.translate(V(0,yy,0)))
    for sy in (1,-1):                                   # the centre slot runs through the web's edge strip too (the web ends in the guides' layer)
        y0,y1=sorted((sy*(Y_L6-TL/2-CLR),sy*(Y_L6+TL/2+1)))
        sl=box(-SLOT_W/2,SLOT_W/2,y0,y1,pz0,pz1).fuse(cyl(SLOT_W/2,(0,y0,pz0),(0,1,0),y1-y0)).fuse(cyl(SLOT_W/2,(0,y0,pz1),(0,1,0),y1-y0))
        s=s.cut(sl)
    return s.clean()
def slider_plate(hd):
    """Keel slider plate (one front, one back, joined by the two D3 shafts): the lower pivots D3 of both legs at its
    bottom corners; along its top, two side guide pins and the centre pin G (which also takes the drive rod). It slides
    down out of the guide only when the gear comes down; with the gear up it is entirely inside the fuselage."""
    from shapely.geometry import MultiPoint, Point
    from shapely.ops import unary_union
    dn=w(D3)[1]; pts=_slider_pts(dn)
    c=[Point(p).buffer(RE+0.2 if i<2 else 1.0,quad_segs=12) for i,p in enumerate(pts)]
    hull=unary_union(c).convex_hull     # lower pivots at the bottom corners, guide pins along the top
    s=cq.Workplane('XZ').polyline(list(hull.exterior.coords)[:-1]).close().extrude(TL/2,both=True).val()
    for p in pts: s=s.cut(yhole(p[0],p[1],hd))
    return s
def spine_web(hd):
    """Spine web: the same at the top of the bulkhead, its ears carrying both legs' crank (sheave) shafts A."""
    a=w(A); s=_ears_web(hd,[a],a[1]-2.6,ZC+R_FUS-0.6,ear_top=ZC+R_FUS-2.8)   # ears stay 0.8 mm inside the skin
    return s.cut(box(-1.0,1.0,-(Y_L1+TL/2+CLR),Y_L1+TL/2+CLR,ZC+R_FUS-6.4,ZC+R_FUS+1.0))   # notch at the top centre: the stowed oleo caps and crank ends meet here

# Triangular plate on each lower-tube link (the photo's lightened plates, kit part C35): measured on the photo in the
# loaded pose, belly-relative (x outboard, z up), and carried rigidly by the lower tube so it folds up with it.
FIN_PHOTO=[(3.5,-3.4),(13.2,-6.9),(10.5,-17.8)]
FIN_HOLES=[((8.6,-7.6),1.25),((10.2,-12.0),0.9)]      # lightening holes (centre, radius), same frame
def _to_link(p):
    g=loaded(0.15); d3=w(D3); q=w(g['Q']); L=math.hypot(q[0]-d3[0],q[1]-d3[1]); ux,uz=(q[0]-d3[0])/L,(q[1]-d3[1])/L
    x,z=p[0],p[1]+BELLY
    return ((x-d3[0])*ux+(z-d3[1])*uz, -(x-d3[0])*uz+(z-d3[1])*ux)
def lower_link(L,hd):
    """Lower tube link with its triangular plate (same thickness and layer as the link)."""
    s=flat_link(L,hd)
    pts=[_to_link(p) for p in FIN_PHOTO]
    fin=cq.Workplane('XZ').polyline(pts).close().extrude(TL/2,both=True).val()
    for c,r in FIN_HOLES:
        cl=_to_link(c); fin=fin.cut(cyl(r,(cl[0],-TL,cl[1]),(0,1,0),2*TL))
    return s.fuse(fin).clean().cut(yhole(0,0,hd))
