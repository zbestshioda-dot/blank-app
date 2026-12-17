"""Erase the fixed poles from the rustic carousel base (the horses bring their own poles and turn; fixed poles would stand still)."""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
def clean(img):
    A = np.asarray(img.convert('RGBA')).astype(float); al = A[..., 3] > 128; H, W = al.shape
    deck = ndimage.binary_opening(al, structure=np.ones((1, 17)))          # thin vertical poles vanish, the wide deck stays
    deck = ndimage.binary_closing(deck, structure=np.ones((5, 5)))
    above = (A[..., 3] > 0) & ~ndimage.binary_dilation(deck, iterations=1)
    cols = np.where(above.sum(0) > 6)[0]
    groups = np.split(cols, np.where(np.diff(cols) > 2)[0] + 1) if len(cols) else []
    out = A.copy(); out[..., 3] = np.where(above, 0, out[..., 3])
    lum = A[..., :3].mean(2)
    for g in groups:
        x0, x1 = max(g[0] - 2, 3), min(g[-1] + 2, W - 4)
        if x1 < x0: continue
        ys = np.where(above[:, g[0]:g[-1] + 1].any(1))[0]; y = ys.max() + 1 if len(ys) else 0
        quiet = 0
        while y < H and quiet < 5:
            if not (deck[y, x0 - 1] and deck[y, x1 + 1]): y += 1; continue
            fl = np.r_[lum[y, x0 - 3:x0], lum[y, x1 + 1:x1 + 4]].mean(); mid = lum[y, x0:x1 + 1]
            quiet = quiet + 1 if np.abs(mid - fl).max() < 22 else 0
            L, R = A[y, x0 - 1, :3], A[y, x1 + 1, :3]; n = x1 - x0 + 1
            for i in range(n):
                t = (i + 1) / (n + 1); out[y, x0 + i, :3] = L * (1 - t) + R * t
            y += 1
    # the tall middle pole stays (a carousel turns round it); the front pole that overlaps it below the hub goes
    c0, c1 = int(W * .475), int(W * .53); keep_top = int(H * .44)
    for y in range(0, keep_top):
        out[y, c0:c1 + 1] = A[y, c0:c1 + 1]
    for y in range(int(H * .62), H):
        if not deck[y, c0 - 2:c1 + 3].all(): continue
        L, R = A[y, c0 - 2, :3], A[y, c1 + 2, :3]; n = c1 - c0 + 3
        for i in range(n): t = (i + 1) / (n + 1); out[y, c0 - 1 + i, :3] = L * (1 - t) + R * t
    return Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGBA')
if __name__ == '__main__':
    clean(Image.open(sys.argv[1])).save(sys.argv[2])
