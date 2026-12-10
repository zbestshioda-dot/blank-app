"""Cut Piak's car-paint garage (tools/sheets/garage_paint.png, magenta #FF00FF background) into the atlas as b_garage
(existing coordinates unchanged).

    python3 tools/add_garage.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump atlas ?v= in game.js)
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
from add_furniture import IMG, JS, ROOT, TILE
W_TILES = 6

def main():
    data = json.load(open(JS))
    if 'b_garage' in data['sprites']: return print('already there')
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', 'garage_paint.png')).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; fg = ~((r > 150) & (b > 150) & (g < 110) & (np.abs(r - b) < 90))
    lab, k = ndimage.label(ndimage.binary_dilation(fg, iterations=4)); sizes = ndimage.sum(fg, lab, range(1, k + 1))
    m = (lab == np.argmax(sizes) + 1) & fg; s = ndimage.find_objects(m.astype(int))[0]
    im = Image.fromarray(np.dstack([a[s], np.where(m[s], 255, 0)]).astype(np.uint8))
    w = W_TILES * TILE; im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    al = np.asarray(im)[..., 3]; im.putalpha(Image.fromarray(np.where(al > 110, 255, 0).astype(np.uint8)))
    atlas = Image.open(IMG).convert('RGBA'); y = data['size'][1] + 2
    out = Image.new('RGBA', (atlas.width, y + im.height)); out.paste(atlas, (0, 0)); out.paste(im, (0, y))
    data['sprites']['b_garage'] = [0, y, im.width, im.height]; data['size'] = [atlas.width, y + im.height]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('b_garage', im.size)

# 🔧 inside the garage: [file, sprite, width in tiles, which blob: 'big' = the largest, 'right' = the right-most big one, 'left']
PROPS = [('air_compressor', 'gr_compressor', 1.5, 'big'), ('engine_bench', 'gr_bench', 1.8, 'big'), ('neon_garage', 'gr_neon', 1.4, 'big'),
         ('paint_buckets', 'gr_buckets', 1.2, 'right'), ('spray_rack', 'gr_spray', 1.5, 'right'), ('tire_rack', 'gr_tires', 1.3, 'big'),
         ('tool_chest', 'gr_chest', 1.2, 'right'), ('spray_rack', 'gr_lift', .9, 'left')]

def cut_prop(f, pick):
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', 'garage', f + '.png')).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; fg = ~((r > 150) & (b > 150) & (g < 110) & (np.abs(r - b) < 90))
    lab, k = ndimage.label(ndimage.binary_dilation(fg, iterations=4)); sizes = ndimage.sum(fg, lab, range(1, k + 1))
    big = [i + 1 for i in range(k) if sizes[i] > sizes.max() * .25]
    cx = {i: ndimage.center_of_mass(lab == i)[1] for i in big}
    i = np.argmax(sizes) + 1 if pick == 'big' else max(big, key=cx.get) if pick == 'right' else min(big, key=cx.get)
    m = (lab == i) & fg; s = ndimage.find_objects(m.astype(int))[0]
    return Image.fromarray(np.dstack([a[s], np.where(m[s], 255, 0)]).astype(np.uint8))

def props():
    data = json.load(open(JS)); atlas = Image.open(IMG).convert('RGBA')
    x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
    for f, nm, wt, pick in PROPS:
        if nm in data['sprites']: continue
        im = cut_prop(f, pick); w = round(wt * TILE); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        al = np.asarray(im)[..., 3]; im.putalpha(Image.fromarray(np.where(al > 110, 255, 0).astype(np.uint8)))
        placed.append((nm, x, y, im)); x += w + 2; rowh = max(rowh, im.height)
    if not placed: return print('props already there')
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for nm, px, py, im in placed: out.paste(im, (px, py)); data['sprites'][nm] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('garage props', [p[0] for p in placed])

if __name__ == '__main__':
    import sys
    if '--preview' in sys.argv:
        ims = [cut_prop(f, p) for f, _, _, p in PROPS]; sh = Image.new('RGB', (220 * len(ims), 420), (70, 130, 90))
        for i, im in enumerate(ims): im.thumbnail((210, 410)); sh.paste(im, (i * 220 + 5, 5), im)
        sh.save(sys.argv[-1])
    else: main(); props()
