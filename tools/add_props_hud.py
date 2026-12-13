"""Outdoor props for the wood HUD theme (user sheets, 13 Dec) -> the old sprites' boxes in assets/atlas.webp (same atlas size: no extra load).
  tools/sheets/props_hud_<SET>.jpg : 4x3 objects on a plain magenta-red background, order + names in tools/sheets/outdoor_prompts_hud.md
    python3 tools/add_props_hud.py A [B ...] && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump AV in game.js)
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
R = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(R, 'public', 'assets')
sys.path.insert(0, os.path.dirname(__file__)); from defringe import clean
SETS = {'A': ['fence_white', 'rf_h', 'rf_post', 'fence_post', 'fence_iron', 'wall_stone', 'gate_iron', 'o_lampball', 'o_lamp', 'o_lantern', 'o_bollard', 'trafficlight'],
        'B': ['i_bin_yellow', 'i_bin_blue', 'o_bin_green', 'o_bin', 'postbox', 'o_mailbox', 'signpost', 'o_hydrant', 'o_phonebooth', 'o_newsbox', 'manhole', 'i_cone'],
        'C': ['o_flowerbed', 'flowerbed', 'flowerbox', 'o_planter', 'o_lplanter', 'o_potflower', 'o_tulips', 'o_roses', 'o_potpalm', 'o_hangbasket', 'o_cactus', 'x_bonsai'],
        'D': ['o_bench', 'o_stonebench', 'o_woodtable', 'x_cafeset', 'o_parasol', 'o_parasol2', 'o_shelter2', 'o_pergola', 'o_rosearch', 'o_wedarch', 'o_noticeboard', 'o_bikerack'],
        'E': ['kiosk', 'cartstall', 'foodtruck', 'icecream', 'o_flowercart', 'vending', 'x_vending', 'o_fountain', 'o_fountain2', 'o_fountain3', 'o_drinkfount', 'o_birdstatue'],
        'G': ['xt_spirit', 'w_lotus', 'w_lotus2', 'w_krathong', 'w_lantern', 'hb_dry', 'hb_fruit', 'hb_clump', 'hb_young', 'hb_leaves', 'hh_house', 'hy_tent'],   # on a blue background (pink lotus)
        'P': ['cz_rope', 'ad_neon', 'o_catstatue', 'o_cave', 'i_crate_apple', 'i_crate_carrot', 'i_pricestand', 'hb_sash', 'l_sign', 'cart', 'py_gold', 'stump'],
        'Q': ['bn_wood_f', 'bn_wood_b', 'bn_wood_r', 'bn_wood_l', 'bn_stone_f', 'bn_stone_b', 'bn_stone_r', 'bn_stone_l'],   # 4x2, benches.webp
        'R': ['v_red_side', 'v_red_front', 'v_red_back', 'car_blue', 'v_blue_side', 'v_blue_front', 'v_blue_back', 'car_green', 'v_taxi_side', 'v_taxi_front', 'v_taxi_back', 'taxi'],
        'S': ['v_yellow_side', 'v_yellow_front', 'v_yellow_back', 'v_bus_side', 'v_police_side', 'v_police_front', 'v_police_back', 'v_bus_front', 'v_amb_side', 'v_amb_front', 'v_amb_back', 'v_bus_back'],
        'L': ['b_toolshop_f', 'b_showroom_f', 'b_school2_f', 'b_bank2_f', 'b_market2_f', 'b_hospital2_f', 'b_flower2_f', 'b_police2_f', 'b_fire2_f', 'b_furnshop_f', 'b_salon_f', 'b_library_f'],
        'M': ['b_factory_f', 'b_cafe2_f', 'b_kitchen_f', 'b_rider2_f', 'b_fishstall_f', 'b_mayorhome', 'b_boutique_f', 'b_casino_f', 'b_cs1_f', 'b_cs2_f', 'b_garage', 'b_gas_f'],
        'N': ['h_cottage1_f', 'h_gable_red_f', 'h_gable_blue_f', 'h_cottage3_f', 'h_cottage2_f', 'h_cottage4_f', 'b_cs4_f', 'b_pet1_f', 'b_gym1_f', 'b_pet2_f', 'b_bakery', 'b_bar_f'],
        'O': ['b_tower_f', 'b_condo', 'b_fortune_f', 'b_arcade_f', 'b_playland_f', 'b_clawbooth_f', 'b_photobooth_f'],   # 4x2, tall cells
        'H': ['i_open', 'o_aboard', 'x_aboard2', 'i_bike', 'o_signpost4', 'rf_gate', 'rf_open_l', 'rf_open_r', 'gate_wood_l', 'gate_wood_r', 'o_mural_sea', 'o_mural_cat'],
        'I': ['rp_eggs', 'rp_bucket', 'rp_milkcan', 'rp_water', 'rp_mud', 'rp_sign', 'crate', 'barrel', 'br_barrel2', 'x_workbench', 'x_toolbox', 'hy_cooler'],
        'J': ['hy_chairs', 'hy_jar', 'hy_jar2', 'hy_spirit', 'hy_puddle', 'hy_lantern', 'hy_wreath', 'x_orchids', 'gnome2', 'o_mural_flower'],   # blue background, 10 cells
        'K': ['tx_bush', 'tx_skull', 'tx_mush', 'tx_puddle', 'tx_cart', 'tx_sign', 'tx_gate', 'tx_tree'],   # blue background, 4x2
        'F': ['rb_barn', 'rb_coop', 'rb_sty', 'rp_trough', 'rp_hay', 'wheelbarrow', 'rock', 'tuft', 'gnome', 'xb_lighthouse', 'o_signboard', 'i_shopsign']}
ROWS = {'K': 2, 'O': 2, 'Q': 2}
TILE = {'fence_white', 'rf_h', 'fence_iron', 'wall_stone'}   # pieces laid in a row: copies fill the whole box so neighbours meet
GLOW = {'o_lampball', 'o_lamp', 'o_lantern', 'hy_lantern', 'gnome2', 'tx_gate', 'ad_neon'}
def cut(a, bg, name):   # sheets on a plain magenta-red background (nothing in the art uses it): every enclosed patch of it is a gap too
    dist = np.abs(a - bg).sum(2); near = (dist < 80) & ((a[..., 2] - a[..., 1] > 14) if bg[0] > bg[2] else (a[..., 2] - np.maximum(a[..., 0], a[..., 1]) > 40))   # pink-red background: blue above green (red paint is not) · blue background (set G): blue well above red and green
    lab, n = ndimage.label(near); sz = ndimage.sum(near, lab, range(1, n + 1)) if n else []
    gone = np.isin(lab, (np.nonzero(np.asarray(sz) > 40)[0] + 1).tolist())
    if name == 'tx_mush': gone |= (a[..., 2] - a[..., 0] > 40) & (a[..., 1] > a[..., 0] - 12)   # lavender glow over the blue (caps are violet: green < red)
    if name in GLOW and bg[2] > bg[0]: gone |= a[..., 2] - np.maximum(a[..., 0], a[..., 1]) > 6   # glow over the blue: bluish blend pixels go
    elif name in GLOW: gone |= (a[..., 0] - a[..., 1] > 30) & (a[..., 2] - a[..., 1] > -40)   # the lamps' soft glow over the red: pink blend pixels go
    rgba = np.dstack([a, np.where(gone, 0, 255)]).astype(np.uint8)
    op = rgba[..., 3] > 0; lab, n = ndimage.label(ndimage.binary_dilation(op, iterations=4))
    if n: sz = ndimage.sum(op, lab, range(1, n + 1)); rgba[~np.isin(lab, (np.nonzero(sz >= sz.max() * .12)[0] + 1).tolist()) & op] = 0   # the object (a café set's chairs too), no specks
    rgba = clean(rgba, bg, rim=1, hole=0); c = Image.fromarray(rgba); return c.crop(c.getbbox())
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
BJ = json.load(open(os.path.join(A, 'benches.json'))); bim = Image.open(os.path.join(A, 'benches.webp')).convert('RGBA')   # 🪑 named benches live in their own small sheet
for key in sys.argv[1:] or ['A']:
    S = Image.open(os.path.join(R, 'tools', 'sheets', f'props_hud_{key}.jpg')).convert('RGB'); W, H = S.size; cw, ch = W / 4, H / ROWS.get(key, 3)
    a = np.asarray(S).astype(int); bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0)
    for i, name in enumerate(SETS[key]):
        r, c = divmod(i, 4); p = cut(a[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)], bg, name)
        if os.path.isdir('/tmp/claude-0'): p.save(f'/tmp/claude-0/s/693433686113/scratchpad/pr_{key}_{i:02d}.png')
        dst = im
        if name in BJ['s']: dst = bim; x, y, w, h = BJ['s'][name][:4]
        elif name not in J['sprites']: print('no sprite', name); continue
        else: x, y, w, h = J['sprites'][name][:4]
        if name in TILE:   # scale to the box height, repeat, stretch the row to the box width
            pw = max(1, round(p.width * h / p.height)); n = max(1, round(w / pw)); one = p.resize((pw, h), Image.LANCZOS)
            row = Image.new('RGBA', (pw * n, h)); [row.paste(one, (k * pw, 0)) for k in range(n)]; q = row.resize((w, h), Image.LANCZOS)
        else:
            if name[:2] in ('b_', 'h_', 'v_') or name[:3] == 'bn_':   # buildings: stretch up to 15% toward the old footprint's shape, so the art fills its lot
                k = (w / h) / (p.width / p.height); c = 1.45 if name[:3] == 'bn_' else 1.15; k = min(max(k, 1 / c), c);   # benches: end views squeeze more to stay full length p = p.resize((max(1, round(p.width * k)), p.height), Image.LANCZOS)
            s = min(w / p.width, h / p.height); q = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
        dst.paste((0, 0, 0, 0), (x, y, x + w, y + h)); dst.paste(q, (x + (w - q.width) // 2, y + h - q.height), q)
bim.save(os.path.join(A, 'benches.webp'), 'WEBP', quality=92, method=6)
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=92, method=6)
print('atlas', im.size)
