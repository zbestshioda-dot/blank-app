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
        'V1': ['w_escoot_s', 'w_escoot_f', 'w_escoot_b', 'w_vespa_s', 'w_vespa_f', 'w_vespa_b', 'w_cub_s', 'w_cub_f', 'w_cub_b', 'w_delivery_s', 'w_delivery_f', 'w_delivery_b'],
        'V2': ['w_dirt_s', 'w_dirt_f', 'w_dirt_b', 'w_cafe_s', 'w_cafe_f', 'w_cafe_b', 'w_cruiser_s', 'w_cruiser_f', 'w_cruiser_b', 'w_sport_s', 'w_sport_f', 'w_sport_b'],
        'V3': ['w_mini_s', 'w_mini_f', 'w_mini_b', 'w_sedan_s', 'w_sedan_f', 'w_sedan_b', 'w_pickup_s', 'w_pickup_f', 'w_pickup_b', 'w_van_s', 'w_van_f', 'w_van_b'],
        'V4': ['w_suv_s', 'w_suv_f', 'w_suv_b', 'w_sports_s', 'w_sports_f', 'w_sports_b', 'w_taxi_s', 'w_taxi_f', 'w_taxi_b', 'w_police_s', 'w_police_f', 'w_police_b'],
        'V5': ['w_lambo_s', 'w_lambo_f', 'w_lambo_b', 'w_mclaren_s', 'w_mclaren_f', 'w_mclaren_b', 'w_phantom_s', 'w_phantom_f', 'w_phantom_b', 'w_porsche_s', 'w_porsche_f', 'w_porsche_b'],
        'V6': ['w_jag_s', 'w_jag_f', 'w_jag_b', 'w_spider_s', 'w_spider_f', 'w_spider_b', 'w_heli_s', 'w_heli_f', 'w_heli_b', 'w_heli2_s', 'w_heli2_f', 'w_heli2_b'],
        'V7': ['w_sleigh_s', 'w_sleigh_f', 'w_sleigh_b', 'w_limo_s', 'w_limo_f', 'w_limo_b', 'w_ufo_s', 'w_ufo_f', 'w_ufo_b', 'w_bicycle_s', 'w_bicycle_f', 'w_bicycle_b'],
        'V8': ['w_tuktuk_s', 'w_tuktuk_f', 'w_tuktuk_b', 'w_samlor_s', 'w_samlor_f', 'w_samlor_b', 'w_saleng_s', 'w_saleng_f', 'w_saleng_b', 'w_songthaew_s', 'w_songthaew_f', 'w_songthaew_b'],
        'V9': ['w_etaen_s', 'w_etaen_f', 'w_etaen_b', 'w_golf_s', 'w_golf_f', 'w_golf_b', 'w_atv_s', 'w_atv_f', 'w_atv_b', 'w_foodtruck_s', 'w_foodtruck_f', 'w_foodtruck_b'],
        'V10': ['w_kei_s', 'w_kei_f', 'w_kei_b', 'w_mlimo_s', 'w_mlimo_f', 'w_mlimo_b', 'w_msword_s', 'w_msword_f', 'w_msword_b', 'w_mstaff_s', 'w_mstaff_f', 'w_mstaff_b'],
        'V11': ['w_mcloud_s', 'w_mcloud_f', 'w_mcloud_b', 'w_mcarpet_s', 'w_mcarpet_f', 'w_mcarpet_b', 'w_mbroom_s', 'w_mbroom_f', 'w_mbroom_b', 'w_mlotus_s', 'w_mlotus_f', 'w_mlotus_b'],
        'V12': ['w_mhover_s', 'w_mhover_f', 'w_mhover_b', 'w_msaucer_s', 'w_msaucer_f', 'w_msaucer_b', 'w_mduck_s', 'w_mduck_f', 'w_mduck_b'],
        'T': ['tx_rock', 'tx_cu', 'tx_ag', 'tx_au', 'tx_di', 'i_gift1', 'i_gift2', 'i_ball', 'i_lantern', 'i_cake', 'w_sleigh_s'],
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
        'FA': ['f_bookshelf_wide', 'f_clock', 'f_floorlamp', 'f_vase', 'f_plant', 'f_sofa_red', 'f_tv', 'f_bed_pink', 'f_aquarium', 'f_pictures', 'f_guitar', 'f_bath'],   # 🏠 home furniture 1
        'FB': ['f_rug_round', 'f_rug_blue', 'f_cactus', 'f_plant2', 'f_table_chairs', 'f_round_table', 'f_bookshelf', 'f_laptop_desk', 'f_wardrobe', 'f_mirror', 'f_armchair', 'f_bunk'],
        'FC': ['f_coffee', 'f_wine_rack', 'x_lsofa', 'x_sofa2', 'x_tv', 'x_rtable', 'x_beanbag', 'x_rocker', 'x_sideboard', 'x_aquarium', 'x_flamp', 'x_fan'],
        'RA': ['f_reception', 'f_reception2', 'f_cashdesk', 'f_counter2', 'f_display', 'f_clothes_rack', 'f_shoe_rack', 'f_shelf_c', 'f_shelf_jars', 'f_shelf_pots', 'f_books', 'f_welcome'],   # 🏪 public rooms (shops, office, hospital…)
        'RB': ['f_desk', 'f_police_desk', 'f_office_chair', 'f_chair', 'f_filing_grey', 'f_cabinet', 'f_cabinet2', 'f_drawer', 'f_locker', 'f_corkboard', 'f_bench', 'f_bench_back'],
        'RC': ['f_bed_hosp', 'f_iv', 'f_wheelchair', 'f_firstaid', 'f_extinguisher', 'f_water', 'f_bed_blue', 'f_bunk2', 'f_table_chairs2', 'f_rug_red', 'f_window', 'f_window_flower'],
        'RD': ['f_counter_oven', 'f_counter_micro', 'f_stove', 'f_stove_pot', 'f_fridge', 'f_sink', 'f_toilet', 'f_shower'],   # 4x2
        'MN': ['mon_slime', 'mon_bat', 'mon_rat', 'mon_skel', 'mon_spider', 'mon_golem', 'mon_ghost', 'mon_naga', 'mon_knight', 'mon_kingslime', 'mon_minotaur', 'mon_dragon'],   # ⚔️ dungeon monsters
        'IA': ['', 'x_drinkfridge', 'x_plant', 'x_wclock', 'x_aircon', 'x_coatrack', 'x_magrack', 'x_fern', 'x_safe', 'x_bankcounter', 'x_vault', 'x_atm'],   # 🏢 public-building interiors (17 Dec), prompts: tools/sheets/interior_prompts_rustic.md; '' = already re-drawn in an earlier set
        'IB': ['x_storage', 'x_mshelf2', 'x_water', 'x_crate', 'x_fruit', 'x_eggs', 'x_cart2', 'x_drum', 'x_tires2', 'x_pcdesk2', 'x_lockers', 'x_helmets'],
        'IC': ['x_moto', 'x_tirerack2', 'x_airpump', 'x_cardesk', 'x_keys', 'x_tools', '', '', 'x_mshelf', '', 'x_seeds', 'x_barrow'],
        'ID': ['x_bucket2', 'x_jack', 'x_ghose', 'x_ladder2', 'x_shoes', 'x_bags', 'x_cashdesk', 'x_mirror', 'x_curtain', 'x_clothes', 'x_mannequin2', 'x_mannequin3'],
        'IE': ['x_hats', 'x_jewelcase', 'x_hats2', 'x_fabric', 'x_pos', 'x_coffeebar', 'x_counter', 'x_cakecase', '', 'x_menu', 'x_bell', ''],
        'IF': ['x_hood', 'x_oven', 'x_souppot', 'x_prep', 'x_sink', 'x_breadrack', 'x_tray', 'x_freezer', 'x_ice', 'x_ext', 'x_dishrack', ''],
        'IG': ['x_medcab', 'x_medfridge', 'x_waitseats', 'x_wheelchair2', 'x_iv', 'x_monitor', 'x_stretcher', 'x_xray', 'x_clock', 'x_shelf_s', 'x_board', 'x_tdesk'],
        'IH': ['x_globe', 'x_cubby', 'x_locker', 'x_pdesk', 'x_radio', 'x_cuffs', 'x_alarm', 'x_metaldoor', 'x_cones', 'x_barricade'],
        'JA': ['mh_portrait', 'mh_map', 'mh_clock', 'mh_podium', 'mh_flag', 'mh_chair', 'mh_desk', 'mh_shelf', 'mh_safe', 'mh_reception', 'mh_sofa', 'mh_tea'],
        'JB': ['mh_meet', 'mh_carpet', 'mh_pillar', 'mh_box', 'mh_palm', 'mh_lamp', 'gr_spray', 'gr_tires', 'gr_neon', 'gr_chest', 'gr_compressor', 'gr_lift'],
        'JC': ['gr_bench', 'gr_buckets', 'x_treadmill', 'x_ebike', 'x_wbench', 'x_yoga', 'cl_mail', 'cl_counter', 'cl_board', 'cl_elev', 'cl_parcel', 'cl_gate'],
        'JD': ['cs_rug_loft', 'cl_sofa', 'cl_table', 'cl_lamp', 'cl_plant', 'cl_water', 'cu_bathdoor', 'cu_kitchen', 'cu_fridge', 'cu_ac', 'cu_window', 'cu_balcony'],
        'JE': ['cu_wardrobe', 'cs_rug_min', 'cs_sofa_min', 'cs_bed_min', 'cu_desk', 'cu_tv', 'cu_dining', 'cu_shoes', 'i_rice_sack', 'i_poster', 'i_clock', 'i_hanging'],
        'JF': ['i_calendar', 'c_cashier', 'c_hotdog', 'c_coffee', 'c_fridge', 'c_icebox', 'c_chips', 'c_noodles', 'c_bread', 'c_cans', 'c_atm', 'c_umbrella'],
        'JG': ['c_rug1', 'c_clock', 'c_cctv', 'c_deli', 'c_toiletry', 'c_freezer', 'c_fruit', 'c_cart', 'c_water', 'c_rug2', 'c_lottery', 'c_safe'],
        'JH': ['c_giftcards', 'c_shelfred', 'c_hotdog2', 'c_icecream', 'c_stool', 'c_fan', 'c_cups', 'c_bags', 'c_boxes', 'c_mop', 'c_bin', 'c_notice'],
        'JI': ['x_flowerfridge', 'x_flowers', 'x_vases', 'x_ferns', 'flowerbed2', 'x_tree', 'x_hosereel', 'x_barstool', 'x_dryer', 'ad_claw', 'ad_counter', 'ad_token'],
        'JJ': ['ad_race', 'ad_hoop', 'ad_dance', 'ad_pinball', 'ad_mole', 'ad_hockey', 'ad_ballpit', 'ad_slide', 'ad_mat', 'ad_blocks', 'ad_cannon', 'ad_bench'],
        'JK': ['l_ladder', 'l_catalog', 'l_board', 'l_safe', 'x_bookshelf', 'l_rug', 'l_typedesk', 'l_case', 'l_news', 'x_alamp', 'l_books', 'l_gramo'],
        'JL': ['br_neon', 'br_shelf', 'br_counter', 'br_fridge', 'br_tap', 'br_dart', 'br_stool', 'br_stage', 'br_speaker', 'br_mic', 'br_table', 'br_pool'],
        'JM': ['br_sofa', 'br_lamp', 'br_barrel', 'bk_sign', 'bk_breadrack', 'bk_oven', 'bk_counter', 'bk_cakecase', 'bk_fridge', 'bk_table', 'bk_display', 'bk_display2'],
        'JN': ['bk_plant', 'bk_menu', 'cz_sign', 'cz_cashier', 'cz_slot1', 'cz_slot3', 'cz_slot2', 'cz_bar', 'cz_carpet', 'cz_roulette', 'cz_bj', 'cz_hilo'],
        'JO': ['cz_poker', 'cz_palm', 'cz_armchair', 'cz_chips'],   # 🏢 interiors set 2: tools/sheets/interior_prompts_rustic2.md
        'X': ['well'] + [''] * 11,   # village extras sheet: only the well has a place in town so far
        'S1': ['fence_white', 'wall_stone', 'fence_iron', 'fence_post', 'trafficlight', 'o_fountain', 'o_fountain3', 'o_noticeboard', 'i_bin_yellow', 'i_bin_blue', 'o_bin_green', 'o_bin'],   # 🏙️ street set in the new buildings' style (21 Dec): tools/sheets/street_prompts_bld.md, bright magenta background
        'S3': ['o_lampball', 'o_lamp', 'o_lantern', 'o_bollard'],   # 4x1 tall cells, street lights (21 Dec)
        'S2': ['bn_wood_f', 'bn_wood_b', 'bn_wood_r', 'bn_wood_l', 'bn_stone_f', 'bn_stone_b', 'bn_stone_r', 'bn_stone_l'],   # 4x2, benches.webp
        'F': ['rb_barn', 'rb_coop', 'rb_sty', 'rp_trough', 'rp_hay', 'wheelbarrow', 'rock', 'tuft', 'gnome', 'xb_lighthouse', 'o_signboard', 'i_shopsign']}
