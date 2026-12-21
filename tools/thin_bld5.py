"""Thinner outline for the 21 Dec flat-roof buildings (police, hospital, pet shops): no added line, and the art's own
black edge is trimmed by one pixel at map size. Writes only those 4 '_f' slots (atlas, snow, half copies, bld files);
everything else in the atlases is left as it is (a full rebuild would bring back older ground pictures).
    python3 tools/thin_bld5.py   (then bump AV in public/game.js)
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(ROOT, 'public', 'assets')
NAMES = ['b_police2', 'b_hospital2', 'b_pet1', 'b_pet2']

def thin(src, w, h):
    im = np.asarray(src.resize((w, h), Image.LANCZOS)).copy()
    solid = im[..., 3] > 100; edge = solid & ~ndimage.binary_erosion(solid)
    dark = im[..., :3].astype(int).sum(-1) < 200
    im[edge & dark, 3] = 0
    return Image.fromarray(im)

def main():
    S = json.load(open(os.path.join(A, 'atlas.json')))['sprites']
    atlas = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
    for n in NAMES:
        x, y, w, h = S[n + '_f']; src = Image.open(os.path.join(ROOT, 'tools', 'sheets', 'bld5_' + n[2:] + '.png')).convert('RGBA')
        atlas.paste((0, 0, 0, 0), (x, y, x + w, y + h)); atlas.paste(thin(src, w, h), (x, y))
    atlas.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=92, method=6)
    keep = Image.open(os.path.join(A, 'atlas_snow.webp')).convert('RGBA')
    subprocess.run(['node', os.path.join(ROOT, 'tools', 'build_snow_atlas.js')], check=True)
    snow = Image.open(os.path.join(A, 'atlas_snow.webp')).convert('RGBA')
    for n in NAMES:
        x, y, w, h = S[n + '_f']; keep.paste(snow.crop((x, y, x + w, y + h)), (x, y))
    keep.save(os.path.join(A, 'atlas_snow.webp'), 'WEBP', quality=92, method=6)
    for full, half, suf in [(atlas, 'atlas_half', ''), (keep, 'atlas_snow_half', '_s')]:
        H = Image.open(os.path.join(A, half + '.webp')).convert('RGBA')
        for n in NAMES:
            x, y, w, h = S[n + '_f']; c = full.crop((x, y, x + w, y + h))
            c.save(os.path.join(A, 'bld', n + '_f' + suf + '.webp'), 'WEBP', quality=92, method=6)
            x0, y0, x1, y1 = x // 2, y // 2, (x + w + 1) // 2, (y + h + 1) // 2
            H.paste(full.crop((x0 * 2, y0 * 2, x1 * 2, y1 * 2)).resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
        H.save(os.path.join(A, half + '.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)
    print('ok')

if __name__ == '__main__':
    main()
