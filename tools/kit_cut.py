"""Cut the cute-kit sheets (2 jpg on green) -> public/assets/kit/*.webp (+ new cells in icons.webp/json).
usage: python3 -I tools/kit_cut.py <icons_sheet.jpg> <ui_sheet.jpg>"""
import sys, os, json
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public/assets/kit'); os.makedirs(OUT, exist_ok=True)
BG = np.array([172, 212, 185])
def load(p): im = Image.open(p).convert('RGB'); return im, np.array(im).astype(int)
def alpha_cut(im, a, box, pad=3):
    x0, y0, x1, y1 = box; x0 = max(0, x0 - pad); y0 = max(0, y0 - pad); x1 = min(a.shape[1], x1 + pad); y1 = min(a.shape[0], y1 + pad)
    sub = a[y0:y1, x0:x1]; d = np.abs(sub - BG).sum(2); fg = d > 40
    fg = ndi.binary_closing(fg, iterations=2)
    lab, k = ndi.label(fg)
    if k > 1:  # keep components touching >=4% of the biggest
        sz = ndi.sum(fg, lab, range(1, k + 1)); keep = [i + 1 for i, s in enumerate(sz) if s > sz.max() * .04]
        fg = np.isin(lab, keep)
    fg = ndi.binary_erosion(fg, iterations=1)
    al = Image.fromarray((fg * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))
    rgb = im.crop((x0, y0, x1, y1)).convert('RGBA'); rgb.putalpha(al)
    bb = rgb.getbbox(); return rgb.crop(bb) if bb else rgb
def tile_icon(im, a, cx, cy, r=29):
    """inner icon of a cream tile: flood the tile cream from the crop edge"""
    sub = a[cy - r:cy + r, cx - r:cx + r]; ref = sub[2, 2]
    d = np.abs(sub - ref).sum(2); near = d < 46
    lab, k = ndi.label(near); edge = set(lab[0, :]) | set(lab[-1, :]) | set(lab[:, 0]) | set(lab[:, -1]); edge.discard(0)
    bgm = np.isin(lab, list(edge)); fg = ~bgm; fg = ndi.binary_opening(fg, iterations=1); fg = ndi.binary_fill_holes(fg)
    al = Image.fromarray((fg * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7))
    o = im.crop((cx - r, cy - r, cx + r, cy + r)).convert('RGBA'); o.putalpha(al); bb = o.getbbox(); return o.crop(bb) if bb else o
