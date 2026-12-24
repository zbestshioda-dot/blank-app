"""Cut the seven season sheets (tools/sheets/season/, prompts 1-7 of docs/design/season_family_prompts.md) into the pictures public/season.js shows:
    python3 tools/cut_season.py              -> public/assets/season/<look>/<name>.webp + icons.webp   (then bump SEA_V in public/season.js)
    python3 tools/cut_season.py maps         (the map pictures again, after the town's own changed)
    python3 tools/cut_season.py look DIR     (only a contact sheet in DIR)
Looks: h = hot season, r = rains, a = orange leaves, w = snow. A tree keeps the rectangle of the everyday picture it stands in for (assets/bld/<name>.webp,
120 px a square), so nothing on the map moves; trees and things that are new bring their own size (tiles wide, in SIZE). All with the town's edge.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import all_edge as E
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BLD = os.path.join(R, 'public/assets/bld'); OUT = os.path.join(R, 'public/assets/season'); SH = os.path.join(R, 'tools/sheets/season')
T, PX = 120, 5   # stored pixels a square, width of the edge
T1 = ['tree', 'tree2', 'tree3', 'tree4', 'tree_oak', 'tree_twin', 'tree_white', 'tree_pink']; T2 = ['tree_pink2', 'tree_cone', 'pine', 'pine2', 'palm', 'd_bamboo', 'bush', 'bush2']

def lift(name, hue):
    """sheet -> float RGBA, backdrop out and its colour taken back out of the rim"""
    im = np.asarray(Image.open(os.path.join(SH, name + '.jpg')).convert('RGB')).astype(float); r, g, b = (im[..., i] for i in range(3))
    mix = np.clip((np.minimum(r, b) - g if hue == 'm' else b - np.maximum(r, g)) / 255, 0, 1)
    gone = mix > (.2 if hue == 'm' else .09)   # (nothing on the blue sheet is blue: what shines between branches is backdrop too)
    near = nd.binary_dilation(gone, iterations=5) & ~gone; m = np.where(near, np.clip(mix, 0, .9), 0)[..., None]; bg = np.array((255, 0, 254) if hue == 'm' else (0, 0, 254), float)
    rgb = np.clip((im - bg * m) / (1 - m), 0, 255); return np.dstack([rgb, np.where(gone, 0, 255.)])

def cell(px, cols, rows, i, whole=False):
    """what stands in cell i: the biggest piece and what is nearly as big (whole: every crumb too, for petals and loose leaves)"""
    H, W, _ = px.shape; r, c = divmod(i, cols); p = px[r * H // rows:(r + 1) * H // rows, c * W // cols:(c + 1) * W // cols].copy()
    lab, n = nd.label(p[..., 3] > 0, np.ones((3, 3))); sz = nd.sum(np.ones(lab.shape), lab, range(n + 1)); sz[0] = 0; p[~(sz[lab] > (60 if whole else sz.max() * .02))] = 0
    ys, xs = np.nonzero(p[..., 3]); return p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def shrink(p, w, h):
    k = p[..., 3:] / 255; q = np.dstack([p[..., :3] * k, p[..., 3]]).astype(np.float32); q = np.dstack([np.asarray(Image.fromarray(q[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)])
    return np.dstack([np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3), 0, 255), np.where(q[..., 3] > 118, 255, 0)]).astype(np.uint8)

def tree(p, name, px=PX):
    """onto the everyday tree's own rectangle: foot, height and width as before"""
    old = np.asarray(Image.open(os.path.join(BLD, name + '.webp')).convert('RGBA')); ys, xs = np.nonzero(old[..., 3] > 110); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    k = (p.shape[1] / p.shape[0]) / ((x1 - x0) / (y1 - y0)); print(f'{name}: shape {k:.3f} of the old one') if abs(k - 1) > .03 else None
    o = np.zeros_like(old); o[y0:y1, x0:x1] = shrink(p, x1 - x0, y1 - y0); return Image.fromarray(E.edge(o, px))

def own(p, tiles, line=True):
    w = round(tiles * T); q = shrink(p, w, round(p.shape[0] * w / p.shape[1])); return Image.fromarray(E.edge(q, PX) if line == 1 else E.wire(q, PX) if line == 2 else q)

def lush(name):
    """the rains: the everyday tree, its greens deeper and fresher (flowers, bark and the edge stay)"""
    a = np.asarray(Image.open(os.path.join(BLD, name + '.webp')).convert('RGBA')).astype(float); r, g, b = (a[..., i] for i in range(3)); hi, lo = a[..., :3].max(-1), a[..., :3].min(-1)
    green = np.clip((g - np.maximum(r * .93, b)) / 22, 0, 1) * (hi - lo > 14); L = a[..., :3] @ (.3, .59, .11); ramp = np.dstack([np.interp(L, (20, 70, 110, 160, 220), c) for c in ((12, 34, 78, 140, 205), (42, 96, 146, 194, 232), (28, 50, 68, 98, 150))])
    a[..., :3] = a[..., :3] * (1 - .6 * green[..., None]) + ramp * .6 * green[..., None]; return Image.fromarray(a.clip(0, 255).astype(np.uint8))

