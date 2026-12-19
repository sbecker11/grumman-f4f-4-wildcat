import glob, numpy as np, trimesh, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
from mpl_toolkits.mplot3d.art3d import Poly3DCollection
COL={'plate':(0.78,0.78,0.74),'wheel':(0.22,0.22,0.24),'hw':(0.70,0.74,0.80),'part':(0.93,0.80,0.45)}
def kind(n):
    if 'plate' in n: return 'plate'
    if 'wheel' in n: return 'wheel'
    if any(t in n for t in ('pin','sp_','tube','axle','shaft')): return 'hw'
    return 'part'
def draw(ax,meshes,elev,azim,title,lim):
    L=np.array([0.3,-0.5,0.8]); L/=np.linalg.norm(L)
    for n,m in meshes:
        c=np.array(COL[kind(n)]); sh=0.45+0.55*np.clip(np.abs(m.face_normals@L),0,1)
        pc=Poly3DCollection(m.triangles,facecolors=np.clip(c[None,:]*sh[:,None],0,1),edgecolor='none',linewidth=0)
        if kind(n)=='plate': pc.set_alpha(0.35)
        ax.add_collection3d(pc)
    ax.set_xlim(*lim[0]); ax.set_ylim(*lim[1]); ax.set_zlim(*lim[2]); ax.set_box_aspect([lim[0][1]-lim[0][0],lim[1][1]-lim[1][0],lim[2][1]-lim[2][0]])
    ax.view_init(elev=elev,azim=azim); ax.set_axis_off(); ax.set_title(title,fontsize=13)
lim=((-26,26),(-12,12),(-62,-14))
fig=plt.figure(figsize=(18,11),dpi=110)
for j,(tag,lab) in enumerate((('gear_down','Gear down'),('half_way','Half way'),('gear_up','Gear up'))):
    ms=[(f.split('__')[1][:-4],trimesh.load(f)) for f in sorted(glob.glob(f'assembly/_{tag}__*.stl'))]
    draw(fig.add_subplot(2,3,j+1,projection='3d',proj_type='ortho'),ms,0,-90,lab+' - front view',lim)
    draw(fig.add_subplot(2,3,j+4,projection='3d',proj_type='ortho'),ms,22,-58,lab+' - from front-left, above',lim)
plt.tight_layout(); plt.savefig('assembly_views.png'); print('ok')
