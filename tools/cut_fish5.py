#!/usr/bin/env python3
"""🎣 The 54 fish of 23 Dec (sheets pixel_fish8 … 12, drawn on magenta in a grid) → public/assets/fish/<id>.webp (400 px) + fish/s/<id>.webp (150 px)
    python3 tools/cut_fish5.py [folder for a look: every fish on dark, cream and grass]        (10 s)
They are NOT in the atlas (nobody has to load that big file again because of them): their items carry img: 'fish/s/<id>' (server/data.js).
Order of the names = order in the grid, left to right, row by row. After a new cut bump ?v= in fishBig (public/fishart.js) and lbFishSrc (public/lbook.js)."""
import os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_fishbig import SH, OUT, W, size, crop
import cut_book
SHEETS = {
    'pixel_fish8.jpg': (4, 'ss_melon ss_mango ss_songkran ss_sunlion ss_lotusleaf ss_raincoat ss_rainbow ss_nagafire ss_scarf ss_lantern ss_mist ss_icequeen'),
    'pixel_fish9.jpg': (4, 'tx_mud tx_shroom tx_threeeye tx_root tx_barrel tx_toad tx_gasmask tx_flytrap tx_zombie tx_smoke tx_ore tx_dragon'),
    'pixel_fish10.jpg': (4, 'vl_flipflop vl_fence vl_pot vl_duck vl_cat vl_dog vl_swan vl_post vl_bbq vl_madam vl_guard vl_mansion'),
    'pixel_fish11.jpg': (4, 'tm_dawn tm_rooster tm_bell tm_pinto tm_sunset tm_firefly tm_moon tm_slipper tm_bus tm_reaper tm_meteor tm_pair'),
    'pixel_fish12.jpg': (3, 'hm_elephant hm_horse hm_lion hm_machanu hm_swan hm_anon'),
}
GLOW = {'ss_lantern': (255, 186, 104), 'tm_firefly': (214, 255, 120), 'tm_bus': (176, 222, 255), 'tm_meteor': 0, 'tx_smoke': 0}   # light painted over the backdrop: kept as real light (soft alpha), in its own colour (0 = as painted)

def cut(a):
    name, k, sheet, box = a
    im = np.asarray(Image.open(os.path.join(SH, sheet)).convert('RGB').crop(box)).astype(float); bg = np.array([255., 0, 255.])
    r, g, b = im[..., 0], im[..., 1], im[..., 2]; mix = np.clip((np.minimum(r, b) - g) / 255, 0, 1)          # how much backdrop is in a pixel
    dark = im @ [.3, .59, .11] < 74
    way = (mix > .62) | (mix > (.1 if k in GLOW else .5)) & ~dark                                              # the backdrop, and light on it: from the rim inwards
    lab, n = ndimage.label(way); rim = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); out = np.isin(lab, rim[rim > 0])
    hole = ndimage.sum(np.ones_like(mix), lab, np.arange(1, n + 1)); deep = ndimage.maximum(mix, lab, np.arange(1, n + 1)); out |= np.isin(lab, 1 + np.where((hole > 30) & (deep > .86))[0])   # holes that show the very same backdrop
    edge = ndimage.binary_dilation(out, iterations=3) & ~out; m = np.where(out, mix if k in GLOW else 1, np.where(edge, mix, 0))
    m = np.where(m > .93, 1, m); keep = 1 - m; rgb = np.where(keep[..., None] > .02, (im - bg * m[..., None]) / np.maximum(keep[..., None], .02), 0).clip(0, 255)
    spill = np.where(edge | out, np.maximum(0, np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] - 4), 0); rgb[..., 0] -= spill; rgb[..., 2] -= spill
    al = keep * 255
    if k in GLOW:   # the halo fades out to nothing before the picture ends; magenta had turned its light pink
        far = ndimage.distance_transform_edt(~ndimage.binary_opening(~out, iterations=2)); al = np.where(out, np.clip(al - 34, 0, 255) * np.clip(1.15 - far / 46, 0, 1), al)
        if GLOW[k]: q = np.clip(1.5 - keep, 0, 1)[..., None] * out[..., None]; rgb = rgb * (1 - q) + np.array(GLOW[k]) * q
    al[al < 6] = 0
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; bad = (al > 0) & ((np.minimum(r, b) - g > 60) & (b > r * .72) & (r > b * .86) if k != 'tm_firefly' else (r > g + 2) & (np.arange(al.shape[0])[:, None] > al.shape[0] * .4) & (np.arange(al.shape[1]) < al.shape[1] * .32))
    bad = ndimage.binary_dilation(bad, iterations=2) & (al > 0); good = (al > 200) & ~bad & ~out if k != 'tm_firefly' else (al > 120) & ~bad & (g > r)   # a dot of backdrop left inside (or the pink ring round the firefly's lamp): the colour next to it
    if bad.any(): at = ndimage.distance_transform_edt(~good, return_distances=False, return_indices=True); rgb = np.where(bad[..., None], rgb[at[0], at[1]], rgb)
    lab, n = ndimage.label(ndimage.binary_dilation(al > 40, iterations=3)); z = ndimage.sum(al > 40, lab, np.arange(1, n + 1)); al *= np.isin(lab, 1 + np.where(z > (60 if k in GLOW else 220))[0]) if n else 1   # specks of the picture file
    p = crop(np.dstack([rgb, al])); s = min(1, W / max(p.shape[:2])); f = os.path.join(OUT, k + '.webp')
    Image.fromarray(size(p, max(1, round(p.shape[1] * s)), max(1, round(p.shape[0] * s))).astype(np.uint8)).save(f, 'WEBP', quality=88, method=4); cut_book.fish(f); return os.path.getsize(f)

def jobs():
    for sheet, (cols, names) in SHEETS.items():
        names = names.split(); w, h = Image.open(os.path.join(SH, sheet)).size; rows = len(names) // cols
        for i, k in enumerate(names): x, y = i % cols, i // cols; yield 0, k, sheet, (round(x * w / cols), round(y * h / rows), round((x + 1) * w / cols), round((y + 1) * h / rows))

if __name__ == '__main__':
    J = list(jobs()); assert len(J) == 54
    with Pool(4) as p: z = p.map(cut, J, 2)
    print(len(z), 'fish', sum(z) // 1024, 'KB, the largest', max(z) // 1024)
    if len(sys.argv) > 1:
        C, T = 9, 200
        for n, c in {'dark': (24, 32, 60), 'cream': (250, 242, 222), 'grass': (120, 168, 70)}.items():
            o = Image.new('RGB', (C * T, 6 * T), c)
            for i, j in enumerate(J): q = Image.open(os.path.join(OUT, j[1] + '.webp')).convert('RGBA'); q.thumbnail((T - 14, T - 14), Image.LANCZOS); o.paste(q, (i % C * T + (T - q.width) // 2, i // C * T + (T - q.height) // 2), q)
            o.save(os.path.join(sys.argv[1], f'fish5_{n}.png'))
