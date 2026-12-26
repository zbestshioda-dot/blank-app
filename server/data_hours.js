'use strict';
// ⏰ stocks, small shops, opening hours, job games, crimes, bills. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ BUILDINGS, ROOMS, dayAt }) => {
// opening hours [open, close) in game hours
// ---------------------------------------------------------------- stock market (traded at the bank)
// Prices are a deterministic random walk from a fixed start date (so restarts keep the same history): mean-reverting around a slowly
// drifting fair value, with trend regimes and the odd news shock. One candle every 30 real seconds; vol = typical move per candle.
const STOCKS = [
  { id: 'TTECH', name: 'ไทยเทค', icon: '🏢', base: 120, vol: 0.006, desc: 'บริษัทไอทีที่พนักงานในเมืองทำงานอยู่' },
  { id: 'LTB', name: 'ธนาคารไลฟ์ทาวน์', icon: '🏦', base: 85, vol: 0.003, desc: 'การ์ดบริษัทโบนัสการ์ดมั่นคง ขึ้นลงช้า' },
  { id: 'FARM', name: 'สหกรณ์การเกษตร', icon: '🌾', base: 42, vol: 0.005, desc: 'ราคาพุ่งช่วงภัยแล้ง', ev: { drought: 0.004, rain: -0.002 } },
  { id: 'SEAFD', name: 'ประมงทองคำ', icon: '🐟', base: 28, vol: 0.006, desc: 'ธุรกิจปลาและอาหารทะเล' },
  { id: 'RIDE', name: 'ส่งไวเดลิเวอรี่', icon: '🛵', base: 65, vol: 0.008, desc: 'ขึ้นแรงช่วงเทศกาลและคนหิว', ev: { festival: 0.004, hungry: 0.004 } },
  { id: 'FUEL', name: 'พลังงานไทย', icon: '⛽', base: 150, vol: 0.004, desc: 'ปั๊มน้ำมันและพลังงาน' },
  { id: 'MOON', name: 'มูนคอยน์', icon: '🚀', base: 12, vol: 0.025, vol2: 0.015, desc: 'เสี่ยงสูงมาก ขึ้นลงทีละหลายสิบ%' },
];
const STOCK = { candleMs: 30000, epoch: Date.UTC(2026, 10, 1), fee: 0.01, feeMin: 5, keep: 240 };
// the 24-hour store: what it stocks and its shelf mark-up over the base price
const PSHOP = { items: ['popcorn', 'cottoncandy', 'icecream', 'soda', 'hotdog', 'balloon', 'parkplush', 'thaitea', 'kanomkrok', 'sausage', 'meatball', 'quaileggs', 'coconutice', 'luukchup', 'kanomthai'], markup: 1 };   // the amusement park's snack bar & souvenirs (+ the fair's snacks, which story quests ask for)
const SWEETS = { items: ['luukchup', 'kanomkrok', 'kanomthai', 'coconutice', 'khaotom', 'thaitea', 'namlamyai', 'lc_mango', 'lc_chili', 'lc_mangosteen', 'kanomchan', 'tongyib', 'foithong', 'tongyod', 'mango_rice', 'bualoy', 'kanomtan', 'sweet_box'], markup: 1 };   // 🍡 ป้าละมุน's Thai sweets by the lake (25 Dec)
const TSHOP = { items: ['offering', 'malai', 'amulet', 'khaotom', 'kanomthai', 'namlamyai', 'water'], markup: 1 };
const TEMPLEQ = { pray: 20, blessMin: 20, blessMul: 1.05, almsStops: 5, almsFrom: 5, almsTo: 10, almsPay: 340, almsTip: [20, 50], almsFood: ['khaotom', 'kanomthai', 'bread', 'water', 'namlamyai'] };
const CSTORE = { items: ['water', 'bread', 'coffee', 'bento', 'icecream', 'snack', 'drink', 'noodle', 'choco', 'painkiller', 'medkit', 'umbrella'], markup: 1.35 };
// 🕐 shops close for the night (24 Dec; workplaces too since 25 Dec, user: "the people there live lives of their own"; an hour of the game = 1.75 real minutes).
// Not in the list, or 0-24 = always open: hospital, police, fire, convenience stores, petrol, condo, casino, city hall. Keys = building ids, room kinds and station types (gym1 / gym).
// Who still gets in after closing: newcomers on their first day; who is in the middle of a shift or a dish finishes it (closing time in index.js)
const HOURS = { bakery: [5, 21], fashion: [8, 23], furnshop: [8, 22], barber: [8, 22], bank: [6, 21], dealer: [8, 22], toolshop: [6, 23], flower: [5, 21], plantshop: [5, 21], petshop: [7, 22], pet1: [7, 22], pet2: [7, 22], bar: [12, 27], arcade: [9, 26],
  market: [4, 22], restaurant: [6, 23], kitchen: [5, 23], office: [7, 22], school: [6, 21], warehouse: [6, 22], rider: [6, 24], estate: [7, 21], fishclub: [4, 22], fishstall: [4, 22], fishstall2: [4, 22], inn: [7, 22], library: [7, 22],
  tshop: [5, 21], gym: [5, 23], gym1: [5, 23], garage: [7, 21], fortune: [10, 26], craft: [7, 22], sweets: [6, 21], balloon: [8, 22], ranch: [5, 21],
  desk: [6, 22], monks: [4, 21],   // the people of the places that never close (and the beggars' uncle) sleep too: no job quests from them at night, the counter serves itself
  police: [0, 24], square: [0, 24], hospital: [0, 24], bstage: [0, 24] };
