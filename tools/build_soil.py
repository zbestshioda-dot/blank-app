# 🟫 soil tiles for yard beds: public/assets/soil.webp = 2 rows (0 dry, 1 wet) x 16 joins (same index as soilSprite y_soil<i>), 64 px each
#   python3 tools/build_soil.py   (source: tools/art_src/soil_dry_wet.jpg, two square tiles on beige)
import os
import numpy as np
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(__file__), '..')
src = Image.open(os.path.join(R, 'tools/art_src/soil_dry_wet.jpg')).convert('RGB'); a = np.asarray(src).astype(int)
bg = a[:6, :6].reshape(-1, 3).mean(0); fg = np.abs(a - bg).sum(2) > 60
Q = 64
def tile(x0, x1):
    m = fg[:, x0:x1]; ys, xs = np.where(m); b = (x0 + xs.min() + 4, ys.min() + 4, x0 + xs.max() - 3, ys.max() - 3)
    return src.crop(b).resize((Q, Q), Image.BOX).convert('RGBA')
W = src.width; T = [tile(0, W // 2), tile(W // 2, W)]
# which sides are open (no soil next door) for each join index, see soilSprite in public/garden.js
OPEN = {0: '', 1: 'n', 2: 's', 3: 'w', 4: 'e', 5: 'nw', 6: 'ne', 7: 'sw', 8: 'se', 9: '', 10: '', 11: '', 12: '', 13: 'ns', 14: 'we', 15: 'nswe'}
I, RAD = 3, 14     # inset on an open side, corner radius where two open sides meet
out = Image.new('RGBA', (Q * 16, Q * 2))
for i, op in OPEN.items():
    l, t, r, b = (I if 'w' in op else 0), (I if 'n' in op else 0), Q - (I if 'e' in op else 0), Q - (I if 's' in op else 0)
    mk = Image.new('L', (Q * 4, Q * 4)); d = ImageDraw.Draw(mk)
    d.rounded_rectangle((l * 4, t * 4, r * 4 - 1, b * 4 - 1), RAD * 4, fill=255,
                        corners=('n' in op and 'w' in op, 'n' in op and 'e' in op, 's' in op and 'e' in op, 's' in op and 'w' in op))
    mk = mk.resize((Q, Q), Image.BOX).point(lambda v: 255 if v > 127 else 0)
    rim = np.asarray(mk).copy(); er = np.zeros_like(rim)   # 2 px darker rim along the open edges
    pad = np.pad(rim, 2, mode='edge')   # past the tile edge the soil just carries on (no wrap-around)
    for dy, dx in [(0, 2), (0, -2), (2, 0), (-2, 0), (2, 2), (-2, -2), (2, -2), (-2, 2)]:
        er |= (pad[2 + dy:2 + dy + Q, 2 + dx:2 + dx + Q] == 0) & (rim > 0)
    for row, t_ in enumerate(T):
        px = np.asarray(t_).copy(); px[..., 3] = np.asarray(mk)
        px[er.astype(bool), :3] = (px[er.astype(bool), :3] * .62).astype(np.uint8)
        out.paste(Image.fromarray(px, 'RGBA'), (i * Q, row * Q))
out.save(os.path.join(R, 'public/assets/soil.webp'), 'WEBP', lossless=True); print('ok', out.size)
