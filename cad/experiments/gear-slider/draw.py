# slider.png: the gear link at both ends of its travel, seen from the tail.  Needs matplotlib and shapely.
import math, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from shapely import affinity
from gear_slider import *
fig,ax=plt.subplots(1,3,figsize=(15,5.2),gridspec_kw=dict(width_ratios=[1,1,.62])); g0=gear()
def poly(a,p,fc,z=2):
    for q in (p.geoms if hasattr(p,'geoms') else [p]):
        from matplotlib.path import Path; from matplotlib.patches import PathPatch; import numpy as np
        v=[];c=[]
        for r in [q.exterior,*q.interiors]: k=list(r.coords); v+=k; c+=[Path.MOVETO]+[Path.LINETO]*(len(k)-2)+[Path.CLOSEPOLY]
        a.add_patch(PathPatch(Path(np.array(v),c),fc=fc,ec='#123',lw=.5,zorder=z))
def scene(a,z,t):
    s=affinity.translate(slider(),0,z); poly(a,s,'#a9cdf5'); th=z/R
    r=affinity.translate(affinity.rotate(g0,math.pi-th,origin=(0,0),use_radians=True),AX,0); l=affinity.scale(r,-1,1,origin=(0,0))
    for q,x,d in ((r,AX,math.pi-th),(l,-AX,th)):
        poly(a,q,'#e3b341',3); a.add_patch(plt.Circle((x,0),25.4/32,fc='#b98a1e',ec='#123',lw=.5,zorder=4)); a.plot([x,x+1.7*math.cos(d)],[0,1.7*math.sin(d)],c='#c22',lw=2,zorder=5)
    for x in (-SLOT_X,SLOT_X): a.add_patch(plt.Circle((x,0),ROD/2,fc='#666',ec='#123',lw=.5,zorder=4))
    a.set_title(t,fontsize=12); a.set_aspect('equal'); a.set_axis_off()
scene(ax[0],-TRAVEL/2,'Gear down: slider at the bottom'); scene(ax[1],TRAVEL/2,'Gear up: slider %.1f mm higher'%TRAVEL); scene(ax[2],0,'The teeth, close up')
for a in ax[:2]: a.set_xlim(-19,19); a.set_ylim(-8.5,8.5)
ax[2].set_xlim(12.6,18.6); ax[2].set_ylim(-3.6,3.6); ax[0].annotate('ordered gear\non the shaft',(-16,-2.3),(-18.6,-7.6),fontsize=9,arrowprops=dict(arrowstyle='-')); ax[0].annotate('guide rod in its slot',(7,0),(2,6),fontsize=9,arrowprops=dict(arrowstyle='-'))
plt.tight_layout(); plt.savefig(here/'slider.png',dpi=100)
