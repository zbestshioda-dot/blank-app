"""✏️ the outline of everything that stands in the world, thin and in keeping with the thing (user 24 Dec: "lines differ, most far too thick;
some need none, some only in part, like trees"). Takes the old dark-brown line of tools/all_edge.py off (what it covered is filled from the
picture beside it, so nothing shrinks) and draws a new one, 1 px at 48 px a tile, on every picture alike:
    things      a dark shade of the thing's own colour, lighter where the light falls (top left), dark at the foot
    PLANT       no line on the lit side, only a soft shade under the leaves; the same for rocks, straw and other things of nature
    FLAT        rugs, ponds, puddles lie on the ground: no line at all
    python3 tools/fine_edge.py look DIR [regex]   (contact sheets before | after, nothing written)
    python3 tools/fine_edge.py                    (assets/bld/, the atlas + its half, the sheets in SHEETS; then bump AV, VEH_V and their ?v=)
Pictures that are done have no thick line left, so it can be run again after new art came in.
"""
import json, os, re, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
A = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'assets')
LINE = np.array((42, 29, 20.)); K3 = np.ones((3, 3), bool); LIM = 3.4   # how deep an old line can go (px at 48 px a tile)
PLANT = re.compile(r'^(tree|pine|palm|bush|hedge|flower|stump|rock$|hay|tuft|fish_|firewood|x_(tree|plant|flower|bouquets)|xg_tree|cl_plant|i_plant|cr_|l_|hb_|wt_bodhi|rp_hay|s_(rocks|island)|xt_?plant)'
                   r'|^o_(topiary|hedge|flower|rose|tulip|grass|potflower|potpalm|pottree|cactus|bowlpot|planter|lplanter|stonepot|cave|hangbasket)|^d_(hedge|planter|bamboo|topiary|haystack|corn|cabbage|dunegrass|driftwood|shells|coconut)|^tx_(rock|tree|big|bush|mush|thorn|log|shroom)|plant|bonsai|fern|cactus|monstera')
FLAT = re.compile(r'rug|_mat$|^(x_yoga|xf_ur|xt_cushion|pond$|tx_puddle|hy_puddle|rp_mud|v_plot|manhole|d_sandbox|campfire|s_(sail|boat|raft|buoy))|^w_ufo')
RAIL = re.compile(r'^(fence|rf_|gate_|v_(fence|side|wicket))')   # rails and pickets: always the thin way
VEH = re.compile(r'^(w_|v_(amb|blue|bus|pol|red|taxi|yel)|taxi|car_|x_(car|policecar)|foodtruck|icecream)')
SKIP = re.compile(r'^(g_|fl_|y_|ic_|ci_|ring_|fish_|mon_|an_|egg_|st_|py_|i_egg|x_neon|l_)')   # ground, icons, creatures: their own drawing

