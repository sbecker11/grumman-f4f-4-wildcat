# Rebuild docs/cad-animation.html from the sweep data (run sweep2.py first, ~30 min)
import json, pathlib
here=pathlib.Path(__file__).resolve().parent; CAD=here.parents[1]; DOCS=CAD.parent/'docs'   # cad/experiments/dead-centre
s=(here/'animation_template.html').read_text().replace('__DATA__',json.dumps(json.load(open(here/'anim_data2.json')),separators=(',',':'))).replace('__KIT__',json.dumps(json.load(open(CAD/'kit_outline.json')),separators=(',',':')))   # kit_outline.json: the kit's side and top views, traced
pp=CAD/'photo_points'   # matched-points feature: landmarks, camera solver and the point-picking panel
s=s.replace('__PP_CSS__',(pp/'points.css').read_text()).replace('__SOLVE_JS__',(pp/'solve.js').read_text()).replace('__PP_JS__',(pp/'points.js').read_text()).replace('__LANDMARKS__',json.dumps(json.load(open(here/'landmarks.json')),separators=(',',':')))
(DOCS/'cad-animation-dead-centre.html').write_text(s); print('wrote docs/cad-animation-dead-centre.html')
