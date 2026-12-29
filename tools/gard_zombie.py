"""พี่เปื่อย, the hired gardener (28 Dec): the owner's own sheet tools/sheets/gardz.webp (4 x 4 on magenta: walk down, up, right, then the watering can lifted and poured)
-> public/assets/gardz.webp (5 x 4 frames of 180 x 254, feet at 85, 250; the 5th of each row = standing still, put together from the planted legs; the drawn drops are taken out, the page pours its own)
 + public/assets/gardz_h.webp (face for windows and the talk). After a new cut bump GZ_V in public/gardzombie.js."""
import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
import numpy as np
from scipy import ndimage
from matte import matte
W, H, C = 180, 254, 313.5; rgb = np.asarray(Image.open('tools/sheets/gardz.webp').convert('RGB')); F = {}
for r in range(4):
    for k in range(4):
        x, y = round(k * C), round(r * C); im = matte(rgb[y:y + 313, x:x + 313], bg=(255, 0, 255), lo=20, hi=150, holes=900)
        l, n = ndimage.label(im[..., 3] > 100); big = 1 + int(np.argmax(ndimage.sum(np.ones_like(l), l, range(1, n + 1)))); near = ndimage.binary_dilation(l == big, iterations=2); im[~near] = 0
        a = im.astype(int); rim = (a[..., 3] > 0) & (np.minimum(a[..., 0], a[..., 2]) - a[..., 1] > 40) & (a[..., 2] > a[..., 0] - 25) & (ndimage.binary_dilation(im[..., 3] < 60, iterations=3) | (np.arange(313)[:, None] > 120))   # magenta left on the outline
        im[rim, :3] = (34, 24, 34); foot = np.nonzero((im[..., 3] > 100).any(1))[0].max()
        F[r, k] = im[max(0, foot - 249):foot + 5, 72:72 + W]; F[r, k] = np.pad(F[r, k], ((max(0, 249 - foot), 0), (0, 0), (0, 0)))[:H]
F[3, 3][186:, 138:] = 0; F[3, 3][178:, 151:] = 0   # the drops that touch the spout
CX = 84
def still(a, b, leg=186): s = a.copy(); s[leg:, CX:] = b[leg:, CX:]; return s
F[0, 4] = still(F[0, 1], F[0, 3], 150); m = F[1, 1][:, ::-1]; m = np.roll(m, 2 * CX - (W - 1), axis=1); F[1, 4] = still(F[1, 1], m); F[2, 4] = F[3, 0]; F[3, 4] = F[3, 0]
out = Image.new('RGBA', (W * 5, H * 4))
for (r, k), f in F.items(): out.paste(Image.fromarray(f, 'RGBA'), (k * W, r * H))
out.save('public/assets/gardz.webp', quality=92, method=6)
Image.fromarray(F[0, 4], 'RGBA').crop((4, 6, 166, 168)).save('public/assets/gardz_h.webp', quality=92, method=6)
