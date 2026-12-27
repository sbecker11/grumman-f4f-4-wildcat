#include <bits/stdc++.h>
using namespace std; typedef double D; 
struct P{D x,z;}; P operator+(P a,P b){return{a.x+b.x,a.z+b.z};} P operator-(P a,P b){return{a.x-b.x,a.z-b.z};} P operator*(P a,D k){return{a.x*k,a.z*k};}
D dot(P a,P b){return a.x*b.x+a.z*b.z;} D cr(P a,P b){return a.x*b.z-a.z*b.x;} D len(P a){return hypot(a.x,a.z);} P rot(P v,D c,D s){return{v.x*c-v.z*s,v.x*s+v.z*c};}
D pseg(P p,P a,P b){P d=b-a;D t=dot(p-a,d)/max(1e-12,dot(d,d));t=min(1.,max(0.,t));return len(p-(a+d*t));}
D sseg(P a,P b,P c,P d){D o1=cr(b-a,c-a),o2=cr(b-a,d-a),o3=cr(d-c,a-c),o4=cr(d-c,b-c); if(o1*o2<0&&o3*o4<0)return 0; return min(min(pseg(a,c,d),pseg(b,c,d)),min(pseg(c,a,b),pseg(d,a,b)));}
const D ZC=-24.0903125,RW=10.715625,TR=9.921875,TW=5.08,RX=23.33,RZ=24.60625,SK=1.12,AFT=7.2;
const D ct=cos(6*M_PI/180),st=sin(6*M_PI/180);
P W0={31.05600851389919,-67.64940442761902},a0={0.9999997745862655,0.0006714368310584698},W1={17.07233283016972,-33.61631629150453},a1={0.9275765972976691,-0.3736330501249561};
P lw(P W,P a,P p){return W+rot(p,a.x,a.z);} P inv(P v,P a){return rot(v,a.x,-a.z);}
P WI; // well floor centre
P line(P Dp,D a){ // local point with first coord a, equidistant from pivot in both wheel poses
  P u=inv(W0-Dp,a0),v=inv(W1-Dp,a1); P g=(u-v)*2; D c=dot(W0-Dp,W0-Dp)-dot(W1-Dp,W1-Dp); return {a,-(c+g.x*a)/g.z}; }
bool circ(P c1,D r1,P c2,D r2,P near,P&o){P d=c2-c1;D L=len(d);if(L>r1+r2||L<fabs(r1-r2))return false;D x=(r1*r1-r2*r2+L*L)/(2*L),h=sqrt(max(0.,r1*r1-x*x));P u=d*(1/L),n={-u.z,u.x};P a=c1+u*x+n*h,b=c1+u*x-n*h;o=len(a-near)<len(b-near)?a:b;return true;}
// skin: signed "ellipse" distance approx (mm, + outside) at gear-frame y
inline D ell(P p,D y,D rx,D rz){D z=ZC+y*st+(p.z-ZC)*ct; D u=p.x/rx,v=(z-ZC)/rz; D f=sqrt(u*u+v*v); if(f<1e-9)return -rx; D gx=p.x/(rx*rx)/f,gz=(z-ZC)/(rz*rz)/f; return (f-1)/hypot(gx,gz);}
const D S0=50*M_PI/180,S1=83*M_PI/180;
thread_local int dummy=0;
P W1c={17.07233283016972,-33.61631629150453},a1c={0.9275765972976691,-0.3736330501249561};
void stow(D phi,D del){ a1={cos(phi),-sin(phi)}; P t={-a1.z,a1.x}; P c={15,-34}; for(int i=0;i<40;i++){ auto F=[&](P c,D&u,D&v){P o=c+a1*(TW/2);u=ell(o+t*TR,0,RX,RZ)-del;v=ell(o-t*TR,0,RX,RZ)-del;}; D u,v,ux,vx,uz,vz;F(c,u,v);F(c+P{1e-5,0},ux,vx);F(c+P{0,1e-5},uz,vz); D a=(ux-u)/1e-5,b=(uz-u)/1e-5,e=(vx-v)/1e-5,f=(vz-v)/1e-5,det=a*f-b*e; P d={-(u*f-b*v)/det,-(a*v-e*u)/det}; c=c+d; if(len(d)<1e-9)break;} W1=c; WI=W1-a1*(TW/2+25.4/32);}
struct Skin{D well=-9,keel=-9;P wp{0,0};int wn=0;};  // worst intrusion (mm) beyond the opening; keel = beyond the belly slot's inboard end
D intr(P p,D y,D m,bool&keel){ keel=false; D o=ell(p,y,RX,RZ),i=ell(p,y,RX-SK,RZ-SK); if(o>m||i<-m)return -9; 
  P r=p-WI; D s=cr(a1,r); D w=hypot(s,y)-RW; if(dot(r,a1)<0)w=9; 
  P q={p.x,p.z-ZC};D R=len(q),an=atan2(-q.z,q.x); D sl=max((S0-an)*R,(an-S1)*R); if(an>70*M_PI/180&&w>sl){keel=true;return max(sl,fabs(y)-5.23);} return min(w,max(sl,fabs(y)-5.23)); }
