#!/usr/bin/env python3
"""🛖 Pictures of the village on the water: drawn by Codex (docs/design/sea_prompts.md, sheets in tools/sheets/new/sv_*.png), made small here in the town's pixel size, 2 px = 1 game px.
-> public/assets/sea.webp + sea.json ({k: 2, s: {name: [x, y, w, h, foot]}}), public/assets/season/w/sea.webp = the same with snow; bld/sv_*.webp + atlas.json `furn` = the sea folk's pieces for a home, seen from four sides (_s side, _b back; the other side is mirrored); ms/sv_room.webp = the room of the shut house.
   python3 tools/sea_art.py [preview.png]      foot = how many px of the picture lie below the spot it stands on"""
import json, sys
import numpy as np
from PIL import Image
A = 'public/assets/'
def hard(im): a = np.array(im); a[..., 3] = np.where(a[..., 3] > 110, 255, 0); return Image.fromarray(a)
def new(w, h): return Image.new('RGBA', (w, h), (0, 0, 0, 0))
def put(im, p, x, y): im.alpha_composite(p, (int(x), int(y)))        # top left
def box(im): return im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
def clean(im):   # a cell without what is left of the pink ground, and without loose specks
    a = np.array(im); R, G, B = (a[..., i].astype(int) for i in range(3)); pink = (R > 170) & (R - G > 70) & (B - G > 15); a[pink & (edge(a[..., 3] < 40, 7))] = 0; im = Image.fromarray(a)   # what is left of the pink ground round a lantern
    from scipy.ndimage import label
    L, n = label(np.array(im)[..., 3] > 40); a = np.array(im); a[np.isin(L, np.flatnonzero(np.bincount(L.ravel()) < 60))] = 0; im = Image.fromarray(a)   # and loose specks
    return im
PAL = None
def drawn(sheet, c, r, cell, w=0, h=0, part=None, q=0):   # one cell (cw, ch) of a drawn sheet, w game px wide (or h high, or q times the sheet): 1 art pixel = 1 game pixel, the town's colours (skill pixel-art); the middle of the cell stays the middle. part = only these columns of it
    from pixel_set import learn, load_pal, reduce
    global PAL
    if PAL is None: PAL = np.unique(np.concatenate([load_pal('tools/palette.png'), learn([Image.open('tools/sheets/new/sv_homes0.png')], 14)]), axis=0)   # the town's colours have no old grey wood: that much more
    cw, ch = cell; im = Image.open(f'tools/sheets/new/{sheet}.png').convert('RGBA').crop((c * cw, r * ch, c * cw + cw, r * ch + ch)); im = clean(im)
    if part: im = im.crop((part[0], 0, part[1], ch)); im = im.crop(box(im)); cw = im.width; ch = im.height
    x0, y0, x1, y1 = box(im); q = q or (w / (x1 - x0) if w else h / (y1 - y0))
    m = max(cw // 2 - x0, x1 - cw // 2); return reduce(im.crop((cw // 2 - m, y0, cw // 2 + m, y1)), (round(m * 2 * q), round((y1 - y0) * q)), PAL, 2)
def edge(m, n):   # a mask, n px wider
    for _ in range(n): m = m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    return m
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
    return S
# 🏠 pieces for a player's home: key → its sheet, its row, how wide it stands in a room from the front (game px). Columns: front, right, back, left
HOME = {'meal': ('sv_gifts1', 0, 80), 'dry': ('sv_gifts1', 1, 90), 'pen': ('sv_gifts1', 2, 84), 'tide': ('sv_gifts2', 0, 58), 'shell': ('sv_gifts2', 1, 60), 'lamp': ('sv_gifts2', 2, 44), 'rack': ('sv_gifts3', 0, 78), 'wash': ('sv_gifts3', 1, 92),
    'pot': ('sv_gifts3', 2, 80), 'board': ('sv_gifts4', 0, 87), 'traps': ('sv_gifts4', 1, 64), 'basket': ('sv_gifts4', 2, 40), 'photo': ('sv_photo', 0, 48)}
def homes():   # cut like the pieces of the shop (tools/cut_furniture.py), or they do not look like one set (owner, 2 Jan): 3 px of the file = 1 game px, soft, in their own colours, never on the town's grid and palette; only the orange of the wood a little calmer
    R = {}
    for k, (sh, r, w) in HOME.items():
        src = Image.open(f'tools/sheets/new/{sh}.png').convert('RGBA')
        for c, s in enumerate(('', '_s', '_b')):
            im = clean(src.crop((c * 384, r * 384, c * 384 + 384, r * 384 + 384))); im = im.crop(box(im)); q = q if c else w * 3 / im.width
            h, sa, v = Image.fromarray(np.array(im)[..., :3]).convert('HSV').split(); H = np.array(h) * 1.41; g = np.array(sa); g = np.where((H > 14) & (H < 44), g * .88, g).astype('uint8'); o = Image.merge('HSV', (h, Image.fromarray(g), v)).convert('RGB'); o.putalpha(im.getchannel('A'))
            R[k + s] = o.resize((round(im.width * q), round(im.height * q)), Image.LANCZOS)
    return R
def small(c, n=48):   # the cowrie and the dried fish: a square, the thing as big as it can be
    im = drawn('sv_small', c, 0, (512, 512), h=n - 6); im = im.crop(im.getbbox()).resize((im.getbbox()[2] - im.getbbox()[0] >> 1, im.getbbox()[3] - im.getbbox()[1] >> 1), Image.NEAREST)
    o = new(n, n); put(o, im, (n - im.width) // 2, (n - im.height) // 2); a = np.array(o); rim = (a[..., 3] == 0) & edge(a[..., 3] > 0, 1); a[rim] = (59, 36, 22, 255); return Image.fromarray(a).resize((n * 2, n * 2), Image.NEAREST)   # with the dark line the things in the bag have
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
    t = open(A + 'atlas.json').read(); D = json.loads(t); G = homes(); G['rug'] = next(p[1] for p in P if p[0] == 'rug')
    for k, im in G.items(): im = im.crop(im.getbbox()); q = 144 / im.width if k == 'rug' else 1 / 3; im.save(A + f'bld/sv_{k}.webp', lossless=True); D['furn']['sv_' + k] = [round(im.width * q), round(im.height * q)]
    u = json.dumps(D, separators=(',', ':') if '": ' not in t[:200] else None, ensure_ascii=False)
    if u != t: open(A + 'atlas.json', 'w').write(u)
    small(0).save(A + 'bld/sv_cowrie.webp', lossless=True); small(1).save(A + 'items2/dryfish.webp', lossless=True)
    Image.open('tools/sheets/new/sv_room.png').convert('RGB').resize((960, 540), Image.LANCZOS).save(A + 'ms/sv_room.webp', quality=84, method=6)
    json.dump({'k': 2, 's': J}, open(A + 'sea.json', 'w'), separators=(',', ':')); print(len(J), 'pictures', W, H)
if __name__ == '__main__': main()
