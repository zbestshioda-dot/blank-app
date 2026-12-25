"""🕒 Work shifts: the scenes and things of public/shift*.js, cut from tools/sheets/shift/ (prompts: docs/design/shift_prompts*.md).
    python3 tools/cut_shift.py      -> public/assets/shift/<k>_bg.webp (1200x900), <k>.webp (a sheet of its things) + shift.json {name: [sheet, x, y, w, h]}   (then bump SFT_V in public/shift.js)
Things stand on flat magenta, 4 columns x 3 rows, in the order of NAMES. Magenta mixed into an edge or into smoke is taken out again (what is left = the colour, how much = the see-through part).
"""
import json, os
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); S, O = os.path.join(R, 'tools/sheets/shift'), os.path.join(R, 'public/assets/shift')
C = 232   # longest side of a thing
NAMES = {
    'ui': 'gold silver bronze wood bell watch board ticket jar0 jar1 jar2 flame',
    'police': 'card poster permit lens stampg stampr bag tray crowbar mask picks loot',
    'chef': 'pan pot grill mortar chop plate bowl glass burner knife burnt salver',
    'mech': 'tyre batt oil bulb cool brake plug belt spanner jack wiper toolbox',
    'doctor': 'red yellow green clip steth thermo syrup pills drip bandage salt sleep',
    'cashier': 'note20 note100 note500 coin10 coin5 scanner scale receipt pbag cbag coupon drawer',
    'bartender': 'shaker tall stem mug ice lemon soda syrup mint milk fruit cocoa',
    'teacher': 'desk note book books paper stampok stampno star comic plane game hbell',
    'detective': 'ebus eshoe eumb erec ekey ewatch eglove ephone ecup ephoto epill emovie',
    'rider': 'hole puddle crate barrier fbag fbox fcup fparc gate pole banana bush',
    'rancher': 'dog0 dog1 dog2 dog3 sheep0 sheep1 sheep2 sheep3 wolf0 wolf1 wolf2 wolf3',
    'photographer': 'pcat pup pdown pball bouquet gradcap cake phat duck pbell instant album',
    'merchant': 'mwatch mvase mbowl mring mradio mlamp meleph mcam crack rust peel tape',
    'undertaker': 'candle1 candle0 incense garland gshy ghungry gchild ggrump reddrink rice coffin bcat',
    'courier': 'pbox pwide ptall pcrate proll price pvase pbowl pell pcool pgift pfrag',
    'office': 'mug mugx tel telx doc folder pile chart cat chips mirror zmask',
    'beggar': 'gtr khaen drums flute hat0 hat1 hat2 hat3 pup0 pup1 brolly gcoin',
    'thug': 'arm0 arm1 fist palm puff sweat turnb dizzy chili balm champ thbell',
    'templeboy': 'broom leaf0 leaf1 bodhi pile0 pile1 pile2 tbasket doga dogb hen tbell',
    'brahmin': 'bhand point gust conch thread hwater herbs baisri spb spo spg spw',
    'shaman': 'cauld ladle puffg vial rosel turm peafl coco ghgran ghboy ghuncle ghcat',
    'sgoods': 'gwater gmilk gcoffee gjuice gbread gnoodle gchips gchoc gsoap gshamp gtissue gpaste',   # 🏪 the two games of the convenience store (public/storegames.js): its scene = the shelf
    'cga': 'cwheel nut wrench engine beer beerx bgreen bamber logr bbell ladle2 ebowl',   # 🎮 mission games of seven jobs (public/careergames.js): its scene = the river at night
    'cgb': 'fmum forchid fmari frose scpost scpan weight pencase tweez glasss splint thorn',   # its scene = the patient's arm
    'sthings': 'note50 note1000 coin1 coin2 obox tbox gbasket tbin xcan xmilk xchips xbread',   # its scene = the cash drawer
    'study_a': 'srocket sstand spump starget scake sknife srobot scrate slander pstick ptruck sbolt',   # 🎓 the classes at the university (public/classgames*.js): its scene = the school field
    'study_b': 'sjar sbrush saxe sbangle conion cleaf cblood cpond fprint baton pscreen scone',   # its scene = the gap between two cliffs
    'monk': 'mcand0 mcand1 mcand2 mcand3 bowl mallet hbell2 ching lotus0 lotus1 lotus2 censer',
}
RUN = {'rancher'}   # rows of running frames: one frame for the whole row, so that nothing jumps
os.makedirs(O, exist_ok=True)

