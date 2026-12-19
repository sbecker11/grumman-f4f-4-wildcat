import numpy as np, trimesh, matplotlib, json
matplotlib.use('Agg'); import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
items=[('crank_6_link','Crank 6 link  x4'),('yoke_4_link','Yoke 4 link  x4'),('yoke_3_link','Yoke 3 link  x4'),
       ('oleo_end','Oleo end (cap and foot)  x4'),('axle_bracket_2','Axle bracket 2  x2'),('pivot_plate_8_9','Pivot plate (bulkheads 8, 9)  x2')]
fig=plt.figure(figsize=(16,9.5),dpi=110)
L=np.array([0.4,-0.6,0.7]); L/=np.linalg.norm(L)
for k,(n,t) in enumerate(items):
    m=trimesh.load(f'print/{n}.stl'); m.apply_translation(-m.bounds.mean(0))
    ax=fig.add_subplot(2,3,k+1,projection='3d',proj_type='ortho')
    sh=0.4+0.6*np.clip(np.abs(m.face_normals@L),0,1)
    ax.add_collection3d(Poly3DCollection(m.triangles,facecolors=np.clip(np.array([0.93,0.80,0.45])[None,:]*sh[:,None],0,1),edgecolor='none'))
    r=np.abs(m.bounds).max()*1.05; ax.set_xlim(-r,r); ax.set_ylim(-r,r); ax.set_zlim(-r,r); ax.set_box_aspect([1,1,1])
    ax.view_init(elev=28,azim=-62 if 'plate' not in n else -75); ax.set_axis_off()
    e=m.extents; ax.set_title(f'{t}\n{e[0]:.1f} x {e[1]:.1f} x {e[2]:.1f} mm',fontsize=12)
plt.tight_layout(); plt.savefig('printed_parts.png'); print('ok')
