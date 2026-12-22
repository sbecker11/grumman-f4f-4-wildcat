# Kit part C36: the belly fairing between and behind the wheel wells (Trumpeter step 22), in airplane coordinates.
# Plan shape from the part (photo on a 1 in grid; measured length 1.4355 in, middle gap 0.6655 in, at 1:1 = kit mm):
# a small front cap, a flat strip along the centre line (under the keel web E7), and a teardrop hood that tapers to a point aft. Placed and
# its depth below the belly taken from the kit's side view: the hood's tail ends 95.0 mm aft of the propeller hub tip,
# and the drawing's belly bulges 4.9 mm at 85 mm and 3.4 mm at 90 mm. The front of the hood and the gap are hidden
# behind the main gear in the drawing.
import math, cadquery as cq
from cadquery import Vector as V
import assy2 as AM
from assy2 import ZC
IN=25.4
LEN, GAPL = 1.4355*IN, 0.6655*IN          # 36.46, 16.90 mm
CAP_L, CAP_W = 0.166*IN, 0.228*IN         # 4.2 x 5.8 mm (photo)
BAR_W, BAR_T = 0.116*IN, 1.2              # 2.95 mm wide strip
HOOD_L, HOOD_W = LEN-GAPL-CAP_L, 0.373*IN # 15.3 x 9.5 mm
BAR_T = 1.0
# the keel web's bottom edge slopes down aft at the 6 deg lean: 1.79 mm below the belly at station 60.7, 3.83 mm at 80.2
# (after the Dec 22 oval refit raised D3 1.3 mm)
def web_bot(a): return 1.79+(a-60.7)*(3.83-1.79)/(80.2-60.7)
TAIL_A = 95.0                             # hood tail, mm aft of the hub tip
RZ = 62*25.4/32/2; BELLY = ZC-RZ          # oval fuselage bottom
def y_of(a):                              # airplane cad y (front +) of a station a mm aft of the hub tip
    plate_mid_air = -(AM.Y_AFT+AM.PLATE_T/2)-AM.GEAR_AFT
    return plate_mid_air + (79.1+AM.GEAR_AFT) - a
A_HOOD = TAIL_A-HOOD_L; A_GAP0 = A_HOOD-GAPL; A_FRONT = A_GAP0-CAP_L
HOOD_D = web_bot(A_HOOD)+BAR_T   # hood front face flush with the strip under the keel web (the side view gives ~5.3)
CAP_D = web_bot(A_GAP0)+BAR_T    # cap's back face flush with the strip too
def _section(y, w, d, n=16, over=0.6):
    pts=[(-w, BELLY+over)]+[(-w*math.cos(math.pi*i/(2*n)) if i<=n else 0, 0) for i in range(0)]
    pts=[(w*math.cos(math.pi*i/n), BELLY-d*math.sin(math.pi*i/n)) for i in range(n+1)]
    pts=[(pts[0][0],BELLY+over)]+pts+[(pts[-1][0],BELLY+over)]
    return cq.Wire.makePolygon([V(x,y,z) for x,z in pts],close=True)
def hood():
    ws=[]
    for i in range(13):
        t=min(i/12,0.985); w=HOOD_W/2*(1-t**1.6)**0.7; d=HOOD_D*(1-t**2.5)
        ws.append(_section(y_of(A_HOOD+t*HOOD_L), max(w,0.15), max(d,0.1)))
    return cq.Solid.makeLoft(ws,True)
def cap():
    ws=[_section(y_of(A_FRONT+CAP_L*t), CAP_W/2*math.sqrt(max(1-(1-t)**2,0.02)), CAP_D*math.sqrt(max(1-(1-t)**2,0.02))) for t in (0,0.25,0.5,0.75,1.0)]
    return cq.Solid.makeLoft(ws,True)
def bar():
    """Strip under the keel web's bottom edge, cap to hood, following its 6 deg slope."""
    a0,a1=A_FRONT+CAP_L*0.5,A_HOOD+1.0
    pts=[(y_of(a0),BELLY-web_bot(a0)),(y_of(a1),BELLY-web_bot(a1)),(y_of(a1),BELLY-web_bot(a1)-BAR_T),(y_of(a0),BELLY-web_bot(a0)-BAR_T)]
    return cq.Workplane('YZ').polyline(pts).close().extrude(BAR_W/2,both=True).val()
def c36(keel=None):
    """keel: the keel web in airplane coordinates; its ends get sockets in the cap and the hood (0.1 mm clear)."""
    s=hood().fuse(cap()).fuse(bar())
    if keel is not None:
        for dx in (-0.1,0,0.1): s=s.cut(keel.translate(V(dx,0,0)))
        s=s.cut(keel.translate(V(0,0,0.1)))
    return s
def keel_air():
    lib=AM.library(AM.DRILL_D,AM.DRILL_D); return AM.to_air(AM.frame(lib,AM.plate(AM.DRILL_D))['keel_e7'])
if __name__=='__main__':
    s=c36(keel_air()); bb=s.BoundingBox()
    print('C36: hood %.1f-%.1f, gap %.1f-%.1f, cap from %.1f mm aft of hub tip; bbox y %.2f..%.2f (%.2f long) x %.2f wide, %.2f below belly; vol %.1f'%(
        A_HOOD,TAIL_A,A_GAP0,A_HOOD,A_FRONT,bb.ymin,bb.ymax,bb.ylen,bb.xlen,BELLY-bb.zmin,s.Volume()))