def fine(n, a, ppt):
    """a: RGBA array, ppt: its pixels a tile -> the same picture with the new line"""
    k = ppt / 48; P = 6; plant, flat = PLANT.search(n), FLAT.search(n); c0 = a[..., :3].astype(float); al = a[..., 3] > 110; brown = np.abs(c0 - LINE).sum(-1) < 75; dk = al & (c0 @ (.299, .587, .114) < 64)
    def joint(q): e, l = al[q], (brown | dk)[q]; return e.sum() > 5 and l[e].mean() < .6   # laid end to end (fences, walls): the picture runs on past its border, no line there
    J = [joint(np.s_[0]), joint(np.s_[-1]), joint(np.s_[:, 0]), joint(np.s_[:, -1])]; b = np.pad(a, ((P, P), (P, P), (0, 0)))
    if J[0]: b[:P] = b[P]
    if J[1]: b[-P:] = b[-P - 1]
    if J[2]: b[:, :P] = b[:, P:P + 1]
    if J[3]: b[:, -P:] = b[:, -P - 1:-P]
    m = b[..., 3] > 110; rgb = b[..., :3].astype(float); lum = rgb @ (.299, .587, .114); E = nd.distance_transform_edt
    pm = np.pad(m, 1, constant_values=False)
    for i, q in enumerate((np.s_[0], np.s_[-1], np.s_[:, 0], np.s_[:, -1])):
        if J[i]: pm[q] = True
    d = E(pm)[1:-1, 1:-1]; near = np.abs(rgb - LINE).sum(-1) < 75; lim = (2.7 if VEH.search(n) else LIM) * k; dark = m & (lum < 64)
    if plant: dark &= near | (rgb[..., 1] < rgb[..., 0] + 7)   # dark leaves are leaves
    ring = m & (d <= 1.5); body = m & ~dark
    if not ring.any() or (ring & dark).sum() < .25 * ring.sum() or not body.any(): return a
    line = dark & (d + E(~body) <= lim + 1) | m & near & (d <= 2.2 * k + .5)   # dark all the way from the outside to the first colour, or the town's own brown
    lab, c = nd.label(line, K3); out = np.unique(lab[ring & line]); line &= np.isin(lab, out[out > 0]); src = m & ~line
    if src.sum() < 12: return a
    ds = E(~src); nw = max(1, round(k)); o = rgb.copy(); far = ds > lim + 1   # nothing beside it: a wire, all line: it stays
    disk = lambda r: np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r + .3
    if plant: cut = line & ~far & (ds > .7 * k); keep = np.zeros_like(m)   # leaves and stones: the line just goes
    else:
        wide = nd.binary_dilation(nd.binary_opening(np.pad(src, 9, mode='edge'), disk(round(2.6 * k)))[9:-9, 9:-9], disk(round(2.6 * k)))   # solid parts; the rest is legs, rails, spokes: there the spare line goes and what is left stays dark, the thing isn't made fatter
        if RAIL.search(n): wide[:] = False
        keep = line & (~wide | far); cut = keep & ~far & (d <= k + .01) & (ds > nw + .4)
    fix = line & ~keep & ~cut; rim = src & nd.binary_dilation(fix, disk(max(1, round(k * .7)))); core = src & ~rim; core |= src & ~nd.binary_dilation(core, K3, iterations=round(3 * k)); fix |= rim & ~core
    if fix.any():
        i = E(~core, return_distances=False, return_indices=True); o[fix] = rgb[i[0][fix], i[1][fix]]
        s = .5 * k; w = nd.gaussian_filter(m.astype(float), s); soft = np.dstack([nd.gaussian_filter(np.where(m, o[..., j], 0), s) for j in range(3)]) / np.maximum(w, .01)[..., None]; o[fix] = soft[fix]
    m2 = m & ~cut
    if plant: lab, c = nd.label(m2, K3); m2 &= nd.sum(m2, lab, range(c + 1))[lab] > max(6 * k * k, .012 * m2.sum())   # crumbs
    else: lab, c = nd.label(far & line, K3); m2 &= ~(far & line & (nd.sum(far & line, lab, range(c + 1))[lab] < 45 * k * k))   # dots of the old line with nothing in them
    pm[1:-1, 1:-1] = m2; e = E(pm)[1:-1, 1:-1]; new = m2 & (e <= nw + .45) & ~(far & line) & nd.binary_dilation(line, disk(round(2 * k) if plant else 1))
    g = nd.gaussian_filter(pm.astype(float), 1.6 * k)[1:-1, 1:-1]; gy, gx = np.gradient(g); lit = (gx * .45 + gy * .9) / np.maximum(np.hypot(gx, gy), 1e-6)   # +1: this side faces the light (inside lies below / to the right)
    t = ((lit + 1) / 2)[..., None]; mag = (o[..., 0] > 140) & (o[..., 2] > 140) & (o[..., 1] < 45)
    if flat: pass
    elif plant: z = o * (1 - .45 * np.clip((.62 - t) / .5, 0, 1)); o[new] = z[new]
    else: z = o * (.24 + .26 * t); z = z * .72 + LINE * .28 * (1 - .3 * t); z[mag] = LINE; z[keep] = o[keep]; o[new] = z[new]
    b[..., :3] = o.clip(0, 255); b[m & ~m2] = 0; return b[P:-P, P:-P]

def look_job(q):
    n, a, ppt = q; return n, Image.fromarray(a), Image.fromarray(sheet(n, a) if n in SHEETS else fine(n, a, ppt)), ppt
def save_job(q):
    n, ppt = q; f = os.path.join(A, 'bld', n + '.webp'); im = Image.open(f).convert('RGBA'); a = np.asarray(im); e = fine(n, a, ppt)
    if e is a or np.array_equal(e, a): return 0
    Image.fromarray(e).save(f, 'WEBP', quality=90, method=5); return 1
