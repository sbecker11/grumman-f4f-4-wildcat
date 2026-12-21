import os
# Fit the gear linkage to the real airplane at rest (US Navy photo NH 97483, head-on, parked) while keeping
# the patent topology: crank A-H, oleo H-P, yoke 4 D4-P, axle bracket P-Q, yoke 3 D3-Q, wheel on an axle through Q.
# World frame: x outboard (right leg), z up, mm at 1:32. Fuselage circle centre (0, ZC), top of the fuselage at z = 0.
# Usage: python3 fit_photo.py [phi_deg] [seed] [maxiter]   -> fit_photo.json
import math, json, sys, itertools
import numpy as np
from numba import njit, prange
from scipy.optimize import differential_evolution, minimize

IN = 25.4/32                     # mm on the model per full-scale inch
TIRE_R = 183*(25/32*25.4/366)    # 9.922 mm (25 in tire)
TIRE_W = 0.2*25.4
SQ_MID = 5.445                   # Q to tire mid-plane along the axle (as built now)

# ---- targets measured on the photo (full-scale inches; see measurements/photo-targets.md)
FUS_W_IN = 60.7                  # fuselage width at the gear station
PARW = float(os.environ.get('PARW','0'))
TILT_T = float(os.environ.get('TILT_T','-20')); TILTW = float(os.environ.get('TILTW','0'))
TOPSIDE = os.environ.get('TOPSIDE','0')=='1'
WING_DZ = float(os.environ.get('WING_DZ','0.9')); TOPW = float(os.environ.get('TOPW','0'))   # wing lower surface: this far below the fuselage centre line (mm)            # weight of the 'stowed wheel parallel to the skin' rule (0 = off)
TRACK_IN = float(os.environ.get('TRACK','84.6'))                  # tire centre to tire centre
BELLY_IN = 39.2                  # belly (keel) to ground, loaded
PHI = math.radians(float(sys.argv[1]) if len(sys.argv)>1 and __name__=='__main__' else 52.0)
R = FUS_W_IN/2*IN; ZC = -R; BELLY = ZC-R; GROUND = BELLY-BELLY_IN*IN
WC_DOWN = np.array([TRACK_IN/2*IN, GROUND+TIRE_R])
D_OUT = math.sqrt(R**2-TIRE_R**2)          # stowed tire outer face: its rim edge just reaches the skin
AX_UP = np.array([math.cos(PHI),-math.sin(PHI)])
WC_UP = np.array([0,ZC]) + (D_OUT-TIRE_W/2)*AX_UP
RW = TIRE_R+25.4/32                         # well radius about the stowed axle
LOAD = 0.15
import os
WX=float(os.environ.get('WX','60')); WL=float(os.environ.get('WL','60')); WP=float(os.environ.get('WP','100'))
NL, NR = 6, 40

@njit
def circ(c1x,c1z,r1,c2x,c2z,r2,s):
    dx=c2x-c1x; dz=c2z-c1z; d=math.hypot(dx,dz)
    if d<1e-9: return 0.0,0.0,-10.0
    m=min(r1+r2-d, d-abs(r1-r2))
    if m<=0: return 0.0,0.0,m
    x=(r1*r1-r2*r2+d*d)/(2*d); h=math.sqrt(max(r1*r1-x*x,0.0))
    ux=dx/d; uz=dz/d
    return c1x+x*ux-s*h*uz, c1z+x*uz+s*h*ux, min(h/min(r1,r2),1.0)

@njit
def seg_rect(p0x,p0z,p1x,p1z,wx,wz,ax,az,half_w,half_t):
    best=1e9; tx=-az; tz=ax
    for i in range(9):
        f=i/8.0; x=p0x+(p1x-p0x)*f; z=p0z+(p1z-p0z)*f
        dx=x-wx; dz=z-wz
        a=abs(dx*ax+dz*az)-half_w; b=abs(dx*tx+dz*tz)-half_t
        if a>0 or b>0: d=math.hypot(max(a,0.0),max(b,0.0))
        else: d=max(a,b)
        if d<best: best=d
    return best

