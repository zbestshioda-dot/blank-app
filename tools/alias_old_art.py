"""Old interior pictures with no redraw of their own now show a new picture from the props7 sheets:
the old name points at the new sprite's rect in atlas.json and the old pixels are erased (so saves, shops and
room layouts keep working). Run once, then: node tools/build_snow_atlas.js; python3 tools/build_half_atlas.py; bump atlas ?v=
    python3 tools/alias_old_art.py [preview.png]
"""
import json, os, sys
from PIL import Image, ImageDraw
ROOT = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(ROOT, 'public', 'assets')
ALIAS = {'x_clock': 'f_clock', 'x_wclock': 'f_clock', 'x_wheelchair2': 'f_wheelchair', 'x_sofa2': 'cs_sofa_min', 'x_pdesk': 'f_police_desk',
         'x_pcdesk2': 'f_laptop_desk', 'x_vases': 'x_bouquets', 'x_clothes': 'f_clothes_rack', 'x_shoes': 'f_shoe_rack', 'x_sideboard': 'x_drawers',
         'x_safe': 'c_safe'}   # only true matches; the rest (vending, x-ray, metal shelves...) have no new picture of the same thing yet

def main(prev=None):
    J = os.path.join(A, 'atlas.json'); data = json.load(open(J)); S = data['sprites']; im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
    if prev:
        c = Image.new('RGB', (900, 130 * ((len(ALIAS) + 2) // 3)), (214, 196, 160)); d = ImageDraw.Draw(c)
        for i, (o, n) in enumerate(ALIAS.items()):
            x, y = (i % 3) * 300, (i // 3) * 130; d.text((x + 4, y + 2), f'{o} -> {n}', fill='black'); px = x + 4
            for k in (o, n):
                r = S[k]; p = im.crop((r[0], r[1], r[0] + r[2], r[1] + r[3])); c.paste(p, (px, y + 125 - p.height), p); px += 140
        return c.save(prev)
    for o, n in ALIAS.items():
        r = S[o]
        if r[:2] != S[n][:2]: im.paste((0, 0, 0, 0), (r[0], r[1], r[0] + r[2], r[1] + r[3]))   # erase the old picture
        S[o] = list(S[n])
    im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=92, method=6); json.dump(data, open(J, 'w'), separators=(',', ':'))
    print('aliased', len(ALIAS))

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
