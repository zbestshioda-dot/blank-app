"""☕ Warm furniture redraw (user sheets 18 Dec; 6 = warehouse, 7 = hospital/office redo): put the new warm-toned furniture over the old cold/neon ones in the atlas.
Each sheet tools/sheets/furn_warm<N>.jpg is a 4x4 grid on a beige background; MAP says which atlas sprites each cell replaces.
The new picture is fitted inside the old sprite's rectangle (same size, bottom-centred), so nothing in the game moves.

    python3 tools/swap_furn_warm.py          (keeps the original once in tools/art_src/atlas_pre_furnwarm.webp)
    node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   then bump AV in public/game.js
"""
import json, os, shutil
import numpy as np
from PIL import Image
from scipy import ndimage as nd

R = os.path.join(os.path.dirname(__file__), '..')
A = os.path.join(R, 'public', 'assets')
MAP = {   # sheet: {cell (row-major 0..15): [atlas sprites]}
    1: {0: ['f_filing_grey'], 1: ['x_locker'], 2: ['x_lockers'], 3: ['f_office_chair'], 4: ['x_vending'], 5: ['c_fridge', 'br_fridge', 'bk_fridge'],
        6: ['f_water', 'cl_water'], 7: ['x_aircon', 'cu_ac'], 8: ['x_safe', 'c_safe', 'l_safe', 'mh_safe'], 9: ['x_vault'], 10: ['x_atm', 'c_atm'],
        11: ['x_pcdesk2', 'f_laptop_desk'], 13: ['c_cctv'], 14: ['f_extinguisher', 'x_ext'], 15: ['c_fan', 'x_fan']},
    2: {1: ['f_bed_hosp'], 2: ['x_iv'], 3: ['x_wheelchair2'], 4: ['x_monitor'], 6: ['f_firstaid'], 7: ['x_medcab'], 8: ['x_waitseats'], 9: ['x_pdesk'],
        12: ['x_stretcher'], 15: ['i_bin_blue']},
    3: {0: ['f_stove'], 1: ['x_oven'], 2: ['f_stove_pot'], 3: ['bk_oven'], 4: ['x_hood'], 5: ['f_fridge', 'cu_fridge'], 6: ['x_freezer'], 7: ['c_freezer', 'c_icebox'],
        8: ['c_hotdog', 'c_hotdog2'], 10: ['c_coffee'], 11: ['c_icecream'], 12: ['x_drinkfridge'], 13: ['c_cashier', 'x_cashdesk'], 14: ['x_dishrack']},
    4: {0: ['ad_token'], 2: ['ad_claw'], 3: ['ad_pinball'], 4: ['ad_dance'], 5: ['cz_slot1', 'cz_slot2'], 6: ['cz_slot3'], 7: ['ad_hockey'], 8: ['ad_neon'],
        9: ['f_bunk'], 10: ['x_gchair'], 11: ['ad_hoop'], 12: ['cz_roulette'], 13: ['cz_poker'], 14: ['x_beanbag'], 15: ['xl_sofab']},
    5: {0: ['f_rug_red'], 1: ['f_rug_blue'], 2: ['f_rug_round'], 3: ['f_welcome'], 4: ['f_sofa_red'], 5: ['f_armchair'], 6: ['f_bed_pink'], 7: ['mh_chair']},
    6: {0: ['x_tires2'], 1: ['x_drum'], 2: ['barrel'], 3: ['i_rice_sack'], 4: ['x_mshelf2'], 5: ['x_crate', 'crate'], 6: ['x_fruit'], 7: ['x_cart2'], 8: ['x_storage'], 9: ['f_cabinet']},
    8: {0: ['f_window'], 1: ['cu_window'], 2: ['f_window_flower']},   # 🪟 windows (sheet 8)
    7: {0: ['f_bed_hosp'], 1: ['x_stretcher'], 2: ['x_monitor'], 3: ['x_medcab'], 4: ['x_waitseats'], 5: ['f_reception2'], 6: ['f_firstaid'], 7: ['i_bin_blue'], 9: ['x_plant'], 10: ['x_fern'],
        11: ['f_reception'], 12: ['f_corkboard'], 13: ['x_magrack'], 14: ['x_coatrack'], 15: ['x_clock', 'x_wclock']},
}


def cells(path):
    im = Image.open(path).convert('RGB'); a = np.array(im).astype(int); H, W, _ = a.shape
    bg = np.median(np.r_[a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)], 0)
    for k in range(16):
        y0, x0 = (k // 4) * H // 4, (k % 4) * W // 4; c = a[y0:y0 + H // 4, x0:x0 + W // 4]
        near = np.abs(c - bg).sum(2) < 34
        lab, _ = nd.label(near); edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
        m = ~np.isin(lab, list(edge))
        m = nd.binary_opening(m, iterations=1)
        lab2, n = nd.label(m)
        if n:   # keep the item, drop stray specks
            sz = nd.sum(m, lab2, range(1, n + 1)); keep = [i + 1 for i, s in enumerate(sz) if s > sz.max() * .02]; m = np.isin(lab2, keep)
        al = (nd.gaussian_filter(m.astype(float), .6) * 255).clip(0, 255)
        o = Image.fromarray(np.dstack([c, al]).astype('uint8'), 'RGBA'); bb = o.getbbox()
        yield k, o.crop(bb) if bb else None


def main():
    src = os.path.join(R, 'tools', 'art_src', 'atlas_pre_furnwarm.webp'); os.makedirs(os.path.dirname(src), exist_ok=True)
    if not os.path.exists(src): shutil.copy(os.path.join(A, 'atlas.webp'), src)
    at = Image.open(src).convert('RGBA'); sp = json.load(open(os.path.join(A, 'atlas.json')))['sprites']; n = 0
    for s, m in MAP.items():
        for k, pic in cells(os.path.join(R, 'tools', 'sheets', f'furn_warm{s}.jpg')):
            if k not in m or pic is None: continue
            for name in m[k]:
                x, y, w, h = sp[name]; f = min(w / pic.width, h / pic.height)
                p = pic.resize((max(1, round(pic.width * f)), max(1, round(pic.height * f))), Image.LANCZOS)
                at.paste((0, 0, 0, 0), (x, y, x + w, y + h)); at.alpha_composite(p, (x + (w - p.width) // 2, y + h - p.height)); n += 1
    at.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6); print('replaced', n)


if __name__ == '__main__':
    main()
