# The bench sheet for this design: cad/print/bench-sheet-standard.pdf (2 pages, US Letter, print at 100%).
# Every size and position is read from this folder's CAD code, so run it again after a change:  python3 bench_sheet.py
# Needs cadquery and Google Chrome, and for the step links: pypdf pypdfium2 reportlab qrcode
import math, json, base64, subprocess, pathlib, sys, os
here=pathlib.Path(__file__).resolve().parent; os.chdir(here); CAD=here.parent
import geom as G, parts2 as P, assy2 as AM
from cadquery import Solid, Vector as V
g=G.loaded(G.LOAD); e0=G.loaded(0); w=G.w; lib=AM.library(AM.DRILL_D,AM.DRILL_D); L=AM.leg(lib,g); FR=AM.frame(lib,AM.plate(AM.DRILL_D)); K=G.K
A,D4,D3=w(G.A),w(G.D4),w(G.D3); p={k:w(g[k]) for k in ('H','P','J2','Q','T','CE')}; d=math.dist
ylen=lambda s:s.BoundingBox().ylen
axle=L['axle'].BoundingBox().DiagonalLength; ax=AM.axle_point(g); Wc,ad=AM.wheel_solid(lib,g)[1:]
axle=(Wc[0]-ax[0][0])*ad[0]+(Wc[1]-ax[0][1])*ad[1]+0.9+AM.TIRE_W/2-0.3
shaft=ylen(FR['shaft_A_1']); N=(8.0,D4[1]+9.0); lo,hi=(0.6,D3[1]+0.4),(0.6,D4[1])
BOT=G.ZC-62*25.4/32/2+1.12; PW,PH=44.42,45.79
front,back=AM._hole_z(-AM.Y_AFT)-BOT,AM._hole_z(AM._YB)-BOT; X=A[0]
E7in=P.E7_LEN-AM.Y_AFT+0.05-(AM.TR_Y-AM.POST_R)
SPX,SPZ=15.56,25.62                                          # the kit's outer sprockets, from the photo (cad/plate_photo.py)
bar=lambda l,c='#555',h=1.1:f'<svg width="{l:.2f}mm" height="{h}mm"><rect width="100%" height="100%" fill="{c}"/></svg>'
box=lambda n:'☐'*n
def table(head,rows): return '<table><tr>'+''.join(f'<th>{h}' for h in head)+'</tr>'+''.join('<tr>'+''.join(f'<td>{c}' for c in r)+'</tr>' for r in rows)+'</table>'
parts=[('Drive crank arm (A–H)',2,'A #52, H #60','metal'),('Oleo square top',2,'H #60','metal'),('Oleo piston: its foot',2,'J1 #60','print'),
 ('Upper frame*, aft',2,'3 × #60','print'),('Upper frame*, fore',2,'3 × #60','print'),('Lower strut (D3–J3)†, aft',2,'2 × #60','print'),('Lower strut (D3–J3)†, fore',2,'2 × #60','print'),
 ('Wheel knuckle (J2–J3)',2,'3 × #60','print'),('Keel web',1,'8 × #60, 1 × 1/32"','print'),('Keel V-frame',1,'2 × #52, 1 × 1/32"','metal'),('Gear link slider',1,'none','print')]
