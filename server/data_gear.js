'use strict';
// 🛵 vehicles and job tools. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ CAREERS, ITEMS, XMAS_END }) => {
// ================================================================= things to spend money on
const VEHICLES = {   // bought at the car showroom; ride outdoors (🛵 button) — faster than walking, no running needed
  escoot:  { name: 'สกู๊ตเตอร์ไฟฟ้า', icon: '🛴', price: 9000, speed: 1.25, kind: 'moto' },
  cub:     { name: 'มอเตอร์ไซค์คับ', icon: '🛵', price: 28000, speed: 1.5, kind: 'moto', license: 'driving' },
  vespa:   { name: 'เวสป้าวินเทจ', icon: '🛵', price: 55000, speed: 1.55, kind: 'moto', license: 'driving' },
  delivery:{ name: 'มอไซค์ส่งอาหาร', icon: '🛵', price: 35000, speed: 1.55, kind: 'moto', license: 'driving', rider: 1 },
  dirt:    { name: 'วิบากออฟโรด', icon: '🏍️', price: 85000, speed: 1.65, kind: 'moto', license: 'driving' },
  cafe:    { name: 'คาเฟ่เรเซอร์', icon: '🏍️', price: 120000, speed: 1.7, kind: 'moto', license: 'driving' },
  cruiser: { name: 'ครุยเซอร์ฮาร์เลย์', icon: '🏍️', price: 280000, speed: 1.75, kind: 'moto', license: 'driving' },
  sport:   { name: 'บิ๊กไบค์สปอร์ต', icon: '🏍️', price: 450000, speed: 1.9, kind: 'moto', license: 'driving' },
  mini:    { name: 'มินิคูเปอร์', icon: '🚗', price: 180000, speed: 1.7, kind: 'car', license: 'driving' },
  sedan:   { name: 'รถเก๋งซีดาน', icon: '🚘', price: 260000, speed: 1.75, kind: 'car', license: 'driving' },
  taxi:    { name: 'แท็กซี่', icon: '🚕', price: 300000, speed: 1.75, kind: 'car', license: 'driving' },
  pickup:  { name: 'กระบะ', icon: '🛻', price: 350000, speed: 1.75, kind: 'car', license: 'driving' },
  van:     { name: 'รถตู้', icon: '🚐', price: 420000, speed: 1.7, kind: 'car', license: 'driving' },
  suv:     { name: 'SUV ออฟโรด', icon: '🚙', price: 750000, speed: 1.85, kind: 'car', license: 'driving' },
  // 🇹🇭 Thai rides (tools/add_veh_set4.py)
  bicycle: { name: 'จักรยานตะกร้า', icon: '🚲', price: 4000, speed: 1.2, kind: 'moto' },
  saleng:  { name: 'ซาเล้งพ่วงข้าง', icon: '🛵', price: 40000, speed: 1.5, kind: 'moto', license: 'driving' },
  atv:     { name: 'ATV ออฟโรด', icon: '🏍️', price: 150000, speed: 1.7, kind: 'moto', license: 'driving' },
  samlor:  { name: 'สามล้อถีบ', icon: '🛺', price: 12000, speed: 1.25, kind: 'car' },
  kei:     { name: 'รถจิ๋วชมพู', icon: '🚗', price: 120000, speed: 1.65, kind: 'car', license: 'driving' },
  golf:    { name: 'รถกอล์ฟ', icon: '🛺', price: 90000, speed: 1.55, kind: 'car', license: 'driving' },
  tuktuk:  { name: 'ตุ๊กตุ๊ก', icon: '🛺', price: 140000, speed: 1.65, kind: 'car', license: 'driving' },
  etaen:   { name: 'รถอีแต๋น', icon: '🚜', price: 160000, speed: 1.6, kind: 'car', license: 'driving' },
  songthaew:{ name: 'รถสองแถวแดง', icon: '🛻', price: 320000, speed: 1.75, kind: 'car', license: 'driving' },
  foodtruck:{ name: 'ฟู้ดทรัค', icon: '🚚', price: 380000, speed: 1.7, kind: 'car', license: 'driving' },
  sports:  { name: 'ซูเปอร์คาร์เปิดประทุน', icon: '🏎️', price: 1500000, speed: 2.1, kind: 'car', license: 'driving' },
  // 💎 specials: bought with diamonds only, a glowing aura while driving; helicopters fly over everything outdoors
  lambo:   { name: 'ซูเปอร์คาร์แดงเพลิง', icon: '🏎️', gem: 300, speed: 2.2, kind: 'car', license: 'driving', aura: '#ff4a3a' },
  mclaren: { name: 'ไฮเปอร์คาร์ส้มสายฟ้า', icon: '🏎️', gem: 350, speed: 2.25, kind: 'car', license: 'driving', aura: '#ffa12e' },
  phantom: { name: 'แฟนธอมดำ', icon: '🏎️', gem: 400, speed: 2.25, kind: 'car', license: 'driving', aura: '#a46bff' },
  porsche: { name: 'คลาสสิกเงินยวง', icon: '🚗', gem: 450, speed: 2.2, kind: 'car', license: 'driving', aura: '#cfe3ff' },
  jag:     { name: 'คลาสสิกเขียวมรกต', icon: '🚗', gem: 500, speed: 2.2, kind: 'car', license: 'driving', aura: '#3fe08a' },
  limo:    { name: 'ลีมูซีนดำ', icon: '🚘', gem: 550, speed: 2.2, kind: 'car', license: 'driving', aura: '#e8d9a8' },
  mlimo:   { name: 'ลิมูซีนนายกเมือง', icon: '🏛️', price: 0, speed: 2.3, kind: 'car', aura: '#ffd34d', hidden: 1, mayor: 1 },   // 🏛️ only the elected mayor drives it, for the term (server/mayorperk.js)
  spider:  { name: 'สไปเดอร์ขาวทองคำ', icon: '🏎️', gem: 650, speed: 2.3, kind: 'car', license: 'driving', aura: '#ffd34d' },
  sleigh:  { name: 'รถเลื่อนซานต้า', icon: '🛷', gem: 600, speed: 1.6, kind: 'moto', aura: '#ff4d4d', until: XMAS_END },   // 🎄 limited, no licence needed
  // 🪄 fancy mounts (tools/add_mounts.py): 💎 only, float a little above the road, no licence, no passenger · speed 2.3–2.4: never slower than the cheaper 💎 cars (players said they felt slow)
  mduck:   { name: 'เป็ดเหลืองยักษ์ใส่มงกุฎ', icon: '🦆', gem: 800, speed: 2.3, kind: 'moto', mount: 1, aura: '#ffe04a' },
  mbroom:  { name: 'ไม้กวาดเวทมนตร์', icon: '🧹', gem: 900, speed: 2.32, kind: 'moto', mount: 1, aura: '#ffb347' },
  mhover:  { name: 'โฮเวอร์บอร์ดนีออน', icon: '🛹', gem: 900, speed: 2.32, kind: 'moto', mount: 1, aura: '#3fd8ff' },
  mcarpet: { name: 'พรมวิเศษลอยฟ้า', icon: '🧞', gem: 1000, speed: 2.34, kind: 'moto', mount: 1, aura: '#ff5a7a' },
  mstaff:  { name: 'กระบองทองหงอคง', icon: '🐒', gem: 1100, speed: 2.34, kind: 'moto', mount: 1, aura: '#ffcc33' },
  msword:  { name: 'กระบี่บินเซียน', icon: '🗡️', gem: 1200, speed: 2.36, kind: 'moto', mount: 1, aura: '#9fe8ff' },
  mlotus:  { name: 'ดอกบัวทองลอยฟ้า', icon: '🪷', gem: 1200, speed: 2.36, kind: 'moto', mount: 1, aura: '#ffa0c8' },
  mcloud:  { name: 'ก้อนเมฆสีทอง', icon: '☁️', gem: 1500, speed: 2.38, kind: 'moto', mount: 1, aura: '#fff0b0' },
  msaucer: { name: 'จานบิน UFO จิ๋ว', icon: '🛸', gem: 1800, speed: 2.4, kind: 'moto', mount: 1, aura: '#b48cff' },
  heli:    { name: 'เฮลิคอปเตอร์ส่วนตัว', icon: '🚁', admin: 1, gem: 10000, speed: 2.4, kind: 'heli', license: 'driving', aura: '#ffd34d', fly: 1 },   // admin: only admins see / buy it
  ufo:     { name: 'ยาน UFO', icon: '🛸', hidden: 1, adm: 1, speed: 2.6, kind: 'heli', aura: '#7dffb0', fly: 1 },   // 👽 admin-only for now (given at login, never sold)
  heli2:   { name: 'เฮลิคอปเตอร์ VIP น้ำเงิน', icon: '🚁', admin: 1, gem: 2000, speed: 2.6, kind: 'heli', license: 'driving', aura: '#6aa8ff', fly: 1 },
  police:  { name: 'รถสายตรวจ', icon: '🚓', price: 150000, speed: 1.9, kind: 'car', license: 'driving', job: 'police' },
};
const TOOL_PRICES = [4000, 15000, 50000];
const TOOLS = {
  office:   { name: 'แล็ปท็อปทำงาน', icon: '💻', fx: ['ค่าแรง +10%', 'ค่าแรง +20%', 'ค่าแรง +30%'] },
  farmer:   { name: 'จอบ & ปุ๋ย', icon: '🧪', fx: ['ผลผลิต +1, โตเร็วขึ้น 15%', 'ผลผลิต +2, โตเร็วขึ้น 30%', 'ผลผลิต +3, โตเร็วขึ้น 45%'] },
  merchant: { name: 'รถเข็นสินค้า', icon: '🛒', fx: ['ผู้ประเมินแม่นขึ้น (±22%)', 'ผู้ประเมินแม่นขึ้น (±15%)', 'ผู้ประเมินแม่นขึ้น (±9%)'] },
  doctor:   { name: 'เครื่องมือแพทย์', icon: '🩺', up: [0, .15, .3, .4], fx: ['ค่ารักษา +15%', 'ค่ารักษา +30%', 'ค่ารักษา +40%'] },
  police:   { name: 'วิทยุสื่อสาร', icon: '📻', up: [0, .15, .3, .4], fx: ['ค่าตอบแทน +15%', 'ค่าตอบแทน +30%', 'ค่าตอบแทน +40%'] },
  beggar:   { name: 'ป้ายกระดาษซึ้งๆ', icon: '🪧', fx: ['คนให้เงินบ่อยขึ้น 15%', 'คนให้เงินบ่อยขึ้น 30%', 'คนให้เงินบ่อยขึ้น 50%'] },
  chef:     { name: 'ชุดมีดเชฟ', icon: '🔪', fx: ['โอกาสได้อาหารเพิ่ม 20%', 'โอกาสได้อาหารเพิ่ม 40%', 'โอกาสได้อาหารเพิ่ม 60%'] },
  monk:     { name: 'บาตรพระ', icon: '🥣', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  mechanic: { name: 'ชุดประแจ', icon: '🔧', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  photographer: { name: 'กล้องถ่ายรูป', icon: '📷', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  detective: { name: 'แว่นขยาย', icon: '🔍', up: [0, .15, .3, .5], fx: ['ค่าคดี/ภารกิจ +15%', 'ค่าคดี/ภารกิจ +30%', 'ค่าคดี/ภารกิจ +50%'] },
  courier:  { name: 'รถเข็นพัสดุ', icon: '🛻', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  teacher:  { name: 'ชุดชอล์ก & กระดาน', icon: '📚', up: [0, .15, .3, .5], fx: ['ค่าภารกิจ +15%', 'ค่าภารกิจ +30%', 'ค่าภารกิจ +50%'] },
  rancher:  { name: 'ถังนม & ตะกร้าไข่', icon: '🪣', up: [0, .1, .2, .3], fx: ['ขายของฟาร์ม +10%', 'ขายของฟาร์ม +20%', 'ขายของฟาร์ม +30%'] },
  rider:    { name: 'กล่องเก็บความร้อน', icon: '📦', up: [0, .1, .2, .35], fx: ['ค่าส่ง +10%', 'ค่าส่ง +20%', 'ค่าส่ง +35%'] },
};
require('./gear').addItems(ITEMS, TOOLS, CAREERS);   // 🛠️ equipment, parts, ore (server/gear.js): career tools take the shop's names + art
// 🖼️ pixel pictures for shop items (public/assets/it/<id>.webp, tools/add_item_icons.py); the bag/shops show them through itemIco
for (const id of 'pumpkin_soup melon_smoothie berry_pudding carrot_salad water bread coffee bento snack drink noodle icecream choco painkiller medkit umbrella med_fever med_flu med_ors med_sleep med_vit fried_rice corn_soup grilled_fish tomyum durian_sweet omelet kaprao_moo milk_pudding steak beef_salad pork_rice kaprao somtam shabu fcbait bk_bread bk_croissant bk_donut bk_cupcake bk_choco bk_coconut bk_cheese bk_bday popcorn cottoncandy soda hotdog balloon parkplush thaitea kanomkrok sausage meatball quaileggs coconutice luukchup kanomthai offering malai amulet khaotom namlamyai wedcake petegg petegg2 petegg3 petegg4 py_duck py_cub py_bunny py_cat py_bear py_panda py_dino py_star'.split(' ')) if (ITEMS[id]) ITEMS[id].img = 'it/' + id;
for (const id of 'mackerel_fry goong_tomyum squid_grill crab_rice kaengsom eel_grill salmon_steak tuna_yum tilapia_salt catfish_grill seabass_lime snapper_sauce grouper_soy octopus_grill ray_curry marlin_pepper trout_butter suai_herb sardine_tomato minnow_fry carp_soup homok silverbarb_sweet herring_grill fish_congee fish_garlic fish_ball fish_yum sea_grill moo_ping pork_garlic tomjued larb_moo green_curry beef_jerky pumpkin_egg palo corn_butter egg_yum durian_rice berry_pancake luukchup lc_mango lc_chili lc_mangosteen kanomchan tongyib foithong tongyod mango_rice bualoy kanomtan sweet_box'.split(' ')) ITEMS[id].img = 'dish/' + id;
for (const t of Object.values(TOOLS)) if (!t.up && t.fx) t.fx = t.fx.map((f, i) => `${f} · ภารกิจ/มินิเกมอาชีพ +${[15, 30, 50][i]}%`);   // these tools also give the default mission/job-game pay boost (BOOST in index.js): say so

return { TOOLS, TOOL_PRICES, VEHICLES };
};