PURPLE = {'forchid'}   # its own colour is close to the magenta: what is far from the background stays whole
def cut(a, box=None, purple=False):   # one cell -> its picture, magenta gone
    a = a.astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), axis=0); full = min(bg[0], bg[2]) - bg[1]
    al = 1 - np.clip((np.minimum(r, b) - g - 22) / (full - 60), 0, 1); al = np.clip((np.sqrt(((a - bg) ** 2).sum(2)) - 60) / 90, 0, 1) if purple else al; al[al < .06] = 0; al[al > .97] = 1
    rgb = np.clip((a - (1 - al[..., None]) * bg) / np.maximum(al, .08)[..., None], 0, 255)
    p = np.dstack([rgb * al[..., None], al * 255]); solid = al > .3
    ys, xs = np.where(solid.any(1))[0], np.where(solid.any(0))[0]
    if box == 'ask': return ys[0], ys[-1], xs[0], xs[-1]
    if box: ys, xs = box[:2], box[2:]
    p = p[max(0, ys[0] - 2):ys[-1] + 3, max(0, xs[0] - 2):xs[-1] + 3]
    k = C / max(p.shape[:2]); w, h = round(p.shape[1] * k), round(p.shape[0] * k)
    q = np.dstack([np.asarray(Image.fromarray(p[..., i].astype(np.float32), 'F').resize((w, h), Image.BOX if k < .5 else Image.LANCZOS)) for i in range(4)])
    al = np.clip(q[..., 3], 0, 255); rgb = np.clip(q[..., :3] / np.maximum(al, 1)[..., None] * 255, 0, 255); al[al < 10] = 0
    return Image.fromarray(np.dstack([rgb, al]).round().astype(np.uint8), 'RGBA')

at = {}
for k, names in NAMES.items():
    im = np.asarray(Image.open(f'{S}/shift_{k}{"" if k == "ui" else "_things"}.jpg').convert('RGB')); H, W = im.shape[0] // 3, im.shape[1] // 4
    cell = [im[i // 4 * H:i // 4 * H + H, i % 4 * W:i % 4 * W + W] for i in range(12)]; box = [None] * 12
    if k in RUN: B = np.array([cut(c, 'ask') for c in cell]).reshape(3, 4, 4); box = [(int(b[:, 0].min()), int(b[:, 1].max()), int(b[:, 2].min()), int(b[:, 3].max())) for b in B for _ in range(4)]
    pics = [cut(c, b, n in PURPLE) for c, b, n in zip(cell, box, names.split())]; sh = Image.new('RGBA', (4 * (C + 4), sum(max(p.height for p in pics[r * 4:r * 4 + 4]) + 4 for r in range(3)))); y = 0
    for r in range(3):
        row = pics[r * 4:r * 4 + 4]
        if k == 'office' and r == 0:   # the steam over the coffee came out pink
            q = np.asarray(row[0]).astype(float).copy(); m = (q[..., 2] > q[..., 1] + 12); q[m, :3] = q[m, :3].max(-1, keepdims=True); row[0] = Image.fromarray(q.astype(np.uint8), 'RGBA')
        for c, p in enumerate(row): sh.paste(p, (c * (C + 4), y)); at[names.split()[r * 4 + c]] = [k, c * (C + 4), y, p.width, p.height]
        y += max(p.height for p in row) + 4
    sh.save(f'{O}/{k}.webp', quality=86, alpha_quality=92, method=6); print(k, sh.size, os.path.getsize(f'{O}/{k}.webp') // 1024, 'KB')
    if k != 'ui': Image.open(f'{S}/shift_{k}_bg.jpg').convert('RGB').resize((1200, 900), Image.LANCZOS).save(f'{O}/{k}_bg.webp', quality=80, method=6); print('  scene', os.path.getsize(f'{O}/{k}_bg.webp') // 1024, 'KB')
json.dump(at, open(f'{O}/shift.json', 'w'), separators=(',', ':'))
