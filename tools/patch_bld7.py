"""Thin edge + put only the seventh-set building slots (see redo_buildings7.py) into the snow and half atlases.
A full build_snow_atlas / build_half_atlas run would bring back older ground pictures (atlas_tex, snow ground), so this
copies just those slots: the atlas grew at the bottom for them, so snow/half get the same extra height.
    python3 tools/redo_buildings7.py && python3 tools/patch_bld7.py   (then bump AV in public/game.js)
"""
import json, os, shutil, subprocess, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(ROOT, 'public', 'assets')
NAMES = ['b_casino', 'b_salon', 'b_furnshop', 'b_cafe2', 'b_flower2', 'b_boutique', 'b_factory', 'b_kitchen', 'b_rider2', 'b_toolshop', 'b_showroom', 'b_bakery', 'b_mayorhome', 'b_fishstall', 'b_bar']

def thin(src, w, h):   # same thin edge as tools/thin_bld5.py: no added line, the art's black edge trimmed 1 px
    im = np.asarray(src.resize((w, h), Image.LANCZOS)).copy()
    solid = im[..., 3] > 100; edge = solid & ~ndimage.binary_erosion(solid)
    im[edge & (im[..., :3].astype(int).sum(-1) < 200), 3] = 0
    return Image.fromarray(im)

def grow(im, W, H):
    if im.size == (W, H): return im
    o = Image.new('RGBA', (W, H)); o.paste(im, (0, 0)); return o

def main():
    S = json.load(open(os.path.join(A, 'atlas.json')))['sprites']
    atlas = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA'); W, H = atlas.size
    for n in NAMES:   # thin outline (user 21 Dec: as thin as the set before)
        x, y, w, h = S[n + '_f']; src = Image.open(os.path.join(ROOT, 'tools', 'sheets', 'bld7_' + n[2:] + '.png')).convert('RGBA')
        atlas.paste((0, 0, 0, 0), (x, y, x + w, y + h)); atlas.paste(thin(src, w, h), (x, y))
    atlas.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=92, method=6)
    keep = grow(Image.open(os.path.join(A, 'atlas_snow.webp')).convert('RGBA'), W, H)
    tmp = os.path.join(tempfile.mkdtemp(), 'snow.webp'); shutil.copy(os.path.join(A, 'atlas_snow.webp'), tmp)
    subprocess.run(['node', os.path.join(ROOT, 'tools', 'build_snow_atlas.js')], check=True, stdout=subprocess.DEVNULL)
    snow = Image.open(os.path.join(A, 'atlas_snow.webp')).convert('RGBA'); shutil.copy(tmp, os.path.join(A, 'atlas_snow.webp'))
    for n in NAMES:
        x, y, w, h = S[n + '_f']; keep.paste((0, 0, 0, 0), (x, y, x + w, y + h)); keep.paste(snow.crop((x, y, x + w, y + h)), (x, y))
    keep.save(os.path.join(A, 'atlas_snow.webp'), 'WEBP', quality=92, method=6)
    for full, half, suf in [(atlas, 'atlas_half', ''), (keep, 'atlas_snow_half', '_s')]:
        Hm = grow(Image.open(os.path.join(A, half + '.webp')).convert('RGBA'), (W + 1) // 2, (H + 1) // 2)
        for n in NAMES:
            x, y, w, h = S[n + '_f']; full.crop((x, y, x + w, y + h)).save(os.path.join(A, 'bld', n + '_f' + suf + '.webp'), 'WEBP', quality=92, method=6)
            x0, y0, x1, y1 = x // 2, y // 2, (x + w + 1) // 2, (y + h + 1) // 2
            Hm.paste((0, 0, 0, 0), (x0, y0, x1, y1)); Hm.paste(full.crop((x0 * 2, y0 * 2, x1 * 2, y1 * 2)).resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
        Hm.save(os.path.join(A, half + '.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)
    print('ok', W, H)

if __name__ == '__main__':
    main()
