"""The admin's angel wings: tools/sheets/wings.jpg -> public/assets/wings.webp   (python3 tools/cut_wings.py, then bump ?v= in public/wings.js, public/officegames.js)
The picture is 256 x 192 pixels of real pixel art blown up 9 times: read back one colour a square, in the town's cream and brown, then drawn twice as fine (Scale2x) so the line is as thin as everyone else's.
Sheet: 3 rows (seen from the front, from behind, from the side facing left) x 3 frames (up, level, down), each CW x CH with the shoulder point at AX, AY."""
import os
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); N = 9
CW, CH, AX, AY = 152, 86, 76, 50
FROM = np.array([(93, 28, 57), (166, 105, 95), (213, 161, 131), (229, 189, 149), (239, 208, 165), (252, 237, 208)]); TO = np.array([(0, 0, 0), (42, 29, 20), (160, 112, 80), (209, 164, 121), (228, 192, 148), (240, 212, 170), (253, 242, 218)])
ROOT = [[(78.5, 39.5), (149.5, 36.5), (220.5, 33.5)], [(78.5, 103.5), (149.5, 100.5), (220.5, 97.5)], [(67, 164), (135, 163.5), (207, 163)]]   # the shoulder point of every frame, in the picture's own pixels

def twice(e):
    p = np.pad(e, 1, mode='edge'); b, d, f, h = p[:-2, 1:-1], p[1:-1, :-2], p[1:-1, 2:], p[2:, 1:-1]; o = np.repeat(np.repeat(e, 2, 0), 2, 1)
    for (y, x), u, v, s, t in (((0, 0), d, b, f, h), ((0, 1), b, f, d, h), ((1, 0), d, h, b, f), ((1, 1), h, f, d, b)): m = (u == v) & (u != s) & (v != t) & (u != t) & (v != s); o[y::2, x::2][m] = u[m]
    return o

a = np.asarray(Image.open(os.path.join(R, 'tools/sheets/wings.jpg')).convert('RGB')).astype(int); h, w = a.shape[0] // N, a.shape[1] // N
px = np.median(a[:h * N, :w * N].reshape(h, N, w, N, 3)[:, 2:7, :, 2:7].transpose(0, 2, 1, 3, 4).reshape(h, w, 25, 3), axis=2)
idx = np.abs(px[:, :, None] - FROM).sum(-1).argmin(-1) + 1; idx[np.abs(px - (196, 25, 78)).sum(-1) < 90] = 0; idx[:, :45] = 0   # (the words on the left)
big = twice(idx); im = np.dstack([TO[big], (big > 0) * 255]).astype(np.uint8); src = Image.fromarray(im); sh = Image.new('RGBA', (CW * 3, CH * 3))
for r, row in enumerate(ROOT):
    for c, (x, y) in enumerate(row):
        x0, y0 = round(x * 2) - AX, round(y * 2) - AY; q = np.asarray(src.crop((x0, y0, x0 + CW, y0 + CH))).copy(); q[:, :AX - 66] = 0; sh.paste(Image.fromarray(q), (c * CW, r * CH))
sh.save(os.path.join(R, 'public/assets/wings.webp'), 'WEBP', lossless=True, method=6); print(sh.size, os.path.getsize(os.path.join(R, 'public/assets/wings.webp')), 'bytes')
