# Put this folder's backplate (parts2.plate, drilled by assy2.frame) into its anim_data2.json, without repeating the sweep.
#   cd <design folder> ; python3 <path>/plate_only.py
import sys,os,json,base64,numpy as np
sys.path.insert(0,os.getcwd())
import assy2 as AM
b64=lambda a:base64.b64encode(a.tobytes()).decode()
s=AM.frame(AM.library(AM.DRILL_D,AM.DRILL_D),AM.plate(AM.DRILL_D))['plate_aft']; vs,ts=s.tessellate(0.02,0.25)
d=json.load(open('anim_data2.json')); p=d['fixed']['plate_aft']; o=np.frombuffer(base64.b64decode(p['v']),np.float32).reshape(-1,3); v=np.array([[q.x,q.y,q.z] for q in vs],np.float32)
p.update(v=b64(v),t=b64(np.array(ts,np.uint32))); json.dump(d,open('anim_data2.json','w'))
print('backplate was',o.min(0).round(2),o.max(0).round(2),'now',v.min(0).round(2),v.max(0).round(2))