@njit
def cross_bad(p0x,p0z,p1x,p1z,R,ZC,ux,uz,cx,cz,rmax):
    # number of places a segment crosses the fuselage circle outside the wheel-well opening
    dx=p1x-p0x; dz=p1z-p0z; fx=p0x; fz=p0z-ZC
    a=dx*dx+dz*dz; b=2*(fx*dx+fz*dz); c=fx*fx+fz*fz-R*R; disc=b*b-4*a*c
    if disc<0 or a<1e-12: return 0
    r=math.sqrt(disc); n=0
    for t in ((-b-r)/(2*a),(-b+r)/(2*a)):
        if t>=0 and t<=1:
            x=p0x+t*dx; z=p0z+t*dz; ex=x-cx; ez=z-cz
            perp=abs(-ex*uz+ez*ux); along=ex*ux+ez*uz
            if not ((perp<=rmax and along>0) or (z<=cz and x>=1.6)): n+=1   # well opening, or the belly slot below it
    return n

@njit
def seg_seg(a0,a1,b0,b1,c0,c1,d0,d1):
    best=1e9
    for i in range(11):
        f=i/10.0; px=a0+(b0-a0)*f; pz=a1+(b1-a1)*f
        ex=d0-c0; ez=d1-c1; L2=ex*ex+ez*ez
        t=0.0 if L2<1e-12 else max(0.0,min(1.0,((px-c0)*ex+(pz-c1)*ez)/L2))
        dd=math.hypot(px-(c0+t*ex),pz-(c1+t*ez))
        if dd<best: best=dd
    for i in range(11):
        f=i/10.0; px=c0+(d0-c0)*f; pz=c1+(d1-c1)*f
        ex=b0-a0; ez=b1-a1; L2=ex*ex+ez*ez
        t=0.0 if L2<1e-12 else max(0.0,min(1.0,((px-a0)*ex+(pz-a1)*ez)/L2))
        dd=math.hypot(px-(a0+t*ex),pz-(a1+t*ez))
        if dd<best: best=dd
    return best

