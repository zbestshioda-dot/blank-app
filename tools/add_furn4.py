"""Cut the 20 four-view furniture sheets (tools/sheets/f4/f4_NN.jpg: 4 rows x 4 cols on magenta; cols = front, side, back, side)
into the atlas as xf_<id>, xf_<id>_s, xf_<id>_b (front / side / back, one scale per item) and print the server/data.js lines.

    python3 tools/add_furn4.py [--preview out.png] && node tools/build_snow_atlas.js && python3 tools/build_half_atlas.py   (then bump atlas ?v= in game.js)
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(__file__))
from add_furniture import IMG, JS, TILE
from add_sheet_furn import bg

D = os.path.join(os.path.dirname(__file__), 'sheets', 'f4')
# (id, Thai name, icon, price, comfort, cat, width in tiles of the front view, views)   sheet = n // 4 + 1, row = n % 4
R = 3   # views: front, side, back
ITEMS = [
 ('jkot', 'โต๊ะโคทัตสึผ้าลายส้ม', '🍊', 6500, 2, 'live', 1.8, R), ('jscr', 'ฉากกั้นห้องบานพับญี่ปุ่น', '🪟', 4200, 1, 'deco', 2.0, R),
 ('jtab', 'โต๊ะกลมเตี้ยพร้อมเบาะรองนั่ง', '🍵', 5500, 2, 'live', 1.8, R), ('jkat', 'ที่วางดาบคาตานะ', '⚔️', 8000, 1, 'deco', 1.4, R),
 ('wcau', 'หม้อต้มยาแม่มด', '🧪', 9000, 1, 'fun', 1.3, R), ('wdsk', 'โต๊ะปรุงยาแม่มด', '⚗️', 14000, 1, 'fun', 2.0, R),
 ('wcry', 'ลูกแก้วคริสตัลบนแท่นหิน', '🔮', 12000, 2, 'fun', 0.9, R), ('wtel', 'กล้องโทรทรรศน์ทองเหลือง', '🔭', 7500, 1, 'fun', 1.0, R),
 ('rthr', 'บัลลังก์กำมะหยี่แดง', '👑', 60000, 3, 'live', 1.2, R), ('rchs', 'หีบสมบัติเต็มอัญมณี', '💎', 30000, 1, 'deco', 1.3, R),
 ('rarm', 'หุ่นเกราะอัศวิน', '🛡️', 18000, 1, 'deco', 0.9, R), ('rcan', 'เชิงเทียนทองห้าแขน', '🕯️', 7000, 1, 'live', 0.8, R),
 ('qaqu', 'ตู้ปลาทะเลพร้อมตู้ไม้', '🐠', 22000, 3, 'live', 2.0, R), ('qter', 'ตู้เลี้ยงกบป่าฝน', '🐸', 16000, 2, 'live', 1.6, R),
 ('qcat', 'คอนโดแมวสูง', '🐱', 9500, 2, 'fun', 1.2, R), ('qjuk', 'ตู้เพลงจูคบ็อกซ์', '🎶', 28000, 2, 'fun', 1.2, R),
 ('urr', 'พรมแดงลายเรขาคณิต', '🟥', 5000, 1, 'live', 2.0, 2), ('urg', 'พรมเขียวขอบลายครีม', '🟩', 5000, 1, 'live', 2.0, 2),
 ('uro', 'พรมรีสีส้มถัก', '🟠', 4200, 1, 'live', 1.8, 2), ('urb', 'พรมกลมสีรุ้ง', '🌈', 4800, 1, 'live', 1.6, 2),
 ('acof', 'เครื่องชงกาแฟ', '☕', 3500, 1, 'kitchen', 0.8, R), ('atoa', 'เครื่องปิ้งขนมปังสีมิ้นต์', '🍞', 2200, 1, 'kitchen', 0.8, R),
 ('amic', 'ไมโครเวฟ', '📟', 4000, 1, 'kitchen', 1.0, R), ('arec', 'เครื่องเล่นแผ่นเสียง', '📻', 9000, 2, 'live', 1.2, R),
 ('dsun', 'แจกันลายครามดอกทานตะวัน', '🌻', 3000, 1, 'deco', 0.7, R), ('dbok', 'หนังสือกองพร้อมแว่นตา', '📚', 1800, 1, 'deco', 0.8, R),
 ('dlam', 'โคมไฟแบงเกอร์เขียว', '💡', 3200, 1, 'deco', 0.7, R), ('dglo', 'ลูกโลกขาตั้งทอง', '🌍', 3800, 1, 'deco', 0.8, R),
 ('tbea', 'ตุ๊กตาหมีผูกโบว์', '🧸', 2800, 1, 'fun', 0.9, R), ('tcat', 'ตุ๊กตาแมวส้มอ้วน', '🐈', 2800, 1, 'fun', 0.9, R),
 ('tche', 'กระดานหมากรุก', '♟️', 3500, 1, 'fun', 1.0, R), ('tsnes', 'เครื่องเกมคอนโซลย้อนยุค', '🎮', 6500, 1, 'fun', 1.0, R),
 ('ffru', 'ชามผลไม้รวม', '🍎', 1500, 1, 'kitchen', 0.9, R), ('fcak', 'ตู้โชว์เค้กสตรอว์เบอร์รี', '🍰', 4500, 1, 'kitchen', 0.8, R),
 ('ftea', 'ชุดน้ำชาบนถาดไม้', '🫖', 2400, 1, 'kitchen', 1.0, R), ('fgui', 'กีตาร์โปร่งพร้อมขาตั้ง', '🎸', 5500, 1, 'fun', 0.7, R),
 ('sgre', 'โซฟาเขียวมรกต', '🛋️', 18000, 2, 'live', 2.2, R), ('sbro', 'โซฟาหนังสีน้ำตาลส้ม', '🛋️', 20000, 2, 'live', 2.2, R),
 ('scre', 'โซฟาครีมพร้อมหมอนส้ม', '🛋️', 16000, 2, 'live', 2.2, R), ('sbur', 'โซฟาแดงเลือดหมูขอบทอง', '🛋️', 32000, 3, 'live', 2.2, R),
 ('ayel', 'อาร์มแชร์เหลืองมัสตาร์ด', '💺', 8500, 2, 'live', 1.2, R), ('anav', 'วิงแบ็กแชร์น้ำเงินเข้ม', '💺', 12000, 2, 'live', 1.2, R),
 ('arat', 'เก้าอี้หวายเบาะครีม', '💺', 9000, 2, 'live', 1.2, R), ('apin', 'อาร์มแชร์ชมพูกระดุม', '💺', 8500, 2, 'live', 1.2, R),
 ('ppia', 'เปียโนแกรนด์ดำ', '🎹', 80000, 3, 'live', 2.4, R), ('pfir', 'เตาผิงอิฐพร้อมนาฬิกา', '🔥', 24000, 3, 'live', 2.0, R),
 ('pclo', 'นาฬิกาตั้งพื้นไม้โบราณ', '🕰️', 15000, 2, 'live', 0.9, R), ('pbar', 'บาร์ลูกโลกไม้ใส่ไวน์', '🍷', 17000, 2, 'live', 1.0, R),
 ('tbn', 'โต๊ะไม้ส้มทรงยาว', '🪵', 6000, 1, 'live', 1.8, R), ('tgl', 'โต๊ะกลางกระจกฟ้า', '🔷', 8000, 1, 'live', 1.8, R),
 ('tsd', 'โต๊ะข้างลิ้นชักไม้', '🗃️', 3800, 1, 'live', 1.0, R), ('tws', 'โต๊ะข้างขาวพร้อมตะกร้าหวาย', '🧺', 3800, 1, 'live', 1.0, R),
 ('vtv1', 'ทีวีจอตู้ย้อนยุคพร้อมตู้', '📺', 11000, 2, 'live', 1.6, R), ('vtv2', 'ทีวีจอแบนพร้อมตู้ขาว-ไม้', '📺', 18000, 2, 'live', 2.0, R),
 ('vgls', 'ตู้โชว์กระจกสองบาน', '🏺', 16000, 2, 'live', 1.6, R), ('vsid', 'ตู้ไซด์บอร์ดลิ้นชักทอง', '🗄️', 14000, 2, 'live', 2.2, R),
 ('lflo', 'โคมไฟตั้งพื้นแชนเดอลิเยร์ครีม', '💡', 3000, 1, 'live', 0.6, R), ('larc', 'โคมไฟโค้งหัวกลม', '💡', 4500, 1, 'live', 1.4, R),
 ('lcoat', 'ราวแขวนเสื้อโค้ตไม้', '🧥', 2500, 1, 'live', 0.8, R), ('lrock', 'เก้าอี้โยกเบาะตารางแดง', '🪑', 8000, 2, 'live', 1.1, R),
 ('bblu', 'เตียงเดี่ยวผ้าห่มลายฟ้า', '🛏️', 9000, 2, 'bed', 1.5, R), ('bpnk', 'เตียงเดี่ยวชมพูผ้าห่มลายเพชร', '🛏️', 9000, 2, 'bed', 1.5, R),
 ('bnav', 'เตียงเดี่ยวหัวไม้เข้มผ้าห่มลายกรมท่า', '🛏️', 10000, 2, 'bed', 1.5, R), ('bbnk', 'เตียงสองชั้นผ้าเขียว', '🛏️', 14000, 2, 'bed', 1.6, R),
 ('cord', 'เตียงคู่ผ้าห่มส้ม', '🛏️', 16000, 3, 'bed', 2.0, R), ('ccan', 'เตียงเสาสี่ต้นม่านแดง', '👑', 40000, 3, 'bed', 2.0, R),
 ('cgrn', 'เตียงคู่ผ้าห่มเขียวเสจ', '🛏️', 16000, 3, 'bed', 2.0, R), ('cirn', 'เตียงเหล็กดัดผ้าห่มม่วง', '🛏️', 22000, 3, 'bed', 2.0, R),
 ('wor', 'ตู้เสื้อผ้าไม้ส้มสองบาน', '🚪', 12000, 1, 'bed', 1.6, R), ('wfr', 'ตู้เสื้อผ้าขาวสไตล์ฝรั่งเศส', '🚪', 20000, 2, 'bed', 1.6, R),
 ('wdr', 'ตู้ลิ้นชักไม้มะฮอกกานีหกช่อง', '🗃️', 14000, 1, 'bed', 1.8, R), ('wch', 'ตู้สี่ลิ้นชักไม้อ่อน', '🗃️', 9000, 1, 'bed', 1.3, R),
 ('nlam', 'ตู้ข้างเตียงพร้อมโคมไฟ', '🛏️', 6000, 1, 'bed', 0.9, R), ('npnk', 'ตู้ข้างเตียงชมพูนาฬิกาปลุก', '⏰', 6000, 1, 'bed', 0.9, R),
 ('nvan', 'โต๊ะเครื่องแป้งกระจกวงรี', '🪞', 12000, 2, 'bed', 1.5, R), ('nwhi', 'โต๊ะเครื่องแป้งขาวกระจกไฟ', '💄', 12000, 2, 'bed', 1.5, R),
 ('ktru', 'หีบไม้คาดเหล็ก', '🧳', 6500, 1, 'bed', 1.3, R), ('kmir', 'กระจกเงาตั้งพื้นกรอบไม้', '🪞', 7000, 1, 'bed', 0.9, R),
 ('kbas', 'ตะกร้าผ้าหวาย', '🧺', 2200, 0, 'bed', 0.9, R), ('kott', 'สตูลเบาะเขียวกระดุมทอง', '🟩', 4500, 1, 'live', 1.1, R),
]
VIEWS = ['', '_s', '_b']

def cut(sheet, r, c):
    """the item in grid cell (r, c): every blob whose centre is inside, cropped"""
    lab, n = ndimage.label(ndimage.binary_closing(~bg(sheet, False), iterations=2))
    return lab, n

def cells(path):
    sheet = np.asarray(Image.open(path).convert('RGB')).astype(int); fg = ~bg(sheet, False)
    lab, n = ndimage.label(ndimage.binary_closing(fg, iterations=2))
    cm = ndimage.center_of_mass(np.ones_like(lab), lab, range(1, n + 1)); sz = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    S = sheet.shape[0] // 4; out = {}
    for k, ((cy, cx), s) in enumerate(zip(cm, sz)):
        out.setdefault((int(cy) // S, min(3, int(cx) // S)), []).append((k + 1, s))
    ims = {}
    for rc, L in out.items():
        top = max(s for _, s in L); keep = np.isin(lab, [k for k, s in L if s > top * .04]) & fg
        keep = ndimage.binary_fill_holes(keep) & fg | keep
        im = Image.fromarray(np.dstack([sheet, np.where(keep, 255, 0)]).astype(np.uint8)); ims[rc] = im.crop(im.getbbox())
    return ims

def main():
    prev = '--preview' in sys.argv
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
    x, y, rowh, placed, pv = 0, data['size'][1] + 2, 0, [], []
    for n, (iid, name, icon, price, com, cat, wt, nv) in enumerate(ITEMS):
        if n % 4 == 0: ims = cells(os.path.join(D, f'f4_{n // 4 + 1:02d}.jpg'))
        r = n % 4; views = [ims[(r, c)] for c in range(nv)]; k = wt * TILE / views[0].width
        for v, im in zip(VIEWS, views):
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
            if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
            placed.append((f'xf_{iid}{v}', x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
    if prev:
        W = 1500; pm = Image.new('RGBA', (W, 3000), (90, 140, 90, 255)); px = py = rh = 0
        for _, _, _, im in placed:
            im = im.resize((im.width * 2, im.height * 2))
            if px + im.width > W: px, py, rh = 0, py + rh + 6, 0
            pm.alpha_composite(im, (px, py)); px += im.width + 6; rh = max(rh, im.height)
        pm.crop((0, 0, W, py + rh)).save(sys.argv[sys.argv.index('--preview') + 1]); return
    out = Image.new('RGBA', (atlas.width, y + rowh)); out.paste(atlas, (0, 0))
    for nm, px, py, im in placed: out.paste(im, (px, py)); data['sprites'][nm] = [px, py, im.width, im.height]
    data['size'] = [atlas.width, y + rowh]
    out.save(IMG, 'WEBP', quality=92, method=6); json.dump(data, open(JS, 'w'), separators=(',', ':'))
    print('added', len(placed), 'atlas', out.size)

def lines():
    for iid, name, icon, price, com, cat, wt, nv in ITEMS:
        rot = ', '.join(f"'xf_{iid}{v}'" for v in VIEWS[:nv])
        print(f"  f4{iid}: {{ name: '{name} 🔄', icon: '{icon}', price: {price}, comfort: {com}, cat: '{cat}', spr: 'xf_{iid}', rot: [{rot}] }},")

if __name__ == '__main__':
    lines() if '--lines' in sys.argv else main()
