"""Cut the wooden garden UI sheets (4 jpg, 1752x2336, boxes measured on a 1500-wide view) -> public/assets/wood/*.webp.
Usage: python3 -I tools/wood_kit.py <frames.jpg> <login_kit.jpg> <slots.jpg> <buttons.jpg>
  frames   = portrait ring, bars, moss/vine frames, discs, slots   (sheet with the round portrait top-left)
  login_kit= stone-corner frame, planks, icons                   (the login sheet, same as tools/login_kit.py)
  slots    = hotbar + inventory slots                            buttons = plank buttons, toggles, hp/energy bars
Off-white paper around each piece is matted away (tools/matte.py). Bars get their baked fill painted over (CSS draws the fill)."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__)); from matte import matte, bbox
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'wood'); os.makedirs(OUT, exist_ok=True)
SH = [Image.open(p).convert('RGB') for p in sys.argv[1:5]]

def cut(si, box, pad=6):
    S = SH[si]; k = S.width / 1500; x0, y0, x1, y1 = box
    c = S.crop((int(x0 * k) - pad, int(y0 * k) - pad, int(x1 * k) + pad, int(y1 * k) + pad))
    a = matte(np.array(c), holes=400); b = bbox(a); return a[b[1]:b[3], b[0]:b[2]]

def save(name, a, scale=.5):
    im = Image.fromarray(a, 'RGBA'); w, h = im.size
    im = im.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=88, method=6); print(name, im.size)

def hollow_bar(a):
    # paint the baked coloured fill with the empty trough colour, row by row (keeps the trough shading)
    rgb = a[..., :3].astype(int); h, w = rgb.shape[:2]
    r, g = rgb[..., 0], rgb[..., 1]
    fill = (r - g > 95) & (r > 170) & (a[..., 3] > 200)   # the red fill only (wood is tan: r-g ~ 55)
    fill = ndimage.binary_dilation(ndimage.binary_closing(fill, iterations=2), iterations=2)
    lab, n = ndimage.label(fill); 
    if n: fill = lab == (np.bincount(lab.ravel())[1:].argmax() + 1)
    ys, xs = np.where(fill); x1 = xs.max()
    out = a.copy()
    for y in range(ys.min(), ys.max() + 1):
        row = fill[y]
        if not row.any(): continue
        src = rgb[y, min(w - 1, x1 + 6):min(w - 1, x1 + 30)]
        col = np.median(src, 0) if len(src) else np.array([90, 55, 30])
        out[y, row, :3] = col.astype(np.uint8)
    return out

F, L, T, B = 0, 1, 2, 3
# frames sheet
save('portrait', cut(F, (71, 86, 458, 481)), .4)
save('bar', hollow_bar(cut(F, (513, 381, 941, 482))), .4)
save('plaque', cut(F, (983, 647, 1189, 735)), .45)
save('frame_moss', cut(F, (78, 514, 456, 749)), .5)
save('frame_vine', cut(F, (64, 787, 474, 1198)), .5)
save('frame_scroll', cut(F, (73, 1227, 670, 1511)), .5)
save('pill', cut(F, (712, 1242, 1065, 1358)), .45)
save('ribbon', cut(F, (1102, 1394, 1412, 1490)), .45)
for n, x in zip(['disc_wood', 'disc_moss', 'disc_red', 'disc_green', 'disc_gold', 'disc_dark'], [87, 264, 441, 618, 794, 970]):
    save(n, cut(F, (x, 1565, x + 151, 1721)), .6)
# login kit sheet
save('frame_stone', cut(L, (57, 70, 745, 670)), .5)
save('x', cut(L, (1080, 1455, 1181, 1557)), .6)
save('plank_title', cut(L, (87, 728, 520, 919)), .45)
save('tab_on', cut(L, (958, 977, 1168, 1071)), .45)
save('tab_off', cut(L, (1201, 977, 1412, 1071)), .45)
save('btn_orange', cut(L, (958, 1101, 1168, 1195)), .45)
# slots sheet
save('slot', cut(T, (89, 779, 244, 934)), .5)
save('slot_on', cut(T, (282, 772, 444, 940)), .5)
# buttons sheet
save('btn', cut(B, (96, 300, 501, 434)), .45)
save('btn_hi', cut(B, (536, 290, 968, 430)), .45)
save('btn_down', cut(B, (998, 305, 1403, 434)), .45)
save('tog_on', cut(B, (873, 550, 1017, 628)), .5)
save('tog_off', cut(B, (1089, 555, 1233, 635)), .5)
save('stick', cut(B, (158, 517, 273, 636)), .6)
