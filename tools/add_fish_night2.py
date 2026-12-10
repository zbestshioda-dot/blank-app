"""Add the 40 night fish (tools/sheets/night48/<id>.png, transparent) to the atlas as fish_n_<id>; specks away from the fish are dropped.

    python3 tools/add_fish_night2.py      (then node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py, bump atlas ?v=)
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(__file__), '..')
IMG = os.path.join(ROOT, 'public', 'assets', 'atlas.webp')
JS = os.path.join(ROOT, 'public', 'assets', 'atlas.json')
DIR = os.path.join(ROOT, 'tools', 'sheets', 'night48')
OUT_W = 64

def clean(im):
    a = np.asarray(im).copy(); m = a[..., 3] > 20
    lab, n = ndimage.label(ndimage.binary_dilation(m, iterations=2))
    if n > 1:
        sz = ndimage.sum(m, lab, range(1, n + 1)); big = {i + 1 for i, v in enumerate(sz) if v >= sz.max() * .05}
        a[..., 3] = np.where(np.isin(lab, list(big)), a[..., 3], 0)
    out = Image.fromarray(a); return out.crop(out.getbbox())

def main():
    data = json.load(open(JS)); atlas = Image.open(IMG).convert('RGBA'); S = data['sprites']
    ids = [f['id'][5:] for f in json.load(open(os.path.join(DIR, 'manifest.json')))['fish']]
    pieces = []
    for k in ids:
        if 'fish_n_' + k in S: continue
        im = clean(Image.open(os.path.join(DIR, k + '.png')).convert('RGBA')); s = OUT_W / max(im.size)
        pieces.append(('fish_n_' + k, im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)))
    if not pieces: return print('nothing new')
    x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
    for name, im in pieces:
        if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py)); S[name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, out.height]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', len(placed), 'atlas', out.size)

if __name__ == '__main__':
    main()
