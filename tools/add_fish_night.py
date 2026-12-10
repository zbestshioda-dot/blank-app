"""Cut the night fish sheet (2 rows x 4 on magenta) into the atlas as fish_<id>. Blobs are sorted top to bottom, 5 per row, then left to right.

    python3 tools/add_fish_night.py
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(__file__), '..')
IMG = os.path.join(ROOT, 'public', 'assets', 'atlas.webp')
JS = os.path.join(ROOT, 'public', 'assets', 'atlas.json')
SHEETS = {  # sheet -> item ids row by row (server/data.js)
  'pixel_fish_night.jpg': ['moondragon', 'nebularay', 'abysslamp', 'galaxyoar', 'eclipsejelly', 'ghostshark317', 'sunnightsquid', 'crystaldragon'],
}
COLS = 4
OUT_W = 64

def cut(path, names, S):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (g < np.minimum(r, b) * 0.62) & (np.abs(r - b) < 110) & (np.minimum(r, b) > 100)
    fg = ndimage.binary_opening(~bg, iterations=2)
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=2))
    objs = [(i + 1, sl) for i, sl in enumerate(ndimage.find_objects(lab)) if (lab[sl] == i + 1).sum() > 4000]
    objs.sort(key=lambda o: (o[1][0].start + o[1][0].stop) / 2)
    assert len(objs) == len(names), (path, len(objs))
    rgba = np.dstack([a, np.where(bg, 0, 255)]).astype(np.uint8); out = []
    for row in range(len(names) // COLS):
        for (lid, sl), nm in zip(sorted(objs[row * COLS:row * COLS + COLS], key=lambda o: o[1][1].start), names[row * COLS:row * COLS + COLS]):
            if 'fish_' + nm in S: continue
            piece = rgba[sl].copy(); piece[..., 3] = np.where((lab[sl] == lid) & fg[sl], 255, 0)
            im = Image.fromarray(piece); im = im.crop(im.getbbox()); k = OUT_W / max(im.size)
            out.append(('fish_' + nm, im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)))
    return out

def main():
    data = json.load(open(JS)); atlas = Image.open(IMG).convert('RGBA'); S = data['sprites']
    pieces = [p for f, names in SHEETS.items() for p in cut(os.path.join(ROOT, 'tools', 'sheets', f), names, S)]
    x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
    for name, im in pieces:
        if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    if not placed: return print('nothing new')
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py)); S[name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, out.height]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', len(placed), 'atlas', out.size)

if __name__ == '__main__':
    main()
