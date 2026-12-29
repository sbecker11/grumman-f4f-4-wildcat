# Can the two ordered gears (module 0.2, 20 teeth) link the standard design's sheave shafts, which are 32 mm apart?
# A flat slider between them, toothed on both edges like two racks back to back, moves up and down and turns them in opposite directions.
# Checks the teeth against each other over the whole travel, then writes gear_link_slider.step/.stl and slider.svg.  Needs cadquery and shapely.
import math, pathlib, sys
here=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(here.parents[1]/'standard'))
import cadquery as cq
from cadquery import exporters
from gear_link import *
here=pathlib.Path(__file__).resolve().parent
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
