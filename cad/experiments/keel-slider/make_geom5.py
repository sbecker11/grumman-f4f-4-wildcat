# Write cad5/geom.py for the keel-slider design from a fit5 result: python3 make_geom5.py fit5_N.json cad5/geom.py
import json, sys, math
sys.path.insert(0,'/home/claude'); import fit_photo_mk as F
d=json.load(open(sys.argv[1])); v=[float(x) for x in d['v']]
Ax,Az,D4x,D4z,D3x,D3z,C6,C5,Y4,Y3,AX,th0,trav,beta,sq,sp,fe,ff,LIFT=v[:19]
GDZ=float(sys.argv[3]) if len(sys.argv)>3 else 2.5   # slider centre pin G: this far BELOW D3 (negative = above)
# slider-crank: drive arm on the right sheave shaft, swinging symmetrically about horizontal over the retraction
half=trav/2; PHC=-half-th0
def zs(RC,th):
    a=th+PHC; cx,cz=Ax+RC*math.cos(a),Az+RC*math.sin(a)
    return cx,cz
def lift(RC):
    zg0=D3z-GDZ; cx,cz=zs(RC,th0); LD=math.hypot(cx,cz-zg0)
    cx1,cz1=zs(RC,th0+trav); return cz1-math.sqrt(LD*LD-cx1*cx1)-zg0, LD
lo,hi=0.5,10.0
for _ in range(80):
    m=(lo+hi)/2
    if lift(m)[0]<LIFT: lo=m
    else: hi=m
RC=(lo+hi)/2; LD=lift(RC)[1]
print('RC %.3f LD %.3f PHC %.1f deg  lift %.3f'%(RC,LD,math.degrees(PHC),lift(RC)[0]))
src=open(__import__('os').environ.get('GEOM_SRC','/home/claude/cad5/geom.py')).read()
import re
head=src[:src.index('_A  =')]
head=head.replace(src[src.index('# lower tube pair D3-J3.'):src.index('# The visible down pose')] if '# lower tube pair D3-J3.' in src else 'xx','# lower tube pair D3-J3. KEEL SLIDER: both legs\' lower pivots D3 ride on one keel slider that moves straight up\n# and down in a slotted guide on the keel web. A short drive arm on the right sheave shaft (radius RC) works a rigid rod\n# down to the slider\'s centre pin G, so the slider rises LIFT mm as the gear retracts (slider-crank).\n')
body=f'''_A  = ({Ax!r}, {Az!r})      # crank pivot (sheave), hidden
_D4 = ({D4x!r}, {D4z!r})    # upper frame pivot, on the fixed keel web
_D3 = ({D3x!r}, {D3z!r})    # lower tube pivot with the gear down (on the keel slider)
_C6, _C5, _Y4, _Y3, _AX = {C6!r}, {C5!r}, {Y4!r}, {Y3!r}, {AX!r}
FE, FF = {fe!r}, {ff!r}
TH0, TRAV = {th0!r}, {trav!r}
BETA, SQ, SP = {beta!r}, {sq!r}, {sp!r}
S1, S2 = {d['s1']!r}, {d['s2']!r}
LIFT = {LIFT!r}             # keel slider travel, mm (gear down -> gear up)
GDZ = {GDZ!r}               # slider centre pin G sits this far below the D3 pivots
RC, PHC = {RC!r}, {PHC!r}   # drive arm on the right sheave shaft: radius, angle from the crank
_LD = {LD!r}                # rigid rod, drive arm pin Cp -> slider pin G
'''
tail=src[src.index('def w(p):'):]
tail=tail.replace("A, D4, D3, KP = dr(_A), dr(_D4), dr(_D3), dr(_K)","A, D4, D3 = dr(_A), dr(_D4), dr(_D3)")
a=tail.index('def _pose(th,c):'); b=tail.index('    P=_circ(H')
tail=tail[:a]+'''def slider(th):
    """Drive arm pin Cp and the slider centre pin G (on the centre line) for crank angle th."""
    Cp=(_A[0]+RC*math.cos(th+PHC),_A[1]+RC*math.sin(th+PHC))
    G=(0.0, Cp[1]-math.sqrt(_LD*_LD-Cp[0]*Cp[0]))
    return Cp,G
def _pose(th,c):
    H=(_A[0]+_C6*math.cos(th),_A[1]+_C6*math.sin(th))
    Cp,G=slider(th)
    d3=(_D3[0], G[1]+GDZ)
'''+tail[b:]
tail=tail.replace("D3=dr(d3),Cp=dr(Cp))","D3=dr(d3),Cp=dr(Cp),G=dr(G))")
tail=tail.replace("DRIVE_ARM_LOCAL=(RC*math.cos(PHC), RC*math.sin(PHC))   # Cp in the crank's frame (x along A->H, z to the left)\n","")
open(sys.argv[2],'w').write(head+body+tail)