T1=table(['Part','Qty','Drill','From','Done'],[(a,b,'<span style="white-space:nowrap">'+c.replace(', ',',<br>')+'</span>',m,box(b)) for a,b,c,m in parts])
br='#d9b13b'
cut=[('H: hinge to oleo','0.039"',2,ylen(L['pin_H']),'#555',1),('J1: oleo joint','0.039"',2,ylen(L['pin_P']),'#555',1),('J2: wheel knuckle joint','0.039"',2,ylen(L['pin_J2']),'#555',1),('J3: lower strut joint','0.039"',4,ylen(L['pin_Q_aft']),'#555',1),
 ('D4: upper keel pivot','0.039"',4,ylen(L['pin_D4_aft']),'#555',1),('D3: lower keel pivot','0.039"',4,ylen(L['pin_D3_aft']),'#555',1),('Wheel axle','0.039"',2,axle,'#555',1),('A: shaft pivot, cross-pin','1/32" wire',2,AM.HUB_R+2.6,'#555',.8),
 ('Lower frame cross-piece','1/32" wire',4,ylen(L['rung_1']),'#555',.8),('Oleo piston, wire core','1/32" wire',2,P.CORE_L,'#555',.8),('Oleo cylinder','3/32" tube',2,P.OLEO_CYL,br,2.36),('Oleo piston, outer','1/16" tube',2,P.OLEO_PISTON,br,1.6),
 ('Slider guide rod','1/16" rod',2,AM.ROD_Y0-AM.ROD_Y1,br,1.6),('Spring in oleo cylinder','Lee spring',2,P.SPRING_L,'#c22',1.45),('Sheave shaft','1/16" brass',2,shaft,br,1.6)]
vf=[('Keel V-frame, lower leg','1.2 mm rod',2,d(lo,N)),('Keel V-frame, inner leg','1.2 mm rod',2,d(hi,N)),('Keel V-frame, upper leg','1.2 mm rod',2,d(N,A)),('Keel V-frame, cross rod','1.2 mm rod',1,2*N[0]),('Keel V-frame post, slotted','2.4 mm rod',1,hi[1]-lo[1]),('Keel V-frame cross-pin','1/32" wire',1,2*AM.POST_R)]
T2=table(['Piece','Stock','Qty','Length','Actual size','Done'],[(a,s,q,f'{l:.2f}'+('+' if a=='Sheave shaft' else ''),bar(l,c,h),box(q)) for a,s,q,l,c,h in cut]+[(a,s,q,f'{l:.1f}',bar(l,'#8aa',1.2),box(q)) for a,s,q,l in vf])
chk=[('A to the drive crank arm’s square end',G._C6),('J1 to the oleo’s square end, extended',G._C5),('&nbsp;&nbsp;… and fully loaded',G._C5*(1-G.LOAD)),('Frame top strut, D4–J1',d(D4,p['P'])),('Frame bottom strut, D4–J2',d(D4,p['J2'])),('Frame end link, J1–J2',d(p['P'],p['J2'])),('Lower strut, D3–J3',d(D3,p['Q'])),('Wheel knuckle, J2–J3',d(p['J2'],p['Q'])),('H to the knee’s centre line',G._E)]
T3=table(['Centre to centre','mm'],[(a,f'{v:.2f}') for a,v in chk])
# ---- one leg, parked, 1.3 x size (front view of the swing plane)
q=1.3; x0,z1=-2.5,A[1]+3.2; W_,H_=(Wc[0]+4.5-x0)*q,(z1-(Wc[1]-10.6))*q; f=lambda a:(q*(a[0]-x0),q*(z1-a[1]))
def ln(a,b,wd,c,o='#222'): (x,y),(u,v)=f(a),f(b); return f'<line x1="{x:.2f}" y1="{y:.2f}" x2="{u:.2f}" y2="{v:.2f}" stroke="{o}" stroke-width="{wd*q+.3:.2f}" stroke-linecap="round"/><line x1="{x:.2f}" y1="{y:.2f}" x2="{u:.2f}" y2="{v:.2f}" stroke="{c}" stroke-width="{wd*q:.2f}" stroke-linecap="round"/>'
def bt(a,b,wd,c): return ln(a,b,wd,c).replace('round','butt')
pt=lambda a,b,t:(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t); at=lambda a,b,m:pt(a,b,m/d(a,b))
Tt,J1=p['T'],p['P']; Lp=d(Tt,J1); s=''
hub=[(0,D4[1]+2.2),(D4[0]+2,D4[1]+1.6),(D3[0]+2,D3[1]-1.4),(0,D3[1]-2)]; s+='<polygon points="'+' '.join('%.2f,%.2f'%f(a) for a in hub)+'" fill="#e4e4e4" stroke="#222" stroke-width=".15"/>'
wh=[(Wc[0]+a*2.54*ad[0]-b*9.92*ad[1],Wc[1]+a*2.54*ad[1]+b*9.92*ad[0]) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]; s+='<polygon points="'+' '.join('%.2f,%.2f'%f(a) for a in wh)+'" fill="#cfd3dc" stroke="#222" stroke-width=".2" stroke-linejoin="round"/>'
u=((p['Q'][0]-D3[0])/d(D3,p['Q']),(p['Q'][1]-D3[1])/d(D3,p['Q'])); gs=[f((D3[0]+u[0]*a-u[1]*b,D3[1]+u[1]*a+u[0]*b)) for a,b in list(AM.GUSSET.exterior.coords)]
s+='<polygon points="'+' '.join('%.2f,%.2f'%a for a in gs)+'" fill="#d5e5ff" stroke="#222" stroke-width=".15"/>'
s+=ln(D3,p['Q'],1.6,'#b9d3ff')+ln(D4,J1,1.6,'#8fb8f5')+ln(D4,p['J2'],1.6,'#8fb8f5')+ln(J1,p['J2'],1.6,'#8fb8f5')+ln(p['J2'],p['Q'],1.7,'#ffd894')+ln(p['Q'],ax[0],1.7,'#ffd894')
s+=bt(at(J1,Tt,2),Tt,1.59,'#f4e2ad')+bt(at(Tt,J1,P.CAP_T),at(Tt,J1,P.CAP_T+P.OLEO_CYL),2.36,'#e6c565')+ln(J1,at(J1,Tt,2),1.5,'#cdeccd')+bt(Tt,at(Tt,J1,P.CAP_T),1.7,'#cdeccd')+ln(p['H'],at(Tt,J1,1),1.2,'#cdeccd')+bt(A,p['CE'],1.7,'#f3b4e2')+ln(p['H'],at(p['CE'],A,1),1.0,'#f3b4e2')+ln(A,A,3.2,'#f3b4e2')
for n,a,dx,dz,anc in (('A',A,-2.6,1.2,'end'),('H',p['H'],2,.4,'start'),('J1',J1,2.2,1,'start'),('J2',p['J2'],-2.4,-1.2,'end'),('J3',p['Q'],-2.2,-2.6,'end'),('D4',D4,-1.6,2.8,'end'),('D3',D3,-1.6,-3.6,'end')):
    x,y=f(a); s+=f'<circle cx="{x:.2f}" cy="{y:.2f}" r=".65" fill="#c22"/><text x="{x+dx*q:.2f}" y="{y-dz*q+1:.2f}" text-anchor="{anc}" class="b">{n}</text>'
