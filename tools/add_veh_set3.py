"""Town traffic (ambulance, bus, police, red car) from tools/sheets/veh3_<n>.jpg (same layout as veh2: side faces RIGHT / front / back).
Each keeps its old side width; front/back use the same scale. Old rectangles cleared, new ones appended.
    python3 tools/add_veh_set3.py   (then: node tools/build_snow_atlas.js; python3 tools/build_half_atlas.py; bump atlas ?v=)
"""
import json
from PIL import Image
from add_veh_set2 import sheet, IMG, JS

PICK = {'amb': (1, 0), 'red': (2, 1), 'bus': (2, 2), 'police': (1, 3)}   # kind: (sheet, row)
NAMES = {'amb': ('v_amb_side', 'v_amb_front', 'v_amb_back'), 'red': ('v_red_side', 'v_red_front', 'v_red_back'),
         'bus': ('v_bus_side', 'v_bus_front', 'v_bus_back'), 'police': ('v_police_side', 'v_police_front', 'v_police_back')}

def main():
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS)); S = data['sprites']
    rows = {n: sheet(n, f'veh3_{n}.jpg') for n in (1, 2)}
    x, y, rowh = 0, data['size'][1] + 2, 0; placed = []
    for kind, (n, r) in PICK.items():
        cells = rows[n][r]
        if kind == 'red': cells = cells[:2] + [rows[1][1][2]]   # sheet 2's back of the red car is a bus: take sheet 1's
        k = S[NAMES[kind][0]][2] / cells[0].width
        for name, im in zip(NAMES[kind], cells):
            old = S.get(name)
            if old: atlas.paste((0, 0, 0, 0), (old[0], old[1], old[0] + old[2], old[1] + old[3]))
            im = im.resize((max(4, round(im.width * k)), max(4, round(im.height * k))), Image.LANCZOS)
            if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
            placed.append((name, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for name, px, py, im in placed: out.paste(im, (px, py), im); S[name] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('placed', [(n, im.size) for n, _, _, im in placed], out.size)

if __name__ == '__main__':
    main()
