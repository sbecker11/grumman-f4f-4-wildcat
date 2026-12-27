# Rebuild the 3D page. One viewer, one geometry file per gear design:
#   docs/gear-viewer.js, .css     the viewer, from cad/viewer/, shared by every design
#   docs/gear-data/<id>.js        one design's gear: parts, motion, landmarks and description (design.json + anim_data2.json)
#   docs/gear-data/index.js       the list the page's dropdown offers: every geometry file in that folder
#   docs/cad-animation.html       the page; ?gear=<id> picks a design
# A design whose anim_data2.json is not here (it is large, and made by the sweep scripts) keeps the geometry it has.
# To add a design: give its folder in cad/experiments/ a design.json, landmarks.json and anim_data2.json, and run this.
import base64, json, pathlib, re, subprocess, sys
CAD=pathlib.Path(__file__).resolve().parent; DOCS=CAD.parent/'docs'; V=CAD/'viewer'; PP=CAD/'photo_points'; GD=DOCS/'gear-data'; GD.mkdir(exist_ok=True)
js=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False).replace('</','<\\/')
read=lambda p:p.read_text(encoding='utf-8')
def write(p,s): p.write_text(s,encoding='utf-8'); print('wrote',p.relative_to(CAD.parent))
s='\n'.join([read(PP/'solve.js'),read(PP/'points.js'),'const KIT_DATA='+js(json.loads(read(CAD/'kit_outline.json')))+';','const PLATE_PHOTO='+js(dict(json.loads(read(V/'plate-photo.json')),src='data:image/webp;base64,'+base64.b64encode((V/'plate-photo.webp').read_bytes()).decode()))+';',read(V/'viewer.js'),read(V/'shell.js').replace('__MARKUP__',js(read(V/'viewer.html')))])
write(DOCS/'gear-viewer.js',s)
write(DOCS/'gear-viewer.css',read(V/'viewer.css').replace('__PP_CSS__',read(PP/'points.css')))
write(DOCS/'cad-animation.html',read(V/'page.html'))
def limit(g,data):                                        # design.json's "up_stop": the gear position slider ends at this fraction of the retraction
    n=data['NL']+round((data['N']-data['NL'])*g.get('up_stop',1))
    return dict(data,N=n,poses=data['poses'][:n+1],sweep=data['sweep'][:n+1])
for d in [CAD]+sorted((CAD/'experiments').iterdir()):
    if not (d/'design.json').exists(): continue
    g=json.loads(read(d/'design.json')); data=d/'anim_data2.json'; lm=d/'landmarks.json' if d!=CAD else PP/'landmarks.json'
    if data.exists(): write(GD/(g['id']+'.js'),'// Gear geometry: '+g['name']+'. Made by cad/build_animation.py from '+str(d.relative_to(CAD.parent))+'/\nvar GEAR='+js(dict(g,data=limit(g,json.loads(read(data))),landmarks=json.loads(read(lm))))+';\n')
    elif (GD/(g['id']+'.js')).exists():                   # keep its geometry, but take any new wording from design.json
        t=read(GD/(g['id']+'.js')); i=t.index('var GEAR=')+9; old=json.JSONDecoder().raw_decode(t[i:])[0]; write(GD/(g['id']+'.js'),t[:i]+js(dict(g,data=old['data'],landmarks=old['landmarks']))+';\n')
def head(p):                                              # the description at the front of a geometry file
    t=read(p); return {k:json.loads(re.search(r'"%s":("(?:[^"\\]|\\.)*"|\d+)'%k,t)[1]) for k in ('id','order','name')}
ls=sorted((head(p) for p in GD.glob('*.js') if p.name!='index.js'),key=lambda g:(g['order'],g['name']))
write(GD/'index.js','// Gear geometry files offered in the dropdown. Made by cad/build_animation.py\nvar GEAR_FILES='+js(ls)+';\n')
for old,i in (('cad-animation-dead-centre.html','square-knee'),('cad-animation-keel-slider.html','keel-slider')):   # old addresses
    write(DOCS/old,f'<!DOCTYPE html>\n<meta charset="utf-8"><title>Moved</title>\n<meta http-equiv="refresh" content="0;url=cad-animation.html?gear={i}">\n<p>This design is now on <a href="cad-animation.html?gear={i}">the 3D model page</a>.</p>\n')
# the gear geometry may have changed: refresh the red wheel-well contact marks (docs/well-hits.js)
if subprocess.run([sys.executable,str(CAD/'well_hits.py')]).returncode: sys.exit('WARNING: the page was built, but its red wheel-well marks are OUT OF DATE. Run: pip install numpy trimesh rtree ; then python3 cad/well_hits.py')
