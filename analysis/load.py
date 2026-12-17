import numpy as np
n=np.linalg.norm
A=np.array([217.5,485.]); D4=np.array([141.5,784.5]); D3=np.array([225,827.5])
C6=186; C5=187.27; Y4=238.31; Y3=188; AX=93.77
P0=np.array([378,822.]); Q0=np.array([393,912.])
WA,WB,WANG,WR=112,-60,np.radians(196),183
def circ(c1,r1,c2,r2,ref):
    d=n(c2-c1); dx,dy=(c2-c1)/d
    if d>r1+r2: d=r1+r2-1e-9
    x=(r1*r1-r2*r2+d*d)/(2*d); h=np.sqrt(max(r1*r1-x*x,0)); e=c1+x*np.array([dx,dy])
    a=e+h*np.array([-dy,dx]); b=e-h*np.array([-dy,dx]); return a if n(a-ref)<n(b-ref) else b
th0=np.arctan2(*(P0-A)[::-1]); H=A+C6*np.array([np.cos(th0),np.sin(th0)])
P,Q=P0,Q0
for s in [0,5,10,15,20,25,30]:
    k=C5*(1-s/100); P=circ(H,k,D4,Y4,P); Q=circ(P,AX,D3,Y3,Q)
    u=(Q-P)/AX; v=np.array([-u[1],u[0]]); W=P+WA*u+WB*v; ang=np.arctan2(u[1],u[0])+WANG
    ax=np.array([np.cos(ang),np.sin(ang)]); tilt=np.degrees(np.arctan2(ax[0],-ax[1]))
    bottom=W[1]+WR  # approx
    print(f"oleo -{s}%: wheel center {W.round(0)}, tilt {tilt:+.1f} deg (top outboard +), wheel bottom y {W[1]+WR*np.cos(np.radians(tilt)):.0f}")
