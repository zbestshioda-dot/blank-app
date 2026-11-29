"""Cut the town dress-up art (tools/sheets/floors2.jpg, signs.jpg, murals.jpg, lake.jpg, all on a plain beige
background) into the atlas. Existing atlas coordinates are unchanged (new sprites go below).

    python3 tools/add_decor2.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump atlas ?v= in game.js)
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage
from add_furniture import IMG, JS, ROOT, TILE
S = os.path.join(ROOT, 'tools', 'sheets')

def fgmask(a):   # anything that is not the flat beige background
    bg = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), axis=0)
    return np.abs(a - bg).sum(-1) > 45

def blobs(name, n, grow=12):
    a = np.asarray(Image.open(os.path.join(S, name)).convert('RGB')).astype(int); m = fgmask(a)
    lab, k = ndimage.label(ndimage.binary_dilation(m, iterations=grow))
    sl = sorted(ndimage.find_objects(lab), key=lambda s: -(s[0].stop - s[0].start) * (s[1].stop - s[1].start))[:n]
    sl.sort(key=lambda s: (round(s[0].start / 250), s[1].start))
    out = []
    for s in sl:
        crop = a[s]; mm = m[s] & ndimage.binary_fill_holes(m[s])
        mm = ndimage.binary_opening(mm, iterations=2) | (m[s] & ndimage.binary_erosion(ndimage.binary_fill_holes(m[s]), iterations=3))
        out.append(Image.fromarray(np.dstack([crop, np.where(mm, 255, 0)]).astype(np.uint8)))
    return out

FLOORS = 'walnut casino neon herring pinkcheck diamond oak terracotta gym teak yellow slate'.split()
def floors():
    a = np.asarray(Image.open(os.path.join(S, 'floors2.jpg')).convert('RGB')).astype(int); m = fgmask(a)
    lab, k = ndimage.label(m)
    sl = sorted(ndimage.find_objects(lab), key=lambda s: -(s[0].stop - s[0].start) * (s[1].stop - s[1].start))[:12]
    sl.sort(key=lambda s: (round((s[0].start + s[0].stop) / 2 / 370), s[1].start))
    for nm, s in zip(FLOORS, sl):
        y0, y1, x0, x1 = s[0].start + 10, s[0].stop - 10, s[1].start + 10, s[1].stop - 10
        side = min(y1 - y0, x1 - x0); cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
        im = Image.fromarray(a[cy - side // 2:cy + side // 2, cx - side // 2:cx + side // 2].astype(np.uint8)).convert('RGBA')
        yield 'fl_' + nm, im.resize((TILE * 2, TILE * 2), Image.LANCZOS)

# name, width in tiles
PROPS = {'signs.jpg': [('o_signpost4', 1.9), ('o_signboard', 2.6), ('o_signarrow', 1.5)],
         'murals.jpg': [('o_mural_sea', 5.0), ('o_mural_flower', 5.0), ('o_mural_cat', 5.0)],
         'lake.jpg': [('w_lotus', 1.8), ('w_lotus2', 1.6), ('w_krathong', 1.1), ('w_lantern', 1.1)]}

def items():
    yield from floors()
    for sheet, names in PROPS.items():
        for (nm, wt), im in zip(names, blobs(sheet, len(names))):
            w = round(wt * TILE); yield nm, im.resize((w, max(8, round(im.height * w / im.width))), Image.LANCZOS)

def main():
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
    x, y, rowh = 0, data['size'][1] + 2, 0; placed = []
    for name, im in items():
        if name in data['sprites']: continue
        if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py)); data['sprites'][name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', len(placed), 'atlas', out.size)

if __name__ == '__main__':
    import sys
    if sys.argv[1:] == ['preview']:   # look at the cuts on a solid colour before they go in
        ims = list(items()); W = sum(i.width + 6 for _, i in ims); H = max(i.height for _, i in ims)
        pv = Image.new('RGBA', (W, H + 4), (40, 120, 60, 255)); x = 0
        for _, i in ims: pv.alpha_composite(i, (x, H - i.height)); x += i.width + 6
        pv.save(sys.argv[0].replace('add_decor2.py', '') + '../decor2_preview.png'); print(pv.size)
    else: main()
