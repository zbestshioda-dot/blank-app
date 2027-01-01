'use strict';
// 🏅 titles and achievements. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ CAREERS }) => {
// prestige titles bought with money (a money sink for the rich): not achievements, never counted in the achievement total
// the supporter title from the 49 LC top-up pack: lasts 30 days per purchase (stacks), sparkly rarity 8
const PAY_TITLE = { id: 'vip', title: '💖 ผู้สนับสนุนเมือง', r: 8, days: 30 };
const LUX_TITLES = [
  { id: 'lux1', title: 'คนมีอันจะกิน', r: 4, price: 1000000 },
  { id: 'lux2', title: 'พ่อเลี้ยงใหญ่', r: 5, price: 5000000 },
  { id: 'lux3', title: 'เจ้าสัวแห่งเมือง', r: 5, price: 20000000 },
  { id: 'lux4', title: 'ราชันย์เงินตรา', r: 7, price: 100000000 },
];
const ACHIEVEMENTS = [
  { id: 'zsurv1', old: 1, r: 3, c: null, stat: 'zsurvive', n: 1, title: 'ผู้รอดชีวิต', desc: 'รอดจากคืนปล่อยผีได้ 1 ครั้ง' },
  { id: 'zsurv5', old: 1, r: 5, c: null, stat: 'zsurvive', n: 5, title: 'นักล่าซอมบี้', desc: 'รอดจากคืนปล่อยผีได้ 5 ครั้ง' },
  { id: 'bus99_3', r: 4, c: null, stat: 'bus99', n: 3, title: 'ขาประจำสาย 99', desc: 'สะสมตั๋วรถเมล์สาย 99 ได้ 3 ใบ' },
  { id: 'bus99_12', r: 7, c: null, stat: 'bus99', n: 12, title: 'ผู้โดยสารคนที่ 13', desc: 'สะสมตั๋วรถเมล์สาย 99 ครบทั้ง 12 ใบ' },
  { id: 'egg_legend', r: 7, c: null, stat: 'legendfish', n: 1, title: 'ผู้พิชิตตำนาน', desc: 'ตกปลาในตำนานได้', secret: 1 },
  { id: 'egg_explore', r: 4, c: null, stat: 'secrets', n: 1, title: 'นักสำรวจ', desc: 'เจอที่ลับในเมือง', secret: 1 },
  { id: 'tome10', r: 7, c: null, stat: 'tomes', n: 10, title: 'ผู้ไขตำราทั้งสิบ', desc: 'ไขตำราลับครบ 10 เล่ม', secret: 1 },
  { id: 'egg_explore5', r: 5, c: null, stat: 'secrets', n: 5, title: 'นักสำรวจตัวจริง', desc: 'เจอที่ลับครบทั้ง 5 จุด', secret: 1 },
  { id: 'egg_mayor', r: 4, c: null, stat: 'mayorfound', n: 1, title: 'ตาเหยี่ยว', desc: 'จับได้ว่านายกฯ ปลอมตัวมาเดินเล่น', secret: 1 },
  { id: 'egg_wish', r: 3, c: null, stat: 'wishwin', n: 1, title: 'ดวงเฮง', desc: 'โยนเหรียญที่น้ำพุแล้วได้เงินก้อน', secret: 1 },
  { id: 'off1', r: 1, c: 'office', stat: 'shifts', n: 3, title: 'มนุษย์เงินเดือน', desc: 'เข้างานครบ 3 วัน' },
  { id: 'off2', r: 2, c: 'office', stat: 'ontime', n: 10, title: 'ตรงต่อเวลา', desc: 'เข้างานตรงเวลา 10 วัน' },
  { id: 'off3', r: 3, c: 'office', stat: 'promo', n: 4, title: 'ผู้จัดการไฟแรง', desc: 'ได้เลื่อนตำแหน่ง 4 ครั้ง' },
  { id: 'far1', r: 1, stat: 'harvest', n: 15, title: 'มือใหม่หัดปลูก', desc: 'เก็บเกี่ยว 15 ครั้ง' },
  { id: 'far2', r: 3, stat: 'plots', n: 30, title: 'เจ้าของไร่', desc: 'ขุดแปลงดินในสวนที่บ้านครบ 30 ช่อง' },
  { id: 'far3', r: 3, stat: 'durian', n: 10, title: 'ราชาทุเรียน', desc: 'เก็บทุเรียน 10 ครั้ง' },
  { id: 'fis1', r: 1, c: null, stat: 'fish', n: 25, title: 'นักตกปลา', desc: 'ตกปลาได้ 25 ตัว' },
  { id: 'fis2', r: 4, c: null, stat: 'shark', n: 1, title: 'นักล่าฉลาม', desc: 'ตกฉลามได้' },
  { id: 'fis3', r: 5, c: null, stat: 'chest', n: 1, title: 'ผู้โชคดี', desc: 'ตกได้หีบสมบัติ' },
  { id: 'mer1', r: 1, c: 'merchant', stat: 'wholesale', n: 50, title: 'พ่อค้าหน้าใหม่', desc: 'ประมูลชนะได้สินค้ารวม 50 ชิ้น' },
  { id: 'mer2', r: 3, c: 'merchant', stat: 'psold', n: 100, title: 'เจ้าสัว', desc: 'ขายของให้ผู้เล่นอื่น 100 ชิ้น' },
  { id: 'che1', r: 2, c: 'chef', stat: 'cooked', n: 20, title: 'แม่ครัวหัวป่าก์', desc: 'ปรุงอาหาร 20 จาน' },
  { id: 'che2', r: 4, c: 'chef', stat: 'cooked', n: 100, title: 'เชฟกระทะเหล็ก', desc: 'ปรุงอาหาร 100 จาน' },
  { id: 'doc1', r: 2, c: 'doctor', stat: 'treated', n: 5, title: 'หมอใจดี', desc: 'รักษาคนไข้หาย 5 คน' },
  { id: 'doc2', r: 4, c: 'doctor', stat: 'treated', n: 50, title: 'หัตถ์เทวดา', desc: 'รักษาคนไข้หาย 50 คน' },
  { id: 'doc3', r: 3, c: 'doctor', stat: 'revived', n: 3, title: 'ผู้กู้ชีพ', desc: 'ช่วยชีวิตผู้เล่นที่หมดสติ 3 ครั้ง' },
  { id: 'rid1', r: 1, c: 'rider', stat: 'delivered', n: 10, title: 'ไรเดอร์สายฟ้า', desc: 'ส่งอาหารสำเร็จ 10 ออเดอร์' },
  { id: 'rid2', r: 3, c: 'rider', stat: 'delivered', n: 60, title: 'ขาซิ่งประจำเมือง', desc: 'ส่งอาหารสำเร็จ 60 ออเดอร์' },
  { id: 'beg1', r: 1, c: 'beggar', stat: 'alms', n: 20, title: 'ผู้ยากไร้', desc: 'ได้รับเงินบริจาค 20 ครั้ง' },
  { id: 'gen5', r: 1, c: null, stat: 'donated', n: 5, title: 'ใจบุญ', desc: 'บริจาคให้ขอทาน 5 ครั้ง' },
  { id: 'gen6', r: 2, c: null, stat: 'cravings', n: 10, title: 'นักชิม', desc: 'กินของที่อยากกินได้ทันเวลา 10 ครั้ง' },
  { id: 'gen1', r: 1, c: null, stat: 'trades', n: 5, title: 'นักเจรจา', desc: 'แลกเปลี่ยนกับผู้เล่นอื่น 5 ครั้ง' },
  { id: 'gen2', r: 3, c: null, stat: 'worth', n: 100000, title: 'เศรษฐีใหม่', desc: 'มีทรัพย์สินรวม 100,000 LC' },
  { id: 'gen3', r: 1, c: null, stat: 'calls', n: 5, title: 'สายโทรศัพท์', desc: 'โทรคุยกับเพื่อน 5 ครั้ง' },
  { id: 'gen4', r: 3, c: null, stat: 'degree', n: 1, title: 'บัณฑิต', desc: 'เรียนจบปริญญาตรี' },
  { id: 'fis4', r: 4, c: null, stat: 'fish', n: 300, title: 'เจ้าแห่งท้องน้ำ', desc: 'ตกปลาได้ 300 ตัว' },
  { id: 'fis6', r: 5, c: null, stat: 'shark', n: 10, title: 'ราชาฉลาม', desc: 'ตกฉลามได้ 10 ตัว' },
  { id: 'him1', r: 5, c: null, stat: 'himma', n: 1, title: 'ผู้พบหิมพานต์', desc: 'ตกปลาหิมพานต์ได้ 1 ชนิด' },
  { id: 'him6', r: 7, c: null, stat: 'himma', n: 6, title: 'ผู้พิชิตหิมพานต์', desc: 'ตกปลาหิมพานต์ได้ครบ 6 ชนิด' },
  { id: 'fis7', r: 3, c: null, stat: 'fishdex', n: 15, title: 'นักสะสมปลา', desc: 'ตกปลาได้ครบ 15 ชนิด' },
  { id: 'fis8', r: 4, c: null, stat: 'epicfish', n: 5, title: 'ตำนานริมน้ำ', desc: 'ตกปลาระดับมหากาพย์ขึ้นไปได้ 5 ตัว' },
  { id: 'fis9', r: 5, c: null, stat: 'goldenfish', n: 1, title: 'ผู้ครอบครองปลาทองคำ', desc: 'ตกปลาทองคำได้' },
  { id: 'far4', r: 4, stat: 'harvest', n: 200, title: 'เทพเกษตร', desc: 'เก็บเกี่ยว 200 ครั้ง' },
  { id: 'che3', r: 5, c: 'chef', stat: 'cooked', n: 500, title: 'ยอดเชฟแห่งเมือง', desc: 'ปรุงอาหาร 500 จาน' },
  { id: 'doc4', r: 5, c: 'doctor', stat: 'treated', n: 200, title: 'แพทย์ในตำนาน', desc: 'รักษาคนไข้หาย 200 คน' },
  { id: 'rid3', r: 5, c: 'rider', stat: 'delivered', n: 300, title: 'ตำนานไรเดอร์', desc: 'ส่งอาหารสำเร็จ 300 ออเดอร์' },
  { id: 'beg2', r: 3, c: 'beggar', stat: 'alms', n: 200, title: 'ขอทานพันล้าน', desc: 'ได้รับเงินบริจาค 200 ครั้ง' },
  { id: 'gen7', r: 5, c: null, stat: 'worth', n: 1000000, title: 'มหาเศรษฐี', desc: 'มีทรัพย์สินรวม 1,000,000 LC' },
  { id: 'gen8', r: 3, c: null, stat: 'trades', n: 50, title: 'นักค้าขายตัวยง', desc: 'แลกเปลี่ยนกับผู้เล่นอื่น 50 ครั้ง' },
  { id: 'gen9', r: 4, c: null, stat: 'donated', n: 50, title: 'นักบุญแห่งเมือง', desc: 'บริจาคให้ขอทาน 50 ครั้ง' },
  { id: 'gen10', r: 2, c: null, stat: 'calls', n: 50, title: 'คนช่างคุย', desc: 'โทรคุยกับเพื่อน 50 ครั้ง' },
  { id: 'gen11', r: 3, c: null, stat: 'cravings', n: 50, title: 'นักชิมระดับมิชลิน', desc: 'กินของที่อยากกินได้ทันเวลา 50 ครั้ง' },
  { id: 'gen12', r: 2, c: null, stat: 'mails', n: 10, title: 'นักเขียนจดหมาย', desc: 'ส่งจดหมายถึงผู้เล่นอื่น 10 ฉบับ' },
  // 🤝 the pair book (server/mentor.js): can't be bought
  { id: 'mtee1', r: 2, stat: 'mentee', n: 1, title: 'น้องใหม่ใจกล้า', desc: 'ทำสมุดคู่กับพี่เลี้ยงสำเร็จ' },
  { id: 'mtor1', r: 3, stat: 'mentored', n: 1, title: 'พี่ใจดี', desc: 'ดูแลน้องใหม่จนสมุดคู่สำเร็จ 1 คน' },
  { id: 'mtor3', r: 4, stat: 'mentored', n: 3, title: 'พี่เลี้ยงประจำเมือง', desc: 'ดูแลน้องใหม่จนสมุดคู่สำเร็จ 3 คน' },
  { id: 'mtor10', r: 5, stat: 'mentored', n: 10, title: 'ครูของเมือง', desc: 'ดูแลน้องใหม่จนสมุดคู่สำเร็จ 10 คน' },
  // loyalty and long-term goals
  { id: 'log7', r: 1, stat: 'loginDays', n: 7, title: 'ขาประจำ', desc: 'เข้าเกมรวม 7 วัน' },
  { id: 'log30', r: 3, stat: 'loginDays', n: 30, title: 'ชาวเมืองตัวจริง', desc: 'เข้าเกมรวม 30 วัน' },
  { id: 'log100', r: 5, stat: 'loginDays', n: 100, title: 'ตำนานแห่งเมือง', desc: 'เข้าเกมรวม 100 วัน' },
  { id: 'wk1', r: 2, stat: 'weekAll', n: 1, title: 'นักล่าเควสต์', desc: 'ทำเควสต์รายสัปดาห์ครบ 1 สัปดาห์' },
  { id: 'wk4', r: 4, stat: 'weekAll', n: 4, title: 'ยอดนักผจญภัย', desc: 'ทำเควสต์รายสัปดาห์ครบ 4 สัปดาห์' },
  // small steps: no title, just 💎1–3 (nt = no title, g = diamonds)
  ...[['s_fish1', 'fish', 1, 1, 'ปลาตัวแรก', 'ตกปลาได้ตัวแรก'], ['s_fish100', 'fish', 100, 3, 'ปลาร้อยตัว', 'ตกปลาได้ 100 ตัว'],
    ['s_dex5', 'fishdex', 5, 2, 'สมุดปลาเล่มเล็ก', 'บันทึกปลาลงสมุดภาพ 5 ชนิด'], ['s_harv1', 'harvest', 1, 1, 'ผลผลิตแรก', 'เก็บเกี่ยวได้ครั้งแรก'],
    ['s_harv50', 'harvest', 50, 2, 'มือเปื้อนดิน', 'เก็บเกี่ยว 50 ครั้ง'], ['s_shift1', 'shifts', 1, 1, 'วันแรกของการทำงาน', 'เข้างานครบ 1 วัน'],
    ['s_login3', 'loginDays', 3, 1, 'กลับมาอีกแล้ว', 'เข้าเกมรวม 3 วัน'], ['s_login14', 'loginDays', 14, 2, 'สองสัปดาห์ในเมือง', 'เข้าเกมรวม 14 วัน'],
    ['s_call1', 'calls', 1, 1, 'ฮัลโหล', 'โทรหาเพื่อนครั้งแรก'], ['s_mail1', 'mails', 1, 1, 'จดหมายฉบับแรก', 'ส่งจดหมายถึงผู้เล่นอื่นครั้งแรก'],
    ['s_trade1', 'trades', 1, 1, 'ดีลแรก', 'แลกเปลี่ยนกับผู้เล่นอื่นครั้งแรก'], ['s_donate1', 'donated', 1, 1, 'ใจบุญ', 'บริจาคให้ขอทานครั้งแรก'],
    ['s_cook5', 'cooked', 5, 1, 'เข้าครัว', 'ทำอาหาร 5 จาน'], ['s_crave3', 'cravings', 3, 1, 'อยากกินต้องได้กิน', 'กินของที่อยากกินทันเวลา 3 ครั้ง'],
    ['s_rides5', 'rides', 5, 2, 'ขาเครื่องเล่น', 'เล่นเครื่องเล่นในสวนสนุก 5 ครั้ง'], ['s_pray3', 'pray', 3, 1, 'สายบุญ', 'ไหว้พระ 3 ครั้ง'],
    ['s_quiz5', 'quizOk', 5, 2, 'หัวไว', 'ตอบคำถามถูก 5 ข้อ'], ['s_miss3', 'missions', 3, 2, 'รับจ๊อบ', 'ทำภารกิจสำเร็จ 3 ครั้ง'],
    ['s_dogs1', 'dogs', 1, 1, 'เพื่อนสี่ขา', 'ดูแลน้องหมาครั้งแรก'], ['s_worth50k', 'worth', 50000, 3, 'เริ่มมีเก็บ', 'มีทรัพย์สินรวม 50,000 LC']]
    .map(([id, stat, n, g, title, desc]) => ({ id, r: 1, nt: 1, g, stat, n, title, desc })),
  // 💼 career levels for the jobs that had no achievements yet (stat lv_<career> = highest job level reached)
  ...Object.entries({ police: ['สายตรวจหน้าใหม่', 'มือปราบประจำเมือง', 'ผู้พิทักษ์ในตำนาน'], monk: ['พระนวกะ', 'พระผู้ทรงศีล', 'หลวงพ่อศักดิ์สิทธิ์'],
    cashier: ['แคชเชียร์มือไว', 'หัวหน้ากะ', 'เทพเครื่องคิดเงิน'], templeboy: ['ลูกศิษย์วัด', 'เด็กวัดขยัน', 'ศิษย์เอกแห่งวัด'],
    undertaker: ['สัปเหร่อฝึกหัด', 'สัปเหร่อใจกล้า', 'ผู้ส่งวิญญาณ'], mechanic: ['ช่างมือใหม่', 'ช่างประจำอู่', 'หมอรถในตำนาน'],
    thug: ['นักเลงหน้าใหม่', 'ลูกพี่ประจำตลาด', 'เจ้าพ่อใจดี'], photographer: ['ตากล้องมือใหม่', 'ช่างภาพมืออาชีพ', 'ปรมาจารย์ชัตเตอร์'],
    detective: ['นักสืบฝึกหัด', 'นักสืบตาไว', 'ยอดนักสืบแห่งเมือง'], courier: ['คนส่งของขยัน', 'พนักงานส่งของดีเด่น', 'ตำนานส่งไว'],
    bartender: ['บาร์เทนเดอร์มือใหม่', 'มือเชคเกอร์', 'เจ้าแห่งค็อกเทล'] })
    .flatMap(([c, ts]) => [[5, 2], [15, 3], [30, 5]].map(([n, r], i) => ({ id: `cj_${c}${n}`, r, c, stat: 'lv_' + c, n, title: ts[i], desc: `อาชีพ${CAREERS[c].name}ถึง Lv.${n}` }))),
  // 📖 townsfolk stories (server/stories.js): finishing an arc gives its title
  { id: 'st_dam', r: 4, c: null, stat: 'story_dam', n: 1, title: 'คู่หูล่าตำนาน', desc: 'ช่วยพี่ดำจนจบเรื่อง "ตำนานเจ้าดำน้อย"' },
  { id: 'st_somjai', r: 5, c: null, stat: 'story_somjai', n: 1, title: 'ผู้พาลูกกลับบ้าน', desc: 'ช่วยป้าสมใจจนจบเรื่อง "ขนมห่อที่เกิน"' },
  { id: 'st_choei', r: 5, c: null, stat: 'story_choei', n: 1, title: 'ผู้ทำให้ตาเฉยพูด', desc: 'ช่วยตาเฉยจนจบเรื่อง "ชายผู้ไม่พูด"' },
  { id: 'st_tonkla', r: 4, c: null, stat: 'story_tonkla', n: 1, title: 'ผู้เล่นคนที่ 2', desc: 'ช่วยต้นกล้าจนจบเรื่อง "ตู้เกมหมายเลขศูนย์"' },
  { id: 'st_mprang', r: 4, c: null, stat: 'story_mprang', n: 1, title: 'พี่เงาคนที่สอง', desc: 'ช่วยน้องมะปรางจนจบเรื่อง "พี่เงา"' },
  // 🏗️ building the town together (stat 'built' = baht donated in total)
  { id: 'works1', r: 3, c: null, stat: 'works', n: 200, title: 'ช่างของเมือง', desc: 'ส่งของช่วยสร้างเมืองครบ 200 แต้มช่าง' },   // 🏪 server/works.js TITLE
  { id: 'build1', r: 3, c: null, stat: 'built', n: 100000, title: 'ผู้ร่วมสร้างเมือง', desc: 'ลงขันสร้างเมืองรวม 100,000 LC' },
  { id: 'build2', r: 5, c: null, stat: 'built', n: 1000000, title: 'เสาหลักของเมือง', desc: 'ลงขันสร้างเมืองรวม 1,000,000 LC' },
  { id: 'build3', r: 7, c: null, stat: 'built', n: 10000000, title: 'ผู้สร้างตำนานเมือง', desc: 'ลงขันสร้างเมืองรวม 10,000,000 LC' },
  // 📖 finishing many stories: titles + diamonds (the 50th also pays 100,000 LC, see storyAdv)
  { id: 'story10', r: 4, g: 30, c: null, stat: 'storyDone', n: 10, title: 'นักฟังเรื่องเล่า', desc: 'จบเนื้อเรื่องของชาวเมือง 10 เรื่อง' },
  { id: 'story25', r: 5, g: 80, c: null, stat: 'storyDone', n: 25, title: 'คนที่ทั้งเมืองไว้ใจ', desc: 'จบเนื้อเรื่องของชาวเมือง 25 เรื่อง' },
  { id: 'story50', r: 7, g: 300, c: null, stat: 'storyDone', n: 50, title: 'ผู้รู้ความลับของเมือง', desc: 'จบเนื้อเรื่องครบทั้ง 50 เรื่อง · ได้ 100,000 LC ด้วย' },
  // 📕 main story endings (server/mainstory.js)
  ...Object.entries(require('./mainstory').ENDS).map(([k, e]) => ({ id: 'end_' + k, r: k === 'secret' ? 7 : 5, c: null, stat: 'end_' + k, n: 1, title: e.name, desc: `ได้ฉากจบ ${e.tag} ของเรื่องหลัก` })),
  { id: 'msall', r: 7, c: null, stat: 'msEnds', n: 6, title: 'ผู้โดยสารทุกเที่ยว', desc: 'สะสมฉากจบเรื่องหลักครบทั้ง 6 แบบ' },
  ...Object.entries(require('./stories')).filter(([, v]) => v.ttl).map(([o, v]) => ({ id: 'st_' + o, r: 4, c: null, stat: 'story_' + o, n: 1, title: v.ttl, desc: `จบเรื่อง "${v.name}"` })),   // 📖 newer arcs carry their own title
  // 🛠️ equipment: job tools, vehicles, fishing rods (absolute counts, refreshed by eqSweep on the server)
  { id: 'eq_t1', r: 1, nt: 1, g: 1, stat: 'toolup', n: 1, title: 'อุปกรณ์ชิ้นแรก', desc: 'อัปเกรดอุปกรณ์อาชีพครั้งแรก' },
  { id: 'eq_t2', r: 2, c: null, stat: 'toolup', n: 6, title: 'คนมีของ', desc: 'อัปเกรดอุปกรณ์อาชีพรวม 6 ระดับ' },
  { id: 'eq_t3', r: 3, c: null, stat: 'tooltop', n: 1, title: 'ช่างอัปเกรด', desc: 'อัปเกรดอุปกรณ์อาชีพจนสูงสุด 1 ชิ้น' },
  { id: 'eq_t4', r: 5, c: null, stat: 'tooltop', n: 4, title: 'เจ้าแห่งอุปกรณ์', desc: 'อัปเกรดอุปกรณ์อาชีพจนสูงสุด 4 ชิ้น' },
  { id: 'eq_v1', r: 1, nt: 1, g: 2, stat: 'garage', n: 1, title: 'พาหนะคันแรก', desc: 'มีรถหรือพาหนะเป็นของตัวเอง' },
  { id: 'eq_v2', r: 3, c: null, stat: 'garage', n: 3, title: 'นักสะสมรถ', desc: 'มีพาหนะ 3 คัน' },
  { id: 'eq_v3', r: 5, c: null, stat: 'garage', n: 8, title: 'เจ้าของโชว์รูม', desc: 'มีพาหนะ 8 คัน' },
  { id: 'eq_r1', r: 2, c: null, stat: 'rods', n: 3, title: 'นักสะสมเบ็ด', desc: 'มีเบ็ดตกปลา 3 คัน' },
];
// title rarity: common → legendary (colour on the name tag)
const RARITY = [null, { name: 'ธรรมดา', col: '#e8e8e8' }, { name: 'ไม่ธรรมดา', col: '#7be07b' }, { name: 'หายาก', col: '#62b8ff' }, { name: 'มหากาพย์', col: '#d08cff' }, { name: 'ตำนาน', col: '#ffb43c' }];

return { ACHIEVEMENTS, LUX_TITLES, PAY_TITLE, RARITY };
};