def fit(img, s=64, m=2):
    w, h = img.size; k = (s - 2 * m) / max(w, h); img = img.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    c = Image.new('RGBA', (s, s), (0, 0, 0, 0)); c.paste(img, ((s - img.width) // 2, (s - img.height) // 2), img); return c
def save(img, name, maxw=None):
    if maxw and img.width > maxw: img = img.resize((maxw, round(img.height * maxw / img.width)), Image.LANCZOS)
    img.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=88, alpha_quality=100, method=6)

A, B = sys.argv[1], sys.argv[2]
ia, aa = load(A); ib, ab = load(B)
# ---- sheet A: 18 bare icons by (x,y) of their top-left
ICON_A = {  # name: (x,y)
 'coin': (90, 132), 'gem': (500, 139), 'bolt': (962, 129), 'heart': (1331, 144), 'bag': (1754, 124), 'cal': (2181, 131),
 'note': (109, 563), 'shop': (493, 574), 'mail': (920, 603), 'gear': (1335, 565), 'house': (1738, 565), 'star': (2170, 571),
 'clock': (89, 1006), 'pin': (544, 1009), 'chat': (915, 1019), 'smile': (1338, 1007), 'car': (1738, 1038), 'ok': (2170, 1006)}
SIZ = {}
for n, (x, y) in ICON_A.items():
    im = alpha_cut(ia, aa, (x, y, x + 330, y + 340), pad=0); SIZ[n] = im; save(im, 'i_' + n, 256)
# ---- sheet B: components (box x,y,w,h from detection)
PART = {
 'panel_tabs': (73, 74, 507, 699), 'clipboard': (795, 70, 362, 507), 'book': (1193, 71, 444, 288), 'plate_close': (1194, 372, 454, 206),
 'bar_green': (1679, 82, 226, 81), 'bar_green2': (1922, 83, 217, 82), 'prog_yellow': (2162, 83, 342, 75),
 'bar_yellow': (1676, 166, 230, 81), 'bar_yellow2': (1922, 166, 220, 81), 'prog_red': (2162, 167, 341, 77),
 'bar_red': (1676, 250, 229, 82), 'bar_red2': (1923, 250, 219, 83), 'prog_green': (2163, 251, 341, 75),
 'bar_blue': (1676, 334, 229, 82), 'bar_blue2': (1923, 334, 217, 81), 'prog_blue': (2163, 335, 341, 75),
 'bar_peach': (1675, 418, 233, 81), 'bar_peach2': (1923, 418, 218, 81), 'prog_orange': (2162, 419, 342, 75),
 'bar_cream': (1678, 502, 230, 81), 'bar_cream2': (1922, 502, 219, 81), 'dots5': (2166, 506, 335, 76),
 'rib_yellow': (73, 616, 317, 106), 'rib_yellow2': (417, 627, 309, 89), 'tag1': (765, 614, 103, 177), 'tag2': (879, 612, 102, 180), 'bookmarks': (1002, 618, 179, 179),
 'panel_grid': (1196, 618, 466, 439), 'toggle_coin': (1701, 622, 233, 97), 'toggle_gem': (1697, 730, 234, 94), 'toggle_bolt': (1707, 834, 226, 100),
 'sw_green_on': (1970, 628, 130, 66), 'sw_green_off': (1970, 697, 129, 64), 'sw_blue_on': (2123, 627, 131, 66), 'sw_blue_off': (2123, 697, 131, 66),
 'sw_green_on2': (1970, 792, 130, 65), 'sw_gray_off': (1971, 860, 128, 65), 'sw_red_on': (2123, 791, 130, 67), 'sw_red_off': (2123, 859, 130, 67),
 'ring1': (2284, 622, 98, 102), 'ring2': (2393, 622, 101, 102), 'ring3': (2283, 730, 99, 100), 'ring4': (2393, 730, 98, 100), 'ring5': (2283, 841, 99, 100), 'ring6': (2393, 841, 101, 100),
 'rib_red': (77, 733, 312, 89), 'rib_red2': (413, 723, 319, 110), 'rib_blue': (77, 838, 313, 88), 'rib_blue2': (415, 827, 319, 107),
 'rib_green': (77, 945, 311, 89), 'rib_green2': (416, 944, 312, 96), 'rib_cream': (78, 1059, 309, 88), 'rib_cream2': (416, 1048, 315, 100),
 'note1': (758, 795, 111, 128), 'note2': (876, 799, 106, 125), 'mark_red': (1002, 812, 77, 102), 'mark_green': (1090, 812, 87, 101),
 'tape': (762, 950, 186, 72), 'plaque1': (963, 931, 203, 115), 'note3': (762, 1029, 188, 118), 'plaque2': (966, 1051, 199, 98),
 'input': (1702, 962, 361, 86), 'chk_on': (2098, 969, 75, 66), 'chk_off': (2175, 970, 70, 66), 'rad_on': (2274, 970, 68, 66), 'rad_off': (2347, 970, 66, 65), 'rad_dot': (2418, 970, 66, 65),
 'tabs_row': (1197, 1082, 467, 71),
 'heart_full': (1701, 1074, 97, 88), 'heart_half': (1802, 1074, 100, 88), 'heart_empty': (1907, 1075, 99, 87), 'heart_gold': (2010, 1076, 99, 86), 'heart_broken': (2115, 1074, 99, 86),
 'slot_round': (1702, 1178, 103, 101), 'tag_a': (2132, 1187, 114, 83), 'tag_b': (2132, 1293, 115, 80), 'slot1': (1699, 1284, 102, 100), 'slot2': (1808, 1282, 102, 103), 'slot3': (1915, 1284, 102, 101), 'tag_hang': (2026, 1280, 99, 102),
 'stars0': (2280, 1059, 323, 110), 'stars2': (2280, 1166, 323, 110), 'stars3': (2280, 1270, 323, 112),
 'close': (698, 117, 65, 66), 'fish_rod': (1811, 1184, 89, 94), 'bread': (1915, 1194, 98, 75), 'coffee': (2026, 1187, 99, 83)}
for n, (x, y, w, h) in PART.items():
    save(alpha_cut(ib, ab, (x, y, x + w, y + h), pad=2), n, 700 if n.startswith(('panel', 'clip', 'book')) else 400)
# ---- the tile grid: 17 x 2 icons inside cream tiles
GX, GY, GW, GH = 77, 1186, 1585, 196
NAMES = [['coin','gem','bolt','heart','bag','cal','shop','mail','gear','house','star','clock','pin','chat','smile','water','seeds'],
         ['key','trophy','lock','apple','fish','paw','book','music','axe','bucket','camera','egg','clover','mushroom','basket','scissors','bell']]
TI = {}
for r in range(2):
    for c in range(17):
        cx = round(GX + GW / 17 * (c + .5)); cy = round(GY + GH / 2 * (r + .5)); n = NAMES[r][c]
        TI[n] = tile_icon(ib, ab, cx, cy)
        if n not in SIZ: save(TI[n], 'i_' + n, 256)
# ---- icon sprite: replace cells (64px) + add new ones
J = os.path.join(ROOT, 'public/assets/icons.json'); W = os.path.join(ROOT, 'public/assets/icons.webp')
j = json.load(open(J)); sheet = Image.open(W).convert('RGBA'); cols = j['cols']
def put(i, img):
    x, y = (i % cols) * 64, (i // cols) * 64
    if y + 64 > sheet.height:
        n = Image.new('RGBA', (sheet.width, y + 64), (0, 0, 0, 0)); n.paste(sheet, (0, 0)); globals()['sheet'] = n
    sheet.paste((0, 0, 0, 0), (x, y, x + 64, y + 64)); sheet.alpha_composite(fit(img), (x, y)) if False else sheet.paste(fit(img), (x, y))
SRC = {n: SIZ.get(n) or TI[n] for n in set(SIZ) | set(TI)}
REPL = {'coin': [0], 'gem': [1], 'bolt': [2], 'heart': [3], 'smile': [5], 'star': [6], 'clock': [8], 'cal': [10], 'gear': [17], 'lock': [18], 'key': [19], 'ok': [20],
        'pin': [36], 'bag': [38], 'chat': [41], 'trophy': [54], 'house': [63, 64], 'shop': [68], 'note': [60], 'fish': [80], 'bucket': [85], 'car': [106],
        'paw': [113], 'basket': [120], 'camera': [124], 'bell': [14], 'music': [16], 'heart_broken': [154], 'seeds': [82]}
SRC['heart_broken'] = alpha_cut(ib, ab, PART['heart_broken'][:2] + (PART['heart_broken'][0] + PART['heart_broken'][2], PART['heart_broken'][1] + PART['heart_broken'][3]), pad=2)
for n, cells in REPL.items():
    for i in cells: put(i, SRC[n])
used = max(j['map'].values()) + 1; NEW = {'✉️': 'mail', '🍎': 'apple', '📖': 'book', '🪓': 'axe', '🥚': 'egg', '🍀': 'clover', '🍄': 'mushroom', '✂️': 'scissors', '🚿': 'water', '📬': 'mail'}
done = {}
for em, n in NEW.items():
    if em in j['map'] and n not in done: done[n] = j['map'][em]; put(done[n], SRC[n]); continue
    if n in done: j['map'][em] = done[n]; continue
    put(used, SRC[n]); j['map'][em] = used; done[n] = used; used += 1
j['rows'] = sheet.height // 64
sheet.save(W, 'WEBP', quality=90, alpha_quality=100, method=6); json.dump(j, open(J, 'w'), ensure_ascii=False, separators=(',', ':'))
print('ok', len(PART), 'parts; sprite', sheet.size, 'rows', j['rows'], 'new cells', done)