// job givers who go home with a shop's hours
const DESK_OF = { mechanic: 'garage', courier: 'warehouse', photographer: 'fashion', fishing: 'fishclub', rancher: 'ranch',
  police: 'desk', doctor: 'desk', cashier: 'desk', beggar: 'desk', monk: 'monks', templeboy: 'monks' };   // (the tough guy and the undertaker are night people)
// 🚪 the door in the back wall its people sleep behind: building -> where along the wall (n_door, public/jobstaff.js walks them in and out)
const NDOOR = { toolshop: 11.5, dealer: 8.15, school: 1.75, bank: 2.75, hospital: 7.95, office: 4.1, police: 8.6, warehouse: 11.85, restaurant: 1.9, kitchen: 8.95, rider: 8.5, fashion: 6.6, cstore: 9, cstore3: 8.8, cstore4: 9.2, furnshop: 5.4, barber: 8.35, pet1: 8.5, pet2: 5.4, flower: 5.4,
  casino: 4.4, arcade: 5.6, inn: 6.6, bar: 5, bakery: 8.8, condo: 5.6, gym1: 6.7, garage: 5.2, mayorhome: 6.5 };
const isOpen = (kind, h) => { const o = HOURS[kind]; return !o || (h >= o[0] && h < o[1]) || (o[1] > 24 && h < o[1] - 24); };   // past 24 = after midnight (the bar: 18-27 = 18:00-03:00)
const SHIFT = { start: 8, end: 17, grace: 8.25, lunch: null, ot: 21, otMul: 1.25 };   // ot: overtime after 17:00 until the office closes, paid x1.25
// doctors are paid for every game hour they spend inside the hospital during their shift
const DOCTOR = { start: 8, end: 20, wage: [88, 98, 110, 125, 140, 158, 178] };   // (old shift pay, kept for reference)
// ICU cases: pay per case by level, x (0.6 + 0.6 * score); a new case is ready this long after the last one
const ICU = { pay: [55, 60, 65, 70, 76, 83, 90], next: 45000, energy: 12,   // 17 Dec: 6 -> 12 (regen while walking covered it: doctors chained cases for free)
  cpr: { n: 20, bpm: [100, 110, 120] }, surgery: { steps: 5 }, };   // above office: needs a degree + licence
