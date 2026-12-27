# Fit-test checklist for the printed parts ordered on Dec 22: makes print/fit-test-checklist.pdf (2 pages, print at 100%).
# Sizes come from the ordered design's geometry (docs/gear-data/current.js). Needs only Python and Google Chrome.
import base64, json, math, pathlib, shutil, struct, subprocess, tempfile
CAD=pathlib.Path(__file__).resolve().parent; s=(CAD.parent/'docs/gear-data/current.js').read_text(encoding='utf-8')
D=json.JSONDecoder().raw_decode(s[s.index('var GEAR=')+9:])[0]['data']; P=D['poses']; NL,N=D['NL'],D['N']
def box(m):
    r=base64.b64decode(m['v']); v=struct.unpack('<%df'%(len(r)//4),r); return [(min(v[i::3]),max(v[i::3])) for i in range(3)]
B={m['name']:box(m) for ms in D['bodies'].values() for m in ms}; F={k:box(m) for k,m in D['fixed'].items() if 'v' in m}
th=lambda n:B[n][1][1]-B[n][1][0]; WIRE,SH=0.039*25.4,25.4/16
A,D4,D3=(P[0][k][:2] for k in('crank','yoke4','yoke3'))
Y3=27.26887789873021                                      # D3 to J3, geom.py
def pts(k):
    p=P[k]; return dict(H=p['oleo'][:2],J1=p['ofoot'][:2],J2=p['bracket'][:2],J3=[D3[0]+Y3*math.cos(p['yoke3'][2]),D3[1]+Y3*math.sin(p['yoke3'][2])])
dn,up=pts(NL),pts(N); d=math.dist
assert abs(d(dn['J2'],dn['J3'])-6.0671)<.01 and abs(d(up['J2'],up['J3'])-6.0671)<.01    # the knuckle's length holds at both ends
web=F['keel_e7']; card=web[1][0]; gap=B['crank'][1][0]-card                               # y runs toward the nose: the drive rod's back face to the block
travel=d(P[NL]['oleo'][:2],P[NL]['ofoot'][:2])-d(P[0]['oleo'][:2],P[0]['ofoot'][:2])
if __name__=='__main__': print({k:[tuple(round(x,2) for x in r) for r in v] for k,v in B.items()},'\nkeel',web,'gap',gap,'travel',travel)
sz=lambda v:f'{v:.2f}</td><td class="n">{v/25.4:.3f}'
BL='<span class="bl"></span>'; CK='<span class="ck"></span>'
over=lambda a,b,x=WIRE,y=WIRE:d(a,b)+(x+y)/2
rows=[('drive_rod_crank','Thickness',th('crank'),2),('lower_link','Thickness',th('y3_aft'),4),('upper_frame_aft','Thickness at the D4 boss',th('y4_aft'),2),('upper_frame_fore','Thickness at the D4 boss',th('y4_fore'),2),
 ('axle_bracket','Width along the J3 pins',th('bracket'),2),('oleo_cap','Width across the pin hole',th('oleo_cap'),2),('oleo_foot','Width across the pin hole',th('oleo_foot'),2),('keel_web_e7','Web thickness',1.0,1),('keel_web_e7','Outside of ear to outside of ear',11.96,1)]
pins=[('drive_rod_crank','A (1/16" shaft) to H',over(A,dn['H'],SH),2),('lower_link','D3 to J3',over(D3,dn['J3']),4),('upper_frame, all four','D4 to J1',over(D4,dn['J1']),4),('axle_bracket','J2 to J3',over(dn['J2'],dn['J3']),2)]
T=lambda R:''.join(f'<tr><td class="m">{a}</td><td>{b}</td><td class="n">{sz(v)}</td><td>{BL*q}</td></tr>' for a,b,v,q in R)
# the jig, full size, seen from the nose: x to the right, z up, in mm
X0,Z1=-9,2; W,Hh=52,76; q=lambda p:(p[0]-X0,Z1-p[1])
def cross(p,r,c,lab,dx,dy,an='start'):
    x,y=q(p); return f'<circle cx="{x:.3f}" cy="{y:.3f}" r="{r}" fill="none" stroke="{c}" stroke-width=".18"/><path d="M{x-r-.9:.3f} {y:.3f}h{2*r+1.8}M{x:.3f} {y-r-.9:.3f}v{2*r+1.8}" stroke="{c}" stroke-width=".14"/><text x="{x+dx:.2f}" y="{y+dy:.2f}" text-anchor="{an}" fill="{c}">{lab}</text>'
path=lambda n:'<path d="M'+'L'.join('%.3f %.3f'%q(pts(k)[n]) for k in range(NL,N+1))+'" fill="none" stroke="#8a93a5" stroke-width=".15" stroke-dasharray=".7 .6"/>'
wx,wy=q((web[0][0],0))[0],0; wz=(-41.72,-51.80); e=q((-.5,wz[0])); 
svg=f'<svg width="{W}mm" height="{Hh}mm" viewBox="0 0 {W} {Hh}" font-family="Arial" font-size="2.5"><rect x=".1" y=".1" width="{W-.2}" height="{Hh-.2}" fill="#fff" stroke="#999" stroke-width=".15"/>'
svg+=f'<path d="M{q((0,0))[0]} 1V{Hh-1}" stroke="#aaa" stroke-width=".12" stroke-dasharray="3 .8 .6 .8"/><rect x="{e[0]}" y="{e[1]:.3f}" width="1" height="{wz[0]-wz[1]:.3f}" fill="#cfd6e2" stroke="#1d1f24" stroke-width=".15"/>'
svg+=''.join(path(n) for n in dn)+cross(A,SH/2,'#c22','A: drill #52',2.2,-1.5)
svg+=''.join(cross(p,.5,'#1d1f24',n,-3.2,.9,'end') for n,p in(('D4',D4),('D3',D3)))
svg+=''.join(cross(dn[n],.5,'#123c82',n+' down',*((2,.9) if n=='H' else (-1.9,.9,'end'))) for n in dn)+''.join(cross(up[n],.5,'#2a7a2e',n+' up',*o) for n,o in dict(H=(2,.9),J1=(-1.8,.9,'end'),J2=(2,-.6),J3=(-1.2,3,'end')).items())
svg+=f'<text x="1.5" y="{Hh-5.2}" fill="#555">web end</text><text x="1.5" y="{Hh-1.8}" fill="#555">1.0 × {wz[0]-wz[1]:.1f}</text></svg>'
li=lambda a:''.join(f'<li>{CK}<div>{x}</div></li>' for x in a)
css='''@page{size:letter;margin:11mm 12mm}*{box-sizing:border-box}body{font:9.6pt/1.33 Arial,Helvetica,sans-serif;color:#1d1f24;margin:0}h1{font-size:16pt;margin:0 0 1mm}.sub{color:#444;border-bottom:.5mm solid #1d1f24;padding-bottom:2mm;margin:0 0 2.5mm}
h2{font-size:11.5pt;color:#123c82;margin:3.2mm 0 1.2mm;break-after:avoid}p{margin:0 0 1.5mm}table{border-collapse:collapse;width:100%}th{text-align:left;font-size:8.6pt;border-bottom:.3mm solid #888;padding:.6mm 1.5mm .6mm 0}td{border-bottom:.15mm solid #bbb;padding:1mm 1.5mm 1mm 0}
.n{text-align:right;padding-right:4mm;white-space:nowrap}.m{font-family:"Liberation Mono",Menlo,monospace;font-size:8.6pt}.bl{display:inline-block;width:13mm;border-bottom:.25mm solid #333;height:3.6mm;margin-right:2.5mm}.bl.w{width:30mm}
ul{list-style:none;margin:0;padding:0}li{display:flex;gap:2mm;margin:0 0 1.25mm;break-inside:avoid}.ck{flex:0 0 3.1mm;width:3.1mm;height:3.1mm;border:.25mm solid #333;margin-top:.7mm;display:inline-block}.pg{break-before:page}.two{display:grid;grid-template-columns:1fr 1fr;gap:7mm}.jig{display:grid;grid-template-columns:52mm 1fr;gap:6mm}.box{border:.3mm solid #c22;padding:2mm 3mm;margin-top:2.5mm}.bar{width:50mm;height:2mm;border:.2mm solid #333;border-top:0;margin:1mm 0 0}'''
html=f'''<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>F4F-4 landing gear: fit-test checklist</title><style>{css}</style>
<h1>F4F-4 landing gear, 1:32: fit-test checklist</h1><p class="sub">For the 17 printed pieces ordered Dec 22, 2026. A dry test of one leg, no glue. Assembly itself is on the bench sheet. Print at 100% (“Actual size”).</p>
<h2>1. Before you drill or sand anything</h2><ul>{li(['<b>Count 17:</b> 2 drive_rod_crank, 2 upper_frame_aft, 2 upper_frame_fore, 4 lower_link, 2 axle_bracket, 2 oleo_cap, 2 oleo_foot, 1 keel_web_e7. Open the bags over a tray: the caps and feet are only about 3 mm long.',
'<b>Photograph every piece</b> beside the calipers, front and back. If something is broken or missing, contact Craftcloud before working on it.','<b>Look for</b> cracks at the holes, support stubs on the flat faces, and a tacky surface. If a part feels tacky, handle it with gloves and ask Craftcloud before you go on.','<b>Lay the flat parts on glass.</b> Press one end: a warped part rocks. Mark any that do.'])}</ul>
<h2>2. Measure</h2><p>Thickness matters most: the moving parts are only <b>0.15 mm (0.006")</b> apart, so a face 0.15 mm too thick uses up a whole gap. Sand high faces flat, wet, on 400–600 grit.</p>
<table><tr><th>Part</th><th>Measure</th><th class="n">mm</th><th class="n">inch</th><th>Yours</th></tr>{T(rows)}</table>
<h2>3. Drill, then check hole to hole</h2><ul>{li(['Before drilling, try the 0.039" wire in one hole of each part. Tight is expected: the holes are printed at 1.0 mm. Went in undrilled: <span class="bl w"></span>','Drill by hand: <b>#60</b> for every wire hole, <b>#52</b> for hole A in the drive rods. Leave the pin A and lock holes until this test has passed.','The wire should turn freely with no visible wobble. Holes that wobble: <span class="bl w"></span>'])}</ul>
<p>Put a wire in each hole and measure <b>across the outside of both wires</b>. The sizes below include the wire.</p>
<table><tr><th>Part</th><th>Holes</th><th class="n">mm</th><th class="n">inch</th><th>Yours</th></tr>{T(pins)}</table>
<ul style="margin-top:1.5mm">{li(['Stack the four lower_link pieces on two wires. They should all drop on together. Do the same with the four upper frames, turning two over so the bosses don’t clash.'])}</ul>
<div class="pg"><h2 style="margin-top:0">4. Dry-fit one leg, joint by joint</h2><p>Use wires cut about 5 mm long over size, so they pull out again. After each step, tip the leg from side to side: the new joint should <b>swing freely</b>, without a push.</p>
<ul>{li([f'<b>Oleo, without the spring.</b> 1/32" core into the foot, 1/16" piston over it, 3/32" cylinder over the piston and onto the cap. The piston should slide freely. Set H to J1 to <b>{over(dn["H"],dn["J1"]):.2f} mm ({over(dn["H"],dn["J1"])/25.4:.3f}")</b> across the outside of the wires, and hold it there with a strip of tape.',
'<b>J2:</b> knuckle between the two upper frames, bosses facing outward.','<b>J1:</b> oleo foot between the frames.','<b>J3:</b> one lower link on each side of the knuckle.','<b>D4 and D3:</b> frame bosses and links between the keel web’s ears. Use short wires from outside: one long wire would block the leg as it folds.','<b>H:</b> drive rod on the tail side of the oleo.'])}</ul>
<p>Tight joints, and which face you sanded: <span class="bl" style="width:105mm"></span></p>
<h2>5. Swing it on a test block</h2><div class="jig"><div>{svg}<p style="font-size:8pt;margin-top:1mm">Full size, seen from the nose: the airplane’s <b>left</b> leg. Check: this bar is 50 mm.</p><div class="bar"></div></div>
<ul>{li(['Glue this template to a flat block at least 6 mm thick. Drill A square to the face, #52. This stands in for the kit’s backplate, so nothing on the kit gets cut yet.',
'Tape the keel web’s tail end to the block, on the grey outline and square to the face. The tail end is the one slightly nearer the ears (5.0 mm, against 5.4 mm at the nose). The D3 and D4 holes should line up with their marks.',
f'Put a piece of 1/16" rod through A and push the drive rod’s large hole onto it, with its back face <b>{gap:.1f} mm</b> from the block. Hold it with a dab of tack putty.',
'<b>Gear down:</b> looking straight along the wires, H, J1, J2 and J3 should sit over the <b style="color:#123c82">blue</b> marks. Farthest off: <span class="bl"></span> mm',
f'<b>Turn the drive rod</b> {P[N]["crank_deg"]:.0f}° slowly to gear up. The joints should follow the dashed paths to the <b style="color:#2a7a2e">green</b> marks. Farthest off: <span class="bl"></span> mm',
'<b>Feel for a tight spot.</b> Where: <span class="bl w"></span> What touches: <span class="bl w"></span>',
'<b>Push the knuckle sideways</b> (nose to tail), gear down. Movement: <span class="bl"></span> mm. Does anything bend? <span class="bl"></span>',
'Swing it 20 times, then look at the holes and edges again for cracks or white marks.','Add the wheel on its axle with a 0.4 mm washer, and swing it once more.'])}</ul></div>
<div class="two"><div><h2>6. Decide</h2><ul>{li(['<b>Swings freely, marks within about 0.5 mm:</b> build the second leg, then go to the bench sheet.','<b>Binds:</b> sand the flat faces, not the holes, and repeat step 5.','<b>Cracked, badly warped, or marks far off:</b> stop and work out why before printing more.'])}</ul></div>
<div><h2>7. Film for LinkedIn Part 3</h2><ul>{li(['The 17 pieces laid out beside a coin.','One part in the calipers, with the reading visible.','The first full swing on the block, straight on.','The same swing on the 3D page (“Ordered parts (Dec 22)”).'])}</ul></div></div>
<div class="box"><b>For the cutaway-matched design:</b> its new printed parts are not ordered yet. Before ordering, carry over from this test: the real thickness of a 0.80 mm part <span class="bl"></span>, whether the 0.15 mm gaps were enough <span class="bl"></span>, and how the 1.0 mm holes printed <span class="bl"></span>.</div></div></html>'''
if __name__=='__main__':
    chrome=next(c for c in(shutil.which('google-chrome'),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome') if c and pathlib.Path(c).exists())
    with tempfile.TemporaryDirectory() as t:
        h=pathlib.Path(t)/'c.html'; h.write_text(html,encoding='utf-8'); o=CAD/'print/fit-test-checklist.pdf'
        subprocess.run([chrome,'--headless','--no-sandbox','--disable-gpu','--no-pdf-header-footer','--user-data-dir='+t+'/p','--print-to-pdf='+str(o),h.as_uri()],check=True,stderr=subprocess.DEVNULL); print('wrote',o)
