# 🎣 fishing green-bar art (user 20 Dec) from tools/art_src/fishbar_sheet.png -> public/assets/fishbar.webp + .json
# Grey background and its dark halo keyed out. Boxes in the sheet's 2000-wide preview, scaled by K. Each piece is
# scaled by S (half size: the bar is drawn small over the player). python3 tools/cut_fishbar.py
import json
import numpy as np
from PIL import Image, ImageFilter
SRC = 'tools/art_src/fishbar_sheet.png'; OUT = 'public/assets/fishbar'; S = .5
im = Image.open(SRC).convert('RGB'); K = im.width / 2000; A = np.asarray(im).astype(int)
BOX = {
    'fL': (62, 58, 292, 328), 'fM': (400, 62, 900, 320), 'fR': (1032, 58, 1262, 328),   # wood frame: ends + a stretch
    'water': (1330, 125, 1915, 262),
    'gL': (62, 392, 240, 560), 'gM': (330, 392, 700, 560), 'gR': (785, 392, 962, 560),       # green box, fish outside
    'hL': (1036, 392, 1214, 560), 'hM': (1300, 392, 1680, 560), 'hR': (1758, 392, 1936, 560), # lit, fish inside
    'mL': (62, 620, 240, 702), 'mM': (330, 620, 700, 702), 'mR': (785, 620, 962, 702),       # catch meter frame (empty)
    'gold': (300, 738, 600, 772),
    'fish': (484, 845, 638, 938), 'fishG': (886, 838, 1044, 940), 'mark': (1100, 848, 1180, 928),
}
FULL = {'water', 'gold', 'fM', 'gM', 'hM', 'mM'}   # stretches: keep every pixel (no keying inside)
def piece(k, b):
    x0, y0, x1, y1 = [round(v * K) for v in b]; a = A[y0:y1, x0:x1]
    mx, mn = a.max(2), a.min(2); sat = mx - mn
    keep = (sat > (38 if k.startswith('fish') else 20)) | (mx < 45)
    keep = np.asarray(Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))) > 127
    ys, xs = np.where(keep.any(1))[0], np.where(keep.any(0))[0]
    if k in FULL:   # a stretch: crop to the rows it fills, full width of the box
        a = a[ys[0]:ys[-1] + 1]; keep = keep[ys[0]:ys[-1] + 1]
    else:
        a = a[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]; keep = keep[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
    p = Image.fromarray(np.dstack([a, keep * 255]).astype(np.uint8))
    p = p.resize((max(1, round(p.width * S)), max(1, round(p.height * S))), Image.LANCZOS)
    q = np.asarray(p).copy(); q[..., 3] = np.where(q[..., 3] > 128, 255, 0); return Image.fromarray(q)
P = {k: piece(k, b) for k, b in BOX.items()}
W = sum(p.width + 2 for p in P.values()); H = max(p.height for p in P.values())
out = Image.new('RGBA', (W, H)); meta = {}; x = 0
for k, p in P.items(): out.paste(p, (x, 0)); meta[k] = [x, 0, p.width, p.height]; x += p.width + 2
out.save(OUT + '.webp', quality=92, method=6); json.dump(meta, open(OUT + '.json', 'w')); print(meta)
