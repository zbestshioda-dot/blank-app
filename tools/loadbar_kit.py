"""Cut the loading-bar kit sheet into public/assets/login/lb_*.webp (track caps + tile, gold fill caps + tile).
Pieces are joined in CSS, never stretched. Saved at 2x of the CSS size: track 46 px tall, fill 14.4 px tall."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, 'tools'); from matte import matte
S = Image.open(sys.argv[1]).convert('RGB')
OUT = 'public/assets/login/'
def cut(box, z, name, mirror=False, **kw):
    r = matte(np.asarray(S.crop(box)), **kw)
    lab, n = ndimage.label(r[..., 3] > 20)   # drop the sheet's caption text: keep only big parts
    if n > 1:
        sz = np.bincount(lab.ravel()); sz[0] = 0; keep = np.isin(lab, np.where(sz >= sz.max() * .03)[0])
        r[..., 3] = np.where(ndimage.binary_dilation(keep, iterations=2), r[..., 3], 0)
    a = Image.fromarray(r)
    if mirror: m = Image.new('RGBA', (a.width * 2, a.height)); m.paste(a, (0, 0)); m.paste(a.transpose(Image.FLIP_LEFT_RIGHT), (a.width, 0)); a = m
    a = a.resize((round(a.width * z), round(a.height * z)), Image.LANCZOS); a.save(OUT + name + '.webp', 'WEBP', quality=90, method=6)
    print(name, a.width / 2, a.height / 2)
ZT = 2 * 46 / 148            # track crop is 148 px tall -> 46 css px
for n, b, m in (('lb_l', (56, 1024, 345, 1172), 0), ('lb_r', (1370, 1024, 1684, 1172), 0), ('lb_c', (610, 1024, 1140, 1172), 1)): cut(b, ZT, n, m)
ZF = 2 * (46 * 48 / 148) / 62  # fill fits the dark channel (48 of 148 px)
cut((610, 1237, 1140, 1299), ZF, 'lf_c', True, lo=8, hi=50)   # gold tube; its round ends are CSS radius
