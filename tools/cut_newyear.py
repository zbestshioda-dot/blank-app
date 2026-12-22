"""Cut tools/sheets/newyear.jpg (New Year set, user 22 Dec) into a small sheet of its own, with the town's edge: loaded only in the season (public/newyear.js).
    python3 tools/cut_newyear.py            -> public/assets/newyear.webp + .json   (then bump ?v= in public/newyear.js)
    python3 tools/cut_newyear.py look DIR   (only writes the pieces to DIR/newyear.png)
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_town3 import A, LINE, T, cells, lift, pack, piece

SIZE = {'tree': 3, 'arch': 4.4, 'board': 2.7, 'gifts': 1.7, 'wreath': .8, 'balloons': 1.3, 'crate': 1.45, 'frame': 1.95}   # width in tiles (a person is 1.55 tall)

def cut():
    px, _ = lift('newyear.jpg', 'm'); o = {n: piece(px, b, SIZE[n]) for n, b in zip(SIZE, cells(px, 4, 2))}
    a = np.asarray(o['tree']).copy(); r, g, b = (a[..., i].astype(int) for i in range(3)); m = (a[..., 3] > 0) & (r > 150) & (b > g * .82) & (r + g + b > 400)   # its lights on the outline kept a little of the backdrop's pink
    a[m, 0] = np.maximum(r, 238)[m]; a[m, 1] = np.maximum(g, 214)[m]; a[m, 2] = 158; o['tree'] = Image.fromarray(a)
    b = o['balloons']; a = np.asarray(b)[..., 3] > 0; gap = np.where(~a.any(1))[0]; y0, y1 = gap.min(), gap.max(); s = Image.new('RGBA', b.size); d = ImageDraw.Draw(s)   # the strings were thinner than the edge: drawn again
    bow = np.where(a[y1 + 3])[0].mean(); [d.line([(x * b.width, y * y0), (bow, y1 + 3)], fill=(*LINE, 255)) for x, y in ((.2, .84), (.34, .97), (.5, .9), (.64, .97), (.8, .86))]; s.alpha_composite(b); o['balloons'] = s
    return o

def lights(o):
    """the painted bulbs of the tree and the arch, in tiles from the middle of the foot: the game makes them twinkle after dark"""
    out = {}
    for n in ('tree', 'arch'):
        a = np.asarray(o[n]).astype(int); h, w, _ = a.shape; m = (a[..., 0] > 225) & (a[..., 1] > 200) & (a[..., 2] > 110) & (a[..., 3] > 0); lab, k = ndimage.label(m, np.ones((3, 3)))
        for i in range(1, k + 1):
            b = lab == i; near = ndimage.binary_dilation(b, iterations=5) & ~ndimage.binary_dilation(b, iterations=2) & (a[..., 3] > 0); y, x = ndimage.center_of_mass(b)
            if 4 <= b.sum() <= 26 and (a[near, 1] > a[near, 0]).mean() > .5: out.setdefault(n, []).append([round((x + .5 - w / 2) / T, 2), round((y + .5 - h) / T, 2)])   # (green all round it: not the shine of a bauble, the star or a ribbon)
    return out

if __name__ == '__main__':
    o = cut(); im, at = pack(o, 512); L = lights(o)
    if sys.argv[1:2] == ['look']:
        bg = Image.new('RGBA', im.size, (110, 134, 74, 255)); bg.alpha_composite(im); d = ImageDraw.Draw(bg)
        for n, l in L.items(): x, y, w, h = at[n]; [d.point((x + w / 2 + u * T, y + h + v * T), fill=(0, 255, 255)) for u, v in l]
        bg.resize((im.width * 3, im.height * 3), Image.NEAREST).convert('RGB').save(os.path.join(sys.argv[2], 'newyear.png'))
    else:
        im.save(os.path.join(A, 'newyear.webp'), 'WEBP', quality=94, method=6); json.dump({'tile': T, 's': at, 'b': L}, open(os.path.join(A, 'newyear.json'), 'w'), separators=(',', ':'))
    print(im.size, at, {n: len(l) for n, l in L.items()}, os.path.exists(os.path.join(A, 'newyear.webp')) and os.path.getsize(os.path.join(A, 'newyear.webp')))
