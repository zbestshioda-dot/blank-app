"""One edge for everything that stands in the world (user 22 Dec: "find the objects without an edge, make them all alike"):
the 2 px dark-brown line (42,29,20) at 48 px a tile that the buildings and street props already carry (tools/bld_edge.py,
tools/street_edge.py, tools/cut_town3.py) now also goes round the furniture, the room fittings, the gang decor, the trees, the
sea pieces, the rides and cars, and the older sheets of their own (SHEETS). The line is painted INSIDE the shape: nothing is resampled, no atlas slot moves, a piece's own
thin or purple rim is simply replaced. Parts under 7 px wide (legs, poles, stems) get 1 px, so they keep their colour; thin things (bikes,
ladders, lamps, small plants) that would lose a quarter of their colour get the line round the outside instead (wire()).
    python3 tools/all_edge.py look DIR   (contact sheets of the result, nothing written)
    python3 tools/all_edge.py            (add 'head' to start from the last commit's pictures; writes the atlas, the half atlas and assets/bld/<name>.webp; then bump AV in public/game.js)
    python3 tools/all_edge.py sheets     (the separate sheets, from the last commit; then bump their ?v=)
Pieces that already have the line are left alone, so it can be run again after new furniture comes in. It also cuts out old background
left inside a picture (HOLE) and turns the old wine-red shop furniture to warm wood (WARM). The run also puts the right
picture back into assets/bld/ (phones draw from there): the snow copies had taken the place of the furniture's side views (<name>_s).
"""
import io, json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'public', 'assets')
LINE, PX = (42, 29, 20), 2
K3 = np.ones((3, 3), bool)

# what is an object: furniture and fittings of every set, garden and gang decor, street props, trees and plants, cars and rides, sea pieces.
# Not: ground and lawn bits, floors, partition walls (they join), creatures and icons (they have their own drawing), neon
FAM = re.compile(r'^(x|x[a-z]|f|c|cs|cu|cl|cz|ad|br|bk|mh|gr|hf|hy|o|hb|l|tx|w|i|bench|hedge|fence|gate|palm|car|bin|py|gi\d\d|gg\d\d)(_|$)|^v_(bus|amb|blue|taxi|yellow|police|red)_|^s_(rocks|island|buoy|sail|boat|raft)$'
                 r'|^(barrel2?|crate(_apple)?|firewood|gnome2?|flowerbed2?|flowerbox|hay2?|stump|well|wheelbarrow|lamp[23]?|fountain|cart|cartstall|icecream|foodtruck|deckchair|parasol2?|campfire|tent|sack|ladder|tree[234]?(_\w+)?|bush2?|hu_\d+|pw_lamp|pw_mirror|y_sprk[12]'
                 r'|taxi|bench2|bollard|faucet|hose|hydrant|kiosk|menuboard|newsbox|noticeboard|phonebooth|postbox|rock|sign_walk|signpost|trafficlight|vending|busstop)$')
NOT = re.compile(r'^(l_(petals|leaves|daisy|clover|steps|pebbles)|hb_leaves|hy_puddle|tx_g\d|i_egg\d|xg_x|xh_lneo(_\w)?)$')
SEA = re.compile(r'^s_')         # white water at the foot: stays outside the line
BEAM = re.compile(r'^w_ufo_')    # a see-through light beam: no line round it

def lum(a): return a[..., 0] * .299 + a[..., 1] * .587 + a[..., 2] * .114

def has_edge(a):
    s = a[..., 3] > 110; r = s & ~ndimage.binary_erosion(s, K3)
    return r.any() and (np.abs(a[..., :3][r].astype(int) - LINE).sum(-1) < 60).mean() >= .8

