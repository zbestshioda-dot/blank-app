"""Soft cut-out for AI art drawn on a flat paper background: no jaggy edge, no light halo.
matte(rgb) -> RGBA uint8 array. Only paper-like pixels CONNECTED to the outside turn transparent,
so cream/white parts inside the outline (a cat's chest, a sign's paper) stay solid.
Edge pixels get partial alpha, the paper tint is removed from their colour, and the edge is choked
by ~1 px so JPEG ringing outside the ink line never shows as a pale rim."""
import numpy as np
from scipy import ndimage

def paper(a):
    b = np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3), a[:, :4].reshape(-1, 3), a[:, -4:].reshape(-1, 3)])
    return np.median(b, 0)

def matte(rgb, bg=None, lo=12, hi=90, choke=1, holes=0):
    """holes: paper-coloured pockets smaller than this many px (gaps inside vines/fences) are cut out too."""
    a = rgb.astype(np.float32)
    bg = np.asarray(paper(a) if bg is None else bg, np.float32)
    d = np.abs(a - bg).sum(2)
    lab, _ = ndimage.label(d < hi)
    edge = np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])
    outside = np.isin(lab, np.unique(edge[edge > 0]))
    if holes:
        sizes = np.bincount(lab.ravel()); small = np.where(sizes < holes)[0]; small = small[small > 0]
        outside |= np.isin(lab, small) & (d < 24)
    alpha = np.where(outside, np.clip((d - lo) / (hi - lo), 0, 1), 1.0).astype(np.float32)
    for _ in range(choke):  # pull the edge in a little, softly
        alpha = np.minimum(alpha, (alpha + ndimage.grey_erosion(alpha, size=3)) / 2)
    alpha = np.where(alpha < 0.04, 0, alpha)
    al = np.maximum(alpha, 0.04)[..., None]
    col = np.clip((a - (1 - al) * bg) / al, 0, 255)
    col = np.where(alpha[..., None] > 0, col, 0)
    return np.dstack([col, alpha * 255]).round().astype(np.uint8)

def bbox(rgba, thr=8):
    ys, xs = np.where(rgba[..., 3] > thr)
    return (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) if len(xs) else None