struct Out{map<string,pair<D,int>>c; D T=0; vector<D> q;};
struct Geo{P D4,D3,J1,A,p2,p3;D R,T,E=1.9,phi=.3827;};
static bool VERB=false;
struct Acc{D v[40];int k[40];const char*n[40];int m=0;};
#define NC 27
enum{OL_X,ROD_X,Y4_X,WELL,KEEL,RODSK,WH_SK,WH_Y3,WH_Y4,WH_OL,WH_EAR,OL_WEB,OL_J2,ROD_J2,Q_Y4,Y3_D4,J1_BR,J1_WEB,FOLD1,FOLD2,ROD_WEB,ROD_WH,TURN,TOG,KTOG,SHA,LAST};
const char*NM[]={"oleo x-min","rod/hinge x-min","upper frame x-min","well opening clearance","belly-slot end clearance","rod/oleo top to skin","wheel to skin/wall","wheel-lower tube","wheel-upper frame","wheel-oleo","wheel-keel ear","oleo-knuckle web","oleo-pin J2","rod-pin J2","J3 boss-upper frame","lower tube-D4 boss","pin J1-knuckle plate","pin J1-knuckle web","J1 foot-rod","A hub-oleo","rod-knuckle web","rod-wheel","knee end leverage","end toggle (sin)","knuckle-lower tube (sin)","shaft A hub-J2 and links"};
struct Res{D lift=0,drp=0;D c[LAST];int k[LAST];bool ok;D L,Tr;int n;D drop;string wn;};
vector<array<D,10>> TRJ;
D boxseg(P W,P a,P u,P v,D hz){ // segment to wheel rectangle
  P p=inv(u-W,a),q=inv(v-W,a); D hx=TW/2; auto in=[&](P t){return fabs(t.x)<hx&&fabs(t.z)<hz;}; if(in(p)||in(q)) return -min(hx-fabs((in(p)?p:q).x),1.0);
  P c[4]={{-hx,-hz},{hx,-hz},{hx,hz},{-hx,hz}};D m=1e9;for(int i=0;i<4;i++)m=min(m,sseg(p,q,c[i],c[(i+1)%4]));return m;}
