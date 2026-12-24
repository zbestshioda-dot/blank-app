"""One outer edge for every new flat-roof building (user 21 Dec: "the same edge on all of them").
The AI pictures carry their own black outline, and each was shrunk by a different amount, so the edge came out
thick on some and hairline on others. Here the picture's own outer dark ring is peeled off and every building gets
the same 2 px dark-brown line at the game's 48 px a tile, in the atlas slot ('<sprite>_f'), the snow / half atlases,
and the sharp single files (assets/bld/, drawn grown by b.sc from server/data.js).
Pictures: tools/sheets/bld5_..bld9_<name>.png (already cut out) -> sprite b_<name>.
    python3 tools/bld_edge.py   (then bump AV in public/game.js; touches only these slots, never the ground)
    python3 tools/bld_edge.py wat   only the temple front: tools/sheets/bld10_wat.png -> assets/watgate.webp, as wide as
                                    server/townplan.js says (then bump its ?v= in public/watgate.js)
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(ROOT, 'public', 'assets')
LINE, PX = (42, 29, 20), 2   # edge colour, edge width (px at 48 px a tile)

def edged(src, w, h):
    im = np.asarray(src.resize((max(1, w - 2 * PX), max(1, h - 2 * PX)), Image.LANCZOS).convert('RGBA')).copy()
    solid = im[..., 3] > 110
    for _ in range(2):   # peel the picture's own outline (dark pixels on the outer ring)
        ring = solid & ~ndimage.binary_erosion(solid); dark = ring & (im[..., :3].astype(int).sum(-1) < 220)
        if not dark.any(): break
        solid &= ~dark
    im[..., 3] = np.where(solid, 255, 0)
    out = np.zeros((h, w, 4), np.uint8); out[PX:PX + im.shape[0], PX:PX + im.shape[1]] = im
    m = out[..., 3] > 0; ring = ndimage.binary_dilation(m, np.ones((3, 3), bool), iterations=PX) & ~m
    out[ring] = (*LINE, 255)
    return Image.fromarray(out)

def wat():
    w = float(re.search(r'const WAT = \{.*?w: ([\d.]+)', open(os.path.join(ROOT, 'server', 'townplan.js'), encoding='utf8').read()).group(1))
    src = Image.open(os.path.join(ROOT, 'tools', 'sheets', 'bld10_wat.png')).convert('RGBA'); W = round(w * 48)
    im = edged(src, W, round(W * src.height / src.width)); im.save(os.path.join(A, 'watgate.webp'), 'WEBP', quality=90, method=6); print('watgate', im.size)

def main():
    data = json.load(open(os.path.join(A, 'atlas.json'))); S = data['sprites']; W, H = data['size']
    sc = json.loads(subprocess.run(['node', '-e', "const D=require('./server/data.js');const o={};for(const b of D.BUILDINGS)if(b.sc)o[b.sprite]=b.sc;console.log(JSON.stringify(o))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    pics = {}
    for f in sorted(os.listdir(os.path.join(ROOT, 'tools', 'sheets'))):
        m = re.match(r'bld[5-9]_(.+)\.png$', f)
        if m: pics['b_' + m.group(1) + '_f'] = os.path.join(ROOT, 'tools', 'sheets', f)   # later sets win
    atl = {n: Image.open(os.path.join(A, n + '.webp')).convert('RGBA') for n in ('atlas', 'atlas_snow')}
    half = {n: Image.open(os.path.join(A, n + '.webp')).convert('RGBA') for n in ('atlas_half', 'atlas_snow_half')}
    for n, h2 in list(half.items()):   # the half atlases follow the full one's height
        if h2.size != ((W + 1) // 2, (H + 1) // 2): g = Image.new('RGBA', ((W + 1) // 2, (H + 1) // 2)); g.paste(h2, (0, 0)); half[n] = g
    jobs = []; pool = ThreadPoolExecutor(4)   # writing the webp files is the slow part
    for n, path in pics.items():
        if n not in S: print('skip', n); continue
        src = Image.open(path).convert('RGBA'); x, y, w, h = S[n]; im = edged(src, w, h)
        for a in atl.values(): a.paste((0, 0, 0, 0), (x, y, x + w, y + h)); a.paste(im, (x, y))
        x0, y0, x1, y1 = x // 2, y // 2, (x + w + 1) // 2, (y + h + 1) // 2
        piece = atl['atlas'].crop((x0 * 2, y0 * 2, x1 * 2, y1 * 2)).resize((x1 - x0, y1 - y0), Image.LANCZOS)
        for a in half.values(): a.paste((0, 0, 0, 0), (x0, y0, x1, y1)); a.paste(piece, (x0, y0))
        k = sc.get(n, 1); big = im if k == 1 else edged(src, round(w * k), round(h * k))
        for suf in ('', '_s'): jobs.append(pool.submit(big.save, os.path.join(A, 'bld', n + suf + '.webp'), 'WEBP', quality=90, method=6))
        print(n, round(k, 2), big.size, flush=True)
    for n, a in atl.items(): jobs.append(pool.submit(a.save, os.path.join(A, n + '.webp'), 'WEBP', quality=92, method=6))
    for n, a in half.items(): jobs.append(pool.submit(a.save, os.path.join(A, n + '.webp'), 'WEBP', quality=80, alpha_quality=80, method=6))
    for j in jobs: j.result()

if __name__ == '__main__':
    wat()
    if 'wat' not in sys.argv: main()
