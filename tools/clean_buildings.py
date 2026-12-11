# clean every building sprite (b_*) in the atlas in place: alpha 0/255 + master palette (tools/palette.png) + no orphan pixels
# usage: python3 tools/clean_buildings.py   then bump atlas ?v= in public/game.js
import json, os, sys
from PIL import Image
from pixclean import hard_alpha, quantize, despeckle, PALETTE
R = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
at = Image.open(os.path.join(R, 'atlas.webp')).convert('RGBA'); sp = json.load(open(os.path.join(R, 'atlas.json')))['sprites']
names = [k for k in sp if k.startswith('b_')]
for k in names:
    x, y, w, h = sp[k]; box = (x, y, x + w, y + h)
    at.paste(despeckle(quantize(hard_alpha(at.crop(box)), palette=PALETTE)), box)
at.save(os.path.join(R, 'atlas.webp'), 'WEBP', quality=92, method=6)
print('cleaned', len(names))
