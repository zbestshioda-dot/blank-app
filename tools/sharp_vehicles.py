"""🚗 sharp vehicle pictures: cuts every vehicle again from its big original sheet, 3x the atlas size, into public/assets/bld/<name>.webp
(the atlas keeps the small ones, 48 px a square: on a phone they were blown up 3x and looked broken, bug 23 Dec).

    python3 tools/sharp_vehicles.py [--look out.png]      (then bump VEH_V in public/atlaspics.js)

No list of which picture belongs to which vehicle: each atlas sprite is compared with every piece of every sheet (both ways round) and takes the
one that looks the same. A sprite nobody matches is printed and keeps its atlas picture. Every piece then gets the town's dark-brown line (all_edge.py)
at its own size. Town traffic (v_*) has other pictures and is left alone.
"""
import glob, json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from multiprocessing import Pool
import all_edge as E

ROOT = os.path.join(os.path.dirname(__file__), '..'); SH = os.path.join(ROOT, 'tools', 'sheets'); OUT = os.path.join(ROOT, 'public', 'assets', 'bld')
SCALE = 3
GHOST = {'veh2_2.jpg': (888, 576, 1206, 888)}   # a faded copy of the cafe racer next to its front view
GLASS = (70, 74, 86)
PINK_GLASS = {'w_golf_f', 'w_golf_b', 'w_sports_f'}   # the pink of the sheet shows through the windscreen: turned to sky-blue glass

def pieces(path):
    a = np.asarray(Image.open(path).convert('RGB')).astype(float); name = os.path.basename(path)
    if name in GHOST: x0, y0, x1, y1 = GHOST[name]; a[y0:y1, x0:x1] = a[3, 3]
    bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3)]), 0)
    M = min(bg[0], bg[2]) - bg[1]; pink = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / M, 0, 1) * (np.abs(a[..., 0] - a[..., 2]) < 95)
    back = pink > .5; fg = ndimage.binary_opening(~back, iterations=1)
    lab, n = ndimage.label(ndimage.binary_closing(np.pad(fg, 8), iterations=5)[8:-8, 8:-8] | fg)
    for i, (sy, sx) in enumerate(ndimage.find_objects(lab)):
        h, w = sy.stop - sy.start, sx.stop - sx.start
        if h * w < 9000 or w < 60 or h < 40: continue
        sy, sx = slice(max(0, sy.start - 4), sy.stop + 4), slice(max(0, sx.start - 4), sx.stop + 4)
        c, p, m = a[sy, sx], pink[sy, sx], (lab[sy, sx] == i + 1) & fg[sy, sx]
        outside = ndimage.binary_dilation(ndimage.binary_propagation(np.pad(np.zeros_like(m[1:-1, 1:-1]), 1, constant_values=True) & ~m, mask=~m), iterations=1) & (p > .12) | ndimage.binary_propagation(np.pad(np.zeros_like(m[1:-1, 1:-1]), 1, constant_values=True) & ~m, mask=~m)
        holes = ~m & ~outside
        for open_ in (False, True):
            void = outside | holes if open_ else outside; near = ndimage.binary_dilation(void, iterations=4)
            al = np.where(near, 1 - p, 1.); al[void & (p > .5)] = 0; al = np.clip((al - .12) / .8, 0, 1)   # soft edge: how much of the pixel is background
            rgb = np.where((al > .02)[..., None], (c - (1 - np.where(near, 1 - p, 1.))[..., None] * bg) / np.maximum(np.where(near, 1 - p, 1.), .15)[..., None], c)
            if not open_:   # windows / rims with the pink showing through → dark glass, as in the atlas
                g = ~near & (p > .16) & (np.abs(c[..., 0] - c[..., 2]) < 40) & (c[..., 1] < np.minimum(c[..., 0], c[..., 2]) * .8) & (np.minimum(c[..., 0], c[..., 2]) > 110) & ndimage.binary_dilation(holes, iterations=3)
                rgb[holes | g] = GLASS; al[holes | g] = 1
            im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al * 255]).astype(np.uint8)); bb = im.getchannel('A').point(lambda v: 255 if v > 100 else 0).getbbox()
            if bb: yield name, im.crop(bb)

def mounts():
    a = np.asarray(Image.open(os.path.join(SH, 'mounts1.png')).convert('RGBA')).copy(); a[..., 3] = np.where(a[..., 3] < 40, 0, a[..., 3])
    for r in range(9):
        for c in range(3):
            t = a[r * 256:(r + 1) * 256, c * 256:(c + 1) * 256]; ys, xs = np.nonzero(t[..., 3])
            if len(ys): yield 'mounts1.png', Image.fromarray(t[ys.min():ys.max() + 1, xs.min():xs.max() + 1])

