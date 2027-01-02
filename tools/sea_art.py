#!/usr/bin/env python3
"""🛖 Pictures of the village on the water: drawn by Codex (docs/design/sea_prompts.md, sheets in tools/sheets/new/sv_*.png), made small here in the town's pixel size, 2 px = 1 game px.
Still put together by this file until their sheets come: the pieces for a home that turn (olds, sides, works, shell, photo) and the two small things (cowrie, dryfish).
-> public/assets/sea.webp + sea.json ({k: 2, s: {name: [x, y, w, h, foot]}}), public/assets/season/w/sea.webp = the same with snow.
   python3 tools/sea_art.py [preview.png]      foot = how many px of the picture lie below the spot it stands on"""
import colorsys, json, math, random, sys
import numpy as np
from PIL import Image, ImageDraw
A = 'public/assets/'
at = json.load(open(A + 'atlas.json'))['sprites']; AT = None
T = 96; OUT = (52, 32, 24, 255); random.seed(7)
W0, W1, W2, W3, W4 = (71, 43, 32, 255), (112, 69, 47, 255), (150, 94, 60, 255), (184, 122, 76, 255), (222, 164, 106, 255)   # wood, dark to light (same family as the decks: DK in seaview.js)
FO, FO2 = (233, 251, 246, 235), (233, 251, 246, 120)

def pic(n, w=None, h=None):
    global AT
    try: im = Image.open(f'{A}{n if "/" in n else "bld/" + n}.webp').convert('RGBA')
    except FileNotFoundError:
        AT = AT or Image.open(A + 'atlas.webp').convert('RGBA'); x, y, a, b = at[n][:4]; im = AT.crop((x, y, x + a, y + b))
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    return fit(im, w, h)
def fit(im, w=None, h=None):
    if w or h:
        w, h = w or round(im.width * h / im.height), h or round(im.height * w / im.width)
        im = im.resize((w, h), Image.LANCZOS if w < im.width else Image.NEAREST)
    return hard(im)
def hard(im): a = np.array(im); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); return Image.fromarray(a)
def new(w, h): return Image.new('RGBA', (w, h), (0, 0, 0, 0))
def put(im, p, x, y): im.alpha_composite(p, (int(x), int(y)))        # top left
def foot(im, p, cx, by): put(im, p, cx - p.width / 2, by - p.height)   # middle of its foot
def hsv(im, f):   # f(h, s, v arrays) -> h, s, v
    a = np.array(im).astype(float); r, g, b = a[..., 0] / 255, a[..., 1] / 255, a[..., 2] / 255; mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); d = mx - mn + 1e-9
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6; s = d / (mx + 1e-9); h, s, v = f(h, s, mx)
    h, s, v = h % 1, np.clip(s, 0, 1), np.clip(v, 0, 1); i = np.floor(h * 6).astype(int) % 6; f2 = h * 6 - np.floor(h * 6); p, q, t = v * (1 - s), v * (1 - f2 * s), v * (1 - (1 - f2) * s)
    a[..., 0] = np.choose(i, [v, q, p, p, t, v]) * 255; a[..., 1] = np.choose(i, [t, v, v, q, p, p]) * 255; a[..., 2] = np.choose(i, [p, p, t, v, v, q]) * 255
    return Image.fromarray(a.round().astype('uint8'))
def turn(im, lo, hi, to, sat=1, val=1, smin=.3, box=None):   # colours between two hues go to another one, light and shade stay
    def f(h, s, v):
        m = ((h >= lo) & (h <= hi) if lo <= hi else (h >= lo) | (h <= hi)) & (s > smin) & (v > .16)
        if box: yy, xx = np.mgrid[:h.shape[0], :h.shape[1]]; m &= (yy >= box[1] * h.shape[0]) & (yy < box[3] * h.shape[0]) & (xx >= box[0] * h.shape[1]) & (xx < box[2] * h.shape[1])
        return np.where(m, to, h), np.where(m, s * sat, s), np.where(m, v * val, v)
    return hsv(im, f)
