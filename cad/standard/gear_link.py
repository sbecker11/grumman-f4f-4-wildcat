# Outlines of the link between the two sheave shafts: the ordered gears (module 0.2, 20 teeth) and the toothed slider between them.
# 2D, mm. The slider goes up as the gear retracts. assy2.py makes the solids; experiments/gear-slider/ has the tooth check.
import math, pathlib
here=pathlib.Path(__file__).resolve().parent
import json
from shapely.geometry import Polygon, box
from shapely import affinity
from shapely.ops import unary_union
import geom as G
M,Z,PA=0.2,20,math.radians(20); R=M*Z/2; RO=R+M; RF=R-1.25*M; RB=R*math.cos(PA); PITCH=math.pi*M
AX,AZ=G.w(G.A); UP=json.loads((here/'design.json').read_text())['up_stop']; TURN=abs(G.TRAV)*UP; TRAVEL=R*TURN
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
MARGIN=2.4; LEN=TRAVEL+2*MARGIN; BODY=0.9
W=AX-R                                                    # the slider's pitch line, from the centre
def rack():
    """Right-hand edge: teeth pointing +x, pitch line at x=0, a gap centred on z=0."""
    n=int(LEN/PITCH/2)+2; t=[box(-BODY-M*1.25,-LEN/2,-1.25*M,LEN/2)]
    w=lambda x:(PITCH/2-BACKLASH)/2-x*math.tan(PA)        # half width of a tooth, x mm outside the pitch line
    for i in range(-n,n): z=(i+.5)*PITCH; t.append(Polygon([(-1.25*M-.01,z-w(-1.25*M)),(M,z-w(M)),(M,z+w(M)),(-1.25*M-.01,z+w(-1.25*M))]))
    return unary_union(t).intersection(box(-9,-LEN/2,9,LEN/2))
SLOT_X,ROD=7.0,25.4/16; SLOT=ROD+0.10; SLOT_H=TRAVEL/2+ROD/2+0.30       # half the slot's height. The parked weight turns the arms 4.6 deg past gear down, 0.16 mm of slider
def slider():
    r=affinity.translate(rack(),W,0); s=unary_union([r,affinity.scale(r,-1,1,origin=(0,0)),box(-W+.6,-LEN/2,W-.6,LEN/2)])
    for g in (1,-1): s=s.difference(box(g*SLOT_X-SLOT/2,-SLOT_H,g*SLOT_X+SLOT/2,SLOT_H))
    return s
