"""Cut the wood/vine login UI sheet into webp pieces -> public/assets/login/.
Usage: python3 -I tools/login_kit.py <sheet.jpg> <garden.jpg> [logo.jpg]
Boxes are in sheet pixels (1752x2336). Off-white paper around each piece is flood-filled to transparent."""
import sys, os
from PIL import Image
sheet, garden = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'login'); os.makedirs(OUT, exist_ok=True)
S = Image.open(sheet).convert('RGB'); k = S.width / 1500  # boxes measured on a 1500-wide view
sys.path.insert(0, os.path.dirname(__file__)); from matte import matte, bbox
import numpy as np
from scipy import ndimage
def hollow(rgb, a):
    # empty the paper inside the frame: CSS paints it, so no stretched-paper seams show
    h, w = rgb.shape[:2]; c = rgb[h//2-20:h//2+20, w//2-60:w//2+60].reshape(-1, 3)
    d = np.abs(rgb.astype(np.float32) - np.median(c, 0)).sum(2)
    lab, _ = ndimage.label(d < 46); m = lab == lab[h//2, w//2]
    m = ndimage.binary_dilation(m, iterations=2)
    soft = ndimage.gaussian_filter(m.astype(np.float32), 1.0)
    a[..., 3] = (a[..., 3] * (1 - soft)).astype(np.uint8)
    return a
def cut(name, x0, y0, x1, y1, scale=1.0, holes=0, hollowed=False):
    pad = 8; b = [int(v * k) for v in (x0, y0, x1, y1)]
    rgb = np.asarray(S.crop((b[0]-pad, b[1]-pad, b[2]+pad, b[3]+pad)))
    a = matte(rgb, bg=(250, 246, 235), holes=holes)
    if hollowed: a = hollow(rgb, a)
    bb = bbox(a, 2)
    im = Image.fromarray(a[bb[1]:bb[3], bb[0]:bb[2]], 'RGBA')
    if scale != 1: im = im.resize((round(im.width*scale), round(im.height*scale)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=88, method=6, alpha_quality=100); print(name, im.size)
    return im
cut('frame', 62, 68, 1434, 792, .6, holes=6000, hollowed=True)
cut('tab_on', 415, 846, 748, 945, .6); cut('tab_off', 750, 846, 1086, 945, .6)
cut('field', 86, 1010, 1412, 1144, .6)
cut('btn_red', 86, 1358, 724, 1492, .6); cut('btn_wood', 775, 1358, 1412, 1492, .6)
for r, y in enumerate((1556, 1690, 1823)):
    for c, x in enumerate((495, 641, 775, 908, 1040, 1173, 1305)):
        n = [['slot','plain','key','door','pad','eye','bow'],['gear','plus','minus','left','right','up','down'],['ok','no','help','pot','flowers','swap','acorn']][r][c]
        if n in ('plain','key','door','pad','eye','gear','help','ok','no','left','right'): cut('i_' + n, x, y, x + 107, y + 110, .6)
# red button without the door: copy plank texture over the door area
r = Image.open(os.path.join(OUT, 'btn_red.webp')); w = r.width
d0, d1 = round(w*.055), round(w*.17); r.paste(r.crop((d1, 0, d1 + (d1-d0), r.height)), (d0, 0))
r.save(os.path.join(OUT, 'btn_red.webp'), 'WEBP', quality=86, method=6)
g = Image.open(garden).convert('RGB'); g.thumbnail((1400, 1400), Image.LANCZOS)
g.save(os.path.join(OUT, 'garden.webp'), 'WEBP', quality=74, method=6); print('garden', g.size)
if len(sys.argv) > 3:   # logo: soft edge, pockets between letters/vines cut out
    L = np.asarray(Image.open(sys.argv[3]).convert('RGB').resize((1000, 1000), Image.LANCZOS))
    a = matte(L, holes=60000); bb = bbox(a, 2)
    Image.fromarray(a[bb[1]:bb[3], bb[0]:bb[2]], 'RGBA').save(os.path.join(OUT, 'logo.webp'), 'WEBP', quality=88, method=6, alpha_quality=100); print('logo', bb)