kx,ky=f(p['CE']); s+=f'<text x="{kx-3:.2f}" y="{ky+1:.2f}" text-anchor="end" class="t">straight knee</text>'
LEG=f'<svg width="{W_:.1f}mm" height="{H_:.1f}mm" viewBox="0 0 {W_:.2f} {H_:.2f}">{s}</svg>'
# ---- what goes on each pin, tail to nose: measured by cutting the solids along each pin
NAME={'y4_aft':('frame','#8fb8f5'),'y4_fore':('frame','#8fb8f5'),'y3_aft':('strut','#b9d3ff'),'y3_fore':('strut','#b9d3ff'),'bracket':('knuckle','#ffd894'),'oleo_foot':('foot','#cdeccd'),'oleo_cap':('top','#cdeccd'),'crank':('arm','#f3b4e2'),'keel_e7':('ear','#e4e4e4')}
ALL=dict(L,keel_e7=FR['keel_e7']); S=7.0; rows=[('J1',p['P'],['pin_P']),('J2',p['J2'],['pin_J2']),('J3',p['Q'],['pin_Q_aft','pin_Q_fore']),('D4',D4,['pin_D4_aft','pin_D4_fore']),('D3',D3,['pin_D3_aft','pin_D3_fore']),('H',p['H'],['pin_H'])]
mid=52; st=''
for i,(n,c,pins) in enumerate(rows):
    y=3+i*6.6; st+=f'<text x="0" y="{y+3.6}" class="b">{n}</text>'
    probe=P.cyl(0.72,(c[0],-8,c[1]),(0,1,0),16).cut(P.cyl(0.55,(c[0],-9,c[1]),(0,1,0),18))
    for k,(lab,col) in NAME.items():
        for so in ALL[k].intersect(probe).Solids():
            b=so.BoundingBox(); 
            if b.ylen<.2: continue
            # +y in this frame's leg is toward the tail; draw the tail on the left
            y0,y1=(-b.ymax,-b.ymin) if k!='keel_e7' else (b.ymin,b.ymax); xx=mid+y0*S; ww=(y1-y0)*S
            st+=f'<rect x="{xx:.2f}" y="{y}" width="{ww:.2f}" height="4.6" fill="{col}" stroke="#222" stroke-width=".15"/>'+(f'<text x="{xx+ww/2:.2f}" y="{y+1.75}" class="s" text-anchor="middle">{lab}</text>' if ww>4 else '')
    for k in pins:
        b=L[k].BoundingBox(); st+=f'<rect x="{mid-b.ymax*S:.2f}" y="{y+2.5}" width="{b.ylen*S:.2f}" height="1" fill="#c22"/>'
