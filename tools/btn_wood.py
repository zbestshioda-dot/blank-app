"""Buttons/controls from the wooden controls sheet (login style; 1752x2336, boxes on a 1500-wide view) -> public/assets/hudw/.
Usage: python3 -I tools/btn_wood.py <buttons_sheet.jpg>"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__)); from matte import matte, bbox
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'hudw')
S = Image.open(sys.argv[1]).convert('RGB'); k = S.width / 1500

def cut(box, p=6):
    x0, y0, x1, y1 = box
    a = matte(np.array(S.crop((int(x0 * k) - p, int(y0 * k) - p, int(x1 * k) + p, int(y1 * k) + p))), holes=60)
    lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 20, iterations=3))   # drop specks of the neighbour piece
    if n > 1:
        sz = np.bincount(lab.ravel()); sz[0] = 0; a[..., 3] = np.where(sz[lab] >= sz.max() * .05, a[..., 3], 0)
    b = bbox(a); return a[b[1]:b[3], b[0]:b[2]]

def save(name, a, scale):
    im = Image.fromarray(a, 'RGBA'); im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=88, method=6); print(name, im.size)

save('b_plank', cut((100, 72, 1356, 348)), .22)
save('b_gold', cut((142, 292, 1399, 567)), .22)
save('trough', cut((143, 613, 1356, 770)), .22)
save('b_red', cut((144, 851, 716, 1008)), .3)
save('b_light', cut((783, 851, 1355, 1008)), .3)
save('sq', cut((144, 1095, 309, 1259)), .5)
save('sq_hi', cut((348, 1094, 512, 1260)), .5)
save('sq_down', cut((552, 1095, 716, 1259)), .5)
save('tg_on', cut((783, 1107, 1047, 1247)), .3)
save('tg_off', cut((1091, 1107, 1355, 1247)), .3)
save('field', cut((97, 1302, 1402, 1567)), .3)
save('cb', cut((556, 1763, 705, 1913)), .3)
save('cb_on', cut((794, 1755, 962, 1913)), .3)
# the field's empty icon box: paper copied over it (the game's inputs carry their own emoji)
f = Image.open(os.path.join(OUT, 'field.webp')).convert('RGBA'); f.paste(f.crop((90, 20, 140, 74)), (26, 20)); f.save(os.path.join(OUT, 'field.webp'), quality=88, method=6)
