"""Loading screen art: tools/sheets/load_{v,h}.png -> public/assets/ui/load_{v,h}.webp (balloons painted out) + load_bal.webp (balloon sprite the page animates)."""
import numpy as np
from PIL import Image
from scipy import ndimage

def bg_lerp(a):  # per row, straight line between the left and right edge colours
    t = np.linspace(0, 1, a.shape[1])[None, :, None]
    return a[:, :1] * (1 - t) + a[:, -1:] * t

def mask_of(a, thr=40):
    m = (np.linalg.norm(a - bg_lerp(a), axis=2) > thr) & ~((a.min(axis=2) > 185) & (np.ptp(a, axis=2) < 70))   # not sky, not white cloud
    lab, n = ndimage.label(ndimage.binary_closing(m, iterations=2))
    if n: m = lab == (np.bincount(lab.ravel())[1:].argmax() + 1)
    return ndimage.binary_fill_holes(m)

def paint_out(im, box):  # fill only the balloon (+ a small rim), row by row between the nearest kept pixels
    a = np.asarray(im, float).copy(); x0, y0, x1, y1 = box; b = a[y0:y1, x0:x1]
    core = mask_of(b); m = ndimage.binary_dilation(core, iterations=3); o = b.copy()
    for y in range(b.shape[0]):
        xs = np.flatnonzero(~m[y])
        if len(xs) > 1:
            for k in range(3): b[y, :, k] = np.interp(np.arange(b.shape[1]), xs, b[y, xs, k])
    keep = ~ndimage.binary_dilation(core) & (o.min(axis=2) > 150); b[keep] = o[keep]   # keep cloud pixels next to the balloon
    return Image.fromarray(a.astype(np.uint8))

h = Image.open('tools/sheets/load_h.png').convert('RGB'); v = Image.open('tools/sheets/load_v.png').convert('RGB')
c = np.asarray(h.crop((370, 40, 480, 175)), float); m = mask_of(c)
rgba = np.dstack([c, ndimage.binary_dilation(m) * 255]).astype(np.uint8)
spr = Image.fromarray(rgba, 'RGBA'); spr.crop(spr.getbbox()).save('public/assets/ui/load_bal.webp', lossless=True)
# balloon boxes (also used as the sprite spots in public/css/)
for box in [(370, 40, 480, 175), (1060, 160, 1150, 285), (1320, 75, 1420, 210)]: h = paint_out(h, box)
for box in [(70, 390, 170, 510), (705, 425, 840, 572)]: v = paint_out(v, box)
h.save('public/assets/ui/load_h.webp', quality=86); v.save('public/assets/ui/load_v.webp', quality=86)
print(spr.getbbox())
# drifting cloud sprite: a real cloud from the picture, alpha = how white it is, bottom faded out
c = np.asarray(Image.open('tools/sheets/load_h.png').convert('RGB').crop((545, 165, 800, 242)), float)
al = np.clip((c.min(axis=2) - 150) / 50, 0, 1); al *= np.clip((c.shape[0] - np.arange(c.shape[0]))[:, None] / 18, 0, 1) * np.clip(np.arange(c.shape[1])[None, :] / 30, 0, 1)
Image.fromarray(np.dstack([c, al * 255]).astype(np.uint8), 'RGBA').save('public/assets/ui/load_cloud.webp', lossless=True)
