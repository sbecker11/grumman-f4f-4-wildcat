# Rebuild the 3D page. One viewer, one geometry file per gear design:
#   docs/gear-viewer.js, .css     the viewer, from cad/viewer/, shared by every design
#   docs/gear-data/<id>.js        one design's gear: parts, motion, landmarks and description (design.json + anim_data2.json)
#   docs/gear-data/index.js       the list the page's dropdown offers: every geometry file in that folder
#   docs/cad-animation.html       the page; ?gear=<id> picks a design
# A design whose anim_data2.json is not here (it is large, and made by the sweep scripts) keeps the geometry it has.
# The standard design is in cad/standard/.
# To add a design: give its folder in cad/experiments/ a design.json, landmarks.json and anim_data2.json, and run this.
import base64, hashlib, json, pathlib, re, subprocess, sys
CAD=pathlib.Path(__file__).resolve().parent; DOCS=CAD.parent/'docs'; V=CAD/'viewer'; PP=CAD/'photo_points'; GD=DOCS/'gear-data'; GD.mkdir(exist_ok=True)
js=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False).replace('</','<\\/')
read=lambda p:p.read_text(encoding='utf-8')
def write(p,s): p.write_text(s,encoding='utf-8'); print('wrote',p.relative_to(CAD.parent))
s='\n'.join([read(PP/'solve.js'),read(PP/'points.js'),'const KIT_DATA='+js(json.loads(read(CAD/'kit_outline.json')))+';','const PLATE_PHOTO='+js(dict(json.loads(read(V/'plate-photo.json')),src='data:image/webp;base64,'+base64.b64encode((V/'plate-photo.webp').read_bytes()).decode()))+';',read(V/'viewer.js'),read(V/'shell.js').replace('__MARKUP__',js(read(V/'viewer.html')))])
write(DOCS/'gear-viewer.js',s)
write(DOCS/'gear-viewer.css',read(V/'viewer.css').replace('__PP_CSS__',read(PP/'points.css')))
write(DOCS/'cad-animation.html',read(V/'page.html'))
ui=hashlib.md5(((DOCS/'gear-viewer.js').read_bytes()+(DOCS/'gear-viewer.css').read_bytes()).replace(b'\r',b'')).hexdigest()[:7]   # names this version of the page in the UX recordings
write(DOCS/'ux-log.js',read(V/'ux-log.js').replace('__BUILD__',ui)); write(DOCS/'ux-report.html',read(V/'ux-report.html'))
def limit(g,data,lm):                                     # design.json's "up_stop": the gear position slider ends at this fraction of the retraction
    e=data['NL']+(data['N']-data['NL'])*g.get('up_stop',1); n=int(e+1e-9); f=round(e-n,6); P,S=data['poses'][:n+1],data['sweep'][:n+1]
    if f:                                                 # it ends between two checked positions: add one there, in proportion (they are 1% of the travel apart)
        mix=lambda a,b:{k:mix(a[k],b[k]) for k in a} if isinstance(a,dict) else [mix(x,y) for x,y in zip(a,b)] if isinstance(a,list) else round(a+(b-a)*f,5)
        P.append(mix(data['poses'][n],data['poses'][n+1])); S.append(dict(min(data['sweep'][n:n+2],key=lambda r:r['minclr']),k=n+1))
        for l in lm['landmarks']:
            if 'worldK' in l: l['worldK'][n+1]=mix(l['worldK'][n],l['worldK'][n+1])
    return dict(data,N=len(P)-1,poses=P,sweep=S)
for d in [CAD/'standard',CAD]+sorted((CAD/'experiments').iterdir()):   # the standard design, the parts ordered Dec 22 (this folder's own files), the experiments
    if not (d/'design.json').exists(): continue
    g=json.loads(read(d/'design.json')); data=d/'anim_data2.json'; lm=d/'landmarks.json' if d!=CAD else PP/'landmarks.json'
    if data.exists(): write(GD/(g['id']+'.js'),'// Gear geometry: '+g['name']+'. Made by cad/build_animation.py from '+str(d.relative_to(CAD.parent))+'/\nvar GEAR='+js(dict(g,landmarks=(L:=json.loads(read(lm))),data=limit(g,json.loads(read(data)),L)))+';\n')
    elif (GD/(g['id']+'.js')).exists():                   # keep its geometry, but take any new wording from design.json
        t=read(GD/(g['id']+'.js')); i=t.index('var GEAR=')+9; old=json.JSONDecoder().raw_decode(t[i:])[0]; write(GD/(g['id']+'.js'),t[:i]+js(dict(g,data=old['data'],landmarks=old['landmarks']))+';\n')
def head(p):                                              # the description at the front of a geometry file
    t=read(p); return {k:json.loads(re.search(r'"%s":("(?:[^"\\]|\\.)*"|\d+)'%k,t)[1]) for k in ('id','order','name')}
ls=sorted((head(p) for p in GD.glob('*.js') if p.name!='index.js'),key=lambda g:(g['order'],g['name']))
write(GD/'index.js','// Gear geometry files offered in the dropdown. Made by cad/build_animation.py\nvar GEAR_FILES='+js(ls)+';\n')
for old,i in (('cad-animation-dead-centre.html','standard'),('cad-animation-keel-slider.html','keel-slider')):   # old addresses
    write(DOCS/old,f'<!DOCTYPE html>\n<meta charset="utf-8"><title>Moved</title>\n<meta http-equiv="refresh" content="0;url=cad-animation.html?gear={i}">\n<p>This design is now on <a href="cad-animation.html?gear={i}">the 3D model page</a>.</p>\n')
# the gear geometry may have changed: refresh the red wheel-well contact marks (docs/well-hits.js)
if subprocess.run([sys.executable,str(CAD/'well_hits.py')]).returncode: sys.exit('WARNING: the page was built, but its red contact marks are OUT OF DATE. Run: pip install numpy trimesh rtree manifold3d ; then python3 cad/well_hits.py')
