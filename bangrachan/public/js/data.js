// ข้อมูลเกมทั้งหมด: ตัวละคร อาคาร สูตร สัตว์ ศัตรู ด่าน (เนื้อเรื่องอยู่ story.js)
(root => {
const D = {};

D.RES = { rice: 'ข้าว', wood: 'ไม้', iron: 'เหล็ก', herb: 'ยา', coin: 'เบี้ย', honor: 'เกียรติ', scrap: 'เศษดาบ', cloth: 'ผ้าศึก', powder: 'ดินปืน', nampi: 'เหล็กน้ำพี้' };
D.WORK = {
  rice: { n: 'เกี่ยวข้าว', b: 'field', tap: 3 }, wood: { n: 'ตัดไม้', b: 'yard', tap: 2 },
  iron: { n: 'ถลุงเหล็ก', b: 'mine', tap: 1.5 }, herb: { n: 'เก็บยา', b: 'garden', tap: 1 },
};
// make = ผลิตเองต่อวินาทีที่ขั้น 1
D.BLD = {
  hall:   { n: 'ศาลากลางค่าย', d: 'เพดานขั้นของอาคารอื่นและเลเวลนักรบ', cost: { wood: 40, rice: 60 }, make: ['coin', .25] },
  field:  { n: 'นาข้าว', d: 'ได้ข้าวเอง และเกี่ยวได้มากขึ้น', cost: { wood: 15, coin: 10 }, make: ['rice', .8] },
  yard:   { n: 'ลานไม้', d: 'ได้ไม้เอง และตัดได้มากขึ้น', cost: { rice: 25, coin: 10 }, make: ['wood', .55] },
  mine:   { n: 'เตาถลุง', d: 'ได้เหล็กเอง และถลุงได้มากขึ้น', cost: { wood: 30, coin: 15 }, make: ['iron', .35] },
  garden: { n: 'สวนยา', d: 'ได้สมุนไพรเอง และเก็บได้มากขึ้น', cost: { wood: 20, rice: 30 }, make: ['herb', .25] },
  wall:   { n: 'ระเนียดค่าย', d: 'ทั้งทีมเลือดมากขึ้นขั้นละ 3%', cost: { wood: 60, iron: 15 } },
  forge:  { n: 'โรงตีดาบ', d: 'ทั้งทีมตีแรงขึ้นขั้นละ 3%', cost: { iron: 40, wood: 30 } },
  store:  { n: 'ยุ้งฉาง', d: 'ปิดเกมแล้วยังได้ของต่ออีกขั้นละ 1 ชั่วโมง', cost: { wood: 50, rice: 50 } },
};
D.MAXB = 30;

D.ROLE = { guard: 'รับ', strike: 'ตี', shoot: 'ยิง', heal: 'หมอ' };
D.RAR = { 1: 'ชาวบ้าน', 2: 'ยอดฝีมือ', 3: 'วีรชน' };
D.RATE = { 3: 4, 2: 21, 1: 75 }; D.PITY = 40; D.PULL = 10; D.PULL10 = 90;
const RED = '#c8322b', IND = '#2f6da3', GRN = '#4d8a3c', YEL = '#e3a92c', PLUM = '#8d3b6d', CRM = '#e9cf9c', TEAL = '#2f8f86';
const sk = (n, k, m, d) => ({ n, k, m, d });
// look: h ผม, b หนวด, w อาวุธ, c ผ้านุ่ง, band ผ้าประเจียด, f หญิง, sash ผ้าแถบ/ผ้าคล้อง, m พาหนะ
const H = (id, n, t, r, role, home, st, skill, look) => ({ id, n, t, r, role, home, hp: st[0], atk: st[1], def: st[2], iv: st[3], sk: skill, look });
D.HERO = [
  H('taen', 'นายแท่น', 'ผู้นำแห่งสีบัวทอง', 3, 'guard', 'sbt', [560, 46, 34, 1.7], sk('ยืนหัวแถว', 'taunt', .35, 'ดึงศัตรูมาหาตัว และกันแรงให้ตัวเอง 35% ของเลือด'), { h: 'crop', b: 'thin', w: 'sword', c: RED, band: RED, sash: YEL }),
  H('chan', 'นายจันหนวดเขี้ยว', 'หนวดงามคมดาบไว', 3, 'strike', 'rachan', [400, 78, 18, 1.35], sk('ดาบคู่เขี้ยวโง้ง', 'cleave', 1.7, 'ฟันศัตรูทุกตัว แรง 170%'), { h: 'crop', b: 'horn', w: 'twin', c: IND, band: RED }),
  H('thongmen', 'นายทองเหม็น', 'ขี่ควายฝ่าทัพ', 3, 'strike', 'rachan', [500, 74, 24, 1.8], sk('ควายชนแตกแถว', 'charge', 2.1, 'ชนทุกตัว แรง 130% และตัวหน้ามึน 2.5 วินาที'), { h: 'wild', b: 'full', w: 'axe', c: GRN, band: YEL, m: 'buffalo' }),
  H('khunsan', 'ขุนสรรค์', 'มือปืนแม่นแห่งสรรคบุรี', 3, 'shoot', 'san', [340, 88, 14, 1.9], sk('นัดเดียวจอด', 'strike', 4.2, 'ยิงเป้าหมายเดียว แรง 420%'), { h: 'crop', b: 'thin', w: 'gun', c: PLUM, shirt: PLUM, band: CRM }),
  H('phanrueang', 'พันเรือง', 'กำนันบ้านบางระจัน', 3, 'heal', 'rachan', [420, 44, 22, 1.8], sk('ปลุกใจลูกบ้าน', 'rally', .3, 'ทั้งทีมตีแรงขึ้น 30% นาน 8 วินาที และได้กำลังใจ 20'), { h: 'old', b: 'long', w: 'staff', c: YEL, sash: RED }),
  H('chot', 'นายโชติ', 'ดาบหน้าสีบัวทอง', 2, 'strike', 'sbt', [350, 62, 17, 1.4], sk('ฟันสะพายแล่ง', 'strike', 3, 'ฟันเป้าหมายเดียว แรง 300%'), { h: 'crop', w: 'sword', c: IND, sash: RED }),
  H('in', 'นายอิน', 'ธนูไวสีบัวทอง', 2, 'shoot', 'sbt', [300, 60, 12, 1.35], sk('ห่าธนู', 'volley', .8, 'ยิงสุ่ม 5 ดอก ดอกละ 80%'), { h: 'top', w: 'bow', c: GRN, band: GRN }),
  H('mueang', 'นายเมือง', 'หอกยาวสีบัวทอง', 2, 'guard', 'sbt', [470, 44, 28, 1.7], sk('ตั้งแนวหอก', 'shield', .16, 'กันแรงให้ทั้งทีม 16% ของเลือดนายเมือง'), { h: 'crop', b: 'thin', w: 'spear', c: TEAL, band: CRM }),
  H('dok', 'นายดอก', 'นักเลงบ้านกรับ', 2, 'strike', 'wiset', [370, 60, 18, 1.45], sk('หมัดกรับ', 'stun', 2, 'ตีแรง 200% และมึน 3 วินาที'), { h: 'wild', w: 'club', c: RED, sash: IND }),
  H('thongkaeo', 'นายทองแก้ว', 'มือดาบโพธิ์ทะเล', 2, 'strike', 'wiset', [350, 64, 16, 1.4], sk('คลื่นโพธิ์ทะเล', 'cleave', 1.2, 'ฟันทุกตัว แรง 120%'), { h: 'top', b: 'thin', w: 'twin', c: TEAL, band: YEL }),
  H('saengyai', 'นายทองแสงใหญ่', 'ร่างใหญ่ใจนิ่ง', 2, 'guard', 'rachan', [540, 42, 30, 1.9], sk('กายกำแพง', 'taunt', .28, 'ดึงศัตรูมาหาตัว และกันแรง 28% ของเลือด'), { h: 'crop', b: 'full', w: 'club', c: YEL, sash: GRN, big: 1 }),
  H('prik', 'ยายปริก', 'หมอยาท้ายวัด', 2, 'heal', 'wat', [310, 40, 14, 1.8], sk('ยาหม้อใหญ่', 'heal', 2.6, 'รักษาทั้งทีม 260% ของแรง'), { h: 'old', f: 1, w: 'pot', c: PLUM, sash: CRM }),
  H('juang', 'แม่จวง', 'ดาบสะพายหลังลูก', 2, 'strike', 'mae', [340, 63, 16, 1.35], sk('ใจแม่', 'drain', 2.6, 'ฟันแรง 260% และฟื้นเลือดครึ่งหนึ่งของที่ตี'), { h: 'bob', f: 1, w: 'sword', c: IND, sash: RED }),
  H('buaphuean', 'บัวเผื่อน', 'พรานสาวริมน้ำน้อย', 2, 'shoot', 'mae', [290, 62, 12, 1.4], sk('ลูกดอกยาง่วง', 'stun', 1.8, 'ยิงแรง 180% และมึน 3 วินาที'), { h: 'bun', f: 1, w: 'bow', c: RED, sash: GRN }),
  H('kham', 'อ้ายขาม', 'ชาวนาคอแข็ง', 1, 'guard', 'na', [400, 32, 22, 1.8], sk('ขวางไว้ก่อน', 'taunt', .22, 'ดึงศัตรูมาหาตัว และกันแรง 22% ของเลือด'), { h: 'crop', w: 'club', c: IND }),
  H('chang', 'พรานจ่าง', 'รู้ทางป่าทุกเส้น', 1, 'shoot', 'pa', [260, 46, 10, 1.45], sk('ธนูสามดอก', 'volley', .7, 'ยิงสุ่ม 4 ดอก ดอกละ 70%'), { h: 'crop', hat: 1, w: 'bow', c: GRN }),
  H('lamduan', 'แม่ลำดวน', 'ต้มยาทั้งคืน', 1, 'heal', 'wat', [270, 32, 11, 1.8], sk('ประคบสมุนไพร', 'heal', 2, 'รักษาทั้งทีม 200% ของแรง'), { h: 'bun', f: 1, w: 'pot', c: GRN, sash: YEL }),
  H('bunmi', 'บุญมี', 'ลูกจ้างตีดาบ', 1, 'strike', 'na', [300, 48, 14, 1.45], sk('ฟันเต็มแขน', 'strike', 2.5, 'ฟันเป้าหมายเดียว แรง 250%'), { h: 'top', w: 'sword', c: RED }),
  H('phum', 'เฒ่าพุ่ม', 'เคยเป็นทหารเก่า', 1, 'guard', 'pa', [380, 34, 20, 1.7], sk('วิชาโล่เก่า', 'shield', .11, 'กันแรงให้ทั้งทีม 11% ของเลือดเฒ่าพุ่ม'), { h: 'old', b: 'long', w: 'spear', c: TEAL }),
  H('phueak', 'อ้ายเผือก', 'มือไวตีนเบา', 1, 'strike', 'pa', [270, 50, 11, 1.2], sk('แทงข้างหลัง', 'strike', 2.4, 'แทงเป้าหมายเดียว แรง 240%'), { h: 'wild', w: 'twin', c: CRM }),
  H('sai', 'แม่สาย', 'เกี่ยวข้าวเร็วสุดบาง', 1, 'strike', 'mae', [290, 47, 12, 1.3], sk('เคียวกวาด', 'cleave', .9, 'ฟันทุกตัว แรง 90%'), { h: 'bob', f: 1, w: 'sickle', c: YEL, sash: PLUM }),
  H('sin', 'ช่างสิน', 'หล่อระฆังมาทั้งชีวิต', 1, 'shoot', 'na', [280, 48, 13, 1.9], sk('ปืนลั่นทุ่ง', 'cleave', .95, 'ยิงกระจายทุกตัว แรง 95%'), { h: 'old', w: 'gun', c: IND }),
  H('nim', 'แม่นิ่ม', 'หุงข้าวเลี้ยงทั้งค่าย', 1, 'heal', 'mae', [310, 30, 13, 1.8], sk('ข้าวห่อใบบัว', 'heal', 1.8, 'รักษาทั้งทีม 180% ของแรง'), { h: 'bun', f: 1, w: 'pot', c: RED, sash: TEAL }),
  H('kla', 'อ้ายกล้า', 'หนุ่มถือหอกครั้งแรก', 1, 'strike', 'na', [310, 46, 14, 1.4], sk('พุ่งหอก', 'stun', 1.6, 'แทงแรง 160% และมึน 2 วินาที'), { h: 'top', w: 'spear', c: GRN, band: RED }),
];
D.H = Object.fromEntries(D.HERO.map(h => [h.id, h]));
// สายสัมพันธ์: ลงทีมครบจำนวน = โบนัสทั้งทีม
D.BOND = {
  sbt: { n: 'สี่สหายสีบัวทอง', need: 2, atk: .1, hp: .05 }, rachan: { n: 'เลือดบางระจัน', need: 2, atk: .08, hp: .08 },
  wiset: { n: 'คู่หูวิเศษไชยชาญ', need: 2, atk: .15, hp: 0 }, mae: { n: 'แม่หญิงแกร่ง', need: 2, atk: .08, hp: .08 },
  wat: { n: 'หมอวัดโพธิ์เก้าต้น', need: 2, atk: 0, hp: .15 }, na: { n: 'ชาวนาจับดาบ', need: 2, atk: .06, hp: .08 },
  pa: { n: 'คนรู้ป่า', need: 2, atk: .1, hp: .04 },
};
D.HOME = { sbt: 'สีบัวทอง', rachan: 'บางระจัน', wiset: 'วิเศษไชยชาญ', san: 'สรรคบุรี', mae: 'แม่หญิง', wat: 'วัดโพธิ์เก้าต้น', na: 'ชาวนา', pa: 'คนป่า' };

D.SLOT = { wep: 'อาวุธ', arm: 'เกราะ', amu: 'เครื่องราง' };
const T = [0, 1, 2.6, 6, 13, 27];
const mk = (id, slot, t, n, cost) => ({ id, slot, t, n, cost,
  atk: slot === 'wep' ? Math.round(12 * T[t]) : slot === 'amu' ? Math.round(4 * T[t]) : 0,
  hp: slot === 'arm' ? Math.round(80 * T[t]) : slot === 'amu' ? Math.round(35 * T[t]) : 0,
  def: slot === 'arm' ? 5 * t : 0 });
D.ITEM = [
  mk('w1', 'wep', 1, 'ดาบบ้านนา', { iron: 30, wood: 15 }), mk('w2', 'wep', 2, 'ดาบสองมือ', { iron: 140, wood: 60, scrap: 6 }),
  mk('w3', 'wep', 3, 'ดาบเชลยศึก', { iron: 600, wood: 250, scrap: 25 }), mk('w4', 'wep', 4, 'ง้าวนายกอง', { iron: 2400, wood: 900, scrap: 70, nampi: 3 }),
  mk('w5', 'wep', 5, 'ดาบเหล็กน้ำพี้', { iron: 9000, wood: 3000, scrap: 180, nampi: 15 }),
  mk('a1', 'arm', 1, 'เสื้อผ้าหยาบ', { herb: 15, wood: 25 }), mk('a2', 'arm', 2, 'เสื้อหนังควาย', { wood: 120, iron: 50, cloth: 6 }),
  mk('a3', 'arm', 3, 'เกราะหวาย', { wood: 550, iron: 220, cloth: 25 }), mk('a4', 'arm', 4, 'เกราะนายกอง', { wood: 1800, iron: 1400, cloth: 70, nampi: 3 }),
  mk('a5', 'arm', 5, 'เกราะเหล็กน้ำพี้', { wood: 5000, iron: 7000, cloth: 180, nampi: 15 }),
  mk('m1', 'amu', 1, 'ผ้าประเจียด', { herb: 25, rice: 60 }), mk('m2', 'amu', 2, 'ตะกรุดโทน', { herb: 90, iron: 60, cloth: 5 }),
  mk('m3', 'amu', 3, 'เสื้อยันต์', { herb: 380, rice: 900, cloth: 25 }), mk('m4', 'amu', 4, 'พิสมรคู่', { herb: 1300, iron: 900, cloth: 60, nampi: 3 }),
  mk('m5', 'amu', 5, 'ตะกรุดเก้าดอก', { herb: 4500, iron: 3500, cloth: 160, nampi: 15 }),
];
D.I = Object.fromEntries(D.ITEM.map(i => [i.id, i]));
D.TIER_OPEN = [0, 0, 5, 12, 21, 31]; // ผ่านกี่ด่านถึงตีของขั้นนี้ได้
D.QUAL = [{ n: 'ธรรมดา', m: 1 }, { n: 'งาม', m: 1.2 }, { n: 'ชั้นครู', m: 1.45 }];
D.USE = {
  potion: { n: 'ยาสมานแผล', d: 'รักษาทั้งทีม 30% ใช้ในศึก', cost: { herb: 25, rice: 40 } },
  bomb: { n: 'ไหไฟ', d: 'ไฟลุกใส่ศัตรูทุกตัว ใช้ในศึก', cost: { powder: 3, wood: 40 } },
  treat: { n: 'ข้าวคลุกอ้อย', d: 'ของโปรดสัตว์ อิ่มเต็มและโตไว', cost: { rice: 120, herb: 12 } },
};

D.PSTAGE = ['ตัวน้อย', 'กำลังซน', 'โตเต็มวัย', 'คู่ศึก']; D.PGROW = [0, 60, 220, 600];
D.PET = {
  rooster: { n: 'ไก่ชน', open: 4, sk: 'จิกตาข้าศึก', k: 'stun', m: 2.2, d: 'ตีเป้าหมายและมึน 2.5 วินาที', name: 'เจ้าเหลืองหาง' },
  dog: { n: 'หมาบางแก้ว', open: 8, sk: 'ฝูงเห่ากรรโชก', k: 'volley', m: 1.1, d: 'กัดสุ่ม 5 ครั้ง', name: 'เจ้าถ่าน' },
  buffalo: { n: 'ควายเผือก', open: 14, sk: 'เขาขวิดทั้งแถว', k: 'cleave', m: 2, d: 'ชนศัตรูทุกตัว', name: 'เจ้าทุย' },
  horse: { n: 'ม้าแกลบ', open: 20, sk: 'ควบส่งข่าว', k: 'rally', m: .25, d: 'ทั้งทีมตีแรงขึ้นและได้กำลังใจ', name: 'เจ้าลมทุ่ง' },
  elephant: { n: 'ช้างพลาย', open: 27, sk: 'งาพังค่าย', k: 'cleave', m: 3, d: 'ซัดศัตรูทุกตัวอย่างหนัก', name: 'พ่อพลายแก้ว' },
};
D.TRAIN = { pow: { n: 'ฝึกแรง', a: 'ตีแรง' }, spd: { n: 'ฝึกไว', a: 'พร้อมเร็ว' }, hrt: { n: 'ฝึกใจ', a: 'ทีมอึด' } };
// พัฒนาการ: เกิดตอนโตขึ้นแต่ละช่วง ตามด้านที่ฝึกมามากสุด
D.TRAIT = {
  pow: [{ n: 'ชอบเอาหัวดุน', atk: .15 }, { n: 'แรงเกินตัว', atk: .25 }, { n: 'ชนไม่ถอย', atk: .4 }],
  spd: [{ n: 'วิ่งรอบคอก', cd: .1 }, { n: 'หูไวตาไว', cd: .15 }, { n: 'มาก่อนเสียงเรียก', cd: .2 }],
  hrt: [{ n: 'นอนเฝ้าหน้าเรือน', hp: .04 }, { n: 'จำเสียงนายได้', hp: .06 }, { n: 'ไม่ทิ้งนาย', hp: .1 }],
};

const e = (n, hp, atk, iv, look, x) => ({ n, hp, atk, iv, look, ...x });
D.FOE = {
  sword: e('พลดาบอังวะ', 210, 24, 1.6, { h: 'ava', shirt: '#3d5f86', c: '#7a2e3a', w: 'sword' }),
  spear: e('พลหอกอังวะ', 260, 21, 1.8, { h: 'ava', shirt: '#4a7355', c: '#59345c', w: 'spear' }),
  bow: e('พลธนูอังวะ', 150, 30, 1.7, { h: 'ava', shirt: '#8a5a2c', c: '#2d5b5a', w: 'bow' }, { back: 1 }),
  gun: e('พลปืนอังวะ', 170, 44, 2.6, { h: 'ava', shirt: '#7a3048', c: '#2c3f66', w: 'gun' }, { back: 1 }),
  horse: e('ทหารม้าอังวะ', 380, 38, 1.7, { h: 'ava', shirt: '#3d5f86', c: '#7a2e3a', w: 'spear', m: 'horse' }),
  elephant: e('ช้างศึกอังวะ', 900, 55, 2.6, { h: 'ava', shirt: '#7a3048', c: '#59345c', w: 'spear', m: 'elephant' }),
};
const boss = (n, look, x) => ({ n, look: { h: 'avalord', b: 'thin', ...look }, ...x });
D.CH = [
  { n: 'ไฟที่ขุนสรรค์', where: 'ทุ่งขุนสรรค์', sky: 'dusk', foes: ['sword', 'sword', 'spear'], boss: boss('งาจุนหวุ่น', { shirt: '#3d5f86', c: '#7a2e3a', w: 'sword' }) },
  { n: 'เสียงกลองค่ายใหม่', where: 'วัดโพธิ์เก้าต้น', sky: 'dawn', foes: ['sword', 'spear', 'bow'], boss: boss('เยกิหวุ่น', { shirt: '#4a7355', c: '#59345c', w: 'spear' }) },
  { n: 'ทุ่งห้วยไผ่', where: 'ห้วยไผ่', sky: 'noon', foes: ['sword', 'bow', 'spear'], boss: boss('ติงจาโบ', { shirt: '#8a5a2c', c: '#2d5b5a', w: 'twin' }) },
  { n: 'คลองทับระจัน', where: 'คลองทับระจัน', sky: 'dusk', foes: ['spear', 'gun', 'sword', 'bow'], boss: boss('สุรินทจอข้อง', { shirt: '#7a3048', c: '#2c3f66', w: 'halberd', m: 'horse' }) },
  { n: 'คืนไร้จันทร์', where: 'ชายป่าบางระจัน', sky: 'night', foes: ['sword', 'horse', 'bow'], boss: boss('แยจออากา', { shirt: '#59345c', c: '#7a2e3a', w: 'twin' }) },
  { n: 'ปลัดเมืองทวาย', where: 'ทุ่งนาร้าง', sky: 'noon', foes: ['horse', 'gun', 'spear'], boss: boss('จิกแก', { shirt: '#2d5b5a', c: '#8a5a2c', w: 'halberd', m: 'horse' }) },
  { n: 'ขุนช้างบ้านขุนโลก', where: 'บ้านขุนโลก', sky: 'dawn', foes: ['elephant', 'gun', 'horse', 'bow'], boss: boss('อากาปันยี', { shirt: '#7a3048', c: '#e3a92c', w: 'halberd', m: 'elephant' }) },
  { n: 'ปืนใหญ่กับค่ายดิน', where: 'ค่ายบางระจัน', sky: 'night', foes: ['gun', 'elephant', 'gun', 'horse'], boss: boss('สุกี้พระนายกอง', { shirt: '#1f3350', c: '#c8322b', w: 'gun' }, { cannon: 1 }) },
];
D.STAGES = 40;
D.DAILY = [
  { id: 'tap', n: 'ลงแรงในค่าย 60 ครั้ง', need: 60 }, { id: 'win', n: 'ชนะศึก 3 ครั้ง', need: 3 }, { id: 'up', n: 'อัปอาคารหรือนักรบ 4 ครั้ง', need: 4 },
  { id: 'craft', n: 'ตีของ 1 ชิ้น', need: 1 }, { id: 'care', n: 'ดูแลสัตว์ 3 ครั้ง', need: 3 },
];
D.TAB = { camp: { n: 'ค่าย', open: 0 }, team: { n: 'กองกำลัง', open: 0 }, war: { n: 'ออกศึก', open: 0 }, call: { n: 'รวมพล', open: 2 }, craft: { n: 'ตีของ', open: 3 }, pet: { n: 'คอกสัตว์', open: 4 } };
root.D = D; if (typeof module !== 'undefined') module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