THINGS = [('puddle', 1.7, 0), ('puddle2', 1.1, 0), ('shroom', .75, 1), ('fern', 1.35, 0), ('heap', 1.5, 1), ('leaves', 1.6, 0), ('drygrass', 1.15, 0), ('log', 1.3, 1), ('snowman', 1.1, 1), ('drift', 1.7, 0), ('drift2', 1.6, 0), ('rock', 1.25, 1)]   # name, tiles wide, edge
SUMMER = [('pinktree', 2.65, 1), ('goldtree', 2.75, 1), ('flametree', 3.2, 1)]   # stand in for some of the green ones (SEA_ALT in public/season.js)

RAMP = {'h': ((108, 126, 50), (164, 178, 84), (206, 212, 128)), 'r': ((48, 96, 50), (98, 150, 78), (148, 192, 108)), 'a': ((122, 108, 48), (178, 163, 82), (212, 200, 124)), 'w': ((186, 198, 222), (224, 232, 246), (248, 251, 255))}   # = SEA_RAMP in public/season.js
def maps():
    """the painted map pictures (mini-map, big map) in the colours of each look: again after a new town picture"""
    M = os.path.join(R, 'public/assets/maps')
    for n in ('town', 'housing', 'temple'):
        a = np.asarray(Image.open(os.path.join(M, n + '.webp')).convert('RGB')).astype(float); r, g, b = (a[..., i] for i in range(3)); L = a @ (.3, .59, .11); green = np.clip((g - np.maximum(r - 6, b + 10)) / 8, 0, 1)[..., None]
        for k, q in RAMP.items(): p = np.dstack([np.interp(L, (24, 60, 120, 170, 240), (q[0][i] * .72, q[0][i], q[1][i], q[2][i], min(255, q[2][i] * 1.1))) for i in range(3)]); Image.fromarray((a * (1 - green) + p * green).clip(0, 255).astype(np.uint8)).save(os.path.join(M, f'{n}_{k}.webp'), 'WEBP', quality=82, method=6)
def main(look=None):
    P = {}   # 'w/tree' -> picture
    for f, names in (('trees1', T1), ('trees2', T2)):
        for k, s in (('w', 'winter_'), ('a', 'autumn_')):
            px = lift(s + f, 'm')
            for i, n in enumerate(names): P[f'{k}/{n}'] = tree(cell(px, 4, 2, i), n)
    for n in T1 + T2: P.update({'r/' + n: lush(n)} if n != 'd_bamboo' else {})
    px = lift('summer_trees', 'b')
    for i, (n, w, e) in enumerate(SUMMER): P['h/' + n] = own(cell(px, 4, 2, i), w, e)
    for i, n in ((3, 'tree_white'), (4, 'tree2'), (5, 'tree_pink'), (5, 'tree_pink2')): P['h/' + n] = tree(cell(px, 4, 2, i), n)
    for i, n in ((6, 'petals'), (7, 'petals2')): P['h/' + n] = own(cell(px, 4, 2, i, True), 2.3, 0)
    px = lift('season_things', 'm')
    for i, (n, w, e) in enumerate(THINGS): P['rrrraaaawwww'[i] + '/' + n] = own(cell(px, 4, 3, i, True), w, e)
    px = lift('season_icons', 'm'); C = 96; strip = Image.new('RGBA', (4 * C, C))
    for i in range(4):
        p = cell(px, 2, 2, i); k = (C - 4) / max(p.shape[:2]); q = Image.fromarray(shrink(p, round(p.shape[1] * k), round(p.shape[0] * k))); strip.paste(q, (i * C + (C - q.width) // 2, (C - q.height) // 2))
    if look:
        os.makedirs(look, exist_ok=True); cols = 8; per = [[(n, p) for n, p in P.items() if n[0] == k] for k in 'hraw']
        for k, L in zip('hraw', per):
            c = Image.new('RGBA', (cols * 360, -(-len(L) // cols) * 520), (150, 178, 98, 255) if k != 'w' else (226, 233, 246, 255))
            for i, (n, p) in enumerate(L): c.alpha_composite(p, (i % cols * 360 + max(0, (360 - p.width) // 2), i // cols * 520 + 510 - p.height))
            c.convert('RGB').save(os.path.join(look, f'sea_{k}.png'))
        strip.save(os.path.join(look, 'sea_icons.png')); return
    for n, p in P.items():
        f = os.path.join(OUT, n + '.webp'); os.makedirs(os.path.dirname(f), exist_ok=True); p.save(f, 'WEBP', quality=90, method=6)
    strip.save(os.path.join(OUT, 'icons.webp'), 'WEBP', quality=92, method=6)
    print(len(P), 'pictures', sum(os.path.getsize(os.path.join(OUT, n + '.webp')) for n in P) // 1024, 'KB')
if __name__ == '__main__': maps() if sys.argv[1:] == ['maps'] else main(sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == 'look' else None)
