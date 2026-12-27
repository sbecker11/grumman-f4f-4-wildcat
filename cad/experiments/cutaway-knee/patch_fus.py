# Merge the fuselage shell, wheel wells and belly slots (fus_mesh.json) into anim_data2.json for the page
import json
d=json.load(open('anim_data2.json')); f=json.load(open('fus_mesh.json'))
for n,m in f['meshes'].items(): d['fixed'][n]=m
d['fus']={k:f[k] for k in ('R','RX','RZ','ZC','RW','tilt','well','slot','well_edges')}
json.dump(d,open('anim_data2.json','w')); print('fus merged',d['fus'])
# stance numbers for the page note
import geom as G, assy2 as AM
g=G.loaded(G.LOAD); wl,Wc,ad=AM.wheel_solid(AM.library(AM.DRILL_D,AM.DRILL_D),g)
d['fus']['track']=round(2*Wc[0],3); d['fus']['belly']=round((G.ZC-f['RZ'])-d['ground_z'],3)
json.dump(d,open('anim_data2.json','w')); print('stance',d['fus']['track'],d['fus']['belly'])
