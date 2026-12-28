"""พี่เปื่อย, the hired gardener (28 Dec, user ask: a zombie): the first zombie of public/assets/zombie.webp with a straw hat, a flower in the band and soft yellow eyes.
-> public/assets/gardz.webp (9 frames of 120 x 124: down, up, side x 3, feet at 60, 121) + public/assets/gardz_h.webp (face for windows and the talk). After a new cut bump GZ_V in public/gardzombie.js."""
from PIL import Image, ImageDraw
import numpy as np
W, H = 120, 124; src = Image.open('public/assets/zombie.webp').convert('RGBA'); out = Image.new('RGBA', (W * 9, H))
INK, STRAW, LIGHT, DARK, BAND = (52, 32, 22, 255), (226, 180, 92, 255), (247, 214, 134, 255), (178, 124, 56, 255), (74, 122, 78, 255)
def hat(d, cx, top, view):
    r, by = 31, top + 13                                                       # brim: half width, its middle line
    d.ellipse((cx - r, by - 7, cx + r, by + 7), INK); d.ellipse((cx - r + 2, by - 5, cx + r - 2, by + 5), STRAW)
    d.arc((cx - r + 2, by - 5, cx + r - 2, by + 5), 15, 165, DARK, 2); d.arc((cx - r + 5, by - 4, cx + r - 5, by + 4), 185, 260, LIGHT, 1)
    c = 17; d.rounded_rectangle((cx - c, by - 21, cx + c, by + 1), 9, INK); d.rounded_rectangle((cx - c + 2, by - 19, cx + c - 2, by), 7, STRAW)
    d.rounded_rectangle((cx - c + 4, by - 18, cx - c + 13, by - 12), 3, LIGHT); d.rectangle((cx + c - 6, by - 14, cx + c - 3, by - 6), DARK)
    for x in range(cx - c + 5, cx + c - 4, 6): d.line((x, by - 11, x + 2, by - 9), DARK)       # the weave
    for x in range(cx - r + 7, cx + r - 6, 7): d.point((x, by + 2), DARK); d.point((x + 1, by + 2), DARK)
    d.rectangle((cx - c + 2, by - 6, cx + c - 2, by - 2), BAND); d.line((cx - c + 2, by - 6, cx + c - 2, by - 6), (118, 168, 112, 255))
    if view != 'up':                                                           # a flower stuck in the band
        fx, fy = cx + (11 if view == 'down' else -9), by - 7
        for dx, dy in ((-4, 0), (4, 0), (0, -4), (0, 4)): d.ellipse((fx + dx - 3, fy + dy - 3, fx + dx + 3, fy + dy + 3), INK)
        for dx, dy in ((-4, 0), (4, 0), (0, -4), (0, 4)): d.ellipse((fx + dx - 2, fy + dy - 2, fx + dx + 2, fy + dy + 2), (246, 148, 172, 255))
        d.ellipse((fx - 2, fy - 2, fx + 2, fy + 2), (255, 226, 110, 255))
for i in range(9):
    f = src.crop((i * 150 + 15, 0, i * 150 + 135, H)); a = np.array(f).astype(int); R, G, B, A = (a[..., k] for k in range(4)); yy = np.mgrid[:H, :W][0]
    eye = (A > 100) & (yy > 50) & (yy < 70) & (R - G > 45) & (R > 110); v = np.clip(R[eye] / 225, .5, 1.05)[:, None]; a[eye, :3] = np.clip(np.array([255, 224, 118]) * v, 0, 255)
    f = Image.fromarray(a.astype('uint8'), 'RGBA'); hair = np.nonzero((np.array(f)[34:60, :, 3] > 100).any(0))[0]; cx = int(hair.min() + min(hair.max(), hair.min() + 42)) // 2 + (2 if i > 5 else 0); top = f.getbbox()[1]
    d = ImageDraw.Draw(f); hat(d, cx, top + 1, ('down', 'up', 'side')[i // 3]); out.paste(f, (i * W, 0))
out.save('public/assets/gardz.webp', lossless=True)
h = out.crop((22, 6, 98, 82)); h.resize((228, 228), 0).save('public/assets/gardz_h.webp', lossless=True)
