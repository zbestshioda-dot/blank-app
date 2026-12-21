# 🌳 new tree / plant set (user 21 Dec) from tools/art_src/trees2_sheet.png: replaces the old tree art under the SAME sprite
# names (map places stay), each scaled to the old sprite's width. New pictures go below the atlas, names point at them;
# pictures that fit are painted over the old ones in place.
#   python3 tools/add_trees2.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py
#   (then bump the atlas ?v= in public/game.js)
import json
from collections import deque
import numpy as np
from PIL import Image
from add_furniture import IMG, JS
# sheet 2 (tools/art_src/plants2_sheet.png) is labelled with the sprite names it replaces: pines, topiary, pots, flower beds
load = lambda f: np.asarray(Image.open(f).convert('RGB')).astype(int)
A, A2 = load('tools/art_src/trees2_sheet.png'), load('tools/art_src/plants2_sheet.png')
# boxes (x0, y0, x1, y1) in the 2304x1728 sheets
BOX2 = {'pine': (33, 112, 279, 461), 'pine2': (315, 73, 579, 460), 'o_topiary': (634, 165, 824, 462), 'o_hedgecube': (907, 249, 1107, 462),
        'o_hedgering': (1187, 231, 1476, 462), 'o_cactus': (1536, 196, 1757, 460), 'tuft': (1838, 343, 1963, 459), 'o_grass': (2028, 274, 2195, 460),
        'cz_palm': (39, 577, 283, 871), 'mh_palm': (324, 560, 567, 871), 'x_plant': (626, 600, 828, 871), 'i_plant': (909, 624, 1112, 871),
        'bk_plant': (1212, 582, 1374, 873), 'cl_plant': (1477, 597, 1666, 858), 'f_cactus': (1777, 721, 1878, 871),
        'o_potpalm': (54, 997, 260, 1290), 'o_pottree': (313, 945, 555, 1291), 'x_tree': (608, 1030, 776, 1291), 'xl_plant': (821, 976, 1057, 1290),
        'xl_fern': (1084, 1011, 1369, 1292), 'o_bowlpot': (1411, 1118, 1595, 1291), 'o_planter': (1652, 1090, 1888, 1291), 'o_lplanter': (1941, 1102, 2255, 1290),
        'o_flowerbed': (57, 1423, 430, 1659), 'o_roses': (499, 1427, 763, 1656), 'flowerbed': (832, 1427, 1205, 1660), 'flowerbed2': (1275, 1418, 1650, 1661),
        'flowerbox': (1721, 1440, 1966, 1655), 'x_flowers': (2050, 1495, 2215, 1652)}
BOX = {'mango': (18, 150, 445, 690), 'oak': (450, 105, 975, 690), 'banana': (970, 175, 1415, 685),
       'coconut': (1395, 130, 1821, 685), 'frangi': (1821, 130, 2290, 685),
       'young': (100, 830, 380, 1228), 'bougain': (465, 795, 905, 1228), 'fernpot': (985, 905, 1295, 1230),
       'snake': (1348, 870, 1550, 1230), 'croton': (1600, 840, 1888, 1230), 'yellowpot': (1940, 955, 2158, 1230),
       'bush': (50, 1390, 298, 1625), 'flowerbush': (315, 1380, 598, 1625), 'fern': (606, 1410, 894, 1630),
       'hedge': (906, 1385, 1504, 1625), 'stump': (2022, 1425, 2262, 1625)}
# old sprite name -> new picture (width stays the old one)
USE = {'tree': 'oak', 'tree_oak': 'oak', 'tree2': 'mango', 'tree4': 'young', 'tree_twin': 'young', 'tree3': 'frangi',
       'tree_white': 'frangi', 'tree_pink': 'bougain', 'tree_pink2': 'bougain', 'palm': 'coconut', 'tree_cone': 'banana',
       'palm_small': 'banana', 'bush': 'bush', 'bush2': 'flowerbush', 'hedge': 'hedge', 'hedge_flower': 'hedge',
       'stump': 'stump', 'x_fern': 'fernpot', 'x_ferns': 'fernpot', 'f_plant': 'snake', 'f_plant2': 'croton',
       'o_potflower': 'yellowpot'}

