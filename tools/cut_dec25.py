"""Cut the sheets of docs/design/prompts_25dec.md (tools/sheets/dec25/) into the pictures the game shows:
    python3 tools/cut_dec25.py          (then bump AV in public/game.js; new map pictures: tools/render_maps.py + cut_season.py maps)
    python3 tools/cut_dec25.py look DIR (only contact sheets in DIR)
Things on the map -> assets/bld/<name>.webp, 120 px a square, drawn on every screen from their own file: atlas.json only holds their size (`hd`, the empty
place HH of the atlas, as the haunted house) · the same under snow -> assets/season/w/<name>.webp (SEA_HAS in public/season.js) · dishes -> assets/dish/<id>.webp.
The portrait sheet goes through green_tachie.py + build_tachie.py like every other (its backdrop turned green first: `portrait`).
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cut_season as S
R, T, HH = S.R, S.T, S.HH; SRC = os.path.join(R, 'tools/sheets/dec25'); A = os.path.join(R, 'public/assets'); DISH = os.path.join(A, 'dish')
DISHES = {'dish1': 'mackerel_fry goong_tomyum squid_grill crab_rice kaengsom eel_grill salmon_steak tuna_yum tilapia_salt catfish_grill seabass_lime snapper_sauce',
          'dish2': 'grouper_soy octopus_grill ray_curry marlin_pepper trout_butter suai_herb sardine_tomato minnow_fry carp_soup homok silverbarb_sweet herring_grill',
          'dish3': 'moo_ping pork_garlic tomjued larb_moo green_curry beef_jerky pumpkin_egg palo corn_butter egg_yum durian_rice berry_pancake'}

def lift(name, cut=.3):
    """sheet -> float RGBA. Pink things may stand on it: only what hangs together with the backdrop goes (and clean holes); its light is taken out of the rim"""
    im = np.asarray(Image.open(os.path.join(SRC, name + '.jpg')).convert('RGB')).astype(float); mix = np.clip((np.minimum(im[..., 0], im[..., 2]) - im[..., 1]) / 254, 0, 1)
    lab, n = nd.label(mix > cut); size = nd.sum(np.ones(lab.shape), lab, range(n + 1)); pure = nd.maximum(mix, lab, range(n + 1)); ok = (pure > .8) & (size > 5); ok[0] = False; gone = ok[lab]
    near = nd.binary_dilation(gone, iterations=6) & ~gone; m = np.where(near, np.clip(mix, 0, .9), 0)[..., None]; rgb = np.clip((im - np.array((255, 0, 254.)) * m) / (1 - m), 0, 255)
    ex = np.where(near, np.maximum(0, np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1]), 0); rgb[..., 0] -= ex * .8; rgb[..., 2] -= ex * .8
    return np.dstack([rgb, np.where(gone, 0, 255.)])

def frames(px, cols, rows, idx, crumbs=8):
    """the cells idx cut to ONE box, so a loop stands still"""
    H, W = px.shape[0] // rows, px.shape[1] // cols; C = [px[i // cols * H:(i // cols + 1) * H, i % cols * W:(i % cols + 1) * W].copy() for i in idx]
    for p in C: lab, n = nd.label(p[..., 3] > 0, np.ones((3, 3))); z = nd.sum(np.ones(lab.shape), lab, range(n + 1)); z[0] = 0; p[~(z[lab] > crumbs)] = 0
    ys, xs = np.nonzero(sum(p[..., 3] for p in C)); return [p[ys.min():ys.max() + 1, xs.min():xs.max() + 1] for p in C]

def ragged(p, sides, deep=26, seed=5):
    """where the painted ground ends in a straight cut (sides: l r t b) it gets a broken rim, so it grows into the ground of the map"""
    h, w = p.shape[:2]; rng = np.random.default_rng(seed); wave = lambda n: np.interp(np.arange(n), np.arange(0, n + 14, 7), nd.gaussian_filter1d(rng.random(len(np.arange(0, n + 14, 7))), 1.1) * deep * 1.5 - deep * .2).clip(0)
    yy, xx = np.mgrid[:h, :w]; gone = np.zeros((h, w), bool)
    for s in sides: d = {'l': xx, 'r': w - 1 - xx, 't': yy, 'b': h - 1 - yy}[s]; k = wave(h if s in 'lr' else w); gone |= d < (k[:, None] if s in 'lr' else k[None])
    p[gone] = 0; return p

def size(p, tiles, line):
    w = round(tiles * T); q = S.shrink(p, w, round(p.shape[0] * w / p.shape[1])); return Image.fromarray(S.E.edge(q, 4) if line == 1 else S.E.wire(q, 4) if line == 2 else q)

def world():
    """name -> everyday picture, name -> snow picture"""
    P, W = {}, {}; put = lambda n, fr, tiles, line=1: P.update({n + (str(i) if len(fr) > 1 else ''): size(p, tiles, line) for i, p in enumerate(fr)})
    snow = lambda n, p, line=1: W.update({n: Image.fromarray(q) if line == 0 else Image.fromarray(S.E.edge(q, 4))}) if (q := S.shrink(p, *P[n].size)) is not None else None
    a, b = (frames(lift('toxgate'), 2, 1, [i])[0] for i in (0, 1)); put('tx_way', [ragged(a, 'lrb')], 5.2, 0); snow('tx_way', ragged(b, 'lrb'), 0)
    a, b = (frames(lift('tunnel'), 2, 1, [i])[0] for i in (0, 1)); put('o_tunnel', [ragged(a, 'lrtb')], 5.4, 0); snow('o_tunnel', ragged(b, 'lrtb'), 0)
    f = frames(lift('ferry'), 3, 2, range(6)); put('d_ferry', f[:3], 5.2); [snow(f'd_ferry{i}', f[3 + i]) for i in range(3)]
    put('rt_altar', frames(lift('altar'), 3, 2, range(6), 3), 5.6)
    px = lift('ritual'); one = lambda i: frames(px, 4, 3, i, 3)
    put('rt_fire', one([0, 1, 2]), 1.15); put('rt_broken', one([3]), 2.2); put('rt_rune', one([4, 5]), 1.7); put('rt_stand', one([6, 7]), 1.5); put('rt_candle', one([8, 9]), 1.35); put('rt_bell', one([10]), 2.0); put('rt_chest', one([11]), 2.0)
    px = lift('sweetshop'); a, b = (frames(px, 2, 1, [i], 60)[0] for i in (0, 1)); put('b_sweet_f', [a], 5.4); snow('b_sweet_f', b); return P, W

def dishes():
    o = {}
    for f, ids in DISHES.items():
        px = lift(f)
        for i, n in enumerate(ids.split()):
            p = frames(px, 4, 3, [i], 40)[0]; k = 124 / max(p.shape[:2]); q = np.dstack([p[..., :3] * p[..., 3:] / 255, p[..., 3]]); h, w = round(p.shape[0] * k), round(p.shape[1] * k)
            q = np.dstack([np.asarray(Image.fromarray(q[..., j].astype(np.float32)).resize((w, h), Image.LANCZOS)) for j in range(4)]).clip(0, 255); q[..., :3] = (q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3)).clip(0, 255)
            c = Image.new('RGBA', (128, 128)); c.paste(Image.fromarray(q.astype(np.uint8)), ((128 - w) // 2, (128 - h) // 2)); o[n] = c
    return o

def portrait(name, out):
    """the pink backdrop turned green, for green_tachie.py"""
    px = lift(name, .22); g = np.array((0, 255, 0.)); k = nd.gaussian_filter(px[..., 3:] / 255, (.8, .8, 0)); im = px[..., :3] * k + g * (1 - k); Image.fromarray(im.clip(0, 255).astype(np.uint8)).save(out, quality=96)

def sheet(P, cols, w, h, f, bg):
    c = Image.new('RGBA', (cols * w, -(-len(P) // cols) * h), bg)
    for i, p in enumerate(P.values()): q = p.copy(); q.thumbnail((w - 6, h - 6)); c.alpha_composite(q, (i % cols * w + 3, i // cols * h + 3))
    c.convert('RGB').save(f)

def main(look=None):
    P, W = world(); F = dishes()
    if look: sheet({**P, **{'w' + k: v for k, v in W.items()}}, 7, 280, 300, look + '/d25_world.png', (134, 170, 92, 255)); sheet(F, 9, 134, 134, look + '/d25_dish.png', (250, 238, 214, 255)); return
    J = os.path.join(A, 'atlas.json'); j = json.load(open(J)); os.makedirs(DISH, exist_ok=True)
    for n, p in P.items(): p.save(os.path.join(S.BLD, n + '.webp'), 'WEBP', quality=90, method=6); j['sprites'][n] = [*HH, round(p.width / T * 48), round(p.height / T * 48)]
    for n, p in W.items(): p.save(os.path.join(S.OUT, 'w', n + '.webp'), 'WEBP', quality=90, method=6)
    for n, p in F.items(): p.save(os.path.join(DISH, n + '.webp'), 'WEBP', quality=88, method=6)
    j['hd'] = sorted({*j['hd'], *P}); json.dump(j, open(J, 'w'), separators=(',', ':'), ensure_ascii=False); print({n: [round(v / T, 2) for v in p.size] for n, p in P.items()}); print(' '.join(W))

if __name__ == '__main__': portrait(*sys.argv[2:]) if sys.argv[1:2] == ['portrait'] else main(sys.argv[2] if sys.argv[1:2] == ['look'] else None)
