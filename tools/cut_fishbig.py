"""Big pictures of every fish (public/assets/fish/<sprite>.webp) for the places that show ONE fish large: the share card and the catch pop-up.
The atlas only holds them 64 px wide (32 on phones): blown up they fell apart (user 22 Dec). Cut from the same drawings the atlas ones came from;
which drawing is which fish is found by comparing each one with its atlas sprite, so names can't be mixed up.
    python3 tools/cut_fishbig.py      (new fish: add its sheet to HAS; then bump the ?v= in fishBig, public/fishart.js, and run tools/cut_book.py)
"""
import json, os
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.optimize import linear_sum_assignment
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'public', 'assets'); SH = os.path.join(R, 'tools', 'sheets'); OUT = os.path.join(A, 'fish')
W = 400   # longest side
HAS = {'pixel_fish.jpg': 32, 'pixel_fish2.jpg': 47, 'pixel_fish3.jpg': 32, 'pixel_fish4.jpg': 25, 'pixel_fish5.jpg': 25, 'pixel_fish7.jpg': 25, 'pixel_fish_night.jpg': 8, 'pixel_fish_temple.jpg': 6,
       **{f'props6_{n}.jpg': 0 for n in range(12, 20)}}   # drawings on each sheet (0 = not counted: the 117 redrawn ones have labels under them, which look like no fish)

def pinkgap(p):
    """backdrop seen through a narrow gap, also where the outline's shadow darkened it: pure magenta hue. (Purple is bluer, pink has more green in it)"""
    lo, hi = np.minimum(p[..., 0], p[..., 2]), np.maximum(p[..., 0], p[..., 2]); return (lo - p[..., 1] > 118) & (lo > hi * .74) & (p[..., 1] < lo * .36)

def drawings(name):
    """every creature on a magenta sheet as clean RGBA. Only the backdrop goes (from the rim inwards, plus holes of the very same colour): pink and purple fish keep their colours"""
    im = np.asarray(Image.open(os.path.join(SH, name)).convert('RGB')).astype(float); bg = np.median(np.concatenate([im[:4].reshape(-1, 3), im[-4:].reshape(-1, 3)]), 0)
    d = np.sqrt(((im - bg) ** 2).sum(2)); lab, n = ndimage.label(d < 75); ids = np.arange(1, n + 1); md = ndimage.mean(d, lab, ids); sz = ndimage.sum(np.ones_like(d), lab, ids)
    rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); back = np.isin(lab, rim[rim > 0]) | np.isin(lab, ids[(md < 40) & (sz > 24)]) | pinkgap(im)
    mix = np.clip((np.minimum(im[..., 0], im[..., 2]) - im[..., 1]) / (min(bg[0], bg[2]) - bg[1]), 0, 1); near = ndimage.binary_dilation(back, iterations=5) & ~back
    gone = back | (mix > .62) | (near & (mix > .55) & ndimage.binary_dilation(back, iterations=2)); m = np.where(near & ~gone, np.clip((mix - .04) / .96, 0, .9), 0)
    rgb = np.clip((im - bg * m[..., None]) / (1 - m[..., None]), 0, 255); ex = np.where(near, np.maximum(0, np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] - 6), 0); rgb[..., 0] -= ex; rgb[..., 2] -= ex
    px = np.dstack([rgb, np.where(gone, 0, 255 * (1 - np.where(m > .3, m, 0)))]); solid = ndimage.binary_opening(px[..., 3] > 128, iterations=1)
    for glow, apart in ((9, 6), (9, 4), (9, 3), (9, 2), (.25, 3), (.25, 2), (.25, 1))[0 if HAS[name] else 2:]:   # loose bits belong to the creature next to them, but neighbours that nearly touch (or only their glow does) stay two
        core = solid & (mix < glow); lab, n = ndimage.label(ndimage.binary_dilation(core, iterations=apart)); own = [(i + 1, sl) for i, sl in enumerate(ndimage.find_objects(lab)) if ((lab[sl] == i + 1) & core[sl]).sum() > 1500]
        if len(own) >= HAS[name]: break
    assert not HAS[name] or len(own) == HAS[name], (name, len(own)); big = np.where(np.isin(lab, [i for i, _ in own]), lab, 0); near, at = ndimage.distance_transform_edt(big == 0, return_indices=True); lab = np.where(near < 16, big[at[0], at[1]], 0); out = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        if sl: p = px[sl].copy(); p[..., 3] *= lab[sl] == i + 1; out.append(crop(p))
    return out

