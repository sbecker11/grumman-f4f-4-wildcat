# Trace the Trumpeter F4F-4 painting guide (page 20) into outlines for the animation: kit_outline.json
# inputs: side.png = crop (150,470,2090,1320), top.png = crop (2330,320,3140,1350) and bot.png = crop (2330,1380,3160,2440) of the 3300 px scan "full view.jpeg"
import cv2, numpy as np, json, math
L=273.8; ss=273.8/1871; x0=28; yh=433.5          # side view: mm/px, hub tip column, centre-line row
def outline(img,erase):
    a=cv2.imread(img,0); m=(a<190).astype(np.uint8)*255
    for (xa,xb,ya,yb) in erase: m[ya:yb,xa:xb]=0
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
    cs,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); c=max(cs,key=cv2.contourArea)[:,0,:]
    p=cv2.approxPolyDP(c.reshape(-1,1,2),1.2,True)[:,0,:]; return np.vstack([p,p[:1]]),c
# side view without the two-blade propeller (blades erased above and below the hub)
GEARBOX=[(395,690,606,850),(1575,1665,515,850)]   # main gear (below the belly) and tail wheel (below the tail), side view
side,sc_=outline('side.png',[(95,165,0,383),(95,165,484,850)]+GEARBOX)
# the drawing's landing gear on its own (own toggle on the page)
def gear_outlines():
    a_=cv2.imread('side.png',0); m=(a_<190).astype(np.uint8)*255; keep=np.zeros_like(m)
    for (xa,xb,ya,yb) in GEARBOX: keep[ya-3:yb,xa:xb]=m[ya-3:yb,xa:xb]
    keep=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); keep=cv2.morphologyEx(keep,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    cs,_=cv2.findContours(keep,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); out=[]
    for c in sorted(cs,key=cv2.contourArea,reverse=True)[:2]:
        p=cv2.approxPolyDP(c,1.0,True)[:,0,:]; out.append(np.vstack([p,p[:1]]))
    return out
GEAR=gear_outlines()
S=lambda p:[[round((x-x0)*ss,2),round((yh-y)*ss,2)] for x,y in p]
cz=[(78,215),(95,175),(130,110),(160,72),(200,48),(260,38),(420,42),(597,48),(600,250),(270,255),(110,245),(85,232)]
canS=np.array([(x/2+580,y/2+160) for x,y in cz]); canS=np.vstack([canS,canS[:1]])
# top view without the propeller blades
top,tc_=outline('top.png',[(40,90,0,498),(40,90,523,1100)])
tx0=22; th=510; ts=(L/(784-22)+361.95/1010)/2
T=lambda p:[[round((x-tx0)*ts,2),round((y-th)*ts,2)] for x,y in p]
# canopy: sill (bottom edge, side view) and roof heights; top-view plan of the canopy's bottom edge
up=lambda y:(yh-y)*ss; al=lambda x:(x-x0)*ss
SILL=up(286); ROOF=[(al(x),up(y)) for x,y in ((660,196),(680,184),(710,179),(790,181),(878.5,184))]; RAIL=up(216)
plan=[(367,483),(285,482),(274,485),(267,492),(263,502),(263,520),(267,530),(274,537),(285,540),(367,540)]
P3=[[round((x-tx0)*ts,2),round(SILL,2),round((y-th)*ts,2)] for x,y in plan]
HW=(540-482)/2*ts
def roof(a): return float(np.interp(a,[r[0] for r in ROOF],[r[1] for r in ROOF]))
def hw(a): return HW if a>al(285) else HW*max(0.55,math.sqrt(max(0,1-((al(285)-a)/(al(285)-al(263)))**2)))
lines=[P3]
def arch(a,h,w,n=24): return [[round(a,2),round(SILL+h*math.sin(math.pi*i/n),2),round(w*math.cos(math.pi*i/n),2)] for i in range(n+1)]
for x in (712.5,790,876): a=al(x); lines.append(arch(a,roof(a)-SILL,hw(a)))                 # canopy bows and the rear frame
# windscreen frame: leans back from the base (619,267) to the roof (660,196)
ab,at=al(619),al(660); H=roof(at)-SILL; n=24
lines.append([[round(ab+(at-ab)*math.sin(math.pi*i/n),2),round(SILL+H*math.sin(math.pi*i/n),2),round(hw(ab+(at-ab)*math.sin(math.pi*i/n))*math.cos(math.pi*i/n),2)] for i in range(n+1)])
# roof centre line and the side rails (mid-height rail on each side)
lines.append([[round(a,2),round(h,2),0] for a,h in ROOF])
for s in (1,-1):
    pts=[]
    for a in np.linspace(at-(at-ab)*0.35,al(876),20):
        H=roof(a)-SILL; h=RAIL-SILL; pts.append([round(a,2),round(RAIL,2),round(s*hw(a)*math.sqrt(max(0,1-(h/H)**2)),2)])
    lines.append(pts)
# three-blade propeller, each blade shaped like the side view's upper blade (tip at row 112, root cuff at row 383)
a=cv2.imread('side.png',0); m=(a<190)
rows=range(114,384,3); L_,R_=[],[]
for y in rows:
    xs=np.where(m[y,100:155])[0]+100
    if len(xs): L_.append((y,xs.min())); R_.append((y,xs.max()))
xc=np.median([(l[1]+r[1])/2 for l,r in zip(L_,R_)])
blade=[((yh-y)*ss,(x-xc)*ss) for y,x in L_]+[((yh-112)*ss,0.0)][:0]+[((yh-y)*ss,(x-xc)*ss) for y,x in reversed(R_)]
blade=[(blade[0][0]+0.8,0.0)]+blade[::-1][:0]+blade  # pointed tip
ap=al(xc); rhub=(yh-383)*ss
for k in range(3):
    t=math.radians(90+120*k); c,s=math.cos(t),math.sin(t)
    pl=[[round(ap,2),round(r*s+w*c,2),round(r*c-w*s,2)] for r,w in blade]; pl.append(pl[0]); lines.append(pl)
lines.append([[round(ap,2),round(rhub*math.sin(2*math.pi*i/36),2),round(rhub*math.cos(2*math.pi*i/36),2)] for i in range(37)])
# horizontal tail: in the side view the stabilizer's chord line lies at row 317.5 (17.0 mm above the centre line,
# root chord 224.6-271.8 mm aft of the hub tip); lift the top view's tail (everything aft of the stabilizer's root
# leading edge) to that height
TAIL_UP=up(317.5); TAIL_A=222.0
top3=[[a,round(TAIL_UP if a>=TAIL_A else 0.0,2),l] for a,l in T(top)]
# engine cowling: circles at its front lip (column 172) and at the back, the cowl flaps' trailing edge (column 362);
# diameter and centre height from the side view's top and bottom edges at those columns
mk=(cv2.morphologyEx((a<190).astype(np.uint8)*255,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))>0)
COWL=[]
for x in (172,362):
    col=np.where(mk[150:800,x])[0]+150; runs=np.split(col,np.where(np.diff(col)>3)[0]+1); r_=max(runs,key=len)
    t_,b_=r_.min(),r_.max(); R=(b_-t_)*ss/2; cu=(yh-(t_+b_)/2)*ss; COWL.append((round(al(x),2),round(R,2),round(cu,2)))
    lines.append([[round(al(x),2),round(cu+R*math.sin(2*math.pi*i/72),2),round(R*math.cos(2*math.pi*i/72),2)] for i in range(73)])