@njit
def cost1(v,s1,s2,R,ZC,GROUND,wdx,wdz,wux,wuz,aux,auz,RW,TIRE_W,TIRE_R,detail,WB,MASK=2047):
    Ax,Az,D4x,D4z,D3x,D3z,C6,C5,Y4,Y3,AX,th0,trav,beta,sq=v[0],v[1],v[2],v[3],v[4],v[5],v[6],v[7],v[8],v[9],v[10],v[11],v[12],v[13],v[14]
    sp=v[15] if v.shape[0]>15 else 0.0
    # keel rocker: D3 rides on a rocker K-D3 driven from a point on the crank (rc, phc) by a drive link
    mk=v.shape[0]>=23
    Kx=v[18] if mk else 0.0; Kz=v[19] if mk else 0.0; rc=v[20] if mk else 0.0; phc=v[21] if mk else 0.0; s3=v[22] if mk else 1.0
    ncv=(v.shape[0]-23)//2 if mk else 0              # cover-plate corners in the lower-tube frame (from D3 toward J3)
    Cp0x=Ax+rc*math.cos(th0+phc); Cp0z=Az+rc*math.sin(th0+phc)
    Ld=math.hypot(D3x-Cp0x,D3z-Cp0z); Lr=math.hypot(D3x-Kx,D3z-Kz)
    fe=v[16] if v.shape[0]>17 else -1.0
    ff=v[17] if v.shape[0]>17 else 0.0
    pen=0.0; cb=math.cos(beta); sb=math.sin(beta)
    out=np.zeros(8); eL=0.0; eU=0.0; aL=0.0; aU=0.0
    n=NL+1+NR
    # stowed pose first: the wheel well is cut around wherever the tire stows
    th=th0+trav
    Hx=Ax+C6*math.cos(th); Hz=Az+C6*math.sin(th)
    Px,Pz,m1=circ(Hx,Hz,C5,D4x,D4z,Y4,s1)
    if m1<=0: return 1e6-1e3*m1, out
    ex=(Px-D4x)/Y4; ez=(Pz-D4z)/Y4
    J2x=D4x+fe*Y4*ex-ff*ez; J2z=D4z+fe*Y4*ez+ff*ex
    if fe<0: J2x=Px; J2z=Pz
    D3ux,D3uz=D3x,D3z
    sld=mk and s3==0.0                                  # vertical keel slider (lift Kx over the retraction)
    if mk and not sld:
        cpx=Ax+rc*math.cos(th+phc); cpz=Az+rc*math.sin(th+phc)
        D3ux,D3uz,m3=circ(cpx,cpz,Ld,Kx,Kz,Lr,s3)
        if m3<=0: return 1e6-1e3*m3, out
    if sld: D3uz=D3z+Kx
    Qx,Qz,m2=circ(J2x,J2z,AX,D3ux,D3uz,Y3,s2)
    if m2<=0: return 1e6-1e3*m2, out
    ux=(Qx-J2x)/AX; uz=(Qz-J2z)/AX
    aux=ux*cb-uz*sb; auz=ux*sb+uz*cb
    wux=Qx+sq*aux-sp*auz; wuz=Qz+sq*auz+sp*aux
    for k in range(n):
        if k<=NL: th=th0; c=LOAD*(1.0-k/NL)
        else: th=th0+trav*(k-NL)/NR; c=0.0
        D3xk=D3x; D3k=D3z; cpx=Cp0x; cpz=Cp0z; m3=1.0
        if mk and k>NL and not sld:
            cpx=Ax+rc*math.cos(th+phc); cpz=Az+rc*math.sin(th+phc)
            D3xk,D3k,m3=circ(cpx,cpz,Ld,Kx,Kz,Lr,s3)
            if m3<=0: return 1e6-1e3*m3, out
        if sld:
            D3k=D3z+(Kx*(k-NL)/NR if k>NL else 0.0); cpx=D3xk; cpz=D3k
        Hx=Ax+C6*math.cos(th); Hz=Az+C6*math.sin(th)
        Px,Pz,m1=circ(Hx,Hz,C5*(1-c),D4x,D4z,Y4,s1)
        if m1<=0: return 1e6-1e3*m1, out
        ex=(Px-D4x)/Y4; ez=(Pz-D4z)/Y4
        J2x=D4x+fe*Y4*ex-ff*ez; J2z=D4z+fe*Y4*ez+ff*ex
        if fe<0: J2x=Px; J2z=Pz
        Qx,Qz,m2=circ(J2x,J2z,AX,D3xk,D3k,Y3,s2)
        if m2<=0: return 1e6-1e3*m2, out
        m=min(m1,m2,m3)
        if m<0.15 and MASK&1: pen+=5000*(0.15-m)**2/max(WB,1e-3)
        ux=(Qx-J2x)/AX; uz=(Qz-J2z)/AX
        adx=ux*cb-uz*sb; adz=ux*sb+uz*cb
        Wx=Qx+sq*adx-sp*adz; Wz=Qz+sq*adz+sp*adx
        if k==0:
            eL=math.hypot(Wx-wdx,Wz-wdz); aL=math.degrees(math.atan2(adz,adx))
            # nothing below the tire contact when loaded
            gz=GROUND+0.8
            for zz in (Hz,Pz,Qz,J2z):
                if zz<gz and MASK&2: pen+=100*(gz-zz)**2
        if k==n-1:
            # stowed: whole tire inside the skin (rim edges may touch), outer face flush, low on the side
            tx=-adz; tz=adx; rmax=0.0
            for a_ in (-1.0,1.0):
                for b_ in (-1.0,1.0):
                    cx=Wx+a_*TIRE_W/2*adx+b_*TIRE_R*tx; cz=Wz+a_*TIRE_W/2*adz+b_*TIRE_R*tz
                    rr=math.hypot(cx,cz-ZC)
                    if rr>R+0.3: pen+=200*(rr-R-0.3)**2
                    if rr>rmax: rmax=rr
            eU=max(0.0,R-0.6-rmax)                       # flush: outermost rim edge within 0.6 mm of the skin
            if Wz>ZC-1.0: eU+=(Wz-(ZC-1.0))              # below the fuselage centre line (the wing root)
            aU=math.degrees(math.atan2(adz,adx))          # stowed tilt (reported, soft)
            out[6]=aU
            rr_=math.hypot(Wx,Wz-ZC); par=math.degrees(math.acos(min(1.0,abs(adx*Wx+adz*(Wz-ZC))/rr_))); out[7]=par   # stowed wheel off parallel to the skin (axle vs radial), deg
            pen+=PARW*par*par
            if TILTW>0: pen+=TILTW*(out[6]-TILT_T)**2                         # stowed axle tilt from the right-side photo (outboard end down = negative)
            if TOPW>0:
                dz_=(Wz+TIRE_R*abs(adx))-(ZC-WING_DZ)                         # stowed tire top tangent to the wing's lower surface
                if TOPSIDE and dz_<0: dz_=0.0                                  # (one-sided: only keep it below the wing)
                pen+=TOPW*dz_*dz_
            aU=max(0.0,abs(aU)-60.0)
            if ncv>0 and MASK&4096:
                r=math.hypot(D3xk,D3k-ZC)
                if r>R-1.8: pen+=100*(r-R+1.8)**2
                tl=math.hypot(Qx-D3xk,Qz-D3k); tux=(Qx-D3xk)/tl; tuz=(Qz-D3k)/tl
                for ci in range(ncv):
                    a_=v[23+2*ci]; b_=v[24+2*ci]
                    cx=D3xk+a_*tux-b_*tuz; cz=D3k+a_*tuz+b_*tux
                    rr=math.hypot(cx,cz-ZC)
                    if rr>R+0.2: pen+=200*(rr-R-0.2)**2              # covers shut flush (within 0.2 mm of the skin)
            for xx,zz in ((Hx,Hz),(Px,Pz),(Qx,Qz),(J2x,J2z)):
                r=math.hypot(xx,zz-ZC)
                if r>R-1.4 and MASK&4: pen+=100*(r-R+1.4)**2
        # fixed pivots clear of both wheels
        for X in ((Ax,Az),(D4x,D4z),(D3xk,D3k)):
            for sgn in (1.0,-1.0):
                d=seg_rect(X[0],X[1],X[0],X[1],sgn*Wx,Wz,sgn*adx,adz,TIRE_W/2,TIRE_R)
                if d<1.8 and MASK&8: pen+=WP*(1.8-d)**2
        for xx in (Hx,Px,Qx,J2x):
            if xx<1.6 and MASK&16: pen+=100*(1.6-xx)**2
        # wheel clear of the other wheel
        tx=-adz; tz=adx; mx=1e9
        for a_ in (-1.0,1.0):
            for b_ in (-1.0,1.0):
                cx=Wx+a_*TIRE_W/2*adx+b_*TIRE_R*tx
                if cx<mx: mx=cx
        if mx<0.8 and MASK&32: pen+=100*(0.8-mx)**2
        # links (not the bracket) clear of both wheels where they share its fore/aft span
        segs=((Ax,Az,Hx,Hz),(Hx,Hz,Px,Pz),(D4x,D4z,Px,Pz),(D3xk,D3k,Qx,Qz),(D4x,D4z,J2x,J2z),(Px,Pz,J2x,J2z))
        for sgi in range(6):
            s=segs[sgi]
            for sgn in (1.0,-1.0):
                d=seg_rect(s[0],s[1],s[2],s[3],sgn*Wx,Wz,sgn*adx,adz,TIRE_W/2,8.7)
                if d<1.3 and MASK&64: pen+=WL*(1.3-d)**2
            pen+=WX*(MASK>>7&1)*cross_bad(s[0],s[1],s[2],s[3],R,ZC,aux,auz,wux,wuz,RW-2.3)
        pen+=WX*(MASK>>7&1)*cross_bad(J2x,J2z,Qx,Qz,R,ZC,aux,auz,wux,wuz,RW-2.3)
        if mk and MASK&2048:
            if (not sld) and math.hypot(cpx,cpz-ZC)>R-1.5: pen+=100*(math.hypot(cpx,cpz-ZC)-R+1.5)**2      # drive-link crank end inside
            if (not sld) and D3xk<2.2: pen+=100*(2.2-D3xk)**2                                                 # each leg's pivot on its own side
            if (not sld) and cpx<2.0: pen+=100*(2.0-cpx)**2                                                   # drive arm end on its own side (left/right arms share layers)
            # (drive link and rocker run in their own outer layers, so no link-to-link rule here)
            k1x=D3xk if sld else Kx; k1z=D3k if sld else Kz
            # sheave shaft A crosses every layer: every moving link except the crank and drive arm keeps clear of it
            for ms in ((Hx,Hz,Px,Pz),(D4x,D4z,Px,Pz),(D4x,D4z,J2x,J2z),(Px,Pz,J2x,J2z),(D3xk,D3k,Qx,Qz),(J2x,J2z,Qx,Qz),(k1x,k1z,D3xk,D3k),(cpx,cpz,D3xk,D3k)):
                dd=seg_seg(Ax,Az,Ax,Az,ms[0],ms[1],ms[2],ms[3])
                if dd<2.0 and not MASK&16384: pen+=100*(2.0-dd)**2
            # D4's pin and boss reach through the lower tubes' layer: the lower tube keeps clear of it
            if MASK&8192:
                # swapped layers (lower tube inside, upper frame outside): the D3 shaft reaches through the upper frame's layer instead
                for fs in ((D4x,D4z,Px,Pz),(D4x,D4z,J2x,J2z)):
                    dd=seg_seg(D3xk,D3k,D3xk,D3k,fs[0],fs[1],fs[2],fs[3])
                    if dd<2.0: pen+=100*(2.0-dd)**2
            else:
                dd=seg_seg(D4x,D4z,D4x,D4z,D3xk,D3k,Qx,Qz)
                if dd<2.3: pen+=100*(2.3-dd)**2
            # cover plates (lower-tube layer): clear of the centre line (the other leg's covers) and of D4's boss
            if ncv>0:
                tl=math.hypot(Qx-D3xk,Qz-D3k); tux=(Qx-D3xk)/tl; tuz=(Qz-D3k)/tl
                c0x=0.0; c0z=0.0; cxs=np.empty(3); czs=np.empty(3)
                for ci in range(3):
                    a_=v[23+2*ci]; b_=v[24+2*ci]
                    cxs[ci]=D3xk+a_*tux-b_*tuz; czs[ci]=D3k+a_*tuz+b_*tux
                    if (not sld) and cxs[ci]<0.5: pen+=100*(0.5-cxs[ci])**2   # (shared keel shaft: legs interleave, covers may overlap the centre)
                for ci in range(3):
                    cj=(ci+1)%3
                    dd=seg_seg(D4x,D4z,D4x,D4z,cxs[ci],czs[ci],cxs[cj],czs[cj])
                    if dd<1.2 and not MASK&8192: pen+=100*(1.2-dd)**2
            for sg2 in ((cpx,cpz,D3xk,D3k),(k1x,k1z,D3xk,D3k)):
                for sgn in (1.0,-1.0):
                    d=seg_rect(sg2[0],sg2[1],sg2[2],sg2[3],sgn*Wx,Wz,sgn*adx,adz,TIRE_W/2,6.6)   # outer layers: the tire is narrower there
                    if d<1.3 and not MASK&32768: pen+=WL*(1.3-d)**2
                if not MASK&65536: pen+=WX*cross_bad(sg2[0],sg2[1],sg2[2],sg2[3],R,ZC,aux,auz,wux,wuz,RW-2.3)
        # wheel outline crossing the skin only inside the opening
        cs=np.empty((4,2)); i=0
        for a_,b_ in ((-1.0,-1.0),(1.0,-1.0),(1.0,1.0),(-1.0,1.0)):
            cs[i,0]=Wx+a_*TIRE_W/2*adx+b_*TIRE_R*tx; cs[i,1]=Wz+a_*TIRE_W/2*adz+b_*TIRE_R*tz; i+=1
        for i in range(4):
            j=(i+1)%4
            pen+=WX*(MASK>>8&1)*cross_bad(cs[i,0],cs[i,1],cs[j,0],cs[j,1],R,ZC,aux,auz,wux,wuz,RW+0.3)
    if mk and not sld:
        r=math.hypot(Kx,Kz-ZC)
        if r>R-1.0: pen+=100*(r-R+1.0)**2                 # rocker pivot: pin inside the skin (its ear may reach the open strut slot)
        if Kx<1.6: pen+=100*(1.6-Kx)**2
    for X in ((Ax,Az),(D4x,D4z),(D3x,D3z) if not sld else (Ax,Az)):
        r=math.hypot(X[0],X[1]-ZC)
        if r>R-1.8 and MASK&512: pen+=100*(r-R+1.8)**2
        if X[0]<1.6: pen+=100*(1.6-X[0])**2
    for L_,lo in ((C6,5.0),(C5,10.0),(Y4,5.0),(Y3,5.0),(AX,4.0)):
        if L_<lo and MASK&1024: pen+=100*(lo-L_)**2
    pen*=WB
    obj=eL*eL+4*eU*eU+(aL/2)**2+(aU/2)**2
    out[0]=eL; out[1]=eU; out[2]=aL; out[3]=aU; out[4]=pen; out[5]=obj
    return obj+pen, out