void eval(const Geo&G,Res&r,int NT,bool rec=false){
  for(int i=0;i<LAST;i++){r.c[i]=99;r.k[i]=-1;} r.ok=false; r.wn="";
  P J20=lw(W0,a0,G.p2),J30=lw(W0,a0,G.p3),J21=lw(W1,a1,G.p2),J31=lw(W1,a1,G.p3);
  D Y4=len(G.J1-G.D4),r2=len(J20-G.D4),Y3=len(J30-G.D3),AX=len(J30-J20);
  P e0=(G.J1-G.D4)*(1/Y4); P l2={dot(J20-G.D4,e0),cr(e0,J20-G.D4)};
  P l3=G.p3-G.p2; P kn=l3*(1/AX); // knuckle local dir in wheel frame
  D ph0=atan2(e0.z,e0.x); D phu=ph0+remainder(atan2((J21-G.D4).z,(J21-G.D4).x)-atan2((J20-G.D4).z,(J20-G.D4).x),2*M_PI);
  r.L=len(G.A-G.J1)-G.R+G.T; D L=r.L,R=G.R,E=G.E;
  P prevQ=J30; int kk=0; D zp=0; r.lift=0;r.drp=0; D zw=0; const D BM=NT>200?.05:.32;
  auto low=[&](int i,D v){if(v<r.c[i]){r.c[i]=v;r.k[i]=kk;}};
  auto pose=[&](P J1,P H,P T,P CE,P rax)->bool{ // everything
    P e=(J1-G.D4)*(1/Y4); P J2=G.D4+e*l2.x+P{-e.z,e.x}*l2.z; P Q; if(!circ(J2,AX,G.D3,Y3,prevQ,Q))return false; if(len(Q-prevQ)>4)return false; prevQ=Q;
    P u=(Q-J2)*(1/AX); low(KTOG,fabs(cr(u,(Q-G.D3)*(1/Y3)))); P ad={u.x*kn.x+u.z*kn.z,u.z*kn.x-u.x*kn.z}; P Wc=J2-rot(G.p2,ad.x,ad.z); P X=lw(Wc,ad,{-4.14,0});
    zw=Wc.z; if(rec)TRJ.push_back({J1.x,J1.z,H.x,H.z,T.x,T.z,J2.x,J2.z,Q.x,Q.z});
    P ou=(J1-T)*(1/len(J1-T)); P B=T+ou*3.0; P foot=J1-ou*2.0; P on={-ou.z,ou.x};
    // left/right
    low(OL_X,min({(T+on*.85).x,(T-on*.85).x,(B+on*.85).x,(B-on*.85).x,(B+on*1.181).x,(B-on*1.181).x,(foot+on*1.181).x,(foot-on*1.181).x,J1.x-1.1}));
    P rn={-rax.z,rax.x}; low(ROD_X,min({(CE+rn*.85).x,(CE-rn*.85).x,G.A.x-1.6,H.x-.95}));
    low(Y4_X,min(J1.x-1.1,min(J2.x,Q.x)-1.1));
    // skin
    auto cap=[&](P a,P b,D hw,D y0,D y1,int nm,D m){ int n=max(2,(int)(len(b-a)/(NT>200?.4:1.0))); D ll=len(b-a); P d=ll>1e-9?(b-a)*(1/ll):P{1,0},nn={-d.z,d.x};
      auto t=[&](P p){ if(ell(p,0,RX,RZ)<-2.2||ell(p,0,RX,RZ)>2.2)return; for(D y:{y0,y1,-y0,-y1}){bool k;D v=intr(p,y,m,k); if(v>-9){ if(k)low(KEEL,-v); else { if(-v<r.c[WELL])r.wn=string(1,"FKLBOR"[nm]); low(WELL,-v);} }}};
      for(int i=0;i<=n;i++){P c=a+(b-a)*((D)i/n);t(c+nn*hw);t(c-nn*hw);} };
    auto eye=[&](P c,D rr,D y0,D y1,int nm,D m){if(fabs(ell(c,0,RX,RZ))>2.4)return; for(int i=0;i<24;i+=NT>200?1:2){D t=i*M_PI/12;P p=c+P{cos(t),sin(t)}*rr;for(D y:{y0,y1,-y0,-y1}){bool k;D v=intr(p,y,m,k);if(v>-9){if(k)low(KEEL,-v);else{ if(-v<r.c[WELL])r.wn=string(1,"FKLBOR"[nm]); low(WELL,-v);} }}}};
    cap(G.D4,J2,.8,3.08,3.88,0,BM);cap(G.D4,J1,.8,3.08,3.88,0,BM);cap(J1,J2,.8,3.08,3.88,0,BM);eye(J2,1.1,3.08,3.88,0,BM);eye(J1,1.1,3.08,3.88,0,BM);
    cap(J2,Q,1.1,2.13,2.93,1,BM);eye(J2,1.1,2.13,2.93,1,BM);eye(Q,1.2,2.93,4.83,1,BM);cap(Q,X,.9,0,2.13,1,BM);
    cap(G.D3,Q,.8,4.03,4.83,2,BM);
    cap(B,foot,1.18,0,.3,4,BM);eye(J1,1.1,0,.79,4,BM);
    // rod, hinge and square top must stay inside the skin while they are up there: plain distance
    {auto t=[&](P p){for(D y:{-1.19,1.19}){bool k;D v=intr(p,y,.6,k);if(v>-9){D q=-ell(p,y,RX-SK,RZ-SK);low(RODSK,v>-.25?q:max(q,-v));}}}; for(int i=0;i<=12;i++){P c=G.A+(CE-G.A)*(i/12.);t(c+rn*.85);t(c-rn*.85);} for(int i=0;i<16;i++){D q=i*M_PI/8;t(H+P{cos(q),sin(q)}*.95);t(G.A+P{cos(q),sin(q)}*1.6);} for(int i=0;i<=4;i++){P c=T+ou*(i*.75);t(c+on*.85);t(c-on*.85);}}
    // wheel vs skin and wall
    { D z0=ell(Wc,0,RX,RZ); if(z0<13) for(int i=0;i<72;i+=NT>200?1:3){D t=i*M_PI/36;D cy=sin(t),cz=cos(t);for(int f=0;f<4;f++){D ax=f==0?-2.54:f==1?-1.54:f==2?0:1.54,rr=f==0?TR-1:f==1?TR:TR; P p=lw(Wc,ad,{ax,rr*cz});D y=rr*cy; D o=ell(p,y,RX,RZ); if(o>0)continue; P q=p-WI; D rad=hypot(cr(a1,q),y); D dep=-o; if(dep<3.4) low(WH_SK,RW-((fabs(y)>5.2)?.3:0)-rad);}}}
    // wheel rectangle vs links (chord at each layer)
    auto ch=[&](D y){return sqrt(TR*TR-y*y);};
    low(WH_Y3,boxseg(Wc,ad,G.D3,Q,ch(4.03))-1.1);
    low(WH_Y4,min({boxseg(Wc,ad,G.D4,J2,ch(3.08))-.8,boxseg(Wc,ad,J1,J2,ch(3.08))-1.1,boxseg(Wc,ad,G.D4,J1,ch(3.08))-1.1}));
    low(WH_OL,boxseg(Wc,ad,B,J1,TR)-1.18); low(ROD_WH,min(boxseg(Wc,ad,G.A,CE,TR)-.85,boxseg(Wc,ad,H,H,TR)-.95));
    low(WH_EAR,boxseg(Wc,ad,G.D4,G.D3,ch(4.98))-2.0);
    low(OL_WEB,min({sseg(B,J1,Q,X)-1.18-.9,pseg(Q,B,J1)-1.18-1.2,sseg(B,J1,X-ad*.9,X+ad*1.2)-1.18-1.25}));
    low(OL_J2,pseg(J2,T,J1)-1.18-.5); low(SHA,min({len(J2-G.A)-1.6-.5,len(Q-G.A)-1.2-1.6,pseg(G.A,G.D4,J2)-.8-.8,pseg(G.A,J1,J2)-1.1-.8,pseg(G.A,G.D4,J1)-1.1-.8,pseg(G.A,G.D3,Q)-1.1-.8,pseg(G.A,J2,Q)-1.1-.8,pseg(G.A,Q,X)-1.3-.8,boxseg(Wc,ad,G.A,G.A,TR)-1.6})); low(ROD_J2,min(pseg(J2,G.A,CE)-.85-.5,len(J2-H)-.95-.5));
    low(Q_Y4,min({pseg(Q,G.D4,J2),pseg(Q,J1,J2),pseg(Q,G.D4,J1)})-.8-.85);
    low(Y3_D4,min(pseg(G.D4,G.D3,Q)-.8-.85, 99.));
    low(J1_BR,pseg(J1,J2,Q)-1.1-.5); low(J1_WEB,min(pseg(J1,Q,X)-.9-.5,len(J1-Q)-1.2-.5));
    low(ROD_WEB,min(sseg(G.A,CE,Q,X)-.85-.9,pseg(Q,G.A,CE)-.85-1.2));
    kk++; return true; };
  // loaded -> extended: straight
  int NL=8; P J1=G.J1; D phi=ph0; 
  for(int i=0;i<=NL;i++){ D q=R+L-G.T*(1-(D)i/NL); P n; if(!circ(G.A,q,G.D4,Y4,J1,n))return; J1=n; P ax=(J1-G.A)*(1/q); P T=G.A+ax*R; P H=T+P{-ax.z,ax.x}*E; if(!pose(J1,H,T,T,ax))return; }
  r.drop=len(J1-G.J1);
  P axs=(J1-G.A)*(1/(R+L)); D ga=atan2(E,R),a=hypot(R,E),b=hypot(L,E),gb=atan2(E,L); D th0=atan2(axs.z,axs.x)+ga;
  auto fphi=[&](P j){return ph0+remainder(atan2(j.z-G.D4.z,j.x-G.D4.x)-ph0,2*M_PI);};
  phi=fphi(J1); D dth=250./NT*M_PI/180; bool done=false; D lastd=0,thl=th0;
  for(int i=1;i<=NT;i++){ D th=th0-i*dth; P H=G.A+P{cos(th),sin(th)}*a; P n; if(!circ(H,b,G.D4,Y4,J1,n))return; D np=fphi(n); D dp=np-phi;
    if(i*dth>.45&&dp<=0)return; // stalls
    if(np>=phu){done=true; D t=(phu-phi)/dp; D lo=i-1,hi=i;for(int z=0;z<14;z++){t=(lo+hi)/2;th=th0-t*dth;H=G.A+P{cos(th),sin(th)}*a;if(!circ(H,b,G.D4,Y4,J1,n))return;(fphi(n)<phu?lo:hi)=t;} i=NT; }
    J1=n;phi=np; lastd=dp/dth; zp=zw; D thp=(i>1)?thl:th0; thl=th; D dTh=thp-th; if(i*dth>.45)low(TURN,lastd);
    P rax={cos(th-ga),sin(th-ga)},CE=G.A+rax*R; P d=(H-J1)*(1/b); P o=rot(d,cos(gb),sin(gb)); P T=J1+o*L; // hinge side -1
    {P uu=d,vv=(G.D4-J1)*(1/Y4);low(TOG,fabs(cr(uu,vv)));} low(FOLD1,min(pseg(J1,G.A,CE)-1.1-.85,99.)); low(FOLD2,pseg(G.A,T,J1)-1.6-1.18);
    if(!pose(J1,H,T,CE,rax))return; if(dTh>.2*dth){D q=(zw-zp)/dTh;r.lift=max(r.lift,q);r.drp=min(r.drp,q);} r.Tr=(th0-th)*180/M_PI; }
  r.ok=done; r.n=kk; }
