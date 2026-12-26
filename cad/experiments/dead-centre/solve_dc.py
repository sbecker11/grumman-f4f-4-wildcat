# Dead-centre fit with butted rods: pivot A on the line of the parked strut (LEAN degrees more upright than the photo-fitted strut
# of the main design, which moves the pivots out and the two knees apart), and the hinge H a distance E outside both rods' centre lines, on the outboard side.
# Usage: python3 solve_dc.py ../../geom.py  -> the constants in geom.py here
import sys, math, importlib.util, numpy as np
sp=importlib.util.spec_from_file_location('main_geom',sys.argv[1]); G=importlib.util.module_from_spec(sp); sp.loader.exec_module(G)
f=lambda g,k:np.array(G.w(g[k])); d4=np.array(G.w(G.D4)); r4=G._Y4
ZA,R,TRAVEL,E,LEAN=-17.8,14.5,1.5,1.9,5.0       # height of A; rod, A to its square end; oleo travel; hinge offset; lean
gl,gu=G.loaded(G.LOAD),G.poses(1)[-1]; Pl,Pu,Hl=f(gl,'P'),f(gu,'P'),f(gl,'H')
v=(Hl-Pl)/np.linalg.norm(Hl-Pl); t=-math.radians(LEAN); u=np.array([v[0]*math.cos(t)-v[1]*math.sin(t),v[0]*math.sin(t)+v[1]*math.cos(t)])
A=Pl+u*(ZA-Pl[1])/u[1]; L=np.linalg.norm(A-Pl)-R+TRAVEL
print(repr(dict(A=[float(x) for x in A],R=R,L=float(L),E=E,TRAVEL=TRAVEL,Pu=[float(x) for x in Pu])))
