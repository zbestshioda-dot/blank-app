"""Sixth redraw set: arcade, bar, library, items, farm icons/crops, casino icons, fish, monsters (tools/sheets/props6_1..20.jpg,
magenta background, some fish sheets carry English labels which are dropped). Each picture is written INTO the old sprite's
own atlas slot (fitted, bottom-centred), so the atlas does not grow.
    python3 tools/redo_props6.py [preview.png] && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from redo_props5 import fit
ROOT = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(ROOT, 'public', 'assets')
GRID = {2: (1, 2), 4: (3, 4), 7: (3, 4), 9: (3, 4), 10: (4, 5), 11: (4, 5), 19: (3, 2)}
FISH = sorted(k for k in json.load(open(os.path.join(A, 'atlas.json')))['sprites'] if k.startswith('fish_'))
PICK = {
  1: 'ad_ballpit ad_bench ad_blocks ad_blocks2 ad_blocks2b ad_cannon ad_claw ad_counter ad_dance ad_hockey ad_hoop ad_mat ad_mole ad_neon ad_pinball ad_race',
  2: 'ad_slide ad_token',
  3: 'br_barrel br_barrel2 br_counter br_dart br_fridge br_lamp br_mic br_neon br_pool br_shelf br_sofa br_speaker br_stage br_stool br_table br_tap',
  4: 'l_board l_books l_case l_catalog l_gramo l_ladder l_lectern l_news l_rug l_safe l_sign l_typedesk',
  5: 'i_backpack i_bag i_ball i_basket i_bell i_bike i_bin_blue i_bin_yellow i_books i_bottles i_bread i_cake i_calendar i_cashbox i_clock i_cone',
  6: 'i_corkboard i_crate_apple i_crate_carrot i_fish_ice i_gift1 i_gift2 i_hanging i_lantern i_laptop i_milk i_news i_open i_painting i_pan i_phone i_plant',
  7: 'i_plates i_poster i_pot i_pricestand i_rack i_rice_sack i_shopsign i_teapot i_teddy i_vase i_watering',
  8: 'ic_bucket ic_chili ic_corn ic_drop ic_drop2 ic_durian ic_fert ic_hoe ic_pot ic_rice ic_seed_chili ic_seed_corn ic_seed_durian ic_seed_rice ic_trowel ic_wcan',
  9: 'ci_bar ci_bell ci_card ci_cherry ci_chest ci_chips ci_coins ci_diamond ci_dice ci_lemon ci_seven ci_star',
  10: ' '.join(f'cr_{c}_{i}' for c in ('chili', 'corn', 'durian', 'pumpkin') for i in range(5)),
  11: ' '.join(f'cr_{c}_{i}' for c in ('rice', 'sunflower', 'tomato', 'watermelon') for i in range(5)),
  20: 'mon_bat mon_dragon mon_ghost mon_golem mon_kingslime mon_knight mon_minotaur mon_naga mon_rat mon_skel mon_slime mon_spider py_bear py_bunny py_cat py_cub'}
for n in range(12, 20): PICK[n] = ' '.join(FISH[(n - 12) * 16:(n - 12) * 16 + (5 if n == 19 else 16)])

def cells(n):
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', f'props6_{n}.jpg')).convert('RGB')).astype(int)
    bgc = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), 0)
    dist = np.sqrt(((a - bgc) ** 2).sum(-1))
    bg = ((a[..., 0] - a[..., 1] > 90) & (a[..., 2] - a[..., 1] > 60)) | (dist < 60)
    fg = ndimage.binary_opening(~bg, iterations=2)
    lab, k = ndimage.label(ndimage.binary_dilation(fg, iterations=10))
    R, C = GRID.get(n, (4, 4)); H, W = a.shape[:2]; groups = {}
    for i, sl in enumerate(ndimage.find_objects(lab)):
        m = (lab[sl] == i + 1) & fg[sl]; cnt = m.sum()
        if cnt < 400: continue
        cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
        groups.setdefault((int(cy * R / H), int(cx * C / W)), []).append((cnt, i + 1, sl[0].start, sl[0].stop))
    alpha = np.clip((dist - 70) / 50, 0, 1); alpha[ndimage.binary_erosion(~bg, iterations=2)] = 1; out = []
    for key in sorted(groups):
        big = max(groups[key])   # labels sit below (or above) the picture: keep only pieces level with the biggest one
        ids = [g[1] for g in groups[key] if g[0] > 0.04 * big[0] and big[2] <= (g[2] + g[3]) / 2 <= big[3]]
        keep = np.isin(lab, ids) & ~bg
        if n >= 12:   # a label glued on by the dilation: keep only the biggest band of rows
            rows = keep.sum(1); on = np.r_[0, (rows > 0).astype(int), 0]; st = np.flatnonzero(np.diff(on) == 1); en = np.flatnonzero(np.diff(on) == -1)
            b = max(zip(st, en), key=lambda r: rows[r[0]:r[1]].sum()); keep[:b[0]] = False; keep[b[1]:] = False
        ys, xs = np.nonzero(keep); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        out.append(Image.fromarray(np.dstack([a[y0:y1, x0:x1], alpha[y0:y1, x0:x1] * keep[y0:y1, x0:x1] * 255]).astype(np.uint8), 'RGBA'))
    return out

def main(preview=None):
    S = json.load(open(os.path.join(A, 'atlas.json')))['sprites']; pieces = {}
    for n, names in PICK.items():
        names = names.split(); got = cells(n)
        assert len(got) == len(names), (n, len(got), len(names))
        for name, im in zip(names, got): assert name in S, name; pieces[name] = im
    if preview:
        P = Image.new('RGBA', (16 * 130, (len(pieces) + 15) // 16 * 150), (60, 120, 60, 255))
        for i, (name, im) in enumerate(pieces.items()):
            x, y, w, h = S[name]; s = min(120 / w, 120 / h, 2.5); t = fit(im, max(1, int(w * s)), max(1, int(h * s))); P.paste(t, ((i % 16) * 130, (i // 16) * 150), t)
        P.save(preview); return
    at = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
    for name, im in pieces.items():
        x, y, w, h = S[name]; at.paste(fit(im, w, h), (x, y))
    at.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=92, method=6); print('replaced', len(pieces), 'atlas', at.size)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