@njit(parallel=True)
def cost_batch(X,s1,s2,R,ZC,GROUND,wdx,wdz,wux,wuz,aux,auz,RW,TIRE_W,TIRE_R,WB,MASK=2047):
    n=X.shape[1]; f=np.empty(n)
    for i in prange(n):
        f[i]=cost1(X[:,i],s1,s2,R,ZC,GROUND,wdx,wdz,wux,wuz,aux,auz,RW,TIRE_W,TIRE_R,False,WB,MASK)[0]
    return f

ARGS=lambda: (R,ZC,GROUND,WC_DOWN[0],WC_DOWN[1],WC_UP[0],WC_UP[1],AX_UP[0],AX_UP[1],RW,TIRE_W,TIRE_R)
MASKG=2047
def cost(v,s1,s2,wb=1.0): return cost1(np.asarray(v,float),s1,s2,*ARGS(),False,wb,MASKG)[0]
def detail(v,s1,s2):
    f,o=cost1(np.asarray(v,float),s1,s2,*ARGS(),True,1.0,MASKG)
    return f,dict(eL=o[0],eU=o[1],aL=o[2],aU=o[3],pen=o[4],obj=o[5],tilt=o[6])

B=[(1.6,R-2),(ZC-R+2,ZC+R-2),(1.6,R-2),(ZC-R+2,ZC+R-2),(1.6,R-2),(ZC-R+2,ZC+R-2),
   (5,40),(10,45),(5,50),(5,50),(4,20),(-math.pi,math.pi),(math.radians(60),math.radians(200)),(-math.pi,math.pi),(SQ_MID-0.2,SQ_MID+1.0)]

