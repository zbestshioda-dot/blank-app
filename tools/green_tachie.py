"""Green-screen 2x2 talk sheet -> 4 transparent pictures for tools/build_tachie.py.
    python3 tools/green_tachie.py <sheet.jpg> <out folder>/<id> <id> [TL TR BL BR moods, default 1 2 4 3]
Moods: 1 normal, 2 happy, 3 surprised, 4 serious/sneer ([a] lines)."""
import os, sys, numpy as np
from PIL import Image
from scipy import ndimage
src, out, cid = sys.argv[1:4]; order = sys.argv[4:8] or ['1', '2', '4', '3']; os.makedirs(out, exist_ok=True)
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
H, W = im.shape[:2]; h2, w2 = H // 2, W // 2
names = [f'{cid}_0{m}_m' for m in order]   # TL, TR, BL, BR
for k, (y, x) in enumerate([(0, 0), (0, w2), (h2, 0), (h2, w2)]):
    c = im[y:y + h2, x:x + w2]; r, g, b = c[..., 0], c[..., 1], c[..., 2]
    d = g - np.maximum(r, b)                       # green dominance
    a = np.clip(1 - (d - 40) / 80, 0, 1)           # >120 = background, <40 = solid
    lab, n = ndimage.label(a > .5); sz = ndimage.sum(a > .5, lab, range(1, n + 1))
    top = set(np.unique(lab[0])) - {0}   # bits of the picture above, cut at this cell's top edge
    ok = [i + 1 for i in np.nonzero(sz >= sz.max() * .02)[0] if i == sz.argmax() or i + 1 not in top]
    keep = ndimage.binary_dilation(np.isin(lab, ok), iterations=3); a = a * keep   # body + big props (balloons)
    g2 = np.minimum(g, np.maximum(r, b) + 10)       # despill green fringe
    edge = ndimage.binary_dilation(a < .99, iterations=3)   # despill only near the cut: green clothes stay green
    rgba = np.dstack([r, np.where(edge, np.minimum(g, np.maximum(r, b)), g), b, a * 255]).clip(0, 255).astype(np.uint8)
    Image.fromarray(rgba).save(f'{out}/{names[k]}.png')
print('ok')
