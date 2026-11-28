"""Fifth redraw set: street props, plants, store and casino furniture (tools/sheets/props5_1..15.jpg, magenta background).
Each picture is written INTO the old sprite's own atlas slot (same width x height, fitted and bottom-centred), so the atlas
does not grow and nothing costs more to draw. None = picture not used.
    python3 tools/redo_props5.py [preview.png] && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
ROOT = os.path.join(os.path.dirname(__file__), '..'); A = os.path.join(ROOT, 'public', 'assets')
GRID = {4: (2, 4), 10: (2, 4), 15: (1, 2)}   # rows, cols (others 4x4)
PICK = {
  1: 'o_aboard o_bench o_bikerack o_bin o_bin_blue o_bin_green o_birdstatue o_bollard o_bollard2 o_bowlpot o_cactus o_catstatue o_cave o_drinkfount o_flowerbed o_flowercart',
  2: 'o_fountain o_fountain2 o_fountain3 o_gate o_grass o_hangbasket o_hedgecube o_hedgering o_hydrant o_lamp o_lampball o_lantern o_lplanter o_mailbox o_newsbox o_noticeboard',
  3: 'o_parasol o_parasol2 o_pergola o_phonebooth o_planter o_potflower o_potpalm o_pottree o_rosearch o_roses o_shelter o_shelter2 o_signpole o_slide o_stonebench o_stonepot',
  4: 'o_tap o_topiary o_tulips o_wedarch o_woodtable',
  5: 'barrel barrel2 bench bench2 bollard bush bush2 busstop campfire cart cartstall crate deckchair faucet firewood flowerbed',
  6: 'flowerbed2 flowerbox foodtruck fountain gnome gnome2 hay hay2 hedge hose hydrant icecream kiosk ladder lamp lamp2',
  7: 'lamp3 manhole menuboard newsbox noticeboard palm parasol parasol2 phonebooth pine pine2 pond postbox rock sack signpost',
  8: 'stump taxi tent trafficlight tree tree2 tree3 tree4 tuft vending well wheelbarrow tree_cone tree_oak tree_pink tree_pink2',
  9: 'tree_twin tree_white fence_bamboo fence_iron - fence_rope fence_white fence_post gate_wood_l gate_wood_r - - - - - hedge_flower',
  10: '- - - ci_diamond xd_chest -',
  11: 'c_atm c_bags c_baskets c_bin c_board c_boxes c_bread c_cans c_cart c_cashier c_cctv c_chips c_clock c_coffee c_cups c_deli',
  12: 'c_endshelf c_fan c_freezer c_fridge c_fruit c_giftcards c_hotdog c_hotdog2 c_icebox c_icecream c_light c_locker c_lottery c_mop c_napkin c_noodles',
  13: 'c_notice c_rug1 c_rug2 c_safe c_shelfempty c_shelfred c_sign c_soap c_stool c_tap c_toiletry c_umbrella c_water',
  14: 'cz_armchair cz_bar cz_bj cz_carpet cz_cashier cz_chandelier cz_chips cz_hilo cz_palm cz_poker cz_rope cz_roulette cz_sign cz_sign2 cz_slot1 cz_slot2',
  15: 'cz_slot3 cz_table'}
EXTRA = {'ci_chest': 'xd_chest'}   # same picture in a second slot

def cells(n):
    a = np.asarray(Image.open(os.path.join(ROOT, 'tools', 'sheets', f'props5_{n}.jpg')).convert('RGB')).astype(int)
    bgc = np.array([255, 0, 255]); dist = np.sqrt(((a - bgc) ** 2).sum(-1))
    bg = (a[..., 0] - a[..., 1] > 90) & (a[..., 2] - a[..., 1] > 60)
    if n == 6:
        for y0, y1 in ((425, 510), (915, 1040), (1430, 1515), (1935, 2048)): bg[y0:y1] = True   # the English labels under each picture
    fg = ndimage.binary_opening(~bg, iterations=2)
    lab, k = ndimage.label(ndimage.binary_dilation(fg, iterations=10))
    R, C = GRID.get(n, (4, 4)); H, W = a.shape[:2]; groups = {}
    for i, sl in enumerate(ndimage.find_objects(lab)):
        m = lab[sl] == i + 1; cnt = (m & fg[sl]).sum()
        if cnt < 2500: continue
        cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
        groups.setdefault((int(cy * R / H), int(cx * C / W)), []).append((cnt, i + 1))
    alpha = np.clip((dist - 70) / 50, 0, 1); alpha[ndimage.binary_erosion(~bg, iterations=2)] = 1; out = []
    for key in sorted(groups):
        ids = [g[1] for g in groups[key]]
        keep = np.isin(lab, ids) & ~bg
        ys, xs = np.nonzero(keep); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        out.append(Image.fromarray(np.dstack([a[y0:y1, x0:x1], alpha[y0:y1, x0:x1] * keep[y0:y1, x0:x1] * 255]).astype(np.uint8), 'RGBA'))
    return out

def fit(im, w, h):
    s = min(w / im.width, h / im.height); nw, nh = max(1, round(im.width * s)), max(1, round(im.height * s))
    c = Image.new('RGBA', (w, h)); c.paste(im.resize((nw, nh), Image.LANCZOS), ((w - nw) // 2, h - nh)); return c

def main(preview=None):
    J = json.load(open(os.path.join(A, 'atlas.json'))); S = J['sprites']; pieces = {}
    for n, names in PICK.items():
        names = names.split(); got = cells(n)
        assert len(got) == len(names), (n, len(got), len(names))
        for name, im in zip(names, got):
            if name != '-': assert name in S, name; pieces[name] = im
    for k, src in EXTRA.items(): pieces[k] = pieces[src]
    if preview:
        P = Image.new('RGBA', (16 * 130, (len(pieces) + 15) // 16 * 190), (60, 120, 60, 255))
        for i, (name, im) in enumerate(pieces.items()): x, y, w, h = S[name]; t = fit(im, w, h); P.paste(t, ((i % 16) * 130, (i // 16) * 190), t)
        P.save(preview); return
    at = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
    for name, im in pieces.items():
        x, y, w, h = S[name]; at.paste(fit(im, w, h), (x, y))   # paste (not alpha-composite) clears the old picture
    at.save(os.path.join(A, 'atlas.webp'), 'WEBP', quality=92, method=6); print('replaced', len(pieces), 'atlas', at.size)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
