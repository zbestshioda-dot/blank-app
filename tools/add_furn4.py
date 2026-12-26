"""Cut the 20 four-view furniture sheets (tools/sheets/f4/f4_NN.jpg: 4 rows x 4 cols on magenta; cols = front, side, back, side)
into the atlas as xf_<id>, xf_<id>_s, xf_<id>_b (front / side / back, one scale per item) and print the server/data_furniture.js lines.

    python3 tools/add_furn4.py a|b    (all steps: cut, atlases, shop lines in server/data_furniture.js; then bump atlas ?v= + NEWS in news.js)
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

ITEMS_B = [
 ('ksink', 'เคาน์เตอร์ซิงก์ล้างจานไม้', '🚰', 4500, 1, 'kitchen', 2.2, R), ('kmarb', 'เคาน์เตอร์หินอ่อนพร้อมเขียง', '🔪', 5500, 1, 'kitchen', 2.2, R),
 ('kstv', 'เตาแก๊สพร้อมเตาอบสีครีม', '🍳', 6000, 1, 'kitchen', 1.2, R), ('kisl', 'เคาน์เตอร์ท็อปไม้ตู้น้ำเงิน', '🍽️', 6500, 1, 'kitchen', 2.2, R),
 ('kfrg', 'ตู้เย็นมิ้นต์ติดแม่เหล็ก', '🧊', 7000, 1, 'kitchen', 1.0, R), ('kfr2', 'ตู้เย็นสองประตูสีเงิน', '🧊', 14000, 2, 'kitchen', 1.3, R),
 ('khut', 'ตู้โชว์จานชามไม้', '🍽️', 9000, 1, 'kitchen', 1.5, R), ('kwin', 'ตู้ไวน์ไม้เข้ม', '🍷', 12000, 2, 'live', 1.5, R),
 ('ttab', 'โต๊ะไม้ซี่ยาว', '🪵', 4000, 1, 'kitchen', 1.8, R), ('trnd', 'โต๊ะกลมผ้าขาวพร้อมแจกัน', '🌹', 5000, 1, 'kitchen', 1.5, R),
 ('tmar', 'โต๊ะหินอ่อนขาทอง', '⬜', 9000, 1, 'kitchen', 1.8, R), ('tstl', 'สตูลกลมไม้', '🟤', 1200, 0, 'kitchen', 0.9, R),
 ('cwin', 'เก้าอี้ไม้ซี่โค้ง', '🪑', 2500, 1, 'kitchen', 0.9, R), ('cred', 'เก้าอี้ไม้เบาะแดง', '🪑', 3000, 1, 'kitchen', 0.9, R),
 ('cbar', 'เก้าอี้บาร์สูง', '🪑', 2800, 1, 'kitchen', 0.8, R), ('cbnc', 'ม้านั่งยาวไม้', '🪑', 3500, 1, 'live', 1.8, R),
 ('khod', 'เตาไฟฟ้าพร้อมเครื่องดูดควัน', '🍳', 12000, 1, 'kitchen', 1.3, R), ('kcrt', 'รถเข็นเสิร์ฟพร้อมจานช้อน', '🛒', 5000, 1, 'kitchen', 1.5, R),
 ('kcof', 'เคาน์เตอร์เครื่องชงกาแฟ', '☕', 9000, 1, 'kitchen', 1.5, R), ('ktrs', 'ถังขยะแยกสแตนเลส', '🗑️', 1800, 0, 'kitchen', 0.9, R),
 ('dwrk', 'โต๊ะทำงานไม้โคมทอง', '💡', 9000, 1, 'live', 2.0, R), ('dgam', 'โต๊ะเกมมิ่งไฟนีออน', '🖥️', 16000, 1, 'fun', 2.0, R),
 ('dlap', 'โต๊ะขาวพร้อมแล็ปท็อป', '💻', 6000, 1, 'live', 1.8, R), ('dexe', 'โต๊ะผู้บริหารไม้เข้ม', '🖋️', 18000, 2, 'live', 2.2, R),
 ('hgam', 'เก้าอี้เกมมิ่งดำแดง', '🎮', 9000, 2, 'fun', 1.0, R), ('hpnk', 'เก้าอี้เกมมิ่งชมพูหูแมว', '🐱', 9000, 2, 'fun', 1.0, R),
 ('hoff', 'เก้าอี้ออฟฟิศตาข่าย', '💺', 5000, 1, 'live', 1.0, R), ('hbos', 'เก้าอี้ผู้บริหารหนังน้ำตาล', '💺', 14000, 3, 'live', 1.1, R),
 ('sbk', 'ชั้นหนังสือไม้สามชั้น', '📚', 6000, 1, 'live', 1.8, R), ('scub', 'ชั้นช่องลังสีสดใส', '🗂️', 5500, 1, 'live', 1.8, R),
 ('sind', 'ชั้นอุตสาหกรรมวางแฟ้มและลัง', '🗄️', 7000, 1, 'live', 2.0, R), ('sarc', 'ตู้เกมอาร์เคด', '🕹️', 24000, 2, 'fun', 1.2, R),
 ('ffil', 'ตู้เก็บแฟ้มเหล็ก', '🗄️', 6000, 1, 'live', 1.3, R), ('fprt', 'เครื่องพิมพ์บนตู้ไม้', '🖨️', 7500, 1, 'live', 1.3, R),
 ('fwb', 'ไวท์บอร์ดกราฟล้อเลื่อน', '📊', 6500, 1, 'live', 1.6, R), ('fshr', 'เครื่องทำลายเอกสาร', '📄', 3500, 0, 'live', 0.9, R),
 ('aeas', 'ขาตั้งภาพวาดทิวทัศน์', '🎨', 5000, 1, 'deco', 1.2, R), ('adft', 'โต๊ะเขียนแบบพิมพ์เขียว', '📐', 9000, 1, 'live', 1.6, R),
 ('arng', 'ไมค์สตรีมไฟวงแหวน', '🎙️', 4500, 1, 'fun', 0.8, R), ('adis', 'ตู้โชว์โมเดลไฟนีออน', '🧸', 15000, 2, 'fun', 1.5, R),
 ('bclw', 'อ่างอาบน้ำขาสิงห์ทอง', '🛁', 11000, 2, 'bath', 1.9, R), ('bhot', 'อ่างออนเซ็นไม้มีไอน้ำ', '♨️', 16000, 3, 'bath', 1.9, R),
 ('bjac', 'อ่างจากุซซี่สีขาว', '🫧', 18000, 3, 'bath', 1.8, R), ('bsho', 'ห้องอาบน้ำกระจกกรอบดำ', '🚿', 9000, 1, 'bath', 1.2, R),
 ('ssnk', 'อ่างล้างหน้าขาตั้งเซรามิก', '🚰', 2500, 1, 'bath', 0.9, R), ('svan', 'ชุดอ่างล้างหน้ากระจกไม้', '🪞', 6000, 1, 'bath', 1.4, R),
 ('sdbl', 'อ่างล้างหน้าคู่หินอ่อน', '🚰', 12000, 2, 'bath', 1.9, R), ('sgrn', 'อ่างล้างหน้าตู้เขียวมิ้นต์', '🚰', 5500, 1, 'bath', 1.4, R),
 ('ytoi', 'ชักโครกขาว', '🚽', 1800, 0, 'bath', 0.8, R), ('ysmt', 'ชักโครกอัจฉริยะมีรีโมต', '🚽', 5000, 1, 'bath', 1.0, R),
 ('yold', 'ชักโครกถังสูงโบราณ', '🚽', 4000, 0, 'bath', 0.9, R), ('ybid', 'บิเดต์', '🚽', 2000, 0, 'bath', 0.8, R),
 ('wmch', 'เครื่องซักผ้าฝาหน้า', '🧺', 6500, 1, 'bath', 1.1, R), ('wstk', 'เครื่องซัก-อบซ้อนชั้น', '🧺', 11000, 1, 'bath', 1.1, R),
 ('wirn', 'โต๊ะรีดผ้าพร้อมเตารีด', '👔', 2500, 0, 'bath', 1.7, R), ('wdry', 'ราวตากผ้าพับได้', '🧦', 1800, 0, 'bath', 1.3, R),
 ('xtwl', 'ราวผ้าขนหนูไม้', '🧖', 1800, 1, 'bath', 1.0, R), ('xcab', 'ตู้เก็บของห้องน้ำบานเกล็ด', '🚪', 4500, 1, 'bath', 1.1, R),
 ('xsau', 'ม้านั่งซาวน่าพร้อมถังไม้', '🧖', 4200, 1, 'bath', 1.6, R), ('xcrt', 'รถเข็นผ้าเช็ดตัวและสบู่', '🧼', 3000, 1, 'bath', 1.0, R),
 ('mcsh', 'เคาน์เตอร์แคชเชียร์ไม้', '💰', 6000, 1, 'live', 1.8, R), ('mcak', 'ตู้โชว์เค้กและขนมอบ', '🍰', 12000, 1, 'kitchen', 1.8, R),
 ('mgel', 'ตู้ไอศกรีมเจลาโต้', '🍨', 14000, 1, 'kitchen', 1.8, R), ('mboa', 'ป้ายกระดานดำร้านกาแฟ', '🪧', 1800, 1, 'deco', 0.9, R),
 ('nbrd', 'ชั้นขนมปังไม้', '🥖', 6500, 1, 'kitchen', 1.5, R), ('nfru', 'แผงผักและผลไม้ไม้', '🥕', 6500, 1, 'kitchen', 1.7, R),
 ('ngro', 'ชั้นสินค้าของชำ', '🥫', 7500, 1, 'kitchen', 1.5, R), ('nflo', 'แผงดอกไม้กระถาง', '🌻', 6000, 1, 'deco', 1.7, R),
 ('ocl', 'ราวแขวนเสื้อผ้าล้อเลื่อน', '👗', 5500, 1, 'deco', 2.0, R), ('oman', 'หุ่นโชว์ชุดเดรสแดง', '👗', 3500, 1, 'deco', 0.9, R),
 ('obar', 'เก้าอี้ตัดผมสีแดง', '💈', 12000, 2, 'live', 1.0, R), ('omir', 'โต๊ะเสริมสวยกระจกไดร์เป่าผม', '💇', 8000, 1, 'bed', 1.6, R),
 ('pven', 'ตู้กดน้ำอัตโนมัติ', '🥤', 9000, 1, 'fun', 1.0, R), ('pgac', 'ตู้กาชาปองแดงขาว', '🎰', 8000, 1, 'fun', 1.0, R),
 ('pcla', 'ตู้คีบตุ๊กตาสีชมพู', '🧸', 12000, 1, 'fun', 1.1, R), ('patm', 'ตู้ ATM', '🏧', 12000, 1, 'deco', 1.0, R),
 ('qbth', 'โซฟาบูธร้านอาหารสีแดง', '🛋️', 9000, 2, 'live', 1.8, R), ('qtab', 'โต๊ะร้านอาหารขาเหล็กดำ', '🍽️', 4000, 1, 'kitchen', 1.6, R),
 ('qchr', 'เก้าอี้คาเฟ่หวายสไตล์ปารีส', '🪑', 4000, 1, 'live', 0.9, R), ('qcrt', 'รถเข็นกาแฟหลังคาลายทาง', '☕', 12000, 1, 'live', 1.8, R),
]
SETS = {'a': (ITEMS, 'f4', 'xf_', 'f4_'), 'b': (ITEMS_B, 'g4', 'xg_', 'g4_')}

ITEMS_C = [
 ('gfou', 'น้ำพุหินสามชั้น', '⛲', 20000, 2, 'garden', 2.2, R), ('garc', 'ซุ้มไม้เลื้อยกุหลาบ', '🌹', 9000, 2, 'garden', 1.8, R),
 ('gpln', 'แปลงผักไม้ยกสูง', '🥬', 5000, 1, 'garden', 1.9, R), ('gowl', 'รูปปั้นนกฮูกหิน', '🦉', 6500, 1, 'garden', 0.9, R),
 ('hmal', 'ตู้จดหมายสีแดง', '📮', 2500, 1, 'garden', 0.8, R), ('hlmp', 'เสาโคมไฟเหล็กดัด', '🏮', 4500, 1, 'garden', 0.7, R),
 ('hdog', 'บ้านหมาหลังคาแดง', '🐕', 6000, 1, 'garden', 1.5, R), ('hbar', 'รถเข็นสวนพร้อมพลั่ว', '🛒', 3000, 1, 'garden', 1.6, R),
 ('wwin', 'หน้าต่างไม้พร้อมกระถางดอกไม้', '🪟', 4000, 1, 'deco', 1.6, R), ('warc', 'หน้าต่างโค้งกรอบขาว', '🪟', 5000, 1, 'deco', 1.2, R),
 ('wgls', 'หน้าต่างกระจกสีโบสถ์', '🪟', 9000, 2, 'deco', 1.2, R), ('wpor', 'หน้าต่างกลมทรงเรือ', '🪟', 4500, 1, 'deco', 1.0, R),
 ('ured', 'ม่านกำมะหยี่แดงขอบทอง', '🎭', 6500, 1, 'deco', 1.7, R), ('ublu', 'ม่านบางสีฟ้า', '🪟', 3000, 1, 'deco', 1.7, R),
 ('ubld', 'มู่ลี่ไม้ไผ่', '🪟', 2800, 1, 'deco', 1.6, R), ('uflo', 'ม่านลายดอกไม้เล็ก', '🪟', 3000, 1, 'deco', 1.6, R),
 ('fgld', 'กรอบรูปทองทิวทัศน์', '🖼️', 8000, 1, 'deco', 1.5, R), ('fnit', 'กรอบรูปคืนพระจันทร์', '🌕', 7000, 1, 'deco', 1.5, R),
 ('fbot', 'กรอบรูปใบไม้สามใบ', '🌿', 3500, 1, 'deco', 1.5, R), ('fsun', 'กระจกทรงดวงอาทิตย์', '🪞', 7500, 1, 'deco', 1.1, R),
 ('vshf', 'ชั้นติดผนังหนังสือและไม้เลื้อย', '📚', 3500, 1, 'deco', 1.5, R), ('vcuc', 'นาฬิกากุ๊กกู', '🕰️', 9000, 1, 'deco', 0.9, R),
 ('vclk', 'นาฬิกาติดผนังกลม', '🕐', 2500, 1, 'deco', 0.9, R), ('vcor', 'กระดานคอร์กปักหมุด', '📌', 3000, 1, 'deco', 1.5, R),
 ('lscn', 'โคมเทียนติดผนัง', '🕯️', 4500, 1, 'deco', 0.9, R), ('lneo', 'ป้ายนีออนถ้วยกาแฟ', '☕', 9000, 1, 'deco', 1.3, R),
 ('lwre', 'พวงหรีดใบไม้ฤดูใบไม้ร่วง', '🍂', 3500, 1, 'deco', 1.0, R), ('ltv', 'ทีวีจอแบนติดผนัง', '📺', 14000, 2, 'live', 1.6, R),
]
SETS['c'] = (ITEMS_C, 'h4', 'xh_', 'h4_')

def cut(sheet, r, c):
    """the item in grid cell (r, c): every blob whose centre is inside, cropped"""
    lab, n = ndimage.label(ndimage.binary_closing(~bg(sheet, False), iterations=2))
    return lab, n

def cells(path):
    sheet = np.asarray(Image.open(path).convert('RGB')).astype(int); fg = ~bg(sheet, False)
    lab, n = ndimage.label(ndimage.binary_closing(fg, iterations=1))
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

def main(items, pre, sh):
    prev = '--preview' in sys.argv
    atlas = Image.open(IMG).convert('RGBA'); data = json.load(open(JS))
    x, y, rowh, placed, pv = 0, data['size'][1] + 2, 0, [], []
    for n, (iid, name, icon, price, com, cat, wt, nv) in enumerate(items):
        if n % 4 == 0: ims = cells(os.path.join(D, f'{sh}{n // 4 + 1:02d}.jpg'))
        r = n % 4; views = [ims[(r, c)] for c in range(nv)]; k = wt * TILE / views[0].width
        for v, im in zip(VIEWS, views):
            im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
            if x + im.width > atlas.width: x, y, rowh = 0, y + rowh + 2, 0
            placed.append((f'{pre}{iid}{v}', x, y, im)); x += im.width + 2; rowh = max(rowh, im.height)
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

def garden(i):   # garden pieces can be placed many times and block the path (the arch is walk-through)
    return '' if i[5] != 'garden' else ', multi: 1' + ('' if i[0] == 'garc' else f', solid: 1, sw: {i[6] * .7:.1f}')

def lines(items, idp, pre):
    return ''.join(f"  {idp}{i[0]}: {{ name: '{i[1]} 🔄', icon: '{i[2]}', price: {i[3]}, comfort: {i[4]}, cat: '{i[5]}', spr: '{pre}{i[0]}', "
                   f"rot: [{', '.join(repr(pre + i[0] + v) for v in VIEWS[:i[7]])}]{garden(i)} }},\n" for i in items)

if __name__ == '__main__':   # one command: python3 tools/add_furn4.py b   (cuts, builds all atlases, adds the shop lines to server/data_furniture.js)
    import subprocess
    items, idp, pre, sh = SETS[sys.argv[1]]
    main(items, pre, sh)
    if '--preview' in sys.argv: sys.exit()
    R_ = os.path.join(os.path.dirname(__file__), '..')
    subprocess.run(['node', 'tools/build_snow_atlas.js'], cwd=R_, check=True); subprocess.run(['python3', 'tools/build_half_atlas.py'], cwd=R_, check=True)
    subprocess.run('git checkout -- public/assets/atlas_tex.webp public/assets/atlas_snow_tex.webp $(git ls-files -m public/assets/bld)', shell=True, cwd=R_)   # re-encoded copies of old sprites: keep the old files
    p = os.path.join(R_, 'server', 'data_furniture.js'); t = open(p).read(); a = "  // 🛋️ shop sets 2026-11-23 (2): Thai house"
    assert a in t and idp + items[0][0] + ':' not in t
    open(p, 'w').write(t.replace(a, f"  // 🛋️ 4-view set {sys.argv[1]} 2026-12-04 (tools/add_furn4.py {sys.argv[1]})\n" + lines(items, idp, pre) + a, 1))
