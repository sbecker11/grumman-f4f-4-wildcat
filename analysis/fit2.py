import numpy as np
A=np.array([52,293.]); Be=np.array([77,333.]); Ce=np.array([96,395.])
L1=np.linalg.norm(Be-A); L2=np.linalg.norm(Ce-Be)
th0=np.arctan2(*(Be-A)[::-1])
def pt(B,C,a,p):
    u=(C-B)/np.linalg.norm(C-B); n=np.array([-u[1],u[0]]); return B+a*u+p*n
target=np.array([33,368.])
best=None
for thr in np.radians(np.arange(180,206,4)):
  Br=A+L1*np.array([np.cos(thr),np.sin(thr)])
  th1=thr
  for phi in np.radians(np.arange(60,96,4)):   # retracted strut direction (from +x, y down): 90 = vertical
    Cr=Br+L2*np.array([np.cos(phi),np.sin(phi)])
    W=Cr  # wheel near axle; need inside hull-ish: x of axle 35..62, y 300..360
    if not (35<Cr[0]<62 and 300<Cr[1]<360): continue
    for a in np.linspace(0.3*L2,1.1*L2,33):
      for p in np.linspace(-30,30,25):
        Ee=pt(Be,Ce,a,p); Er=pt(Br,Cr,a,p)
        M=(Ee+Er)/2; s=Er-Ee
        t=np.array([-s[1],s[0]]); t/=np.linalg.norm(t)
        for k in np.linspace(-40,40,17):
          D=M+t*(np.dot(target-M,t)+k)
          if not (-5<D[0]<70 and 330<D[1]<395): continue
          R=np.linalg.norm(D-Ee)
          LBE=np.linalg.norm(Ee-Be)
          # angle of E relative to coupler line
          ok=True; prev=Ee; minang=180; maxtilt=0
          ue=(Ce-Be)/L2; ne=np.array([-ue[1],ue[0]])
          for th in np.linspace(th0,th1,120):
            B=A+L1*np.array([np.cos(th),np.sin(th)])
            dd=np.linalg.norm(D-B)
            if dd>LBE+R-1e-6 or dd<abs(LBE-R)+1e-6: ok=False;break
            x=(LBE**2-R**2+dd**2)/(2*dd); h=np.sqrt(LBE*LBE-x*x)
            e0=B+x*(D-B)/dd; pp=np.array([-(D-B)[1],(D-B)[0]])/dd
            E=min([e0+h*pp,e0-h*pp],key=lambda q:np.linalg.norm(q-prev))
            if np.linalg.norm(E-prev)>6: ok=False;break
            prev=E
            # coupler orientation: E in coupler frame at (a,p) -> recover u
            v=E-B; ang_v=np.arctan2(v[1],v[0]); off=np.arctan2(p,a)
            uang=ang_v-off
            tilt=abs(np.degrees(uang)-90)
            maxtilt=max(maxtilt,tilt)
            c=np.dot(B-E,D-E)/np.linalg.norm(B-E)/np.linalg.norm(D-E)
            g=np.degrees(np.arccos(np.clip(c,-1,1))); minang=min(minang,g,180-g)
          if not ok or np.linalg.norm(prev-Er)>1.5 or minang<20: continue
          cost=maxtilt+0.3*np.linalg.norm(D-target)
          if best is None or cost<best[0]:
            best=(cost,maxtilt,minang,np.degrees(thr),np.degrees(phi),a,p,D,R,LBE,Br,Cr)
print(best)
