"""Cut the 'Player Profile Asset Guide' sheet (11 Dec) into public/assets/hudw/p_*.webp.
Boxes found by a saturation blob pass on the 1752x2336 sheet. Run: python3 tools/prof_wood.py <sheet.jpg>"""
import sys, numpy as np
from PIL import Image
sys.path.insert(0, 'tools'); from matte import matte, bbox
from scipy import ndimage as nd
BOX = {'p_frame': (79, 118, 870, 682), 'p_title': (916, 126, 1649, 326), 'p_x': (1470, 422, 1649, 607),
       'p_tab_on': (100, 744, 600, 869), 'p_tab': (627, 745, 1124, 868), 'p_tab_dk': (1155, 746, 1650, 867),
       'p_ring': (84, 950, 528, 1369), 'p_green': (605, 990, 993, 1093), 'p_name': (599, 1173, 998, 1353),
       'p_sub_g': (1060, 1225, 1294, 1319), 'p_sub_w': (1344, 1221, 1587, 1325), 'p_show': (86, 1442, 783, 1765),
       'p_sq': (828, 1574, 1010, 1741), 'p_sq_gold': (1039, 1573, 1224, 1742), 'p_sq_green': (1260, 1579, 1432, 1731),
       'p_sq_red': (1467, 1573, 1650, 1741), 'p_wealth': (100, 1831, 859, 2063), 'p_pill': (926, 1897, 1162, 2002),
       'p_badge': (100, 2148, 438, 2268), 'p_divider': (1224, 2168, 1650, 2250)}
im = np.asarray(Image.open(sys.argv[1]).convert('RGB'))
for n, (x0, y0, x1, y1) in BOX.items():
    P = 6
    c = im[y0 - P:y1 + P, x0 - P:x1 + P]
    a = matte(c, bg=(250, 246, 234))
    lab, k = nd.label(a[..., 3] > 20)   # drop stray bits of the sheet's captions: keep the piece and its big attached parts
    if k > 1:
        sz = np.bincount(lab.ravel()); sz[0] = 0
        keep = np.isin(lab, np.where(sz >= sz.max() * 0.03)[0])
        a[..., 3] = np.where(nd.binary_dilation(keep, iterations=2), a[..., 3], 0)
    b = bbox(a); a = a[b[1]:b[3], b[0]:b[2]]
    Image.fromarray(a).save(f'public/assets/hudw/{n}.webp', quality=92, method=6)
    print(n, a.shape[1], a.shape[0])

# HUD portrait ring: hollow copy (the cream disc inside becomes see-through so the face shows)
from scipy import ndimage as nd2
r = np.asarray(Image.open('public/assets/hudw/p_ring.webp').convert('RGBA')).copy()
h, w = r.shape[:2]; c = r[..., :3].astype(int)
cream = (c.sum(2) > 600) & (np.abs(c[..., 0] - c[..., 2]) < 60)
lab, _ = nd2.label(cream); inner = lab == lab[h // 2, w // 2]
ys, xs = np.nonzero(inner); cy, cx = ys.mean(), xs.mean()
yy, xx = np.mgrid[:h, :w]; d = np.hypot(yy - cy, xx - cx)
dark = (c.sum(2) < 330) & (r[..., 3] > 200)                       # the ring's inner ink line
R = np.percentile(d[dark & (d < min(h, w) * .47)], 8) + 1.5       # its inner radius (low percentile = inner edge)
a = np.clip(d - R, 0, 1.5) / 1.5                                   # soft 1.5 px edge, the rest of the disc see-through
r[..., 3] = np.minimum(r[..., 3], np.where(d < R + 1.5, a * 255, 255)).astype(np.uint8)
Image.fromarray(r).save('public/assets/hudw/p_ring_h.webp', quality=92, method=6)
print('p_ring_h', w, h)
