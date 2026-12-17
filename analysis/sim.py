import numpy as np
n=np.linalg.norm
A=np.array([217.5,485.]); D4=np.array([141.5,784.5]); D3=np.array([225,827.5])
Pe=np.array([378,822.]); Qe=np.array([393,912.]); Pr=np.array([177,550.]); Qr=np.array([202,643.])
Y4=238.31; Y3=186.99; AX=93.77; c=186.0; k=373.27-c
def fr(P,Q):
    u=(Q-P)/n(Q-P); return u,np.array([-u[1],u[0]])
for P,Q,W,ax in [(Pe,Qe,np.array([453,920.]),np.array([50,-360.])),(Pr,Qr,np.array([267,645.]),np.array([0,-370.]))]:
    u,v=fr(P,Q); d=W-P
    print("wheel off a,b",d@u,d@v,"axis rel ang",np.degrees(np.arctan2(ax[1],ax[0])-np.arctan2(u[1],u[0]))%360)
def circ(c1,r1,c2,r2,ref):
    d=n(c2-c1)
    if d>r1+r2: d=r1+r2-1e-9
    x=(r1*r1-r2*r2+d*d)/(2*d); h=np.sqrt(max(r1*r1-x*x,0))
    e=c1+x*(c2-c1)/n(c2-c1); p=np.array([-(c2-c1)[1],(c2-c1)[0]])/n(c2-c1)
    s=[e+h*p,e-h*p]; return min(s,key=lambda q:n(q-ref))
th0=np.arctan2(*(Pe-A)[::-1]); th1=np.radians(200.5)
P=Pe.copy();Q=Qe.copy()
for i,th in enumerate(np.linspace(th0,th1,401)):
    H=A+c*np.array([np.cos(th),np.sin(th)])
    P2=circ(H,k,D4,Y4,P); Q2=circ(P2,AX,D3,Y3,Q)
    if n(P2-P)>15 or n(Q2-Q)>15: print("jump",i,np.degrees(th),P2,P); 
    P,Q=P2,Q2
    if i%50==0: print(i,round(np.degrees(th)),H.round(0),P.round(0),Q.round(0))
print("end",P,Q,"target",Pr,Qr)
