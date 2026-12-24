"""🪑 sharp furniture pictures: cuts the furniture and room fittings again from the big original sheets, 2.5x the atlas size, into public/assets/bld/<name>.webp
(the atlas has 48 px a square, screens draw up to 120: everything was blown up and looked broken, 24 Dec). Same idea as tools/sharp_vehicles.py.

    python3 tools/sharp_furniture.py [--look folder]      (then bump AV in public/game.js)
    python3 tools/sharp_furniture.py --garden      (the same for what stands outdoors: trees, fences, garden and park pieces)
    python3 tools/sharp_furniture.py --town        (homes, barns, stands and signs of the town; the shops themselves: tools/bld_edge.py sharp)

Each atlas sprite is compared with every piece of every sheet and takes the one that is the same picture; its colours are then fitted to the atlas
picture (warmer wood etc. stays) and it lands on the same spot of the same rectangle, so nothing in a room moves. A sprite without an original
(the sheets of some sets are gone) is the atlas picture enlarged with crisp edges. The names done go into atlas.json as `hd`: the game draws those from their own file on every screen, build_half_atlas.py leaves them alone.
"""
import glob, json, os, re, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
import all_edge as E

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SH = os.path.join(ROOT, 'tools', 'sheets'); A = os.path.join(ROOT, 'public', 'assets')
SCALE, N = 2.5, 32
SKIP = re.compile(r'^(g_|fl_|b_|y_|o_|w_|st_|tree|pine|palm|bush|hedge|fence|flower|pond$|well$|hay|stump|rock$|gnome)')   # ground, town and garden things
GARDEN = re.compile(r'^(tree|pine|palm|bush|hedge|fence|flower|gate_|pond$|well$|hay|stump|rock$|gnome|fountain|parasol|deckchair|campfire|wheelbarrow|lamp|bench|barrel2|cart|wall_stone|o_|d_|r[fp]_|h[by]_|wt_|tx_(rock|tree|bush|mush|thorn|log|shroom|sign|barrel|cart)$)')
TOWN = re.compile(r'^(hu_\d+|h_\w+_f|hh_house|rb_\w+|b_playland_f|b_photobooth_f|b_gym2_f|b_cs3_f|b_pavilion_f|b_stilthouse_f|tx_(gate|arch|big)|v_(gate|side|fence|booth|clothes|plot|wicket)|s_\w+|signpost|kiosk|postbox|foodtruck|icecream|menuboard|noticeboard|newsbox|phonebooth|busstop|tent|vending|sign_walk|i_shopsign|x_aboard|c_sign|cz_sign2|l_sign)$')
T_SHEETS = ['house_new*.jpg', 'house*.jpg', 'pixel_buildings_*.jpg', 'pixel_homes*.jpg', 'bld_*.jpg', 'ranch2.jpg', 'town_small.jpg', 'village*.jpg', 'toxic_*.jpg', 'sea_far.jpg', 'rides_small.jpg', 'haunt*.jpg', 'signs.jpg', 'props5_*.jpg', 'props6_*.jpg', 'props7_*.jpg', 'props_hud_*.jpg', 'outdoor_props.jpg', 'pixel_outdoor.jpg', 'street_rustic.jpg', 'street_bld/*.png']
JOINED = {'d_hedge_h': 'x', 'd_hedge_v': 'y', 'v_fence': 'x', 'v_side': 'y'}
G_SHEETS = ['trees_*.jpg', 'trees_cozy.png', '../art_src/trees2_sheet.png', '../art_src/plants2_sheet.png', 'street_bld/*.png', 'props5_*.jpg', 'props6_*.jpg', 'props7_*.jpg', 'props_hud_*.jpg', 'deco_*.jpg', 'outdoor_props.jpg',
            'pixel_outdoor.jpg', 'town_small.jpg', 'temple_new.jpg', 'toxic_*.jpg', 'ranch2.jpg', 'ranch_*.jpg', 'sport_beach.jpg', 'haunt_yard.jpg', 'haunt_funeral.jpg', 'signs.jpg', 'murals.jpg', 'street_rustic.jpg', 'lawn_flat.jpg']
def load(path):   # cut-out pictures stand on magenta, like the sheets
    im = Image.open(path)
    if im.mode != 'RGBA': return im.convert('RGB')
    if im.getchannel('A').getextrema()[0] > 200: return im.convert('RGB')
    b = Image.new('RGBA', (im.width + 40, im.height + 40), (255, 0, 255, 255)); b.alpha_composite(im, (20, 20)); return b.convert('RGB')