PINS=f'<svg width="96mm" height="43mm" viewBox="0 0 96 43"><text x="10" y="1.9" class="t">toward tail</text><text x="94" y="1.9" class="t" text-anchor="end">toward nose</text>{st}</svg>'
# ---- the backplate, full size, both faces
ph=json.loads((CAD/'viewer/plate-photo.json').read_text()); img='data:image/webp;base64,'+base64.b64encode((CAD/'viewer/plate-photo.webp').read_bytes()).decode()
M=26; TOP=PH+3.2
def target(x,z,c='#c22',r=.81): return f'<circle cx="{x:.2f}" cy="{z:.2f}" r="{r}" fill="none" stroke="{c}" stroke-width=".2"/><path d="M{x-2.2:.2f},{z:.2f}H{x+2.2:.2f}M{x:.2f},{z-2.2:.2f}V{z+2.2:.2f}" stroke="{c}" stroke-width=".12"/>'
yy=lambda h:TOP-h
def face(photo):
    h=front if photo else back; o=f'<image href="{img}" x="{M+ph["x"][0]}" y="{yy(ph["z"][1])}" width="{ph["x"][1]-ph["x"][0]}" height="{ph["z"][1]-ph["z"][0]}" preserveAspectRatio="none" {"opacity=\'.75\'" if photo else f"opacity=\'.16\' transform=\'translate({2*M},0) scale(-1,1)\'"}/>'
    o+=f'<path d="M{M},{yy(PH)-1}V{yy(0)+3}" stroke="#777" stroke-width=".12" stroke-dasharray="2 .8 .4 .8"/>'
    for sg in (1,-1):
        if not photo and sg>0: o+=f'<rect x="{M-AM.SP_L/2:.2f}" y="{yy(h)-AM.SP_W/2:.2f}" width="{AM.SP_L}" height="{AM.SP_W}" fill="#fff" fill-opacity=".85" stroke="#1450c0" stroke-width=".25"/>'+''.join(f'<circle cx="{M+q*AM.GL.SLOT_X}" cy="{yy(h):.2f}" r=".8" fill="none" stroke="#1450c0" stroke-width=".25"/>' for q in (1,-1))
        o+=target(M+sg*X,yy(h))
    b=yy(0); o+=f'<path d="M{M-22},{b}H{M+22}" stroke="#222" stroke-width=".15"/><path d="M{M+X},{yy(h)+3.4}V{b}" stroke="#222" stroke-width=".12"/><path d="M{M+X-.7},{b-1.6}L{M+X},{b}L{M+X+.7},{b-1.6}" fill="none" stroke="#222" stroke-width=".12"/><rect x="{M+X-4.4}" y="{b-9.8}" width="8.8" height="3.6" fill="#fff"/><text x="{M+X}" y="{b-7}" class="b" text-anchor="middle">{h:.1f}</text>'
    o+=f'<path d="M{M-X},{yy(h)-3.4}V{yy(h)-6.4}M{M+X},{yy(h)-3.4}V{yy(h)-6.4}M{M-X},{yy(h)-5.6}H{M+X}" stroke="#c22" stroke-width=".12"/><rect x="{M-13}" y="{yy(h)-8.3}" width="26" height="4.4" fill="#fff" opacity=".9"/><text x="{M}" y="{yy(h)-5}" class="b" text-anchor="middle">{X:.2f} each side</text>'
    return f'<svg width="{2*M}mm" height="{TOP+4}mm" viewBox="0 0 {2*M} {TOP+4}">{o}</svg>'
