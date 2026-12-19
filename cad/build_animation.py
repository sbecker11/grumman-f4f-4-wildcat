# Rebuild docs/cad-animation.html from the sweep data (run sweep.py first, ~15 min)
import json, pathlib
here=pathlib.Path(__file__).resolve().parent
s=(here/'animation_template.html').read_text().replace('__DATA__',json.dumps(json.load(open(here/'anim_data.json')),separators=(',',':')))
(here.parent/'docs'/'cad-animation.html').write_text(s); print('wrote docs/cad-animation.html')
