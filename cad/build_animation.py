# Rebuild docs/cad-animation.html from the sweep data (run sweep2.py first, ~30 min)
import json, pathlib
here=pathlib.Path(__file__).resolve().parent
s=(here/'animation_template.html').read_text().replace('__DATA__',json.dumps(json.load(open(here/'anim_data2.json')),separators=(',',':'))).replace('__KIT__',json.dumps(json.load(open(here/'kit_outline.json')),separators=(',',':')))   # kit_outline.json: the kit's side and top views, traced
(here.parent/'docs'/'cad-animation.html').write_text(s); print('wrote docs/cad-animation.html')
