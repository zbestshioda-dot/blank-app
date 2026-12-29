#!/usr/bin/env python3
"""Shop item icons: tools/sheets/items_1..9.jpg (4 cols x 2 rows on plain beige, prompts in tools/item_prompts.md)
-> public/assets/it/<id>.webp (transparent, 96 px). server/data.js gives these items `img: 'it/<id>'` (see IT_IMG).
Sheets 4 and 7 have text labels under each icon: the label is cut off by the empty gap above it.

Run: python3 tools/add_item_icons.py  
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEETS = [
    'water bread coffee bento snack drink noodle icecream',
    'choco painkiller medkit umbrella med_fever med_flu med_ors med_sleep',
    'fried_rice corn_soup grilled_fish tomyum durian_sweet omelet kaprao_moo milk_pudding',
    'steak beef_salad pork_rice kaprao somtam shabu med_vit fcbait',
    'bk_bread bk_croissant bk_donut bk_cupcake bk_choco bk_coconut bk_cheese bk_bday',
    'popcorn cottoncandy soda hotdog balloon parkplush thaitea kanomkrok',
    'amulet khaotom namlamyai wedcake petegg petegg2 petegg3 petegg4',
    'sausage meatball quaileggs coconutice luukchup kanomthai offering malai',
    'py_duck py_cub py_bunny py_cat py_bear py_panda py_dino py_star',
]
OUT = os.path.join(ROOT, 'public/assets/it'); os.makedirs(OUT, exist_ok=True)
TOL, SIZE = 34, 96


def cut(cell, gap=35):
    a = np.asarray(cell.convert('RGB')).astype(int); h, w, _ = a.shape
    edge = np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)])
    bgc = np.median(edge, axis=0)
    near = np.abs(a - bgc).max(axis=2) < TOL                      # looks like the beige
    lab, _ = ndimage.label(near)                                  # beige that touches the cell edge = background
    ids = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(ids))
    fg = ~bg
    fg = ndimage.binary_opening(fg, iterations=1)
    rows = np.where(fg.any(axis=1))[0]
    run_end = rows[0]                                             # keep only the first block of rows (the icon), drop labels below a gap
    for r in rows[1:]:
        if r - run_end > gap: break
        run_end = r
    fg[run_end + 1:] = False
    big, n = ndimage.label(ndimage.binary_dilation(fg, iterations=5))   # drop specks
    if n > 1:
        sizes = ndimage.sum(fg, big, range(1, n + 1)); keep = [i + 1 for i, s in enumerate(sizes) if s > sizes.max() * .05]
        fg &= np.isin(big, keep)
    alpha = ndimage.gaussian_filter(fg.astype(float), .6)          # soft edge
    im = Image.fromarray(np.dstack([a.clip(0, 255).astype(np.uint8), (alpha * 255).astype(np.uint8)]), 'RGBA')
    return im.crop(im.getbbox())


if __name__ == '__main__':
    n = 0
    for si, names in enumerate(SHEETS, 1):
        sheet = Image.open(os.path.join(ROOT, f'tools/sheets/items_{si}.jpg')).convert('RGB')
        W, H = sheet.size; cw, ch = W // 4, H // 2
        for i, name in enumerate(names.split()):
            r, c = divmod(i, 4)
            ic = cut(sheet.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)), 14 if si in (4, 7) else 35)   # labelled sheets: smaller gap
            k = (SIZE - 2) / max(ic.size)
            ic = ic.resize((max(1, round(ic.width * k)), max(1, round(ic.height * k))), Image.LANCZOS)
            out = Image.new('RGBA', (SIZE, SIZE)); out.alpha_composite(ic, ((SIZE - ic.width) // 2, (SIZE - ic.height) // 2))
            out.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=90, method=6); n += 1
    print(n, 'icons ->', OUT)
