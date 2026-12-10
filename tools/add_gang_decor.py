"""Pack the gang HQ decor (tools/sheets/gang_interior + gang_garden, 256px transparent PNGs) into the world atlas.
Sprite names gi01..gi36 (indoor) and gg01..gg36 (garden); width = footprint tiles x 48 px.

    python3 tools/add_gang_decor.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump atlas ?v=)
"""
import json, os
from PIL import Image
ROOT = os.path.join(os.path.dirname(__file__), '..')
IMG, JS, TILE = [os.path.join(ROOT, 'public', 'assets', f) for f in ('atlas.webp', 'atlas.json')] + [48]
atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
items = []
for d, p in (('gang_interior', 'gi'), ('gang_garden', 'gg')):
    m = json.load(open(os.path.join(ROOT, 'tools', 'sheets', d, 'manifest.json')))
    for it in m['items']:
        name = p + it['id'][:2]
        if name in data['sprites']: continue
        im = Image.open(os.path.join(ROOT, 'tools', 'sheets', d, it['id'] + '.png')).convert('RGBA'); im = im.crop(im.getbbox())
        w = round(it['footprint_tiles']['w'] * TILE * .9); h = round(im.height * w / im.width)
        items.append((name, im.resize((w, h), Image.LANCZOS)))
x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
for name, im in items:
    if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
    placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
if placed:
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py)); data['sprites'][name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
print('added', len(placed), 'atlas', data['size'])
