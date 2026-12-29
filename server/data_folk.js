'use strict';
// 💞 illnesses, the townsfolk. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = () => {
// ================================================================= health
const DISEASES = {
  cold:    { name: 'ไข้หวัด', icon: '🤒', cure: 'fever', drain: 0.05, income: 0.8, sym: ['ตัวร้อน มีไข้', 'ไอ จาม น้ำมูกไหล', 'หนาวสั่น'], cause: 'ตากฝนนานๆ อยู่ใกล้คนป่วย หรือช่วงไข้หวัดระบาด', self: 'นั่งหรือนอนพักในอาคาร 1 นาทีก็หาย หรือให้หมอรักษา' },
  flu:     { name: 'ไข้หวัดใหญ่', icon: '🦠', cure: 'antiviral', drain: 0.12, income: 0.7, hunger: 1.3, sym: ['ไข้สูง ปวดเมื่อยทั้งตัว', 'ไอแห้ง เจ็บคอ', 'อ่อนเพลียมาก'], cause: 'ช่วงไข้หวัดใหญ่ระบาด ติดต่อกันได้', self: 'อันตราย! เลือดลดเร็ว ต้องให้หมอรักษา' },
  exhaust: { name: 'อ่อนเพลียสะสม', icon: '😵', cure: 'iv', regen: 0.5, income: 0.85, drain: 0.02, sym: ['เหนื่อยง่าย หน้ามืด', 'กล้ามเนื้ออ่อนแรง', 'ใจสั่น'], cause: 'ทำงานตอนพลังงานต่ำ', self: 'นอนพักให้หายง่วงจะหาย หรือให้หมอรักษา' },
  insomnia:{ name: 'อดนอน', icon: '🥱', cure: 'sleep', income: 0.75, sym: ['ง่วงตลอดเวลา ตาลอย', 'สมาธิสั้น ทำงานพลาด', 'ปวดหัวตื้อๆ'], cause: 'ไม่ได้นอนนานเกิน 2 วันในเกม', self: 'นอนที่บ้าน หรือนั่งพักหลับตาจนหายง่วง' },
  poison:  { name: 'อาหารเป็นพิษ', icon: '🤢', cure: 'salt', drain: 0.08, hunger: 2, sym: ['ปวดท้อง คลื่นไส้', 'ท้องเสีย', 'อาเจียน'], cause: 'กินอาหารข้างทางหรือของดิบ', self: 'หายเองไม่ได้ ต้องให้หมอรักษา' },
  injury:  { name: 'บาดเจ็บ', icon: '🤕', cure: 'bandage', speed: 0.7, drain: 0.02, sym: ['ปวดบวม มีแผล', 'เดินกะเผลก', 'ช้ำตามตัว'], cause: 'อุบัติเหตุระหว่างทำงาน', self: 'ใช้ชุดปฐมพยาบาล หรือให้หมอรักษา' },
  malnut:  { name: 'ขาดสารอาหาร', icon: '😩', cure: 'iv', drain: 0.07, income: 0.8, sym: ['ผอมซีด ไม่มีแรง', 'หิวตลอดเวลา', 'เวียนหัว'], cause: 'ปล่อยให้หิวจนหมดหลอดนานๆ', self: 'กินจนอิ่มเกิน 80 จะหาย' },
};
const TREATMENTS = {
  fever:     { name: 'ยาลดไข้ + ให้พักผ่อน', icon: '💊' },
  antiviral: { name: 'ยาต้านไวรัส + แยกกักตัว', icon: '🧪' },
  iv:        { name: 'ให้น้ำเกลือ + วิตามิน', icon: '💉' },
  sleep:     { name: 'ยานอนหลับ + นอนพักฟื้น', icon: '😴' },
  salt:      { name: 'ผงเกลือแร่ + ยาฆ่าเชื้อ', icon: '🧂' },
  bandage:   { name: 'ทำแผล + เข้าเฝือก', icon: '🩹' },
};
// the townsfolk who stroll around: fixed people, each matching a painted portrait (public/assets/portraits, folk_*)
const FOLK = {
  // each one now lives a day: sched = [game hour, what, where] (work = inside that building, hang = near those spots,
  // stroll = around town, home = gone home for the night). likes / love = gifts they enjoy; bday = their birthday (month, day)
  town: [
    { id: 'joe', tales: [['งานด่วนของพี่โจ้', 'พี่โจ้ต้องปั่นงานส่งหัวหน้าทั้งวัน ตาจะปิดแล้ว ขอ{item}มาช่วยหน่อย'], ['เสบียงห้องประชุม', 'ประชุมยาวจนลืมกินข้าว พี่โจ้อยากได้{item}ไปแบ่งเพื่อนในทีม']],  asks: ['coffee', 'bento', 'kaprao', 'fried_rice'],  name: 'พี่โจ้ (พนักงานออฟฟิศ)', g: 'm', face: 'folk_m1', look: { hair: 'black', shirt: 'black', pants: 'gray' },
      likes: ['coffee', 'bento', 'bread', 'hotdog'], love: 'kaprao', bday: [2, 3], about: 'ทำงานบริษัทไทยเทค ชอบกาแฟ เลิกงานชอบไปกินข้าวที่ร้านอาหาร',
      homeDoor: 'door_condo', sched: [[0, 'home'], [7, 'hang', ['square']], [8, 'work', 'door_office'], [17, 'work', 'door_restaurant'], [19, 'stroll'], [22, 'home']] },
    { id: 'may', tales: [['รางวัลให้ตัวเอง', 'คุณเมย์ยืนขายของทั้งวันจนเหนื่อย อยากได้{item}เป็นรางวัลให้ตัวเอง'], ['ของขวัญให้เพื่อน', 'เพื่อนสนิทของคุณเมย์จะย้ายบ้าน เธออยากได้{item}ไปเป็นของขวัญ']],  asks: ['thaitea', 'cottoncandy', 'sunflower', 'py_bunny'],  name: 'คุณเมย์', g: 'f', face: 'folk_f1', look: { hair: 'brown', shirt: 'black', pants: 'black' },
      likes: ['thaitea', 'coconutice', 'cottoncandy', 'malai'], love: 'py_bunny', bday: [4, 2], about: 'ทำงานร้านแฟชั่น ชอบของหวานกับตุ๊กตา',
      homeDoor: 'door_condo', sched: [[0, 'home'], [8, 'hang', ['square']], [10, 'work', 'door_fashion'], [18, 'work', 'door_cstore'], [19, 'hang', ['square', 'fishclub']], [23, 'home']] },
    { id: 'somjai', tales: [['ของไหว้ยามเช้า', 'พรุ่งนี้ป้าสมใจจะไปทำบุญ ขอ{item}ไปเตรียมของ'], ['ร้านต้นไม้ของป้า', 'ลูกค้าประจำสั่งของไว้ แต่ป้าสมใจหาไม่ทัน ขอ{item}หน่อยนะ']],  asks: ['tomato', 'malai', 'kanomthai', 'sunflower'],  name: 'ป้าสมใจ', g: 'f', face: 'folk_f2', look: { hair: 'black', shirt: 'white', pants: 'gray' },
      likes: ['khaotom', 'kanomthai', 'offering', 'namlamyai', 'dong_veg', 'dk_sweet'], love: 'malai', bday: [7, 1], about: 'แม่ค้าใจดี ตื่นเช้าทุกวัน ชอบขนมไทยกับทำบุญ',
      homeDoor: 'door_flower', sched: [[0, 'home'], [5, 'hang', ['square']], [7, 'work', 'door_flower'], [12, 'work', 'door_restaurant'], [13, 'work', 'door_flower'], [17, 'stroll'], [20, 'home']] },
    { id: 'dam', tales: [['ช่างดำทำงานดึก', 'พี่ดำซ่อมรถจนดึก ยังไม่ได้กินอะไรเลย อยากได้{item}'], ['เหยื่อล่อปลาใหญ่', 'พี่ดำได้ยินว่ามีปลายักษ์ในทะเลสาบ ขอ{item}ไปเป็นเสบียงตอนนั่งรอ']],  asks: ['tilapia', 'carp', 'grilled_fish', 'soda'],  name: 'พี่ดำ', g: 'm', face: 'folk_m2', look: { hair: 'black', shirt: 'red', pants: 'gray' },
      likes: ['sausage', 'meatball', 'soda', 'grilled_fish', 'dong_fish', 'dk_sea'], love: 'tomyum', bday: [9, 4], about: 'ช่างซ่อมรถ ชอบตกปลาตอนเย็น ชอบของปิ้งย่าง',
      homeDoor: 'door_inn', sched: [[0, 'home'], [8, 'work', 'door_toolshop'], [12, 'work', 'door_dealer'], [16, 'hang', ['fishclub']], [20, 'stroll'], [23, 'home']] },
    { id: 'tonkla', tales: [['ปาร์ตี้เกมคืนนี้', 'ต้นกล้านัดเพื่อนเล่นเกมทั้งคืน ขอ{item}ไว้กินระหว่างเล่น'], ['อ่านหนังสือสอบ', 'พรุ่งนี้ต้นกล้ามีสอบ ต้องอ่านโต้รุ่ง ขอ{item}มาเติมพลังหน่อย']],  asks: ['soda', 'popcorn', 'hotdog', 'snack'],  name: 'ต้นกล้า', g: 'm', face: 'folk_m3', look: { hair: 'brown', shirt: 'black', pants: 'gray' },
      likes: ['soda', 'popcorn', 'hotdog', 'snack'], love: 'py_dino', bday: [11, 5], about: 'นักศึกษามหาวิทยาลัย ติดเกม ชอบไปเกมเซ็นเตอร์',
      homeDoor: 'door_inn', sched: [[0, 'home'], [9, 'work', 'door_school'], [15, 'work', 'door_inn'], [17, 'work', 'door_arcade'], [21, 'stroll'], [23, 'home']] },
    { id: 'mprang', tales: [['ของขวัญให้คุณยาย', 'น้องมะปรางอยากให้ของขวัญคุณยายที่บ้าน แต่เงินในกระปุกไม่พอ ช่วยหา{item}ให้หน่อย'], ['ปาร์ตี้ตุ๊กตา', 'น้องมะปรางจะจัดปาร์ตี้ให้ตุ๊กตา ขาด{item}อีกนิดเดียว']],  asks: ['icecream', 'balloon', 'py_duck', 'cottoncandy'],  name: 'น้องมะปราง', g: 'f', face: 'mprang_happy', look: { hair: 'brown', shirt: 'pink', pants: 'gray' }, kid: 1,
      likes: ['icecream', 'cottoncandy', 'popcorn', 'py_duck'], love: 'py_star', bday: [1, 2], about: 'เด็กข้างบ้าน ชอบแลกสติกเกอร์ ชอบลูกโป่งกับตุ๊กตา',
      homeDoor: 'door_bakery', sched: [[0, 'home'], [8, 'work', 'door_school'], [13, 'hang', ['square']], [16, 'work', 'door_pet1'], [18, 'hang', ['square']], [20, 'home']] },
  ],
  housing: [
    { id: 'nuan', tales: [['แกงหม้อใหญ่', 'ลูกหลานป้านวลจะมาเยี่ยม ป้าจะทำกับข้าวหม้อใหญ่ แต่ผักในสวนไม่พอ ขอ{item}หน่อย'], ['ตลาดนัดชุมชน', 'ป้านวลจะไปขายของที่ตลาดนัด ขอ{item}ไปวางขายเพิ่ม']],  asks: ['tomato', 'corn', 'chili', 'pumpkin', 'carrot', 'rice'],  name: 'ป้านวล', g: 'f', face: 'folk_f3', look: { hair: 'brown', shirt: 'yellow', pants: 'gray' },
      likes: ['rice', 'tomato', 'chili', 'somtam', 'dong_egg', 'dk_fire', 'dk_durian'], love: 'durian', bday: [5, 3], about: 'ปลูกผักหน้าบ้าน ชอบของสดจากไร่',
      sched: [[0, 'home'], [6, 'stroll'], [11, 'bench'], [14, 'stroll'], [21, 'home']] },
    { id: 'choei', tales: [['คิดถึงวันวาน', 'ตาเฉยคิดถึงขนมที่ยายเคยทำให้กินตอนหนุ่มๆ อยากได้{item}'], ['น้ำชายามบ่าย', 'เพื่อนเก่าของตาเฉยจะมาเยี่ยม ขอ{item}ไว้รับแขก']],  asks: ['namlamyai', 'kanomkrok', 'durian', 'luukchup'],  name: 'ตาเฉย', g: 'm', face: 'folk_m4', look: { hair: 'silver', shirt: 'white', pants: 'gray' },
      likes: ['namlamyai', 'kanomkrok', 'luukchup', 'amulet'], love: 'durian_sweet', bday: [8, 1], about: 'คุณตาเกษียณแล้ว นั่งเล่นหน้าบ้านทั้งวัน ชอบขนมหวาน',
      sched: [[0, 'home'], [6, 'hang', ['fishclub']], [23, 'home']] },   // always by the lake (players could not find him strolling)
    { id: 'james', tales: [['ทำการบ้านกลุ่ม', 'เพื่อนๆ จะมาทำรายงานที่บ้านน้องเจมส์ ขอ{item}ไว้เลี้ยงเพื่อน'], ['ขนมหลังเลิกเรียน', 'แม่น้องเจมส์ลืมให้ค่าขนม ขอ{item}หน่อยนะ หิวมาก']],  asks: ['bread', 'snack', 'soda', 'icecream'],  name: 'น้องเจมส์ (นักเรียน)', g: 'm', face: 'folk_m5', look: { hair: 'black', shirt: 'white', pants: 'black' },
      likes: ['bread', 'snack', 'soda', 'icecream'], love: 'py_panda', bday: [10, 2], about: 'นักเรียน ชอบขนมกับน้ำอัดลม',
      sched: [[0, 'home'], [7, 'stroll'], [16, 'bench'], [18, 'stroll'], [22, 'home']] },
  ],
};
// friendship with the townsfolk: points -> level (0 stranger … 4 like family); rewards the first time each level is reached
const FOLK_LV = [0, 3, 10, 25, 50, 75, 100], FOLK_LVN = ['คนแปลกหน้า', 'คนรู้จัก', 'เพื่อน', 'เพื่อนสนิท', 'เหมือนครอบครัว', 'คนพิเศษ', 'คนสำคัญที่สุด'];   // 10 hearts = 100 points (1 heart = 10)
const FOLK_REWARD = [0, 300, 800, 2000, 4000, 6000, 10000];   // halved 29 Nov (was 300/1000/3000/8000/12000/20000 = 44,300 a townsperson x 50: the biggest non-job money source)
const NPC_NAMES = ['ป้าสมศรี', 'ลุงมี', 'น้องเมย์', 'พี่ต้น', 'ยายจันทร์', 'ตาเหลือง', 'น้าแดง', 'พี่ฝน', 'น้องบอส', 'ป้าแจ๋ว', 'ลุงชัย', 'พี่นก'];

return { DISEASES, FOLK, FOLK_LV, FOLK_LVN, FOLK_REWARD, NPC_NAMES, TREATMENTS };
};
