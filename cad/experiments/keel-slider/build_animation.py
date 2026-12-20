# Rebuild docs/cad-animation.html from the sweep data (run sweep2.py first, ~30 min)
import json, pathlib
here=pathlib.Path(__file__).resolve().parent
s=(here/'animation_template.html').read_text().replace('__LIFT__','%.1f'%__import__('geom').LIFT).replace('__LIFTIN__','%.2f'%(__import__('geom').LIFT*32/25.4)).replace('__DATA__',json.dumps(json.load(open(here/'anim_data2.json')),separators=(',',':')))
(here.parents[2]/'docs'/'cad-animation-keel-slider.html').write_text(s); print('wrote docs/cad-animation-keel-slider.html')