def piece(b, A=A, hole=False):
    x0, y0, x1, y1 = b; a = A[y0:y1, x0:x1]; h, w = a.shape[:2]
    mx, mn = a.max(2), a.min(2); bgish = (mx >= 60) & (mx - mn < 26)   # the flat grey sheet and its soft halo (outlines are darker)
    out = np.zeros((h, w), bool); q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if bgish[y, x]: out[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if bgish[y, x] and not out[y, x]: out[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and bgish[yy, xx] and not out[yy, xx]: out[yy, xx] = True; q.append((yy, xx))
    bgc = np.median(A[:6, :].reshape(-1, 3), axis=0)   # holes between leaves / branches: big patches of the sheet's own grey
    from scipy import ndimage
    near = (np.abs(a - bgc).sum(2) < 30) & ~out
    lab0, n0 = ndimage.label(near)
    if n0: sz = ndimage.sum(near, lab0, range(1, n0 + 1)); out |= np.isin(lab0, [i + 1 for i, v in enumerate(sz) if v > 60])
    if hole:   # a ring (o_hedgering): its shaded grey middle is background too
        g = ((mx - mn) < 30) & ~out; lg, ng = ndimage.label(g)
        if ng: sz = ndimage.sum(g, lg, range(1, ng + 1)); out |= np.isin(lg, [i + 1 for i, v in enumerate(sz) if v > 300])
    keep = ~out
    lab, n = ndimage.label(keep)
    if n > 1:   # keep the piece (and bits close to it), drop specks from a neighbour
        sizes = ndimage.sum(keep, lab, range(1, n + 1)); keep = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > sizes.max() * .02])
    ys, xs = np.where(keep.any(1))[0], np.where(keep.any(0))[0]
    return Image.fromarray(np.dstack([a, keep * 255]).astype(np.uint8)[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1])

def squeeze(p):   # the hedge comes as 3 blocks with gaps: butt them together into one run
    q = np.asarray(p); cols = q[..., 3].any(0); return Image.fromarray(q[:, cols])

def sized(p, W):   # to the old width, with a crisp dark outline round the outside (like the farm art: user 21 Dec)
    t = 0   # no extra ring: the art's own line only (1-2 px were too thick: user 21 Dec)
    p = p.resize((W - 2 * t, max(1, round(p.height * (W - 2 * t) / p.width))), Image.LANCZOS)
    q = np.asarray(p).copy(); m = q[..., 3] > 128; q[..., 3] = np.where(m, 255, 0)
    if not t: return Image.fromarray(q)
    from scipy import ndimage
    o = np.zeros((q.shape[0] + 2 * t, q.shape[1] + 2 * t, 4), np.uint8); o[t:-t, t:-t] = q
    M = o[..., 3] > 0; ring = ndimage.binary_dilation(M, structure=np.ones((3, 3)), iterations=t) & ~M
    o[ring] = (34, 26, 20, 255); return Image.fromarray(o)

def main():
    data = json.load(open(JS)); atlas = Image.open(IMG).convert('RGBA'); S = data['sprites']
    P = {k: piece(b) for k, b in BOX.items()}; P['hedge'] = squeeze(P['hedge'])
    pieces = [(n, sized(P[k], S[n][2])) for n, k in USE.items() if n in S] + [(n, sized(piece(b, A2, n == 'o_hedgering'), S[n][2])) for n, b in BOX2.items() if n in S]
    x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
    clear = Image.new('RGBA', (1, 1))
    inplace = []
    for name, im in pieces:   # fits in the old picture's own rectangle: paint over it there (the atlas keeps its size)
        ox, oy, ow, oh = S[name][:4]
        if im.width <= ow and im.height <= oh and not any(n != name and S[n][:2] == S[name][:2] for n in S):
            atlas.paste(clear.resize((ow, oh)), (ox, oy)); atlas.paste(im, (ox, oy + oh - im.height)); S[name] = [ox, oy + oh - im.height, im.width, im.height]; inplace.append(name)
    pieces = [p for p in pieces if p[0] not in inplace]
    for name, im in pieces:
        if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh if placed else atlas.height)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py)); S[name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, out.height]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('in place', len(inplace), 'appended', len(placed), 'atlas', out.size)

if __name__ == '__main__':
    main()
