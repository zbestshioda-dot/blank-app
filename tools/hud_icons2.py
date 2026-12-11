"""Cut the 21-icon HUD sheet (11 Dec) into public/assets/hud/*.webp (128px max side).
Run: python3 tools/hud_icons2.py <sheet.jpg> [name,name,...]   (2nd sheet: update,wardrobe,pet,settings,money,bug,invite)"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, 'tools'); from matte import matte, bbox
NAMES = ['coin', 'gem', 'energy', 'heart', 'rice', 'smile', 'alien', 'bowl', 'scroll', 'book', 'welcome', 'chat',
         'run', 'phone', 'menu', 'eye', 'laugh', 'rest', 'taxi', 'bag', 'trash']
if len(sys.argv) > 2: NAMES = sys.argv[2].split(',')
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'))
d = np.abs(im.astype(int) - np.median(im[:8].reshape(-1, 3), 0)).sum(2) > 40
lab, n = nd.label(nd.binary_dilation(d, iterations=25))
objs = [s for s in nd.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 8000]
cy = lambda s: (s[0].start + s[0].stop) / 2
objs.sort(key=cy); rows, last = [], -1e9
for s in objs:   # a new row wherever the centres jump
    if cy(s) - last > 150: rows.append([])
    rows[-1].append(s); last = cy(s)
objs = [s for r in rows for s in sorted(r, key=lambda s: s[1].start)]
assert len(objs) == len(NAMES), len(objs)
for name, s in zip(NAMES, objs):
    y0, y1, x0, x1 = max(s[0].start, 0), s[0].stop, max(s[1].start, 0), s[1].stop
    a = matte(im[y0:y1, x0:x1], holes=0 if name in ('eye', 'chat', 'rice', 'smile', 'laugh', 'rest', 'pet', 'invite') else 30000 if name == 'settings' else 3000)
    a = a[bbox(a)[1]:bbox(a)[3], bbox(a)[0]:bbox(a)[2]]
    o = Image.fromarray(a); o.thumbnail((128, 128), Image.LANCZOS)
    o.save(f'public/assets/hud/{name}.webp', quality=90); print(name, o.size)