// lost-dog cases for police: find the dog before the time runs out; pay = base + perMin x the minutes the search took (x a speed bonus when found early)
// job mini-games, played on the client and paid by the server: score is capped by max and by how long the game ran (rate per second)
// 🎈 balloons: buy once, hold one in your hand (shown to everyone); shape 'h' = heart, 's' = star
const BALLOONS = {
  red: { name: 'ลูกโป่งแดง', c: '#ff4d5e', price: 80 }, blue: { name: 'ลูกโป่งฟ้า', c: '#4da6ff', price: 80 }, yellow: { name: 'ลูกโป่งเหลือง', c: '#ffd23a', price: 80 },
  green: { name: 'ลูกโป่งเขียว', c: '#5ad15a', price: 80 }, pink: { name: 'ลูกโป่งชมพู', c: '#ff8ad0', price: 100 }, purple: { name: 'ลูกโป่งม่วง', c: '#a77bff', price: 100 },
  white: { name: 'ลูกโป่งขาว', c: '#f4f4f4', price: 120 }, black: { name: 'ลูกโป่งดำ', c: '#3a3a44', price: 150 },
  heart: { name: 'ลูกโป่งหัวใจ', c: '#ff3a6a', price: 400, sh: 'h' }, star: { name: 'ลูกโป่งดาว', c: '#ffc21a', price: 400, sh: 's' },
  gold: { name: 'ลูกโป่งทองคำ', c: '#e8b830', price: 0, gems: 5, sh: 's' },
};
const JOBGAMES = {   // a job's own games: ~200–250 LC a minute at Lv1, the short rest included (22 Dec: they paid a third of a mission). Checked by server/workpay.test.js
  spot:  { career: 'police', name: 'จับผิดภาพหาโจร', icon: '🔍', energy: 5, cd: 10, min: 10, max: 8, per: 20, rate: .7 },
  shoot: { career: 'police', name: 'ซ้อมยิงเป้า', icon: '🎯', energy: 4, cd: 10, min: 20, max: 30, per: 4.6, rate: 1.6 },
  cash:  { career: 'cashier', name: 'คิดเงินทอนลูกค้า', icon: '🧾', energy: 4, cd: 8, min: 20, max: 10, per: 20.5, rate: .4 },
  type:  { career: 'office', name: 'พิมพ์เอกสารตามแบบ', icon: '⌨️', energy: 4, cd: 10, min: 10, max: 12, per: 20, rate: .5 },
  stock: { career: 'cashier', name: 'เติมของและจัดเรียงชั้น', icon: '📦', energy: 4, cd: 8, min: 20, max: 45, per: 3.5, rate: 1.2 },
  vend:  { career: 'merchant', name: 'ส่งของเติมตู้กดน้ำ', icon: '🥤', energy: 4, cd: 12, min: 20, max: 30, per: 5.4, rate: 1.3 },
  mix:   { career: 'bartender', name: 'ผสมเครื่องดื่มตามออเดอร์', icon: '🍸', energy: 4, cd: 8, min: 15, max: 12, per: 14, rate: .5 },
  // 🆕 22 Dec: jobs that only had missions (public/workgames.js)
  teach: { career: 'teacher', name: 'ตรวจการบ้าน', icon: '📝', energy: 4, cd: 8, min: 10, max: 24, per: 8.2, rate: .8 },
  sweep: { career: 'templeboy', name: 'กวาดลานวัด', icon: '🧹', energy: 4, cd: 8, min: 10, max: 36, per: 5, rate: 2.4 },
  fix:   { career: 'mechanic', name: 'ซ่อมรถด่วน', icon: '🛠️', energy: 4, cd: 8, min: 10, max: 24, per: 8.4, rate: .8 },
  arm:   { career: 'thug', name: 'งัดข้อกับขาใหญ่', icon: '💪', energy: 4, cd: 8, min: 10, max: 24, per: 9, rate: .8 },
  stack: { career: 'courier', name: 'เรียงกล่องขึ้นรถเข็น', icon: '📦', energy: 4, cd: 8, min: 10, max: 36, per: 5, rate: 1.4 },
  slice: { career: '', name: 'หั่นผักผลไม้', icon: '🔪', energy: 5, cd: 18, min: 10, max: 70, per: 1.3, rate: 2.5, dayCap: 3000 },   // (3 Dec: was 1.5, paid more per ⚡ than every career game) anyone, at the big kitchen; capped per day
};
// the police "find the thief" case: like the lost dog, but drive out to where the red-named thief was seen and catch him
// 🚔 crimes, wanted stars and the jail (virtue: -1000..1000)
const CRIMES = { pick: { name: 'ล้วงกระเป๋า', icon: '👛', virtue: -50, star: 1, cd: 60000, take: .05, max: 300, ok: .7 },
  hit: { name: 'ทำร้ายร่างกาย', icon: '👊', virtue: -100, star: 2, cd: 60000, dmg: 10 } };