# sheets of their own: file -> pixels a tile (gang_hq keeps its magenta flags: lossless)
SHEETS = {'gang_hq.webp': 96, 'stalls.webp': 96, 'watgate.webp': 96, 'football.webp': 48, 'rides.webp': 48, 'newyear.webp': 48, 'pier.webp': 72, 'fair.webp': 72, 'loykrathong.webp': 72, 'nightmarket_stall.webp': 48}
KEEP = {'coaster', 'fer_wheel', 'fer_stand', 'car_horse', 'light', 'goal', 'dugout', 'balloons', 'balloon', 'gifts_air', 'ripple', 'f_lights', 'lights', 'kr_water', 'skylantern'}   # lattice work and light: thin already
def sheet(f, a):   # piece by piece where the sheet has a list
    j = os.path.join(A, f[:-5] + '.json')
    if not os.path.exists(j): return fine('sheet', a, SHEETS[f])
    q = json.load(open(j)); q = q.get('sprites') or q.get('s') or q; a = a.copy()
    for n, v in q.items():
        if n not in KEEP and isinstance(v, list): x, y, w, h = map(int, v[:4]); a[y:y + h, x:x + w] = fine(n, a[y:y + h, x:x + w], SHEETS[f])
    return a
def sheet_job(f):
    a = np.asarray(Image.open(os.path.join(A, f)).convert('RGBA')); e = sheet(f, a); Image.fromarray(e).save(os.path.join(A, f), 'WEBP', **(dict(lossless=True, quality=100, method=6) if f == 'gang_hq.webp' else dict(quality=92, method=6))); return f
def main():
    J = json.load(open(os.path.join(A, 'atlas.json'))); S = J['sprites']; f = lambda n: os.path.join(A, 'bld', n + '.webp'); at = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
    ppt = {n: Image.open(f(n)).width / S[n][2] * 48 / 1 for n in S if not SKIP.match(n) and os.path.exists(f(n))}
    import subprocess; sc = json.loads(subprocess.run(['node', '-e', "const D=require('./server/data.js');const o={};for(const b of D.BUILDINGS)if(b.sc)o[b.sprite]=b.sc;console.log(JSON.stringify(o))"], cwd=os.path.join(A, '..', '..'), capture_output=True, text=True, check=True).stdout)
    for n in sc: ppt[n] = ppt.get(n, 48) / sc[n]   # the grown shops: counted at the size they are drawn
    with Pool(4) as p:
        if sys.argv[1:2] == ['look']:
            pat = re.compile(sys.argv[3] if len(sys.argv) > 3 else '.'); q = [(n, np.asarray(Image.open(f(n)).convert('RGBA')), k) for n, k in ppt.items() if pat.search(n)]
            q += [(n, np.asarray(Image.open(os.path.join(A, n)).convert('RGBA')), k) for n, k in SHEETS.items() if pat.search(n)]
            W, H = 1960, 1900; c = Image.new('RGB', (W, H), (150, 170, 112)); D = ImageDraw.Draw(c); x = y = rh = pg = 0
            for n, a, b, k in p.imap(look_job, q, 4):
                z = min(108 / k, 620 / a.width); a, b = (i.resize((max(1, round(i.width * z)), max(1, round(i.height * z))), Image.LANCZOS) for i in (a, b)); w = a.width * 2 + 14
                if x + w > W: x, y, rh = 0, y + rh + 14, 0
                if y + a.height + 14 > H: c.save(f'{sys.argv[2]}/fe{pg}.png'); pg += 1; c = Image.new('RGB', (W, H), (150, 170, 112)); D = ImageDraw.Draw(c); x = y = rh = 0
                c.paste(a, (x, y + 11), a); c.paste(b, (x + a.width + 4, y + 11), b); D.text((x, y), n, fill=(20, 20, 60)); x += w; rh = max(rh, a.height)
            c.save(f'{sys.argv[2]}/fe{pg}.png'); return print(len(q), 'pictures', pg + 1, 'pages')
        L = [n for n in S if not SKIP.match(n)]; crops = [(n, np.asarray(at.crop((S[n][0], S[n][1], S[n][0] + S[n][2], S[n][1] + S[n][3]))), 48) for n in L]
        shs = p.map_async(sheet_job, SHEETS, 1); one = p.map_async(save_job, ppt.items(), 8)
        for n, _, e, _ in p.imap(look_job, crops, 16): at.paste(e, tuple(S[n][:2]))
        half = at.resize((at.width // 2, (at.height + 1) // 2), Image.LANCZOS)
        r = [p.apply_async(at.save, (os.path.join(A, 'atlas.webp'), 'WEBP'), dict(quality=90, alpha_quality=90, method=5)), p.apply_async(half.save, (os.path.join(A, 'atlas_half.webp'), 'WEBP'), dict(quality=80, alpha_quality=80, method=5))]
        for i in r: i.get()
        print(sum(one.get()), 'pictures ·', shs.get())
if __name__ == '__main__': main()
