"""Half-body dialogue pictures (tachie): 4 moods per townsperson, transparent, no frame.
    python3 tools/build_tachie.py <folder with the unzipped portraits-batch*/ packs>
In:  <id>/<id>_0[1-4]_<mood>.png (768x768 RGBA, from the portraits-batch zips; kept out of the repo).
Out: public/assets/tachie/<key>_<n|h|s|a>.webp (cropped to the 4 moods' shared box, so moods line up)
     + the head crops in public/assets/pics.webp (list icons, 'pic:<key>'; other cells kept).
Moods: 01 normal, 02 happy/wink, 03 surprised, 04 the character's serious/soft face ([a] lines)."""
import glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(__file__), '..')
OUT = os.path.join(ROOT, 'public', 'assets', 'tachie')
KEY = {'01_joe': 'joe', '02_may': 'may', '03_somjai': 'somjai', '04_dam': 'dam', '05_tonkla': 'tonkla', '06_mprang': 'mprang', '07_nuan': 'nuan',
       '08_choei': 'choei', '09_james': 'james', '10_monk_yen': 'yen', '11_templeboy_tui': 'tui', '12_undertaker_sap': 'sap', '13_mechanic_piak': 'piak',
       '14_thug_siasuea': 'suea', '15_detective_dech': 'det', '16_photographer_focus': 'focus', '17_courier_duan': 'duan', '18_office_napa': 'napa',
       '19_fishing_lek': 'lek', '20_merchant_chai': 'chai', '21_doctor_prae': 'prae', '22_chef_mee': 'mee', '23_rider_tor': 'tor', '24_police_ek': 'ek',
       '25_bartender_ann': 'ann', '26_cashier_nan': 'nan', '27_beggar_juk': 'juk', '28_guide_fah': 'fah', '29_workshop_to': 'to', '30_balloon_pong': 'pong',
       '31_fortune_chandra': 'chantra', '32_pet1_mali': 'mali', '33_pet2_phupha': 'phupha', '34_restaurant_daeng': 'daeng', '35_barber_oh': 'oh',
       '36_plant_saijai': 'saijai', '37_furn_keng': 'keng', '38_policedesk_somsri': 'somsri', '39_school_prasert': 'prasert', '40_cstore1_fon': 'fon',
       '41_cstore2_phum': 'poom', '42_cstore3_prae': 'praeshop', '43_cstore4_yaiboon': 'boon', '44_market_sri': 'sri', '45_estate_jim': 'jim',
       '46_pr_praew': 'praew', '47_condo_praew': 'praewcondo', '48_fashion_mook': 'muk', '49_riderdesk_bank': 'bank', '50_dealer_ohm': 'om', '51_bank_nid': 'nid',
       'coop_khaohom': 'khaohom', 'rain_lungchai': 'umbrella', 'hospital_lungsomchai': 'somchai', 'farm_lungthung': 'thung', 'uni_deansomsri': 'deansomsri', 'fitness_coachbig': 'big',
       # 24 Dec (sheets in tools/sheets/portraits, cut by green_tachie.py ... 1 2 3 4)
       'nurse_kaew': 'kaew', 'office_keng': 'kengoff', 'rider_boy': 'boy', 'beggar_phon': 'phon', 'police_chai': 'chaicop', 'police_daeng': 'daengcop', 'waiter_fon': 'fonserve',
       'lotto_seller': 'lotto', 'shaman_black': 'shaman', 'hooded': 'hooded', 'police_ton': 'toncop', 'newman': 'klun', 'sweets_lamun': 'lamun'}
# pics.webp grid: must match PICS_ORDER / PICS_COLS / PICS_ROWS in public/game.js (new keys appended at the end)
ORDER = ['joe', 'may', 'somjai', 'dam', 'tonkla', 'mprang', 'nuan', 'choei', 'james', 'napa', 'praew', 'nid', 'prasert', 'jim', 'om', 'fah', 'ek', 'somsri', 'det', 'prae',
         'yen', 'tui', 'sap', 'chantra', 'nan', 'fon', 'poom', 'praeshop', 'boon', 'sri', 'suea', 'chai', 'muk', 'oh', 'saijai', 'keng', 'daeng', 'mee', 'tor', 'bank',
         'duan', 'khaohom', 'lek', 'focus', 'juk', 'umbrella', 'mali', 'phupha', 'pong', 'piak', 'praewcondo', 'somchai', 'ann', 'to', 'thung', 'deansomsri', 'big',
         'kaew', 'kengoff', 'boy', 'phon', 'chaicop', 'daengcop', 'fonserve', 'lotto', 'shaman', 'hooded', 'toncop', 'klun', 'lamun']
COLS, ROWS, CELL = 10, 7, 256
# face centre (x, y in the 768 px picture) where the skin guess hit a hand, arm or chest instead (checked by eye)
FACE = {'dam': (384, 182), 'choei': (397, 160), 'james': (397, 212), 'tui': (371, 182), 'fah': (461, 200), 'chantra': (384, 222),
        'poom': (371, 215), 'phupha': (397, 198), 'piak': (371, 160), 'muk': (371, 218), 'thung': (255, 135)}
