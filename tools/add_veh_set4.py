"""Thai vehicles from tools/sheets/veh4_<n>.jpg (magenta bg, one per row, columns = side (faces RIGHT) / front / back).
Pink seen through spokes / open sides becomes see-through. New sprites appended to the atlas.
    python3 tools/add_veh_set4.py   (then: node tools/build_snow_atlas.js; python3 tools/build_half_atlas.py; bump atlas ?v=)
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from add_veh_set2 import ROOT, IMG, JS

SHEETS = {1: ['bicycle', 'tuktuk', 'samlor', 'saleng'], 2: ['songthaew', 'etaen', 'golf', 'atv'], 3: ['foodtruck', 'kei']}
WIDTH = {'bicycle': 90, 'tuktuk': 125, 'samlor': 120, 'saleng': 96, 'songthaew': 150, 'etaen': 150, 'golf': 120, 'atv': 92, 'foodtruck': 145, 'kei': 100}
DBG = sys.argv[1] if len(sys.argv) > 1 else None

def sheet(n, pre='veh4', cut=(.48, .74)):
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', f'{pre}_{n}.jpg')).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    pink = (g < np.minimum(r, b) * .45) & (np.minimum(r, b) > 100) & (np.abs(r - b) < 90)
    fg = ndimage.binary_opening(~pink, iterations=1)
    lab, k = ndimage.label(fg); sz = ndimage.sum(fg, lab, range(1, k + 1))
    fg = np.isin(lab, 1 + np.nonzero(sz > 60)[0])
    rows = np.nonzero(fg.sum(1) > 2)[0]; bands = []; s = rows[0]
    for p, q in zip(rows, rows[1:]):
        if q - p > 10: bands.append((s, p + 1)); s = q
    bands.append((s, rows[-1] + 1))
    W = a.shape[1]; cuts = [0, int(W * cut[0]), int(W * cut[1]), W]; out = []
    for y0, y1 in bands:
        cells = []
        for c in range(3):
            m = fg[y0:y1, cuts[c]:cuts[c + 1]]; ys, xs = np.nonzero(m)
            sy, sx = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
            rgb = a[y0:y1, cuts[c]:cuts[c + 1]][sy, sx]
            al = ndimage.binary_erosion(m[sy, sx], iterations=1)   # trim the pink halo
            cells.append(Image.fromarray(np.dstack([rgb, np.where(al, 255, 0)]).astype(np.uint8)))
        out.append(cells)
    return out

def main():
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS)); S = data['sprites']
    x, y, rowh = 0, data['size'][1] + 2, 0; placed = []
    for n, keys in SHEETS.items():
        rows = sheet(n); assert len(rows) == len(keys), f'sheet {n}: {len(rows)} rows'
        for key, (s, f, b) in zip(keys, rows):
            s = s.transpose(Image.FLIP_LEFT_RIGHT); k = WIDTH[key] / s.width
            for suf, im in (('s', s), ('f', f), ('b', b)):
                im = im.resize((max(4, round(im.width * k)), max(4, round(im.height * k))), Image.LANCZOS)
                if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
                placed.append((f'w_{key}_{suf}', x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py), im); S[name] = [px, py, im.width, im.height]
    if DBG: out.crop((0, data["size"][1], atlas.width, y + rowh)).save(DBG)
    data['size'] = [atlas.width, y + rowh]
    if not DBG: out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('placed', len(placed), out.size)

if __name__ == '__main__':
    main()
