"""Login frame from the 9-slice wooden kit sheet: corners stay as drawn, beams/posts are CUT and JOINED (never stretched).
-> public/assets/login/fk_*.webp at 2x of the size shown (shown = 0.35 of the sheet).
Usage: python3 -I tools/frame_kit.py <frame_sheet.jpg>   (1752x2336; boxes measured on a 1500-wide view)"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__)); from matte import matte, bbox
S = Image.open(sys.argv[1]).convert('RGB'); k = S.width / 1500; BG = (249, 245, 234); Z = .7
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'login')
def piece(box):
    x0, y0, x1, y1 = box
    rgb = np.asarray(S.crop(tuple(int(v * k) for v in (x0 - 4, y0 - 4, x1 + 4, y1 + 4))))
    a = matte(rgb, bg=BG, holes=20000)                   # also clears the paper caught between brace and beam
    lab, nl = ndimage.label(a[..., 3] > 20)               # drop the sheet's labels and arrows
    if nl:
        sz = ndimage.sum(np.ones_like(lab), lab, range(1, nl + 1))
        keep = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s >= sz.max() * .03])
        a[..., 3] = np.where(ndimage.binary_dilation(keep, iterations=2), a[..., 3], 0)
    b = bbox(a, 2); return a[b[1]:b[3], b[0]:b[2]]
def save(n, a):
    im = Image.fromarray(a, 'RGBA'); im = im.resize((round(im.width * Z), round(im.height * Z)), Image.LANCZOS)
    im.save(os.path.join(OUT, f'fk_{n}.webp'), 'WEBP', quality=90, method=6, alpha_quality=100); print(n, im.size, '→ css', (im.width / 2, im.height / 2))
for n, box in {'tl': (186, 282, 470, 525), 'tr': (1028, 282, 1310, 505), 'bl': (186, 815, 470, 1022), 'br': (1028, 815, 1316, 1012)}.items():
    save(n, piece(box))
for n, box in {'top': (496, 285, 1002, 415), 'bottom': (496, 885, 1002, 1012)}.items():
    save(n, piece(box)[:, 22:-22])                        # whole beam minus the end caps (those sit under the corners)
for n, box in {'left': (186, 530, 325, 815), 'right': (1175, 530, 1310, 815)}.items():
    a = piece(box)[40:-12]; save(n, np.concatenate([a, a[::-1]], 0))   # post middle + its mirror = one seamless repeat
# paper: the sheet prints a label across the middle of its paper square, so use the clean top band + its mirror
band = S.crop(tuple(int(v * k) for v in (606, 506, 894, 628)))
paper = Image.new('RGB', (band.width, band.height * 2)); paper.paste(band, (0, 0)); paper.paste(band.transpose(Image.FLIP_TOP_BOTTOM), (0, band.height))
paper.resize((320, round(320 * paper.height / paper.width)), Image.LANCZOS).save(os.path.join(OUT, 'fk_paper.webp'), 'WEBP', quality=82, method=6)