def sleigh():   # the brown sleigh's side view: third cell of the last row of a 4x3 sheet on deep red
    im = Image.open(os.path.join(SH, 'props_hud_T.jpg')).convert('RGB'); W, H = im.width / 4, im.height / 3; c = np.asarray(im.crop((round(2 * W), round(2 * H), round(3 * W), round(3 * H)))).astype(float)
    bg = np.median(np.concatenate([c[:5].reshape(-1, 3), c[-5:].reshape(-1, 3)]), 0); d = np.abs(c - bg).max(-1); m = ndimage.binary_opening(d > 34); lab, n = ndimage.label(ndimage.binary_closing(m, iterations=3)); size = ndimage.sum(m, lab, range(1, n + 1)); m &= lab == 1 + size.argmax()
    ys, xs = np.nonzero(m); yield 'props_hud_T.jpg', Image.fromarray(np.dstack([c, m * 255]).astype(np.uint8)).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))

def thumb(im): a = np.asarray(im.convert('RGBA').resize((56, 40), Image.LANCZOS)).astype(np.float32); return np.dstack([a[..., :3] * a[..., 3:] / 255, a[..., 3]])
def job(f): return [(src, im, thumb(im)) for src, im in (mounts() if f == 'mounts' else sleigh() if f == 'sleigh' else pieces(f))]

def finish(q):
    n, w, h, im, _, _, small = q; k = min(SCALE, max(im.width / w, im.height / h)); im = im.resize((round(w * k), round(h * k)), Image.LANCZOS); a = np.array(im); px = max(2, round(E.PX * k))
    if n in PINK_GLASS:
        r, g, b = (a[..., i].astype(float) for i in range(3)); m = (r > 135) & (b > 125) & (g < r - 28) & (g < b - 22); a[m] = np.dstack([g + (r - g) * .15, g + (r - g) * .45, b, a[..., 3]])[m].clip(0, 255).astype(np.uint8)
    if n.startswith('w_ufo_'):   # its light beam is see-through, as in the atlas
        m = np.asarray(small.getchannel('A').resize(im.size, Image.BILINEAR)); m = (m > 30) & (m < 180) & (np.arange(len(m))[:, None] > len(m) * .55); a[m, 3] = 105
    e = E.edge(a, px, beam=n.startswith('w_ufo_'), fill=90 if n.startswith('w_ufo_') else 8)
    if E.loss(a, e) > .24: e = E.wire(a, px)   # bikes, scooters: the line goes round the outside
    im = Image.fromarray(e); im.save(os.path.join(OUT, n + '.webp'), 'WEBP', quality=90, method=4, alpha_quality=100); return im, k

def main():
    atlas = Image.open(os.path.join(ROOT, 'public', 'assets', 'atlas.webp')).convert('RGBA'); S = json.load(open(os.path.join(ROOT, 'public', 'assets', 'atlas.json')))['sprites']
    with Pool(4) as P: pool = sum(P.map(job, [f for f in sorted(glob.glob(os.path.join(SH, 'veh*.jpg'))) if os.path.basename(f) != 'vehicles.jpg'] + [os.path.join(SH, 'cars_set1.jpg'), 'sleigh', 'mounts'], chunksize=1), [])
    T = np.stack([t for *_, t in pool]); T2 = T[:, :, ::-1]; ar = np.array([im.width / im.height for _, im, _ in pool]); mt = np.array([s == 'mounts1.png' for s, *_ in pool])
    print(len(pool), 'pieces'); bad, todo = [], []
    for n in sorted(q for q in S if re.match(r'w_[a-z0-9]+_[sfb]$', q)):
        x, y, w, h = S[n]; t = thumb(atlas.crop((x, y, x + w, y + h))); off = np.abs(np.log(ar / (w / h))) > np.where(mt, .35, .16)
        d = np.stack([np.abs(T - t).mean((1, 2, 3)), np.abs(T2 - t).mean((1, 2, 3))]); d[:, off] = 1e9; fl, i = np.unravel_index(d.argmin(), d.shape); src, im, _ = pool[i]
        if d[fl, i] > 27: bad.append(f'{n} ({d[fl, i]:.0f} {src})'); continue
        todo.append((n, w, h, im.transpose(Image.FLIP_LEFT_RIGHT) if fl else im, d[fl, i], src, atlas.crop((x, y, x + w, y + h))))
    with Pool(4) as P: made = P.map(finish, todo, chunksize=2)
    look = [(n, d, k, src, small, im) for (n, w, h, _, d, src, small), (im, k) in zip(todo, made)]; done = len(look)
    print('sharp:', done, '· no original found, stays as it is:', ', '.join(bad) or 'none'); print('least sure:', ', '.join(f'{n} {d:.1f} x{k:.1f} {s}' for n, d, k, s, *_ in sorted(look, key=lambda q: -q[1])[:14]))
    if '--look' in sys.argv:
        cw, ch, cols = 600, 330, 6; sheet = Image.new('RGB', (cw * cols, ch * -(-len(look) // cols)), (150, 190, 130))
        for i, (n, d, k, s, a, b) in enumerate(look):
            X, Y = i % cols * cw, i // cols * ch; z = min(290 / max(a.width, 1), 310 / a.height, 2.4)
            A, B = (q.resize((round(a.width * z), round(a.height * z)), Image.LANCZOS) for q in (a, b)); sheet.paste(A, (X + 4, Y + 8), A); sheet.paste(B, (X + 304, Y + 8), B)
        sheet.save(sys.argv[sys.argv.index('--look') + 1])

if __name__ == '__main__':
    main()
