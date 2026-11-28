"""Seventh redraw set: home / shop furniture (f_), props (x_), bakery, condo, ranch, plush + rings
(tools/sheets/props7_1..19.jpg, magenta background). Pictures are found as blobs (biggest N per sheet, read row by row),
and each is written INTO the old sprite's own atlas slot (fitted, bottom-centred), so the atlas does not grow.
'-' = picture not used (a duplicate, or it did not look right).
    python3 tools/redo_props7.py [preview.png] && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from redo_props5 import fit
ROOT = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(ROOT, 'public', 'assets')
PICK = {
  1: 'f_aquarium f_armchair f_bath f_bed_blue f_bed_hosp f_bed_pink f_bench f_bench_back f_books f_bookshelf f_bookshelf_wide f_bunk f_bunk2 f_cabinet f_cabinet2 f_cactus',
  2: 'f_cashdesk f_chair f_clock f_clothes_rack f_coffee f_corkboard f_counter2 f_counter_micro f_counter_oven f_desk f_display f_drawer f_extinguisher f_filing_grey f_firstaid f_floorlamp',
  3: 'f_fridge f_guitar f_iv f_laptop_desk f_locker f_mirror f_office_chair f_pictures f_plant f_plant2 f_police_desk f_reception f_reception2 f_round_table f_rug_blue f_rug_red',
  4: 'f_rug_round f_shelf_c f_shelf_jars f_shelf_pots f_shoe_rack f_shower f_sink f_sofa_red f_stove f_stove_pot f_table_chairs f_table_chairs2 f_toilet f_tv f_vase f_wardrobe',
  5: 'f_water f_welcome f_wheelchair f_window f_window_flower f_wine_rack -',
  6: 'bk_breadrack bk_cakecase bk_counter bk_display bk_display2 bk_fridge bk_menu bk_oven bk_plant bk_sign bk_table',
  7: 'cl_art cl_board cl_counter cl_elev cl_gate cl_lamp cl_mail cl_parcel cl_plant cl_sofa cl_table cl_water cu_ac cu_balcony cu_bathdoor cu_desk',
  8: 'cu_dining cu_fridge cu_kitchen cu_sbed cu_shoes cu_tv cu_wardrobe cu_window',
  9: 'cs_bed_loft cs_bed_min cs_bed_pink cs_bed_thai cs_rug_loft cs_rug_min cs_rug_pink cs_rug_thai cs_sofa_loft cs_sofa_min cs_sofa_pink cs_sofa_thai',
  10: 'rb_barn rb_coop rb_sty rp_bucket rp_eggs rp_hay rp_milkcan rp_mud rp_sign rp_trough rp_water',
  11: 'py_dino py_duck py_bear py_panda py_star ring_diamond ring_gold ring_silver',
  12: 'x_aboard x_aboard2 x_aircon x_airpump x_alamp x_alarm x_aquarium x_arcade x_arch x_atm x_bags x_bankcounter x_barricade x_barrier x_barrow x_barstool',
  13: 'x_basket x_beanbag x_bell x_bell2 x_bench x_bench2 x_blanket x_board x_bonsai x_bookshelf x_boots x_bouquets x_bread x_breadrack x_bucket x_bucket2',
  14: 'x_buffet x_bunk x_cafeset x_cakecase x_car x_cardesk x_cards x_cart x_cart2 x_cashbox x_cashdesk x_chair x_chest - - x_coatrack',
  15: 'x_coffeebar x_cones x_cot x_counter x_crate x_crib x_cubby x_cuffs x_curtain x_dart x_desk x_dishrack x_dlamp x_drawer2 x_drawers x_drinkfridge',
  16: 'x_drum x_dryer x_easel x_ebike x_eggs x_espresso x_ext x_fabric x_fern x_fan x_firstaid x_fcounter x_ferns x_flamp x_flowerfridge x_flowers',
  17: 'x_freezer x_freezer2 x_fruit x_gaspump x_gchair x_gearbench x_ghose x_globe x_gnome x_hanging x_hats x_hats2 x_hbed x_hbed2 x_heater x_helmets',
  18: 'x_hood x_hosecart x_hosereel x_ice x_iron x_iv x_jack x_jewelcase x_keys x_ladder x_ladder2 x_lamppost x_laundry x_locker x_lockers x_lsofa',
  19: 'x_magrack x_mannequin x_mannequin2 x_mannequin3 x_medcab x_medcart x_medfridge x_menu x_metaldoor x_meter x_microwave x_mirror x_moneycounter - x_mop x_moto'}

DIL = {13: 18, 14: 18, 15: 18}   # sheets where one item is drawn as separate pieces (boots, cafe set, cones)

def cells(n, want):
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', f'props7_{n}.jpg')).convert('RGB')).astype(int)
    bgc = np.median(np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)]), 0)
    dist = np.sqrt(((a - bgc) ** 2).sum(-1))
    bg = ((a[..., 0] - a[..., 1] > 90) & (a[..., 2] - a[..., 1] > 60)) | (dist < 60)
    fg = ndimage.binary_opening(~bg, iterations=2)
    lab, k = ndimage.label(ndimage.binary_dilation(fg, iterations=DIL.get(n, 8)))
    cnt = ndimage.sum(fg, lab, range(1, k + 1)); sl = ndimage.find_objects(lab)
    ids = sorted(np.argsort(-cnt)[:want] + 1, key=lambda i: (sl[i - 1][0].start + sl[i - 1][0].stop) / 2)
    rows, H = [], a.shape[0]   # group into rows by centre height, then left to right
    for i in ids:
        cy = (sl[i - 1][0].start + sl[i - 1][0].stop) / 2
        if rows and cy - rows[-1][0] < H * .11: rows[-1][1].append(i)
        else: rows.append([cy, [i]])
    alpha = np.clip((dist - 70) / 50, 0, 1); alpha[ndimage.binary_erosion(~bg, iterations=2)] = 1; out = []
    for _, r in rows:
        for i in sorted(r, key=lambda i: sl[i - 1][1].start):
            s = sl[i - 1]; keep = (lab[s] == i) & ~bg[s]; ys, xs = np.nonzero(keep)
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            out.append(Image.fromarray(np.dstack([a[s][y0:y1, x0:x1], (alpha[s] * keep * 255)[y0:y1, x0:x1]]).astype(np.uint8), 'RGBA'))
    return out

def main(preview=None):
    S = json.load(open(os.path.join(A, 'atlas.json')))['sprites']; pieces = {}
    for n, names in PICK.items():
        names = names.split(); got = cells(n, len(names))
        assert len(got) == len(names), (n, len(got), len(names))
        for name, im in zip(names, got):
            if name != '-': assert name in S, name; pieces[name] = im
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
