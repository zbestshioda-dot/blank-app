"""🏛️ the mayor's residence from tools/sheets/mayor_mansion.jpg (plain beige bg): the bg is flood-filled from the edges
(so the white walls stay), cropped, scaled to 7 tiles wide and appended to the atlas as b_mayorhome.
    python3 tools/add_mansion.py   (then: node tools/build_snow_atlas.js; python3 tools/build_half_atlas.py; bump atlas ?v=)
"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from add_veh_set2 import ROOT, IMG, JS
import os
DBG = sys.argv[1] if len(sys.argv) > 1 else None
a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', 'mayor_mansion.jpg')).convert('RGB')).astype(int)
bg = np.median(np.concatenate([a[:20].reshape(-1, 3), a[-20:].reshape(-1, 3)]), 0)
near = np.abs(a - bg).sum(2) < 42
lab, _ = ndimage.label(near); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
fg = ~np.isin(lab, list(edge)); fg = ndimage.binary_opening(fg, iterations=2)
lab, k = ndimage.label(fg); sz = ndimage.sum(fg, lab, range(1, k + 1)); fg = np.isin(lab, 1 + np.nonzero(sz > 400)[0])
fg = ndimage.binary_erosion(fg, iterations=1)
ys, xs = np.nonzero(fg); sy, sx = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
im = Image.fromarray(np.dstack([a[sy, sx], np.where(fg[sy, sx], 255, 0)]).astype(np.uint8))
W = 7 * 48; im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
if DBG: im.save(DBG); print(im.size); sys.exit()
atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS)); S = data['sprites']
x, y = 0, data['size'][1] + 2
out = Image.new('RGBA', (atlas.width, y + im.height)); out.paste(atlas, (0, 0)); out.paste(im, (x, y), im)
S['b_mayorhome'] = [x, y, im.width, im.height]; data['size'] = [atlas.width, y + im.height]
out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':')); print('placed', im.size, out.size)
