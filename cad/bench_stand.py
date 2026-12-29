# Templates for a display stand for the Dec 22 parts, without the kit: both legs on one baseplate, which lifts off a separate base on two posts: makes print/bench-stand-template.pdf
# (2 pages, print at 100%). Same geometry and tools as fit_test_checklist.py. The block is square to the shafts, so nothing is drilled at 6 degrees.
from fit_test_checklist import *
T_=6.35; SHAFT=8.88+T_+.76+2.5+.5                           # 1/4 in block, washer, gear, a little over
BW,ZT,ZB=60,5,-55; X0,Z1=-34,ZT+3; W,Hh=68,92; q=lambda p:(p[0]-X0,Z1-p[1]); m=lambda p,s:(s*p[0],p[1])
TX,TO,TL,PO=22,25.4*5/32,50,25.4/8; ZBASE=-90; IN=10; POST=ZB+TL-ZBASE+IN    # tubes: +-22 mm, 5/32 in, 50 long; posts 1/8 in, plugged tube ends rest on their tips
FACE=-card+T_; PY=FACE+TO/2; BD,BB=70,45                                    # the baseplate's back face and the posts, mm behind the gear's centre; base depth, back edge
assert ZBASE<-82.3-5 and PY-TO/2>9.93+5                                     # 5 mm or more under the lowest tire, and behind the tires' tails
def cr(p,r,c,w=.18): x,y=q(p); return f'<circle cx="{x:.3f}" cy="{y:.3f}" r="{r:.3f}" fill="none" stroke="{c}" stroke-width="{w}"/><path d="M{x-r-.6:.3f} {y:.3f}h{2*r+1.2:.3f}M{x:.3f} {y-r-.6:.3f}v{2*r+1.2:.3f}" stroke="{c}" stroke-width=".12"/>'
def tx(p,t,c,an='start'): x,y=q(p); return f'<text x="{x:.2f}" y="{y:.2f}" fill="{c}" text-anchor="{an}">{t}</text>'
def rect(x0,z1,w,h,a): x,y=q((x0,z1)); return f'<rect x="{x:.3f}" y="{y:.3f}" width="{w}" height="{h:.3f}" {a}/>'
wz=(-41.72,-51.80); cl=q((0,0))[0]
s_=f'<svg width="{W}mm" height="{Hh}mm" viewBox="0 0 {W} {Hh}" font-family="Arial" font-size="2.5">'+rect(-BW/2,ZT,BW,ZT-ZB,'fill="#fff" stroke="#1d1f24" stroke-width=".25"')
s_+=f'<path d="M{cl} {q((0,ZT))[1]}V{q((0,ZB))[1]}" stroke="#aaa" stroke-width=".12" stroke-dasharray="3 .8 .6 .8"/>'
s_+=rect(-4.5,wz[0],4,wz[0]-wz[1],'fill="none" stroke="#1d1f24" stroke-width=".15" stroke-dasharray=".8 .5"')+rect(.5,wz[0],4,wz[0]-wz[1],'fill="none" stroke="#1d1f24" stroke-width=".15" stroke-dasharray=".8 .5"')+rect(-.5,wz[0],1,wz[0]-wz[1],'fill="#cfd6e2" stroke="#1d1f24" stroke-width=".15"')
for s in(1,-1):
    for n in dn: s_+='<path d="M'+'L'.join('%.3f %.3f'%q(m(pts(k)[n],s)) for k in range(NL,N+1))+'" fill="none" stroke="#9aa3b5" stroke-width=".13" stroke-dasharray=".7 .6"/>'
    s_+=cr(m(A,s),SH/2,'#c22',.25)+''.join(cr(m(dn[n],s),.5,'#123c82') for n in dn)+''.join(cr(m(up[n],s),.5,'#2a7a2e') for n in up)
