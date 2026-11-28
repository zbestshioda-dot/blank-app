"""Fourth redraw set (tools/sheets/bld4_1..8.jpg, magenta background, 2 rows each): replaces the map buildings and the 6 house styles.
Each picture becomes '<sprite>_f' at the old sprite's width (map footprint unchanged). To keep the atlas from growing it is written
over the old '_f' slot or the old base slot when it fits, else appended at the bottom.
    python3 tools/redo_buildings4.py && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py
"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from redo_buildings2 import cut, IMG, JS, SH

PICK = {1: ['b_school2', 'b_bank2', 'b_police2', 'b_fire2', 'b_hospital2', 'b_library'],
        2: ['b_market2', 'b_toolshop', 'b_furnshop', 'b_boutique', 'b_salon', 'b_flower2'],
        3: ['b_cafe2', 'b_kitchen', 'b_fishstall', 'b_stilthouse', 'b_barn', 'b_gas'],
        4: ['b_tower', 'b_showroom', 'b_factory', 'b_casino', 'b_rider2', 'b_bar'],
        5: ['b_cs1', 'b_cs2', 'b_cs3', 'b_cs4', 'b_pet2', 'b_pet1'],
        6: ['b_gym1', 'b_gym2', 'b_arcade', 'b_playland', 'b_clawbooth', 'b_photobooth'],
        7: ['b_fortune', 'b_parkgate', 'b_pavilion', 'b_chipkiosk', 'b_slotstall'],
        8: ['h_cottage1', 'h_gable_red', 'h_cottage3', 'h_cottage2', 'h_gable_blue', 'h_cottage4']}

def main(preview=None):
    data = json.load(open(JS)); atlas = Image.open(IMG).convert('RGBA'); S = data['sprites']; pieces = []
    for n, names in PICK.items():
        objs = cut(SH(f'bld4_{n}.jpg'), 12)
        assert len(objs) == len(names), (n, len(objs), [o.size for o in objs])
        for name, im in zip(names, objs):
            w = S[name][2]; pieces.append((name, im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)))
    if preview:
        P = Image.new('RGBA', (8 * 520, (len(pieces) + 7) // 8 * 720), (60, 120, 60, 255))
        for i, (name, im) in enumerate(pieces): P.paste(im, ((i % 8) * 520, (i // 8) * 720), im)
        P.save(preview); return
    clear = lambda r: atlas.paste((0, 0, 0, 0), (r[0], r[1], r[0] + r[2], r[1] + r[3]))
    rest = []
    for name, im in pieces:
        slot = next((S[k] for k in (name + '_f', name) if k in S and S[k][2] == im.width and S[k][3] >= im.height), None)
        if slot is None: rest.append((name, im)); continue
        if name + '_f' in S: clear(S[name + '_f'])
        clear(slot); atlas.paste(im, (slot[0], slot[1])); S[name + '_f'] = [slot[0], slot[1], im.width, im.height]
    x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
    for name, im in rest:
        if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
        placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh if placed else atlas.height)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed:
        if name + '_f' in S: out.paste((0, 0, 0, 0), (S[name + '_f'][0], S[name + '_f'][1], S[name + '_f'][0] + im.width, S[name + '_f'][1] + S[name + '_f'][3]))
        out.paste(im, (px, py)); S[name + '_f'] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, out.height]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('replaced', len(pieces), 'appended', len(placed), 'atlas', out.size)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