def rect(d, x, y, w, h, c): d.rectangle((x, y, x + w - 1, y + h - 1), fill=c)
def post(d, x, y, h, w=14):   # a pole with light on its left side; standing in the water
    rect(d, x - w // 2 - 2, y, w + 4, h, OUT); rect(d, x - w // 2, y, w, h, W1); rect(d, x - w // 2 + 2, y, 3, h, W3); rect(d, x + w // 2 - 4, y, 4, h, W0)
    for i in range(y + 14, y + h - 12, 26): rect(d, x - w // 2, i, w, 2, W0)
def rope(d, pts, c=(214, 184, 130, 255), dk=(96, 66, 44, 255), w=3):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]): d.line((x0, y0 + 2, x1, y1 + 2), fill=dk, width=w + 1); d.line((x0, y0, x1, y1), fill=c, width=w)
def sag(x0, y0, x1, y1, s, n=14): return [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n + s * 4 * (i / n) * (1 - i / n)) for i in range(n + 1)]
def box(im): return im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
PAL = None
def drawn(sheet, c, r, cell, w=0, h=0, part=None):   # one cell (cw, ch) of a drawn sheet, w game px wide (or h high): 1 art pixel = 1 game pixel, the town's colours (skill pixel-art); the middle of the cell stays the middle. part = only these columns of it
    from pixel_set import learn, load_pal, reduce
    global PAL
    if PAL is None: PAL = np.unique(np.concatenate([load_pal('tools/palette.png'), learn([Image.open('tools/sheets/new/sv_homes0.png')], 14)]), axis=0)   # the town's colours have no old grey wood: that much more
    cw, ch = cell; im = Image.open(f'tools/sheets/new/{sheet}.png').convert('RGBA').crop((c * cw, r * ch, c * cw + cw, r * ch + ch))
    a = np.array(im); R, G, B = (a[..., i].astype(int) for i in range(3)); pink = (R > 170) & (R - G > 70) & (B - G > 15); a[pink & (edge(a[..., 3] < 40, 7))] = 0; im = Image.fromarray(a)   # what is left of the pink ground round a lantern
    from scipy.ndimage import label
    L, n = label(np.array(im)[..., 3] > 40); a = np.array(im); a[np.isin(L, np.flatnonzero(np.bincount(L.ravel()) < 60))] = 0; im = Image.fromarray(a)   # and loose specks
    if part: im = im.crop((part[0], 0, part[1], ch)); im = im.crop(box(im)); cw = im.width; ch = im.height
    x0, y0, x1, y1 = box(im); q = w / (x1 - x0) if w else h / (y1 - y0)
    m = max(cw // 2 - x0, x1 - cw // 2); return reduce(im.crop((cw // 2 - m, y0, cw // 2 + m, y1)), (round(m * 2 * q), round((y1 - y0) * q)), PAL, 2)
def edge(m, n):   # a mask, n px wider
    for _ in range(n): m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m
def dry(n=4, w=150, h=130, fish=('mackerel', 'bream', 'anchovy', 'cod')):   # a rack with fish hung up to dry
    im = new(w, h); d = ImageDraw.Draw(im)
    for x in (14, w - 14): d.line((x - 10, h - 4, x, 10), fill=OUT, width=12); d.line((x + 10, h - 4, x, 10), fill=OUT, width=12); d.line((x - 10, h - 6, x, 12), fill=W2, width=6); d.line((x + 10, h - 6, x, 12), fill=W1, width=6)
    for y in (16, 62): rect(d, 4, y - 5, w - 8, 11, OUT); rect(d, 6, y - 3, w - 12, 7, W3); rect(d, 6, y - 3, w - 12, 2, W4)
    for r, y in enumerate((20, 66)):
        for i in range(n):
            f = fit(Image.open(f'{A}fish/s/{fish[(i + r) % len(fish)]}.webp').convert('RGBA'), 40).rotate(-90, expand=True, resample=Image.NEAREST); f = turn(f, 0, 1, .09, .75, .95, 0); put(im, f, 26 + i * (w - 52) / n + (w - 52) / n / 2 - f.width / 2, y)
    return im
def flag(c): return c + (255,)

def build():
    S = {}
    # 🏠 homes (the owner's look B), the door in the middle of its cell. _0 = before the repair, the same size and place
    for k, c, r, w in (('home1', 0, 0, 280), ('home2', 1, 0, 265), ('home3', 0, 1, 230), ('shut', 1, 1, 280)):
        S[k] = (drawn('sv_homes', c, r, (768, 768), w), 0)
        if k != 'shut': S[k + '_0'] = (drawn('sv_homes0', c, r, (768, 768), w), 0)
    # 🛶 the boats: they lie a little under the spot they belong to
    for i in range(4): S[f'boat{i + 1}'] = (drawn('sv_boats', i % 2, i // 2, (768, 512), 206), 16)
    S['phaiboat'] = (drawn('sv_phaiboat', 0, 0, (1536, 1024), 158), 12)
    # 🏮 the village's own things, four in a row
    for sh, L in (('sv_things', (('tower', 0, 330), ('tower_0', 0, 330), ('board', 104, 0), ('lamp', 0, 92), ('broken', 62, 0), ('pen', 178, 0), ('pot', 92, 0), ('traps', 74, 0))),
                  ('sv_things2', (('rug', 200, 0), ('rack', 88, 0), ('wash', 132, 0), ('bench', 92, 0), ('pole', 0, 104), None, ('basket', 46, 0), ('jars', 84, 0)))):
        for i, e in enumerate(L):
            if e: S[e[0]] = (drawn(sh, i % 4, i // 4, (384, 512), e[1], e[2]), 2)
    for i, (a, b) in enumerate(((0, 139), (139, 246), (246, 384))): S[f'lan{i}'] = (drawn('sv_things2', 1, 1, (384, 512), 0, 30, part=(a, b)), 0)   # the lanterns on the strings (drawn swinging: seaview.js)
    a = np.array(S['pen'][0]); h, w = a.shape[:2]; a[int(h * .27):int(h * .72), int(w * .24):int(w * .77)] = 0; S['pen'] = (Image.fromarray(a), 0)   # its fish swim by themselves (svNets)
    S['shell'] = (shell(), 2)
    return S
def olds():   # the pieces for a home that turn: still these, until their sheets with four sides come (sv_gifts)
    S = {'rack': dry()}
    im = new(330, 150); d = ImageDraw.Draw(im)   # washing on a line
    for x in (14, 316): post(d, x, 10, 136, 10)
    P = sag(14, 24, 316, 24, 10); rope(d, P)
    for i, (x, c, w, h) in enumerate(((40, (240, 232, 210), 46, 54), (98, (84, 176, 178), 40, 66), (150, (238, 168, 92), 54, 50), (216, (222, 104, 100), 38, 60), (264, (250, 222, 132), 36, 46))):
        rect(d, x - 2, 30, w + 4, h + 4, OUT); rect(d, x, 32, w, h, flag(c)); rect(d, x, 32, 5, h, flag(tuple(min(255, int(q * 1.12)) for q in c))); rect(d, x + w - 7, 32, 7, h, flag(tuple(int(q * .8) for q in c))); rect(d, x, 32 + h - 10, w, 3, flag(tuple(int(q * .72) for q in c)))
        for z in (x + 5, x + w - 10): rect(d, z, 24, 5, 14, W4)
    S['wash'] = im
    S['board'] = sign(); return S
def sign():   # the board of what the village lacks: thatch roof, blank papers
    im = new(190, 200); d = ImageDraw.Draw(im)
    for x in (30, 160): post(d, x, 60, 134, 14)
    rect(d, 16, 64, 158, 92, OUT); rect(d, 21, 69, 148, 82, W2); rect(d, 21, 69, 148, 5, W4)
    for y in (95, 122): rect(d, 21, y, 148, 2, W0)
    for x, y, w, h, c in ((32, 80, 40, 48, (250, 240, 214)), (80, 76, 34, 40, (255, 226, 150)), (122, 84, 38, 50, (250, 240, 214)), (82, 122, 34, 24, (190, 230, 222))):
        rect(d, x - 2, y - 2, w + 4, h + 4, W0); rect(d, x, y, w, h, flag(c)); rect(d, x + w // 2 - 3, y - 3, 6, 6, (214, 74, 66, 255))
        for i in range(y + 10, y + h - 6, 8): rect(d, x + 6, i, w - 12 - (i % 3) * 4, 2, (176, 146, 110, 255))
    t = pic('d_haystack'); t = t.crop((0, int(t.height * .52), t.width, t.height)); t = fit(t, 190, 62); put(im, t, 0, 12); rect(d, 34, 8, 122, 10, OUT); rect(d, 36, 10, 118, 6, W3); return im

def shell():   # the lamp of whoever helped: a great shell on a piece of driftwood, lit from inside
    im = new(120, 150); d = ImageDraw.Draw(im); d.ellipse((18, 122, 102, 146), fill=OUT); d.ellipse((22, 125, 98, 142), fill=(150, 108, 74, 255)); d.ellipse((28, 126, 92, 135), fill=(190, 146, 104, 255))
    for a, b in (((40, 132), (54, 96)), ((80, 132), (66, 96)), ((60, 134), (60, 92))): d.line((*a, *b), fill=OUT, width=15); d.line((*a, *b), fill=(214, 186, 150, 255), width=9)
    d.ellipse((8, 84, 112, 112), fill=OUT); d.ellipse((12, 87, 108, 108), fill=(226, 150, 120, 255)); d.ellipse((18, 88, 102, 102), fill=(255, 226, 196, 255))
    cx, cy, n = 60, 96, 9; pts = [(cx + math.cos(math.pi + i * math.pi / 60) * (50 + 3 * math.cos(i * math.pi * n / 30)), cy + math.sin(math.pi + i * math.pi / 60) * (80 + 4 * math.cos(i * math.pi * n / 30))) for i in range(61)]
    d.polygon(pts, fill=OUT); pts2 = [(cx + (x - cx) * .93, cy + (y - cy) * .95) for x, y in pts]; d.polygon(pts2, fill=(246, 172, 132, 255))
    for i in range(n): 
        a = math.pi + (i + .5) * math.pi / n; b = math.pi / n * .34; d.polygon([(cx, cy), (cx + math.cos(a - b) * 46, cy + math.sin(a - b) * 74), (cx + math.cos(a + b) * 46, cy + math.sin(a + b) * 74)], fill=(255, 214, 172, 255) if i % 2 else (255, 196, 158, 255))
    d.ellipse((44, 62, 76, 94), fill=(255, 190, 96, 255)); d.ellipse((47, 65, 73, 91), fill=(255, 236, 168, 255)); d.ellipse((52, 69, 64, 80), fill=(255, 253, 236, 255)); return im

def sides():   # the same piece seen from its end
    R = {}; im = new(74, 130); d = ImageDraw.Draw(im)   # rack: one pair of legs, the two bars end on, a fish in front of the others
    for x0, x1 in ((8, 37), (66, 37)): d.line((x0, 126, x1, 10), fill=OUT, width=12); d.line((x0, 124, x1, 12), fill=W2, width=6)
    for y, n in ((16, 'mackerel'), (62, 'bream')):
        for k in (-7, 5): f = fit(Image.open(f'{A}fish/s/{n}.webp').convert('RGBA'), 40).rotate(-90, expand=True, resample=Image.NEAREST); f = turn(f, 0, 1, .09, .75, .95 if k > 0 else .8, 0); f = f.resize((max(8, f.width * 2 // 3), f.height), Image.NEAREST); put(im, f, 37 + k - f.width / 2, y + 4)
        rect(d, 28, y - 7, 18, 14, OUT); rect(d, 30, y - 5, 14, 10, W3); rect(d, 33, y - 3, 8, 6, W4)
    R['rack'] = im
    im = new(70, 150); d = ImageDraw.Draw(im); post(d, 35, 10, 136, 10)   # washing: the near post, the cloths one behind the other
    for x, c, h in ((44, (222, 104, 100), 60), (36, (84, 176, 178), 66), (26, (240, 232, 210), 54)): rect(d, x - 11, 30, 16, h + 4, OUT); rect(d, x - 9, 32, 12, h, flag(c)); rect(d, x - 9, 32, 3, h, flag(tuple(min(255, int(q * 1.12)) for q in c))); rect(d, x - 9, 32 + h - 10, 12, 3, flag(tuple(int(q * .72) for q in c)))
    rect(d, 31, 14, 9, 12, W4); R['wash'] = im
    im = new(84, 200); d = ImageDraw.Draw(im); post(d, 42, 60, 134, 16); rect(d, 32, 66, 21, 88, OUT); rect(d, 35, 69, 15, 82, W2); rect(d, 35, 69, 4, 82, W4)
    t = pic('d_haystack'); t = t.crop((0, int(t.height * .52), t.width, t.height)); t = fit(t, 84, 62).resize((84, 62), Image.NEAREST); put(im, t, 0, 12); rect(d, 34, 8, 17, 10, OUT); rect(d, 36, 10, 13, 6, W3); R['board'] = im
    return R

def works():   # the four pieces that work for a home (part 3): a laid tray, a drying table, a tub of fish, what the tide brought
    R = {}; F = lambda n, h: fit(Image.open(f'{A}fish/s/{n}.webp').convert('RGBA'), h); dish = lambda n, w: pic(n, w)
    im = new(190, 130); d = ImageDraw.Draw(im)   # meal: a round tray on three feet
    for x in (34, 95, 156): rect(d, x - 9, 88, 18, 38, OUT); rect(d, x - 6, 88, 12, 35, W2); rect(d, x - 6, 88, 4, 35, W4)
    d.ellipse((4, 24, 186, 114), fill=OUT); d.ellipse((8, 34, 182, 110), fill=W1); d.ellipse((8, 26, 182, 102), fill=W3); d.ellipse((16, 31, 174, 96), fill=W4); d.ellipse((22, 35, 168, 92), fill=(206, 148, 92, 255))
    for n, w, x, y in (('dish/fish_congee', 58, 66, 12), ('it/tomyum', 54, 18, 34), ('it/grilled_fish', 56, 116, 34), ('it/fried_rice', 54, 68, 48)): put(im, dish(n, w), x, y)
    R['meal'] = im
    im = new(210, 140); d = ImageDraw.Draw(im)   # dry: a slanted table of bamboo, fish laid out in the sun
    for x in (22, 188): rect(d, x - 8, 60, 16, 76, OUT); rect(d, x - 5, 60, 10, 73, W2); rect(d, x - 5, 60, 3, 73, W4)
    d.polygon([(22, 10), (188, 10), (206, 96), (4, 96)], fill=OUT); d.polygon([(26, 14), (184, 14), (200, 88), (10, 88)], fill=(214, 176, 112, 255))
    for k in range(1, 9): y = 14 + k * 8.2; x = 16 * k / 9; d.line((26 - x, y, 184 + x, y), fill=(172, 128, 76, 255), width=2)
    for x in (62, 105, 148): d.line((x, 14, x + (x - 105) * .16, 88), fill=(150, 104, 62, 255), width=4)
    rect(d, 4, 88, 203, 12, OUT); rect(d, 7, 90, 197, 7, W3); rect(d, 7, 90, 197, 2, W4)
    for i, (n, x, y) in enumerate((('mackerel', 30, 15), ('bream', 83, 13), ('cod', 133, 15), ('bream', 20, 48), ('mackerel', 80, 50), ('cod', 138, 50))): f = turn(F(n, 44), 0, 1, .085, .8, .95, 0); put(im, f, x, y)
    R['dry'] = im
    im = new(190, 142); d = ImageDraw.Draw(im)   # pen: half a barrel of sea water, fish going round, a net on floats
    d.polygon([(6, 46), (184, 46), (168, 128), (22, 128)], fill=OUT); d.ellipse((22, 108, 168, 140), fill=OUT); d.polygon([(11, 48), (179, 48), (164, 126), (26, 126)], fill=W2); d.ellipse((26, 110, 164, 136), fill=W2)
    for i, x in enumerate(range(20, 176, 20)): c = 95; d.line((x, 56, c + (x - c) * .84, 132), fill=W1, width=3); d.line((x + 3, 56, c + (x + 3 - c) * .84, 130), fill=W3, width=3)
    for y in (82, 112): d.arc((10 + (y - 60) // 5, y - 26, 180 - (y - 60) // 5, y + 14), 8, 172, fill=OUT, width=11); d.arc((12 + (y - 60) // 5, y - 25, 178 - (y - 60) // 5, y + 12), 8, 172, fill=(150, 148, 150, 255), width=6)
    d.ellipse((4, 12, 186, 78), fill=OUT); d.ellipse((8, 15, 182, 74), fill=W4); d.ellipse((18, 21, 172, 70), fill=OUT); d.ellipse((21, 24, 169, 68), fill=(38, 128, 150, 255)); d.ellipse((30, 28, 160, 58), fill=(70, 170, 184, 255))
    for n, x, y, m in (('bream', 42, 26, 0), ('mackerel', 92, 24, 1), ('snapper', 84, 42, 0)): f = F(n, 24); put(im, f.transpose(Image.FLIP_LEFT_RIGHT) if m else f, x, y)
    for x, y, w in ((40, 50, 22), (118, 34, 26), (74, 30, 14)): rect(d, x, y, w, 2, (200, 240, 238, 255))
    for a in range(0, 360, 30): x, y = 95 + 84 * math.cos(math.radians(a)), 45 + 29 * math.sin(math.radians(a)); d.ellipse((x - 7, y - 6, x + 7, y + 6), fill=OUT); d.ellipse((x - 5, y - 4, x + 5, y + 4), fill=(226, 104, 84, 255) if a % 60 else (246, 239, 217, 255))
    R['pen'] = im
    im = new(150, 130); d = ImageDraw.Draw(im)   # tide: a wide basket with what the sea left in it
    for p, w, x, y in (('firewood', 74, 8, 8), ('d_shells', 70, 62, 14)): put(im, pic(p, w), x, y)
    d.rectangle((98, 2, 112, 20), fill=OUT); d.rectangle((94, 18, 116, 58), fill=OUT); d.rectangle((101, 8, 109, 20), fill=(146, 206, 190, 255)); d.rectangle((97, 21, 113, 58), fill=(112, 184, 170, 255)); d.rectangle((99, 23, 102, 52), fill=(214, 244, 234, 255)); d.rectangle((100, 0, 110, 6), fill=W3); d.rectangle((104, 30, 111, 50), fill=(246, 232, 196, 255))
    d.polygon([(4, 54), (146, 54), (128, 126), (22, 126)], fill=OUT); d.polygon([(9, 58), (141, 58), (124, 122), (26, 122)], fill=(206, 160, 100, 255))
    for k, y in enumerate(range(60, 120, 12)):
        for i, x in enumerate(range(12 + k * 3, 138 - k * 3, 12)): rect(d, x, y, 10, 10, (222, 180, 118, 255) if (i + k) % 2 else (172, 124, 74, 255))
    rect(d, 2, 50, 146, 11, OUT); rect(d, 5, 52, 140, 6, (236, 196, 134, 255))
    d.line([(20, 52), (14, 70), (22, 84), (15, 100)], fill=(38, 84, 62, 255), width=9, joint='curve'); d.line([(20, 52), (14, 70), (22, 84), (15, 100)], fill=(82, 158, 98, 255), width=4, joint='curve')
    R['tide'] = im
    return R

def dryfish(n):   # the thing in the bag: a fish dried in the sun, a twine round its tail
    im = Image.open(f'{A}fish/s/bream.webp').convert('RGBA'); im = im.crop(im.getbbox()); im = turn(fit(im, 86), 0, 1, .075, 1.5, .98, 0).rotate(28, expand=True, resample=Image.NEAREST); o = new(n, n); im = im.crop(im.getbbox()); im = im if max(im.size) <= n - 8 else im.resize([round(v * (n - 8) / max(im.size)) for v in im.size], Image.NEAREST); foot(o, im, n / 2, n / 2 + im.height / 2); al = np.array(o)[..., 3] > 110; big = al.copy()
    for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2), (1, 1), (-1, 1), (1, -1), (-1, -1)): big |= np.roll(al, (dy, dx), (0, 1))
    b = np.array(o); b[big & ~al] = OUT; b[~big] = 0; return Image.fromarray(b)

def cowrie():   # เบี้ย: what the sea folk count with
    im = new(48, 48); d = ImageDraw.Draw(im); d.ellipse((6, 3, 41, 45), fill=OUT); d.ellipse((8, 5, 39, 43), fill=(232, 196, 150, 255)); d.ellipse((9, 5, 35, 40), fill=(250, 232, 200, 255)); d.ellipse((12, 8, 24, 24), fill=(255, 250, 236, 255))
    for x, y in ((31, 14), (34, 22), (32, 31), (13, 31), (17, 37)): rect(d, x - 2, y - 2, 4, 4, (206, 150, 100, 255))
    d.ellipse((19, 9, 29, 40), fill=(150, 96, 70, 255)); d.ellipse((21, 11, 27, 38), fill=(92, 54, 44, 255))
    for y in range(13, 37, 4): rect(d, 19, y, 3, 2, (255, 244, 222, 255)); rect(d, 26, y, 3, 2, (255, 244, 222, 255))
    return im

def snow(im, deep=9):   # lies where the sky sees it: the upper edge of everything, never on the water's foam
    a = np.array(im); op = a[..., 3] > 200; h, w = op.shape; rnd = np.random.RandomState(3); wave = np.convolve(rnd.rand(w + 24), np.ones(12) / 12, 'same')[12:12 + w]
    gap = np.full(w, 99)
    for y in range(h):
        for x in range(w):
            if not op[y, x]: gap[x] += 1; continue
            if gap[x] >= 26 and y < h * .8:
                n = int(deep * (.5 + wave[x])); 
                if y and 0 < x < w - 1 and op[y - 1, x - 1] and op[y - 1, x + 1]: n = 0
                for i in range(n):
                    if y + i < h and op[y + i, x]: a[y + i, x, :3] = (250, 252, 255) if i < n - 3 else (196, 214, 236)
            gap[x] = 0
    return Image.fromarray(a)

def photo():   # the picture from the shut house: brown with age, in a driftwood frame that stands by itself
    im = new(120, 112); d = ImageDraw.Draw(im); d.polygon([(70, 30), (110, 106), (96, 106), (60, 40)], fill=OUT); d.polygon([(70, 36), (104, 103), (98, 103), (64, 42)], fill=W1)
    rect(d, 6, 8, 100, 96, OUT); rect(d, 9, 11, 94, 90, W3); rect(d, 9, 11, 94, 4, W4); rect(d, 9, 96, 94, 5, W1); rect(d, 17, 19, 78, 74, OUT); rect(d, 19, 21, 74, 70, (244, 226, 184, 255)); rect(d, 23, 25, 66, 30, (226, 188, 136, 255)); rect(d, 23, 55, 66, 10, (150, 140, 112, 255)); rect(d, 23, 65, 66, 18, (152, 104, 70, 255))
    for x, h, c in ((29, 26, (96, 66, 48)), (41, 24, (134, 92, 62)), (53, 27, (86, 60, 46)), (65, 25, (120, 84, 58)), (77, 18, (164, 122, 78))): rect(d, x - 1, 79 - h, 10, h, OUT); rect(d, x, 80 - h + 8, 8, h - 9, flag(c)); rect(d, x, 80 - h, 8, 8, (232, 188, 146, 255)); rect(d, x, 80 - h, 8, 3, (70, 46, 36, 255))
    for x, y in ((12, 14), (98, 14), (12, 94), (98, 94)): d.ellipse((x - 6, y - 6, x + 6, y + 6), fill=OUT); d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=(246, 196, 160, 255))
    return im
def main():
    S = build(); J, x, y, rowh, W = {}, 2, 2, 0, 1900; P = []
    for k, (im, f) in sorted(S.items(), key=lambda e: -e[1][0].height):
        b = im.getbbox(); b = (0, b[1], im.width, b[3]) if k[:4] in ('home', 'shut') else b; f -= im.height - b[3]; im = im.crop(b)
        if x + im.width > W: x = 2; y += rowh + 2; rowh = 0
        J[k] = [x, y, im.width, im.height, max(0, f)]; P.append((k, im, x, y)); x += im.width + 2; rowh = max(rowh, im.height)
    H = y + rowh + 2; flat = {'rug', 'lan0', 'lan1', 'lan2'}
    for out, sn in ((A + 'sea.webp', 0), (A + 'season/w/sea.webp', 1)):
        sh = new(W, H)
        for k, im, px, py in P: put(sh, im if not sn or k in flat else snow(im, 20 if k[:4] in ('home', 'shut') else 9), px, py)
        sh.save(out, quality=88, method=6, exact=False, alpha_quality=100)
        if not sn and len(sys.argv) > 1: bg = Image.new('RGBA', (W, H), (40, 112, 140, 255)); bg.alpha_composite(sh); bg.save(sys.argv[1])
        if sn and len(sys.argv) > 2: bg = Image.new('RGBA', (W, H), (40, 112, 140, 255)); bg.alpha_composite(sh); bg.save(sys.argv[2])
    # pieces for a player's home: own pictures, sizes in atlas.json `furn` (like the pieces of the shop). _s = seen from the side; those that look the same from all sides have one
    t = open(A + 'atlas.json').read(); D = json.loads(t); G = {p[0]: p[1] for p in P}; G.update(olds()); G.update({k + '_s': im for k, im in sides().items()}); G['cowrie'] = cowrie(); G.update(works()); G['photo'] = photo()
    for k, q in (('shell', .42), ('rack', .5), ('rack_s', .5), ('wash', .42), ('wash_s', .42), ('board', .46), ('board_s', .46), ('traps', 48), ('basket', 36), ('lamp', 44), ('pot', 80), ('rug', 144), ('meal', .46), ('dry', .46), ('pen', .5), ('tide', .46), ('photo', .46)):   # how big: a part of the picture, or so many px wide
        im = G[k].crop(G[k].getbbox()); q = q if q < 1 else q / im.width; im.save(A + f'bld/sv_{k}.webp', lossless=True); D['furn']['sv_' + k] = [round(im.width * q), round(im.height * q)]
    u = json.dumps(D, separators=(',', ':') if '": ' not in t[:200] else None, ensure_ascii=False)
    if u != t: open(A + 'atlas.json', 'w').write(u)
    G['cowrie'].save(A + 'bld/sv_cowrie.webp', lossless=True); dryfish(96).save(A + 'items2/dryfish.webp', lossless=True)
    json.dump({'k': 2, 's': J}, open(A + 'sea.json', 'w'), separators=(',', ':')); print(len(J), 'pictures', W, H)
if __name__ == '__main__': main()
