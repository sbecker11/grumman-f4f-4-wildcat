# Can the two ordered gears (module 0.2, 20 teeth) link the standard design's sheave shafts, which are 32 mm apart?
# A flat slider between them, toothed on both edges like two racks back to back, moves up and down and turns them in opposite directions.
# Checks the teeth against each other over the whole travel, then writes gear_link_slider.step/.stl and slider.svg.  Needs cadquery and shapely.
import math, pathlib, sys
here=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(here.parents[1]/'standard'))
import json, cadquery as cq
from cadquery import exporters
from shapely.geometry import Polygon, box
from shapely import affinity
from shapely.ops import unary_union
import geom as G
M,Z,PA=0.2,20,math.radians(20); R=M*Z/2; RO=R+M; RF=R-1.25*M; RB=R*math.cos(PA); PITCH=math.pi*M
AX,AZ=G.w(G.A); UP=json.loads((here.parents[1]/'standard/design.json').read_text())['up_stop']; TURN=abs(G.TRAV)*UP; TRAVEL=R*TURN
BACKLASH=0.04                                             # taken off each slider tooth's width
def gear(turn=0.0):
    """Involute gear outline, a tooth centred on +x at turn 0."""
    inv=lambda a:math.tan(a)-a; half=math.pi/(2*Z)+inv(PA); pts=[]
    for i in range(Z):
        c=2*math.pi*i/Z; side=[]
        for k in range(9):
            r=max(RB,RF)+(RO-max(RB,RF))*k/8; side.append((r,half-inv(math.acos(min(1,RB/r)))))
        side=[(RF,side[0][1])]+side
        pts+=[(r*math.cos(c-t),r*math.sin(c-t)) for r,t in side]+[(r*math.cos(c+t),r*math.sin(c+t)) for r,t in side[::-1]]
    return affinity.rotate(Polygon(pts).buffer(0),turn,origin=(0,0),use_radians=True)
MARGIN=1.6; LEN=TRAVEL+2*MARGIN; BODY=0.9
W=AX-R                                                    # the slider's pitch line, from the centre
def rack():
    """Right-hand edge: teeth pointing +x, pitch line at x=0, a gap centred on z=0."""
    n=int(LEN/PITCH/2)+2; t=[box(-BODY-M*1.25,-LEN/2,-1.25*M,LEN/2)]
    w=lambda x:(PITCH/2-BACKLASH)/2-x*math.tan(PA)        # half width of a tooth, x mm outside the pitch line
    for i in range(-n,n): z=(i+.5)*PITCH; t.append(Polygon([(-1.25*M-.01,z-w(-1.25*M)),(M,z-w(M)),(M,z+w(M)),(-1.25*M-.01,z+w(-1.25*M))]))
    return unary_union(t).intersection(box(-9,-LEN/2,9,LEN/2))
SLOT_X,ROD=7.0,25.4/16; SLOT=ROD+0.10
def slider():
    r=affinity.translate(rack(),W,0); s=unary_union([r,affinity.scale(r,-1,1,origin=(0,0)),box(-W+.6,-LEN/2,W-.6,LEN/2)])
    for g in (1,-1): s=s.difference(unary_union([box(g*SLOT_X-SLOT/2,-TRAVEL/2-.3,g*SLOT_X+SLOT/2,TRAVEL/2+.3)]).buffer(0))
    return s
def check(dx=0.0,n=400):
    """Largest overlap and the free play, with each gear dx further out than designed."""
    s=affinity.translate(rack(),W,0); worst=0; g0=gear(); play=[]
    for i in range(n+1):
        z=-TRAVEL/2+TRAVEL*i/n; a=z/R                      # slider up by z: the right gear's inner side moves up with it, so it turns by -z/R
        g=affinity.translate(affinity.rotate(affinity.rotate(g0,180,origin=(0,0)),-a,origin=(0,0),use_radians=True),AX+dx,0); r=affinity.translate(s,0,z); worst=max(worst,g.intersection(r).area)
        if i%50==0:
            lo=[next((k*.002 for k in range(400) if g.intersection(affinity.translate(r,0,q*k*.002)).area>2e-4),.8) for q in (1,-1)]; play.append(sum(lo))
    return worst,min(play),max(play)
if __name__=='__main__':
    print('shafts %.2f mm apart; each turns %.1f deg; slider travels %.2f mm; slider %.1f wide x %.1f tall, pitch %.3f'%(2*AX,math.degrees(TURN),TRAVEL,2*W+2*M,LEN,PITCH))
    for dx in (-.10,-.05,0,.05,.1,.15,.2,.25,.3): w,a,b=check(dx); print('gear %+.2f mm out: overlap %.4f mm2, play at the teeth %.2f to %.2f mm = %.1f deg of shaft'%(dx,w,a,b,math.degrees(b/R)))
    s=slider(); print(s.geom_type,s.is_valid,round(s.area,1)); p=s if s.geom_type=='Polygon' else max(s.geoms,key=lambda q:q.area)
    wp=cq.Workplane('XY').polyline(list(p.exterior.coords)[:-1]).close()
    for h in p.interiors: wp=wp.polyline(list(h.coords)[:-1]).close()
    b=wp.extrude(2.0).val(); print('valid',b.isValid(),b.Volume()); exporters.export(cq.Workplane().add(b),str(here/'gear_link_slider.step')); exporters.export(cq.Workplane().add(b),str(here/'gear_link_slider.stl'),tolerance=0.003,angularTolerance=.05)