SHEETS = ['f4/*.jpg', 'furn_warm*.jpg', 'pixel_furn_*.jpg', 'pixel_office.jpg', 'pixel_walls.jpg', 'pixel_cstore_i.jpg', 'living_furn.jpg', '*_props.jpg', 'props5_*.jpg', 'props6_*.jpg', 'props7_*.jpg',
          'props_hud_*.jpg', 'furniture.jpg', 'items_decor.jpg', 'condo_*.jpg', 'deco_*.jpg', 'house_up*.jpg']

def bg_of(a): return np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)]), 0)
def clear(a, bg):   # background, and on the magenta sheets its darker magenta shadow under the legs too
    v = np.abs(a - bg).max(-1) < (22 if bg.min() > 170 else 46)   # (the cream sheets hold cream furniture)
    if bg[1] < 90 and min(bg[0], bg[2]) > 150: lo = np.minimum(a[..., 0], a[..., 2]); v |= (a[..., 1] < lo * .3) & (np.abs(a[..., 0] - a[..., 2]) < np.maximum(a[..., 0], a[..., 2]) * .28) & (lo > 60)
    return v
def thumb(rgb, al):   # colour x cover, cover
    im = Image.fromarray(np.dstack([rgb, al]).astype(np.uint8), 'RGBA').convert('RGBa').resize((N, N), Image.BOX); return np.asarray(im).astype(np.float32)

def pieces(path):
    a = np.asarray(load(path)).astype(np.int16); H, W = a.shape[:2]; bg = bg_of(a); void = clear(a, bg); fg = nd.binary_opening(~void, iterations=1); seen = set(); out = []
    def add(x0, y0, x1, y1, m):
        ys, xs = np.nonzero(m)
        if not len(ys): return
        b = (x0 + xs.min(), y0 + ys.min(), x0 + xs.max() + 1, y0 + ys.max() + 1); key = tuple(v // 6 for v in b)
        if key in seen or (b[2] - b[0]) * (b[3] - b[1]) < 1600 or b[2] - b[0] > W * .7 and 'street_bld' not in path: return
        seen.add(key); mm = m[b[1] - y0:b[3] - y0, b[0] - x0:b[2] - x0]; out.append((path, b, np.packbits(mm), mm.shape, thumb(a[b[1]:b[3], b[0]:b[2]], mm * 255), bg))
    for r in (0, 5, 14):   # touching parts, then parts further and further away from each other
        lab, n = nd.label(nd.binary_dilation(fg, iterations=r) if r else fg, np.ones((3, 3)))
        for i, s in enumerate(nd.find_objects(lab)):
            if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 1600: add(s[1].start, s[0].start, s[1].stop, s[0].stop, (lab[s] == i + 1) & fg[s])
    for rows, cols in ((4, 4), (3, 4), (2, 3), (3, 3)):
        for r in range(rows):
            for c in range(cols):
                y0, y1, x0, x1 = r * H // rows, (r + 1) * H // rows, c * W // cols, (c + 1) * W // cols; m = fg[y0:y1, x0:x1]
                lab, n = nd.label(m, np.ones((3, 3)));
                if not n: continue
                size = nd.sum(m, lab, range(n + 1)); rim = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])); big = size.max()
                keep = np.array([i > 0 and size[i] > 60 and not (i in rim and size[i] < big * .3) for i in range(n + 1)]); add(x0, y0, x1, y1, keep[lab])
    return out

def living():   # that sheet is packed tight: its boxes are written down in add_living_furn.py
    import add_living_furn as LF
    path = LF.SHEET; a = np.asarray(Image.open(path).convert('RGB')).astype(np.int16); bg = bg_of(a[:, -30:]); fg = ~clear(a, bg); out = {}
    for name, _, boxes in LF.ITEMS + LF.CRAFT:
        for v, b in zip(LF.VIEWS, boxes):
            x0, y0, x1, y1 = (round(q * 1.2) for q in b); m = fg[y0:y1, x0:x1]; lab, k = nd.label(nd.binary_closing(m, iterations=2)); m = m & (lab == 1 + int(np.argmax(nd.sum(np.ones(lab.shape), lab, range(1, k + 1))))); ys, xs = np.nonzero(m)
            x1, y1, x0, y0 = x0 + xs.max() + 1, y0 + ys.max() + 1, x0 + xs.min(), y0 + ys.min(); m = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; out[name + v] = (path, (x0, y0, x1, y1), np.packbits(m), m.shape, None, bg)
    return out
