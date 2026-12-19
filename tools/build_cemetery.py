# ⚱️ cut the cemetery art (tools/art_src/cem_*.jpg, beige background) into public/assets/cem/*.webp
# props: chedi, fence, fence_broken, marigold, weeds, leaves · lamps: lamp_on, lamp_off, skylamp, wisp · items: night finds + charms
import os
from PIL import Image
import numpy as np
from scipy import ndimage
OUT = 'public/assets/cem'; HOLES = {'fence', 'fence_broken', 'c_saisin'}; os.makedirs(OUT, exist_ok=True)
def cut(src, cols, rows, names, size):
    im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(int); H, W = a.shape[:2]
    bgc = np.median(np.r_[a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)], 0)
    d = np.abs(a - bgc).sum(2); bg = d < 34
    lab, _ = ndimage.label(bg); edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    bg = np.isin(lab, list(edge))
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    # soft glow pixels close to the background become see-through (keep the glow, lose the beige)
    near = (~bg) & (d < 60) & ndimage.binary_dilation(bg, iterations=4); alpha[near] = np.clip((d[near] - 34) * 9, 0, 255)
    rgba = Image.fromarray(np.dstack([a.astype(np.uint8), alpha]), 'RGBA')
    for r in range(rows):
        for c in range(cols):
            n = names[r * cols + c]
            if not n: continue
            box = (c * W // cols, r * H // rows, (c + 1) * W // cols, (r + 1) * H // rows); cell = rgba.crop(box)
            if n in HOLES:   # enclosed gaps (between pickets, inside the bracelet) that are background colour
                dc = d[box[1]:box[3], box[0]:box[2]].astype(float); sd = np.sqrt(np.maximum(ndimage.uniform_filter(dc * dc, 9) - ndimage.uniform_filter(dc, 9) ** 2, 0)); hole = ndimage.binary_opening((ndimage.uniform_filter(dc, 9) < 11) & (sd < 4), iterations=1); lh, kh = ndimage.label(hole); szh = ndimage.sum(hole, lh, range(1, kh + 1))
                big = ndimage.binary_dilation(np.isin(lh, [i + 1 for i, s in enumerate(szh) if s > 150]), iterations=2); ca = np.asarray(cell).copy(); ca[big, 3] = 0; cell = Image.fromarray(ca, 'RGBA')
            al = np.asarray(cell)[:, :, 3]; m = al > 40
            lab2, k = ndimage.label(m)
            if k == 0: continue
            sizes = ndimage.sum(m, lab2, range(1, k + 1)); keep = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s > sizes.max() * .02])
            ys, xs = np.where(keep | (al > 0) & ndimage.binary_dilation(keep, iterations=12))
            cell = cell.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
            s = size / max(cell.size); cell = cell.resize((max(1, round(cell.size[0] * s)), max(1, round(cell.size[1] * s))), Image.LANCZOS)
            cell.save(f'{OUT}/{n}.webp', 'WEBP', quality=90, method=6); print(n, cell.size)
cut('tools/art_src/cem_props.jpg', 3, 2, ['chedi', 'fence', 'marigold', 'weeds', 'fence_broken', 'leaves'], 112)
cut('tools/art_src/cem_lamps.jpg', 4, 1, ['lamp_on', 'lamp_off', 'skylamp', 'wisp'], 64)
cut('tools/art_src/cem_items.jpg', 4, 2, ['n_moonshroom', 'n_jasmine', 'n_firefly', 'n_moonstone', 'c_saisin', 'c_lamp', 'n_spiritpearl', 'star'], 64)
