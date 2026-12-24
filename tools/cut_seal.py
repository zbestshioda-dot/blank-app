"""🏅 the first-generation seal (public/founder.js): tools/sheets/seal.jpg (1 row x 3 on magenta) -> public/assets/seal/{red,gold,stamp}.webp
    python3 tools/cut_seal.py     (then bump SEAL_V in public/founder.js)
red and gold are cut to the same box, so the words the game writes on the empty ribbon sit in the same place on both"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); O = os.path.join(R, 'public/assets/seal'); os.makedirs(O, exist_ok=True)
a = np.asarray(Image.open(os.path.join(R, 'tools/sheets/seal.jpg')).convert('RGB')).astype(int); H, W = a.shape[:2]; r, g, b = a[..., 0], a[..., 1], a[..., 2]
bg = (r > 110) & (b > 110) & (g < .62 * np.minimum(r, b)) & (abs(r - b) < 80)
m = ~ndi.binary_dilation(bg, iterations=2); m = ndi.binary_opening(m, iterations=1); lab, n = ndi.label(m); sz = ndi.sum(m, lab, range(1, n + 1)); m = np.isin(lab, 1 + np.argsort(sz)[-3:])   # the three things, no specks
al = np.clip(ndi.gaussian_filter(m.astype(float), 1.1) * 1.25 - .12, 0, 1) * m
c = a.astype(float); near = ndi.binary_dilation(bg, iterations=7) & m; sp = np.clip(c[..., 2] - np.maximum(c[..., 1], c[..., 0] * .35), 0, None) * near; c[..., 2] -= sp; c[..., 0] -= sp * .35   # the pink light on the outline goes
full = Image.fromarray(np.dstack([np.clip(c, 0, 255), al * 255]).astype(np.uint8)); lab, n = ndi.label(m); B = sorted(((s[1].start, s[0].start, s[1].stop, s[0].stop) for s in ndi.find_objects(lab)))
w, h = max(B[0][2] - B[0][0], B[1][2] - B[1][0]), max(B[0][3] - B[0][1], B[1][3] - B[1][1])
for k, q, tw in (('red', B[0], 440), ('gold', B[1], 440), ('stamp', B[2], 240)):
    p = full.crop((q[0], q[1], q[0] + w, q[1] + h) if k != 'stamp' else q); p = p.resize((tw, round(p.height * tw / p.width)), Image.LANCZOS)
    f = os.path.join(O, k + '.webp'); p.save(f, 'WEBP', quality=88, method=6); print(k, q, p.size, os.path.getsize(f))
