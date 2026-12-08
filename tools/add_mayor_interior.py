"""🏛️ the mayor's residence interior from tools/sheets/mayor_int/ (18 transparent item pictures + the 256 floor/wall tileset):
items -> atlas sprites mh_<key> (trimmed, scaled to their footprint width in tiles), white marble -> fl_mhmarble (2x2 tiles = 96 px).
    python3 tools/add_mayor_interior.py   (then: node tools/build_snow_atlas.js; python3 tools/build_half_atlas.py; bump atlas ?v=)
"""
import json, os
from PIL import Image
from add_veh_set2 import ROOT, IMG, JS
SRC = os.path.join(ROOT, 'tools', 'sheets', 'mayor_int'); T = 48
KEY = {'01': 'desk', '02': 'chair', '03': 'sofa', '04': 'tea', '05': 'meet', '06': 'podium', '07': 'shelf', '08': 'safe', '09': 'reception',
       '10': 'carpet', '11': 'pillar', '12': 'lamp', '13': 'flag', '14': 'map', '15': 'portrait', '16': 'palm', '17': 'box', '18': 'clock'}
FIT = {'chair': .75, 'safe': .8, 'map': .72, 'portrait': .68, 'pillar': .9}   # a little smaller than the footprint says, to sit with the town's furniture
man = json.load(open(os.path.join(SRC, 'manifest.json')))
ims = []
for d in man['decor_items']:
    im = Image.open(os.path.join(SRC, d['file'].split('/')[-1])).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
    W = d['footprint_tiles']['w'] * T * (.9 if d['footprint_tiles']['w'] > 1 else 1.1) * FIT.get(KEY[d['id'][:2]], 1)
    ims.append(('mh_' + KEY[d['id'][:2]], im.resize((round(W), round(im.height * W / im.width)), Image.LANCZOS)))
ts = Image.open(os.path.join(SRC, 'mayor_floor_wall_tileset_256.png')).convert('RGBA')
ims.append(('fl_mhmarble', ts.crop((0, 0, 256, 256)).resize((96, 96), Image.LANCZOS)))
atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS)); S = data['sprites']
x, y, rowh, placed = 0, data['size'][1] + 2, 0, []
for k, im in ims:
    if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
    placed.append((k, x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
for k, px, py, im in placed: out.paste(im, (px, py), im); S[k] = [px, py, im.width, im.height]
data['size'] = [atlas.width, y + rowh]
out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':')); print('placed', len(placed), out.size)
