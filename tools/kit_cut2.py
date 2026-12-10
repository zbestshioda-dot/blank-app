"""Cut kit sheets 3+4 (dialog boxes, bubbles, emotes) -> public/assets/kit/c##.webp (sheet 3), d##.webp (sheet 4).
usage: python3 -I tools/kit_cut2.py <sheet3.jpg> <sheet4.jpg>   (boxes found by colour, same order as the debug numbering)"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'public/assets/kit')
import importlib.util
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kit_cut.py')).read().split('A, B = sys.argv')[0]
ns = {'__file__': os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kit_cut.py')}; exec(src, ns)
for tag, f in (('c', sys.argv[1]), ('d', sys.argv[2])):
    im, a = ns['load'](f); ns['BG'][:] = np.median(a[:30, :30].reshape(-1, 3), 0).astype(int)
    fg = ndi.binary_closing(np.abs(a - ns['BG']).sum(2) > 38, iterations=2)
    lab, k = ndi.label(ndi.binary_dilation(fg, iterations=7)); out = []
    for s in ndi.find_objects(lab):
        h = s[0].stop - s[0].start; w = s[1].stop - s[1].start
        if h * w > 900: out.append((s[1].start + 7, s[0].start + 7, s[1].stop - 7, s[0].stop - 7))
    out.sort(key=lambda r: (r[1] // 80, r[0]))
    for j, r in enumerate(out): ns['save'](ns['alpha_cut'](im, a, r, pad=2), '%s%02d' % (tag, j), 800)
    print(tag, len(out))
# emotes -> icon sprite cells (fixed cells, safe to re-run)
import json
W = os.path.join(ROOT, 'public/assets/icons.webp'); sheet = Image.open(W).convert('RGBA')
EM = {157: 12, 156: 13, 159: 17, 158: 18, 13: 19, 151: 20, 161: 21, 127: 22, 160: 16}
for cell, n in EM.items():
    x, y = (cell % 16) * 64, (cell // 16) * 64
    sheet.paste((0, 0, 0, 0), (x, y, x + 64, y + 64)); sheet.paste(ns['fit'](Image.open(os.path.join(OUT, 'd%02d.webp' % n)).convert('RGBA')), (x, y))
sheet.save(W, 'WEBP', quality=90, alpha_quality=100, method=6); print('emotes ok')