def fit(src, dst, w):   # colours of src → dst: 3x4 matrix, least squares, pulled a little towards "no change"
    X = np.c_[src, np.full(len(src), 255.)] * w[:, None]; Y = (dst - src) * w[:, None]; lam = np.diag([4e4, 4e4, 4e4, 4e4]) * max(1, len(src) / 400)
    return np.linalg.solve(X.T @ X + lam, X.T @ Y)

def pick(t, T, ar, r):
    best = []
    ok = np.nonzero(np.abs(np.log(ar / r)) < .13)[0]
    if not len(ok): return best
    for fl in (0, 1):
        C = T[ok][:, :, ::-1] if fl else T[ok]; cov = np.abs(C[..., 3] - t[..., 3]).mean((1, 2)); d0 = np.abs(C[..., :3] - t[..., :3]).mean((1, 2, 3)) + cov * .6
        for j in np.argsort(d0)[:12]:
            c = C[j]; m = (c[..., 3] > 250) & (t[..., 3] > 250)
            if m.sum() < 60: continue
            s, d = c[..., :3][m].astype(float), t[..., :3][m].astype(float); M = fit(s, d, np.ones(len(s))); q = s + np.c_[s, np.full(len(s), 255.)] @ M
            e = np.abs(q - d).mean() + cov[j] * .5 + np.abs(d0[j]) * .12
            best.append((float(e), int(ok[j]), fl))
    return sorted(best)[:6]

NO = set('pw_pillar cz_palm mh_podium hf_candle xd_crystal xl_plant cu_fridge f_fridge xk_fridge f_water xp_rug x_bell x_fan wt_ash rf_end o_hangbasket o_bench o_woodtable hb_young gnome d_seesaw o_potflower tx_gate d_hedge_v d_hedge_h pv_cream pv_pink pv_grey pv_blue'.split())   # their nearest pieces are other pictures
def choose(q): return pick(q[0], T, ar, q[1])
def make(q):   # the best few guesses, cut and looked at closely; none is the same picture → the atlas picture itself, enlarged with crisp edges
    n, wh, small, got = q; tried = []
    if n in LIVING and n not in ('xl_plant', 'xl_fern', 'xl_sofab'): r = cut_out(n, wh, small, LIVING[n], 0); return n, r[1], r[2], r[3], 'living'   # (those three were redrawn since)
    for e, i, fl in got:
        if e > LIMIT or n in NO: break
        r = cut_out(n, wh, small, POOL[i], fl); tried.append(r)
        if r[2] > .9: break
    r = max(tried, key=lambda r: r[2], default=None)
    if r and (r[2] > (.72 if r[3] < 21 or n[:2] in ('xf', 'xg', 'xh') else .86) or r[3] < 7 or r[4] < 5 and r[3] < 14): return n, r[1], r[2], r[3], os.path.basename(r[5])[:-4]
    return n, blow_up(small, n), 0, 0, 'enlarged'
def blow_up(a, n=''):
    H, W = a.shape[:2]; wh = (round(W * SCALE), round(H * SCALE)); v = np.asarray(Image.fromarray(a).convert('RGBa').resize(wh, Image.LANCZOS).convert('RGBA')).astype(float)
    c = v[..., :3]; c += (c - np.dstack([nd.gaussian_filter(c[..., i], 2) for i in range(3)])) * .9; v[..., 3] = np.where((v[..., 3] < 235) & (nd.maximum_filter(np.asarray(Image.fromarray(a[..., 3]).resize(wh)), 9) > 235), np.clip((v[..., 3] - 95) / 65, 0, 1) * 255, v[..., 3]); out = v.clip(0, 255).astype(np.uint8)
    if not E.has_edge(a) and n not in JOINED: return Image.fromarray(out)
    e, lost, _ = line(n, a, out, round(E.PX * SCALE)); return Image.fromarray(out if lost > .12 else e)
def line(n, small, out, px):   # the town's edge; pieces laid end to end (fences, hedges) have none on the joints
    side = lambda q: (q[:, 3] > 200).sum() > 5 and (np.abs(q[q[:, 3] > 200][:, :3].astype(int) - E.LINE).sum(-1) < 70).mean() < .6
    wx = n in E.WRAPX or JOINED.get(n) == 'x' or n[:5] in ('fence', 'wall_', 'hedge', 'rf_h') and side(small[:, 0]) and side(small[:, -1]); wy = JOINED.get(n) == 'y' and side(small[0]) and side(small[-1])
    e = E.edge(out, px, wrapx=wx, wrapy=wy); return e, E.loss(out, e), wx or wy
