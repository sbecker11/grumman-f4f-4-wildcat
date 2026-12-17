import numpy as np
n=np.linalg.norm
A=np.array([217.5,485.]); D4=np.array([141.5,784.5]); D3=np.array([225,827.5])
C6=186; C5=187.27; Y4=238.31; AX=93.77
P0=np.array([378,822.]); Q0=np.array([393,912.])
WA,WB,WANG,WR,WT=112,-60,np.radians(196),183,33
def circ(c1,r1,c2,r2,ref):
    d=n(c2-c1); dx,dy=(c2-c1)/d
    if d>r1+r2: d=r1+r2-1e-9
    x=(r1*r1-r2*r2+d*d)/(2*d); h=np.sqrt(max(r1*r1-x*x,0)); e=c1+x*np.array([dx,dy])
    a=e+h*np.array([-dy,dx]); b=e-h*np.array([-dy,dx]); return a if n(a-ref)<n(b-ref) else b
def hullx(y): return 303.0
def run(Y3,th1=np.radians(215),N=3000):
    th0=np.arctan2(*(P0-A)[::-1]); P,Q=P0.copy(),Q0.copy(); out=[]
    for th in np.linspace(th0,th1,N):
        H=A+C6*np.array([np.cos(th),np.sin(th)]); P=circ(H,C5,D4,Y4,P); Q=circ(P,AX,D3,Y3,Q)
        u=(Q-P)/AX; v=np.array([-u[1],u[0]]); W=P+WA*u+WB*v; ang=np.arctan2(u[1],u[0])+WANG
        ax=np.array([np.cos(ang),np.sin(ang)])  # up the wheel
        tilt=np.degrees(np.arctan2(ax[0],-ax[1]))  # + = top leans outboard
        # outermost x of wheel (rounded rect) approx: corners
        perp=np.array([-ax[1],ax[0]])
        pts=[W+s*(WR-WT)*ax+t*WT*perp for s in(-1,1) for t in(-1,1)]
        xmax=max(p[0] for p in pts)+0; xmin=min(p[0] for p in pts)
        out.append((np.degrees(th),W,tilt,xmin,xmax,P,Q))
    return out
for Y3 in [186.99]:
    o=run(Y3)
    for r in o[::150]: print(round(r[0],1),r[1].round(0),round(r[2],1),round(r[3]),round(r[4]))
print("---scan")
best=None
for Y3 in np.arange(183,191.01,0.5):
    o=run(Y3,np.radians(205),1500)
    for r in o:
        if r[0]<185: continue
        c=abs(r[2])+abs(r[4]-305)*0.5
        if best is None or c<best[0]: best=(c,Y3,r[0],r[1],r[2],r[3],r[4])
print(best)
o=run(186.99,np.radians(205),3000)
r=min([r for r in o if r[0]>185],key=lambda r:abs(r[2])+abs(r[4]-305)*0.5); print("Y3 orig best",r[0],r[1],r[2],r[4])
