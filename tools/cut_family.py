"""💍 the family's pictures (tools/sheets/family/, prompts in docs/design/season_family_prompts.md) for public/family.js:
    python3 tools/cut_family.py     (then bump FM_V in public/family.js, and AV in public/game.js: the children's furniture is in atlas.json)
  baby.jpg         4 rows x 3: crawl to you / away / to the left (3 steps each) · laughs, cries, sleeps -> assets/family/baby.webp, one scale for all of them, feet on the cell's floor
  baby_things.jpg  stork, basket, bottle -> assets/family/ · cradle, blocks, horse, mat, drawing = furniture of the shop: assets/bld/ (drawn on every screen: in `hd`), a place of its own in atlas.json
  fam_*.jpg        the three scenes -> assets/ms/
"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_season as C, all_edge as E
R = C.R; C.SH = os.path.join(R, 'tools/sheets/family'); OUT = os.path.join(R, 'public/assets/family'); MS = os.path.join(R, 'public/assets/ms'); os.makedirs(OUT, exist_ok=True)
CW, CH = 176, 176
save = lambda im, f, q=90: (im.save(f, 'WEBP', quality=q, method=6), print(os.path.relpath(f, R), im.size, os.path.getsize(f) // 1024, 'KB'))

def baby():
    px = C.lift2('baby'); H, W, _ = px.shape; o = Image.new('RGBA', (CW * 3, CH * 4)); k = 160 / 500
    for i in range(12):
        p = C.pink(C.cell(px, 3, 4, i)); w, h = round(p.shape[1] * k), round(p.shape[0] * k); q = Image.fromarray(C.shrink(p, w, h)); o.paste(q, (i % 3 * CW + (CW - w) // 2, i // 3 * CH + CH - 4 - h))
    save(o, os.path.join(OUT, 'baby.webp'), 92)

# name: (cell, tiles wide, place in the atlas: an empty one, nothing is shown there until the piece's own file is in)
THINGS = {'k_crib': (2, 1.7, (6952, 4)), 'k_blocks': (4, .95, (7036, 4)), 'k_horse': (5, 1.3, (7088, 4)), 'k_mat': (6, 2.1, (7160, 4)), 'k_draw': (7, .95, (7268, 4))}
def things():
    px = C.lift2('baby_things'); J = os.path.join(R, 'public/assets/atlas.json'); j = json.load(open(J)); al = np.asarray(Image.open(os.path.join(R, 'public/assets/atlas.webp')).convert('RGBA'))[..., 3]
    for n, (i, t) in {'stork': (0, 1.15), 'basket': (1, 1.05), 'bottle': (3, .8)}.items(): save(C.own(C.cell(px, 4, 2, i), t, n == 'basket'), os.path.join(OUT, n + '.webp'))
    for n, (i, t, (x, y)) in THINGS.items():
        im = C.own(C.cell(px, 4, 2, i), t, n != 'k_crib'); w, h = round(im.width * .4), round(im.height * .4); assert not al[y:y + h, x:x + w].any(), n; assert not any(m != n and x < q[0] + q[2] and q[0] < x + w and y < q[1] + q[3] and q[1] < y + h for m, q in j['sprites'].items()), n
        j['sprites'][n] = [x, y, w, h]; save(im, os.path.join(C.BLD, n + '.webp'))
    j['hd'] = sorted({*j['hd'], *THINGS}); json.dump(j, open(J, 'w'), separators=(',', ':'), ensure_ascii=False)

if __name__ == '__main__':
    baby(); things()
    for n in ('propose', 'wedding', 'stork'): save(Image.open(os.path.join(C.SH, f'fam_{n}.jpg')).convert('RGB').resize((1280, 720), Image.LANCZOS), os.path.join(MS, f'fam_{n}.webp'), 82)
