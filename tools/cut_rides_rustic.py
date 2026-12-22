"""(the old look: assets/rides.webp comes from `python3 tools/cut_town3.py rides` since 22 Dec, the pieces still in use are in tools/sheets/rides_old)
Cut the two rustic rides sheets (5x3 grid on magenta) and pack the chosen pieces into public/assets/rides.webp/json."""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage
KEYS = ['coaster','fer_wheel','park_gate','shoot_booth','fer_stand','car_base','car_roof','car_horse','pool_umbrella','bump_car','fer_gondola','coaster_car','shoot_duck','pool_ladder','pool_ring']
PICK = dict(coaster='a', fer_wheel='b', park_gate='a', shoot_booth='b', fer_stand='b', car_base='a', car_roof='b', car_horse='a',
            pool_umbrella='b', bump_car='a', fer_gondola='b', coaster_car='a', shoot_duck='a', pool_ladder='b', pool_ring='b')
def cut(path):
    im = np.asarray(Image.open(path).convert('RGB')).astype(float); H, W, _ = im.shape
    edge = np.concatenate([im[:4].reshape(-1,3), im[-4:].reshape(-1,3), im[:, :4].reshape(-1,3), im[:, -4:].reshape(-1,3)])
    bg = np.median(edge, 0); d = np.sqrt(((im - bg) ** 2).sum(2))
    # background = magenta-ish pixels CONNECTED to the sheet edge (red stripes inside a piece are close to magenta, so no global key)
    lab, _ = ndimage.label(d < 26); edge_ids = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); edge_ids = edge_ids[edge_ids > 0]
    bgm = np.isin(lab, edge_ids)
    # holes inside a piece (wheel spokes, lifebuoy middle): enclosed patches whose average is really the backdrop colour
    ids = np.arange(1, lab.max() + 1); md = ndimage.mean(d, lab, ids); sz = ndimage.sum(np.ones_like(d), lab, ids)
    bgm |= np.isin(lab, ids[(md < 16) & (sz > 3)]); ring = ndimage.binary_dilation(bgm, iterations=2) & ~bgm
    ring = ndimage.binary_dilation(bgm, iterations=3) & ~bgm
    # edge pixels: magenta is the only colour here with blue well above green, so (B-G) says how much backdrop is mixed in
    bg_bg = bg[2] - bg[1]; mix = np.clip(((im[..., 2] - im[..., 1]) - 6) / (bg_bg - 12), 0, 1)
    a = np.where(bgm, 0., 1.); a = np.minimum(a, 1 - mix)
    # pull the magenta out of soft edge pixels
    rgb = im.copy(); k = a[..., None]; rgb = np.where(k > 0, (im - bg * (1 - k)) / np.maximum(k, 1e-3), im); rgb = np.clip(rgb, 0, 255)
    out = {}
    for i, key in enumerate(KEYS):
        r, c = divmod(i, 5); y0, y1, x0, x1 = r * H // 3, (r + 1) * H // 3, c * W // 5, (c + 1) * W // 5
        m = a[y0:y1, x0:x1] > .5; lab, n = ndimage.label(m)
        if n:
            sz = ndimage.sum(m, lab, range(1, n + 1)); keep = np.isin(lab, [j + 1 for j, s in enumerate(sz) if s > 60])
            ys, xs = np.where(keep)
        A = a[y0:y1, x0:x1] * ndimage.binary_dilation(keep, iterations=2)
        Y0, Y1, X0, X1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        px = np.dstack([rgb[y0:y1, x0:x1], A * 255])[Y0:Y1, X0:X1].astype(np.uint8)
        out[key] = Image.fromarray(px, 'RGBA')
    return out
if __name__ == '__main__':
    S = {'a': cut('tools/sheets/rides_rustic_a.jpg'), 'b': cut('tools/sheets/rides_rustic_b.jpg')}
    dump = len(sys.argv) > 1
    pieces = {k: S[PICK[k]][k] for k in KEYS}
    if dump:
        for s in 'ab':
            for k in KEYS: S[s][k].save(f'{sys.argv[1]}/{s}_{k}.png')
    from carousel_nopoles import clean; pieces['car_base'] = clean(pieces['car_base'])
    # ferris wheel: keep only inside the rim, so the baked cups don't spin upside down
    w = pieces['fer_wheel']; A = np.asarray(w).copy(); h, ww = A.shape[:2]; R = min(h, ww) / 2 - 1
    yy, xx = np.mgrid[:h, :ww]; A[..., 3] = np.where((xx - ww / 2) ** 2 + (yy - ww / 2) ** 2 <= R * R, A[..., 3], 0)
    pieces['fer_wheel'] = Image.fromarray(A).crop((0, 0, ww, ww))
    # shelf pack, 2px gap
    MAXW = 1400; x = y = rowh = 0; rects = {}
    for k in KEYS:
        p = pieces[k]
        if x + p.width > MAXW: x, y, rowh = 0, y + rowh + 2, 0
        rects[k] = [x, y, p.width, p.height]; x += p.width + 2; rowh = max(rowh, p.height)
    Hh = y + rowh; sheet = Image.new('RGBA', (MAXW, Hh))
    for k, (x, y, _, _) in rects.items(): sheet.paste(pieces[k], (x, y))
    sheet.save('public/assets/rides.webp', quality=90, method=6)
    json.dump({'w': MAXW, 'h': Hh, 's': rects}, open('public/assets/rides.json', 'w'))
    print(json.dumps(rects))
