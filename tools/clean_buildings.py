# clean every building sprite (b_*) in the atlas in place: alpha 0/255 only + 32 colours (same spots, no code change)
# usage: python3 tools/clean_buildings.py [colors=32]   then bump atlas ?v= in public/game.js
import json, os, sys
from PIL import Image
from pixclean import hard_alpha, quantize
R = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
n = int(sys.argv[1]) if len(sys.argv) > 1 else 32
at = Image.open(os.path.join(R, 'atlas.webp')).convert('RGBA'); sp = json.load(open(os.path.join(R, 'atlas.json')))['sprites']
names = [k for k in sp if k.startswith('b_')]
for k in names:
    x, y, w, h = sp[k]; box = (x, y, x + w, y + h)
    at.paste(quantize(hard_alpha(at.crop(box)), n), box)
at.save(os.path.join(R, 'atlas.webp'), 'WEBP', quality=92, method=6)
print('cleaned', len(names))
