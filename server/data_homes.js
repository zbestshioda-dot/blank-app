'use strict';
// 🏡 the village: homes for sale, levels, floors, walls. A part of server/data.js: runs once, at its place in the list there (the order matters: maps are laid out on top of each other).
module.exports = ({ B, CS, HOUSING, STATIONS, ellipse, fenceRow, prop, rect, shore }) => {
// ================================================================= HOUSING (houses to buy / rent)
const HOUSE_SPRITES = ['h_cottage1', 'h_gable_red', 'h_cottage3', 'h_cottage2', 'h_gable_blue', 'h_cottage4'];
const HOUSE_PRICES = [], HOUSE_RENT = [];
// homes belong to players, not to the plots: buy one from the estate agent and it stands on a free plot of the village
// while you are online (the village is made of the homes of whoever is around). Tiers decide the starting floors / yard.
const HOME_TIERS = [
  { name: 'บ้านเล็ก', icon: '🏠', price: 0, floors: 0, zones: 0, desc: 'แจกฟรีทุกคน: บ้านชั้นเดียว มีเตียง สวนหน้าบ้าน แปลงผัก 2 แปลง · ต่อเติมทีหลังได้' },   // free since 2 Dec (server/freehome.js)
  { name: 'บ้านกลาง', icon: '🏡', price: 65000, floors: 1, zones: 1, desc: 'บ้าน 2 ชั้น + ขยายสวนให้แล้ว 1 โซน' },
  { name: 'บ้านใหญ่', icon: '🏘️', price: 160000, floors: 2, zones: 2, desc: 'บ้าน 3 ชั้นเต็ม + ขยายสวนให้แล้ว 2 โซน' },
];
// house interiors: floor and wallpaper styles bought at the furniture shop, chosen per storey in the home menu (the first of each is free)
const HOME_FLOORS = {
  fl_wood: { name: 'พื้นไม้สัก', price: 0 }, fl_beige: { name: 'กระเบื้องครีม', price: 2500 }, fl_white: { name: 'กระเบื้องขาว', price: 2500 }, fl_tatami: { name: 'เสื่อทาทามิ', price: 3500 },
  fl_mint: { name: 'กระเบื้องมิ้นท์', price: 3500 }, fl_checker: { name: 'ลายหมากรุก', price: 4500 }, fl_bluecheck: { name: 'ตารางฟ้า', price: 4500 }, fl_carpet_blue: { name: 'พรมน้ำเงิน', price: 6000 },
  fl_stone: { name: 'หินธรรมชาติ', price: 7000 }, fl_concrete: { name: 'ปูนขัดมันลอฟท์', price: 7000 }, fl_marble: { name: 'หินอ่อนหรู', price: 15000 },
  fl_oak: { name: 'ไม้โอ๊กอ่อน', price: 4000 }, fl_yellow: { name: 'กระเบื้องเหลือง', price: 4000 }, fl_pinkcheck: { name: 'ตารางชมพูหวาน', price: 5000 }, fl_terracotta: { name: 'กระเบื้องดินเผา', price: 5000 },
  fl_diamond: { name: 'ข้าวหลามตัดขาวดำ', price: 6000 }, fl_herring: { name: 'ปาร์เก้ก้างปลา', price: 8000 }, fl_walnut: { name: 'ไม้วอลนัทเข้ม', price: 8000 }, fl_teak: { name: 'ไม้แดงขัดเงา', price: 9000 },
  fl_slate: { name: 'หินกาบเทา', price: 9000 }, fl_casino: { name: 'พรมแดงลายทอง', price: 12000 }, fl_neon: { name: 'พรมนีออนกลางคืน', price: 12000 } };
const HOME_WALLS = {
  cream: { name: 'ครีมอบอุ่น', c: '#ecd2b2', price: 0 }, white: { name: 'ขาวมินิมอล', c: '#f1efe9', price: 1500 }, pink: { name: 'ชมพูพาสเทล', c: '#f6d6e4', price: 2500 },
  sky: { name: 'ฟ้าสดใส', c: '#c9def0', price: 2500 }, mint: { name: 'เขียวมิ้นท์', c: '#cfe8d8', price: 2500 }, lemon: { name: 'เหลืองมะนาว', c: '#f6ecb0', price: 2500 },
  lilac: { name: 'ม่วงลาเวนเดอร์', c: '#ddd0ee', price: 3000 }, sage: { name: 'เขียวเสจ', c: '#b9c9a4', price: 3000 }, plank: { name: 'ไม้ระแนง', c: '#a87a52', price: 5000, pat: 'plank' },
  brick: { name: 'อิฐแดงลอฟท์', c: '#b5654a', price: 5000, pat: 'brick' }, navy: { name: 'กรมท่าหรู', c: '#3c4a6b', price: 6000 }, gold: { name: 'ทองหรูหรา', c: '#e2c37a', price: 15000, pat: 'damask' } };
// 🏡 home upgrade levels (tools/add_house_up.py): price = cost to reach that level; everyone starts in the cabin
const HOME_LV = [['กระท่อมไม้ซุง', 0], ['บ้านไม้มีระเบียง', 15000], ['บ้านทิวดอร์หลังคาส้ม', 35000], ['บ้านหินหลังคากรมท่า', 70000], ['คฤหาสน์หอนาฬิกา', 120000],
  ['บ้านวิกตอเรียนอิฐแดง', 200000], ['วิลล่าเมดิเตอร์เรเนียน', 320000], ['ชาโตว์หลังคาฟ้า', 500000], ['ปราสาทหอระฆัง', 800000], ['พระราชวังคริสตัล', 1200000]]
  .map(([name, price], i) => ({ spr: 'hu_' + (i + 1), name, price }));
const HOME_STYLES = [['h_cottage1', 'กระท่อมไม้'], ['h_gable_red', 'หลังคาจั่วแดง'], ['h_cottage3', 'บ้านสวนอิฐ'], ['h_cottage2', 'บ้านหลังคาเขียว'], ['h_gable_blue', 'หลังคาจั่วฟ้า'], ['h_cottage4', 'บ้านพาสเทล']];
{
  const X = HOUSING.x;
  rect(X + 2, 21, 64, 2, '='); rect(X + 2, 20, 64, 1, ',');
  rect(X + 6, 38, 58, 2, '='); rect(X + 6, 37, 58, 1, ',');
  rect(X + 6, 23, 2, 15, '='); rect(X + 62, 23, 2, 15, '=');
  ellipse(X + 35, 45, 8, 3, 'w'); shore(HOUSING);
  rect(X + 26, 25, 18, 7, 'k');
  for (let i = 0; i < 12; i++) {
    const row = i < 6 ? 0 : 1, col = i % 6;
    const front = row ? 37 : 20, x = X + 10 + col * 9 + (row ? 1 : 0);
    const price = Math.round((28000 + (i % 6) * 7000 + row * 10000) / 1000) * 1000;
    HOUSE_PRICES.push(price); HOUSE_RENT.push(Math.round(price / 160 / 10) * 10);   // a day's rent ≈ a third of a day's starting wage
    B('house' + i, HOUSE_SPRITES[(i + row) % 6], x, front, { label: 'บ้าน', icon: '🏠', st: 'house' + i, house: i, area: 'housing' });
    prop(i % 2 ? 'hedge_flower' : 'hedge', x - 1, front - .1, false);
    if (i % 3 === 0) prop('postbox', x + 5.3, front + .05);
  }
  prop('o_fountain', X + 35, 30.4); rect(X + 33, 29, 4, 2, 'o');
  prop('o_bench', X + 29, 27, false); prop('o_bench', X + 41, 27, false); prop('o_tulips', X + 31.6, 26.9); prop('o_tulips', X + 38.4, 26.9); prop('o_lampball', X + 27, 26.9); prop('o_lampball', X + 43, 26.9); prop('tree_pink', X + 27.5, 31.6); prop('tree_pink', X + 42.5, 31.6);
  CS('cstore4', 'b_cs4', X + 2, 20, 'สาขาหมู่บ้าน', { area: 'housing' });
  prop('kiosk', X + 3.5, 30); STATIONS.push({ id: 'estate', type: 'estate', label: 'สำนักงานอสังหาฯ', icon: '🏡', x: X + 3.5, y: 30.7, r: 1.5, area: 'housing' });
  STATIONS.push({ id: 'gate_town_h', type: 'gate', to: 'town_from_housing', label: 'กลับเข้าเมือง', icon: '🏙️', x: X + 3, y: 22, r: 1.6, area: 'housing' });
  fenceRow('fence_white', X + 8, X + 62, 16.95); fenceRow('fence_white', X + 9, X + 62, 33.95);   // back gardens
  for (const y of [24.95, 32.95]) { fenceRow('fence_iron', X + 25, X + 33.3, y); fenceRow('fence_iron', X + 36.7, X + 45, y); prop('gate_iron', X + 33.8, y, false); prop('gate_iron', X + 36.2, y, false); }
  for (let y = 25; y <= 32; y++) { prop('fence_post', X + 25.4, y + .95); prop('fence_post', X + 44.6, y + .95); }
  for (const [x, y] of [[X + 15, 45], [X + 55, 45]]) STATIONS.push({ id: 'seat_h' + x, type: 'seat', label: 'ม้านั่งในสวน', icon: '🪑', x, y: y - .25, r: 1.1, area: 'housing' }), prop('o_bench', x, y, false);
}

// where gates drop you
const GATES = {
  housing_in: { x: HOUSING.x + 5, y: 22 }, town_from_housing: { x: 50, y: 6 },
};

return { GATES, HOME_FLOORS, HOME_LV, HOME_STYLES, HOME_TIERS, HOME_WALLS, HOUSE_PRICES, HOUSE_RENT, HOUSE_SPRITES };
};
