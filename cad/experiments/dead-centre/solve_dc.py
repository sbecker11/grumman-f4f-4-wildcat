# Dead-centre fit: put the crank pivot A on the line of the parked (loaded) strut, at the height of the kit's outer sprockets,
# so that A, H and J1 are in line when the gear carries weight. Reads the main design's geom.py; prints the constants for geom.py here.
import sys, math, importlib.util, numpy as np
sp=importlib.util.spec_from_file_location('main_geom',sys.argv[1]); G=importlib.util.module_from_spec(sp); sp.loader.exec_module(G)
f=lambda g,k:np.array(G.w(g[k])); d4=np.array(G.w(G.D4)); r4=G._Y4
ZA,R,TRAVEL=-20.5,13.5,1.5          # height of A; crank length; oleo travel left by the uncut 9.53 mm springs
gl,gu=G.loaded(G.LOAD),G.poses(1)[-1]; Pl,Pu,Hl=f(gl,'P'),f(gu,'P'),f(gl,'H'); u=(Hl-Pl)/np.linalg.norm(Hl-Pl)
s=(ZA-Pl[1])/u[1]; A=Pl+u*s; Ll=s-R; L=Ll+TRAVEL; H=Pl+u*Ll
th0=math.atan2(*(H-A)[::-1])%(2*math.pi)
d=Pu-A; q=np.linalg.norm(d); x=(R*R-L*L+q*q)/(2*q); y=math.sqrt(R*R-x*x); e=d/q; n=np.array([-e[1],e[0]]); Hu=A+x*e-y*n
th1=math.atan2(*(Hu-A)[::-1])%(2*math.pi)
while th1>th0: th1-=2*math.pi
print(repr(dict(A=[float(v) for v in A],C6=R,C5=float(L),LOAD=float(TRAVEL/L),TH0=th0,TRAV=th1-th0)))
