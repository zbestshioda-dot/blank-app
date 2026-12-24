"""Cut the season sheets (tools/sheets/season/, prompts 1-17 and 19-24 of docs/design/season_family_prompts.md) into the pictures public/season.js shows:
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
import all_edge as E, cut_town3 as C3
from cut_town4 import joined
from cut_town5 import seam
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); BLD = os.path.join(R, 'public/assets/bld'); OUT = os.path.join(R, 'public/assets/season'); SH = os.path.join(R, 'tools/sheets/season')
HH = 3016, 4952   # an empty place of atlas.webp: nothing is shown there until the haunted house's own file is in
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

# ---- ❄️ snow on the roofs (sheets snow_*.jpg): every picture lies on the rectangle of the everyday one, doors, signs and lamps stay where they are
SNOW = {'bld01': 'b_toolshop_f b_showroom_f b_school2_f b_bank2_f', 'bld02': 'b_market2_f b_hospital2_f b_tower_f b_flower2_f', 'bld03': 'b_police2_f b_fire2_f b_furnshop_f b_salon_f', 'bld04': 'b_library_f b_factory_f b_cafe2_f b_kitchen_f',
        'bld05': 'b_rider2_f b_fishstall_f b_mayorhome_f b_boutique_f', 'bld06': 'b_casino_f b_cs1_f b_cs2_f b_cs4_f', 'bld07': 'b_garage_f b_gas_f b_pet1_f b_pet2_f', 'bld08': 'b_gym1_f b_fortune_f b_bakery_f b_condo_f',
        'bld09': 'b_arcade_f b_bar_f b_playland_f b_clawbooth_f', 'bld10': 'b_photobooth_f - - watgate'}   # (its barn and stilt house stand on no map any more)
SLOT = json.load(open(os.path.join(R, 'public/assets/atlas.json')))['sprites']; A = os.path.join(R, 'public/assets')

def lift2(name):
    """the same for sheets with pink and purple things on them: only what hangs together with the backdrop goes, and holes that show pure backdrop"""
    im = np.asarray(Image.open(os.path.join(SH, name + '.jpg')).convert('RGB')).astype(float); mix = np.clip((np.minimum(im[..., 0], im[..., 2]) - im[..., 1]) / 254, 0, 1)
    lab, n = nd.label(mix > .3); size = nd.sum(np.ones(lab.shape), lab, range(n + 1)); bar = np.zeros(mix.shape); bar[:1024, 1024:] = .6; pure = nd.maximum(mix * (1 + bar), lab, range(n + 1)); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); ok = (pure > (.92 if name.endswith('09') else .55)) & (size > 5)   # (09: balls and neon that really are pink, not in the bar's corner)
    ok[rim] = True; ok[0] = False; gone = ok[lab]
    near = nd.binary_dilation(gone, iterations=5) & ~gone; m = np.where(near, np.clip(mix, 0, .9), 0)[..., None]; rgb = np.clip((im - np.array((255, 0, 254.)) * m) / (1 - m), 0, 255); return np.dstack([rgb, np.where(gone, 0, 255.)])

def onto(p, size, grow=1, line=1, k=1):
    """p onto a rectangle of this size (grow: more pixels than the old file had), the town's edge as wide as 2 px at 48 a tile"""
    w, h = round(size[0] * grow), round(size[1] * grow); q = shrink(p, w, h); px = max(2, round(2 * k * grow)); return Image.fromarray(E.edge(q, px) if line == 1 else E.wire(q, px) if line == 2 else q)

def like(p, name, line=1):
    """p in the place of the everyday picture: same file size, same empty margins (the fountain and the bin have wide ones)"""
    f = os.path.join(A, name + '.webp') if name == 'watgate' else os.path.join(BLD, name + '.webp'); t = Image.open(f).convert('RGBA'); o = t.size; s = SLOT[name][2] if name in SLOT else o[0]; k = o[0] / s
    g = max(1, 1.7 / k) if name != 'watgate' else 1; b = t.getchannel('A').point(lambda v: 255 * (v > 60)).getbbox()
    if (b[2] - b[0]) / o[0] > .97 and (b[3] - b[1]) / o[1] > .97: return onto(p, o, g, line, k)
    c = Image.new('RGBA', (round(o[0] * g), round(o[1] * g))); c.paste(onto(p, (b[2] - b[0], b[3] - b[1]), g, line, k), (round(b[0] * g), round(b[1] * g))); return c

def cap(t, p):
    """the everyday traffic light (its lamps sit where the game lights them) under the snow of the drawn one"""
    k = t.width / p.shape[1]; q = shrink(p, t.width, round(p.shape[0] * k)); lum = q[..., :3].astype(int).sum(-1); q[(lum < 480) | (q[..., 2] < q[..., 0])] = 0; q[round(t.height * .16):] = 0; t.paste(Image.fromarray(q), (0, 0), Image.fromarray(q)); return t

def wat():
    """the temple's own sheet (hall, sala, chedi, bell, shop) with the snow pictures in the same places"""
    import json
    at = json.load(open(os.path.join(A, 'temple.json')))['s']; t = Image.open(os.path.join(A, 'temple.webp')).convert('RGBA'); px = lift2('snow_wat')
    for i, n in enumerate(('bot', 'sala', 'chedi', 'bell', 'shop')): x, y, w, h = at[n]; t.paste(Image.fromarray(pink(shrink(cell(px, 3, 2, i), w, h))), (x, y))
    return t

def pink(p):
    """what is left of the backdrop between rails and cobwebs (only for pictures with nothing pink on them)"""
    v = p.astype(int); p[np.minimum(v[..., 0], v[..., 2]) - v[..., 1] > 30] = 0; return p