P J20r={25.5478,-55.3531},J30r={26.4518,-61.3525},J1r={20.5639,-49.1401};
D KTM=.18,TOGM=.3,DEL=0,OV=1.6,TQW=.15,PHW=0;D GAPX=.6; D SHIFT=1.5; D WELLM=.25; int STAGE=2; bool NOWELL=false; D KEELM=-2;D LEANMAX=5.0;D AZ=-12;
D lim[LAST];
void setlim(){ D q[LAST]; for(D&x:q)x=.2; q[OL_X]=q[ROD_X]=GAPX;q[Y4_X]=.2;q[WELL]=WELLM;q[KEEL]=KEELM;q[RODSK]=.25;q[WH_SK]=.35;q[Q_Y4]=.15;q[Y3_D4]=.15;q[TURN]=.12;q[TOG]=TOGM;q[KTOG]=KTM;copy(q,q+LAST,lim);}
Geo base(){Geo g; g.D4={1.6063090926987158,-42.71541061732267};g.D3={1.7515060871367574,-49.79878530179127};g.J1=J1r;g.A={17.399941290816834,-17.8};g.R=14.5;g.T=1.5;P q=inv(J20r-W0,a0);g.p2=line(g.D4,q.x);q=inv(J30r-W0,a0);g.p3=line(g.D3,q.x);return g;}
Geo dec(const vector<D>&x){stow(x.back(),DEL); Geo g=base();g.A={x[0],x[1]};g.R=x[2];g.T=x[3]; D a2=g.p2.x,a3=g.p3.x; if(STAGE>=1){a2=x[4];a3=x[5];g.J1={x[6],x[7]};} g.phi=x.back(); if(STAGE>=2){g.D4={x[8],x[9]};g.D3={x[10],x[11]};} g.p2=line(g.D4,a2);g.p3=line(g.D3,a3);return g;}
D viol(const Geo&g,Res&r,int NT){ D v=0; auto pen=[&](D d){if(d>0)v+=d+.05;};
  P J2=lw(W0,a0,g.p2),J3=lw(W0,a0,g.p3); pen(len(J2-J20r)-SHIFT);pen(len(J3-J30r)-SHIFT);pen(len(g.J1-J1r)-SHIFT); pen(4-len(J2-J3)); pen(3-len(J2-g.J1));
  P s=g.A-g.J1; D lean=atan2(-s.x,s.z)*180/M_PI; pen(fabs(lean-9.2)-LEANMAX>0?(fabs(lean-9.2)-LEANMAX)*.3:-1);
  D L=len(s)-g.R+g.T; pen(2.464*g.T+8.11+OV-L); pen(g.T-6.2); 
  // shaft inside kit backplate, 3 mm from its edge
  {D cz=ZC-24.60625+1.12+22.895; D u=g.A.x/(22.21-3.2),q=(g.A.z-1.2-cz)/(22.895-3.2); pen((sqrt(u*u+q*q)-1)*20);} 
  if(v>3)return 50+v; eval(g,r,NT); if(!r.ok)return 20+v-min(r.n,0); for(int i=0;i<LAST;i++){if(NOWELL&&i==WELL)continue;{if(i==KTOG){pen((lim[i]-r.c[i])*5);continue;}pen(lim[i]-r.c[i]);}} return v;}