print('cowling circles (along, radius, centre above CL) mm:',COWL)
# control surfaces, as thin lines: rudder hinge (side view, column 1755, rows 36-476, in the plane of symmetry);
# elevator hinges (top view, column 728, from each tip to the tail cone, at the stabilizer's height) with their tip
# and root edges to the trailing edge (column 785); aileron hinges (top view, (318,44)-(328,174) and its mirror) with
# their end edges to the wing trailing edge (columns 353 and 371)
thin=[]
ar=al(1755); thin.append([[round(ar,2),round(up(36),2),0],[round(ar,2),round(up(476),2),0]])
ta=lambda x:round((x-tx0)*ts,2); tl=lambda y:round((y-th)*ts,2); TU=round(TAIL_UP,2)
for y0,y1 in ((335,500),(691,520)):
    thin.append([[ta(785),TU,tl(y0)],[ta(728),TU,tl(y0)],[ta(728),TU,tl(y1)],[ta(785),TU,tl(y1)]])
for sgn in (1,-1):
    Y=lambda y: th+sgn*(y-th)
    thin.append([[ta(353),0,tl(Y(44))],[ta(318),0,tl(Y(44))],[ta(328),0,tl(Y(174))],[ta(371),0,tl(Y(174))]])
# wing flaps (split flaps on the underside), from the bottom view (bot.png = crop (2330,1380,3160,2440); nose to the
# right, hub tip at column 803 / row 527.5, 769 px long = 273.8 mm): outer and inner flap panels on each wing, each
# drawn as its hinge (forward edge) and end edges out to the wing trailing edge
bs=L/769; ba=lambda x:round((803-x)*bs,2); bl=lambda y:round((y-527.5)*bs,2)
FLAPS=[[(452,188),(489.2,188.5),(476.9,382.7),(423,383)],[(423,385),(475,384.6),(471.2,451.9),(413,452)]]
for sgn in (1,-1):
    for fl in FLAPS: thin.append([[ba(x),0,bl(527.5+sgn*(y-527.5))] for x,y in fl])
json.dump(dict(side=[S(side),S(canS)],gear=[S(g) for g in GEAR],top=[],top3=[top3],lines3=lines,thin3=thin,tail_up=round(TAIL_UP,2),cowl=COWL,
   note='Traced from the Trumpeter instruction sheet (page 20); 273.8 mm overall; hub tip on the centre line; lines3 = [mm aft of hub tip, mm above centre line, mm to the left]'),
   open('/home/claude/main/kit_outline.json','w'))
print('blade radius %.1f mm (%.1f in, prop dia %.1f ft); max blade width %.1f mm; prop %.1f mm aft of hub tip; sill %.1f roof %.1f rail %.1f; canopy half-width %.1f'%(
  (yh-112)*ss,(yh-112)*ss*32/25.4,(yh-112)*ss*64/25.4/12,max(abs(w) for r,w in blade)*2,ap,SILL,max(r[1] for r in ROOF),RAIL,HW))