def cut_out(n, wh, small, piece, fl):
    (w, h), (path, b, bits, shp, _, bg), k = wh, piece, SCALE
    m = np.unpackbits(bits)[:shp[0] * shp[1]].reshape(shp).astype(bool); a = np.asarray(load(path).crop(b)).astype(float); near = nd.binary_dilation(m, iterations=2)
    al = small[..., 3]; ys, xs = np.nonzero(al > 110); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; bw, bh = round((x1 - x0) * k), round((y1 - y0) * k)
    dist = np.abs(a - bg).max(-1); cov = np.clip((dist - 12) / 24 if bg.min() > 170 else (dist - 30) / 60, 0, 1) * near * ~clear(a, bg)   # how much of each pixel is the thing itself
    inside = ~clear(a, bg) & ~nd.binary_dilation(~m, iterations=3); cov[inside & m] = 1
    rgb = np.clip((a - (1 - cov)[..., None] * bg) / np.maximum(cov, .25)[..., None], 0, 255)
    im = Image.fromarray(np.dstack([rgb, cov * 255]).astype(np.uint8), 'RGBA')
    if fl: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = im.convert('RGBa').resize((bw, bh), Image.LANCZOS).convert('RGBA'); v = np.asarray(im).astype(float).copy()
    ref = small[y0:y1, x0:x1]; low = np.asarray(im.convert('RGBa').resize((x1 - x0, y1 - y0), Image.BOX).convert('RGBA')).astype(float)
    core = nd.binary_erosion((ref[..., 3] > 240) & (low[..., 3] > 240), iterations=2, border_value=0)
    if core.sum() > 40: s = low[..., :3][core]; M = fit(s, ref[..., :3][core].astype(float), np.ones(len(s))); f = v[..., :3].reshape(-1, 3); v[..., :3] = (f + np.c_[f, np.full(len(f), 255.)] @ M).reshape(v[..., :3].shape).clip(0, 255)
    up = np.asarray(Image.fromarray(ref).convert('RGBa').resize((bw, bh), Image.BICUBIC).convert('RGBA')).astype(float)   # the background colour shows through glass: there the atlas picture stays
    solid = nd.binary_erosion(up[..., 3] > 200, iterations=round(3 * k)); g = solid & (v[..., 3] < 200); g = nd.binary_dilation(g, iterations=2) & solid
    v[g] = up[g]; v[g, 3] = 255; v[~nd.binary_dilation(up[..., 3] > 90, iterations=2)] = 0
    mag = lambda q: np.minimum(q[..., 0], q[..., 2]) - q[..., 1]; p = (mag(v) > mag(up) + 40) & (up[..., 3] > 60); v[p, :3] = up[p, :3]   # pink left on ropes and rims
    lo = np.asarray(Image.fromarray(v.astype(np.uint8)).convert('RGBa').resize((x1 - x0, y1 - y0), Image.BOX)).astype(float); L1, L2 = E.lum(lo), E.lum(ref.astype(float)); cc = nd.binary_erosion(ref[..., 3] > 240, iterations=3)   # the same picture? its drawing (light and dark, large flat areas aside) has to agree
    if cc.sum() < 30: cc = ref[..., 3] > 240
    h1, h2 = (nd.gaussian_filter(q, .7) - nd.gaussian_filter(q, 5) for q in (L1, L2)); h2 = h2[cc] - h2[cc].mean(); same = -1
    for dy, dx in np.ndindex(3, 3): q = np.roll(h1, (dy - 1, dx - 1), (0, 1))[cc]; q = q - q.mean(); same = max(same, (q @ h2) / np.sqrt((q @ q) * (h2 @ h2) + 1e-6))   # (a pixel to the side is fine)
    off = np.abs(lo[..., :3] - ref[..., :3])[cc].mean()
    out = np.zeros((round(h * k), round(w * k), 4), np.uint8); X, Y = min(round(x0 * k), out.shape[1] - bw), min(round(y0 * k), out.shape[0] - bh); out[Y:Y + bh, X:X + bw] = v.astype(np.uint8)
    if E.has_edge(small) or n in JOINED or n.startswith('fence'):
        px = round(E.PX * k); e, lost, joined = line(n, small, out, px)
        if lost > .24 and not joined: e = E.wire(out, px)
        out = e
    return n, Image.fromarray(out), float(same), float(off), float(h2.std()), path