ROWS = {'S3': 1, 'S2': 2, 'JO': 1, 'RD': 2, 'K': 2, 'O': 2, 'Q': 2, 'V12': 3}
COLS = {k: 3 for k in ['V%d' % i for i in range(1, 13)]}   # vehicle sheets: one vehicle a row (side · front · back)
TILE = {'fence_white', 'rf_h', 'fence_iron', 'wall_stone'}   # pieces laid in a row: copies fill the whole box so neighbours meet
GLOW = {'o_lampball', 'o_lamp', 'o_lantern', 'hy_lantern', 'w_krathong', 'tx_gate', 'ad_neon', 'w_ufo_s', 'w_ufo_f', 'w_ufo_b'}
CROPX = {'gr_lift': (.3, .7), 'ad_race': (0, .55)}   # wide new art in a tall old box: keep only this part (post / cabinet)
ONE = {'rf_open_l', 'rf_open_r'}   # a stray post drawn beside the open gate: keep only the gate
def cut(a, bg, name):   # sheets on a plain magenta-red background (nothing in the art uses it): every enclosed patch of it is a gap too
    if bg[1] < 90 and bg[0] > 200 and bg[2] > 200: near = (a[..., 1] < np.minimum(a[..., 0], a[..., 2]) - 90)   # bright magenta (#ff00ff) sheets
    else: near = None
    dist = np.abs(a - bg).sum(2); near = near if near is not None else (dist < 80) & ((a[..., 2] - a[..., 1] > 14) if bg[0] > bg[2] else (a[..., 2] - np.maximum(a[..., 0], a[..., 1]) > 40))   # pink-red background: blue above green (red paint is not) · blue background (set G): blue well above red and green
    lab, n = ndimage.label(near); sz = ndimage.sum(near, lab, range(1, n + 1)) if n else []
    gone = np.isin(lab, (np.nonzero(np.asarray(sz) > 40)[0] + 1).tolist())
    if name == 'tx_mush': gone |= (a[..., 2] - a[..., 0] > 40) & (a[..., 1] > a[..., 0] - 12)   # lavender glow over the blue (caps are violet: green < red)
    if name in GLOW and bg[2] > bg[0]: gone |= a[..., 2] - np.maximum(a[..., 0], a[..., 1]) > 6   # glow over the blue: bluish blend pixels go
    elif name in GLOW: gone |= (a[..., 0] - a[..., 1] > 30) & (a[..., 2] - a[..., 1] > -40)   # the lamps' soft glow over the red: pink blend pixels go
    rgba = np.dstack([a, np.where(gone, 0, 255)]).astype(np.uint8)
    op = rgba[..., 3] > 0; lab, n = ndimage.label(ndimage.binary_dilation(op, iterations=4))
    if n: sz = ndimage.sum(op, lab, range(1, n + 1)); rgba[~np.isin(lab, (np.nonzero(sz >= sz.max() * (.6 if name in ONE else .12))[0] + 1).tolist()) & op] = 0   # the object (a café set's chairs too), no specks
    rgba = clean(rgba, bg, rim=1, hole=0); c = Image.fromarray(rgba); return c.crop(c.getbbox())