// 👻 wandering ghosts: only a brahmin or a shaman sees them; bring what the ghost longs for and it moves on
const GHOST = { n: 6, pay: 300, shamanMul: 1.6, respawn: 45e3, cd: 1500,
  wishes: [['offering', 'ยายผีเฝ้าวัด', 'อยากไหว้พระครั้งสุดท้าย ขอธูปเทียนดอกไม้หน่อยลูก'], ['malai', 'ผีสาวรอคนรัก', 'เขาสัญญาจะเอามาลัยมาให้... ช่วยเอามาแทนเขาได้ไหม'],
    ['khaotom', 'ผีตาหิวโหย', 'ไม่ได้กินข้าวต้มมัดฝีมือเมียมาตั้งนาน...'], ['kanomthai', 'ผีเด็กน้อย', 'หนูอยากกินขนมไทย แม่ไม่เคยซื้อให้เลย'],
    ['namlamyai', 'ผีคนงานก่อสร้าง', 'ร้อนเหลือเกิน ขอน้ำลำไยเย็นๆ สักแก้ว'], ['water', 'ผีหลงทาง', 'เดินมาไกล คอแห้งมาก ขอน้ำดื่มหน่อย'],
    ['bread', 'ผีนักเรียน', 'ตอนมีชีวิตไม่เคยได้กินขนมปังตอนพักเที่ยงเลย'], ['fried_rice', 'ผีพ่อค้าเก่า', 'คิดถึงข้าวผัดร้านประจำ ช่วยหามาให้ที'],
    ['grilled_fish', 'ผีชาวประมง', 'ขอปลาเผาสักตัว แล้วข้าจะไปสงบ'], ['tilapia', 'ผีแมวเหมียว', 'เมี้ยว... (อยากกินปลานิล)'], ['carp', 'ผีลุงตกปลา', 'ทั้งชีวิตตกปลาไนไม่เคยได้ ช่วยเอามาให้ดูที']] };
const JAIL = { perStar: 120e3, bail: 800, reward: 250, xp: 1, npcAfter: 60e3, npcMax: 3 * 60e3, work: { cut: 20e3, virtue: 5, cd: 8000 } };
const THIEFQ = { energy: 6, next: 30000, base: 85, perMin: 80, names: ['ไอ้เสือดำ', 'ไอ้โจ๊ก', 'เจ้ามืด', 'ไอ้ตี๋มือไว', 'เจ้าหน้ากาก', 'ไอ้ปลาไหล', 'เจ้าจิ้งจก'], stole: ['กระเป๋าสตางค์', 'มือถือ', 'สร้อยทอง', 'กล้องถ่ายรูป', 'จักรยาน', 'นาฬิกาหรู'] };
const DOGQ = { next: 27000, energy: 5, base: 70, perMin: 90, early: .25, minSteps: 40, maxSteps: 150,
  dogs: ['shiba', 'golden', 'corgi', 'pug', 'husky', 'dalmatian', 'poodle', 'pom', 'chihuahua'],
  names: ['โมจิ', 'ถุงเงิน', 'ทองดี', 'บราวนี่', 'ข้าวปั้น', 'ลัคกี้', 'มะลิ', 'ซุปเปอร์', 'โบว์', 'หมูกรอบ', 'ลาเต้', 'ขาวจั๊วะ'],
  owners: ['คุณยายบุญมี', 'น้องปิ่น', 'ลุงสมชาย', 'ป้าแดง', 'คุณหมอใจดี', 'เด็กชายต้น', 'พี่ติ๊ก', 'ครูสมศรี'] };
// calendar: 12 months of 30 game days (a month = 12 real hours, a year = 6 real days). Water & electricity are billed monthly.
const MONTH_DAYS = 30;
const MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const monthIdx = t => Math.floor(dayAt(t) / MONTH_DAYS);
const YEAR0 = 1247100 - 27 * MONTH_DAYS * 12;   // 30-day months start on 1 ม.ค. 2596 (game day 1247100), after the old 5-day calendar's 2595, so lotto keys never repeat
const dateAt = t => { const d = dayAt(t) - YEAR0; return { day: d % MONTH_DAYS + 1, month: Math.floor(d / MONTH_DAYS) % 12, year: 2569 + Math.floor(d / MONTH_DAYS / 12) }; };
// a home's monthly bill: a fixed part + what you used (nights slept, furniture that runs on power)
const UTIL = { water: 80, waterPerSleep: 12, elec: 110, elecPerComfort: 15, elecPerSleep: 10, lateFee: 0.15 };   // roughly half of the old rates (150/25, 220/35/20)
for (const r of ROOMS) { r.hours = HOURS[r.rk] || null; const x = r.id === 'r_' + r.bld && NDOOR[r.bld]; if (x) { r.nd = [r.x + x, r.y + 1.03]; r.furniture.push(['n_door', ...r.nd]); } }
for (const b of BUILDINGS) b.hours = HOURS[b.house !== undefined ? 'house' : b.id] || null;

return {
  BALLOONS, CRIMES, CSTORE, DESK_OF, DOCTOR, DOGQ, GHOST, HOURS, ICU, JAIL, JOBGAMES, MONTHS, MONTH_DAYS, PSHOP, SHIFT, STOCK, STOCKS, SWEETS, TEMPLEQ,
  THIEFQ, TSHOP, UTIL, YEAR0, dateAt, isOpen, monthIdx,
};
};