s_+=''.join(tx((dn[n][0]+1.8,dn[n][1]-.9),n,'#123c82') for n in('H','J2','J3'))+tx((dn['J1'][0]+1.8,dn['J1'][1]+.3),'J1','#123c82')+''.join(tx((up[n][0]+1.8,up[n][1]-.8),n,'#2a7a2e') for n in('H','J2','J3'))+tx((up['J1'][0]-1.8,up['J1'][1]-.8),'J1','#2a7a2e','end')
s_+=tx((0,A[1]+3),'A: drill #52','#c22','middle')+tx((0,-54),'web end','#333','middle')+f'<path d="M{cl-25} {Hh-6}v2h50v-2" fill="none" stroke="#1d1f24" stroke-width=".25"/>'+tx((0,Z1-Hh+1),'Check: this bar is 50 mm','#1d1f24','middle')+'</svg>'
# back of the baseplate, full size
bk=f'<svg width="{W}mm" height="68mm" viewBox="0 0 {W} 68" font-family="Arial" font-size="2.5">'+rect(-BW/2,ZT,BW,ZT-ZB,'fill="#fff" stroke="#1d1f24" stroke-width=".25"')
bk+=''.join(rect(g*TX-TO/2,ZB+TL,TO,TL,'fill="#dbe7fb" stroke="#1450c0" stroke-width=".2"')+rect(g*TX-TO/2,ZB+TL+1,TO,1,'fill="#1450c0"')+cr((g*A[0],A[1]),SH/2,'#c22',.25) for g in(1,-1))
bk+=tx((0,A[1]+3),'shafts','#c22','middle')+tx((0,-40),'2 tubes, 5/32", 50 mm long','#1450c0','middle')+tx((0,-44),'44.0 mm between centres','#1450c0','middle')+tx((0,-52),'open ends flush with this edge','#333','middle')+tx((0,2),'top ends plugged','#1450c0','middle')+'</svg>'
# side view, full size: nose to the left
yq=lambda y:28-y
def R(y0,y1,z0,z1,a): return f'<rect x="{yq(y0):.2f}" y="{Z1-z1:.2f}" width="{y0-y1:.2f}" height="{z1-z0:.2f}" {a}/>'
SW=80; ink='stroke="#1d1f24" stroke-width=".2"'
sd=f'<svg width="{SW}mm" height="114mm" viewBox="0 0 {SW} 114" font-family="Arial" font-size="2.5">'
sd+=R(BD-BB,-BB,ZBASE-12.7,ZBASE,'fill="#ead9bf" '+ink)+R(-PY+PO/2,-PY-PO/2,ZBASE-IN,ZB+TL,'fill="#c9ced8" '+ink)+R(-PY+TO/2,-PY-TO/2,ZB,ZB+TL,'fill="#8fb6f5" fill-opacity=".55" stroke="#1450c0" stroke-width=".2"')
sd+=R(card,card-T_,ZB,ZT,'fill="#f4f6fa" '+ink)+R(web[1][1],card,wz[1],wz[0],'fill="#cfd6e2" '+ink)+R(-2.13,-FACE-23.3,A[1]-SH/2,A[1]+SH/2,'fill="#e3b341" '+ink)+R(-FACE-.76,-FACE-3.26,A[1]-2.2,A[1]+2.2,'fill="#e3b341" '+ink)
sd+=f'<circle cx="{yq(0)}" cy="{Z1+72.1:.2f}" r="9.92" fill="none" stroke="#0f3360" stroke-width=".5"/><path d="M{yq(0)} {Z1-dn["H"][1]:.2f}V{Z1+72.1:.2f}" stroke="#7d8aa3" stroke-width="2"/><path d="M{yq(-2.53)} {Z1-A[1]:.2f}V{Z1-dn["H"][1]:.2f}" stroke="#d63fb4" stroke-width="1"/>'
t2=lambda y,z,t,c='#1d1f24',an='start':f'<text x="{yq(y):.2f}" y="{Z1-z:.2f}" fill="{c}" text-anchor="{an}">{t}</text>'
sd+=t2(26,3,'nose')+t2(-24,-1.5,'5/32" tube','#1450c0')+t2(-42,-24,'handle','#8a6500','middle')+t2(-23,-70,'1/8" post')+t2(23,-97,'base, 1/2" wood')+t2(12,-83.5+.2,'','#333')+t2(24,-40,'keel web')+t2(26,-73,'wheel')+'</svg>'
# base, full size, from above: nose at the bottom
bs=f'<svg width="92mm" height="{BD+2}mm" viewBox="-46 -1 92 {BD+2}" font-family="Arial" font-size="2.5"><rect x="-45" y="0" width="90" height="{BD}" fill="#fff" {ink}/>'
yb=BB-PY
for g in(1,-1): bs+=f'<circle cx="{g*TX}" cy="{yb:.3f}" r="{PO/2:.3f}" fill="none" stroke="#c22" stroke-width=".25"/><path d="M{g*TX-2.6} {yb:.3f}h5.2M{g*TX} {yb-2.6:.3f}v5.2" stroke="#c22" stroke-width=".12"/>'
bs+=f'<text x="0" y="{yb+6:.2f}" text-anchor="middle" fill="#c22">2 post holes: 1/8", {IN} mm deep, 44.0 mm apart</text><text x="0" y="4" text-anchor="middle" fill="#555">back edge (handle side)</text><text x="0" y="{BD-2}" text-anchor="middle" fill="#555">front edge (nose)</text><path d="M-25 48v2h50v-2" fill="none" {ink}/><text x="0" y="54" text-anchor="middle">Check: this bar is 50 mm</text></svg>'
page=f'''<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>F4F-4 landing gear: display stand</title><style>{css}.g{{display:grid;grid-template-columns:{W}mm 1fr;gap:6mm}}</style>
<h1>F4F-4 landing gear, 1:32: display stand</h1><p class="sub">For the parts ordered Dec 22, 2026, without the kit. The gear and its baseplate are one piece, which lifts off a separate base. Print both pages at 100% (“Actual size”).</p>
<div class="g"><div>{s_}<p style="font-size:8pt;margin-top:1mm">Front of the baseplate, from the nose</p></div><div>
<h2 style="margin-top:0">1. Baseplate, front</h2><ul>{li(['<b>Plate:</b> flat hardwood or acrylic, 1/4" (6.35 mm) thick, 60 × 60 mm. Glue this template to its front.',
'<b>Shaft holes A:</b> #52, square to the face, <b>4.0 mm apart</b>. With the gears in hand, first drill the pair in a strip of 0.030" styrene, try the gears on it, and then use that strip as the drill guide. A little wide (up to 4.2) still works; closer than 4.0 jams the gears.',
'<b>Keel web:</b> glue its tail end to the grey outline, square to the face. The tail end is the one nearer the ears (5.0 mm, against 5.4 mm at the nose). Brace it with a 4 × 4 × 10 mm strip on each side (dashed).',
'<b>Keep the front flat.</b> The tires pass 1.1 mm in front of it.'])}</ul>
<h2>2. What differs from the bench sheet</h2><ul>{li([f'<b>Sheave shafts:</b> {SHAFT:.0f} mm, not 15.7, because this plate is thicker than the kit’s backplate. Leave one about 20 mm longer, as the handle.',
f'<b>Drive rods:</b> back face {gap:.1f} mm in front of the plate.','<b>Skip</b> step 7 (backplate), step 10 (lock pins) and the shaft plate.'])}</ul></div></div>
<div class="two"><div><h2>No gears or springs yet?</h2><ul>{li(['<b>Without gears:</b> each leg still swings; turn each shaft by hand.','<b>Without springs:</b> put a 9.5 mm piece of 1/16" tube where the spring goes, dry, and wrap tape from the cylinder to the foot. Leave the cap unglued so the spring can go in later.'])}</ul></div>
<div><h2>Try it</h2><ul>{li([f'Turn the shaft {P[N]["crank_deg"]:.0f}°: joints go from the <b style="color:#123c82">blue</b> marks (down) to the <b style="color:#2a7a2e">green</b> (up).','One leg alone first, dry, then both.','If it binds, sand the flat faces, not the holes.'])}</ul></div></div>
<div class="pg g" style="grid-template-columns:92mm 1fr"><div><h2 style="margin-top:0">Base, from above</h2>{bs}<h2>Back of the baseplate</h2>{bk}</div><div><h2 style="margin-top:0">From the side, wheels down</h2>{sd}</div></div>
<h2>3. Base and posts</h2><ul>{li([f'<b>Base:</b> 90 × {BD} mm, 1/2" wood. Drill the two post holes square to it.',f'<b>Posts:</b> two pieces of 1/8" tube or rod, {POST:.0f} mm long. Glue them {IN} mm into the base, so {POST-IN:.0f} mm stands up. Both tips must be level.',
f'<b>Tubes:</b> two pieces of 5/32" tube, {TL} mm long. Clear the cut ends inside with a drill or knife point, and check that they slide on the posts. Cap one end of each with a dot of 0.030" styrene.',
'<b>Glue the tubes while they sit on the posts</b>, capped ends up, so they match exactly: lay the plate’s back against both tubes, open ends level with its bottom edge, and epoxy along both sides. Keep glue out of the open ends. Lift the plate off before the epoxy is fully hard.',
'<b>To show it:</b> lower the gear onto the posts until the caps rest on the tips. The wheels then clear the base by about 7 mm. To take it off, lift by the baseplate, not the legs.'])}</ul></html>'''
if __name__=='__main__':
    chrome=next(c for c in(shutil.which('google-chrome'),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome') if c and pathlib.Path(c).exists())
    with tempfile.TemporaryDirectory() as t:
        h=pathlib.Path(t)/'c.html'; h.write_text(page,encoding='utf-8'); o=CAD/'print/bench-stand-template.pdf'
        subprocess.run([chrome,'--headless','--no-sandbox','--disable-gpu','--no-pdf-header-footer','--user-data-dir='+t+'/p','--print-to-pdf='+str(o),h.as_uri()],check=True,stderr=subprocess.DEVNULL); print('wrote',o)
