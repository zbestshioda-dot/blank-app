"""Re-lay the world atlas wide instead of tall: 8192 px wide (half copy for phones: 4096 wide, ~1,400 tall).
The old 4096 x 11478 (half 2048 x 5739) was taller than the 4096 px picture limit of cheaper phones: they draw such a
picture the slow way. Every sprite keeps its pixels and size, only its place moves (atlas.json is rewritten).
atlas.webp and atlas_snow.webp get the same layout. Places are multiples of 4 so the half copy stays on whole pixels.

    python3 tools/wide_atlas.py     (then bump the atlas ?v= in public/game.js)
"""
import json, os
from PIL import Image
A = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
W, PAD = 8192, 4
up = lambda v: (v + 3) // 4 * 4
J = json.load(open(os.path.join(A, 'atlas.json'))); S = J['sprites']
rects = {}
for k, r in S.items(): rects.setdefault(tuple(r), []).append(k)
x = y = rowh = 0; place = {}
for r in sorted(rects, key=lambda r: (-r[3], -r[2], r)):
    if x + r[2] > W: x, y, rowh = 0, y + up(rowh) + PAD, 0
    place[r] = (x, y); x += up(r[2]) + PAD; rowh = max(rowh, r[3])
H = y + rowh
for name in ['atlas', 'atlas_snow']:
    src = Image.open(os.path.join(A, name + '.webp')).convert('RGBA'); out = Image.new('RGBA', (W, H))
    for r, (px, py) in place.items(): out.paste(src.crop((r[0], r[1], r[0] + r[2], r[1] + r[3])), (px, py))
    out.save(os.path.join(A, name + '.webp'), 'WEBP', quality=92, method=6)
    h = out.resize((W // 2, (H + 1) // 2), Image.LANCZOS); h.save(os.path.join(A, name + '_half.webp'), 'WEBP', quality=90, method=6)
    print(name, out.size, 'half', h.size)
for r, (px, py) in place.items():
    for k in rects[r]: S[k] = [px, py, r[2], r[3]]
J['size'] = [W, H]
json.dump(J, open(os.path.join(A, 'atlas.json'), 'w'), separators=(',', ':'))
