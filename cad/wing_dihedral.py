# Tilt the traced wing outline up by the F4F-4's 4.5 deg dihedral (factory drawings give 4 deg 31'), pivoting where the wing meets
# the fuselage. The kit's top view is flat, so without this the wingtips sit ~12 mm too low at 1:32. Applies once (records itself
# in kit_outline.json "dihedral"); rerun after kit_trace.py + elev_clip.py. Also lifts the wingtip landmarks.
import json, math
DIH=4.5; L0=24.4          # deg; mm from the centre line to the wing root (wroot landmarks)
t=math.tan(math.radians(DIH)); lift=lambda l:max(0.0,abs(l)-L0)*t
k=json.load(open('kit_outline.json'))
if k.get('dihedral'):
    print('already applied:',k['dihedral']); raise SystemExit
for pl in k['top3']:
    for p in pl:
        if abs(p[1])<1e-6 and p[0]<200: p[1]=round(lift(p[2]),3)      # wing / fuselage outline at centre-line height (the tail is raised and left alone)
for pl in k['thin3'][3:]:                                               # flaps and ailerons
    for p in pl: p[1]=round(lift(p[2]),3)
k['dihedral']={'deg':DIH,'root_mm':L0}
json.dump(k,open('kit_outline.json','w'),separators=(',',':'))
lm=json.load(open('photo_points/landmarks.json'))
for l in lm['landmarks']:
    if l['id'] in ('wingtip_L','wingtip_R'): l['world'][1]=round(l['world'][1]+lift(l['world'][0]),2); print(l['id'],l['world'])
json.dump(lm,open('photo_points/landmarks.json','w'),indent=1)
print('dihedral applied, tip lift %.1f mm'%lift(181))
