"""tools/sheets/tool_icons3.jpg (3 tiers x 7 rows, beige bg) -> public/assets/tools/<career>1-3.webp
    python3 tools/add_tool_icons3.py"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
S = os.path.join(os.path.dirname(__file__), 'sheets'); A = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
load = lambda n: np.asarray(Image.open(os.path.join(S, n)).convert('RGB')).astype(int)
fit = lambda im, n=96: im.resize((round(im.width * n / max(im.size)), round(im.height * n / max(im.size))), Image.LANCZOS)

def cut(a, tol=34, keep=.02, only_big=False, holes=False, rock=False):
    """beige background (flood-filled in from the cell's edge) -> transparent, keep the big blobs, crop"""
    e = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); ref = np.median(e, 0)
    near = np.abs(a - ref).sum(2) < tol * 3 ** .5 * 1.2
    lab, _ = ndimage.label(near); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fg = ~np.isin(lab, list(edge))
    if holes: fg &= np.abs(a - ref).sum(2) > 30                     # bg caught between an arm and the pickaxe
    if rock:                                                        # the swing row: drop the grey rock at the bottom right
        H, W = fg.shape; yy, xx = np.mgrid[:H, :W]; sat = a.max(2) - a.min(2)
        fg &= ~((yy > H * .76) & (xx > W * .55) & (sat < 40) & (a.max(2) < 200))
        only_big = True
    lab, n = ndimage.label(ndimage.binary_closing(fg, iterations=2)); sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    ks = [int(np.argmax(sz)) + 1] if only_big else [k + 1 for k, s in enumerate(sz) if s > sz.max() * keep]
    m = np.isin(lab, ks) & fg
    im = Image.fromarray(np.dstack([a, np.where(m, 255, 0)]).astype(np.uint8)); return im.crop(im.getbbox())
ROWS = [('cashier', 25, 258), ('templeboy', 258, 442), ('undertaker', 444, 670), ('thug', 670, 873), ('bartender', 873, 1083), ('brahmin', 1083, 1234), ('shaman', 1234, 1530)]
a = load('tool_icons3.jpg'); W = a.shape[1]
for c, y0, y1 in ROWS:
    for t in range(3):
        fit(cut(a[y0:y1, t * W // 3 + 10:(t + 1) * W // 3 - 10], holes=c == 'thug', keep=.1 if c == 'shaman' else .02), 128).save(os.path.join(A, 'tools', f'{c}{t + 1}.webp'), 'WEBP', quality=90)