def edge(a, px=PX, wrapx=False, wrapy=False, sea=False, beam=False, fill=8):
    """a: RGBA array -> the same picture with the town's line as its outermost pixels"""
    H, W = a.shape[:2]; p = 8; b = np.zeros((H + 2 * p, W + 2 * p, 4), np.uint8); b[p:-p, p:-p] = a
    if wrapx: b[:, :p] = b[:, W:W + p]; b[:, -p:] = b[:, p:2 * p]
    if wrapy: b[:p] = b[H:H + p]; b[-p:] = b[p:2 * p]
    solid = b[..., 3] > 110; k = (px / 2) ** 2; wash = np.zeros(solid.shape, bool)
    if beam: solid[p + H * 5 // 8:] &= b[p + H * 5 // 8:, :, 3] > 235
    if sea:   # bright grey-blue pixels reached from outside, in the lower half
        c = b[..., :3].astype(int); w = solid & (c.min(-1) > 150) & (c[..., 2] >= c[..., 0] - 4); w[:p + H // 2] = False
        lab, n = ndimage.label(w | ~solid, K3); wash = w & (lab == lab[0, 0]); solid &= ~wash; lab, n = ndimage.label(solid); size = ndimage.sum(np.ones(lab.shape), lab, range(n + 1)); wash |= solid & (size[lab] < 60); solid &= ~wash
    lab, n = ndimage.label(~solid); size = ndimage.sum(np.ones(lab.shape), lab, range(n + 1)); hole = ~solid & ~wash & (size[lab] <= fill * k)      # pinholes shut
    if hole.any(): i = ndimage.distance_transform_edt(~solid, return_distances=False, return_indices=True); b[hole] = (255, 206, 232, 255) if beam else b[i[0][hole], i[1][hole]]; b[hole, 3] = 255; solid |= hole   # (the saucer's pink lamps were cut out with the pink background)
    lab, n = ndimage.label(solid, K3); size = ndimage.sum(np.ones(lab.shape), lab, range(n + 1)); solid &= size[lab] > 5 * k; tiny = solid & (size[lab] <= 40 * k)   # specks off; sparkles and crumbs stay as they are
    fat = ndimage.binary_dilation(ndimage.binary_opening(solid, K3), K3); solid = np.where(fat, ndimage.median_filter(solid.astype(np.uint8), 3) > 0, solid) & (b[..., 3] > 0) & ~wash | tiny   # one-pixel bumps off
    soft = (b[..., 3] > 12) & ~solid; core = soft & ~ndimage.binary_dilation(solid, K3, iterations=2); lab, n = ndimage.label(core); size = ndimage.sum(np.ones(lab.shape), lab, range(n + 1)); core &= size[lab] > 40 * k
    keep = soft & ndimage.binary_dilation(core, K3, iterations=3) | wash   # see-through parts (a light beam, rotor blades) stay as they are
    L = lum(b.astype(float))
    for _ in range(2):   # its own dark rim is thicker than ours: down to ours
        d = ndimage.distance_transform_cdt(solid, 'chessboard'); third, body = d == px + 1, (d >= px + 3) & (d <= px + 5)
        if not third.any() or not body.any() or (L[third] < 62).mean() < .6 or np.median(L[body]) < 85: break   # (a dark thing is not a dark rim)
        solid &= ~((d == 1) & (L < 78) & ndimage.binary_dilation(d >= 5, K3, iterations=4))
    d = ndimage.distance_transform_cdt(solid, 'chessboard'); n = 2 * px + 3
    thick = ndimage.binary_dilation(ndimage.binary_opening(solid, np.ones((n, n), bool)), K3, iterations=2) & solid
    ring = solid & ((d <= max(1, px - 1)) | (d <= px) & thick) & ~tiny
    b[~solid & ~keep] = 0; b[ring] = (*LINE, 255); return b[p:-p, p:-p]

def wire(a, px=PX):
    """for thin things (bike frames, ladders, ropes): the line goes OUTSIDE, so the colour stays; the picture gives up a pixel on each side for it"""
    H, W = a.shape[:2]; g = px // 2; im = Image.fromarray(a).resize((W - 2 * g, H - 2 * g), Image.LANCZOS); b = np.zeros_like(a); b[g:H - g, g:W - g] = np.asarray(im)
    solid = b[..., 3] > 120; lab, n = ndimage.label(solid, K3); size = ndimage.sum(np.ones(lab.shape), lab, range(n + 1)); crumb = solid & (size[lab] <= 24 * (px / 2) ** 2); solid &= ~crumb
    out = ndimage.binary_dilation(solid, iterations=g) & ~solid; n = 2 * px + 3
    lab, m = ndimage.label(~solid & ~out); size = ndimage.sum(np.ones(lab.shape), lab, range(m + 1)); out |= ~solid & ~out & (size[lab] <= 2)
    d = ndimage.distance_transform_cdt(np.pad(solid, 1), 'chessboard')[1:-1, 1:-1]; thick = ndimage.binary_dilation(ndimage.binary_opening(np.pad(solid, n), np.ones((n, n), bool))[n:-n, n:-n], K3, iterations=2)
    b[~solid & ~crumb] = 0; b[solid, 3] = 255; b[out | solid & thick & (d <= px - g)] = (*LINE, 255); return b

def loss(a, e):   # how much of its colour the line inside ate
    lit = (a[..., 3] > 110) & (lum(a.astype(float)) > 70); return (lit & (np.abs(e[..., :3].astype(int) - LINE).sum(-1) < 4)).sum() / max(1, lit.sum())

WRAPX = {'fence_bamboo', 'fence_rope'}   # laid end to end: no line on the joints
INNER = {'xt_lamp', 's_buoy', 'tx_puddle', 'fence_bamboo', 'fence_rope'}   # (a woven lamp: the line outside would fill its gaps)
J = json.load(open(os.path.join(A, 'atlas.json')))['sprites']
def names(): return [n for n in J if FAM.match(n) and not NOT.match(n)]

SRC = A   # where the pictures are read from (`head`: from the last commit, to try other settings)
def sharp(n, at):
    """its own file in assets/bld/ (the big atlas lost detail each time it was saved): (picture, same picture as the atlas slot?)"""
    x, y, w, h = J[n][:4]; q = at[y:y + h, x:x + w]; f = os.path.join(SRC, 'bld', n + '.webp')
    if not os.path.exists(f): return None, True
    im = Image.open(f).convert('RGBA'); s = np.asarray(im if im.size == (w, h) else im.resize((w, h), Image.LANCZOS)); m = q[..., 3] > 200
    ok = n.startswith('b_') or n == 'o_fountain' or im.width > w * 1.5 or not m.any() or np.abs(s[..., :3].astype(int) - q[..., :3])[m].mean() < 18 and ((s[..., 3] > 110) != (q[..., 3] > 110)).mean() < .12   # (buildings, ridden vehicles: bigger than their atlas slot, always right)
    return (np.asarray(im) if im.size == (w, h) else None), ok

HOLE = {'x_iv': 0, 'x_cart2': .6}   # cream of the old sheet left between the tubes / under the basket (from this height down): cut out
def holes(n, s):
    if n not in HOLE: return s
    near = (np.abs(s[..., :3].astype(int) - (232, 217, 191)).max(-1) <= 16) & (s[..., 3] > 200); near[:int(len(s) * HOLE[n])] = 0
    lab, k = ndimage.label(near); size = ndimage.sum(near, lab, range(k + 1)); hit = near & (size[lab] >= 40)
    if not hit.any(): return s
    s = s.copy(); s[hit] = 0; return s

# old wine-red and purple wood in the shops: turned to the warm brown of the newer furniture (shape and shading stay)
WARM = set('f_bookshelf f_bookshelf_wide f_chair f_table_chairs f_desk f_bench f_bench_back f_bunk2 f_coffee f_shelf_c f_shelf_jars f_shelf_pots f_mirror f_pictures x_aquarium f_aquarium x_sideboard x_drawers f_drawer f_reception x_iron x_cot x_laundry f_floorlamp x_flamp x_pcdesk f_cabinet c_shelfred'.split())
def warm(n, s):
    if n not in WARM: return s
    h = np.asarray(Image.fromarray(s[..., :3]).convert('HSV')).astype(float).copy(); H, Q, V = h[..., 0], h[..., 1], h[..., 2]; lit = (s[..., 3] > 110) & (V > 46) & (Q > 28)
    if (lit & ((H > 195) | (H < 11))).sum() < .2 * max(1, lit.sum()): return s   # done before (a done piece keeps up to .16 at the rim)
    m = lit & ((H > 195) | (H < 17)); d = np.where(H > 195, H - 256, H); metal = lit & (H > 160) & (H <= 195) & (n in ('x_iron', 'x_cot', 'x_pcdesk'))
    h[..., 0] = np.where(m, 17 - 2.5 * np.clip((17 - d) / 46, 0, 1), H); h[..., 1] = np.where(m, np.clip(Q * .82, 0, 150), np.where(metal, Q * .3, Q)); h[..., 2] = np.where(m, np.clip(V * 1.03, 0, 255), V)
    o = s.copy(); o[..., :3] = np.asarray(Image.fromarray(h.astype(np.uint8), 'HSV').convert('RGB')); return o

def source(n, at):
    s, ok = sharp(n, at); x, y, w, h = J[n][:4]; return warm(n, holes(n, s if ok and s is not None else at[y:y + h, x:x + w]))

# these have the line, but has_edge can't tell (foam or a beam at the rim, very thin): take a name out when its picture is replaced
SURE = set('bench i_bike x_bell c_giftcards c_tap cz_chandelier br_dart w_ufo_s w_ufo_f w_ufo_b hy_lantern w_bicycle_s w_kei_b xg_scub_s s_island s_raft s_rocks s_buoy'.split())
def lined(n, s):
    if has_edge(s) or SRC == A and n in SURE: return s
    e = edge(s, wrapx=n in WRAPX, sea=bool(SEA.match(n)), beam=bool(BEAM.match(n)), fill=90 if BEAM.match(n) or n == 'tx_puddle' else 8)
    return wire(s) if loss(s, e) > .24 and n not in INNER else e

def look(out, pat='.', every=0):
    at = np.asarray(Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')); L = [n for n in (J if every else names()) if re.search(pat, n)]; x = y = rh = 0; pg = 0; W, H = 1960, 1900
    c = Image.new('RGB', (W, H), (166, 146, 118)); D = ImageDraw.Draw(c)
    def flush():
        nonlocal c, D, pg; c.save(os.path.join(out, f'edge_{pg}.png')); pg += 1; c = Image.new('RGB', (W, H), (166, 146, 118)); D = ImageDraw.Draw(c)
    for n in sorted(L, key=lambda n: (n.split('_')[0], -J[n][3])):
        s = source(n, at); im = Image.fromarray(lined(n, s)); w = max(im.width, 44) + 6
        if x + w > W: x, y, rh = 0, y + rh + 14, 0
        if y + im.height + 14 > H: flush(); x = y = rh = 0
        c.paste(im, (x, y + 11), im); D.text((x, y), n[:int(w / 5.6)], fill=(20, 20, 60)); x += w; rh = max(rh, im.height)
    flush(); print(len(L), 'pieces,', pg, 'pages')

def write():
    im = Image.open(os.path.join(SRC, 'atlas.webp')).convert('RGBA'); at = np.asarray(im).copy(); N = set(names()); new = back = fresh = 0; T = ThreadPoolExecutor(4); jobs = []
    for n in J:
        x, y, w, h = J[n][:4]; s, ok = sharp(n, at); q = s if ok and s is not None else at[y:y + h, x:x + w]; r = warm(n, holes(n, q)); p = lined(n, r) if n in N else r
        if p is not q or not ok: jobs.append(T.submit(Image.fromarray(p).save, os.path.join(A, 'bld', n + '.webp'), 'WEBP', quality=90, method=6)); new += p is not q; back += not ok
        if p is not q or s is not None and ok: im.paste(Image.fromarray(p), (x, y)); fresh += p is q   # the others get their sharp picture back too
    jobs += [T.submit(im.save, os.path.join(A, 'atlas.webp'), 'WEBP', quality=90, alpha_quality=90, method=6), T.submit(im.resize((im.width // 2, (im.height + 1) // 2), Image.LANCZOS).save, os.path.join(A, 'atlas_half.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)]
    for j in jobs: j.result()
    print(new, 'pieces got the line ·', back, 'single files held another picture ·', fresh, 'others sharpened')

# the sheets of their own: file -> (line width at that sheet's scale, its rects, names to leave)
def grid(w, h, n, m): return lambda W, H: {f'{r},{c}': (c * w, r * h, w, h) for r in range(m) for c in range(n)}
def rects(js): return lambda W, H: {k: v[:4] for k, v in (lambda j: j.get('sprites', j))(json.load(open(os.path.join(A, js)))).items()}
def whole(W, H): return {'': (0, 0, W, H)}
JOIN = {'pier.webp': {'head': 'y', 'deck': 'y', 'post': 'y', 'end': 'y', 'hdeck': 'x'}}   # pieces laid end to end
SHEETS = {'pier.webp': (3, rects('pier.json'), {'ripple'}), 'fair.webp': (3, rects('fair.json'), {'f_lights'}), 'loykrathong.webp': (3, rects('loykrathong.json'), {'lights', 'kr_water', 'skylantern'}), 'nightmarket_stall.webp': (2, whole, ()),
          'podium.webp': (3, rects('podium.json'), {'ped1', 'ped2', 'ped3', 'spark', 'sparkw'}), 'crops.webp': (2, grid(96, 112, 4, 10), {f'{r},{c}' for r in range(8) for c in range(4)}),   # (carrot + strawberry; the others have theirs)
         
          **{f'cem/{n}.webp': (3 if n in ('chedi', 'marigold') else 2, whole, ()) for n in 'chedi fence fence_broken marigold weeds lamp_off lamp_on skylamp c_lamp c_saisin n_jasmine n_moonshroom n_moonstone n_spiritpearl'.split()}}
def sheet(f, look=None):
    im = Image.open(io.BytesIO(subprocess.run(['git', 'show', f'HEAD:public/assets/{f}'], cwd=R, capture_output=True, check=True).stdout)).convert('RGBA'); a = np.asarray(im).copy(); px, rf, no = SHEETS[f]; n = 0
    for k, (x, y, w, h) in rf(*im.size).items():
        s = a[y:y + h, x:x + w].copy()
        if k in no or has_edge(s) or not (s[..., 3] > 110).any(): continue
        j = JOIN.get(f, {}).get(k); e = edge(s, px, wrapx=j == 'x', wrapy=j == 'y'); a[y:y + h, x:x + w] = wire(s, px) if not j and loss(s, e) > .24 else e; n += 1
    out = Image.fromarray(a)
    if look: return im, out, n
    out.save(os.path.join(A, f), 'WEBP', quality=90, method=6); print(f, n)

if __name__ == '__main__':
    if 'head' in sys.argv:
        import tarfile, tempfile; SRC = tempfile.mkdtemp(); tarfile.open(fileobj=io.BytesIO(subprocess.run(['git', 'archive', 'HEAD:public/assets', 'atlas.webp', 'bld'], cwd=R, capture_output=True, check=True).stdout)).extractall(SRC); sys.argv.remove('head')
    if sys.argv[1:2] == ['look']: look(*sys.argv[2:5])
    elif sys.argv[1:2] == ['sheets']:
        for f in SHEETS: sheet(f)
    elif not sys.argv[1:]: write()
