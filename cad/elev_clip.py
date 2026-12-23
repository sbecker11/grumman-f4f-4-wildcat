# Trim the elevator hinge lines (kit_outline.json thin3[1], thin3[2]) so their tip and root edges stop at the
# stabilizer outline (top3) instead of running past it to a straight trailing-edge column. Rerun after kit_trace.py.
import json
from shapely.geometry import LineString, Polygon, Point
k=json.load(open('kit_outline.json'))
top=k['top3'][0]; P=Polygon([(p[0],p[2]) for p in top]).buffer(0)
for i in (1,2):
    pl=k['thin3'][i]; u=pl[0][1]; out=[]
    for a,b in zip(pl,pl[1:]):
        seg=LineString([(a[0],a[2]),(b[0],b[2])]); g=seg.intersection(P)
        if g.is_empty: continue
        parts=[g] if g.geom_type=='LineString' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='LineString']
        if not parts: continue
        s=max(parts,key=lambda x:x.length); c=list(s.coords)
        if Point(c[0]).distance(Point(a[0],a[2]))>Point(c[-1]).distance(Point(a[0],a[2])): c=c[::-1]
        out.append([[round(c[0][0],2),u,round(c[0][1],2)],[round(c[-1][0],2),u,round(c[-1][1],2)]])
    # stitch the pieces back into one polyline (they share the hinge corners)
    poly=[out[0][0],out[0][1]]
    for s in out[1:]:
        if s[0]!=poly[-1]: poly.append(s[0])
        poly.append(s[1])
    print(i,pl,'->',poly); k['thin3'][i]=poly
json.dump(k,open('kit_outline.json','w'),separators=(',',':'))
# make the two elevators mirror images: average the left and right lines (the traced outline is slightly lopsided)
k=json.load(open('kit_outline.json'))
L,R=k['thin3'][1],k['thin3'][2]
avg=[[round((a[0]+b[0])/2,2),a[1],round((abs(a[2])+abs(b[2]))/2,2)] for a,b in zip(L,R)]
k['thin3'][1]=[[p[0],p[1],-p[2]] for p in avg]; k['thin3'][2]=[list(p) for p in avg]
print('mirrored:',k['thin3'][1],k['thin3'][2])
json.dump(k,open('kit_outline.json','w'),separators=(',',':'))
