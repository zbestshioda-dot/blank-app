"""Cut the 10 house-upgrade levels (tools/sheets/house_up1.jpg + house_up2.jpg: 5 houses each on magenta,
top row left->right then bottom row) into the atlas as hu_1 .. hu_10, then rebuild the snow / phone atlases.

    python3 tools/add_house_up.py [--preview out.png]     (then bump atlas ?v= in game.js)
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from add_furniture import IMG, JS, TILE
from add_sheet_furn import bg

D = os.path.join(os.path.dirname(__file__), 'sheets')
WT = [3.6, 4.0, 4.8, 5.0, 6.0, 5.8, 6.2, 6.2, 7.2, 7.6]   # width in tiles per level (plots are 9 tiles apart)

def houses(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(int); fg = ~bg(a, True)
    fg = ndimage.binary_opening(fg, iterations=1)
    lab, n = ndimage.label(ndimage.binary_dilation(fg, iterations=10))   # chimney smoke, lamps, pots: one blob per house
    sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); big = sorted(range(n), key=lambda k: -sz[k])[:5]
    objs = ndimage.find_objects(lab); out = []
    for k in big:
        sl = objs[k]; keep = (lab == k + 1) & fg
        keep = keep | (ndimage.binary_fill_holes(keep) & ~bg(a, False))   # inner specks back, real magenta stays out
        im = Image.fromarray(np.dstack([a, np.where(keep, 255, 0)]).astype(np.uint8)); im = im.crop(im.getbbox())
        out.append(((((sl[0].start + sl[0].stop) // 2) // (a.shape[0] // 2), sl[1].start), im))
    return [im for _, im in sorted(out, key=lambda t: t[0])]

def main():
    ims = houses(os.path.join(D, 'house_up1.jpg')) + houses(os.path.join(D, 'house_up2.jpg'))
    ims = [im.resize((round(w * TILE), round(im.height * w * TILE / im.width)), Image.LANCZOS) for im, w in zip(ims, WT)]
    if '--preview' in sys.argv:
        W = sum(im.width + 8 for im in ims); H = max(im.height for im in ims)
        pm = Image.new('RGBA', (W, H), (90, 140, 90, 255)); x = 0
        for im in ims: pm.alpha_composite(im, (x, H - im.height)); x += im.width + 8
        return pm.save(sys.argv[sys.argv.index('--preview') + 1])
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
    assert 'hu_1' not in data['sprites'], 'already added'
    x, y, rowh = 0, data['size'][1] + 2, 0; placed = []
    for i, im in enumerate(ims):
        if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((f'hu_{i + 1}', x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for nm, px, py, im in placed: out.paste(im, (px, py)); data['sprites'][nm] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', [(n, w, h) for n, _, _, im in placed for w, h in [im.size]])
    import subprocess; R_ = os.path.join(os.path.dirname(__file__), '..')
    subprocess.run(['node', 'tools/build_snow_atlas.js'], cwd=R_, check=True); subprocess.run(['python3', 'tools/build_half_atlas.py'], cwd=R_, check=True)
    subprocess.run('git checkout -- public/assets/atlas_tex.webp public/assets/atlas_snow_tex.webp $(git ls-files -m public/assets/bld)', shell=True, cwd=R_)

if __name__ == '__main__':
    main()