FACE512 = {'yen': (520, 330), 'dam': (480, 200), 'joe': (525, 300), 'may': (495, 290), 'somjai': (480, 290), 'tonkla': (600, 215), 'mprang': (510, 360), 'nuan': (515, 255), 'choei': (530, 195), 'james': (560, 300), 'tui': (535, 195), 'sap': (530, 195), 'piak': (525, 190), 'suea': (540, 190), 'det': (545, 185), 'focus': (545, 185), 'napa': (510, 250), 'lek': (500, 200), 'duan': (560, 200), 'ann': (515, 250), 'to': (520, 175), 'chantra': (515, 200), 'mali': (495, 285), 'phupha': (572, 185), 'daeng': (510, 290), 'oh': (555, 345), 'boon': (510, 315), 'praewcondo': (530, 245), 'bank': (510, 215), 'om': (480, 195), 'nid': (440, 290)}   # same, for the 512 px manhwa pictures
HEAD = {'klun': 420, 'lamun': 430, 'toncop': 470, 'kaew': 470, 'kengoff': 470, 'boy': 470, 'phon': 500, 'chaicop': 470, 'daengcop': 520, 'fonserve': 520, 'lotto': 560, 'shaman': 470, 'hooded': 520, 'joe': 600, 'may': 600, 'somjai': 600, 'dam': 470, 'tonkla': 470, 'mprang': 720, 'nuan': 560, 'choei': 470, 'james': 680, 'yen': 660, 'tui': 470, 'sap': 470, 'piak': 470, 'suea': 470, 'det': 470, 'focus': 470, 'napa': 560, 'lek': 500, 'duan': 480, 'ann': 540, 'mali': 540, 'daeng': 540, 'oh': 620, 'boon': 580}   # head-icon crop size where the picture is a chest-up close-up (px in that picture)
MOODS = 'nhsa'


def head_box(a, rgb):
    """square around the face: largest skin blob in the top half of the figure"""
    ys, xs = np.nonzero(a > 128); y0, y1 = ys.min(), ys.max()
    r, g, b = (rgb[..., i].astype(int) for i in range(3))
    skin = (a > 200) & (r > 150) & (r > g) & (g > b) & (r - b > 25) & (r - b < 140)
    skin[int(y0 + (y1 - y0) * .55):] = False
    lab, n = ndimage.label(skin)
    if n:
        big = 1 + int(np.argmax(ndimage.sum(skin, lab, range(1, n + 1))))
        sy, sx = np.nonzero(lab == big); cx, cy = int(np.median(sx)), int(np.median(sy))
    else:
        cx, cy = int(xs[ys < y0 + 200].mean()), y0 + 140
    return cx, cy


def main(src):
    os.makedirs(OUT, exist_ok=True)
    old = Image.open(os.path.join(ROOT, 'public', 'assets', 'pics.webp')).convert('RGBA')
    sheet = Image.new('RGBA', (COLS * CELL, ROWS * CELL), (0, 0, 0, 0)); sheet.paste(old, (0, 0))
    total = 0
    for cid, key in KEY.items():
        files = sorted(glob.glob(os.path.join(src, '**', cid, f'{cid}_0[1-4]_*.png'), recursive=True))
        if not files: continue   # pack not in this folder: keep what is already built
        assert len(files) == 4, (cid, files)
        ims = [Image.open(f).convert('RGBA') for f in files]
        boxes = [im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox() for im in ims]
        box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
        for m, im in zip(MOODS, ims):
            p = os.path.join(OUT, f'{key}_{m}.webp'); im.crop(box).save(p, 'WEBP', quality=88, alpha_quality=90, method=6); total += os.path.getsize(p)
        arr = np.asarray(ims[0]); cx, cy = head_box(arr[..., 3], arr[..., :3])
        cx, cy = (FACE if ims[0].height == 768 else FACE512).get(key, (cx, cy))
        s = HEAD.get(key, 300 * ims[0].height // 768)
        crop = ims[0].crop((cx - s // 2, cy - int(s * .48), cx + s // 2, cy + s - int(s * .48))).resize((CELL, CELL), Image.LANCZOS)
        i = ORDER.index(key); x, y = (i % COLS) * CELL, (i // COLS) * CELL
        cell = Image.new('RGBA', (CELL, CELL), (233, 233, 238, 255)); cell.alpha_composite(crop); sheet.paste(cell, (x, y))
        print(f'{key:11} box {box[2]-box[0]}x{box[3]-box[1]} face {cx},{cy}')
    sheet.convert('RGB').save(os.path.join(ROOT, 'public', 'assets', 'pics.webp'), 'WEBP', quality=86, method=6)
    print(f'{len(KEY)} people, tachie {total // 1024} KB')


if __name__ == '__main__':
    main(sys.argv[1])
