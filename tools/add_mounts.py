"""🪄 fancy mounts from tools/sheets/mounts1.png (transparent, 3 cols × 9 rows of 256px: side facing RIGHT / front / back).
    python3 tools/add_mounts.py   (then: node tools/build_snow_atlas.js; python3 tools/build_half_atlas.py; bump AV in game.js)
"""
import json, os
import numpy as np
from PIL import Image
from add_veh_set2 import ROOT, IMG, JS

KEYS = ['msword', 'mstaff', 'mcloud', 'mcarpet', 'mbroom', 'mlotus', 'mhover', 'msaucer', 'mduck']   # sheet row order
WIDTH = {'msword': 104, 'mstaff': 104, 'mcloud': 108, 'mcarpet': 108, 'mbroom': 100, 'mlotus': 96, 'mhover': 104, 'msaucer': 104, 'mduck': 88}
SQUASH = {'msword': .8, 'mstaff': .8, 'mbroom': .8}   # long thin mounts: front/back drawn upright in the sheet → flatten (seen from above)

def cells():
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', 'mounts1.png')).convert('RGBA')).copy()
    a[..., 3] = np.where(a[..., 3] < 40, 0, a[..., 3])   # drop the faint fringe
    for r in range(9):
        row = []
        for c in range(3):
            t = a[r * 256:(r + 1) * 256, c * 256:(c + 1) * 256]; ys, xs = np.nonzero(t[..., 3])
            row.append(Image.fromarray(t[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))
        yield row

def main():
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS)); S = data['sprites']
    x, y, rowh = 0, data['size'][1] + 2, 0; placed = []
    for key, (s, f, b) in zip(KEYS, cells()):
        s = s.transpose(Image.FLIP_LEFT_RIGHT); k = WIDTH[key] / s.width   # the game wants side views facing left
        for suf, im in (('s', s), ('f', f), ('b', b)):
            sq = SQUASH.get(key, 1) if suf != 's' else 1
            im = im.resize((max(4, round(im.width * k)), max(4, round(im.height * k * sq))), Image.LANCZOS)
            if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
            placed.append((f'w_{key}_{suf}', x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py), im); S[name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('placed', len(placed), out.size)

if __name__ == '__main__':
    main()
