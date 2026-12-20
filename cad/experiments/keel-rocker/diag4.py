import json, sys, math, numpy as np
import fit_photo_mk as F, fit4 as T
d=json.load(open(sys.argv[1])); z=np.array(d['z']); v,s1,s2=T.build(z)
Ax,Az,D4x,D4z,D3x,D3z,C6,C5,Y4,Y3,AX,th0,trav,beta,sq,sp,fe,ff,Kx,Kz,rc,phc,s3=v[:23]; cov=v[23:]
R,ZC=F.R,F.ZC; BW=ZC-R
cp0=(Ax+rc*math.cos(th0+phc),Az+rc*math.sin(th0+phc)); Ld=math.dist((D3x,D3z),cp0); Lr=math.dist((D3x,D3z),(Kx,Kz))
mins=dict(margin=9,cp_r=-9,d3x=99,covr=-9); worst=None
for k in range(0,101):
    th=th0+trav*k/100
    cp=(Ax+rc*math.cos(th+phc),Az+rc*math.sin(th+phc)); x3,z3,m3=F.circ(cp[0],cp[1],Ld,Kx,Kz,Lr,s3)
    H=(Ax+C6*math.cos(th),Az+C6*math.sin(th)); Px,Pz,m1=F.circ(H[0],H[1],C5,D4x,D4z,Y4,s1)
    ex,ez=(Px-D4x)/Y4,(Pz-D4z)/Y4; J2=(D4x+fe*Y4*ex-ff*ez,D4z+fe*Y4*ez+ff*ex); Qx,Qz,m2=F.circ(J2[0],J2[1],AX,x3,z3,Y3,s2)
    m=min(m1,m2,m3)
    if m<mins['margin']: mins['margin']=m; worst=(k,round(m1,3),round(m2,3),round(m3,3))
    mins['cp_r']=max(mins['cp_r'],math.hypot(cp[0],cp[1]-ZC)-R); mins['d3x']=min(mins['d3x'],x3)
    if k==100:
        tl=math.dist((x3,z3),(Qx,Qz)); tu=((Qx-x3)/tl,(Qz-z3)/tl)
        rs=[math.hypot(x3+a*tu[0]-b*tu[1],z3+a*tu[1]+b*tu[0]-ZC)-R for a,b in zip(cov[0::2],cov[1::2])]
        mins['covr']=max(rs); print('stowed D3 (%.2f,%.2f) belly-rel, r-R %.2f'%(x3,z3-BW,math.hypot(x3,z3-ZC)-R))
print({k:round(x,2) for k,x in mins.items()},'worst transmission (k, oleo/frame, knuckle/lower, drive/rocker):',worst)
print('K (%.2f,%.2f) r-R %.2f | rocker %.2f drive %.2f rc %.2f'%(Kx,Kz-BW,math.hypot(Kx,Kz-ZC)-R,Lr,Ld,rc))
