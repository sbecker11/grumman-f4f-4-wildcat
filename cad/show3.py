import json, sys, numpy as np, fit_photo as F, math
d=json.load(open(sys.argv[1])); v=np.array(d['v']); s1,s2=d['s1'],d['s2']
Ax,Az,D4x,D4z,D3x,D3z,C6,C5,Y4,Y3,AX,th0,trav,beta,sq,sp,fe,ff=v
BW=F.ZC-F.R; rel=lambda p:'(%.2f, %.2f)'%(p[0],p[1]-BW)
def pose(th,c):
    H=(Ax+C6*math.cos(th),Az+C6*math.sin(th)); P=F.circ(H[0],H[1],C5*(1-c),D4x,D4z,Y4,s1)[:2]
    ex,ez=(P[0]-D4x)/Y4,(P[1]-D4z)/Y4; J2=(D4x+fe*Y4*ex-ff*ez,D4z+fe*Y4*ez+ff*ex)
    Q=F.circ(J2[0],J2[1],AX,D3x,D3z,Y3,s2)[:2]
    ux,uz=(Q[0]-J2[0])/AX,(Q[1]-J2[1])/AX; cb,sb=math.cos(beta),math.sin(beta); adx,adz=ux*cb-uz*sb,ux*sb+uz*cb
    Wc=(Q[0]+sq*adx-sp*adz,Q[1]+sq*adz+sp*adx); return dict(H=H,J1=P,J2=J2,J3=Q,W=Wc,ad=(adx,adz))
if __name__=='__main__':
    print('pivots (belly-relative mm): A',rel((Ax,Az)),'D4',rel((D4x,D4z)),'D3',rel((D3x,D3z)))
    print('crank %.2f  oleo %.2f ext / %.2f loaded  upper tube D4-J1 %.2f  lower tube %.2f  knuckle J2-J3 %.2f  crank travel %.0f deg'%(C6,C5,C5*.85,Y4,Y3,AX,math.degrees(trav)))
    for name,(th,c) in (('loaded',(th0,.15)),('flight',(th0,0)),('half',(th0+trav/2,0)),('stowed',(th0+trav,0))):
        g=pose(th,c); print(f"{name:7s}", ' '.join(f"{k}{rel(g[k])}" for k in ('H','J1','J2','J3','W')), 'tilt %.1f'%math.degrees(math.atan2(g['ad'][1],g['ad'][0])))
