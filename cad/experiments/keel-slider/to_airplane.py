# Put this design's gear into the same airplane as every other design: anim_data_upright.json (its own sweep output, gear upright in
# the older round fuselage) -> anim_data2.json, with the gear leaned 6 deg and moved 7.2 mm aft, the oval fuselage with wells and
# openings cut round this gear's stowed wheel, and the kit's backplate drilled for this gear's shafts. The links are not changed.
# The kit's belly fairing C36 is left out: the slider comes down where it would sit. The well walls keep the main design's trimming.
import sys, json, math, base64, pathlib, numpy as np
here=pathlib.Path(__file__).resolve().parent; CAD=here.parents[1]; sys.path.insert(0,str(CAD))
import cadquery as cq, assy2 as AM
from cadquery import Vector as V
from parts2 import cyl, box, plate, SHAFT_DRILL
ZC,Y_L3,TL=AM.ZC,AM.Y_L3,AM.TL
D=json.load(open(here/'anim_data_upright.json')); M=json.load(open(CAD/'anim_data2.json'))
c0,a0=D['stowed']['center'],D['stowed']['axis']; Wc=(c0[0],c0[2]); ad=(a0[0],a0[2])
F=M['fus']; RX,RZ,RW,SKIN=F['RX'],F['RZ'],F['RW'],0.35; GAP=25.4/32
inner=(Wc[0]-(AM.TIRE_W/2+GAP)*ad[0],Wc[1]-(AM.TIRE_W/2+GAP)*ad[1])
A_COWL=json.load(open(CAD/'kit_outline.json'))['cowl'][1][0]; YF=-(AM.Y_AFT+AM.PLATE_T/2)-AM.GEAR_AFT+(79.1+AM.GEAR_AFT)-A_COWL; YB=-24.0
oval=lambda rx,rz:cq.Workplane('XZ').center(0,ZC).ellipse(rx,rz).extrude((YF-YB)/2,both=True).val().translate(V(0,(YF+YB)/2,0))
fus=AM.to_gear(oval(RX,RZ)); fin=AM.to_gear(oval(RX-SKIN,RZ-SKIN)); d3=(ad[0],0,ad[1])
well=cyl(RW,(inner[0],0,inner[1]),d3,30)
tube=cyl(RW,(inner[0]-10*ad[0],0,inner[1]-10*ad[1]),d3,40).cut(cyl(RW-0.3,(inner[0]-11*ad[0],0,inner[1]-11*ad[1]),d3,42))
dz=Wc[1]-(-33.6163); cup=tube.intersect(fus).cut(fus.translate(V(-3.175*ad[0],0,-3.175*ad[1])))
cup=cup.cut(box(-60,60,-30,30,-200,-40.70+dz)).cut(box(-60,60,-30,30,-25.91+dz,200)).cut(box(-60,60,-5.284,5.284,-200,200))
s0,s1,sy=F['slot']; sy=Y_L3+TL/2+0.4; R=max(RX,RZ)+2
pts=[(0,ZC)]+[(R*math.cos(math.radians(-a)),ZC+R*math.sin(math.radians(-a))) for a in [s0+(s1-s0)*i/12 for i in range(13)]]
slot=cq.Workplane('XZ').polyline(pts).close().extrude(sy,both=True).val()
shell=fus.cut(fin).cut(well).cut(well.mirror('YZ')).cut(slot).cut(slot.mirror('YZ'))
A=D['poses'][0]['crank']; pl=plate(1.0).translate(V(0,AM.Y_AFT,0)).mirror('XZ')
for s in (1,-1): pl=pl.cut(AM.tilt(cyl(SHAFT_DRILL/2,(s*A[0],-AM.Y_AFT-AM.PLATE_T-4,A[1]),(0,1,0),AM.PLATE_T+8)))
b64=lambda a:base64.b64encode(a.tobytes()).decode()
def mesh(sh,label,kind,leg=False):
    vs,ts=sh.tessellate(0.03,0.3); return dict(label=label,kind=kind,v=b64(np.array([[v.x,v.y,v.z] for v in vs],np.float32)),t=b64(np.array(ts,np.uint32)),leg=leg)