def main():
    global SCALE
    if '--town' in sys.argv: SCALE = 2   # big pictures: 96 px a tile is what a screen shows
    J = json.load(open(os.path.join(A, 'atlas.json'))); S = J['sprites']; at = np.asarray(Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA'))
    names = json.loads(subprocess.check_output(['node', '-e', '''const d=require('./server/data.js'),s=new Set();for(const f of Object.values(d.FURNITURE))for(const n of [f.spr,...(f.rot||[])])s.add(n);
const go=v=>{if(typeof v==='string')s.add(v);else if(v&&typeof v==='object')Object.values(v).forEach(go)};go(d.ROOMS);for(const m of require('fs').readFileSync('public/interiors.js','utf8').match(/FURN_SPRITE = \\{[^}]*/)[0].matchAll(/'([a-z]\\w+)'/g))s.add(m[1]);console.log(JSON.stringify([...s].filter(Boolean)))'''], cwd=ROOT))
    names = sorted(n for n in names if n in S and not SKIP.match(n) and S[n][2] * S[n][3] >= 300)
    garden = '--garden' in sys.argv
    if garden: names = [n for n in S if GARDEN.match(n) and n not in J.get('hd', []) and S[n][2] * S[n][3] >= 300]
    town = '--town' in sys.argv
    if town: names = [n for n in S if TOWN.match(n) and n not in J.get('hd', []) and S[n][2] * S[n][3] >= 300]
    files = sorted({f for g in (T_SHEETS if town else G_SHEETS if garden else SHEETS) for f in glob.glob(os.path.join(SH, g))})
    if '--only' in sys.argv: only = sys.argv[sys.argv.index('--only') + 1].split(','); names = [n for n in names if n in only]
    with Pool(4) as P: pool = sum(P.map(pieces, files, chunksize=1), [])
    global T, ar, POOL, LIVING; POOL, LIVING = pool, living()
    T = np.stack([p[4] for p in pool]); ar = np.array([p[3][1] / p[3][0] for p in pool]); print(len(files), 'sheets', len(pool), 'pieces', len(names), 'sprites'); cut = []
    for n in names:
        x, y, w, h = S[n]; c = at[y:y + h, x:x + w]; ys, xs = np.nonzero(c[..., 3] > 110); q = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; cut.append((n, w, h, c, q))
    with Pool(4) as P: got = P.map(choose, [(thumb(q[..., :3], q[..., 3]), q.shape[1] / q.shape[0]) for *_, q in cut], chunksize=8)
    todo = [(n, (w, h), c, g) for (n, w, h, c, q), g in zip(cut, got)]
    with Pool(4) as P: made = P.map(make, todo, chunksize=4)
    old = [m[0] for m in made if m[4] == 'enlarged']; print('sharp:', len(made) - len(old), '· no original, enlarged:', len(old), *old)
    if '--look' in sys.argv:
        d = sys.argv[sys.argv.index('--look') + 1]; small = {q[0]: q[2] for q in todo}; made.sort(key=lambda q: q[2]); from PIL import ImageDraw
        for p in range(0, len(made), 80):
            s = Image.new('RGB', (2000, 1520), (205, 180, 140)); D = ImageDraw.Draw(s)
            for i, (n, im, same, off, src) in enumerate(made[p:p + 80]):
                X, Y = i % 10 * 200, i // 10 * 190; z = min(96 / im.width, 170 / im.height)
                for j, q in enumerate((Image.fromarray(small[n]), im)): q = q.resize((max(1, round(im.width * z)), max(1, round(im.height * z))), Image.LANCZOS); s.paste(q, (X + 2 + j * 98, Y + 14), q)
                D.text((X + 2, Y), f'{n} {same:.2f} {off:.0f} {src}', fill=(0, 0, 0))
            s.save(os.path.join(d, f'look{p // 80}.png'))
        if '--dry' in sys.argv: return
    from concurrent.futures import ThreadPoolExecutor
    def save(m): f = os.path.join(A, 'bld', m[0] + '.webp'); m[1].save(f, 'WEBP', quality=88, method=6, alpha_quality=100); return os.path.getsize(f)
    with ThreadPoolExecutor(4) as X: tot = sum(X.map(save, made))
    J['hd'] = sorted({*J.get('hd', []), *(n for n, *_ in made)}); json.dump(J, open(os.path.join(A, 'atlas.json'), 'w'), separators=(',', ':'), ensure_ascii=False); print(tot // 1024, 'KB')

LIMIT = float(os.environ.get('LIMIT', 90))
if __name__ == '__main__': main()