def haunt():
    """the haunted house: left half of its sheet = everyday (assets/bld/hh_house.webp, drawn on every screen: it is in `hd`), right half = in the snow (the same box)"""
    J = os.path.join(R, 'public/assets/atlas.json'); j = json.load(open(J)); W = 6.6; px = lift2('snow_haunt'); p = pink(cell(px, 2, 1, 0)); w = round(W * T); h = round(w * p.shape[0] / p.shape[1])
    Image.fromarray(E.edge(shrink(p, w, h), 4)).save(os.path.join(BLD, 'hh_house.webp'), 'WEBP', quality=90, method=6)
    j['sprites']['hh_house'] = [HH[0], HH[1], round(W * 48), round(h / T * 48)]; j['hd'] = sorted({*j['hd'], 'hh_house'}); json.dump(j, open(J, 'w'), separators=(',', ':'), ensure_ascii=False); SLOT.update(j['sprites'])
    return like(pink(cell(px, 2, 1, 1)), 'hh_house')

def snow():
    P = {}
    for s, ns in SNOW.items():
        px = lift2('snow_' + s)
        for i, n in enumerate(ns.split()): P.update({'w/' + n: like(cell(px, 2, 2, i, True), n)} if n != '-' else {})
    for s, a in (('house1', 1), ('house2', 6)):
        px = lift2('snow_' + s)
        for i in range(5): P[f'w/hu_{a + i}'] = like(cell(px, 3, 2, i, True), f'hu_{a + i}')
    C3.PX = 5   # (hd pieces: 120 px a tile)
    px = lift2('snow_temple'); c = lambda i, n=8: cell(px, 4, n // 4, i, True)
    p = c(0)[:, 2:-2]; at, d = seam(p, 396, 410); P['w/wt_wall'] = joined(p[:, at:at + d], 300, 205, 1)
    p = c(1); at, d = seam(p[60:240], 152, 162, 0); t = np.asarray(joined(p[60 + at:60 + at + d], 90, 120, 0)); P['w/wt_side'] = Image.fromarray(np.concatenate([t] * 6)); P['w/wt_side2'] = Image.fromarray(np.concatenate([t] * 2))
    for i, n in ((2, 'wt_post'), (3, 'wt_gate'), (4, 'wt_chedi'), (4, 'wt_ash'), (5, 'wt_naga'), (6, 'wt_bodhi'), (7, 'wt_bowls')): P['w/' + n] = like(c(i), n)
    P['w/wt_naga_l'] = P['w/wt_naga'].transpose(Image.FLIP_LEFT_RIGHT)
    P['w/hh_house'] = haunt(); P['w/temple'] = wat(); px = lift2('snow_villageset'); P['w/v_plot'] = like(c(0), 'v_plot', 0); g = c(1); h, w = g.shape[:2]; g[int(h * .5):, :int(w * .085)] = 0; g[int(h * .5):, int(w * .915):] = 0; xs = np.nonzero((g[..., 3] > 128).any(0))[0]; P['w/v_gate'] = like(g[:, xs[0]:xs[-1] + 1], 'v_gate')
    p = c(2); at, d = seam(p, 535, 556); P['w/fence_white'] = joined(p[:, at:at + d], 360, 152, 1)
    top = p[int(p.shape[0] * .16), :, 3] > 128; gap = np.where(top[:-1] & ~top[1:])[0][0]; end = gap + np.where(top[gap + 1:])[0][0] + 1; at = (gap + end) // 2; P['w/v_fence'] = joined(p[:, at:at + round(d * 5 / 8)], 225, 152, 1)
    p = c(3)[34:260]; at, d = seam(p, 160, 172, 0); P['w/v_side'] = joined(np.concatenate([p[at:at + d]] * 7), 23, 840, 0)
    for i, n, l in ((4, 'v_wicket', 1), (5, 'o_mailbox', 1), (6, 'v_booth', 1), (7, 'v_clothes', 2)): P['w/' + n] = like(c(i), n, l)
    px = lift2('snow_street')
    for i, n in ((4, 'o_lamp'), (5, 'o_lampball'), (6, 'o_fountain'), (7, 'o_noticeboard'), (10, 'o_bin')): P['w/' + n] = like(c(i, 12), n)
    P['w/wall_stone'] = joined(c(9, 12), 688, 120, 1)
    J = json.load(open(os.path.join(A, 'benches.json')))['s']; b = Image.open(os.path.join(A, 'benches.webp')).convert('RGBA')
    for i, n in enumerate('fblr'):
        x, y, w, h = J['bn_wood_' + n]; old = np.asarray(b.crop((x, y, x + w, y + h))); ys, xs = np.nonzero(old[..., 3] > 110); q = onto(c(i, 12), (xs.max() + 1 - xs.min(), ys.max() + 1 - ys.min())); b.paste((0, 0, 0, 0), (x, y, x + w, y + h)); b.paste(q, (x + int(xs.min()), y + int(ys.min())))
    P['w/benches'] = b; C3.PX = 2
    t = Image.open(os.path.join(A, 'props/traffic_light.webp')).convert('RGBA'); P['w/traffic_light'] = cap(t, c(11, 12)); return P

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
    P.update(snow())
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
    strip.save(os.path.join(OUT, 'icons.webp'), 'WEBP', quality=92, method=6); C3.hq('season/snow_gang.jpg', 'season/w/gang_hq.webp')
    print(len(P), 'pictures', sum(os.path.getsize(os.path.join(OUT, n + '.webp')) for n in P) // 1024, 'KB')
if __name__ == '__main__': maps() if sys.argv[1:] == ['maps'] else main(sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == 'look' else None)