if __name__=='__main__':
    seed=int(sys.argv[2]) if len(sys.argv)>2 else 1
    maxit=int(sys.argv[3]) if len(sys.argv)>3 else 1500
    MASKG=int(sys.argv[4]) if len(sys.argv)>4 else 2047
    best=None
    for s1,s2 in itertools.product((1.0,-1.0),(1.0,-1.0)):
        pop=None
        for wb in (1e-3,3e-2,1.0):
            fb=lambda X,s1=s1,s2=s2,wb=wb: cost_batch(np.ascontiguousarray(X),s1,s2,*ARGS(),wb,MASKG)
            r=differential_evolution(fb,B,seed=seed,popsize=40,maxiter=maxit,tol=1e-12,mutation=(0.5,1.0),recombination=0.85,
                                     vectorized=True,updating='deferred',polish=False,init=pop if pop is not None else 'latinhypercube')
            pop=r.population
        x=r.x
        for _ in range(3):
            r2=minimize(cost,x,args=(s1,s2),method='Powell',bounds=B,options=dict(maxiter=40000,xtol=1e-7,ftol=1e-12))
            if r2.fun<cost(x,s1,s2): x=r2.x
        f,info=detail(x,s1,s2)
        print(s1,s2,round(f,4),{k:round(float(v),3) for k,v in info.items()},flush=True)
        if best is None or f<best[0]: best=(f,s1,s2,list(x),info)
    f,s1,s2,x,info=best
    res=dict(f=f,s1=s1,s2=s2,x=x,info=info,R=R,ZC=ZC,GROUND=GROUND,WC_DOWN=list(WC_DOWN),WC_UP=list(WC_UP),PHI=math.degrees(PHI),seed=seed)
    json.dump(res,open(f'fit_photo_{round(math.degrees(PHI))}_{seed}.json','w'),indent=1)
    print('best',s1,s2,f,info)