void show(const Geo&g){Res r;TRJ.clear();eval(g,r,500,true);P J2=lw(W0,a0,g.p2),J3=lw(W0,a0,g.p3);
 printf("phi %.2f stowed wheel (%.4f,%.4f) lift lever max %.2f min %.2f overlap %.2f\n",g.phi*180/M_PI,W1.x,W1.z,r.lift,r.drp,r.L-2.464*g.T-8.11);printf("ok %d T %.3f A(%.3f,%.3f) R %.3f L %.3f lean %.2f Y4 %.3f J2arm %.3f J1J2 %.3f Y3 %.3f AX %.3f D4(%.3f,%.3f) D3(%.3f,%.3f) crank %.1f\n J1 %.4f %.4f shift %.2f  J2 %.4f %.4f shift %.2f  J3 %.4f %.4f shift %.2f p2 %.5f %.5f p3 %.5f %.5f\n",r.ok,g.T,g.A.x,g.A.z,g.R,r.L,atan2(g.J1.x-g.A.x,g.A.z-g.J1.z)*180/M_PI,len(g.J1-g.D4),len(J2-g.D4),len(J2-g.J1),len(J3-g.D3),len(J3-J2),g.D4.x,g.D4.z,g.D3.x,g.D3.z,r.Tr,g.J1.x,g.J1.z,len(g.J1-J1r),J2.x,J2.z,len(J2-J20r),J3.x,J3.z,len(J3-J30r),g.p2.x,g.p2.z,g.p3.x,g.p3.z);
 for(int i=0;i<LAST;i++)printf("  %-26s %7.3f @%d%s\n",NM[i],r.c[i],r.k[i],i==WELL?(" "+r.wn).c_str():"");}
