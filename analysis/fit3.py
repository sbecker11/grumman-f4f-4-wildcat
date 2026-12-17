import numpy as np
n=np.linalg.norm
A=np.array([217.5,485.]); D4=np.array([141.5,784.5]); D3=np.array([225,827.5])
Pe=np.array([378,822.]); Qe=np.array([393,912.]); Pr=np.array([177,550.]); Qr=np.array([202,643.])
Y4=(n(D4-Pe)+n(D4-Pr))/2; Y3=(n(D3-Qe)+n(D3-Qr))/2; AX=(n(Pe-Qe)+n(Pr-Qr))/2
S=n(A-Pe)  # crank+coupler, toggle at extension
# choose crank c so retracted P is reachable with hinge near top center: |A-Pr| = 
print("Y4",Y4,"Y3",Y3,"AX",AX,"c+k",S,"|A-Pr|",n(A-Pr))
def circ(c1,r1,c2,r2,ref):
    d=n(c2-c1); 
    if d>r1+r2 or d<abs(r1-r2): return None
    x=(r1*r1-r2*r2+d*d)/(2*d); h=np.sqrt(max(r1*r1-x*x,0))
    e=c1+x*(c2-c1)/d; p=np.array([-(c2-c1)[1],(c2-c1)[0]])/d
    s=[e+h*p,e-h*p]; return min(s,key=lambda q:n(q-ref))
for c in [175,185,191,200]:
    k=S-c
    # hinge retracted: circle A,c & Pr,k ; pick upper one (smaller y)
    d=n(Pr-A); x=(c*c-k*k+d*d)/(2*d); h=np.sqrt(c*c-x*x); e=A+x*(Pr-A)/d; p=np.array([-(Pr-A)[1],(Pr-A)[0]])/d
    H=[e+h*p,e-h*p]; Hr=min(H,key=lambda q:q[1])
    th0=np.arctan2(*(Pe-A)[::-1]); th1=np.arctan2(*(Hr-A)[::-1])
    # crank rotates which way? extended dir ~64.7deg (down-right). retracted toward up-left.
    print(c,k,"Hr",Hr,"th0",np.degrees(th0),"th1",np.degrees(th1))
