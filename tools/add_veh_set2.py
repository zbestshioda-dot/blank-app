"""Replace every player vehicle with the new sheets tools/sheets/veh2_<n>.jpg (magenta background, one vehicle per row,
columns = side (faces RIGHT, mirrored here to face left) / front / back). Each vehicle keeps its old on-screen width.
New sprites are appended to the atlas, the old rectangles are cleared.
    python3 tools/add_veh_set2.py   (then: node tools/build_snow_atlas.js; python3 tools/build_half_atlas.py; bump atlas ?v=)
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(__file__), '..')
IMG = os.path.join(ROOT, 'public', 'assets', 'atlas.webp'); JS = os.path.join(ROOT, 'public', 'assets', 'atlas.json')
SHEETS = {1: ['escoot', 'vespa', 'cub', 'delivery'], 2: ['dirt', 'cafe', 'cruiser', 'sport'], 3: ['mini', 'sedan', 'pickup', 'van'],
          4: ['suv', 'lambo', 'taxi', 'police'], 5: ['spider', 'mclaren', 'phantom', 'porsche'], 6: ['jag', 'sports', 'heli', 'heli2']}
WIDTH = {'heli': 190, 'heli2': 200}   # side width in atlas px (others keep their old width)
GHOST = {2: (888, 576, 1206, 888)}     # a faded copy of the cafe racer next to its front view: erased (x0, y0, x1, y1)
DBG = sys.argv[1] if len(sys.argv) > 1 else None

def sheet(n, name=None):
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', name or f'veh2_{n}.jpg')).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (g < np.minimum(r, b) * .6) & (np.minimum(r, b) > 110) & (np.abs(r - b) < 90)
    fg = ndimage.binary_opening(~bg, iterations=1)
    if n in GHOST: x0, y0, x1, y1 = GHOST[n]; fg[y0:y1, x0:x1] = False
    lab, k = ndimage.label(fg); sz = ndimage.sum(fg, lab, range(1, k + 1))
    fg = np.isin(lab, 1 + np.nonzero(sz > 60)[0])          # drop JPEG specks
    rows = np.nonzero(fg.sum(1) > 2)[0]; bands = []; s = rows[0]
    for p, q in zip(rows, rows[1:]):
        if q - p > 12: bands.append((s, p + 1)); s = q
    bands.append((s, rows[-1] + 1))
    W = a.shape[1]; cuts = [0, int(W * .48), int(W * .74), W]
    out = []
    for y0, y1 in bands:
        cells = []
        for c in range(3):
            m = fg[y0:y1, cuts[c]:cuts[c + 1]]; ys, xs = np.nonzero(m)
            sy, sx = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
            mm = ndimage.binary_fill_holes(m[sy, sx]); rgb = a[y0:y1, cuts[c]:cuts[c + 1]][sy, sx].copy()
            pink = mm & (rgb[..., 1] < np.minimum(rgb[..., 0], rgb[..., 2]) * .8) & (np.minimum(rgb[..., 0], rgb[..., 2]) > 110) & (np.abs(rgb[..., 0] - rgb[..., 2]) < 40)
            rgb[pink] = [70, 74, 86]                       # magenta seen through windows / rims → dark glass
            al = ndimage.binary_erosion(mm, iterations=1)   # trim the pink halo on the edge
            cells.append(Image.fromarray(np.dstack([rgb, np.where(al, 255, 0)]).astype(np.uint8)))
        out.append(cells)
    return out

def main():
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS)); S = data['sprites']
    x, y, rowh = 0, data['size'][1] + 2, 0; placed = []
    for n, keys in SHEETS.items():
        rows = sheet(n); assert len(rows) == len(keys), f'sheet {n}: {len(rows)} rows'
        for key, (s, f, b) in zip(keys, rows):
            s = s.transpose(Image.FLIP_LEFT_RIGHT); k = WIDTH.get(key, S[f'w_{key}_s'][2]) / s.width
            for suf, im in (('s', s), ('f', f), ('b', b)):
                old = S.get(f'w_{key}_{suf}')
                if old: atlas.paste((0, 0, 0, 0), (old[0], old[1], old[0] + old[2], old[1] + old[3]))
                im = im.resize((max(4, round(im.width * k)), max(4, round(im.height * k))), Image.LANCZOS)
                if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
                placed.append((f'w_{key}_{suf}', x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py), im); S[name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    if DBG: out.crop((0, data['size'][1] - (y + rowh - data['size'][1] + 400), 1400, y + rowh)).save(DBG)
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('replaced', len(placed), 'sprites, atlas', out.size)

if __name__ == '__main__':
    main()