def crop(p):
    ys, xs = np.where(p[..., 3] > 60); return p[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def size(p, w, h):
    k = p[..., 3:] / 255; q = np.dstack([p[..., :3] * k, p[..., 3]]).astype(np.float32)
    q = np.dstack([np.asarray(Image.fromarray(q[..., i], 'F').resize((w, h), Image.LANCZOS)) for i in range(4)])
    return np.dstack([np.clip(q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3), 0, 255), np.clip(q[..., 3], 0, 255)])

def tiny(p):
    """a thumbnail to tell drawings apart: 24 x 24 premultiplied colours + outline, and the proportions"""
    q = size(p, 24, 24); a = q[..., 3:] / 255; return np.append(np.dstack([q[..., :3] * a, a * 90]).ravel(), 4000 * np.log(p.shape[1] / p.shape[0]))

def main():
    S = json.load(open(os.path.join(A, 'atlas.json')))['sprites']; atlas = np.asarray(Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')).astype(float)
    todo = {k: crop(atlas[v[1]:v[1] + v[3], v[0]:v[0] + v[2]]) for k, v in S.items() if k.startswith('fish_')}; got, worst = {}, []
    for f in json.load(open(os.path.join(SH, 'night48', 'manifest.json')))['fish']:
        k = 'fish_n_' + f['id'][5:]; a = np.asarray(Image.open(os.path.join(SH, 'night48', f['id'][5:] + '.png')).convert('RGBA')).astype(float); a[pinkgap(a), 3] = 0
        lab, n = ndimage.label(ndimage.binary_dilation(a[..., 3] > 20, iterations=2)); z = ndimage.sum(a[..., 3] > 20, lab, range(1, n + 1)); a[..., 3] *= np.isin(lab, [i + 1 for i, v in enumerate(z) if v >= z.max() * .05])
        got[k] = crop(a); worst.append((np.abs(tiny(got[k]) - tiny(todo.pop(k))).mean(), k))
    with Pool(4) as pool: D = sum(pool.map(drawings, HAS, chunksize=1), [])
    names = [k for k in todo if k != 'fish_mayorkoi']
    dt = np.array([tiny(p) for p in D]); C = np.array([np.abs(dt - tiny(todo[k])).mean(1) for k in names]); r, c = linear_sum_assignment(C)
    for i, j in zip(r, c): got[names[i]] = D[j]; worst.append((C[i, j], names[i]))
    p = got['fish_goldfish'].copy(); l = (p[..., :3] @ [.3, .59, .11]) / 255; ramp = [[0, 34, 24, 12], [.22, 120, 76, 16], [.45, 226, 164, 36], [.7, 255, 220, 84], [1, 255, 250, 196]]   # the mayor's giant goldfish = the goldfish in gold with a crown
    for i in range(3): p[..., i] = np.interp(np.clip(l * 1.15, 0, 1), [q[0] for q in ramp], [q[i + 1] for q in ramp])
    J = json.load(open(os.path.join(A, 'icons.json'))); n = J['map']['👑']; im = Image.open(os.path.join(A, 'icons.webp')).convert('RGBA'); c = J['cell']; crown = im.crop((n % J['cols'] * c, n // J['cols'] * c, (n % J['cols'] + 1) * c, (n // J['cols'] + 1) * c)); crown = crown.crop(crown.getbbox()); h, w, _ = p.shape
    k = w * .3 / crown.width; crown = crown.resize((round(crown.width * k), round(crown.height * k)), Image.LANCZOS).rotate(14, Image.BICUBIC, True); up = round(crown.height * .5); out = Image.new('RGBA', (w, h + up)); out.paste(Image.fromarray(p.astype(np.uint8)), (0, up)); out.alpha_composite(crown, (round(w * .1), round(up + h * .3 - crown.height))); got['fish_mayorkoi'] = np.asarray(out).astype(float)
    worst.sort(reverse=True); print(len(D), 'drawings', len(got), 'fish; least alike:', [(round(v, 1), k) for v, k in worst[:12]])
    return got, todo

def save(a):
    k, p = a; s = min(1, W / max(p.shape[:2])); im = Image.fromarray(size(p, max(1, round(p.shape[1] * s)), max(1, round(p.shape[0] * s))).astype(np.uint8))
    f = os.path.join(OUT, k[5:] + '.webp'); im.save(f, 'WEBP', quality=88, method=4); return os.path.getsize(f)

if __name__ == '__main__':
    got, _ = main(); os.makedirs(OUT, exist_ok=True)
    with Pool(4) as pool: z = pool.map(save, sorted(got.items()), chunksize=8)
    print(len(z), 'pictures', sum(z) // 1024, 'KB, the largest', max(z) // 1024)