J = json.load(open(os.path.join(A, 'atlas.json'))); im = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
BJ = json.load(open(os.path.join(A, 'benches.json'))); bim = Image.open(os.path.join(A, 'benches.webp')).convert('RGBA')   # 🪑 named benches live in their own small sheet
for key in sys.argv[1:] or ['A']:
    S = Image.open(os.path.join(R, 'tools', 'sheets', f'props_hud_{key}.jpg')).convert('RGB'); W, H = S.size; nc = COLS.get(key, 4); cw, ch = W / nc, H / ROWS.get(key, 4 if key in COLS else 3)
    a = np.asarray(S).astype(int); bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0)
    for i, name in enumerate(SETS[key]):
        r, c = divmod(i, nc); p = cut(a[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)], bg, name)
        if name in CROPX: a0, a1 = CROPX[name]; p = p.crop((round(p.width * a0), 0, round(p.width * a1), p.height)); p = p.crop(p.getbbox())
        if os.environ.get('PROP_DUMP'): p.save(os.path.join(os.environ['PROP_DUMP'], f'pr_{key}_{i:02d}.png'))
        dst = im
        if name in BJ['s']: dst = bim; x, y, w, h = BJ['s'][name][:4]
        elif not name: continue
        elif name not in J['sprites']: print('no sprite', name); continue
        else: x, y, w, h = J['sprites'][name][:4]
        if name in TILE:   # scale to the box height, repeat, stretch the row to the box width
            pw = max(1, round(p.width * h / p.height)); n = max(1, round(w / pw)); one = p.resize((pw, h), Image.LANCZOS)
            row = Image.new('RGBA', (pw * n, h)); [row.paste(one, (k * pw, 0)) for k in range(n)]; q = row.resize((w, h), Image.LANCZOS)
        else:
            if name[:2] in ('b_', 'h_', 'v_', 'w_') or name[:3] == 'bn_':   # buildings: stretch up to 15% toward the old footprint's shape, so the art fills its lot
                k = (w / h) / (p.width / p.height); c = 1.45 if name[:3] == 'bn_' else 1.15; k = min(max(k, 1 / c), c);   # benches: end views squeeze more to stay full length p = p.resize((max(1, round(p.width * k)), p.height), Image.LANCZOS)
            s = min(w / p.width, h / p.height); q = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
        dst.paste((0, 0, 0, 0), (x, y, x + w, y + h)); dst.paste(q, (x + (w - q.width) // 2, y + h - q.height), q)
bim.save(os.path.join(A, 'benches.webp'), 'WEBP', quality=92, method=6)
im.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=80, alpha_quality=80, method=6)   # q80 like the other atlas tools (15 Dec)
print('atlas', im.size)
