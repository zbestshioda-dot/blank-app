"""Clean a cut-out painted on cream: no light rim, no cream holes, no stray specks (user 12 Dec: "no white edges").
    from defringe import clean;  rgba_array = clean(rgba_array, bg_rgb)"""
import numpy as np
from scipy import ndimage
def clean(d, bg, rim=3, hole=26, speck=.004):
    d = d.copy(); bg = np.asarray(bg, int)
    dist = lambda: np.abs(d[..., :3].astype(int) - bg).sum(2)
    # cream holes between branches / inside the drawing
    near = (dist() < hole) & (d[..., 3] > 0); lab, n = ndimage.label(near)
    if n: sz = ndimage.sum(near, lab, range(1, n + 1)); d[np.isin(lab, np.nonzero(sz > 25)[0] + 1)] = 0
    # rim: light, low-saturation pixels touching the outside go, a few rings deep
    for _ in range(rim):
        op = d[..., 3] > 0; edge = op & ~ndimage.binary_erosion(op)
        rgb = d[..., :3].astype(int); light = rgb.min(2) > 170; grey = rgb.max(2) - rgb.min(2) < 60
        kill = edge & ((dist() < 90) | (light & grey)); d[kill] = 0
    # soften the outer ring so the cut does not look jagged
    op = d[..., 3] > 0; edge = op & ~ndimage.binary_erosion(op); d[edge, 3] = (d[edge, 3] * .55).astype(np.uint8)
    # stray specks: keep blobs of a fair size only
    op = d[..., 3] > 0; lab, n = ndimage.label(ndimage.binary_dilation(op, iterations=2))
    if n:
        sz = ndimage.sum(op, lab, range(1, n + 1)); keep = np.nonzero(sz >= max(12, sz.max() * speck))[0] + 1
        d[~np.isin(lab, keep)] = 0
    return d
