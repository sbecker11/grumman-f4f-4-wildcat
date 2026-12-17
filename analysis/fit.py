import numpy as np
A=np.array([52,293.]); Be=np.array([77,333.]); Ce=np.array([96,395.])
L1=np.linalg.norm(Be-A); L2=np.linalg.norm(Ce-Be)
d=np.array([-40,-10.]);d/=np.linalg.norm(d); Br=A+L1*d
v=np.array([50,340.])-Br; v/=np.linalg.norm(v); Cr=Br+L2*v
def frame(B,C):
    u=(C-B)/np.linalg.norm(C-B); n=np.array([-u[1],u[0]]); return u,n
def pt(B,C,a,p):
    u,n=frame(B,C); return B+a*u+p*n
target=np.array([33,368.])
best=None
for a in np.linspace(0.5*L2,1.2*L2,71):
  for p in np.linspace(-40,40,81):
    Ee=pt(Be,Ce,a,p); Er=pt(Br,Cr,a,p)
    M=(Ee+Er)/2; s=Er-Ee
    # D on perp bisector, closest to target
    t=np.array([-s[1],s[0]]); t/=np.linalg.norm(t)
    D=M+t*np.dot(target-M,t)
    R=np.linalg.norm(D-Ee)
    # simulate
    th0=np.arctan2(*(Be-A)[::-1]); th1=np.arctan2(*(Br-A)[::-1])
    if th1<th0: th1+=2*np.pi
    LBE=np.linalg.norm(Ee-Be); ok=True; prev=Ee; minang=180
    for th in np.linspace(th0,th1,200):
        B=A+L1*np.array([np.cos(th),np.sin(th)])
        dd=np.linalg.norm(D-B)
        if dd>LBE+R or dd<abs(LBE-R): ok=False;break
        x=(LBE**2-R**2+dd**2)/(2*dd); h=np.sqrt(max(LBE**2-x*x,0))
        e0=B+x*(D-B)/dd; perp=np.array([-(D-B)[1],(D-B)[0]])/dd
        c=[e0+h*perp,e0-h*perp]; E=min(c,key=lambda q:np.linalg.norm(q-prev))
        if np.linalg.norm(E-prev)>8: ok=False;break
        # transmission angle
        ang=np.degrees(np.arccos(np.clip(np.dot((B-E),(D-E))/np.linalg.norm(B-E)/np.linalg.norm(D-E),-1,1)))
        minang=min(minang,ang,180-ang); prev=E
    if not ok or np.linalg.norm(prev-Er)>1: continue
    cost=np.linalg.norm(D-target)-0.3*minang
    if best is None or cost<best[0]: best=(cost,a,p,D,R,minang)
print("L1",L1,"L2",L2,"Br",Br,"Cr",Cr); print(best)