for n in ('fuselage','well_R','well_L','plate_aft'): D['fixed'].pop(n)
D['fixed']['plate_aft']=mesh(pl,'backplane (aft of the wells)','plate')
D['fixed'].update(fuselage=mesh(AM.to_air(shell),'fuselage','fuselage'),well_R=mesh(AM.to_air(cup),'well_R','well'),well_L=mesh(AM.to_air(cup.mirror('YZ')),'well_L','well'))
for n in ('shaft_A_1','shaft_A_-1'): D['fixed'][n]['kind']='brass'
D['labels'].update(plate_aft='backplane (aft of the wells)',rod='slider rod',darm='slider drive arm')
D['tilt'],D['tilt_zc'],D['gear_aft']=AM.TILT_DEG,ZC,AM.GEAR_AFT
t=math.radians(AM.TILT_DEG); ct,st=math.cos(t),math.sin(t)
air=lambda p:np.array([p[0],p[1]*ct-(p[2]-ZC)*st-AM.GEAR_AFT,ZC+p[1]*st+(p[2]-ZC)*ct])
D['stowed']=dict(center=[float(x) for x in air((Wc[0],0,Wc[1]))],axis=[ad[0],-ad[1]*st,ad[1]*ct])
W=D['wheel']; c,d=np.array(W['c']),np.array(W['d']); ym=max(p[1] for p in W['profile']); rt=max(p[0] for p in W['profile'])
def body(P,p): a=P[2]; return np.array([math.cos(a)*p[0]-math.sin(a)*p[2]+P[0],p[1],math.sin(a)*p[0]+math.cos(a)*p[2]+P[1]])
def wheel(P):                                             # axle direction, and the lowest point of the leaned tire
    o=body(P,c); e=body(P,c+d)-o; e/=np.linalg.norm(e); f=np.array([0,1,0.]); g=np.cross(e,f); lo=1e9
    for r,h in W['profile']:
        for i in range(180): q=2*math.pi*i/180; lo=min(lo,air(o+h*e+r*(math.cos(q)*f+math.sin(q)*g))[2])
    return o,e,lo
D['ground_k']=[round(float(wheel(D['poses'][k]['bracket'])[2]),4) for k in range(D['NL'])]; D['ground_z']=D['ground_k'][0]
edge=[]
for i in range(97):                                       # the well opening's edge on the skin, in airplane coordinates (as fus_mesh.py does)
    q=2*math.pi*i/96; r=np.array([RW*math.sin(q)*ad[1],RW*math.cos(q),-RW*math.sin(q)*ad[0]]); P=lambda s:air((inner[0]+r[0]+s*ad[0],r[1],inner[1]+r[2]+s*ad[1]))
    out=lambda p:(p[0]/RX)**2+((p[2]-ZC)/RZ)**2>1; lo,hi=0.,30.
    if out(P(lo)) or not out(P(hi)): continue
    for _ in range(40):
        m=(lo+hi)/2
        if out(P(m)): hi=m
        else: lo=m
    edge.append([round(float(v),3) for v in P(hi)])
tilt=math.degrees(math.atan2(-ad[1],ad[0])); wa=math.degrees(math.atan2(-(Wc[1]-ZC),Wc[0])); hw=math.degrees(math.asin(RW/RX))
D['fus']=dict(F,tilt=round(tilt,1),well=[round(wa-hw,1),round(wa+hw,1)],slot=[s0,s1,round(sy,2)],well_edges=[edge,[[-x,y,z] for x,y,z in edge]],track=D['fus']['track'],belly=round((ZC-RZ)-D['ground_z'],3))
json.dump(D,open(here/'anim_data2.json','w'))
# landmarks for photo matching: the airframe's are the same; the gear's follow this design's wheel and strut
r2=lambda p:[round(float(p[0]),2),round(float(p[2]),2),round(float(p[1]),2)]
def track(P):
    o,e,_=wheel(P['bracket']); dn=np.array([0,0,-1.]); ax=air(o+e)-air(o); v=dn-ax*dn.dot(ax); v/=np.linalg.norm(v); return dict(hub=r2(air(o+0.85*ym*e)),tire=r2(air(o+ym/2*e)+rt*v),strut_bot=r2(air((P['ofoot'][0],0,P['ofoot'][1]))))
L=json.load(open(CAD/'photo_points'/'landmarks.json'))
if '--check' in sys.argv:                                 # the same formulas on the main design, against its own landmarks
    T=[track(P) for P in M['poses']]; print({l['id']:round(max(math.dist(a,b[l['id'][2:]]) for a,b in zip(l['worldK'],T)),2) for l in L['landmarks'] if l['id'][:2]=='L.'})
T=[track(P) for P in D['poses']]
for l in L['landmarks']:
    if 'worldK' in l: s=1 if l['id'][0]=='L' else -1; l['worldK']=[[s*t_[l['id'][2:]][0]]+t_[l['id'][2:]][1:] for t_ in T]
json.dump(L,open(here/'landmarks.json','w')); print('keel slider in the common airplane: ground',D['ground_z'],'well edge points',len(edge),'cup volume %.1f'%cup.Volume())
