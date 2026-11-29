"""Cut the UFO (tools/sheets/veh_ufo.jpg: side / front / back in one row) and the eggs (tools/sheets/eggs.jpg: row 1 = four
mystery eggs, row 2 = the hatching animation) from their magenta sheets into the atlas as w_ufo_s/f/b, i_egg1..4, egg_h1..4.
Existing atlas coordinates are unchanged (new sprites go below).

    python3 tools/add_space.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump atlas ?v= in game.js)
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
from add_furniture import IMG, JS, ROOT, TILE
S = os.path.join(ROOT, 'tools', 'sheets')

def cells(name, rows, cols):
    a = np.asarray(Image.open(os.path.join(S, name)).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (g < np.minimum(r, b) * .6) & (np.minimum(r, b) > 110) & (np.abs(r - b) < 90)
    fg = ndimage.binary_opening(~bg, iterations=1); H, W = fg.shape
    for i in range(rows):
        for j in range(cols):
            y0, y1, x0, x1 = H * i // rows, H * (i + 1) // rows, W * j // cols, W * (j + 1) // cols
            m = fg[y0:y1, x0:x1]; lab, k = ndimage.label(m)
            if k > 1: sz = ndimage.sum(m, lab, range(1, k + 1)); m = np.isin(lab, 1 + np.nonzero(sz > sz.max() * .01)[0])
            ys, xs = np.nonzero(m); sy, sx = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
            al = ndimage.binary_erosion(m[sy, sx], iterations=1)
            yield Image.fromarray(np.dstack([a[y0:y1, x0:x1][sy, sx], np.where(al, 255, 0)]).astype(np.uint8))

def items():
    ufo = list(cells('veh_ufo.jpg', 1, 3)); k = 190 / ufo[0].width        # as wide as the helicopter's side view
    ufo[0] = ufo[0].transpose(Image.FLIP_LEFT_RIGHT)   # side views face left in the atlas (the game mirrors them)
    for i, im in enumerate(ufo):   # the tractor beam (greenish, under the saucer) lets the ground show through
        a = np.asarray(im).copy(); y0 = int(a.shape[0] * .58); b = a[y0:].astype(int)
        beam = (b[..., 1] > b[..., 0] + 15) & (b[..., 3] > 0); a[y0:, :, 3] = np.where(beam, 105, a[y0:, :, 3]); ufo[i] = Image.fromarray(a)
    for suf, im in zip('sfb', ufo): yield f'w_ufo_{suf}', im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    eggs = list(cells('eggs.jpg', 2, 4)); k = TILE * 1.6 / max(e.height for e in eggs[:4])
    for i, im in enumerate(eggs): yield (f'i_egg{i + 1}' if i < 4 else f'egg_h{i - 3}'), im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)

def main():
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
    x, y, rowh = 0, data['size'][1] + 2, 0; placed = []
    for name, im in items():
        if name in data['sprites'] and not name.startswith('w_ufo_'): continue   # the UFO is re-cut (see-through beam)
        if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py)); data['sprites'][name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', len(placed), 'atlas', out.size)

if __name__ == '__main__':
    import sys
    if sys.argv[1:] == ['preview']:
        ims = list(items()); W = sum(i.width + 6 for _, i in ims); Hh = max(i.height for _, i in ims)
        pv = Image.new('RGBA', (W, Hh), (40, 120, 60, 255)); x = 0
        for _, i in ims: pv.alpha_composite(i, (x, Hh - i.height)); x += i.width + 6
        pv.save('/tmp/claude-0/-home-user-blank-app/c55f8325-4ca9-43fd-ba8d-546222d73f28/scratchpad/space_pv.png'); print(pv.size)
    else: main()