int main(int c,char**v){ WI=W1-a1*(TW/2+25.4/32); map<string,D>o;for(int i=1;i<c;i++){string s=v[i];auto e=s.find('=');o[s.substr(0,e)]=atof(s.c_str()+e+1);}
 auto gt=[&](string k,D d){return o.count(k)?o[k]:d;}; STAGE=gt("stage",2);DEL=gt("del",0);TOGM=gt("tog",.3);OV=gt("ov",1.6);TQW=gt("tq",.15);GAPX=gt("gapx",.6);SHIFT=gt("shift",1.5);WELLM=gt("well",.25);NOWELL=gt("nowell",0);KEELM=gt("keel",-3.3);LEANMAX=gt("lean",5.05);D DP=gt("dp",2),fixT=gt("T",0);
 setlim(); if(gt("ev",0)){ifstream f("in.txt");vector<D>x(13);for(D&q:x)f>>q;Geo g=dec(x);Res r;printf("viol500 %f viol150 %f\n",viol(g,r,500),viol(g,r,150));show(g);return 0;} if(gt("base",0)){show(base());return 0;}
 Geo b=base(); vector<D> x0={16.745,-17.673,14.08,5.0,-5.367,-3.84,19.593,-48.963,2.9,-44.2,5.1,-48.5},lo0={gt("ax1",14.6),gt("az1",-22.6),8,.3,b.p2.x-2,b.p3.x-2,b.J1.x-2,b.J1.z-2,1.6,b.D4.z-DP,1.6,b.D3.z-min(DP,.7)},hi0={gt("ax2",17.8),gt("az2",-17.4),20,9,b.p2.x+2,b.p3.x+2,b.J1.x+2,b.J1.z+2,1.6+DP,b.D4.z+DP,gt("d3x",1.75+DP),b.D3.z+DP};
 x0.push_back(gt("phi0",22)*M_PI/180); auto lo=lo0,hi=hi0; lo.push_back(gt("ph1",15)*M_PI/180);hi.push_back(gt("ph2",30)*M_PI/180); if(gt("fix",0)){D z[]={17.399952,-18.636330,14.916351,4.692881,-5.504900,-3.840104,20.254606,-50.003573,3.304033,-44.232889,5.143924,-48.644612,0.443673};for(int i=4;i<13;i++)lo[i]=hi[i]=x0[i]=z[i];} if(gt("st",0)==1)x0={15.559900,-20.812300,12.953656,3.065647,-5.902578,-4.182115,18.564086,-51.078561,2.900973,-45.600186,3.649923,-50.400854,0.484790}; if(gt("st",0)==2)x0={15.559900,-20.812300,13.300945,1.998241,-5.504900,-3.840104,20.254606,-50.003573,3.304033,-44.232889,5.143924,-48.644612,0.443673}; int n=STAGE==0?4:STAGE==1?8:13,NP=gt("np",140),GEN=gt("gen",3000); mt19937 rg(gt("seed",1)); uniform_real_distribution<D>U(0,1); normal_distribution<D> N;
 vector<vector<D>>X(NP,vector<D>(n));vector<D>F(NP); auto f=[&](vector<D>&x){Geo g=dec(x);Res r;D q=viol(g,r,150);if(getenv("PEN")){};return q*40-g.T+TQW*max(0.,r.lift-15);};
 for(int i=0;i<NP;i++){for(int j=0;j<n;j++){X[i][j]=U(rg)<.5?x0[j]+N(rg)*gt("sg",.12)*(hi[j]-lo[j]):lo[j]+U(rg)*(hi[j]-lo[j]);X[i][j]=min(hi[j],max(lo[j],X[i][j]));}F[i]=f(X[i]);}
 for(int g=0;g<GEN;g++){ vector<int>id(NP);iota(id.begin(),id.end(),0);sort(id.begin(),id.end(),[&](int a,int b){return F[a]<F[b];}); if(F[id[NP-1]]-F[id[0]]<1e-5)break;
  for(int i=0;i<NP;i++){int p=id[(int)(U(rg)*NP*.12)],a=U(rg)*NP,q=U(rg)*NP;D Fs=.3+.6*U(rg),CR=U(rg)<.5?.95:.5;vector<D>y=X[i];int jr=U(rg)*n;for(int j=0;j<n;j++)if(U(rg)<CR||j==jr){y[j]=X[i][j]+Fs*(X[p][j]-X[i][j])+Fs*(X[a][j]-X[q][j]);if(y[j]<lo[j]||y[j]>hi[j])y[j]=X[i][j]+U(rg)*((y[j]<lo[j]?lo[j]:hi[j])-X[i][j]);}D fy=f(y);if(fy<=F[i]){F[i]=fy;X[i]=y;}}}
 int bi=min_element(F.begin(),F.end())-F.begin(); Geo g=dec(X[bi]);Res r;printf("best f %.4f viol %.4f stage %d\nx",F[bi],viol(g,r,500),STAGE);for(D q:X[bi])printf(" %.6f",q);puts("");show(g);
}
