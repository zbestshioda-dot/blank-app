# 🏆 rich-player podium art (user 20 Dec) from tools/art_src/podium_sheet.png -> public/assets/podium.webp + .json
# The grey sheet background (and its soft dark halo) is flood-filled away from each box's border, stopping at the pieces'
# dark outlines, so the grey / silver marble inside stays. Boxes in the sheet's 2000-wide preview, scaled by K.
#   python3 tools/cut_podium.py
import json
from collections import deque
import numpy as np
from PIL import Image
SRC = 'tools/art_src/podium_sheet.png'; OUT = 'public/assets/podium'
im = Image.open(SRC).convert('RGB'); K = im.width / 2000; A = np.asarray(im).astype(int)
BOX = {   # name: (x0, y0, x1, y1, width in the output)
    'ped1': (40, 55, 628, 640, 200), 'ped2': (765, 125, 1238, 628, 170), 'ped3': (1455, 175, 1878, 628, 160),
    'crown1': (215, 680, 450, 850, 64), 'crown2': (665, 698, 892, 850, 60), 'wreath3': (1098, 702, 1342, 850, 64),
    'spark': (822, 1148, 928, 1258, 28), 'sparkw': (962, 1158, 1052, 1242, 22),
}
def piece(b):
    x0, y0, x1, y1 = [round(v * K) for v in b[:4]]; a = A[y0:y1, x0:x1]; h, w = a.shape[:2]
    mx, mn = a.max(2), a.min(2); bgish = (mx >= 52) & (mx - mn < 30) & (a[..., 0] >= a[..., 2] - 3)   # warm grey background or its halo (not the dark outline, not the bluish silver)
    out = np.zeros((h, w), bool); q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if bgish[y, x] and not out[y, x]: out[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if bgish[y, x] and not out[y, x]: out[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and bgish[yy, xx] and not out[yy, xx]: out[yy, xx] = True; q.append((yy, xx))
    keep = ~out; ys, xs = np.where(keep.any(1))[0], np.where(keep.any(0))[0]
    p = Image.fromarray(np.dstack([a, keep * 255]).astype(np.uint8)[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1])
    W = b[4]; p = p.resize((W, round(p.height * W / p.width)), Image.LANCZOS)
    q2 = np.asarray(p).copy(); q2[..., 3] = np.where(q2[..., 3] > 128, 255, 0); return Image.fromarray(q2)
P = {k: piece(b) for k, b in BOX.items()}
out = Image.new('RGBA', (sum(p.width + 2 for p in P.values()), max(p.height for p in P.values()))); meta = {}; x = 0
for k, p in P.items(): out.paste(p, (x, 0)); meta[k] = [x, 0, p.width, p.height]; x += p.width + 2
out.save(OUT + '.webp', quality=92, method=6); json.dump(meta, open(OUT + '.json', 'w')); print(meta)