STY=AM.STY_T*AM.STY_N
CSS='''@page{size:letter;margin:9mm 11mm}*{box-sizing:border-box}body{font:8.6pt/1.32 Arial,Helvetica,sans-serif;color:#111;margin:0}h1{font-size:15pt;margin:0}h2{font-size:10.5pt;color:#123e86;margin:7px 0 2px}.sub{border-bottom:1px solid #222;padding-bottom:3px;color:#333}
table{border-collapse:collapse;width:100%}th{text-align:left;font-size:7.6pt;border-bottom:1.2px solid #999;padding:1px 4px 1px 0}td{border-bottom:.6px solid #bbb;padding:1.4px 4px 1.4px 0;vertical-align:middle}td svg{display:block}p{margin:3px 0}
.row{display:flex;gap:5mm}.nw td:nth-child(-n+2),td:first-child{white-space:nowrap}.b{font:700 3.1px Arial}.t{font:2.6px Arial}.s{font:1.9px Arial}ol{margin:2px 0;padding-left:20px}li{margin:1.6px 0}.warn{border:1.2px solid #c22;padding:4px 8px;margin-top:6px}.warn h2{color:#c22;margin-top:0}.pg2{break-before:page}ul{margin:2px 0;padding-left:14px}figure{margin:0;text-align:center}figcaption{font-weight:700}'''
html=f'''<!doctype html><meta charset="utf-8"><title>F4F-4 landing gear bench sheet, standard design</title><style>{CSS}</style>
<h1>F4F-4 landing gear, 1:32: bench sheet</h1><div class="sub"><b>Standard design (straight knee, shafts on the kit’s sprockets).</b> Not for the parts ordered Dec 22; those have their own sheet. Lengths in mm. Print at 100% (“Actual size”). Page 1 of 2</div>
<div class="row"><div style="flex:0 0 76mm;min-width:0"><h2>1. Make and drill the parts</h2><div style="font-size:8pt">{T1}</div><p>#60 = 0.040" for 0.039" wire. #52 = 0.0635" for 1/16" rod. Cross-pin at A and wire core: 1/32". Check flat parts on glass for warping. Print files: <b>cad/print/standard/</b>. The feet are the same as in the Dec 22 order. “Metal” parts can be resin prints for the test fit.</p><p>* One piece: Frame top strut (D4–J1), Frame bottom strut (D4–J2) and Frame end link (J1–J2). † One piece with its Belly flap rib.</p><p>Names are the same as in the 3D model’s parts list.</p><h2>One leg, parked (1.3 × size)</h2>{LEG}</div>
<div style="flex:1"><h2>2. Cut the wire, rod and tube (both legs)</h2><div class="nw">{T2}</div><p>Sheave shaft: cut one longer, as the drive. H also needs two glued collars, about 1.8 mm across. The spring (Lee CI 007A 05 S316) is 9.53 mm as sold: cut it to {P.SPRING_L:.1f}. If you make the Keel V-frame from rod instead of ordering it, its legs run centre to centre, so trim them to fit; its post has a {AM.POST_SLOT} mm slot, {E7in:.1f} mm deep, for the web.</p><h2>3. What goes on each pin (red)</h2>{PINS}
<h2>Also needed</h2><ul><li>2 Shaft gears: the ordered brass gears, holes opened to 1/16"</li><li>1 Shaft plate, {AM.SP_L:.0f} × {AM.SP_W:.0f} mm: three layers of 0.030" styrene, for both shafts and both guide rods</li><li>6 Shaft washers, {AM.WASH_D} mm across, 0.030" styrene: 2 on the shafts, 4 on the guide rods</li><li>2 washers for the Wheel axles, 0.4 mm thick</li><li>2 Belly flaps, 0.35 mm sheet, curved to the belly</li></ul></div></div>
<div class="pg2"><h1 style="font-size:12pt">Bench sheet, standard design</h1><div class="sub">Print at 100%. Page 2 of 2</div>
<h2>4. Backplane (the kit’s backplate), full size</h2><div class="row"><figure>{face(True)}<figcaption>FRONT: where the holes come out</figcaption></figure><figure>{face(False)}<figcaption>BACK: drill from this side</figcaption></figure>
<div style="flex:1"><p><b>Check the part first:</b> {PW} wide × {PH} tall, without the stubs. Measure up from the bottom edge.</p><p><b>Holes:</b> #52, <b>{X:.2f} mm</b> each side of centre; {back:.1f} up on the back, {front:.1f} on the front.</p><p><b>Slope:</b> 6° off square, running down toward the tail.</p><p><b>Front check:</b> each hole comes out inside the kit’s outer sprocket, {X-SPX:.1f} mm outboard and {front-SPZ:.1f} mm above its centre.</p><p><b>Shaft plate</b> (blue): bottom edge {back-AM.SP_W/2:.1f} up. Glue it on, then drill the shaft holes through both. Its two inner holes are for the guide rods, {AM.GL.SLOT_X:.0f} mm each side of centre, at the same slope; they stop at the backplate.</p><p><b>Spacing matters:</b> the shafts must be {2*X:.1f} mm apart. Up to 0.3 mm more is fine; 0.1 mm less jams the gears.</p></div></div>
<div class="warn"><h2>Before you drill</h2>Set the height at the dry fit. These numbers assume the backplane rests on the inside of the belly skin. In the 3D model there is a 1.2 mm gap above the plate, but the real part fits flush, so the height could be off by up to about that much.</div>
<div class="row"><div style="flex:1.45"><h2>5. Assemble: dry, one leg first</h2><ol>
<li><b>Oleo.</b> Glue the core and piston to the foot, then the spring to the top of the piston. Slip the oleo cylinder over both, glue the spring to the oleo square top’s plug and let it set. Slide the cylinder up to the block and glue it.</li>
<li><b>Wheel knuckle and upper frames.</b> One frame each side of the knuckle, D4 bosses facing outward. Pin at J2 through all four plates.</li>
<li><b>Oleo to frames.</b> Foot between the frames, pin at J1 through all three.</li>
<li><b>Lower struts.</b> One each side of the knuckle, belly flap ribs down. Push the J3 stubs in from outside, then glue the two lower frame cross-pieces between the struts’ inner faces, 18% and 40% of the way from D3 to J3 (no holes).</li>
<li><b>Keel web.</b> Frame bosses and lower struts between the ears; D4 and D3 stubs in from outside.</li>
<li><b>Drive crank arm.</b> Large hole on the sheave shaft. Drill 1/32" along the arm through its eye and the shaft, and push in the cross-pin at A. Join the arm to the oleo square top at H; its hinge is on the <b>outboard</b> side.</li>
<li><b>Backplane.</b> Shaft through its hole and the shaft plate; keel web against the bottom edge.</li>
<li><b>Keel V-frame.</b> Its top eyes carry the front ends of the shafts; its post slides onto the keel web’s front edge. Drill 1/32" through post and web and push in the cross-pin.</li>
<li><b>Swing the leg by hand,</b> all the way up and down. The knee should close flat at the bottom.</li>
<li><b>Wheel.</b> Wheel axle into the knuckle, 0.4 mm washer, wheel. Build the second leg.</li>
<li><b>Shaft gears and gear link slider.</b> A washer on each shaft and guide rod, then the slider on the rods and a washer glued on each rod’s end. Slide a gear onto each shaft, into the slider’s teeth. Set both wheels level, then glue the gears: moving one wheel now moves both.</li>
<li><b>Belly flaps.</b> With the gear up, glue each flap to its ribs, flush with the belly.</li></ol></div>
<div style="flex:1"><div class="warn"><h2>Glue only when it swings freely</h2><p><b>Glue:</b> oleo as in step 1, J3 stubs to the knuckle, D3 and D4 stubs to the ears, cross-pieces, cross-pin at A, keel V-frame post and its cross-pin, collars at H, guide rods in the shaft plate, shaft gears last.</p><p><b>Keep moving:</b> frames, struts, foot and hinge H on their pins; piston in the cylinder; shafts in the shaft plate and keel V-frame; slider on its rods.</p><p>Gaps between parts are 0.15 mm. If something binds, sand the flat faces, not the holes.</p></div>
<h2>6. Check these distances</h2>{T3}<p>With the wheels down the knee is straight: the two square ends meet flat.</p><h2>Not settled yet</h2><ul><li>Metal for the drive crank arm, oleo square top and keel V-frame</li><li>What holds the gear up: this design has no lock pins</li><li>Strength has not been analysed</li><li>Whether the kit’s own wheel wells and slots clear the gear: try it in the halves before joining them</li></ul>
<p style="margin-top:8px">Scale check: this bar is 50 mm long.</p>{bar(50,'#222',.6)}</div></div></div>'''
# the names must be the 3D model's: every one used here has to be in the viewer
js=(CAD/'viewer/viewer.js').read_text(encoding='utf-8'); plain=(html).lower()
for n in ('Drive crank arm','Oleo square top','Oleo cylinder','Oleo piston','Frame top strut','Frame bottom strut','Frame end link','Wheel knuckle','Lower strut','Lower frame cross-piece','Belly flap','Belly flap rib','Sheave shaft','Shaft plate','Shaft washer','Shaft gear','Gear link slider','Slider guide rod','Backplane','Keel web','Keel V-frame','Keel V-frame cross-pin','Wheel axle','H: hinge to oleo','J1: oleo joint','J2: wheel knuckle joint','J3: lower strut joint','D4: upper keel pivot','D3: lower keel pivot','A: shaft pivot'):
    if n not in js or n.lower() not in plain: sys.exit('name differs from the 3D viewer: '+n)
out=CAD/'print'/'bench-sheet-standard.pdf'; out.parent.mkdir(exist_ok=True); tmp=pathlib.Path('/tmp/bench-sheet.html'); tmp.write_text(html,encoding='utf-8')
chrome=next(c for c in ('/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome') if os.path.exists(c))
subprocess.run([chrome,'--headless=new','--no-sandbox','--disable-gpu','--no-pdf-header-footer','--user-data-dir=/tmp/bench-chrome',f'--print-to-pdf={out}',tmp.as_uri()],check=True,stderr=subprocess.DEVNULL)
sys.path.insert(0,str(CAD)); import step_links; step_links.stamp('standard')   # each step links to its 3D view, and a QR code
web=CAD.parent/'docs/bench-sheets/standard.pdf'; web.parent.mkdir(exist_ok=True); web.write_bytes(out.read_bytes())   # the copy the 3D page links to
print('wrote',out.relative_to(CAD.parent),'holes: %.2f each side, front %.2f, back %.2f; shaft %.2f'%(X,front,back,shaft))
