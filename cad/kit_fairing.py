# Add the belly fairing (kit part C36) to the kit's side-view outline: between the fairing's front and its tail, the belly line follows
# the fairing's bottom edge, from the same dimensions as the model of the part (c36.py). Edits kit_outline.json; safe to run again.
# Run after kit_trace.py, elev_clip.py and wing_dihedral.py:  python3 kit_fairing.py
import json, math, pathlib, c36 as C
F=pathlib.Path(__file__).resolve().parent/'kit_outline.json'; k=json.loads(F.read_text()); belly=C.BELLY-C.ZC      # heights are above the centre line
r=lambda t:math.sqrt(max(1-(1-t)**2,0.02))
edge=[(C.A_FRONT,belly)]+[(C.A_FRONT+C.CAP_L*t,belly-C.CAP_D*r(t)) for t in [0]+[i/8 for i in range(1,9)]]                                # front cap
edge+=[(C.A_HOOD,belly-C.HOOD_D)]                                                                                                       # strip under the keel web
edge+=[(C.A_HOOD+C.HOOD_L*t,belly-C.HOOD_D*(1-t**2.5)) for t in [i/16 for i in range(1,17)]]                                            # hood, down to its tail
a0,a1=edge[0][0],edge[-1][0]; o=k['side'][0]
on=[i for i,(a,u) in enumerate(o) if a0-0.6<=a<=a1+0.1 and u<-20]; assert on==list(range(on[0],on[-1]+1)),on                             # the stretch of belly it replaces
fwd=o[on[0]][0]<o[on[-1]][0]; new=[[round(a,2),round(u,2)] for a,u in (edge if fwd else edge[::-1])]
k['side'][0]=o[:on[0]]+new+o[on[-1]+1:]
if 'C36' not in k['note']: k['note']+='; the belly line follows the bottom of the fairing C36 (kit_fairing.py)'
F.write_text(json.dumps(k,separators=(',',':')) if '": ' not in F.read_text()[:300] else json.dumps(k)); print('replaced points',on,'with',len(new),'; fairing',round(a0,2),'to',round(a1,2),'lowest',min(u for a,u in new))
