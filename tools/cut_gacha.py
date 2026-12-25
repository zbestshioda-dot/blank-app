"""The gacha machine: tools/sheets/gacha.jpg (flat cyan) -> public/assets/gacha/*.webp   (python3 tools/cut_gacha.py, then bump GC_V in public/gacha.js)
machine.webp + crank.webp (the handle on its own, so it can turn; the plate under it is painted plain) · ticket.webp · star.webp ·
caps.webp = 5 x 2 cells of C px: row 1 the closed capsules grey, navy, purple, gold (+ the empty lid), row 2 their lower halves (only gold was drawn: the others are its colours moved over).
Prints where the crank sits, in % of the machine picture (used in public/css/ .gcMach)."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(R, 'public/assets/gacha'); os.makedirs(OUT, exist_ok=True)
a = np.asarray(Image.open(os.path.join(R, 'tools/sheets/gacha.jpg')).convert('RGB')).astype(np.float32)
cy = np.minimum(a[..., 1], a[..., 2]) - a[..., 0]                       # how cyan: 250 on the paper, under 40 on every object
al = np.clip((170 - cy) / 110, 0, 1)
al = np.minimum(al, ndimage.grey_erosion(al, size=3) * .5 + al * .5)     # the edge pulled in half a pixel: no pale rim
col = np.clip((a - (1 - al[..., None]) * (2, 253, 253)) / np.maximum(al, .05)[..., None], 0, 255)
near = ndimage.binary_dilation(al < .98, iterations=5)                   # JPEG lets the cyan run a few pixels into the line: take it out there
ex = np.where(near, np.maximum(0, np.minimum(col[..., 1], col[..., 2]) - col[..., 0] - 10), 0); col[..., 1] -= ex; col[..., 2] -= ex
im = np.dstack([col, al * 255]); lab, n = ndimage.label(al > .5); box = [b for i, b in enumerate(ndimage.find_objects(lab)) if (lab[b] == i + 1).sum() > 4000]
box = sorted(box, key=lambda b: (b[0].start > 780, b[1].start)); assert len(box) == 9, len(box)
cut = [im[b[0].start - 3:b[0].stop + 3, b[1].start - 3:b[1].stop + 3].copy() for b in box]; mach, ticket, star, half, lid, *caps = cut

def size(p, w):   # shrink with the colour weighted by alpha (no dark or cyan fringe)
    h = round(p.shape[0] * w / p.shape[1]); k = p[..., 3:] / 255; q = np.dstack([p[..., :3] * k, p[..., 3:]])
    q = np.dstack([np.asarray(Image.fromarray(q[..., i].astype(np.float32), 'F').resize((w, h), Image.LANCZOS)) for i in range(4)]); q = np.clip(q, 0, 255)
    return np.dstack([np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, .02), 0, 255), q[..., 3]])
def save(p, name):
    f = os.path.join(OUT, name + '.webp'); q = p.round().astype(np.uint8); q[q[..., 3] < 6] = 0; Image.fromarray(q).save(f, 'WEBP', quality=92, alpha_quality=100, method=6); print(name, q.shape[1], 'x', q.shape[0], os.path.getsize(f), 'bytes')

# the crank: a round plate (r 39) with a bar across it (53 each side)
b = box[0]; X, Y = 322.5 - (b[1].start - 3), 526 - (b[0].start - 3); H, W = mach.shape[:2]; yy, xx = np.mgrid[:H, :W]; dx, dy = xx - X, yy - Y
bar = (np.abs(dx) < 54.5) & (dy > -14.5) & (dy < 13.5); knob = np.hypot(dx, dy) < 39.5; on = ndimage.gaussian_filter((bar | knob).astype(np.float32), .7)
r = 56; y0, x0 = round(Y) - r, round(X) - r; cr = mach[y0:y0 + 2 * r, x0:x0 + 2 * r].copy(); cr[..., 3] = on[y0:y0 + 2 * r, x0:x0 + 2 * r] * 255
for s in (-1, 1):   # the plate behind the two ends of the bar: the plain brass just above it
    e = (dx * s > 34) & (dx * s < 58) & (np.abs(dy) < 19); src = mach[round(Y) - 24:round(Y) - 20, round(X + s * 44) - 6:round(X + s * 44) + 6, :3].reshape(-1, 3); mach[..., :3][e] = np.median(src, 0)
mach[..., :3][knob & ~(np.abs(dx) > 34)] = (112, 74, 42)
MW = 260; k = MW / W; save(size(mach, MW), 'machine'); save(size(cr, round(2 * r * k)), 'crank')
print(f'crank: left {X / W * 100:.2f}% top {Y / H * 100:.2f}% width {2 * r / W * 100:.2f}%  · slot: left {(322.5 - (b[1].start - 3)) / W * 100:.2f}% top {(645 - (b[0].start - 3)) / H * 100:.2f}%  · machine {W}x{H}')
save(size(ticket, 200), 'ticket'); save(size(star, 160), 'star')

# capsules: the four are the same drawing, so gold -> another colour is read off pixel by pixel (lower half, without the star)
C = 220; K = 208 / max(c.shape[1] for c in caps); sheet = np.zeros((C * 2, C * 5, 4), np.float32)
def put(p, c, r):   # centred on its cell, standing on the same line; the halves were drawn smaller: brought up to the closed one's width
    q = size(p, round(p.shape[1] * K) if r == 0 else 204); h, w = q.shape[:2]; y = C * (r + 1) - 4 - h; x = C * c + (C - w) // 2; sheet[y:y + h, x:x + w] = q
g = caps[3]; h, w = g.shape[:2]; gy, gx = np.mgrid[:h, :w]; low = (gy > h * .55) & (g[..., 3] > 250) & ~((np.abs(gx - w * .5) < w * .13) & (gy > h * .7) & (gy < h * .95)); feat = lambda p: np.concatenate([p, p[:, :1] * p[:, 1:2] / 255, p ** 2 / 255, np.full((len(p), 1), 255.)], 1)
for c, p in enumerate(caps):
    put(p, c, 0); q = half.copy()
    if c < 3:
        o = np.zeros_like(g); hh, ww = min(h, p.shape[0]), min(w, p.shape[1]); o[:hh, :ww] = p[:hh, :ww]; ok = low & (o[..., 3] > 250)
        M, *_ = np.linalg.lstsq(feat(g[ok][:, :3]), o[ok][:, :3], rcond=None); q[..., :3] = np.clip(feat(half[..., :3].reshape(-1, 3)) @ M, 0, 255).reshape(half.shape[0], half.shape[1], 3)
    put(q, c, 1)
put(lid, 4, 1); save(sheet, 'caps')

# 📱 the phone app tile: the machine on the chat app's tile (its bubble painted over with each row's own margin colour, green turned purple)
t = np.asarray(Image.open(os.path.join(R, 'public/assets/phapp2/chat.webp')).convert('RGBA')).astype(np.float32); T = t.shape[0]
soft = np.zeros((T, T), np.float32); soft[22:T - 14, 12:T - 12] = 1; soft = ndimage.gaussian_filter(soft, 2.5)[..., None]; t[..., :3] = t[..., :3] * (1 - soft) + ndimage.gaussian_filter1d(t[:, 9:12, :3].mean(1), 2, axis=0)[:, None] * soft
hsv = np.asarray(Image.fromarray(t[..., :3].astype(np.uint8)).convert('HSV')).copy(); green = (hsv[..., 0] > 40) & (hsv[..., 0] < 130); hsv[..., 0][green] = 188; hsv[..., 1][green] = hsv[..., 1][green] * .82; t[..., :3] = np.asarray(Image.fromarray(hsv, 'HSV').convert('RGB'))
full = mach.copy(); q = cr[..., 3:] / 255; full[y0:y0 + 2 * r, x0:x0 + 2 * r, :3] = cr[..., :3] * q + full[y0:y0 + 2 * r, x0:x0 + 2 * r, :3] * (1 - q)
m = size(full, 56); g = m[..., :3].mean(-1, keepdims=True); m[..., :3] = np.clip((g + (m[..., :3] - g) * 1.4 - 128) * 1.1 + 136, 0, 255); h, w = m.shape[:2]; pad = np.zeros((T, T, 4), np.float32); oy, ox = (T - h) // 2 - 1, (T - w) // 2; pad[oy:oy + h, ox:ox + w] = m
line = ndimage.gaussian_filter(ndimage.grey_dilation(pad[..., 3], size=5), .6)[..., None] / 255; k = pad[..., 3:] / 255
t[..., :3] = (t[..., :3] * (1 - line) + np.array([38, 16, 24]) * line) * (1 - k) + pad[..., :3] * k
Image.fromarray(np.clip(t, 0, 255).astype(np.uint8)).save(os.path.join(R, 'public/assets/phapp2/gacha.webp'), 'WEBP', quality=92, method=6)
