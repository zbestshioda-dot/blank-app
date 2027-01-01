'use strict';
// 👕 looks, outfits, dyes, festivals. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
const DROP = require('./outfitdrop');
module.exports = () => {
// ================================================================= achievements -> titles shown over your head
// ================================================================= looks (pixel character in public/assets/pchar.*, recoloured per player)
// everyone starts with the same brown hair; hair dye at the barber's, shirts and shorts at the fashion shop
const LOOKS = {
  hair:  { brown: { name: 'ผมสีน้ำตาล (เริ่มต้น)', price: 0, color: '#6e4528' }, black: { name: 'ย้อมผมดำ', price: 800, color: '#2e2622' },
           honey: { name: 'ย้อมผมน้ำตาลน้ำผึ้ง', price: 1200, color: '#b57c3e' }, ash: { name: 'ย้อมผมน้ำตาลเทาหม่น', price: 1600, color: '#8a7e76' },
           blonde: { name: 'ย้อมผมบลอนด์', price: 1200, color: '#e6bd55' }, gold: { name: 'ย้อมผมทองสว่าง', price: 2200, color: '#ffd447' },
           ginger: { name: 'ย้อมผมส้มแดง', price: 1200, color: '#c0552d' }, coral: { name: 'ย้อมผมส้มคอรัล', price: 1600, color: '#ff7b54' },
           peach: { name: 'ย้อมผมส้มพีช', price: 1600, color: '#f5a076' }, crimson: { name: 'ย้อมผมแดงสด', price: 1800, color: '#e03a3e' },
           wine: { name: 'ย้อมผมแดงไวน์', price: 1800, color: '#c23656' }, pink: { name: 'ย้อมผมชมพู', price: 1800, color: '#ec82b8' },
           rose: { name: 'ย้อมผมชมพูโรสโกลด์', price: 2200, color: '#f2a2b8' }, orchid: { name: 'ย้อมผมม่วงอมชมพู', price: 2000, color: '#d470e8' },
           purple: { name: 'ย้อมผมสีม่วง', price: 1800, color: '#9a5ce8' }, lavender: { name: 'ย้อมผมม่วงพาสเทล', price: 2000, color: '#cbb0ff' },
           grape: { name: 'ย้อมผมม่วงองุ่น', price: 1800, color: '#7d3fa3' }, violet: { name: 'ย้อมผมม่วงเข้ม', price: 2000, color: '#6432b8' },
           sky: { name: 'ย้อมผมฟ้าพาสเทล', price: 2000, color: '#7ec8f7' }, blue: { name: 'ย้อมผมน้ำเงิน', price: 1800, color: '#4f6fd6' },
           navy: { name: 'ย้อมผมน้ำเงินเข้ม', price: 1600, color: '#344f9e' }, teal: { name: 'ย้อมผมเขียวน้ำทะเล', price: 1800, color: '#2ea8a8' },
           mint: { name: 'ย้อมผมฟ้ามิ้นต์', price: 1800, color: '#66dec8' }, emerald: { name: 'ย้อมผมเขียวมรกต', price: 1800, color: '#3bb878' },
           lime: { name: 'ย้อมผมเขียวมะนาว', price: 1800, color: '#8fd94c' }, silver: { name: 'ย้อมผมสีเงิน', price: 2200, color: '#d9dbe6' },
           white: { name: 'ย้อมผมขาวหิมะ', price: 2400, color: '#f0f4fa' } },
  shirt: { white: { name: 'เสื้อยืดขาว', price: 300, color: '#ffffff' }, blue: { name: 'เสื้อยืดฟ้า', price: 300, color: '#5aa0e0' }, green: { name: 'เสื้อยืดเขียว', price: 300, color: '#7cc06a' },
           red: { name: 'เสื้อยืดแดง', price: 300, color: '#e0645a' }, yellow: { name: 'เสื้อยืดเหลือง', price: 400, color: '#f2c84b' }, pink: { name: 'เสื้อยืดชมพู', price: 400, color: '#f29ac0' },
           purple: { name: 'เสื้อยืดม่วง', price: 600, color: '#9a7ae0' }, black: { name: 'เสื้อยืดดำ', price: 600, color: '#45454f' } },
  // skin tone: free, pick any time at the barber (the sprites are drawn in 'warm'; the others are recoloured on the client)
  skin:  { warm: { name: 'ผิวสองสี (เริ่มต้น)', price: 0, color: '#ef965e' }, fair: { name: 'ผิวขาว', price: 0, color: '#f7cdb0' },
           light: { name: 'ผิวขาวเหลือง', price: 0, color: '#f2b98d' }, brown: { name: 'ผิวแทน', price: 0, color: '#b9703f' },
           dark: { name: 'ผิวเข้ม', price: 0, color: '#7f4a2b' } },
  // 💇 hair style (new body, tools/build_hairs.py): 4 free (picked when the character is made), the rest sold at the barber; colour = hair dye above
  hs:    { m_spiky: { name: 'ทรงชี้ฟู', price: 0 }, f_bob: { name: 'ทรงบ๊อบหน้าม้า', price: 0 }, swept: { name: 'ทรงสั้นปัดข้าง', price: 0 }, pony: { name: 'ทรงหางม้า', price: 0 },
           m_wild: { name: 'ทรงยุ่งเท่', price: 1500 }, f_bun: { name: 'ทรงดังโงะหน้าม้า', price: 1500 }, topknot: { name: 'ทรงมวยสูง', price: 1800 },
           wavy: { name: 'ทรงยาวลอนคลื่น', price: 2500 }, odango: { name: 'ทรงมวยคู่', price: 2500 }, afro: { name: 'ทรงแอฟโฟร', price: 3000 } },
  // 😊 face (new body, tools/build_faces.py): f0-f8 free (picked when the character is made), the rest sold at the barber
  face:  { f0: { name: 'หน้าเดิม', price: 0 }, f1: { name: 'หน้าหนุ่มตากลม', price: 0 }, f2: { name: 'หน้าหนุ่มคิ้วเข้ม', price: 0 }, f3: { name: 'หน้าหนุ่มใจดี', price: 0 },
           f4: { name: 'หน้าหนุ่มร่าเริง', price: 0 }, f5: { name: 'หน้าสาวตาโต', price: 0 }, f6: { name: 'หน้าสาวตาหวาน', price: 0 }, f7: { name: 'หน้าสาวสดใส', price: 0 },
           f8: { name: 'หน้าสาวตาเรียว', price: 0 }, f9: { name: 'หน้าตาโตวิ้งค์', price: 2500 }, f10: { name: 'หน้าตาคมเท่', price: 2500 }, f11: { name: 'หน้าตาละมุน', price: 2500 },
           f12: { name: 'หน้าตาแมวเขี้ยว', price: 2500 }, f13: { name: 'หน้าขนตางอน', price: 2500 }, f14: { name: 'หน้าคิ้วเข้มมั่นใจ', price: 2500 }, f15: { name: 'หน้ายิ้มตาปิด', price: 2500 },
           f16: { name: 'หน้าตาง่วงกระ', price: 2500 }, f17: { name: 'หน้าตาจุดน่ารัก', price: 3000 }, f18: { name: 'หน้าตาเฉี่ยวยิ้มมุมปาก', price: 3000 }, f19: { name: 'หน้าตาใสปากโอ', price: 3000 },
           f20: { name: 'หน้าตาปรือคูล', price: 3000 }, f21: { name: 'หน้าตาดาวระยิบ', price: 3000 }, f22: { name: 'หน้าขรึม', price: 3000 }, f23: { name: 'หน้าคิ้วเลิกขี้เล่น', price: 3000 },
           f24: { name: 'หน้าไฝใต้ตา', price: 3000 } },
  pants: { gray: { name: 'กางเกงเทา (เริ่มต้น)', price: 0, color: '#bdbdbd' }, jeans: { name: 'กางเกงยีนส์', price: 400, color: '#5574b0' }, brown: { name: 'กางเกงน้ำตาล', price: 400, color: '#93613f' },
           black: { name: 'กางเกงดำ', price: 500, color: '#3d3d47' }, green: { name: 'กางเกงเขียวขี้ม้า', price: 500, color: '#6f8e4c' } },
};
const SHIRTS = ['white', 'blue', 'green', 'red'];       // starter choices
const NPC_LINES = ['วันนี้อากาศดีจังเลย', 'ตลาดวันนี้คนเยอะมาก', 'หิวจัง ไปกินก๋วยเตี๋ยวดีกว่า', 'ได้ยินว่าที่ทะเลมีฉลามด้วย',
  'ค่าไฟเดือนนี้แพงจัง', 'ไปนั่งเล่นที่จัตุรัสกัน', 'หมอที่โรงพยาบาลเก่งมาก', 'อยากได้บ้านในหมู่บ้านจัดสรรจัง', 'ข้าวโพดปีนี้หวานมาก', 'สวัสดีจ้า', 'วันนี้ทำงานเหนื่อยมาก'];

// outfits you can wear instead of your job's clothes (rewards)
const FOX_SALE = Date.parse('2026-12-05T23:59:59+07:00');   // 🦊 nine-tail outfit launch price ends
const NEW_OF = Date.parse('2027-01-12T00:00:00+07:00');   // the outfits of 22 Dec: "new" until then
const OUTFITS = { fisher: { name: 'ชุดนักตกปลา', how: 'ตกปลาจนถึงเลเวลสูงสุด' },
  // sold at the fashion shop (price = how fancy / rare the outfit is)
  pajama:    { name: 'ชุดนอนหมีน้อย', how: 'ซื้อที่ร้านแฟชั่น', price: 10000 },
  tracksuit: { name: 'ชุดวอร์มสปอร์ต', how: 'ซื้อที่ร้านแฟชั่น', price: 25000 },
  hoodie:    { name: 'ชุดฮู้ดดี้สตรีท', how: 'ซื้อที่ร้านแฟชั่น', price: 45000 },
  cowboy:    { name: 'ชุดคาวบอยนายอำเภอ', how: 'ซื้อที่ร้านแฟชั่น', price: 120000 },
  tuxedo:    { name: 'ชุดทักซิโด้หูกระต่าย', how: 'ซื้อที่ร้านแฟชั่น', price: 180000 },
  devil:     { name: 'ชุดปีศาจน้อย', how: 'ซื้อที่ร้านแฟชั่น', price: 250000 },
  pilot:     { name: 'ชุดนักบินขับไล่', how: 'ซื้อที่ร้านแฟชั่น', price: 400000 },
  magician:  { name: 'ชุดสุภาพบุรุษนักมายากล', how: 'ซื้อที่ร้านแฟชั่น', price: 650000 },
  thai:      { name: 'ชุดไทยทองคำ', how: 'ซื้อที่ร้านแฟชั่น', price: 1000000 },
  // new collection (sorted from plain to fanciest); g = only for that gender, nf = the women's name of a unisex outfit
  student:   { name: 'ชุดนักเรียนไทย', how: 'ซื้อที่ร้านแฟชั่น', price: 19999 },
  scout:     { name: 'ชุดลูกเสือ', how: 'ซื้อที่ร้านแฟชั่น', price: 39999, g: 'm' },
  songkran:  { name: 'ชุดสงกรานต์ฉ่ำน้ำ', how: 'ซื้อที่ร้านแฟชั่น', price: 59999 },
  lanna:     { name: 'ชุดพื้นเมืองล้านนา', how: 'ซื้อที่ร้านแฟชั่น', price: 79999, g: 'm' },
  phasin:    { name: 'ชุดผ้าซิ่นพื้นเมือง', how: 'ซื้อที่ร้านแฟชั่น', price: 79999, g: 'f' },
  muaythai:  { name: 'ชุดนักมวยไทย', how: 'ซื้อที่ร้านแฟชั่น', price: 129999, g: 'm' },
  bunny:     { name: 'ชุดกระต่ายชมพู', how: 'ซื้อที่ร้านแฟชั่น', price: 149999, g: 'f' },
  chinese:   { name: 'ชุดตรุษจีนมังกรทอง', nf: 'ชุดกี่เพ้าตรุษจีน', how: 'ซื้อที่ร้านแฟชั่น', price: 199999 },
  lukthung:  { name: 'ชุดนักร้องลูกทุ่งกากเพชร', how: 'ซื้อที่ร้านแฟชั่น', price: 349999 },
  chakri:    { name: 'ชุดไทยจักรี', how: 'ซื้อที่ร้านแฟชั่น', price: 888888, g: 'f' },
  angel:     { name: 'ชุดเทวดา', nf: 'ชุดนางฟ้า', how: 'แพ็กเติมเงิน ฿99 (ไม่มีขายในร้าน)' },
  santa:     { name: 'ชุดซานต้า', nf: 'ชุดซานต้าสาว', how: 'ของขวัญปีใหม่ 2570 จากเมือง (ไม่มีขาย)' },
  mnew:      { name: 'พี่เอ็มเอนิว', how: 'ของขวัญสิ้นปี 2569 เลือกได้ 1 จาก 3 (ไม่มีขาย)' }, ajdang: { name: 'อาจารย์แดง', how: 'ของขวัญสิ้นปี 2569 เลือกได้ 1 จาก 3 (ไม่มีขาย)' }, jhong: { name: 'เจ๊หงส์', how: 'ของขวัญสิ้นปี 2569 เลือกได้ 1 จาก 3 (ไม่มีขาย)' },   // whole characters with their own face (server/yeargift.js)
  // fashion collection 2 (normal money for the plain ones, diamonds for the prettiest)
  scrubs:    { name: 'ชุดหมอผ่าตัดสีเขียว', how: 'ซื้อที่ร้านแฟชั่น', price: 39999 },
  tigerpj:   { name: 'ชุดนอนลายเสือ', how: 'ซื้อที่ร้านแฟชั่น', price: 29999 },
  pigpj:     { name: 'ชุดนอนน้องหมู', how: 'ซื้อที่ร้านแฟชั่น', price: 29999 },
  alien:     { name: 'ชุดเอเลี่ยนเขียว', how: 'ชุดพิเศษของแอดมิน (เร็วๆ นี้)', nosale: 1, adm: 1 }, alien2: { name: 'ชุดเอเลี่ยนม่วง', how: 'ชุดพิเศษของแอดมิน (เร็วๆ นี้)', nosale: 1, adm: 1 },
  reaper:    { name: 'ชุดยมทูต', how: 'ชุดพิเศษของแอดมิน (เร็วๆ นี้)', nosale: 1, adm: 1 },
  // 22 Dec: also in the gacha machine (server/gacha.js). The smiling mask is the dearest outfit in the shop (user-set), has its own effect (public/maskfx.js) and its own rank above ตำนาน (rar 9, user-set). nw = shown first, marked new, until then
  smilemask: { name: 'ชุดผ้าคลุมหน้ากากยิ้ม', how: 'ซื้อที่ร้านแฟชั่น (แสงม่วง · หน้ากากลอยรอบตัว)', gems: 1500, rar: 9, nw: NEW_OF }, bearkid: { name: 'ชุดน้องหมีเอี๊ยมยีนส์', how: 'ซื้อที่ร้านแฟชั่น', gems: 450, nw: NEW_OF },
  redcoat:   { name: 'ชุดกัปตันโค้ทแดง', how: 'ซื้อที่ร้านแฟชั่น', gems: 390, nw: NEW_OF }, sailor: { name: 'ชุดกะลาสีน้อย', how: 'ซื้อที่ร้านแฟชั่น', gems: 250, nw: NEW_OF }, mintkid: { name: 'ชุดเอี๊ยมมิ้นต์', how: 'ซื้อที่ร้านแฟชั่น', gems: 250, nw: NEW_OF },
  // 🍂 24 Dec: one outfit per look of the town, on sale only while the town looks like that (sea: server/outfitsea.js); bought once, yours for good
  ssummer:   { name: 'ชุดเชิ้ตชบาหน้าร้อน', how: 'ร้านแฟชั่น ขายเฉพาะหน้าร้อน', price: 69999, sea: 'h', nw: NEW_OF }, frograin: { name: 'ชุดกันฝนกบน้อย', how: 'ร้านแฟชั่น ขายเฉพาะหน้าฝน', price: 69999, sea: 'r', nw: NEW_OF },
  sautumn:   { name: 'ชุดไหมพรมใบไม้ร่วง', how: 'ร้านแฟชั่น ขายเฉพาะช่วงใบไม้เปลี่ยนสี', price: 69999, sea: 'a', nw: NEW_OF }, swinter: { name: 'ชุดโค้ทหิมะแรก', how: 'ร้านแฟชั่น ขายเฉพาะหน้าหนาว', price: 69999, sea: 'w', nw: NEW_OF },
  photog:    { name: 'ชุดช่างภาพสายลุย', how: 'ซื้อที่ร้านแฟชั่น', price: 49999, g: 'm' },
  raincoat:  { name: 'ชุดกันฝนสีเหลือง', how: 'ซื้อที่ร้านแฟชั่น', price: 69999 },
  explorer:  { name: 'ชุดนักสำรวจป่า', how: 'ซื้อที่ร้านแฟชั่น', price: 99999 },
  catsuit:   { name: 'ชุดแมวขาวขนฟู', how: 'ซื้อที่ร้านแฟชั่น', price: 159999 },
  chicken:   { name: 'ชุดไก่น้อยกุ๊กกุ๊ก', how: 'ซื้อที่ร้านแฟชั่น', gems: 100 },
  surf:      { name: 'ชุดสายเซิร์ฟฮาวาย', how: 'ซื้อที่ร้านแฟชั่น', gems: 150 },
  hiphop:    { name: 'ชุดฮิปฮอปสตรีท', how: 'ซื้อที่ร้านแฟชั่น', gems: 200 },
  thairoyal: { name: 'ชุดไทยราชสำนัก', how: 'ซื้อที่ร้านแฟชั่น', gems: 250 },
  martial:   { name: 'ชุดจอมยุทธ์มังกรแดง', nf: 'ชุดจอมยุทธ์หญิงมังกรแดง', how: 'ซื้อที่ร้านแฟชั่น', gems: 350 },
  knight:    { name: 'ชุดอัศวินเกราะเงิน', how: 'ซื้อที่ร้านแฟชั่น', gems: 450 },
  fortune:   { name: 'ชุดแม่หมอพยากรณ์', how: 'ซื้อที่ร้านแฟชั่น', gems: 300 },
  // collection 3
  swim:      { name: 'ชุดเล่นน้ำ กางเกงขาสั้น', nf: 'ชุดว่ายน้ำกระโปรงระบาย', how: 'ซื้อที่ร้านแฟชั่น', gems: 100 },
  coat:      { name: 'ชุดโค้ทกันหนาว', how: 'ซื้อที่ร้านแฟชั่น', gems: 120 },
  racer:     { name: 'ชุดเด็กแว้นสายซิ่ง', nf: 'ชุดสก๊อยสายซิ่ง', how: 'ซื้อที่ร้านแฟชั่น', gems: 180 },
  maid:      { name: 'ชุดเมดน่ารัก', how: 'ซื้อที่ร้านแฟชั่น', gems: 150, g: 'f' },
  dino:      { name: 'ชุดไดโนเสาร์', how: 'ซื้อที่ร้านแฟชั่น', gems: 200 },
  loykrathong: { name: 'ชุดไทยลอยกระทง', nf: 'ชุดไทยลอยกระทงสาว', how: 'กิจกรรมลอยกระทง 2569 (แจกฟรี ไม่มีขาย)' },
  passdec:   { name: 'ชุดเทศกาลหิมะ', nf: 'ชุดเทศกาลหิมะสาว', how: 'พาสเมือง ธ.ค. 2569 ขั้น 30 (พรีเมียม ไม่มีขาย)' },
  passjan:   { name: 'ชุดงานวัดปีใหม่', nf: 'ชุดงานวัดปีใหม่สาว', how: 'พาสเมือง ม.ค. 2570 ขั้น 30 (พรีเมียม ไม่มีขาย)' },
  // collection 4 (2026-11-23)
  tanktop:   { name: 'ชุดเสื้อกล้ามยีนส์ขาสั้น', how: 'ซื้อที่ร้านแฟชั่น', price: 14999, g: 'f' },
  bear:      { name: 'ชุดหมีน้ำตาลขนนุ่ม', how: 'ซื้อที่ร้านแฟชั่น', price: 89999 },
  panda:     { name: 'ชุดแพนด้าตัวกลม', how: 'ซื้อที่ร้านแฟชั่น', gems: 120 },
  cathood:   { name: 'ชุดฮู้ดแมวพาสเทล', how: 'ซื้อที่ร้านแฟชั่น', gems: 150 },
  wedding:   { name: 'ชุดเจ้าบ่าว', nf: 'ชุดเจ้าสาว', how: 'ได้ฟรีตอนแต่งงาน หรือซื้อที่ร้านแฟชั่น', gems: 150 },
  hanbok:     { name: 'ชุดฮันบกเกาหลี', nf: 'ชุดฮันบกสาวเกาหลี', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 110000, cat: 'thai' },
  autumnkim:  { name: 'ชุดกิโมโนใบไม้เปลี่ยนสี', nf: 'ชุดกิโมโนสาวใบไม้แดง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 140000, cat: 'thai' },
  pirate:     { name: 'ชุดกัปตันโจรสลัด', nf: 'ชุดกัปตันโจรสลัดสาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 170000, cat: 'costume' },
  pharaoh:    { name: 'ชุดฟาโรห์อียิปต์ทองคำ', nf: 'ชุดราชินีคลีโอพัตรา', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าทอง)', gems: 260, cat: 'costume' },
  gala:       { name: 'ชุดสูทกาล่าพรมแดง', nf: 'ชุดราตรีกาล่าพรมแดง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 320, cat: 'casual' },
  royalking:  { name: 'ชุดราชาแห่ง Lifetown', nf: 'ชุดราชินีแห่ง Lifetown', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าทองตำนาน)', gems: 480, cat: 'costume' },
  duckhood:   { name: 'ชุดฮู้ดเป็ดเหลือง', nf: 'ชุดฮู้ดเป็ดเหลืองโบว์ชมพู', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 75000, cat: 'costume' },
  froghood:   { name: 'ชุดฮู้ดกบเขียว', nf: 'ชุดฮู้ดกบน้อยดอกไม้', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 95000, cat: 'costume' },
  capyhood:   { name: 'ชุดฮู้ดคาปิบาร่า', nf: 'ชุดฮู้ดคาปิบาร่าส้มน้อย', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 125000, cat: 'costume' },
  penghood:   { name: 'ชุดฮู้ดเพนกวินน้อย', nf: 'ชุดฮู้ดเพนกวินผ้าพันคอ', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 160, cat: 'costume' },
  foxhood:    { name: 'ชุดฮู้ดจิ้งจอกส้ม', nf: 'ชุดฮู้ดจิ้งจอกกระดิ่ง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 220, cat: 'costume' },
  unihood:    { name: 'ชุดฮู้ดยูนิคอร์นฟ้า', nf: 'ชุดฮู้ดยูนิคอร์นชมพู', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าพาสเทล)', gems: 320, cat: 'costume' },
  mchef:      { name: 'ชุดเชฟมิชลิน', nf: 'ชุดเชฟหญิงมิชลิน', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 85000, cat: 'casual' },
  fireman:    { name: 'ชุดนักดับเพลิงฮีโร่', nf: 'ชุดนักดับเพลิงหญิง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 115000, cat: 'costume' },
  flightatt:  { name: 'ชุดสจ๊วตสายการบิน', nf: 'ชุดแอร์โฮสเตส', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 145000, cat: 'casual' },
  captain:    { name: 'ชุดกัปตันเรือสำราญ', nf: 'ชุดกัปตันหญิงเรือสำราญ', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 200, cat: 'costume' },
  idol:       { name: 'ชุดไอดอลคอนเสิร์ต', nf: 'ชุดไอดอลสาวคอนเสิร์ต', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าไอดอล)', gems: 280, cat: 'costume' },
  astronaut:  { name: 'ชุดนักบินอวกาศ', nf: 'ชุดนักบินอวกาศสาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าอวกาศ)', gems: 380, cat: 'costume' },
  elf:        { name: 'ชุดเอลฟ์ป่าเวทมนตร์', nf: 'ชุดเจ้าหญิงเอลฟ์ป่า', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 130000, cat: 'costume' },
  viking:     { name: 'ชุดนักรบไวกิ้งแดนเหนือ', nf: 'ชุดนักรบหญิงไวกิ้ง', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 160000, cat: 'costume' },
  witch:      { name: 'ชุดพ่อมดรัตติกาล', nf: 'ชุดแม่มดรัตติกาล', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 190000, cat: 'costume' },
  starmage:   { name: 'ชุดจอมเวทแสงดาว', nf: 'ชุดจอมเวทหญิงแสงดาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 240, cat: 'costume' },
  windgod:    { name: 'ชุดเทพแห่งสายลม', nf: 'ชุดเทพธิดาแห่งสายลม', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าแสงสวรรค์)', gems: 320, cat: 'costume' },
  darkknight: { name: 'ชุดอัศวินมังกรดำ', nf: 'ชุดวาลคีรีมังกรดำ', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่ามังกรดำ)', gems: 450, cat: 'costume' },
  skater:    { name: 'ชุดสเกตบอร์ดสตรีท', nf: 'ชุดสเกตบอร์ดสาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 65000, cat: 'casual' },
  denim:     { name: 'ชุดแจ็กเก็ตยีนส์โอเวอร์ไซส์', nf: 'ชุดยีนส์เดรสขาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 95000, cat: 'casual' },
  bball:     { name: 'ชุดนักบาสเกตบอล #23', nf: 'ชุดนักบาสสาวสตรีท', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', price: 120000, cat: 'casual' },
  kstreet:   { name: 'ชุดสตรีทเกาหลีโอปป้า', nf: 'ชุดสตรีทเกาหลีออนนี่', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 160, cat: 'casual' },
  rockstar:  { name: 'ชุดร็อกสตาร์แจ็กเก็ตหนัง', nf: 'ชุดร็อกสตาร์สาวพังก์', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 240, cat: 'costume' },
  harajuku:  { name: 'ชุดฮาราจูกุพาสเทล', nf: 'ชุดฮาราจูกุพาสเทลสาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 300, cat: 'costume' },
  barista:   { name: 'ชุดบาริสต้าคาเฟ่', nf: 'ชุดบาริสต้าคาเฟ่สาว', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 180, cat: 'costume' },
  sharkhood: { name: 'ชุดฮู้ดฉลามน้อย', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 220, cat: 'costume' },
  cyber317:  { name: 'ชุดไซเบอร์พังก์ 03:17', nf: 'ชุดไซเบอร์พังก์สาว 03:17', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่านีออน)', gems: 350, cat: 'costume' },
  vampire:   { name: 'ชุดแวมไพร์ขุนนางราตรี', nf: 'ชุดแวมไพร์เลดี้ราตรี', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง)', gems: 280, cat: 'costume' },
  sakurasam: { name: 'ชุดซามูไรซากุระ', nf: 'ชุดเจ้าหญิงซากุระ', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าซากุระ)', gems: 420, cat: 'costume' },
  dragonemp: { name: 'ชุดจักรพรรดิมังกรสวรรค์', nf: 'ชุดจักรพรรดินีมังกรสวรรค์', how: 'ซื้อที่ร้านแฟชั่น (แยกชาย/หญิง · ออร่าทองตำนาน)', gems: 550, cat: 'costume' },
  kitsune:   { name: 'ชุดจิ้งจอกเก้าหาง', nf: 'ชุดจิ้งจอกเก้าหางสาว', how: 'ซื้อที่ร้านแฟชั่น (ออร่าควันชมพู)', get gems() { return Date.now() < FOX_SALE ? 800 : 1200; }, full: 1200, sale: FOX_SALE },   // 🦊 launch sale: 💎800 for 7 days, then 💎1,200
  bus99:     { name: 'ชุดคนขับรถเมล์สาย 99', nf: 'ชุดคนขับรถเมล์สาย 99 สาว', how: 'สะสมตั๋วรถเมล์สาย 99 ครบ 12 ใบ (ไม่มีขาย)' },
  winter:    { name: 'ชุดไหมพรมกันหนาว', nf: 'ชุดไหมพรมกันหนาวสาว', how: 'กิจกรรมล็อกอิน 7 วัน (แจกฟรี ไม่มีขาย)' } };
// 🎁 a login event: log in on 7 different days between start and end; each day unlocks the next reward, day 7 is the outfit
// 🎉 the festival calendar: every entry repeats each year by itself (Bangkok dates). from = fixed 'MM-DD'; lunar = the start date
// for each year (the eve of Chinese New Year). days = how long it runs. Gifts: once per festival (gift) or once per day (daily).
const FESTS = [
  { id: 'newyear', name: 'ปีใหม่', icon: '🎆', from: '12-31', days: 3, text: 'สวัสดีปีใหม่! เที่ยงคืนวันที่ 31 มีพลุทั้งเมือง แล้วถ่ายรูปหมู่ที่ลานน้ำพุ · รับของขวัญปีใหม่ในจดหมาย',
    after: 'สวัสดีปีใหม่! ขอให้ปีนี้มีแต่เรื่องดีๆ · รับของขวัญปีใหม่ในจดหมาย',   // once midnight has gone by (fest.js view)
    gift: { money: 2027, gems: 10 }, mail: '🎆 สวัสดีปีใหม่จากเมือง Lifetown!\n\nขอให้ปีนี้รวย สุขภาพดี และสนุกกับการใช้ชีวิตในเมืองนะ ของขวัญปีใหม่อยู่ในจดหมายนี้แล้ว' },
  { id: 'cny', name: 'ตรุษจีน', icon: '🧧', lunar: { 2027: '02-05', 2028: '01-25', 2029: '02-12', 2030: '02-02', 2031: '01-22', 2032: '02-10', 2033: '01-30' }, days: 4,
    text: 'ซินเจียยู่อี่ ซินนี้ฮวดไช้! รับอั่งเปาทุกวันช่วงตรุษจีน (ดูในจดหมาย)', daily: 'angpao' },
  { id: 'valentine', name: 'วาเลนไทน์', icon: '💘', from: '02-13', days: 3, text: 'อยู่ใกล้เพื่อนสนิทหรือคู่รัก ความสนิทและความรักขึ้นเร็ว 2 เท่า · รับช็อกโกแลตในจดหมาย',
    gift: { items: { choco: 2 } }, mail: '💘 สุขสันต์วันวาเลนไทน์จากเมือง Lifetown!\n\nช่วง 13–15 ก.พ. อยู่ใกล้เพื่อนสนิทหรือคู่รัก ความสนิทและความรักขึ้นเร็วเป็น 2 เท่า\nช็อกโกแลต 2 กล่องในจดหมายนี้ กินเองหรือแลกให้คนพิเศษก็ได้นะ', love: 2 },
];
const ANGPAO = [[88, 40], [168, 30], [288, 18], [888, 9], [8888, 1]];   // [baht, weight]; plus a small chance of 💎8
const EV7 = { id: 'winter26', title: 'ล็อกอิน 7 วัน รับชุดกันหนาวฟรี', start: Date.parse('2026-11-21T00:00:00+07:00'), end: Date.parse('2026-12-14T23:59:59+07:00'),
  days: [{ money: 1000 }, { gems: 10 }, { money: 2000 }, { gems: 15 }, { egg: 1 }, { gems: 25 }, { outfit: 'winter' }] };
// 🎨 dyed versions of the shop outfits: same sheet (base), clothes recoloured to one hue on the client; sold like the original
const DYES = { red: ['แดง', 0], orange: ['ส้ม', 28], yellow: ['เหลือง', 52], green: ['เขียว', 125], sky: ['ฟ้า', 195], blue: ['น้ำเงิน', 228], purple: ['ม่วง', 275], pink: ['ชมพู', 325] };
const DYE_SETS = { tracksuit: ['sky', 'green'], hoodie: ['purple', 'red'], songkran: ['pink', 'purple'], bunny: ['sky', 'purple'], chinese: ['blue', 'purple'],
  lukthung: ['pink', 'blue'], muaythai: ['blue', 'green'], raincoat: ['red', 'sky', 'green'], catsuit: ['pink', 'sky'], chicken: ['blue', 'purple'],
  surf: ['pink', 'purple'], hiphop: ['blue', 'green'], martial: ['blue', 'purple'], knight: ['blue', 'red'] };
const DYE_WHITE = ['catsuit', 'chicken', 'knight'];   // white / silver cloth also takes a soft tint
// shop tabs
const OUTFIT_CAT = { casual: ['pajama', 'tracksuit', 'hoodie', 'student', 'scout', 'tigerpj', 'pigpj', 'scrubs', 'photog', 'raincoat', 'explorer', 'surf', 'hiphop', 'swim', 'coat', 'racer', 'tanktop', 'sailor', 'mintkid', 'ssummer', 'frograin', 'sautumn', 'swinter'],
  thai: ['songkran', 'lanna', 'phasin', 'muaythai', 'lukthung', 'chinese', 'chakri', 'thai', 'thairoyal'],
  costume: ['bunny', 'catsuit', 'chicken', 'devil', 'cowboy', 'pilot', 'tuxedo', 'magician', 'martial', 'knight', 'fortune', 'maid', 'dino', 'bear', 'panda', 'cathood', 'wedding', 'kitsune', 'alien', 'alien2', 'reaper', 'smilemask', 'bearkid', 'redcoat'] };
for (const [c, ids] of Object.entries(OUTFIT_CAT)) for (const id of ids) OUTFITS[id].cat = c;
for (const [base, ds] of Object.entries(DYE_SETS)) for (const d of ds) { const o = OUTFITS[base], [cn, hue] = DYES[d];
  OUTFITS[`${base}_${d}`] = { ...o, name: `${o.name} (สี${cn})`, ...(o.nf ? { nf: `${o.nf} (สี${cn})` } : {}), base, hue, cat: 'dye', nosale: 1, ...(DYE_WHITE.includes(base) ? { wt: 1 } : {}) }; }

// 👗 the island collection: island.json = [name, price LC, shop tab], priced by how fine it looks (user, 29 Dec: players earn a lot, dear is fine).
// When each goes on sale (12 every Friday) = server/outfitdrop.js; until then `nosale` is on, by the clock.
require('./island.json').forEach(([name, price, cat], i) => {
  const on = DROP.at[i + 1];
  OUTFITS['island' + String(i + 1).padStart(3, '0')] = { name, price, cat, how: 'ซื้อที่ร้านแฟชั่น', on, nw: on + 7 * 864e5, get nosale() { return DROP.clock.now() < on ? 1 : 0; } };
});

return { ANGPAO, EV7, FESTS, LOOKS, NPC_LINES, OUTFITS, SHIRTS };
};
