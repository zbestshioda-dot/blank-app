"""The plant shop's 35 old pieces, redrawn (Codex sheets of 1 Jan, prompts in docs/design/garden_prompts.md) -> public/assets/bld/<name>.webp
    python3 tools/cut_garden.py            (then bump GARDEN_V in public/atlaspics.js)
    python3 tools/cut_garden.py look FILE  (only a sheet: old | new, for the eye)
Every piece keeps its old file's size and stands on the same foot, about as big as before, so what players have placed does not move. 120 stored pixels
a tile. The atlas keeps the old small pictures: `GARDEN_NEW` in atlaspics.js waits for these files instead of showing the old ones.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import all_edge as E
from cut_season import shrink
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BLD = os.path.join(R, 'public/assets/bld'); SEA = os.path.join(R, 'public/assets/season/w/o_mailbox.webp')
SHEETS = {'a': 'o_hedgecube o_topiary o_hedgering o_grass stump hay o_planter o_lplanter o_roses', 'b': 'o_potflower x_fern x_bonsai x_tree x_plant x_vases x_flowers o_potpalm o_pottree',
          'c': 'o_fountain2 o_fountain3 pond o_birdstatue o_catstatue o_tap o_bowlpot o_cactus o_slide', 'd': 'o_gate fence_bamboo fence_iron o_bench o_woodtable o_rosearch o_pergola o_mailbox'}
FILL = {'fence_iron'}   # laid end to end: the whole width
# width and height of the old file, and where the old picture stood in it (left, top, right, foot)
BOX = {'o_hedgecube': (140, 150, 0, 0, 140, 150), 'o_topiary': (140, 225, 0, 0, 139, 225), 'o_hedgering': (305, 235, 0, 0, 305, 235), 'o_grass': (335, 372, 0, 2, 335, 372), 'stump': (152, 122, 0, 0, 152, 122), 'hay': (160, 125, 0, 17, 160, 125), 'o_planter': (210, 172, 0, 0, 210, 172), 'o_lplanter': (190, 110, 0, 0, 190, 110), 'o_roses': (160, 138, 0, 0, 160, 138), 'o_potflower': (60, 75, 0, 0, 60, 75), 'x_fern': (158, 165, 0, 0, 158, 165), 'x_bonsai': (155, 162, 2, 2, 154, 162), 'x_tree': (175, 280, 0, 0, 175, 280), 'x_plant': (155, 212, 0, 0, 155, 212), 'x_vases': (195, 232, 0, 130, 195, 230), 'x_flowers': (228, 215, 0, 0, 228, 215), 'o_potpalm': (205, 298, 0, 0, 205, 298), 'o_pottree': (192, 280, 0, 0, 192, 280), 'o_fountain2': (315, 200, 65, 2, 250, 200), 'o_fountain3': (135, 150, 0, 15, 135, 150), 'pond': (600, 340, 40, 0, 558, 340), 'o_birdstatue': (140, 170, 31, 0, 108, 170), 'o_catstatue': (102, 178, 0, 22, 102, 177), 'o_tap': (98, 165, 0, 36, 98, 165), 'o_bowlpot': (125, 118, 0, 0, 125, 118), 'o_cactus': (68, 82, 0, 0, 68, 82), 'o_slide': (268, 235, 0, 25, 268, 235), 'o_gate': (185, 125, 8, 0, 176, 125), 'fence_bamboo': (322, 155, 40, 0, 280, 155), 'fence_iron': (495, 132, 0, 0, 495, 129), 'o_bench': (250, 158, 3, 13, 248, 158), 'o_woodtable': (170, 128, 15, 0, 155, 128), 'o_rosearch': (325, 290, 18, 0, 308, 290), 'o_pergola': (355, 282, 18, 0, 336, 282), 'o_mailbox': (75, 140, 0, 0, 75, 140)}

def cell(px, i):
    H, W = px.shape[:2]; r, c = divmod(i, 3); p = px[r * H // 3:(r + 1) * H // 3, c * W // 3:(c + 1) * W // 3].copy()
    lab, n = nd.label(p[..., 3] > 60, np.ones((3, 3))); sz = nd.sum(np.ones(lab.shape), lab, range(n + 1)); sz[0] = 0; p[(sz[lab] < 40)] = 0
    ys, xs = np.nonzero(p[..., 3] > 60); assert xs.min() > 2 and ys.min() > 2 and xs.max() < p.shape[1] - 3 and ys.max() < p.shape[0] - 3, i
    return p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def place(p, name):
    W, H, x0, y0, x1, foot = BOX[name]; h, w = p.shape[:2]; o = np.zeros((H, W, 4), np.uint8)
    if name in FILL: o[:foot] = shrink(p, W, foot); return Image.fromarray(o)
    k = min(((x1 - x0) * (foot - y0) / (w * h)) ** .5, W / w, foot / h); w, h = round(w * k), round(h * k)   # as much picture as before, inside the old rectangle
    x = min(max(0, round((x0 + x1 - w) / 2)), W - w); o[foot - h:foot, x:x + w] = shrink(p, w, h); return Image.fromarray(o)   # its own fine outline is the one of the bushes and trees beside it: no second edge

def snow(im):   # ❄️ the letterbox in winter: a cap on whatever faces up in its top half
    a = np.asarray(im).copy(); H, W = a.shape[:2]; s = a[..., 3] > 110; cap = np.zeros(s.shape, bool)
    top = np.full(W, -1); mid = round(H * .34)
    for x in range(W):
        if s[mid, x]:
            up = np.nonzero(~s[:mid, x])[0]; top[x] = up[-1] + 1 if len(up) else 0   # the roof's own top, not the flag above it
    for x in np.nonzero(top >= 0)[0]: y = max(top[x], round(np.median(top[max(0, x - 7):x + 8]))); cap[y:y + 11 + (x // 6 % 2) * 3, x] = True
    cap &= s; low = cap & ~nd.binary_erosion(cap, np.ones((3, 1)), iterations=3, border_value=0) & ~nd.binary_dilation(~s, iterations=5); rim = nd.binary_dilation(~s, iterations=2) & cap
    a[cap] = (246, 250, 255, 255); a[low] = (196, 214, 240, 255); a[rim] = (*E.LINE, 255); return Image.fromarray(a)

def main():
    new = {}; old = {}
    for k, names in SHEETS.items():
        px = np.asarray(Image.open(os.path.join(R, 'tools/sheets', f'garden_{k}.png')).convert('RGBA')).astype(float)
        for i, n in enumerate(names.split()): old[n] = Image.open(os.path.join(BLD, n + '.webp')).convert('RGBA'); new[n] = place(cell(px, i), n)
    new['snow'], old['snow'] = snow(new['o_mailbox']), Image.open(SEA).convert('RGBA')
    if 'look' in sys.argv:
        s = Image.new('RGB', (1960, 1500), (122, 160, 88))
        for i, n in enumerate(new):
            X, Y = i % 7 * 280, i // 7 * 250
            for j, q in enumerate((old[n], new[n])): z = min(134 / q.width, 240 / q.height, 1.2); q = q.resize((round(q.width * z), round(q.height * z)), Image.LANCZOS); s.paste(q, (X + j * 138, Y + 246 - q.height), q)
        return s.save(sys.argv[sys.argv.index('look') + 1])
    tot = 0
    for n, im in new.items(): f = SEA if n == 'snow' else os.path.join(BLD, n + '.webp'); im.save(f, 'WEBP', quality=90, method=6, alpha_quality=100); tot += os.path.getsize(f)
    print(len(new), 'pictures', tot // 1024, 'KB')

if __name__ == '__main__':
    main()
