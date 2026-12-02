"""Toxic-forest art (plain beige AI sheets in tools/sheets/) -> atlas sprites, tool icons and the PPE miner sheets.
    python3 tools/add_toxic_art.py && node tools/build_snow_atlas.js   (then bump the atlas ?v= in public/game.js)
atlas: tx_* props, tx_gate, x_smelter, or_*/in_* ores, pt_g/y/p/r parts, st_y/p/r stars, tx_g1..3 ground
public/assets/tools/pick1-3, ppe1-3, reel1-3.webp · public/assets/ppe1-3.webp (4 rows x 3 frames: front, back, side walk, swing)
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from add_furniture import IMG, JS, TILE
S = os.path.join(os.path.dirname(__file__), 'sheets'); A = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets')
load = lambda n: np.asarray(Image.open(os.path.join(S, n)).convert('RGB')).astype(int)

def cut(a, tol=34, keep=.02, only_big=False, holes=False, rock=False):
    """beige background (flood-filled in from the cell's edge) -> transparent, keep the big blobs, crop"""
    e = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]); ref = np.median(e, 0)
    near = np.abs(a - ref).sum(2) < tol * 3 ** .5 * 1.2
    lab, _ = ndimage.label(near); edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fg = ~np.isin(lab, list(edge))
    if holes: fg &= np.abs(a - ref).sum(2) > 30                     # bg caught between an arm and the pickaxe
    if rock:                                                        # the swing row: drop the grey rock at the bottom right
        H, W = fg.shape; yy, xx = np.mgrid[:H, :W]; sat = a.max(2) - a.min(2)
        fg &= ~((yy > H * .76) & (xx > W * .55) & (sat < 40) & (a.max(2) < 200))
        only_big = True
    lab, n = ndimage.label(ndimage.binary_closing(fg, iterations=2)); sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    ks = [int(np.argmax(sz)) + 1] if only_big else [k + 1 for k, s in enumerate(sz) if s > sz.max() * keep]
    m = np.isin(lab, ks) & fg
    im = Image.fromarray(np.dstack([a, np.where(m, 255, 0)]).astype(np.uint8)); return im.crop(im.getbbox())

def cells(a, cols, rows, pad=.02):
    H, W = a.shape[:2]
    for r in range(rows):
        for c in range(cols):
            y0, y1, x0, x1 = r * H // rows, (r + 1) * H // rows, c * W // cols, (c + 1) * W // cols
            py, px = int((y1 - y0) * pad), int((x1 - x0) * pad); yield a[y0 + py:y1 - py, x0 + px:x1 - px]

def size(im, s):
    t = float(s[1:]) * TILE
    return im.resize((round(t), round(im.height * t / im.width)) if s[0] == 'w' else (round(im.width * t / im.height), round(t)), Image.LANCZOS)
fit = lambda im, n=96: im.resize((round(im.width * n / max(im.size)), round(im.height * n / max(im.size))), Image.LANCZOS)

items = []
PROPS = [('tx_rock', 'w1.2'), ('tx_cu', 'w1.2'), ('tx_ag', 'w1.2'), ('tx_au', 'w1.2'), ('tx_di', 'w1.2'), ('tx_tree', 'h2.6'), ('tx_puddle', 'w3.4'), ('tx_mush', 'w1.1'),
         ('tx_skull', 'w.9'), ('tx_bush', 'w1.2'), ('tx_cart', 'w1.4'), ('tx_sign', 'h1.3')]
items += [(n, size(cut(c), s)) for (n, s), c in zip(PROPS, cells(load('toxic_props.jpg'), 4, 3))]
items += [('tx_gate', size(cut(load('toxic_gate.jpg')), 'w3.4')), ('x_smelter', size(cut(load('smelter.jpg')), 'w2.2'))]
items += [(n, fit(cut(c))) for n, c in zip(['or_cu', 'or_ag', 'or_au', 'or_di', 'in_cu', 'in_ag', 'in_au', 'in_di'], cells(load('ore_icons.jpg'), 4, 2))]
items += [(n, fit(cut(c))) for n, c in zip(['pt_g', 'pt_y', 'pt_p', 'pt_r'], cells(load('part_icons.jpg'), 4, 1))]
items += [(n, fit(cut(c), 64)) for n, c in zip(['st_y', 'st_p', 'st_r'], cells(load('upgrade_stars.jpg'), 3, 1))]
g = load('toxic_ground.jpg'); H, W = g.shape[:2]   # 3 squares side by side: crop the middle of each
for i, n in enumerate(['tx_g1', 'tx_g2', 'tx_g3']):
    cx, cy, h = int(W * (.183 + i * .3167)), int(H * .47), int(H * .16)
    t = g[cy - h:cy + h, cx - h:cx + h].astype(float); t = (t.mean((0, 1)) + (t - t.mean((0, 1))) * .5) * .9   # softer: the repeat showed as a grid
    items.append((n, Image.fromarray(t.clip(0, 255).astype(np.uint8)).convert('RGBA').resize((TILE * 2, TILE * 2), Image.LANCZOS)))   # 2x2 tiles, like the other g_ textures

# tool icons (same look as the other career tools)
for (r, t), c in zip([(r, t) for r in ['pick', 'ppe', 'reel'] for t in (1, 2, 3)], cells(load('mine_gear.jpg'), 3, 3)):
    fit(cut(c), 128).save(os.path.join(A, 'tools', f'{r}{t}.webp'), 'WEBP', quality=90)

# PPE miners: every frame scaled by ONE factor, bottom-aligned in equal cells; the swing row loses the rock (only the biggest blob)
FW, FH = 120, 112
for lv in (1, 2, 3):
    fr = [cut(c, holes=True, rock=i >= 9) for i, c in enumerate(cells(load(f'ppe_char{lv}.jpg'), 3, 4, pad=.005))]
    hs = sorted(f.height for f in fr[:9]); k = FH * .86 / hs[len(hs) // 2]
    sh = Image.new('RGBA', (FW * 3, FH * 4))
    for i, f in enumerate(fr):
        f = f.resize((max(1, round(f.width * k)), max(1, round(f.height * k))), Image.LANCZOS)
        if f.width > FW or f.height > FH: f.thumbnail((FW, FH), Image.LANCZOS)
        sh.paste(f, ((i % 3) * FW + (FW - f.width) // 2, (i // 3) * FH + FH - f.height), f)
    sh.save(os.path.join(A, f'ppe{lv}.webp'), 'WEBP', quality=92)

atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
for n, _ in items: data['sprites'].pop(n, None)
x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
for name, im in items:
    if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
    placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
for name, px, py, im in placed: out.paste(im, (px, py)); data['sprites'][name] = [px, py, im.width, im.height]
data['size'] = [atlas.width, y + rowh]
out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
print('added', len(placed), 'atlas', out.size)
